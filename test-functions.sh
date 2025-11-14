#!/bin/bash
# Test script for AccessMate Catalyst Functions

echo "🧪 Testing AccessMate Catalyst Functions..."

BASE_URL="https://accessmate-60052043382.development.catalystserverless.in/server"

echo ""
echo "1️⃣ Testing Search API Function..."
curl -X POST "$BASE_URL/search-api/execute" \
  -H "Content-Type: application/json" \
  -d '{"query": "accessibility tools", "maxResults": 3}' \
  --silent --show-error | jq '.'

echo ""
echo "2️⃣ Testing AI Processor Function (Summarize)..."
curl -X POST "$BASE_URL/ai-processor/execute" \
  -H "Content-Type: application/json" \
  -d '{"action": "summarize", "content": "This is a test content about web accessibility. Screen readers help visually impaired users navigate websites by reading content aloud."}' \
  --silent --show-error | jq '.'

echo ""
echo "3️⃣ Testing Site Fetcher Function..."
curl -X POST "$BASE_URL/site-fetcher/execute" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com", "includeImages": false, "maxLength": 1000}' \
  --silent --show-error | jq '.'

echo ""
echo "4️⃣ Testing User Preferences Function..."
curl -X POST "$BASE_URL/user-preferences/execute" \
  -H "Content-Type: application/json" \
  -d '{"action": "get", "userId": "test-user"}' \
  --silent --show-error | jq '.'

echo ""
echo "5️⃣ Testing Form Automation Function..."
curl -X POST "$BASE_URL/form-automation/execute" \
  -H "Content-Type: application/json" \
  -d '{"action": "analyze_form", "formData": "{\"fields\": [{\"name\": \"email\", \"type\": \"email\", \"required\": true}]}"}' \
  --silent --show-error | jq '.'

echo ""
echo "✅ All tests completed! Check the responses above for any errors."