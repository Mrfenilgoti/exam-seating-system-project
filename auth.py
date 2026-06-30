from passlib.context import CryptContext
from models import login
from datetime import datetime, timedelta, timezone

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hashed_password(password: str):
    return pwd_context.hash(password)

def authenticate_user(email: str, password: str, role: str, field: str, db):
    user = db.query(login).filter(login.email == email, login.role == role, login.field == field).first()
    if not user:
        return None
    
    if not pwd_context.verify(password, login.hashed_password):
        return None    
    
    return user


def create_access_token(
    username: str,
    user_id: int,
    expires_delta: timedelta
):
    expire = datetime.now(timezone.utc) + expires_delta