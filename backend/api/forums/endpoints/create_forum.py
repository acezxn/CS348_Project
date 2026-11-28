from fastapi import APIRouter, Depends, status
from sqlmodel import Session
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.schemas.requests_data import CreateForumRequest
from api.forums.schemas.objects_data import Forum
from db.engine import get_session
from datetime import datetime, timezone

router = APIRouter(
    prefix="/new",
    tags=["Create Forum"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_forum(
    data: CreateForumRequest,
    session: Session = Depends(get_session),
    _current_user: User = Depends(get_current_user),
):
    forum = Forum(
        title=data.title,
        description=data.description,
        author_user_id=_current_user.id,
        created_at=datetime.now(timezone.utc).isoformat()
    )
    session.add(forum)
    session.commit()
    session.refresh(forum)
    return forum