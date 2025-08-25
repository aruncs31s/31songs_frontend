# Local Player Frontend

A modern React-based music player frontend with advanced listening statistics, session management, and seamless backend integration. Built with TypeScript and featuring a beautiful, responsive UI.

## 🎵 Features

### Core Music Player
- **Track Playback**: Stream music from your local collection via the Go backend
- **Search & Browse**: Search tracks, artists, and albums with real-time filtering
- **Library Management**: Automatic library scanning and refresh functionality
- **Album Art**: Display album artwork when available
- **Responsive Design**: Works seamlessly on desktop and mobile devices

### 📊 Listening Statistics
- **Most Played Tracks**: See your top tracks ranked by play count with beautiful visual indicators
- **Recently Played**: Track your listening history with timestamps
- **Listening Overview**: Comprehensive stats including total listening time, average play time, and listening streaks
- **Real-time Updates**: Statistics update automatically as you listen to music
- **Export/Import**: Export your listening data as JSON for backup or analysis
- **Play Count Badges**: Visual indicators for track popularity and listening frequency

### 💾 Session Management & Last Played
- **Auto-restore Sessions**: Automatically resume your last played track with exact position when you return
- **Cross-session Persistence**: Your listening state persists across browser sessions and page refreshes
- **Backend Sync**: Session data is synchronized with the Go backend API
- **Manual Save**: Save your current listening state manually at any time
- **Session Info**: View current session details and restoration status

### 🎛️ Advanced Player Controls
- **Seamless Playback**: Play, pause, skip with smooth transitions
- **Progress Control**: Seek to any position in the track
- **Volume Control**: Adjustable volume with persistent settings
- **Keyboard Shortcuts**: Space to play/pause, arrow keys for navigation
- **Now Playing**: Beautiful now-playing display with track information

### 🎨 User Interface
- **Modern Design**: Dark theme with gradient accents and smooth animations
- **Interactive Elements**: Hover effects, smooth transitions, and responsive feedback
- **Tabbed Navigation**: Easy switching between Tracks, Artists, Albums, and Statistics
- **Custom Scrollbars**: Styled scrollbars for better visual consistency
- **Loading States**: Elegant loading indicators and skeleton screens

## 🚀 Getting Started

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Go backend server running on port 5000 (see backend documentation)

### Installation
```bash
npm install
```

### Environment Configuration
Create a `.env` file in the root directory:
```bash
REACT_APP_API_BASE=http://localhost:5000/api
```

## 📋 Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

### `npm start`

Runs the app in development mode.
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.
Your app is ready to be deployed!

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

## 🏗️ Architecture

### Project Structure
```
src/
├── components/          # React components
│   ├── StatsView.tsx   # Main statistics interface
│   ├── StatsWidget.tsx # Sidebar statistics widget
│   └── LastPlayedDemo.tsx # Demo component
├── hooks/              # Custom React hooks
│   ├── useLastPlayed.ts    # Session management & restoration
│   └── useListeningTracker.ts # Play time tracking
├── utils/              # Utility services
│   ├── statsService.ts     # Statistics management
│   └── sessionManager.ts  # Session persistence
└── App.tsx             # Main application component
```

### Key Components

#### StatsView
The main statistics interface featuring:
- Tabbed navigation (Most Played, Recently Played, Overview)
- Real-time data updates via event listeners
- Interactive track items with play functionality
- Export and clear statistics functionality
- Responsive design with gradient themes

#### StatsWidget
Compact sidebar widget showing:
- Quick access to top tracks
- Expandable/collapsible interface
- Real-time statistics summary
- Click-to-play functionality

### Custom Hooks

#### useLastPlayed
Manages session restoration and persistence:
- Automatic session initialization
- Backend API synchronization
- Local storage fallback
- Cross-session state management

#### useListeningTracker
Tracks listening behavior:
- Real-time play time accumulation
- Minimum play time thresholds (5 seconds)
- Automatic session finalization
- Play count and duration tracking

### Services

#### StatsService
Central statistics management:
- Local storage persistence
- Play count tracking
- Recently played management
- Statistics calculation and formatting
- Event-driven updates

#### SessionManager
Session state management:
- Backend API integration
- Throttled updates for performance
- Local storage persistence
- Cross-tab synchronization

## 🔧 Technical Features

### Real-time Statistics Updates
- Event-driven architecture using custom events
- Automatic UI updates when statistics change
- Debounced API calls for performance
- Local storage as primary data source

### Session Persistence
- Automatic save on page unload
- Backend synchronization for cross-device access
- Graceful fallback to local storage
- Session restoration with exact playback position

### Performance Optimizations
- Throttled session updates (2-second intervals)
- Efficient re-renders with React hooks
- Lazy loading of statistics data
- Minimal API calls with local caching

## 🎯 Usage Guide

### Playing Music
1. **Browse Library**: Use the sidebar to navigate between Tracks, Artists, Albums
2. **Search**: Use the search bar to find specific content
3. **Play Tracks**: Click any track to start playing
4. **Control Playback**: Use the bottom player controls for play/pause/seek

### Viewing Statistics
1. **Access Stats**: Click "Statistics" in the sidebar
2. **Browse Data**: Switch between Most Played, Recently Played, and Overview tabs
3. **Refresh Data**: Use the "Refresh" button to update statistics manually
4. **Export Data**: Click "Export Stats" to copy your data as JSON

### Session Management
1. **Auto-restore**: Sessions automatically restore when you return to the app
2. **Manual Save**: Use "Save Now" in the session info panel
3. **Clear Session**: Use "Clear Session" to reset your session state

## 🛠️ Development

### Debugging
The app includes comprehensive logging for development:
- `[useListeningTracker]` logs for play time tracking
- `[StatsService]` logs for statistics operations
- `[SessionManager]` logs for session management

Enable browser developer console to see detailed debugging information.

### Adding Features
- **New Statistics**: Extend `StatsService` with additional metrics
- **UI Components**: Add new components in `/src/components/`
- **Custom Hooks**: Create hooks in `/src/hooks/` for reusable logic
- **Backend Integration**: Update API calls in service files

## 🤝 Backend Integration

### Required API Endpoints
- `GET /api/tracks` - Get all tracks with optional search
- `GET /api/tracks/:id` - Get specific track details
- `GET /api/stream/:id` - Stream track audio
- `GET /api/albumart/:key` - Get album artwork
- `POST /api/refresh` - Refresh music library
- `GET /api/last-played` - Get last played session
- `POST /api/last-played` - Save session state

### Data Models
```typescript
interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  year: number | null;
  track: number | null;
  filePath: string;
  fileName: string;
  hasAlbumArt: boolean;
  albumArtKey: string | null;
}
```

## 📚 Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).
