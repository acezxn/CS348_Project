from pydantic import BaseModel, Field

class CreateForumRequest(BaseModel):
    group_id: int = Field(..., gt=0, description="ID of the target group")
    title: str = Field(..., min_length=1, max_length=200, description="Title of the forum")
    description: str = Field(..., min_length=1, max_length=5000, description="Description of the forum")
    
class CreateForumCommentRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000, description="Message of the comment")
    forum_id: int = Field(..., gt=0, description="ID of the forum the comment belongs to")
    
class UpdateForumRequest(BaseModel):
    group_id: int = Field(..., gt=0, description="ID of the target group")
    title: str = Field(..., min_length=1, max_length=200, description="Title of the forum")
    description: str = Field(..., min_length=1, max_length=5000, description="Description of the forum")
    
class UpdateForumCommentRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000, description="Message of the comment")
    
class DeleteForumRequest(BaseModel):
    id: int = Field(..., gt=0, description="ID of the forum to delete")

class DeleteForumCommentRequest(BaseModel):
    id: int = Field(..., gt=0, description="ID of the forum comment to delete")
