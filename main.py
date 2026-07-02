from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models
from database import engine, get_db
from routers import auth

# Create database tables
models.Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title="Seating Arrangement API",
    version="1.0.0",
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database dependency
db_dependency = Annotated[Session, Depends(get_db)]

# Home route
@app.get("/")
async def root():
    return {
        "message": "Welcome to Seating Arrangement API"
    }

# Health check
@app.get("/health")
async def health():
    return {
        "status": "OK"
    }

# Include authentication routes
app.include_router(auth.router)

# Future routes can be added here
# from routers.seating import router as seating_router
# app.include_router(seating_router)