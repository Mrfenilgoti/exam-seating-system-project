from pydantic import BaseModel, EmailStr
from typing import List
from typing import Optional


class CreateUserRequest(BaseModel):
    email: EmailStr
    password: str
    role: str
    field: str
    class_number: int


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    field: str
    role: str
    class_number: Optional[int] = None


class Token(BaseModel):
    access_token: str
    token_type: str
    
class get_capacity_info(BaseModel):
    class_capacity: int
    absent_students: List[int]
    class_number: int 
    
class ClassCapacityResponse(BaseModel):
    class_number: str
    class_capacity: int

    class Config:
        from_attributes = True

class shuffled_number_of_list(BaseModel):
    Shuffled_array: List[int]