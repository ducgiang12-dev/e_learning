# Test Backend Submit API
param(
    [string]$Token = "",
    [string]$ExerciseId = "c16918e3-1fc8-4526-b5ec-7e890b909a48"
)

Write-Host "`n=== Testing Backend Submit API ===" -ForegroundColor Cyan

if ([string]::IsNullOrEmpty($Token)) {
    Write-Host "  Cần JWT Token!" -ForegroundColor Red
    exit 1
}

$submitBody = @{
    source_code = "a, b = map(int, input().split())`nprint(a + b)"
    programming_language = "python"
} | ConvertTo-Json

$headers = @{
    "Authorization" = "Bearer $Token"
    "Content-Type" = "application/json"
}

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/exercises/$ExerciseId/submit" -Method Post -Body $submitBody -Headers $headers
    Write-Host " Success!" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 10
} catch {
    Write-Host " Error: $($_.Exception.Message)" -ForegroundColor Red
}
