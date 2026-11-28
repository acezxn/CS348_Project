from sqlalchemy import UniqueConstraint, Index
from sqlmodel import SQLModel, Field

class Tag(SQLModel, table=True):
    __table_args__ = (
        Index("uq_idx_tag_type_name", "type", "name", unique=True),
    )

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field()
    type: str = Field()