# FILE: backend/routes/auth.py

from flask import Blueprint, request, jsonify, session
import bcrypt
from db import query

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    name     = data.get("name", "").strip()
    email    = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"error": "All fields required"}), 400

    existing = query("SELECT user_id FROM users WHERE email=%s", (email,), fetchone=True)
    if existing:
        return jsonify({"error": "Email already registered"}), 409

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user_id = query(
        "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)",
        (name, email, hashed), commit=True
    )
    session["user_id"] = user_id
    session["name"]    = name
    return jsonify({"user_id": user_id, "name": name, "email": email}), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data  = request.get_json()
    email = data.get("email", "").strip().lower()
    pw    = data.get("password", "")

    user = query("SELECT * FROM users WHERE email=%s", (email,), fetchone=True)
    if not user or not bcrypt.checkpw(pw.encode(), user["password_hash"].encode()):
        return jsonify({"error": "Invalid email or password"}), 401

    session["user_id"] = user["user_id"]
    session["name"]    = user["name"]
    return jsonify({"user_id": user["user_id"], "name": user["name"], "email": user["email"]})

@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out"})

@auth_bp.route("/me", methods=["GET"])
def me():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"error": "Not authenticated"}), 401
    user = query("SELECT user_id, name, email, created_at FROM users WHERE user_id=%s",
                 (user_id,), fetchone=True)
    return jsonify(user)
