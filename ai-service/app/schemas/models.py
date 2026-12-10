from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class PaperInput(BaseModel):
    paperId: str
    title: str
    abstract: Optional[str] = ""
    authors: Optional[List[str]] = []
    publicationYear: Optional[int] = None
    source: Optional[str] = ""
    category: Optional[str] = ""
    doi: Optional[str] = None
    externalUrl: Optional[str] = None
    citationCount: Optional[int] = 0


class RecommendRequest(BaseModel):
    objective: str = Field(..., min_length=5)
    papers: List[PaperInput]
    weights: Optional[Dict[str, float]] = {"semantic": 0.7, "keyword": 0.2, "recency": 0.1}


class CompareRequest(BaseModel):
    papers: List[PaperInput]


class GapsRequest(BaseModel):
    papers: List[PaperInput]


class FileAnalyzeRequest(BaseModel):
    file_path: str
    file_name: str


class RecommendedPaper(BaseModel):
    paperId: str
    title: str
    authors: List[str]
    publicationYear: Optional[int]
    source: str
    externalUrl: Optional[str]
    citationCount: int
    relevanceScore: float
    semanticScore: float
    keywordScore: float
    recencyScore: float
    explanation: str
    matchedKeywords: List[str]


class RecommendResponse(BaseModel):
    objective: str
    recommendations: List[RecommendedPaper]
    totalCandidates: int
    modelUsed: str
    weights: Dict[str, float]
    disclaimer: str
