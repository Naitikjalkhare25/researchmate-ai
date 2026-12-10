from fastapi import APIRouter, HTTPException
from app.schemas.models import FileAnalyzeRequest
from app.services.pdf_extractor import extract_text
from app.services.text_analyzer import analyze_paper
from app.monitoring import metrics
import time

router = APIRouter(prefix="/analyze", tags=["analyze"])


@router.post("/file")
def analyze_file(req: FileAnalyzeRequest):
    start = time.time()
    try:
        extraction = extract_text(req.file_path)
        if not extraction["success"]:
            metrics.record("/analyze/file", False, (time.time() - start) * 1000)
            raise HTTPException(status_code=422, detail=extraction["error"])

        result = analyze_paper(extraction["full_text"], req.file_name)
        result["word_count"] = extraction["word_count"]
        result["page_count"] = extraction["page_count"]

        metrics.record("/analyze/file", True, (time.time() - start) * 1000, extraction["word_count"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        metrics.record("/analyze/file", False, (time.time() - start) * 1000)
        raise HTTPException(status_code=500, detail=str(e))
