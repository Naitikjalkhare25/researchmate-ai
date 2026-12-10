# ResearchMate AI

**Your AI Research Assistant** — an end-to-end MLOps platform for discovering, analyzing, comparing, and getting recommendations for real academic research papers.

Built for an MLOps hackathon: every MLOps component (data versioning, experiment tracking, model serving, monitoring, CI/CD) is genuinely implemented and functional — no dashboards full of fake numbers.

---

## ⚠️ Data Integrity Policy (Read First)

ResearchMate AI **only uses genuine academic papers** retrieved from OpenAlex, Semantic Scholar, and arXiv.

- **Never** generates fictional papers, authors, DOIs, citations, or abstracts.
- Every paper retains its **original source URL** and **source attribution**.
- All content in the UI is labelled:
  | Label | Meaning |
  |---|---|
  | 📄 **Original Paper Content** | Verbatim from the source paper / API |
  | ✂️ **Extracted from PDF** | Text lifted from an uploaded PDF, unmodified |
  | 🤖 **AI-Generated Summary** | AI paraphrase / explanation (clearly marked) |
  | 🧪 **AI-Generated Hypothesis** | A research suggestion — NOT published research |
- If no genuine paper is available, an **empty state** is shown instead of fabricated results.
- "Open Original Paper" links appear only when a real URL exists.

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                         RESEARCHMATE AI                              │
├──────────────────┬─────────────────────┬────────────────────────────┤
│  React Frontend  │  Node.js Backend    │  Python AI Service         │
│  (Vite+Tailwind) │  (Express + JWT)    │  (FastAPI)                 │
│  :5173           │  :5000              │  :8000                     │
│                  │                     │                            │
│  12 pages:       │  /api/auth          │  POST /analyze/file        │
│  Landing, Auth,  │  /api/search        │  POST /recommend           │
│  Dashboard,     │  /api/analyze        │  POST /compare            │
│  Search,        │  /api/recommend      │  POST /gaps               │
│  Analyzer,      │  /api/saved          │  GET  /health              │
│  Compare,       │  /api/reports        │  GET  /model-info         │
│  GapFinder,     │  /api/monitoring     │  GET  /metrics            │
│  Recommend,     │  /api/gaps           │                            │
│  Saved, Reports,│  /api/compare        │  ML: all-MiniLM-L6-v2      │
│  MLOps Dashboard│  /api/dashboard      │  + cosine similarity       │
├──────────────────┴─────────────────────┴────────────────────────────┤
│                          MLOPS LAYER                                 │
│  MLflow (:5001) — experiment tracking (P@5, R@10, MRR, latency)      │
│  DVC — dataset versioning (raw → processed → evaluation)            │
│  Monitoring — real request/latency/error/drift metrics             │
│  GitHub Actions — CI on backend / ai-service / frontend             │
│  Docker Compose — MongoDB, backend, ai-service, frontend, MLflow   │
├──────────────────────────────────────────────────────────────────────┤
│                          DATA LAYER                                  │
│  MongoDB: users, papers, search_history, reports, saved_papers     │
│  Academic APIs: arXiv (no key) · OpenAlex (no key) ·                │
│                 Semantic Scholar (optional free key)                │
│  dataset/raw + dataset/processed — DVC-tracked                     │
└────────────────────────────────────────────────────────────────────┘
```

**Why MLOps matters here:** a recommendation engine is only trustworthy if you can reproduce the data it was built on (DVC), compare configurations objectively (MLflow), know when it degrades (monitoring), and redeploy it deterministically (Docker + CI). Without these, "it worked during the demo" is the whole quality story.

---

## Quick Start (Windows PowerShell)

### 0. Prerequisites
- Node.js 20+, Python 3.11+, MongoDB (Atlas free tier or local)

### 1. Setup
```powershell
# Copy env file and set your MongoDB URI + JWT secret
Copy-Item .env.example .env
notepad .env   # set MONGODB_URI and JWT_SECRET

# Backend
cd backend; npm install; cd ..

# Frontend
cd frontend; npm install; cd ..

# AI Service
cd ai-service
pip install -r requirements.txt
```

### 2. Run the three services (3 terminals)
```powershell
# Terminal 1 — Backend
cd backend; npm run dev

# Terminal 2 — AI Service (downloads model on first run, ~90 MB)
cd ai-service; uvicorn app.main:app --port 8000

