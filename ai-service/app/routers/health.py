from fastapi import APIRouter
from app.services.embeddings import get_model, MODEL_NAME, get_backend
from app.monitoring.metrics import get_metrics

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok", "service": "researchmate-ai", "model": MODEL_NAME}


@router.get("/model-info")
def model_info():
    model = get_model()
    return {
        "model_name": MODEL_NAME,
        "embedding_dimension": 384,
        "backend": get_backend(),
        "device": "cpu",
        "note": "Pre-trained model. Not trained from scratch.",
    }


@router.get("/metrics")
def metrics():
    return get_metrics()
