from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.core.database import Base

class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    device_name = Column(String(255))

    token_hash = Column(
        String(255),
        unique=True,
        nullable=False
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    last_activity = Column(
        DateTime,
        server_default=func.now()
    )

    expires_at = Column(
        DateTime,
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )
