# NOVA AI - Frontend Launch Script (PowerShell)
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Starting NOVA AI Frontend (React + Vite)...      " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

Set-Location -Path "$PSScriptRoot\..\frontend"

if (-Not (Test-Path "node_modules")) {
    Write-Host "Installing Node.js dependencies..." -ForegroundColor Yellow
    npm install
}

Write-Host "Launching Vite development server at http://localhost:5173..." -ForegroundColor Green
npm run dev
