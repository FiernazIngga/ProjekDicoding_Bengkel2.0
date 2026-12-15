import pandas as pd
from pathlib import Path
from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from app.services.access_reader import extract_access
from app.services.preprocessing import preprocess_data
from app.services.segmentation import predict_segmentation
from app.services.export import (
    create_cluster_profile,
    export_results
)
from app.schemas.segmentation import SegmentationResponse
from app.core.auth_dependencies import get_current_session
from app.models import UserSession
from fastapi.responses import FileResponse
from app.core.config import UPLOAD_DIR, OUTPUT_DIR


def df_to_records_safe(df: pd.DataFrame):
    return (
        df.astype(object)
        .where(pd.notna(df), None)
        .to_dict(orient="records")
    )

router = APIRouter(
    prefix="/segmentasi",
    tags=["Customer Segmentation"]
)

@router.post("/", response_model=SegmentationResponse)
async def segmentasi(
    file: UploadFile = File(...),
    current_session: UserSession = Depends(get_current_session)
):
    if Path(file.filename or "").suffix.lower() != ".mdb":
        raise HTTPException(
            status_code=400,
            detail="File harus berformat .mdb."
        )
    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S_%f"
    )
    process_id = uuid4().hex[:8]
    input_path = UPLOAD_DIR / (
        f"database_{timestamp}_{process_id}.mdb"
    )

    try:
        with input_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                buffer.write(chunk)

        service, pelanggan, detail_service, item = extract_access(
            input_path
        )

        rfm, service_clean, detail_item_joined = preprocess_data(
            service, 
            pelanggan, 
            detail_service, 
            item
        )

        rfm_final = predict_segmentation(rfm)

        profil_access, pola_sparepart_df = create_cluster_profile(
            rfm_final, service_clean, detail_item_joined
        )

        files = export_results(
            rfm_final, 
            profil_access, 
            pola_sparepart_df
        )

        distribusi = {
            str(key): int(value)
            for key, value in
            rfm_final["Segment"].value_counts().items()
        }

        
        return SegmentationResponse(
            status="success",
            message="Segmentasi berhasil dilakukan.",
            total_pelanggan=len(rfm_final),
            distribusi_segmentasi=distribusi,
            data=df_to_records_safe(rfm_final),
            profil=df_to_records_safe(profil_access),
            pola_sparepart=df_to_records_safe(pola_sparepart_df),
            hasil_segmentasi=f"/segmentasi/download/{files['hasil_segmentasi']}",
            profil_cluster=f"/segmentasi/download/{files['profil_cluster']}",
            file_pola_sparepart=f"/segmentasi/download/{files['pola_sparepart']}",
        )

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:

        await file.close()

        if input_path.exists():
            input_path.unlink()


@router.get("/download/{filename}")
def download_result(
    filename: str,
    current_session: UserSession = Depends(get_current_session)
):
    if Path(filename).name != filename:
        raise HTTPException(
            status_code=400,
            detail="Nama file tidak valid."
        )

    if Path(filename).suffix.lower() != ".csv":
        raise HTTPException(
            status_code=400,
            detail="Hanya file CSV yang dapat diunduh."
        )

    file_path = (OUTPUT_DIR / filename).resolve()

    if file_path.parent != OUTPUT_DIR.resolve():
        raise HTTPException(
            status_code=400,
            detail="Lokasi file tidak valid."
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="File hasil segmentasi tidak ditemukan."
        )

    return FileResponse(
        path=str(file_path),
        media_type="text/csv",
        filename=filename
    )


@router.get("/hasil-terakhir")
def get_latest_result(
    current_session: UserSession = Depends(get_current_session)
):
   

    hasil_path = OUTPUT_DIR / "hasil_segmentasi_access.csv"
    profil_path = OUTPUT_DIR / "profil_cluster_access.csv"
    pola_path = OUTPUT_DIR / "pola_sparepart_access.csv"
    pola_sparepart = []
    

    # Periksa keberadaan kedua file
    if not hasil_path.is_file() or not profil_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Belum ada hasil segmentasi yang tersimpan."
        )

    try:
        # Baca file CSV
        hasil_df = pd.read_csv(
            hasil_path,
            encoding="utf-8-sig"
        )

        profil_df = pd.read_csv(
            profil_path,
            encoding="utf-8-sig"
        )

        if pola_path.is_file() and pola_path.stat().st_size > 0:
                pola_df = pd.read_csv(pola_path, encoding="utf-8-sig")
                pola_sparepart = df_to_records_safe(pola_df)

        # Hitung distribusi segmentasi
        distribusi = {
            str(key): int(value)
            for key, value in
            hasil_df["Segment"].value_counts().items()
        }

        # Ubah NaN menjadi None agar bisa dikirim sebagai JSON
        data = (
            hasil_df.astype(object)
            .where(pd.notna(hasil_df), None)
            .to_dict(orient="records")
        )

        profil = (
            profil_df.astype(object)
            .where(pd.notna(profil_df), None)
            .to_dict(orient="records")
        )

        return {
            "status": "success",
            "message": "Hasil segmentasi terakhir berhasil dimuat.",
            "total_pelanggan": len(hasil_df),
            "distribusi_segmentasi": distribusi,
            "data": data,
            "profil": profil,
            "pola_sparepart": pola_sparepart
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal membaca hasil segmentasi: {str(e)}"
        )
