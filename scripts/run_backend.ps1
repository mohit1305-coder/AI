# NOVA AI - Backend Launch Script (PowerShell)
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Starting NOVA AI Backend (FastAPI + Uvicorn)... " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\..\backend"

if (-Not (Test-Path "venv")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv venv
}

Write-Host "Activating virtual environment..." -ForegroundColor Green
& ".\venv\Scripts\Activate.ps1"

Write-Host "Checking dependencies..." -ForegroundColor Green
pip install -r requirements.txt

Write-Host "Launching server at http://127.0.0.1:8000 (Docs at /api/v1/docs)..." -ForegroundColor Green
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
