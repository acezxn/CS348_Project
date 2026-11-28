from fastapi import APIRouter, Depends, status, HTTPException
from sqlmodel import Session
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.schemas.requests_data import DeleteForumCommentRequest
from api.forums.schemas.objects_data import ForumComment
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
    _current_user: User = Depends(get_current_user),
):
    forum_comment = session.get(ForumComment, data.id)
    if not forum_comment:
        raise HTTPException(status_code=404, detail="Forum comment not found")
    if forum_comment.author_user_id != _current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this comment")

    session.delete(forum_comment)
    session.commit()
    return {"detail": "Forum comment deleted successfully"}