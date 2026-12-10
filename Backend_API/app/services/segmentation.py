
import joblib
import numpy as np

from app.core.config import MODEL_PATH

if not MODEL_PATH.exists():
    raise RuntimeError(
        f"Model tidak ditemukan: {MODEL_PATH}"
    )

model_artifact = joblib.load(MODEL_PATH)

scaler = model_artifact["scaler"]
kmeans_final = model_artifact["kmeans"]

rfm_features = model_artifact["features"]
log_features = model_artifact["log_features"]

segment_mapping = model_artifact["segment_mapping"]

def predict_segmentation(rfm):
    rfm_final = rfm.copy()

    for col in log_features:
        if (rfm_final[col] <= -1).any():
            raise ValueError(
                f"Nilai {col} tidak valid untuk log1p."
            )
        
        rfm_final[col] = np.log1p(
            rfm_final[col]
        )

    X_scaled = scaler.transform(
        rfm_final[rfm_features]
    )

    rfm["Cluster"] = kmeans_final.predict(
        X_scaled
    )

    rfm["Segment"] = (
        rfm["Cluster"].map(segment_mapping)
    )

    if rfm["Segment"].isna().any():
        raise ValueError(
            "Ditemukan cluster tanpa nama segmentasi."
        )

    return rfm
