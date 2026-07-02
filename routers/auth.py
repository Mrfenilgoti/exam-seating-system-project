import random
from datetime import datetime, timedelta, timezone
from typing import Annotated 
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from models import get_class_capacity_info
from database import SessionLocal
from schemas import get_capacity_info, ClassCapacityResponse

from database import get_db
from models import login
from schemas import CreateUserRequest, LoginRequest, Token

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


# ==========================
# Current User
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

# ==========================
# Database Connection Dependency
# ==========================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session, Depends(get_db)]


# ===================================================================================
# 💥 UPDATED ENDPOINT: PUSH DATA TO DATABASE (FIXED FOR LIST TO STRING DEPLOYMENT)
# ===================================================================================
@router.post("/Get_capacity", response_model=None)
def get_capacity(request: get_capacity_info, db: Session = Depends(get_db),current_user: login = Depends(get_current_user)):
    if current_user.role.lower() not in ["staff", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Only staff can access this endpoint."
        )
    
    # 1. Frontend se aane wale [5, 12, 19] (List) ko "5,12,19" (String) banaya
    # Kyunki aapke models.py me absent_students ka type Column(String) hai.
    absent_str = ",".join(map(str, request.absent_students)) if request.absent_students else ""
    
    # 2. Aapke models.py aur schemas.py dono ke exact variables yahan map kar diye hain
    user = get_class_capacity_info(
        class_number=request.class_number,
        class_capacity=request.class_capacity,  # Matches models.py and schemas.py
        absent_students=absent_str,# Matches models.py as String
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
# 🔄 NEW ENDPOINT: GENERATE PRESENT STUDENTS ARRAY USING FOR LOOP
# ===================================================================================
@router.post("/generate_student_array", response_model=None)
def generate_student_array(request: get_capacity_info,current_user: login = Depends(get_current_user)):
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
    # random.shuffle() original list ke andar hi order ko badal deta hai (In-place shuffle)
    random.shuffle(present_students)
            
    # 3. Final shuffled data frontend ko return kar diya
    return {
        "status": "success",
        "total_present": len(present_students),
        "present_students_array": present_students  # Ab ye poori tarah jumbled/shuffled milegi
    }
    

# ===================================================================================
# 📊 DIRECT ENDPOINT: PEAK ONLY CLASS CAPACITY WITHOUT SCHEMA
# ===================================================================================
@router.get("/class-capacity-direct/{class_number}")
def get_only_class_capacity_direct(class_number: str, db: Session = Depends(get_db)):
    
    # 1. Database se sirf do selected columns ka data uthaya
    result = db.query(
        get_class_capacity_info.class_number,
        get_class_capacity_info.class_capacity
    ).filter(
        get_class_capacity_info.class_number == class_number
    ).first()
    
    # 2. Agar database me record nahi mila
    if not result:
        raise HTTPException(
            status_code=404,
            detail=f"Class {class_number} ka koi record database me nahi mila."
        )
        
    # 3. Direct response bhej diya bina kisi schema validation ke
    return {
        "class_number": result.class_number,
        "class_capacity": result.class_capacity
    }