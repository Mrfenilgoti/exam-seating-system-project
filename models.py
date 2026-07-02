from database import Base
from sqlalchemy import Column, String, Boolean, Integer, ForeignKey

class login(Base):
    __tablename__ = "login_system"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(150), nullable=False)  # Map to password column in DB
    role = Column(String(100), nullable=False)
    field = Column(String(100), nullable=False)
    class_number = Column(Integer, nullable=False)
    
class register_student(Base):
    __tablename__ = "fresh_student_data"
    
    id = Column(Integer, primary_key=True, index=True)
    roll_number = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    class_number = Column(String, nullable=False)
    student_class = Column(String, nullable=False)
    
class Classroom_Capacity(Base):
    __tablename__ = "class_capacity"
    
    id = Column(Integer, primary_key=True, index=True)
    class_number = Column(String, unique=True, nullable=False)
    total_capacity = Column(Integer, nullable=False)
    
class Seating_Arrangement(Base):
    __tablename__ = "shuffled_enrollment_data"
    
    id = Column(Integer, primary_key=True, index=True)
    class_number = Column(String, nullable=False)
    bench_number = Column(Integer, nullable=False)
    student_1_roll_number = Column(String, nullable=False)
    student_2_roll_number = Column(String, nullable=True)

# 🛠️ FIXED & ADDED FEATURE: Purani table me class_number tracker lagaya hai
class get_class_capacity_info(Base):
    __tablename__ = "shuffle_processing_info"
    
    id = Column(Integer, primary_key=True, index=True)
    class_number = Column(String, nullable=False) # 👈 Naya Column: Class link karne ke liye
    class_capacity = Column(Integer, nullable=False)
    absent_students = Column(String, nullable=True)  # Roll numbers list normally string/text format mein store hoti hai
    
class shuffled_number_of_list(Base):
    __tablename__ = "shuffled_number_of_list"
    
    id = Column(Integer, primary_key=True, index=True)
    Shuffled_array = Column(Integer, nullable=False)