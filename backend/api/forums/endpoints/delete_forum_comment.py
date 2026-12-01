from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum, ForumComment
from api.forums.schemas.requests_data import DeleteForumCommentRequest
from db.engine import get_session

router = APIRouter(
    prefix="/comment/delete",
    tags=["Delete Forum Comment"],
    responses={404: {"description": "Not found"}},
)


@router.post("/", status_code=status.HTTP_200_OK)
def delete_forum_comment(
    data: DeleteForumCommentRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    comment = session.get(ForumComment, data.id)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum comment not found")

    forum = session.get(Forum, comment.forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    if comment.author_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this comment")

    session.delete(comment)
    session.commit()
    return {"detail": "Forum comment deleted successfully"}