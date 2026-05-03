# FILE: backend/config.py

DB_CONFIG = {
    "host": "localhost",
    "port": 3306,
    "user": "splitease_user",
    "password": "splitease_pass123",
    "database": "splitease_db",
    "autocommit": False
}

SECRET_KEY = "splitease_super_secret_key_change_in_prod"
SESSION_TYPE = "filesystem"
