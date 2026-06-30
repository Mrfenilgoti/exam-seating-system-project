from database import Base
from sqlalchemy import Column, String, Boolean, Integer, ForeignKey

class login(Base):
    __tablename__ = "login_system"
    
    id = Column(Integer, primary_key = True, index= True)
    email = Column(String, unique=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)
    field = Column(String, nullable=False)
    
class register_student(Base):
    __tablename__ = "fresh_student_data"
    
    id = Column(Integer, primary_key=True, index=True)
    roll_number = Column(String, unique=True, nullable= False)
    name = Column(String, nullable=False)
    class_number = Column(String, nullable=False)
    student_class = Column(String, nullable=False)
    
class Classroom_Capacity(Base):
    __tablename__ = "class_capacity"
    
    id = Column(Integer, primary_key=True, index=True)
    class_number = Column(String,unique=True, nullable=False)
    total_capacity = Column(Integer, nullable=False)
    
class Seating_Arrangement(Base):
    __tablename__ = "shuffled_enrollment_data"
    
    id = Column(Integer, primary_key=True, index= True)
    class_number = Column(String, nullable=False)
    bench_number = Column(Integer, nullable=False)
    student_1_roll_number = Column(String, nullable = False)
    student_2_roll_number = Column(String, nullable = True)
    