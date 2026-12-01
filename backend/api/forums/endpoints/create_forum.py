from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum
from api.forums.schemas.requests_data import CreateForumRequest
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
    current_user: User = Depends(get_current_user),
):
    require_group_member(session, current_user, data.group_id)

    forum = Forum(
        group_id=data.group_id,
        title=data.title.strip(),
        description=data.description.strip(),
        author_user_id=current_user.id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    session.add(forum)
    session.commit()
    session.refresh(forum)
    return forum