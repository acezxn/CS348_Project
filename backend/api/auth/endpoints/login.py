from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.schemas.requests_data import LoginRequest
from api.auth.security import create_access_token, verify_password
from db.engine import get_session

router = APIRouter(
    prefix="/login",
    tags=["Login"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_200_OK)
def login(data: LoginRequest, session: Session = Depends(get_session)):
    username = data.username.lower()

    user = session.exec(select(User).where(User.username == username)).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid username or password")

    return {"access_token": create_access_token(user), "token_type": "bearer"}
