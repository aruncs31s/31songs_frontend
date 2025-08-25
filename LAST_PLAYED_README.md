# Last Played & Listening Statistics Feature

This feature implements persistent session management, last played tracking, and comprehensive listening statistics for the music player.

## Features

### 🎵 Session Management
- **Persistent Sessions**: Each browser session gets a unique session ID that persists across page reloads
- **Cross-tab Sync**: Session state is maintained across browser tabs
- **Auto-cleanup**: Sessions older than 24 hours are automatically cleared

### ⏮️ Last Played Tracking
- **Auto-restore**: Automatically restores the last played track, position, and volume when you return
- **Smart Resume**: Resumes playback from where you left off
- **Visual Feedback**: Shows a notification when a session is restored

### 📊 Listening Statistics
- **Most Played**: Tracks your most frequently played songs with play counts
- **Recently Played**: History of recently played tracks with timestamps
- **Listening Stats**: Total tracks, listening time, averages, and streaks
- **Smart Tracking**: Only counts plays longer than 5 seconds
- **Data Export**: Export/import statistics as JSON

### 🔄 Real-time Updates
- **Auto-capture**: Automatically saves playback state every 2 seconds during playback
- **Immediate Save**: Instantly saves state when pausing or stopping
- **Background Sync**: Continues to track even when the tab is in the background
- **Play Tracking**: Records listening duration and frequency for statistics

## Components

### 📱 StatsView (Full Statistics Page)
- **Tabbed Interface**: Switch between Most Played, Recently Played, and Overview
- **Detailed Stats**: Comprehensive listening statistics and analytics
- **Track Rankings**: Top tracks with play counts and listening time
- **Data Management**: Export, import, and clear statistics

### 🔧 StatsWidget (Sidebar Widget)
- **Compact Display**: Collapsible widget in the sidebar
- **Quick Access**: Fast access to top tracks and recent plays
- **Play Integration**: Click to play tracks directly from the widget
- **Real-time Updates**: Automatically refreshes every 30 seconds

### 🎧 Listening Tracker
- **Automatic Tracking**: Records play sessions automatically
- **Minimum Threshold**: Only counts plays longer than 5 seconds
- **Session Finalization**: Properly handles track changes and app closure
- **Smart Detection**: Ignores seeks and skips in duration calculation

## API Integration

The feature integrates with your backend API using the following endpoint:

```bash
PUT /api/devices/playback
Headers:
  - Content-Type: application/json
  - X-Session-ID: <sessionId>
Body:
{
  "isPlaying": true,
  "currentTime": 42.5,
  "volume": 0.7,
  "currentTrack": {
    "id": "<trackId>"
  }
}
```

## Usage

### Automatic Operation
The features work automatically without any user intervention:

1. **First Visit**: A new session ID is generated and stored
2. **Playing Music**: Playback state and listening statistics are automatically captured
3. **Page Reload**: Last played track, position, and volume are restored
4. **Statistics**: Play counts, durations, and history are tracked continuously

### Statistics Views
- **Sidebar Widget**: Quick stats and recent tracks in a collapsible widget
- **Statistics Tab**: Full statistics page with detailed analytics
- **Most Played**: See your top tracks ranked by play count
- **Recently Played**: Browse your listening history
- **Overview**: View total listening time, track counts, and streaks

### Manual Controls
- **Clear Session**: Use the "Clear Session" button in the sidebar to reset your session
- **Save Now**: Manually save current playback state
- **Export Stats**: Copy statistics to clipboard as JSON
- **Clear Stats**: Reset all listening statistics
- **Import Stats**: Restore statistics from exported JSON

### Environment Configuration
Create a `.env` file to configure the API endpoint:

```bash
REACT_APP_API_BASE=http://localhost:5000/api
```

## Implementation Details

### Files Added/Modified
- `src/utils/sessionManager.ts` - Core session management utilities
- `src/utils/statsService.ts` - Listening statistics and tracking
- `src/hooks/useLastPlayed.ts` - React hook for last played functionality  
- `src/hooks/useListeningTracker.ts` - React hook for automatic play tracking
- `src/components/StatsView.tsx` - Full statistics view component
- `src/components/StatsWidget.tsx` - Compact sidebar statistics widget
- `src/App.tsx` - Integrated all features into main component
- `src/App.css` - Added animations for notifications

### Data Storage
- **localStorage**: Used for offline persistence and quick access
- **API Sync**: Regular synchronization with backend for cross-device support
- **Statistics**: Local storage with automatic cleanup and size limits
- **Fallback**: Local storage serves as fallback when API is unavailable

### Performance Optimizations
- **Throttling**: API calls are throttled to prevent spam (2-second intervals)
- **Immediate Updates**: Critical events (pause/stop) bypass throttling
- **Smart Tracking**: Only meaningful plays are recorded
- **Data Limits**: Automatic cleanup to prevent unlimited growth (max 1000 tracks)

### Statistics Algorithm
1. **Play Detection**: Tracks plays longer than 5 seconds
2. **Duration Tracking**: Records actual listening time (excludes seeks)
3. **Frequency Counting**: Increments play count for each session
4. **Recent History**: Maintains chronological list of plays
5. **Smart Cleanup**: Removes duplicate recent entries, keeps top tracks

## Browser Compatibility

- **Modern Browsers**: Full support for Chrome, Firefox, Safari, Edge
- **Local Storage**: Requires browsers with localStorage support
- **Session Storage**: Uses sessionStorage for temporary data

## Data Format

### PlayedTrack Interface
```typescript
interface PlayedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  playCount: number;
  lastPlayed: string;
  totalPlayTime: number; // in seconds
}
```

### ListeningStats Interface
```typescript
interface ListeningStats {
  totalTracks: number;
  totalPlayTime: number;
  averagePlayTime: number;
  mostPlayedGenre?: string;
  listeningStreak: number;
}
```

## Security & Privacy

- **Local Data**: All statistics stored locally in browser
- **No Personal Info**: Only track metadata and play statistics
- **User Control**: Complete control over data with export/import/clear options
- **Session Isolation**: Statistics are browser-specific

---

For general information about the music player, see [README.md](./README.md).
