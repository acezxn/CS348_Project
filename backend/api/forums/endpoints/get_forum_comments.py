from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from api.forums.schemas.objects_data import ForumComment
from api.auth.schemas.objects_data import User
from db.engine import get_session

router = APIRouter(tags=["Forum comments"])

@router.get("/{forum_id}/comments", status_code=status.HTTP_200_OK)
def get_forum_comments(forum_id: int, session: Session = Depends(get_session)):
    statement = (
        select(ForumComment, User.username)
        .join(User, User.id == ForumComment.author_user_id)
        .where(ForumComment.forum_id == forum_id)
    )
    results = session.exec(statement).all()
    if not results:
        raise HTTPException(status_code=404, detail="No comments found for this forum")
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