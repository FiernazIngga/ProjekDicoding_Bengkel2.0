import hashlib
import secrets
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError

password_hasher = PasswordHasher()

def hash_password(password: str) -> str:
    """
    Mengubah password asli menjadi hash Argon2.
    """
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """
    Memeriksa apakah password cocok dengan hash di database.
    """
    try:
        return password_hasher.verify(hashed_password, password)
    except (VerifyMismatchError, VerificationError):
        return False

def create_access_token() -> str:
    """Membuat token acak untuk sesi login."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Menyimpan hash token, bukan token aslinya."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()