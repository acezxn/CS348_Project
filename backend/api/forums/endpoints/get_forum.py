from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.forums.schemas.objects_data import Forum
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from db.engine import get_session

router = APIRouter(tags=["Forum details"])


@router.get("/{forum_id}", status_code=status.HTTP_200_OK)
def get_forum(
    forum_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    result = session.exec(
        select(Forum, User.username)
        .join(User, User.id == Forum.author_user_id)
        .where(Forum.id == forum_id)
    ).first()
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    forum, author_username = result
    return {
        "id": forum.id,
        "title": forum.title,
        "description": forum.description,
        "author_user_id": forum.author_user_id,
        "author_username": author_username,
        "created_at": forum.created_at,
    }