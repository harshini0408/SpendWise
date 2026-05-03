# FILE: backend/app.py

from flask import Flask
from flask_cors import CORS
from config import SECRET_KEY
from routes.auth        import auth_bp
from routes.groups      import groups_bp
from routes.expenses    import expenses_bp
from routes.settlements import settlements_bp

app = Flask(__name__)
app.secret_key = SECRET_KEY
CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

app.register_blueprint(auth_bp,        url_prefix="/api/auth")
app.register_blueprint(groups_bp,      url_prefix="/api/groups")
app.register_blueprint(expenses_bp,    url_prefix="/api/expenses")
app.register_blueprint(settlements_bp, url_prefix="/api/settlements")

@app.route("/api/ping")
def ping():
    return {"status": "ok", "message": "Flask is running"}

if __name__ == "__main__":
    app.run(debug=True, port=5000)
