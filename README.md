# 31 Songs - Music Player Frontend 
Note: Mostly AI

A modern, responsive music player frontend built with **Vite**, **React**, and **Tailwind CSS**. This application provides a Spotify-like interface for browsing and playing music from your local library via the Go backend API.

## Features

-  **Music Playback** - Stream audio files with full playback controls
-  **Track Management** - Browse, search, and organize your music library
-  **Playlists** - Create, edit, and manage custom playlists
-  **Volume Control** - Adjust volume and view playback progress
-  **Playback Controls** - Play, pause, skip forward/backward, repeat, and shuffle
-  **Modern UI** - Beautiful dark theme inspired by Spotify
-  **Responsive Design** - Works seamlessly on desktop and tablet
-  **Session Management** - Save playback state across sessions
-  **Search** - Search tracks, albums, and artists
-  **Fast & Efficient** - Built with Vite for instant HMR and fast builds

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18.x or higher
- **npm** or **yarn** package manager
- Go backend running on `http://localhost:5000` (see [BACKEND.md](./BACKEND.md))

## Installation

1. **Clone the repository**
```bash
cd 31songs_frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create environment file** (optional)
```bash
cp .env.example .env.local
```

## Development

Start the development server:

```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

The Vite dev server is configured to proxy API requests to `http://localhost:5000`, so you can access the backend seamlessly.

### Features during development

- **Hot Module Replacement (HMR)** - Changes reflect instantly in the browser
- **Source Maps** - Full debugging support
- **Fast Refresh** - React components update without losing state

## Building for Production

Build the application for production:

```bash
npm run build
```

This creates an optimized `dist` folder ready for deployment.

Preview the production build:

```bash
npm run preview
```

## Project Structure

```
31songs_frontend/
├── src/
│   ├── components/          # React components
│   │   ├── Player.jsx       # Audio player with controls
│   │   ├── Sidebar.jsx      # Navigation sidebar
│   │   ├── TrackList.jsx    # Track list display
│   │   └── PlaylistView.jsx # Playlist management
│   ├── services/            # API integration
│   │   └── api.js          # Axios client and API methods
│   ├── store/              # State management
│   │   └── playerStore.js  # Zustand store for player state
│   ├── App.jsx             # Main application component
│   ├── main.jsx            # React entry point
│   └── index.css           # Tailwind styles
├── index.html              # HTML entry point
├── package.json            # Dependencies and scripts
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── postcss.config.cjs      # PostCSS configuration
└── README.md               # This file
```

## API Integration

The frontend communicates with the Go backend via REST API. All API methods are defined in `src/services/api.js`:

### Key API Endpoints Used

- **Tracks** - `GET /api/tracks`, `GET /api/tracks/:id`, `GET /api/tracks/:id/stream`
- **Search** - `GET /api/tracks/search`, `GET /api/albums/search`, `GET /api/artists/search`
- **Playlists** - CRUD operations for playlist management
- **Playback** - Device and playback state management
- **Sessions** - Session creation and last-played state persistence
- **Recently Played** - Track playback history

See [BACKEND.md](./BACKEND.md) for complete API documentation.

## State Management

The application uses **Zustand** for state management:

```javascript
import { usePlayerStore } from './store/playerStore';

const { currentTrack, isPlaying, play, pause } = usePlayerStore();
```

### Store State

- `currentTrack` - Currently playing track
- `isPlaying` - Playback status
- `queue` - List of queued tracks
- `volume` - Volume level (0-1)
- `repeat` - Repeat mode (off, one, all)
- `shuffle` - Shuffle enabled/disabled

## Styling

The application uses **Tailwind CSS** for styling with a custom dark theme:

- **Primary Color** - `#1DB954` (Spotify green)
- **Background** - `#191414` (Dark)
- **Surface** - `#282828` (Gray)

Customize colors in `tailwind.config.js`:

```javascript
theme: {
  extend: {
    colors: {
      primary: '#1DB954',
      secondary: '#191414',
      tertiary: '#282828',
    },
  },
}
```

## Configuration

### Backend URL

By default, the frontend proxies API requests to `http://localhost:5000`. To change this, update `vite.config.js`:

```javascript
proxy: {
  '/api': {
    target: 'http://your-backend-url:5000',
    changeOrigin: true,
  },
}
```

### Session Management

Session ID is automatically created on first load and stored in localStorage. This allows:

- Persistent playback state
- Last-played track restoration
- User-specific history

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)

## Performance Tips

1. **Lazy Load Components** - Use React.lazy() for large components
2. **Optimize Images** - Compress album artwork
3. **Pagination** - Load tracks in batches
4. **Debounce Search** - Implemented in TrackList component
5. **Virtual Scrolling** - Consider for large playlists

## Troubleshooting

### Backend Connection Issues

If you see connection errors:

1. Verify the Go backend is running: `http://localhost:5000/api/system/info`
2. Check CORS settings in the backend
3. Ensure Vite proxy is correctly configured

### Audio Playback Issues

- Check browser console for errors
- Verify audio file formats are supported
- Check browser autoplay policies

### Build Issues

Clear the cache and reinstall:

```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Dependencies

### Runtime
- **react** - UI library
- **react-dom** - React rendering
- **axios** - HTTP client
- **zustand** - State management
- **lucide-react** - Icon library

### Development
- **vite** - Build tool
- **tailwindcss** - Utility-first CSS
- **postcss** - CSS processing
- **autoprefixer** - CSS vendor prefixes

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues or questions:

1. Check the [BACKEND.md](./BACKEND.md) for API documentation
2. Review component code in `src/components/`
3. Check browser console for errors
4. Verify backend is running and accessible

## Future Enhancements

- [ ] Dark/Light theme toggle
- [ ] Advanced search filters
- [ ] Playlist sharing
- [ ] User profiles
- [ ] Download support
- [ ] Offline mode
- [ ] Lyrics display
- [ ] Audio visualization
- [ ] Keyboard shortcuts
- [ ] Mobile app

## Credits

Built with ❤️ using React, Vite, and Tailwind CSS.
