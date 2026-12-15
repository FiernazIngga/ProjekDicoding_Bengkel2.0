import numpy as np
import pandas as pd

def normalize_id(series):
    return series.astype("string").str.strip()

def prepare_sparepart_detail(service_customer, detail_servis, item):
    detail = detail_servis.copy()
    master_item = item.copy()

    detail["NoService"] = normalize_id(detail["NoService"])
    detail["NoItem"] = normalize_id(detail["NoItem"])
    detail["Quantity"] = pd.to_numeric(detail["Quantity"], errors="coerce").fillna(0)
    detail["Total"] = pd.to_numeric(detail["Total"], errors="coerce").fillna(0)

    detail = detail.dropna(subset=["NoService", "NoItem"])

    master_item["NoItem"] = normalize_id(master_item["NoItem"])
    master_item = (
        master_item.dropna(subset=["NoItem"])
        .drop_duplicates(subset=["NoItem"])
    )

    service_keys = service_customer[["NoService", "NoPelanggan"]].drop_duplicates("NoService")

    detail_item_joined = (
        detail.merge(service_keys, on="NoService", how="inner")
        .merge(master_item[["NoItem", "NamaItem", "Jenis"]], on="NoItem", how="left")
    )

    detail_item_joined["NamaItem"] = detail_item_joined["NamaItem"].fillna("Tidak Diketahui")
    detail_item_joined["Jenis"] = detail_item_joined["Jenis"].fillna("Lainnya")

    return detail_item_joined


def preprocess_data(service, pelanggan, detail_servis, item):
    required_service = [
        "NoService",
        "NoPelanggan",
        "Tanggal",
        "TotalAkhir",
        "SubTotalItem",
        "SubTotalJasa",
    ]

    required_pelanggan = [
        "NoPelanggan",
        "NamaPelanggan"
    ]

    required_detail = [
        "NoService", 
        "NoItem", 
        "Quantity", 
        "Total"
    ]

    required_item = [
        "NoItem", 
        "NamaItem", 
        "Jenis"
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

    for column in required_detail:
            if column not in detail_servis.columns:
                raise ValueError(
                    f"Kolom {column} tidak ditemukan di TBLServiceItemDt."
                )

    for column in required_item:
            if column not in item.columns:
                raise ValueError(
                    f"Kolom {column} tidak ditemukan di TBLItem."
                )
    

    service["NoService"] = normalize_id(service["NoService"])
    service["NoPelanggan"] = normalize_id(service["NoPelanggan"])
    pelanggan["NoPelanggan"] = normalize_id(pelanggan["NoPelanggan"])
    service["Tanggal"] = pd.to_datetime(service["Tanggal"], errors="coerce")
    service["TotalAkhir"] = pd.to_numeric(service["TotalAkhir"], errors="coerce")
    service["SubTotalItem"] = pd.to_numeric(service["SubTotalItem"], errors="coerce").fillna(0)
    service["SubTotalJasa"] = pd.to_numeric(service["SubTotalJasa"], errors="coerce").fillna(0)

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

    detail_item_joined = prepare_sparepart_detail(
        service_customer,
        detail_servis,
        item,
    )

    service_clean = service_customer[
        ["NoService", "NoPelanggan", "SubTotalItem", "SubTotalJasa", "TotalAkhir"]
    ].copy()

    return rfm, service_clean, detail_item_joined
