from fastapi import APIRouter, Depends, status
from sqlmodel import Session
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.schemas.requests_data import CreateForumCommentRequest
from api.forums.schemas.objects_data import ForumComment
from db.engine import get_session
from datetime import datetime, timezone

router = APIRouter(
    prefix="/comment/new",
    tags=["Create Comment"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_forum_comment(
    data: CreateForumCommentRequest,
    session: Session = Depends(get_session),
    _current_user: User = Depends(get_current_user),
):
    comment = ForumComment(
        message=data.message,
        forum_id=data.forum_id,
        author_user_id=_current_user.id,
        created_at=datetime.now(timezone.utc).isoformat()
    )
    session.add(comment)
    session.commit()
    session.refresh(comment)
    return {
        "id": comment.id,
        "message": comment.message,
        "forum_id": comment.forum_id,
        "author_user_id": comment.author_user_id,
        "author_username": _current_user.username,
        "created_at": comment.created_at,
    }