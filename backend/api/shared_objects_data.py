from sqlalchemy import UniqueConstraint
from sqlmodel import SQLModel, Field

class Tag(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("name", "type", name="uq_tag_name_type"),)

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    type: str = Field(index=True)