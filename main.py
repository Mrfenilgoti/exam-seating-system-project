from fastapi import FastAPI, HTTPException, status, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.templating import Jinja2Templates
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from typing import Annotated
from sqlalchemy.orm import Session
from database import get_db, engine
from schemas import UserLoginRequest
from auth import hashed_password
from models import login, Classroom_Capacity, Seating_Arrangement
import models

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)   


models.Base.metadata.create_all(bind = engine)

db_dependency = Annotated[Session, Depends(get_db)]

@app.get("/")
async def hello():
    return {"massage": "hello"}

# ===================================================================================
# Login user ka end point
# ===================================================================================

@app.post("/login_request", status_code=status.HTTP_201_CREATED)
async def create_new_profile(user: UserLoginRequest,db: db_dependency):
    
    existing_user = db.query(login).filter(login.email == user.email).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists."
        )
    new_user = login(
        email = user.email,
        hashed_password = hashed_password(user.password),
        role =  user.role,
        field = user.field
        )
    
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        return{
        "message": "User register successfully"
        }
    
    except Exception as e:
        print(e)
        db.rollback()
    
    raise HTTPException(
        status_code= status.HTTP_400_BAD_REQUEST,
        detail="User already exists"
    )
    
@app.get("/class_capacity")
async def class_room_capacity(db:db_dependency):
    return db.query(Classroom_Capacity).all()

# @app.post("/") 