
from pydantic import BaseModel
from typing import Dict, List, Any, Optional


class SegmentationResponse(BaseModel):
    status: str
    message: str
    total_pelanggan: int

    distribusi_segmentasi: Dict[str, int]

    data: List[Dict[str, Any]]
    profil: List[Dict[str, Any]]
    pola_sparepart: List[Dict[str, Any]] = []

    hasil_segmentasi: str
    profil_cluster: str
    file_pola_sparepart: Optional[str] = None