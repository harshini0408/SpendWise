# FILE: backend/routes/settlements.py

from flask import Blueprint, request, jsonify, session
from db import query

settlements_bp = Blueprint("settlements", __name__)

def current_user():
    return session.get("user_id")

@settlements_bp.route("/", methods=["POST"])
def add_settlement():
    uid  = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    data   = request.get_json()
    gid    = data["group_id"]
    pto    = data["paid_to"]
    amount = float(data["amount"])

    if uid == pto:
        return jsonify({"error": "Cannot settle with yourself"}), 400
    if amount <= 0:
        return jsonify({"error": "Amount must be positive"}), 400

    sid = query(
        "INSERT INTO settlements (group_id,paid_by,paid_to,amount) VALUES (%s,%s,%s,%s)",
        (gid, uid, pto, amount), commit=True
    )
    return jsonify({"settlement_id": sid, "message": "Settlement recorded"}), 201

@settlements_bp.route("/group/<int:gid>", methods=["GET"])
def list_settlements(gid):
    rows = query("""
        SELECT s.settlement_id, s.amount, s.settled_at,
               pb.name AS paid_by_name, pt.name AS paid_to_name
        FROM settlements s
        JOIN users pb ON pb.user_id = s.paid_by
        JOIN users pt ON pt.user_id = s.paid_to
        WHERE s.group_id=%s
        ORDER BY s.settled_at DESC
    """, (gid,), fetchall=True)
    return jsonify(rows)

@settlements_bp.route("/dashboard", methods=["GET"])
def dashboard_summary():
    uid = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401

    result = query("""
        SELECT
          ROUND(
            COALESCE((SELECT SUM(es.share_amount)
                      FROM expense_splits es
                      JOIN expenses ex ON es.expense_id = ex.expense_id
                      WHERE es.user_id = %s AND ex.paid_by != %s), 0)
            - COALESCE((SELECT SUM(s.amount) FROM settlements s WHERE s.paid_by = %s), 0)
          , 2) AS i_owe,
          ROUND(
            COALESCE((SELECT SUM(ex.amount) - SUM(es2.share_amount)
                      FROM expenses ex
                      JOIN expense_splits es2 ON es2.expense_id = ex.expense_id AND es2.user_id = %s
                      WHERE ex.paid_by = %s), 0)
            - COALESCE((SELECT SUM(s2.amount) FROM settlements s2 WHERE s2.paid_to = %s), 0)
          , 2) AS owed_to_me
    """, (uid, uid, uid, uid, uid, uid), fetchone=True)
    return jsonify(result)
