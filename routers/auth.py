import random
import json
from datetime import datetime, timedelta, timezone
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

# Local Project Imports (as per your structure)
from models import get_class_capacity_info, shuffled_number_of_list, login
from database import SessionLocal, get_db
from schemas import get_capacity_info, ClassCapacityResponse, CreateUserRequest, LoginRequest, Token

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

# ==========================
# JWT Configuration
# ==========================
SECRET_KEY = "32508a54882c11d0f15d39645a0acb782abf9c9944bd028bb39e10e63e515a2d"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# ==========================
# Password Functions
# ==========================
def hash_password(password: str):
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str):
    try:
        return pwd_context.verify(password, hashed_password)
    except Exception:
        return False


# ==========================
# JWT Functions
# ==========================
def create_access_token(data: dict):
    payload = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload.update({"exp": expire})

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str):
    try:
        return jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )
    except JWTError:
        return None


# ==========================
# Current User Dependency
# ==========================
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    payload = decode_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
        )

    email = payload.get("sub")

    user = (
        db.query(login)
        .filter(login.email == email)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="User not found",
        )

    return user

db_dependency = Annotated[Session, Depends(get_db)]


# ==========================
# Register
# ==========================
@router.post("/register", response_model=Token)
def register(
    request: CreateUserRequest,
    db: Session = Depends(get_db),
):
    existing_user = (db.query(login).filter(login.email == request.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists",
        )

    new_user = login(
        email=request.email,
        hashed_password=hash_password(request.password),
        role=request.role,
        field=request.field,
        class_number = request.class_number
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(
        {
            "sub": new_user.email,
            "role": new_user.role,
        }
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
    )


# ==========================
# Login (Highly Flexible Matching)
# ==========================
@router.post("/login", response_model=Token)
def login_user(
    request: LoginRequest,
    db: Session = Depends(get_db),
):
    user = (
        db.query(login).filter(login.email == request.email.strip()).first()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email mismatch: User record not found in database.",
        )

    req_role = request.role.strip().lower() if request.role else ""
    user_role = user.role.strip().lower() if user.role else ""
    
    if req_role == "admin": req_role = "staff"
    if req_role == "user": req_role = "student"
    if user_role == "admin": user_role = "staff"
    if user_role == "user": user_role = "student"

    if user_role != req_role:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Role mismatch error! Frontend sent: '{request.role}', Database has: '{user.role}'",
        )

    req_field = request.field.replace(".", "").strip().lower() if request.field else ""
    user_field = user.field.replace(".", "").strip().lower() if user.field else ""
    
    if user_field != req_field:
        print(f"[Warning] Field variant mismatch noted. Web: {req_field}, DB: {user_field}")

    is_password_correct = verify_password(request.password, user.hashed_password)
    
    if not is_password_correct:
        if user.hashed_password == request.password:
            is_password_correct = True

    if not is_password_correct:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Password verification failed! Secret token key hashes do not match.",
        )

    access_token = create_access_token(
        {
            "sub": user.email,
            "role": user.role,
            "field": user.field,
            "class_number": user.class_number
        }
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
    )


# ===================================================================================
# 💥 CAPACITY SHARING ENDPOINT
# ===================================================================================
@router.post("/Get_capacity", response_model=None)
def get_capacity(request: get_capacity_info, db: Session = Depends(get_db), current_user: login = Depends(get_current_user)):
    if current_user.role.lower() not in ["staff", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Only staff can access this endpoint."
        )
    
    absent_str = ",".join(map(str, request.absent_students)) if request.absent_students else ""
    
    user = get_class_capacity_info(
        class_number=request.class_number,
        class_capacity=request.class_capacity,  
        absent_students=absent_str, 
    )
    
    try:
        db.add(user)    
        db.commit()
        db.refresh(user)
        return {"status": "success", "detail": "Data successfully shared"}

    except Exception as e:
        db.rollback()
        print(f"[CRITICAL ERROR] Database insertion failure logs: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Database transaction failure context error: {str(e)}"
        )


# ===================================================================================
# 🔄 FIXED ENDPOINT: GENERATE PRESENT STUDENTS ARRAY (STORES WHOLE ARRAY IN ONE ROW)
# ===================================================================================
@router.post("/generate_student_array", response_model=None)
def generate_student_array(
    request: get_capacity_info,
    db: Session = Depends(get_db),  
    current_user: login = Depends(get_current_user)
):
    if current_user.role.lower() not in ["staff", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Only staff can access this endpoint."
        )

    capacity = request.class_capacity
    absent_list = request.absent_students
    
    if capacity <= 0:
        raise HTTPException(status_code=400, detail="Class capacity must be greater than 0")
        
    # 1. Pure present students ki initial list banayi
    present_students = []
    for roll_no in range(1, capacity + 1):
        if roll_no not in absent_list:
            present_students.append(roll_no)
            
    # 2. 🎲 Core Logic: Present students ki list ko randomly shuffle kiya
    random.shuffle(present_students)
    
    # 3. 💾 Single Row Engine: Poore array ko string (`varchar`) banakar single cell me store karenge
    try:
        # Array string mein convert ho gaya: "[27, 16, 26, 15...]"
        string_representation = json.dumps(present_students)
        
        # Ek unique row banegi, koi loop nahi chalega database ke liye
        db_shuffled_entry = shuffled_number_of_list(
            Shuffled_array=string_representation  
        )
        db.add(db_shuffled_entry)
        db.commit()  

    except Exception as e:
        db.rollback()
        print(f"[CRITICAL ERROR] Failed to write shuffled array string to DB: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database transaction broken: {str(e)}"
        )
            
    # Frontend layout rendering handler block response
    return {
        "status": "success",
        "total_present": len(present_students),
        "present_students_array": present_students  
    }


# ===================================================================================
# 📥 FIXED OPEN ENDPOINT: FETCH LATEST SEATING ARRANGEMENT FOR STUDENTS
# ===================================================================================
@router.get("/get_latest_seating", response_model=None)
def get_latest_seating(db: Session = Depends(get_db), current_user: login = Depends(get_current_user)):
    try:
        # Tables se sabse aakhiri dynamic row uthayega jisme array string saved hai
        latest_shuffled_record = db.query(shuffled_number_of_list).order_by(shuffled_number_of_list.id.desc()).first()
        
        if not latest_shuffled_record or not latest_shuffled_record.Shuffled_array:
            raise HTTPException(status_code=404, detail="No student seating allocation layout array data found.")
        
        # Database ki string "[27, 16, 26...]" ko json.loads() se valid Python/JS list array mein badla
        parsed_students_array = json.loads(latest_shuffled_record.Shuffled_array)
        
        return {
            "status": "success",
            "present_students_array": parsed_students_array
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to query backend system logs: {str(e)}"
        )