# Kill any existing processes
Write-Host "Cleaning up existing processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -match "node|electron"} | Stop-Process -Force -ErrorAction SilentlyContinue

# Wait for processes to fully terminate
Start-Sleep -Seconds 2

# Kill port 5000 if in use
$port = 5000
$process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
if($process) { 
    Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
    Write-Host "Freed port $port" -ForegroundColor Green
}

# Kill port 3000 if in use
$port = 3000
$process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
if($process) { 
    Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
    Write-Host "Freed port $port" -ForegroundColor Green
}

Start-Sleep -Seconds 1

Write-Host "Starting Bill Book Manager..." -ForegroundColor Cyan
npm run desktop:dev
