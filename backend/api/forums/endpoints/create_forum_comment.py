from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum, ForumComment
from api.forums.schemas.requests_data import CreateForumCommentRequest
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
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, data.forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    comment = ForumComment(
        message=data.message.strip(),
        forum_id=data.forum_id,
        author_user_id=current_user.id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    session.add(comment)
    session.commit()
    session.refresh(comment)
    return {
        "id": comment.id,
        "message": comment.message,
        "forum_id": comment.forum_id,
        "author_user_id": comment.author_user_id,
        "author_username": current_user.username,
        "created_at": comment.created_at,
    }