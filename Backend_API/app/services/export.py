import numpy as np
import pandas as pd
from app.core.config import OUTPUT_DIR


def create_cluster_profile(rfm_final, service_clean, detail_item_joined):

    rfm_enriched = rfm_final.copy()

    service_segmen = service_clean.merge(
        rfm_enriched[["NoPelanggan", "Cluster", "Segment"]],
        on="NoPelanggan",
        how="inner",
    )
    
    cust_service = (
        service_segmen.groupby("NoPelanggan")
        .agg(
            TotalBelanjaSparepart=("SubTotalItem", "sum"),
            TotalBelanjaJasa=("SubTotalJasa", "sum"),
        )
        .reset_index()
    )

    detail_segmen = detail_item_joined.merge(
        rfm_enriched[["NoPelanggan", "Cluster", "Segment"]],
        on="NoPelanggan",
        how="inner",
    )

    cust_item = (
        detail_segmen.groupby("NoPelanggan")
        .agg(TotalQtyItem=("Quantity", "sum"))
        .reset_index()
    )

    rfm_enriched = (
        rfm_enriched
        .merge(cust_service, on="NoPelanggan", how="left")
        .merge(cust_item, on="NoPelanggan", how="left")
    )

    for col in ["TotalBelanjaSparepart", "TotalBelanjaJasa", "TotalQtyItem"]:
        rfm_enriched[col] = rfm_enriched[col].fillna(0.0)

    rfm_enriched["RataRataTransaksi"] = (
        rfm_enriched["Monetary"] / rfm_enriched["Frequency"]
    )
    
    rfm_enriched["RataRataItemPerServis"] = (
        rfm_enriched["TotalQtyItem"] / rfm_enriched["Frequency"]
    )

    profil = rfm_enriched.groupby(
        ["Cluster", "Segment"]
    ).agg(
        TotalPelanggan=(
            "NoPelanggan",
            "count"
        ),
        RataRataRecency=(
            "Recency",
            "mean"
        ),
        RataRataFrequency=(
            "Frequency",
            "mean"
        ),
        RataRataMonetary=(
            "Monetary",
            "mean"
        ),
        RataRataNilaiTransaksi=(
            "RataRataTransaksi", 
            "mean"
        ),
        MedianNilaiTransaksi=(
            "RataRataTransaksi", 
            "median"
        ),
        TotalBelanjaSparepart=(
            "TotalBelanjaSparepart", 
            "sum"
        ),
        TotalBelanjaJasa=(
            "TotalBelanjaJasa", 
            "sum"
        ),
        RataRataItemPerServis=(
            "RataRataItemPerServis", 
            "mean"
        )
    ).reset_index()

    total_jasa_item = profil["TotalBelanjaSparepart"] + profil["TotalBelanjaJasa"]
    profil["ProporsiBelanjaSparepart"] = np.where(
        total_jasa_item > 0,
        profil["TotalBelanjaSparepart"] / total_jasa_item * 100,
        0.0,
    )
    profil = profil.drop(columns=["TotalBelanjaSparepart", "TotalBelanjaJasa"])

    top_sparepart_rows = []
    top5_map = {}
    top3_kategori_map = {}

    for cl in sorted(rfm_enriched["Cluster"].unique()):
        seg_name = rfm_enriched.loc[rfm_enriched["Cluster"] == cl, "Segment"].iloc[0]
        sub_dt = detail_segmen[detail_segmen["Cluster"] == cl]

        if sub_dt.empty:
            top5_map[cl] = "-"
            top3_kategori_map[cl] = "-"
            continue

        top_items = (
            sub_dt.groupby(["NoItem", "NamaItem", "Jenis"], dropna=False)
            .agg(
                FrekuensiTransaksi=("NoService", "nunique"),
                TotalQty=("Quantity", "sum"),
                TotalPenjualan=("Total", "sum"),
            )
            .reset_index()
            .sort_values(["FrekuensiTransaksi", "TotalPenjualan"], ascending=False)
        )

        top5 = top_items.head(5)
        top5_map[cl] = ", ".join(
            f"{r['NamaItem']} ({int(r['FrekuensiTransaksi'])}x)"
            for _, r in top5.iterrows()
        )

        for rank, (_, r) in enumerate(top5.iterrows(), start=1):
            top_sparepart_rows.append({
                "Cluster": int(cl),
                "Segment": seg_name,
                "Peringkat": rank,
                "NoItem": r["NoItem"],
                "NamaItem": r["NamaItem"],
                "Jenis": r["Jenis"],
                "FrekuensiTransaksi": int(r["FrekuensiTransaksi"]),
                "TotalQty": round(float(r["TotalQty"]), 2),
                "TotalPenjualan": round(float(r["TotalPenjualan"]), 2),
            })

        top_jenis = (
            sub_dt.groupby("Jenis")["NoService"]
            .nunique()
            .sort_values(ascending=False)
            .head(3)
            .index.astype(str)
            .tolist()
        )
        top3_kategori_map[cl] = ", ".join(top_jenis) if top_jenis else "-"

    profil["Top5Sparepart"] = profil["Cluster"].map(top5_map).fillna("-")
    profil["Top3Kategori"] = profil["Cluster"].map(top3_kategori_map).fillna("-")

    num_cols = profil.select_dtypes(include=[np.number]).columns
    profil[num_cols] = profil[num_cols].round(2)

    pola_sparepart_df = pd.DataFrame(top_sparepart_rows)
    return profil, pola_sparepart_df


def export_results(rfm_final, profil_access, pola_sparepart_df=None):
    nama_hasil = "hasil_segmentasi_access.csv"
    nama_profil = "profil_cluster_access.csv"
    nama_sparepart = "pola_sparepart_access.csv"

    rfm_final.to_csv(OUTPUT_DIR / nama_hasil, index=False, encoding="utf-8-sig")
    profil_access.to_csv(OUTPUT_DIR / nama_profil, index=False, encoding="utf-8-sig")

    if pola_sparepart_df is not None and not pola_sparepart_df.empty:
        pola_sparepart_df.to_csv(OUTPUT_DIR / nama_sparepart, index=False, encoding="utf-8-sig")

    return {
        "hasil_segmentasi": nama_hasil,
        "profil_cluster": nama_profil,
        "pola_sparepart": nama_sparepart,
    }