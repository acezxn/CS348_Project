from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.schemas.requests_data import SignupRequest
from api.auth.security import create_access_token, hash_password
from db.engine import get_session

router = APIRouter(
    prefix="/signup",
    tags=["Signup"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def signup(data: SignupRequest, session: Session = Depends(get_session)):
    if session.exec(select(User).where(User.username == data.username)).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Username is already taken")

    user = User(
        username=data.username,
        hashed_password=hash_password(data.password),
    )
    session.add(user)
    session.commit()
    session.refresh(user)

    return {"access_token": create_access_token(user), "token_type": "bearer"}
