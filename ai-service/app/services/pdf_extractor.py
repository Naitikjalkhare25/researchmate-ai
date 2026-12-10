"""
PDF text extraction using PyMuPDF (fitz).
Extractive only — no LLM generation.
"""
try:
    import pymupdf as fitz  # PyMuPDF 2.x
except ImportError:
    import fitz  # PyMuPDF 1.x fallback
import re
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)


def extract_text(file_path: str) -> Dict[str, Any]:
    """Extract full text and metadata from a PDF file."""
    try:
        doc = fitz.open(file_path)
        pages_text = []
        for page in doc:
            pages_text.append(page.get_text("text"))
        doc.close()

        full_text = "\n".join(pages_text)
        word_count = len(full_text.split())
        page_count = len(pages_text)

        if word_count < 50:
            return {
                "success": False,
                "error": "Could not extract sufficient text. The PDF may be scanned. OCR (e.g. Tesseract) is required for image-based PDFs.",
                "word_count": word_count,
                "page_count": page_count,
            }

        return {
            "success": True,
            "full_text": full_text,
            "pages": pages_text,
            "word_count": word_count,
            "page_count": page_count,
        }
    except Exception as e:
        logger.error(f"PDF extraction error: {e}")
        return {"success": False, "error": str(e), "word_count": 0, "page_count": 0}
