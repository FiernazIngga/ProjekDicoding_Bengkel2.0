import numpy as np
import pandas as pd

def normalize_id(series):
    return series.astype("string").str.strip()

def preprocess_data(service, pelanggan):
    required_service = [
        "NoService",
        "NoPelanggan",
        "Tanggal",
        "TotalAkhir"
    ]

    required_pelanggan = [
        "NoPelanggan",
        "NamaPelanggan"
    ]

    for column in required_service:
        if column not in service.columns:
            raise ValueError(
                f"Kolom {column} tidak ditemukan di TBLService."
            )

    for column in required_pelanggan:
        if column not in pelanggan.columns:
            raise ValueError(
                f"Kolom {column} tidak ditemukan di TBLPelanggan."
            )

    service["NoService"] = normalize_id(service["NoService"])
    service["NoPelanggan"] = normalize_id(service["NoPelanggan"])
    pelanggan["NoPelanggan"] = normalize_id(pelanggan["NoPelanggan"])
    service["Tanggal"] = pd.to_datetime(service["Tanggal"], errors="coerce")
    service["TotalAkhir"] = pd.to_numeric(service["TotalAkhir"], errors="coerce")

    service_customer = service.dropna(
        subset=[
            "NoService",
            "NoPelanggan",
            "Tanggal",
            "TotalAkhir"
        ]
    ).copy()

    if service_customer.empty:
        raise ValueError("Tidak ada transaksi valid.")

    pelanggan = pelanggan.dropna(subset=["NoPelanggan"]).copy()

    if pelanggan["NoPelanggan"].duplicated().any():
        raise ValueError(
            "Ditemukan ID pelanggan duplikat."
        )

    reference_date = (
        service_customer["Tanggal"].max()
        + pd.Timedelta(days=1)
    )

    rfm = service_customer.groupby(
        "NoPelanggan"
    ).agg(
        Recency=("Tanggal", lambda x: (reference_date - x.max()).days),
        Frequency=("NoService", "nunique"),
        Monetary=("TotalAkhir", "sum")
    ).reset_index()

    rfm = rfm.merge(
        pelanggan[
            ["NoPelanggan", "NamaPelanggan"]
        ],
        on="NoPelanggan",
        how="left",
        validate="one_to_one"
    )

    rfm = rfm[
        [
            "NoPelanggan",
            "NamaPelanggan",
            "Recency",
            "Frequency",
            "Monetary"
        ]
    ]

    if rfm.empty:
        raise ValueError("Hasil RFM kosong.")
    if not np.isfinite(
        rfm[["Recency", "Frequency", "Monetary"]]
        .to_numpy(dtype=float)
    ).all():
        raise ValueError("RFM mengandung nilai tidak valid.")
    if (rfm["Recency"] < 0).any():
        raise ValueError("Recency tidak boleh negatif.")
    if (rfm["Frequency"] < 1).any():
        raise ValueError("Frequency tidak valid.")

    return rfm
