#!/usr/bin/env pwsh
# ============================================================
# ResearchMate AI — One-shot local dev starter
# Run from the project root: .\start-dev.ps1
# ============================================================

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  ResearchMate AI — Starting Local Dev  " -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$root = $PSScriptRoot

# 1. Backend
Write-Host "▶ Starting Backend (Node.js :5000)..." -ForegroundColor Green
Start-Process -NoNewWindow powershell -ArgumentList "-NoProfile -Command `"cd '$root\backend'; npm run dev`""
Start-Sleep -Seconds 4

# 2. Frontend
Write-Host "▶ Starting Frontend (React :5173)..." -ForegroundColor Green
Start-Process -NoNewWindow powershell -ArgumentList "-NoProfile -Command `"cd '$root\frontend'; npm run dev`""
Start-Sleep -Seconds 2

# 3. AI Service
Write-Host "▶ Starting AI Service (FastAPI :8000)..." -ForegroundColor Yellow
Write-Host "  (First run downloads all-MiniLM-L6-v2 model ~90MB, may take a minute)" -ForegroundColor DarkYellow
Start-Process -NoNewWindow powershell -ArgumentList "-NoProfile -Command `"cd '$root\ai-service'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`""

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Services starting...                 " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  🌐 App:        http://localhost:5173" -ForegroundColor White
Write-Host "  🔧 Backend:    http://localhost:5000/health" -ForegroundColor White
Write-Host "  🤖 AI Docs:    http://localhost:8000/docs" -ForegroundColor White
Write-Host "  📊 MLflow:     mlflow ui --port 5001" -ForegroundColor White
Write-Host ""
Write-Host "MongoDB: using in-memory (no install needed for demo)" -ForegroundColor DarkGray
Write-Host "Press Ctrl+C to stop watching (services continue in background)" -ForegroundColor DarkGray
Write-Host ""

# Wait for backend to be healthy
Write-Host "Waiting for backend..." -ForegroundColor DarkGray
$ok = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 3
    try {
        $r = Invoke-RestMethod "http://127.0.0.1:5000/health" -TimeoutSec 2 -ErrorAction Stop
        if ($r.status -eq "ok") { $ok = $true; break }
    } catch {}
}

if ($ok) {
    Write-Host "`n✅ Backend is UP!" -ForegroundColor Green
} else {
    Write-Host "`n⚠  Backend not responding yet — check the backend window for errors." -ForegroundColor Yellow
}

Write-Host "`n✅ Open http://localhost:5173 in your browser`n" -ForegroundColor Green
