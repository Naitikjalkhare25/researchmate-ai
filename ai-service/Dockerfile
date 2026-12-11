FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libmupdf-dev \
    && rm -rf /var/lib/apt/lists/*

# Lightweight production requirements (ONNX-based, no torch)
RUN pip install --no-cache-dir fastembed==0.3.6 fastapi==0.111.0 uvicorn==0.29.0 \
    PyMuPDF==1.24.1 scikit-learn==1.4.2 pandas==2.2.1 numpy==1.26.4 \
    httpx==0.27.0 pydantic==2.6.4 python-multipart==0.0.9 mlflow-skinny==2.11.1

COPY . .

# Warm up: nothing heavy; model downloads on first request (cached in container)
ENV PYTHONUNBUFFERED=1

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
