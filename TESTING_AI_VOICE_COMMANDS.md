# Testing AI Voice Commands - Quick Start Guide

## Setup Instructions

### 1. Set Environment Variable
Create or update `backend/.env` file:
```bash
DEEPSEEK_API_KEY=your_api_key_here
```

### 2. Start the Backend Server
```bash
cd backend
node server.js
```

Server should start on: `http://localhost:5000`

### 3. Start the Frontend
```bash
# In another terminal, from AccessMate root directory
npm start
```

Frontend should start on: `http://localhost:3000`

## How to Test Voice Commands

### Step 1: Launch Browser with Website
1. In the AccessMate interface, enter a URL (e.g., `https://weather.com`)
2. Click "Launch Browser" or say "Open browser with weather.com"
3. Chrome should open in a visible window
4. Wait for page to load

### Step 2: Try Natural Language Commands

#### Example Commands for weather.com:

**Search Commands:**
- 🎤 "search for Mumbai"
- 🎤 "search for London weather"
- 🎤 "find New York"

**Click Commands:**
- 🎤 "click the search button"
- 🎤 "click search"
- 🎤 "press the blue button"

**Fill Commands:**
- 🎤 "fill search with Mumbai"
- 🎤 "type London in the search box"
- 🎤 "enter Paris"

**Navigation Commands:**
- 🎤 "scroll down"
- 🎤 "go to top"
- 🎤 "read the page"

**Page Analysis:**
- 🎤 "what can I do here?"
- 🎤 "tell me about this page"

### Step 3: Check Logs

#### Backend Logs (Terminal 1):
Look for:
```
🎤 Voice command: "search for Mumbai" (AI: true)
📋 Parsed command: { action: 'search', target: 'Mumbai', confidence: 0.95 }
🔍 Found 5 clickable elements (3 buttons, 2 links)
✅ AI Match result: { found: true, confidence: 0.9 }
```

#### Frontend Logs (Browser Console):
Look for:
```
🎤 BrowserView: Processing voice command: search for Mumbai
✅ AI Voice command result: { success: true, message: "Searched for Mumbai" }
```

## Expected Behavior

### ✅ Success Indicators:
1. **Voice Recognition**: Transcript appears in UI
2. **AI Processing**: ~1-2 second delay
3. **Action Execution**: Visual feedback (yellow/green highlights in Chrome)
4. **Voice Feedback**: System speaks "Done: [action]"

### ⚠️ Low Confidence (60-70%):
- System asks for confirmation
- Says: "Not sure what you mean..."
- Suggests alternative interpretation

### ❌ Error Indicators:
- Red error message in UI
- Voice says "Error: [message]"
- Check logs for details

## Common Issues & Fixes

### Issue 1: "Browser not running"
**Symptom**: Commands not executing
**Fix**: 
- Check browser status in UI (should show green "Running")
- Click "Launch Browser" again
- Verify Chrome window is visible

### Issue 2: "No clickable elements found"
**Symptom**: Click commands fail
**Fix**:
- Wait for page to fully load (check Chrome window)
- Try scrolling down first: "scroll down"
- Try more specific command: "click the blue search button"

### Issue 3: "AI service unavailable"
**Symptom**: Falls back to simple text matching
**Fix**:
- Check `DEEPSEEK_API_KEY` in backend/.env
- Restart backend server
- Check internet connection
- Look for backend logs: `❌ DeepSeek API error`

### Issue 4: Low confidence warnings
**Symptom**: System asks for confirmation
**Fix**:
- Be more specific: "search button" instead of "button"
- Use visible text: "click Weather" instead of "click the first link"
- Say "yes" to confirm the suggested action

### Issue 5: Element not found after AI match
**Symptom**: AI finds element but click/fill fails
**Fix**:
- Element might be in iframe (not supported yet)
- Element might require scroll
- Try: "scroll down" then repeat command

## Testing Checklist

### Basic Commands (10 tests)
- [ ] Launch browser with URL
- [ ] Search for a city (compound action)
- [ ] Click specific button
- [ ] Fill form field
- [ ] Scroll down/up
- [ ] Read page content
- [ ] Get command suggestions
- [ ] Navigate to new URL
- [ ] Refresh page
- [ ] Close browser

