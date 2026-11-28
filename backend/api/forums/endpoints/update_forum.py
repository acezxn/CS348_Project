from fastapi import APIRouter, Depends, HTTPException, status
from api.auth.security import get_current_user
from sqlmodel import Session, select
from api.forums.schemas.objects_data import Forum
from api.forums.schemas.requests_data import UpdateForumRequest
from db.engine import get_session

router = APIRouter(tags=["Update Forum"])

@router.put("/{forum_id}", status_code=status.HTTP_200_OK)
def update_forum(
    forum_id: int,
    data: UpdateForumRequest,
    session: Session = Depends(get_session),
    _current_user: str = Depends(get_current_user)
):
    statement = select(Forum).where(Forum.id == forum_id)
    forum = session.exec(statement).first()
    if not forum:
        raise HTTPException(status_code=404, detail="Forum not found")
    
    if forum.author_user_id != _current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this forum")
    
    forum.title = data.title
    forum.description = data.description
    
    session.add(forum)
    session.commit()
    session.refresh(forum)
    return forum