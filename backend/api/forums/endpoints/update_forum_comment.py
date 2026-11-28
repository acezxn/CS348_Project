from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from api.auth.security import get_current_user
from api.forums.schemas.objects_data import Forum, ForumComment
from api.forums.schemas.requests_data import UpdateForumCommentRequest
from db.engine import get_session

router = APIRouter(tags=["Update Forum Comment"])

@router.put("/{forum_id}/comments/{forum_comment_id}", status_code=status.HTTP_200_OK)
def update_forum_comment(
    forum_id: int,
    forum_comment_id: int,
    data: UpdateForumCommentRequest,
    session: Session = Depends(get_session),
    _current_user: str = Depends(get_current_user)    
):
    statement = select(Forum).where(Forum.id == forum_id)
    forum = session.exec(statement).first()
    
    if not forum:
        raise HTTPException(status_code=404, detail="Forum not found")
    
    statement = select(ForumComment).where(ForumComment.id == forum_comment_id)
    forum_comment = session.exec(statement).first()
    if not forum_comment:
        raise HTTPException(status_code=404, detail="Forum comment not found")
    
    if forum_comment.forum_id != forum_id:
        raise HTTPException(status_code=400, detail="Forum comment does not belong to the specified forum")
    
    if forum_comment.author_user_id != _current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this forum comment")

    forum_comment.message = data.message
    
    session.add(forum_comment)
    session.commit()
    session.refresh(forum_comment)
    return forum_comment