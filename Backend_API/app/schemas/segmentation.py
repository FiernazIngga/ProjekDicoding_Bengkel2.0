
from pydantic import BaseModel
from typing import Dict, List, Any


class SegmentationResponse(BaseModel):
    status: str
    message: str
    total_pelanggan: int

    distribusi_segmentasi: Dict[str, int]

    data: List[Dict[str, Any]]
    profil: List[Dict[str, Any]]

    hasil_segmentasi: str
    profil_cluster: str
