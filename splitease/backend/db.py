# FILE: backend/db.py

import mysql.connector
from config import DB_CONFIG
import decimal
import datetime
import json

def serialize(obj):
    if isinstance(obj, decimal.Decimal):
        return float(obj)
    if isinstance(obj, (datetime.datetime, datetime.date)):
        return obj.isoformat()
    raise TypeError

def get_connection():
    return mysql.connector.connect(**DB_CONFIG)

def query(sql, params=(), fetchone=False, fetchall=False, commit=False):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(sql, params)
        if commit:
            conn.commit()
            return cursor.lastrowid
        
        result = None
        if fetchone:
            result = cursor.fetchone()
        elif fetchall:
            result = cursor.fetchall()
            
        if result is not None:
            # Handle serialization for decimal and datetime
            return json.loads(json.dumps(result, default=serialize))
        return result
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cursor.close()
        conn.close()
