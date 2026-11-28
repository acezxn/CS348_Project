from fastapi import APIRouter, Depends, status, HTTPException
from sqlmodel import Session, select
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.schemas.requests_data import DeleteForumRequest
from api.forums.schemas.objects_data import Forum, ForumComment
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
    _current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, data.id)
    if not forum:
        raise HTTPException(status_code=404, detail="Forum not found")
    if forum.author_user_id != _current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this forum")
    
    forum_comment = session.exec(select(ForumComment).where(ForumComment.forum_id == data.id)).all()
    
    for comment in forum_comment:
        session.delete(comment)
        
    session.flush()
    session.delete(forum)
        
    session.commit()
    return {"detail": "Forum and its comments deleted successfully"}