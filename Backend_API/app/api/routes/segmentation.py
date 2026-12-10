from pathlib import Path
from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.core.config import UPLOAD_DIR
from app.services.access_reader import extract_access
from app.services.preprocessing import preprocess_data
from app.services.segmentation import predict_segmentation
from app.services.export import (
    create_cluster_profile,
    export_results
)
from app.schemas.segmentation import SegmentationResponse

router = APIRouter(
    prefix="/segmentasi",
    tags=["Customer Segmentation"]
)

@router.post("/", response_model=SegmentationResponse)
async def segmentasi(file: UploadFile = File(...)):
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
        # 1. Simpan file upload sementara
        with input_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                buffer.write(chunk)

        # 2. Ekstraksi database Access
        service, pelanggan = extract_access(
            input_path
        )

        # 3. Preprocessing dan RFM
        rfm = preprocess_data(
            service,
            pelanggan
        )

        # 4. Prediksi segmentasi
        rfm_final = predict_segmentation(rfm)

        # 5. Membuat profil cluster
        profil_access = create_cluster_profile(
            rfm_final
        )

        # 6. Ekspor CSV
        files = export_results(
            rfm_final,
            profil_access
        )

        # 7. Distribusi segmentasi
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
            data=rfm_final.to_dict(orient="records"),
            profil=profil_access.to_dict(orient="records"),
            hasil_segmentasi=f"/hasil/{files['hasil_segmentasi']}",
            profil_cluster=f"/hasil/{files['profil_cluster']}"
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
