from datetime import datetime
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_token
from app.models import UserSession

bearer_scheme = HTTPBearer(auto_error=False)

def get_current_session(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Token autentikasi tidak ditemukan."
        )

    token_hash = hash_token(credentials.credentials)

    session = db.query(UserSession).filter(
        UserSession.token_hash == token_hash,
        UserSession.is_active == True,
        UserSession.expires_at > datetime.utcnow()
    ).first()

    if not session:
        raise HTTPException(
            status_code=401,
            detail="Sesi tidak valid atau sudah kedaluwarsa."
        )

    session.last_activity = datetime.utcnow()
    db.commit()

    return session
