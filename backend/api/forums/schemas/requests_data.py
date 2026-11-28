from pydantic import BaseModel, Field

class CreateForumRequest(BaseModel):
    title: str = Field(..., description="Title of the forum")
    description: str = Field(..., description="Description of the forum")
    
class CreateForumCommentRequest(BaseModel):
    message: str = Field(..., description="Message of the comment")
    forum_id: int = Field(..., description="ID of the forum the comment belongs to")
    
class UpdateForumRequest(BaseModel):
    title: str = Field(..., description="Title of the forum")
    description: str = Field(..., description="Description of the forum")
    
class UpdateForumCommentRequest(BaseModel):
    message: str = Field(..., description="Message of the comment")
    
class DeleteForumRequest(BaseModel):
    id: int = Field(..., description="ID of the forum to delete")

class DeleteForumCommentRequest(BaseModel):
    id: int = Field(..., description="ID of the forum comment to delete")
