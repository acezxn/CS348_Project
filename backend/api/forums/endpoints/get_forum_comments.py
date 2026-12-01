from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum, ForumComment
from db.engine import get_session

router = APIRouter(tags=["Forum comments"])


@router.get("/{forum_id}/comments", status_code=status.HTTP_200_OK)
def get_forum_comments(
    forum_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    statement = (
        select(ForumComment, User.username)
        .join(User, User.id == ForumComment.author_user_id)
        .where(ForumComment.forum_id == forum_id)
    )
    results = session.exec(statement).all()
    return [
        {
            "id": comment.id,
            "message": comment.message,
            "forum_id": comment.forum_id,
            "author_user_id": comment.author_user_id,
            "author_username": author_username,
            "created_at": comment.created_at,
        }
        for comment, author_username in results
    ]