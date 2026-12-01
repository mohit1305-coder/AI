# NOVA AI - Test Suite Runner (PowerShell)
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Running NOVA AI Backend Test Suite (Pytest)...   " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\..\backend"

if (Test-Path "venv") {
    & ".\venv\Scripts\Activate.ps1"
}

pytest tests/ -v
