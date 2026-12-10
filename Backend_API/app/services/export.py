from app.core.config import OUTPUT_DIR


def create_cluster_profile(rfm_final):

    profil = rfm_final.groupby(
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
        )
    ).reset_index()

    return profil


def export_results(rfm_final, profil_access):

    # Nama file tetap
    nama_hasil = "hasil_segmentasi_access.csv"
    nama_profil = "profil_cluster_access.csv"

    output_path = OUTPUT_DIR / nama_hasil
    profil_path = OUTPUT_DIR / nama_profil

    rfm_final.to_csv(
        output_path,
        index=False,
        encoding="utf-8-sig"
    )

    profil_access.to_csv(
        profil_path,
        index=False,
        encoding="utf-8-sig"
    )

    return {
        "hasil_segmentasi": nama_hasil,
        "profil_cluster": nama_profil
    }