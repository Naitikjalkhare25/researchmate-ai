"""
ResearchMate AI — FastAPI Service
Handles PDF analysis, semantic recommendations, paper comparison, and gap finding.
"""
import logging
import sys
import os

# Allow imports from ai-service root
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.routers import health, analyze, recommend, compare
from app.services.embeddings import load_model

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the embedding model once at startup."""
    logger.info("Starting ResearchMate AI service...")
    load_model()
    logger.info("Service ready.")
    yield
    logger.info("Shutting down.")


app = FastAPI(
    title="ResearchMate AI Service",
    description="Semantic recommendation, PDF analysis, and research gap finding.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5000", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(recommend.router)
app.include_router(compare.router)


@app.get("/")
def root():
    return {"message": "ResearchMate AI Service", "docs": "/docs", "health": "/health"}
