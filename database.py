from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

SQLALCHEMY_DATABASE_URL = "postgresql://postgres:123456789001@localhost:5432/first_project"

engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit = False, autoflush = False, bind = engine)


def get_db():
    db = SessionLocal()
    
    try:
        yield db
    finally:
        db.close()
    
Base = declarative_base()

