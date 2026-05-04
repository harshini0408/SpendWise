# FILE: backend/routes/expenses.py

from flask import Blueprint, request, jsonify, session
from db import query
import mysql.connector
from config import DB_CONFIG

expenses_bp = Blueprint("expenses", __name__)

def current_user():
    return session.get("user_id")

@expenses_bp.route("/", methods=["POST"])
def add_expense():
    uid  = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json()

    group_id   = data["group_id"]
    title      = data["title"].strip()
    amount     = float(data["amount"])
    category   = data.get("category", "Other")
    paid_by    = data["paid_by"]
    split_type = data.get("split_type", "equal")
    splits     = data.get("splits", [])

    if not title or amount <= 0:
        return jsonify({"error": "Invalid data"}), 400

    members = query("SELECT user_id FROM group_members WHERE group_id=%s", (group_id,), fetchall=True)
    member_ids = [m["user_id"] for m in members]

    computed_splits = []
    if split_type == "equal":
        # Use the Stored Procedure for Equal Splits (Atomicity/Performance)
        try:
            conn = mysql.connector.connect(**DB_CONFIG)
            cursor = conn.cursor()
            cursor.callproc("AddExpenseEqual", (group_id, title, amount, category, paid_by))
            conn.commit()
            return jsonify({"message": "Expense added using stored procedure"}), 201
        except Exception as e:
            return jsonify({"error": str(e)}), 500
        finally:
            cursor.close()
            conn.close()

    # For other split types, use manual transaction
    if split_type == "exact":
        total = sum(s["value"] for s in splits)
        if round(total, 2) != round(amount, 2):
            return jsonify({"error": "Exact splits must sum to total amount"}), 400
        for s in splits:
            computed_splits.append((s["user_id"], round(s["value"], 2)))

    elif split_type == "percent":
        total_pct = sum(s["value"] for s in splits)
        if round(total_pct, 2) != 100.0:
            return jsonify({"error": "Percentages must sum to 100"}), 400
        for s in splits:
            computed_splits.append((s["user_id"], round(amount * s["value"] / 100, 2)))

    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            "INSERT INTO expenses (group_id,title,amount,category,paid_by,split_type) VALUES (%s,%s,%s,%s,%s,%s)",
            (group_id, title, amount, category, paid_by, split_type)
        )
        expense_id = cursor.lastrowid
        for (user_id, share) in computed_splits:
            cursor.execute(
                "INSERT INTO expense_splits (expense_id,user_id,share_amount) VALUES (%s,%s,%s)",
                (expense_id, user_id, share)
            )
        conn.commit()
        return jsonify({"expense_id": expense_id, "message": "Expense added"}), 201
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@expenses_bp.route("/<int:eid>", methods=["GET"])
def get_expense(eid):
    expense = query("""
        SELECT e.*, u.name AS paid_by_name
        FROM expenses e JOIN users u ON u.user_id = e.paid_by
        WHERE e.expense_id=%s
    """, (eid,), fetchone=True)
    if not expense:
        return jsonify({"error": "Not found"}), 404

    splits = query("""
        SELECT es.share_amount, u.name, u.user_id
        FROM expense_splits es JOIN users u ON u.user_id = es.user_id
        WHERE es.expense_id=%s
    """, (eid,), fetchall=True)
    return jsonify({"expense": expense, "splits": splits})

@expenses_bp.route("/<int:eid>", methods=["DELETE"])
def delete_expense(eid):
    uid = current_user()
    exp = query("SELECT * FROM expenses WHERE expense_id=%s", (eid,), fetchone=True)
    if not exp:
        return jsonify({"error": "Not found"}), 404
    if exp["paid_by"] != uid:
        return jsonify({"error": "Only the payer can delete this expense"}), 403
    query("DELETE FROM expenses WHERE expense_id=%s", (eid,), commit=True)
    return jsonify({"message": "Deleted"})

@expenses_bp.route("/group/<int:gid>/summary", methods=["GET"])
def category_summary(gid):
    uid = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    rows = query("""
        SELECT category, SUM(amount) AS total
        FROM expenses
        WHERE group_id=%s
        GROUP BY category
        ORDER BY total DESC
    """, (gid,), fetchall=True)
    return jsonify(rows)

@expenses_bp.route("/group/<int:gid>/export", methods=["GET"])
def export_expenses(gid):
    uid = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    rows = query("""
        SELECT title, amount, category, created_at, paid_by_name AS paid_by
        FROM detailed_expenses_view
        WHERE group_id=%s
        ORDER BY created_at DESC
    """, (gid,), fetchall=True)
    return jsonify(rows)
