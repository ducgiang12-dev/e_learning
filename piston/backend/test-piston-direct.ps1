# Test Piston API trực tiếp để xác nhận API hoạt động
Write-Host "`n=== Test Piston API trực tiếp ===" -ForegroundColor Cyan

[System.Net.ServicePointManager]::ServerCertificateValidationCallback = {$true}

$body = @{
    language = "python"
    version = "*"
    files = @(
        @{
            name = "main.py"
            content = "a, b = map(int, input().split())`nprint(a + b)"
        }
    )
    stdin = "20 30"
} | ConvertTo-Json -Depth 10

Write-Host "`n📤 Request:" -ForegroundColor Yellow
Write-Host $body -ForegroundColor Gray

try {
    Write-Host "`n🔄 Calling Piston API..." -ForegroundColor Cyan
    $response = Invoke-RestMethod -Uri "https://smartlearnvn.site/api/v2/execute" `
        -Method Post `
        -Body $body `
        -ContentType "application/json" `
        -TimeoutSec 60
    
    Write-Host "`n✅ Response received!" -ForegroundColor Green
    Write-Host "`n=== Response Data ===" -ForegroundColor Cyan
    $response | ConvertTo-Json -Depth 10
    
    Write-Host "`n=== Key Information ===" -ForegroundColor Cyan
    Write-Host "Language: $($response.language)" -ForegroundColor White
    Write-Host "Version: $($response.version)" -ForegroundColor White
    Write-Host "Run Code: $($response.run.code)" -ForegroundColor $(if ($response.run.code -eq 0) { "Green" } else { "Red" })
    $stdout = $response.run.stdout
    $stderr = $response.run.stderr
    Write-Host "Run Stdout: '$stdout'" -ForegroundColor $(if ($response.run.code -eq 0) { "Green" } else { "Red" })
    Write-Host "Run Stderr: '$stderr'" -ForegroundColor $(if ($stderr) { "Red" } else { "Green" })
    Write-Host "Wall Time: $($response.run.wall_time)ms" -ForegroundColor White
    
    if ($response.run.code -eq 0 -and $response.run.stdout -eq "50`n") {
        Write-Host "`n✅ Test PASSED! Output is correct: '50\n'" -ForegroundColor Green
    } else {
        Write-Host "`n❌ Test FAILED!" -ForegroundColor Red
    }
} catch {
    Write-Host "`n❌ Error occurred!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response:" -ForegroundColor Red
        Write-Host $responseBody -ForegroundColor Red
    }
}

