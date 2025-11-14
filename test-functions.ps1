# PowerShell Test script for AccessMate Catalyst Functions

Write-Host "🧪 Testing AccessMate Catalyst Functions..." -ForegroundColor Green

$baseUrl = "https://accessmate-60052043382.development.catalystserverless.in/server"

Write-Host ""
Write-Host "1️⃣ Testing Search API Function..." -ForegroundColor Yellow
try {
    $response1 = Invoke-RestMethod -Uri "$baseUrl/search-api/execute" -Method Post -ContentType "application/json" -Body '{"query": "accessibility tools", "maxResults": 3}'
    $response1 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "2️⃣ Testing AI Processor Function (Summarize)..." -ForegroundColor Yellow
try {
    $response2 = Invoke-RestMethod -Uri "$baseUrl/ai-processor/execute" -Method Post -ContentType "application/json" -Body '{"action": "summarize", "content": "This is a test content about web accessibility. Screen readers help visually impaired users navigate websites by reading content aloud."}'
    $response2 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "3️⃣ Testing Site Fetcher Function..." -ForegroundColor Yellow
try {
    $response3 = Invoke-RestMethod -Uri "$baseUrl/site-fetcher/execute" -Method Post -ContentType "application/json" -Body '{"url": "https://example.com", "includeImages": false, "maxLength": 1000}'
    $response3 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "4️⃣ Testing User Preferences Function..." -ForegroundColor Yellow
try {
    $response4 = Invoke-RestMethod -Uri "$baseUrl/user-preferences/execute" -Method Post -ContentType "application/json" -Body '{"action": "get", "userId": "test-user"}'
    $response4 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "5️⃣ Testing Form Automation Function..." -ForegroundColor Yellow
try {
    $response5 = Invoke-RestMethod -Uri "$baseUrl/form-automation/execute" -Method Post -ContentType "application/json" -Body '{"action": "analyze_form", "formData": "{\"fields\": [{\"name\": \"email\", \"type\": \"email\", \"required\": true}]}"}'
    $response5 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "✅ All tests completed! Check the responses above for any errors." -ForegroundColor Green