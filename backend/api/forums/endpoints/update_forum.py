from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum
from api.forums.schemas.requests_data import UpdateForumRequest
from db.engine import get_session

router = APIRouter(tags=["Update Forum"])


@router.put("/{forum_id}", status_code=status.HTTP_200_OK)
def update_forum(
    forum_id: int,
    data: UpdateForumRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    if data.group_id != forum.group_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Forum cannot be moved to another group")
    if forum.author_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update this forum")

    forum.title = data.title.strip()
    forum.description = data.description.strip()
    session.add(forum)
    session.commit()
    session.refresh(forum)
    return forum
