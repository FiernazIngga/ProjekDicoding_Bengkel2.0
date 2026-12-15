from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes.segmentation import router as segmentation_router
from app.api.routes.auth import router as auth_router

app = FastAPI(
    title="Bengkel2.0 API",
    description="Backend Customer Segmentation Bengkel2.0",
    version="1.0.0"
)

origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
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
app.include_router(auth_router)


@app.get("/")
def home():
    return {
        "status": "online",
        "message": "Bengkel2.0 API berjalan."
    }
