from fastapi import APIRouter
from app.services.embeddings import get_model, MODEL_NAME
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
        "embedding_dimension": model.get_sentence_embedding_dimension(),
        "max_seq_length": model.max_seq_length,
        "device": str(model.device),
        "note": "Pre-trained model from sentence-transformers. Not trained from scratch.",
    }


@router.get("/metrics")
def metrics():
    return get_metrics()
