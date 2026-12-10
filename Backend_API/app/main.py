from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.core.config import OUTPUT_DIR
from app.api.routes.segmentation import router as segmentation_router
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Bengkel2.0 API",
    description="Backend Customer Segmentation Bengkel2.0",
    version="1.0.0"
)

origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrasi endpoint
app.include_router(segmentation_router)

# Akses file hasil CSV
app.mount(
    "/hasil",
    StaticFiles(directory=str(OUTPUT_DIR)),
    name="hasil"
)

@app.get("/")
def home():

    return {
        "status": "online",
        "message": "Bengkel2.0 API berjalan."
    }