# Terminal 3 — Frontend
cd frontend; npm run dev
```
- App: http://localhost:5173
- AI docs: http://localhost:8000/docs

### 3. MLOps (optional, for the full demo)
```powershell
# MLflow UI (port 5001)
mlflow ui --port 5001

# Data pipeline (ingest → preprocess)
cd ai-service
python pipelines\ingest.py --query "machine learning" --max 100
python pipelines\preprocess.py --input ..\dataset\raw\papers_raw_<timestamp>.csv

# DVC (init once, then track + reproduce)
dvc init
dvc add dataset/raw dataset/processed
dvc repro

# Offline evaluation (logs P@5, R@10, MRR to MLflow)
python pipelines\evaluate.py
```

### 4. Docker (if Docker Desktop installed)
```powershell
docker-compose up
# frontend :3000 · backend :5000 · ai-service :8000 · mlflow :5001 · mongodb :27017
```

---

## API Keys

| API | Key? | Without key |
|---|---|---|
| arXiv | None needed | Fully open |
| OpenAlex | None needed (email in `.env` improves rate limit) | 10 req/s |
| Semantic Scholar | Optional free key | 1 req/s |

The application **works with zero API keys**. Put optional keys in `.env` (never in code or git).

---

## The MLOps Pipeline (what actually runs)

1. **Ingest** (`pipelines/ingest.py`) — fetches real papers from arXiv + OpenAlex, validates records, removes duplicates (DOI + normalized title), saves `dataset/raw/papers_raw_<ts>.csv`.
2. **Preprocess** (`pipelines/preprocess.py`) — normalizes text, assigns categories, extracts keywords, saves `dataset/processed/papers_processed_<ts>.csv`.
3. **Version** (DVC) — `dvc.yaml` defines `ingest → preprocess → evaluate` stages; `dvc repro` re-runs reproducibly; dataset hashes tracked in `.dvc` pointer files.
4. **Serve** (FastAPI) — all-MiniLM-L6-v2 loaded once at startup; every `/recommend` call computes real embeddings + cosine similarity. Ranking: **70% semantic + 20% keyword + 10% recency** (all normalized 0–100; configurable per request).
5. **Track** (MLflow) — every recommendation request and every offline evaluation logs model name, ranking weights, candidate counts, latency, Precision@5, Recall@10, MRR.
6. **Evaluate** (`pipelines/evaluate.py`) — 5 hand-labelled test objectives; keyword-relevance ground truth; P@5, R@10, MRR computed and logged.
7. **Monitor** — backend middleware + AI-side metrics record every request (latency, success/failure, input length for drift detection). The MLOps page renders these live — nothing is hardcoded.
8. **Ship** (Docker + CI) — 5-service Compose file; GitHub Actions run tests/builds on every push.

### Honest scope notes
- PDF analysis is **extractive** (pattern-matched sections, quoted passages) — it is not an LLM-generated summary and is labelled as such.
- Relevance scores measure **similarity to your objective**, not scientific quality.
- Gap-finder findings reflect **only the submitted paper collection**, not the entire literature.
- Recommendation metrics are computed against a small internal labelled set, not a public benchmark.

---

## Project Structure

```
ResearchMate-AI/
├── frontend/          React 18 + Vite + Tailwind (12 pages)
├── backend/            Express + Mongoose + JWT (10 route groups, 5 models)
├── ai-service/         FastAPI + sentence-transformers + PyMuPDF
│   ├── app/            routers, services, schemas, monitoring
│   ├── pipelines/      ingest, preprocess, evaluate
│   └── mlflow_tracking/
├── dataset/raw/        DVC-tracked raw data
├── dataset/processed/  DVC-tracked processed data
├── tests/              pytest (ai-service), jest (backend)
├── .github/workflows/  3 CI pipelines
├── dvc.yaml            pipeline stages
├── docker-compose.yml  full 5-service stack
└── .env.example        all config, zero required keys
```

## Tech Stack

React · Vite · Tailwind · Recharts · Lucide | Node · Express · MongoDB · JWT · bcrypt | Python · FastAPI · sentence-transformers (all-MiniLM-L6-v2) · scikit-learn · PyMuPDF | MLflow · DVC · Docker · GitHub Actions

Runs comfortably on an i5 with 8 GB RAM, CPU-only, no paid APIs.
