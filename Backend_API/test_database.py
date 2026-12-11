
import os

from dotenv import load_dotenv
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import User


load_dotenv()


def create_initial_admin():
    email = os.getenv("INITIAL_ADMIN_EMAIL")
    password = os.getenv("INITIAL_ADMIN_PASSWORD")

    # Validasi konfigurasi
    if not email or not password:
        print("Email atau password awal belum diatur di .env")
        return

    db: Session = SessionLocal()

    try:
        # Pastikan belum ada akun sebelumnya
        existing_user = db.query(User).first()

        if existing_user:
            print("Akun sudah tersedia. Pembuatan akun awal dibatalkan.")
            return

        # Hash password sebelum disimpan
        hashed_password = hash_password(password)

        # Membuat akun awal
        initial_user = User(
            email=email,
            password_hash=hashed_password,
            is_initialized=False
        )

        db.add(initial_user)
        db.commit()

        print("Akun awal berhasil dibuat!")
        print(f"Email: {email}")
        print("Password: tersimpan dalam bentuk hash Argon2.")

    except Exception as error:
        db.rollback()
        print("Gagal membuat akun awal:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_initial_admin()
