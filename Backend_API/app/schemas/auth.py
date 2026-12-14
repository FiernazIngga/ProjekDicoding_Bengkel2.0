from pydantic import BaseModel, EmailStr, Field

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    device_name: str | None = Field(default=None, max_length=255)

class LoginResponse(BaseModel):
    message: str
    access_token: str | None = None
    token_type: str = "bearer"
    requires_initialization: bool = False

class InitializeAccountRequest(BaseModel):
    current_email: EmailStr
    current_password: str = Field(min_length=8, max_length=128)

    new_email: EmailStr
    new_password: str = Field(min_length=8, max_length=128)
    confirm_new_password: str = Field(min_length=8, max_length=128)


class InitializeAccountResponse(BaseModel):
    message: str
    email: EmailStr
    initialized: bool

class ChangeCredentialsRequest(BaseModel):
    current_email: EmailStr
    current_password: str = Field(min_length=8, max_length=128)

    new_email: EmailStr
    new_password: str = Field(min_length=8, max_length=128)
    confirm_new_password: str = Field(min_length=8, max_length=128)


class ChangeCredentialsResponse(BaseModel):
    message: str
    email: EmailStr
    requires_relogin: bool = True