### Natural Language Variations (5 tests)
- [ ] "click search" vs "press search" vs "tap search"
- [ ] "fill search with Mumbai" vs "type Mumbai in search"
- [ ] "scroll down" vs "go down"
- [ ] "read page" vs "what's on this page"
- [ ] "search for Mumbai" vs "find Mumbai"

### AI Matching (5 tests)
- [ ] Vague description: "click the blue thing"
- [ ] Partial match: "search" matches "Search City"
- [ ] Synonym match: "login" matches "Sign In"
- [ ] Multiple matches: Should pick best one
- [ ] No match: Should give helpful error

## Debug Commands

### Check Browser Status
```bash
curl http://localhost:5000/api/browser/status
```

### Get Page Summary
```bash
curl http://localhost:5000/api/browser/summary
```

### Test Voice Command (without voice)
```bash
curl -X POST http://localhost:5000/api/browser/voice-command \
  -H "Content-Type: application/json" \
  -d '{"command": "search for Mumbai", "useAI": true}'
```

### Get AI Suggestions
```bash
curl http://localhost:5000/api/browser/suggestions
```

## Log Analysis

### Successful Command Flow:
```
Frontend:
  🎤 BrowserView: Processing voice command: "search for Mumbai"
  
Backend:
  🎤 Voice command: "search for Mumbai" (AI: true)
  🔍 AI Finding: "Mumbai" among 5 form fields
  ✅ AI Match result: { found: true, confidence: 0.95 }
  ✅ Filled field with: Mumbai
  ✅ Clicked search button
  
Frontend:
  ✅ AI Voice command result: { success: true }
  🔊 Speaking: "Searched for Mumbai"
```

### Failed Command Flow:
```
Frontend:
  🎤 BrowserView: Processing voice command: "click the blue thing"
  
Backend:
  🎤 Voice command: "click the blue thing" (AI: true)
  📋 Parsed command: { action: 'click', target: 'blue thing', confidence: 0.5 }
  ⚠️ Low confidence (50%)
  
Frontend:
  ⚠️ Low confidence: 50%
  🔊 Speaking: "Not sure what you mean by 'click the blue thing'"
```

## Performance Metrics

### Expected Timings:
- Voice recognition: < 1 second
- AI command processing: 1-2 seconds
- Element matching: 0.5-1 second
- Action execution: 0.5-2 seconds
- **Total**: 2-6 seconds per command

### Success Rates (Target):
- Click commands: **95%** (up from 70%)
- Fill commands: **90%** (up from 65%)
- Search commands: **95%** (compound action)
- Natural language understanding: **100%**

## Next Steps After Testing

### If Everything Works:
1. Test with more websites (Google, GitHub, forms)
2. Try complex commands: "search for Mumbai and read the weather"
3. Test error recovery: Invalid commands
4. Test confirmation flow: Low confidence commands

### If Issues Found:
1. Check logs for specific error messages
2. Verify all files updated correctly
3. Confirm .env file has API key
4. Check Chrome DevTools Network tab for API calls
5. Report issues with full log context

## Quick Test Script

Run this to test all major features:

1. Launch: `weather.com`
2. Say: "what can I do here?" (get suggestions)
3. Say: "search for Mumbai"
4. Wait for search to complete
5. Say: "read the weather"
6. Say: "scroll down"
7. Say: "go back"
8. Say: "close browser"

Expected: All commands succeed with voice feedback

## Files to Monitor

### Backend:
- `backend/services/browserAutomation.js` - Browser control
- `backend/services/aiCommandProcessor.js` - AI command parsing
- `backend/services/aiElementFinder.js` - AI element matching
- `backend/routes/browser.js` - API endpoints

### Frontend:
- `src/components/BrowserView.tsx` - Main UI
- `src/services/browserControl.ts` - API client

### Logs:
- Backend terminal: Full request/response logs
- Browser console: Frontend debug logs
- Chrome window: Visual feedback (yellow/green highlights)

---

**Last Updated**: January 2025
**Status**: Ready for testing 🚀
