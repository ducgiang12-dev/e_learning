# Test Piston API
[System.Net.ServicePointManager]::ServerCertificateValidationCallback = {$true}
$body = @{language="python";version="*";files=@(@{name="main.py";content="a, b = map(int, input().split())`nprint(a + b)"});stdin="20 30"} | ConvertTo-Json -Depth 10
Write-Host "Testing Piston API..." -ForegroundColor Cyan
try {
    $r = Invoke-RestMethod -Uri "https://smartlearnvn.site/api/v2/execute" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 60
    Write-Host "SUCCESS!" -ForegroundColor Green
    Write-Host "Stdout: $($r.run.stdout)" -ForegroundColor Yellow
    Write-Host "Code: $($r.run.code)" -ForegroundColor Yellow
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
