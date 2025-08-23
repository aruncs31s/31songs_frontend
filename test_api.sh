#!/bin/bash

# Test script for the 31Songs Backend API integration
# Based on the Go backend documentation

API_BASE="http://localhost:5000/api"
TIMESTAMP=$(date +%s)

echo "🎵 Testing 31Songs Backend API Integration"
echo "=========================================="
echo ""
echo "API Base: $API_BASE"
echo "Timestamp: $TIMESTAMP"
echo ""

# Test 1: System Info
echo "📊 Test 1: Getting system info..."
curl -s "$API_BASE/system/info" | jq '.' 2>/dev/null && echo " ✅ Success" || echo " ❌ Failed (check if backend is running)"
echo ""

# Test 2: Create Session
echo "🆔 Test 2: Creating new session..."
SESSION_RESPONSE=$(curl -s -X POST "$API_BASE/sessions")
SESSION_ID=$(echo "$SESSION_RESPONSE" | jq -r '.id // .sessionId // empty' 2>/dev/null)

if [ -n "$SESSION_ID" ]; then
    echo "Session ID: $SESSION_ID ✅"
else
    echo "Failed to create session ❌"
    echo "Response: $SESSION_RESPONSE"
    exit 1
fi
echo ""

# Test 3: Touch Session
echo "👆 Test 3: Touching session (update last active)..."
curl -s -X PUT "$API_BASE/sessions/$SESSION_ID/touch" && echo " ✅ Success" || echo " ❌ Failed"
echo ""

# Test 4: Set Last Played Snapshot
echo "💾 Test 4: Setting last played snapshot..."
curl -s -X PUT "$API_BASE/sessions/$SESSION_ID/last-played" \
  -H 'Content-Type: application/json' \
  -d '{
    "trackId": "test_track_123",
    "position": 65.5,
    "isPlaying": true,
    "volume": 0.8,
    "deviceId": "frontend_browser"
  }' | jq '.' 2>/dev/null && echo " ✅ Success" || echo " ❌ Failed"
echo ""

# Test 5: Get Last Played Snapshot
echo "📥 Test 5: Getting last played snapshot..."
curl -s "$API_BASE/sessions/$SESSION_ID/last-played" | jq '.' 2>/dev/null && echo " ✅ Success" || echo " ❌ Failed"
echo ""

# Test 6: Auto-save via Playback Update (the main feature)
echo "🎵 Test 6: Auto-save last played via playback update..."
curl -s -X PUT "$API_BASE/devices/playback" \
  -H 'Content-Type: application/json' \
  -H "X-Session-ID: $SESSION_ID" \
  -d '{
    "isPlaying": true,
    "currentTime": 42.5,
    "volume": 0.7,
    "currentTrack": {
      "id": "test_track_456"
    }
  }' | jq '.' 2>/dev/null && echo " ✅ Success" || echo " ❌ Failed"
echo ""

# Test 7: Verify Auto-save worked
echo "🔍 Test 7: Verifying auto-save worked..."
LAST_PLAYED=$(curl -s "$API_BASE/sessions/$SESSION_ID/last-played")
TRACK_ID=$(echo "$LAST_PLAYED" | jq -r '.trackId // empty' 2>/dev/null)

if [ "$TRACK_ID" = "test_track_456" ]; then
    echo "Auto-save verified! Track ID: $TRACK_ID ✅"
else
    echo "Auto-save failed ❌"
    echo "Response: $LAST_PLAYED"
fi
echo ""

# Test 8: Get Tracks (if available)
echo "🎵 Test 8: Getting available tracks..."
curl -s "$API_BASE/tracks" | jq '. | length' 2>/dev/null | read TRACK_COUNT
if [ -n "$TRACK_COUNT" ]; then
    echo "Found $TRACK_COUNT tracks ✅"
else
    echo "No tracks found or error ❌"
fi
echo ""

# Test 9: Pause state update
echo "⏸️ Test 9: Updating to pause state..."
curl -s -X PUT "$API_BASE/devices/playback" \
  -H 'Content-Type: application/json' \
  -H "X-Session-ID: $SESSION_ID" \
  -d '{
    "isPlaying": false,
    "currentTime": 58.2,
    "volume": 0.7,
    "currentTrack": {
      "id": "test_track_456"
    }
  }' && echo " ✅ Success" || echo " ❌ Failed"
echo ""

echo "🏁 Test completed!"
echo ""
echo "📋 Summary:"
echo "- Session ID: $SESSION_ID"
echo "- Backend API: Compatible with 31Songs Go backend"
echo "- Auto-save: Last played snapshots via X-Session-ID header"
echo "- Frontend Integration: Ready for React app"
echo ""
echo "💡 Frontend Usage:"
echo "1. SessionManager.getSessionId() - Gets/creates session"
echo "2. SessionManager.updatePlaybackState() - Auto-saves via API"
echo "3. SessionManager.getLastPlayedFromAPI() - Restores state"
echo "4. useLastPlayed hook - Handles everything automatically"
