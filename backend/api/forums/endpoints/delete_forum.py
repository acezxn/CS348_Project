from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum, ForumComment
from api.forums.schemas.requests_data import DeleteForumRequest
from db.engine import get_session

router = APIRouter(
    prefix="/delete",
    tags=["Delete Forum"],
    responses={404: {"description": "Not found"}},
)


@router.post("/", status_code=status.HTTP_200_OK)
def delete_forum(
    data: DeleteForumRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, data.id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    if forum.author_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this forum")

    comments = session.exec(select(ForumComment).where(ForumComment.forum_id == forum.id)).all()
    for comment in comments:
        session.delete(comment)

    session.flush()
    session.delete(forum)
    session.commit()
    return {"detail": "Forum and its comments deleted successfully"}