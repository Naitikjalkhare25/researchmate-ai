from fastapi import APIRouter, HTTPException
from app.schemas.models import RecommendRequest, RecommendResponse
from app.services.recommender import recommend
from app.monitoring import metrics
from mlflow_tracking import experiments
import time

router = APIRouter(prefix="/recommend", tags=["recommend"])


@router.post("", response_model=RecommendResponse)
def get_recommendations(req: RecommendRequest):
    start = time.time()
    try:
        papers = [p.model_dump() for p in req.papers]
        recs = recommend(req.objective, papers, req.weights)
        duration_ms = (time.time() - start) * 1000

        # Log to MLflow
        try:
            experiments.log_recommendation_run(
                objective=req.objective,
                num_candidates=len(papers),
                num_results=len(recs),
                weights=req.weights,
                duration_ms=duration_ms,
            )
        except Exception:
            pass  # MLflow failure should not break the response

        metrics.record("/recommend", True, duration_ms, len(req.objective))

        return {
            "objective": req.objective,
            "recommendations": recs,
            "totalCandidates": len(papers),
            "modelUsed": "all-MiniLM-L6-v2",
            "weights": req.weights,
            "disclaimer": (
                "Relevance scores reflect semantic and keyword similarity to your objective. "
                "They do not represent scientific quality, impact, or peer-review status."
            ),
        }
    except Exception as e:
        metrics.record("/recommend", False, (time.time() - start) * 1000)
        raise HTTPException(status_code=500, detail=str(e))
