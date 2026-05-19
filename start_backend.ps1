# VascuDetect AI — Start Backend
# Always run this from the project root: .\start_backend.ps1

Set-Location "$PSScriptRoot\backend"
Write-Host "Starting VascuDetect AI Backend from: $(Get-Location)" -ForegroundColor Cyan
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
