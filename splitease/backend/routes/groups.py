# FILE: backend/routes/groups.py

from flask import Blueprint, request, jsonify, session
import secrets
from db import query

groups_bp = Blueprint("groups", __name__)

def current_user():
    return session.get("user_id")

@groups_bp.route("/", methods=["GET"])
def list_groups():
    uid = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401

    groups = query("""
        SELECT g.group_id, g.group_name, g.description, g.invite_code, g.created_at,
               (SELECT COUNT(*) FROM group_members gm2 WHERE gm2.group_id = g.group_id) AS member_count,
               COALESCE(b.net_balance, 0) AS my_balance
        FROM `groups` g
        JOIN group_members gm ON gm.group_id = g.group_id AND gm.user_id = %s
        LEFT JOIN group_user_balances b ON b.group_id = g.group_id AND b.user_id = %s
        ORDER BY g.created_at DESC
    """, (uid, uid), fetchall=True)
    return jsonify(groups)

@groups_bp.route("/", methods=["POST"])
def create_group():
    uid  = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json()
    name = data.get("group_name", "").strip()
    desc = data.get("description", "").strip()
    if not name:
        return jsonify({"error": "Group name required"}), 400

    code = secrets.token_urlsafe(8)
    gid  = query(
        "INSERT INTO `groups` (group_name, description, invite_code, created_by) VALUES (%s,%s,%s,%s)",
        (name, desc, code, uid), commit=True
    )
    query("INSERT INTO group_members (group_id, user_id) VALUES (%s,%s)", (gid, uid), commit=True)
    return jsonify({"group_id": gid, "group_name": name, "invite_code": code}), 201

@groups_bp.route("/<int:gid>", methods=["GET"])
def get_group(gid):
    uid = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401

    group = query("SELECT * FROM `groups` WHERE group_id=%s", (gid,), fetchone=True)
    if not group:
        return jsonify({"error": "Group not found"}), 404

    members = query("""
        SELECT u.user_id, u.name, u.email, gm.joined_at,
               COALESCE(b.net_balance, 0) AS net_balance
        FROM group_members gm
        JOIN users u ON u.user_id = gm.user_id
        LEFT JOIN group_user_balances b ON b.group_id = gm.group_id AND b.user_id = gm.user_id
        WHERE gm.group_id = %s
        ORDER BY u.name
    """, (gid,), fetchall=True)

    expenses = query("""
        SELECT e.expense_id, e.title, e.amount, e.category, e.split_type, e.created_at,
               u.name AS paid_by_name, u.user_id AS paid_by_id
        FROM expenses e
        JOIN users u ON u.user_id = e.paid_by
        WHERE e.group_id = %s
        ORDER BY e.created_at DESC
    """, (gid,), fetchall=True)

    settlements = query("""
        SELECT s.settlement_id, s.amount, s.settled_at,
               p.name AS paid_by_name, r.name AS paid_to_name
        FROM settlements s
        JOIN users p ON p.user_id = s.paid_by
        JOIN users r ON r.user_id = s.paid_to
        WHERE s.group_id = %s
        ORDER BY s.settled_at DESC
    """, (gid,), fetchall=True)

    # Detailed breakdown for current user
    user_debts = query("""
        SELECT e.title, es.share_amount AS amount, u.name AS to_name, e.created_at
        FROM expense_splits es
        JOIN expenses e ON es.expense_id = e.expense_id
        JOIN users u ON e.paid_by = u.user_id
        WHERE es.user_id = %s AND e.group_id = %s AND e.paid_by != %s
        ORDER BY e.created_at DESC
    """, (uid, gid, uid), fetchall=True)

    user_credits = query("""
        SELECT e.title, es.share_amount AS amount, u.name AS from_name, e.created_at
        FROM expense_splits es
        JOIN expenses e ON es.expense_id = e.expense_id
        JOIN users u ON es.user_id = u.user_id
        WHERE e.paid_by = %s AND e.group_id = %s AND es.user_id != %s
        ORDER BY e.created_at DESC
    """, (uid, gid, uid), fetchall=True)

    user_settlements_sent = query("""
        SELECT SUM(amount) AS total FROM settlements WHERE group_id = %s AND paid_by = %s
    """, (gid, uid), fetchone=True)["total"] or 0

    user_settlements_received = query("""
        SELECT SUM(amount) AS total FROM settlements WHERE group_id = %s AND paid_to = %s
    """, (gid, uid), fetchone=True)["total"] or 0

    # Settlements broken down by person (to calculate net debt per person)
    settlements_sent_by_person = query("""
        SELECT paid_to AS user_id, SUM(amount) AS total 
        FROM settlements 
        WHERE group_id = %s AND paid_by = %s
        GROUP BY paid_to
    """, (gid, uid), fetchall=True)

    settlements_received_by_person = query("""
        SELECT paid_by AS user_id, SUM(amount) AS total 
        FROM settlements 
        WHERE group_id = %s AND paid_to = %s
        GROUP BY paid_by
    """, (gid, uid), fetchall=True)

    return jsonify({
        "group":       group,
        "members":     members,
        "expenses":    expenses,
        "settlements": settlements,
        "user_debts":  user_debts,
        "user_credits": user_credits,
        "user_settlements_sent": user_settlements_sent,
        "user_settlements_received": user_settlements_received,
        "settlements_sent_by_person": settlements_sent_by_person,
        "settlements_received_by_person": settlements_received_by_person
    })

@groups_bp.route("/join", methods=["POST"])
def join_group():
    uid  = current_user()
    if not uid:
        return jsonify({"error": "Unauthorized"}), 401
    code = request.get_json().get("invite_code", "").strip()
    grp  = query("SELECT * FROM `groups` WHERE invite_code=%s", (code,), fetchone=True)
    if not grp:
        return jsonify({"error": "Invalid invite code"}), 404

    already = query("SELECT 1 FROM group_members WHERE group_id=%s AND user_id=%s",
                    (grp["group_id"], uid), fetchone=True)
    if already:
        return jsonify({"error": "Already a member"}), 409

    query("INSERT INTO group_members (group_id, user_id) VALUES (%s,%s)",
          (grp["group_id"], uid), commit=True)
    return jsonify({"message": "Joined", "group_id": grp["group_id"], "group_name": grp["group_name"]})

@groups_bp.route("/<int:gid>", methods=["DELETE"])
def delete_group(gid):
    uid = current_user()
    grp = query("SELECT * FROM `groups` WHERE group_id=%s", (gid,), fetchone=True)
    if not grp or grp["created_by"] != uid:
        return jsonify({"error": "Forbidden"}), 403
    query("DELETE FROM `groups` WHERE group_id=%s", (gid,), commit=True)
    return jsonify({"message": "Group deleted"})
