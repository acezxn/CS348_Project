from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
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
    current_user: User = Depends(get_current_user),
):
    forum = session.get(Forum, forum_id)
    if forum is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum not found")

    require_group_member(session, current_user, forum.group_id)

    comment = session.get(ForumComment, forum_comment_id)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Forum comment not found")
    if comment.forum_id != forum_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Forum comment does not belong to the specified forum")
    if comment.author_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update this forum comment")

    comment.message = data.message.strip()
    session.add(comment)
    session.commit()
    session.refresh(comment)
    return comment