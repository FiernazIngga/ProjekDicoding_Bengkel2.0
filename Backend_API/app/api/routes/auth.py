
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password, verify_password
from app.models import User, UserSession
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    InitializeAccountRequest,
    InitializeAccountResponse,
    ChangeCredentialsRequest,
    ChangeCredentialsResponse
)
from datetime import datetime, timedelta
from app.core.security import hash_token, create_access_token
from app.core.auth_dependencies import get_current_session

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

# LOGIN
@router.post("/login", response_model=LoginResponse)
def login(
    request: LoginRequest,
    db: Session = Depends(get_db)
):
    # 1. Cari akun
    user = db.query(User).filter(
        User.email == request.email
    ).with_for_update().first()

    # 2. Verifikasi email dan password
    if not user or not verify_password(
        request.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Email atau password salah."
        )

    # 3. Jika akun belum diinisialisasi
    if not user.is_initialized:
        return LoginResponse(
            message="Akun harus melakukan inisialisasi terlebih dahulu.",
            requires_initialization=True
        )

    # 4. Waktu sekarang (UTC)
    now = datetime.utcnow()

    try:
        # 5. Nonaktifkan sesi yang sudah kedaluwarsa
        db.query(UserSession).filter(
            UserSession.user_id == user.id,
            UserSession.is_active == True,
            UserSession.expires_at <= now
        ).update(
            {"is_active": False},
            synchronize_session=False
        )

        # 6. Hitung sesi aktif
        active_sessions = db.query(UserSession).filter(
            UserSession.user_id == user.id,
            UserSession.is_active == True,
            UserSession.expires_at > now
        ).count()

        # 7. Batasi maksimal dua perangkat
        if active_sessions >= 2:
            db.rollback()

            raise HTTPException(
                status_code=403,
                detail="Maksimal dua perangkat sudah digunakan."
            )

        # 8. Buat token baru
        access_token = create_access_token()

        # 9. Simpan hash token ke database
        new_session = UserSession(
            user_id=user.id,
            device_name=request.device_name or "Perangkat tidak diketahui",
            token_hash=hash_token(access_token),
            created_at=now,
            last_activity=now,
            expires_at=now + timedelta(days=7),
            is_active=True
        )

        db.add(new_session)
        db.commit()

        # 10. Kirim token asli ke frontend
        return LoginResponse(
            message="Login berhasil.",
            access_token=access_token,
            token_type="bearer",
            requires_initialization=False
        )

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat membuat sesi login."
        )


# INITIALIZE ACCOUNT
@router.post(
    "/initialize",
    response_model=InitializeAccountResponse
)
def initialize_account(
    request: InitializeAccountRequest,
    db: Session = Depends(get_db)
):
    # 1. Cari akun berdasarkan email saat ini
    user = db.query(User).filter(
        User.email == request.current_email
    ).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kredensial saat ini tidak valid."
        )
    # 2. Pastikan akun belum diinisialisasi
    if user.is_initialized:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Akun sudah diinisialisasi."
        )
    # 3. Verifikasi password saat ini
    if not verify_password(
        request.current_password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kredensial saat ini tidak valid."
        )
    # 4. Periksa konfirmasi password baru
    if request.new_password != request.confirm_new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Konfirmasi password baru tidak cocok."
        )
    # 5. Pastikan password baru berbeda
    if verify_password(
        request.new_password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password baru harus berbeda dari password saat ini."
        )
    # 6. Periksa apakah email baru sudah digunakan
    existing_email = db.query(User).filter(
        User.email == request.new_email,
        User.id != user.id
    ).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email sudah digunakan."
        )
    try:
        # 7. Perbarui email dan password
        user.email = request.new_email
        user.password_hash = hash_password(request.new_password)
        user.is_initialized = True
        # 8. Nonaktifkan seluruh sesi yang mungkin sudah ada
        db.query(UserSession).filter(
            UserSession.user_id == user.id,
            UserSession.is_active == True
        ).update(
            {"is_active": False},
            synchronize_session=False
        )

        db.commit()
        db.refresh(user)

        return InitializeAccountResponse(
            message="Inisialisasi akun berhasil.",
            email=user.email,
            initialized=user.is_initialized
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gagal memperbarui akun."
        )

@router.post("/logout")
def logout(
    current_session: UserSession = Depends(get_current_session),
    db: Session = Depends(get_db)
):
    current_session.is_active = False
    db.commit()
    return {
        "message": "Logout berhasil."
    }


# CHANGE EMAIL AND PASSWORD
@router.patch(
    "/change-credentials",
    response_model=ChangeCredentialsResponse
)
def change_credentials(
    request: ChangeCredentialsRequest,
    current_session: UserSession = Depends(get_current_session),
    db: Session = Depends(get_db)
):
    # 1. Ambil akun berdasarkan sesi login yang sedang digunakan
    user = db.query(User).filter(
        User.id == current_session.user_id
    ).with_for_update().first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Akun tidak ditemukan."
        )

    # 2. Verifikasi email saat ini
    # 3. Verifikasi password saat ini
    if (
        user.email.casefold() != request.current_email.casefold()
        or not verify_password(
            request.current_password,
            user.password_hash
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password saat ini salah."
        )

    # 4. Pastikan password baru dan konfirmasinya cocok
    if request.new_password != request.confirm_new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Konfirmasi password baru tidak cocok."
        )

    # 5. Pastikan password baru berbeda dari password lama
    if verify_password(
        request.new_password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password baru harus berbeda dari password saat ini."
        )

    # 6. Periksa apakah email baru sudah digunakan akun lain
    existing_email = db.query(User).filter(
        User.email == request.new_email,
        User.id != user.id
    ).first()

    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email baru sudah digunakan."
        )

    try:
        # 7. Perbarui email dan password
        user.email = str(request.new_email)
        user.password_hash = hash_password(request.new_password)

        # 8. Nonaktifkan seluruh sesi login akun ini
        db.query(UserSession).filter(
            UserSession.user_id == user.id,
            UserSession.is_active == True
        ).update(
            {"is_active": False},
            synchronize_session=False
        )

        # 9. Simpan perubahan
        db.commit()
        db.refresh(user)

        return ChangeCredentialsResponse(
            message="Email dan password berhasil diperbarui. Silakan login kembali.",
            email=user.email,
            requires_relogin=True
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email baru sudah digunakan."
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Terjadi kesalahan saat memperbarui kredensial."
        )
