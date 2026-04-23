# Quick Start Guide - 31 Songs Frontend

Get up and running with the 31 Songs music player in 5 minutes!

## Prerequisites

Make sure you have:
- Node.js 18+ installed
- The Go backend running on `http://localhost:5000`
- Your music library indexed in the backend

## Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages including React, Vite, Tailwind CSS, and other dependencies.

## Step 2: Start the Development Server

```bash
npm run dev
```

You should see output like:
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:3000/
➜  press h to show help
```

## Step 3: Open in Browser

Open your browser and navigate to:
```
http://localhost:3000
```

You should see the 31 Songs music player interface!

## What You Can Do Now

### Browse Music
- Click "Browse" in the sidebar to see all your tracks, artists, and albums
- Use the search bar to find specific songs

### Create Playlists
- Click "New Playlist" in the sidebar
- Enter a name and create your custom playlist
- Add tracks by clicking the "+" icon on any track

### Play Music
- Click any track to play it
- Use the player controls at the bottom:
  - Play/Pause button
  - Next/Previous track buttons
  - Volume control
  - Repeat and Shuffle modes

### View Queue
- Click the queue icon in the player to see your playing queue
- Tracks are played in order or shuffled if shuffle is enabled

## Common Tasks

### Search for a Track
1. Click on any page
2. Look for the search bar at the top
3. Type the song name, artist, or album

### Add a Track to a Playlist
1. Find the track you want to add
2. Click the "+" button on the track (appears on hover)
3. Select the playlist to add it to

### Remove a Track from a Playlist
1. Go to the playlist
2. Hover over the track
3. Click the trash icon

### Adjust Volume
1. Look at the player at the bottom right
2. Use the volume slider to adjust
3. Volume is saved for your next session

## Troubleshooting

### Backend Connection Error
**Problem:** "Cannot connect to backend"

**Solution:**
1. Make sure the Go backend is running on `http://localhost:5000`
2. Test it by opening `http://localhost:5000/api/system/info` in your browser
3. You should see JSON data if it's working

### No Tracks Showing
**Problem:** "No tracks found"

**Solution:**
1. Check that the backend has scanned your music directory
2. Make sure you have music files in supported formats (MP3, FLAC, M4A, etc.)
3. Try scanning the library again from the backend

### Audio Not Playing
**Problem:** "Click play but no sound"

**Solution:**
1. Check your system volume
2. Check the app volume slider in the player
3. Try a different audio format
4. Check browser console (F12) for errors

## Building for Production

When ready to deploy:

```bash
npm run build
```

This creates an optimized `dist` folder. You can:
- Upload to a web server
- Deploy to Vercel, Netlify, or similar
- Serve with Docker
- Use on any static hosting service

## Next Steps

- Read the full [README.md](./README.md) for more features
- Check [BACKEND.md](./BACKEND.md) for API documentation
- Explore the component code in `src/components/`
- Customize colors in `tailwind.config.js`

## Tips & Tricks

1. **Keyboard Shortcuts** - Space bar to play/pause
2. **Session Persistence** - Your playback state is saved automatically
3. **Responsive Design** - Works great on tablets and smaller screens
4. **Dark Theme** - Easy on the eyes, especially at night

## Need Help?

1. Check the browser console (F12) for error messages
2. Verify backend connectivity
3. Clear browser cache if things look weird
4. Read the full documentation in README.md

## File Structure Quick Reference

```
src/
├── App.jsx              # Main app component
├── components/
│   ├── Player.jsx       # Audio player
│   ├── Sidebar.jsx      # Navigation
│   ├── TrackList.jsx    # Track display
│   └── PlaylistView.jsx # Playlist management
├── services/
│   └── api.js           # Backend API calls
├── store/
│   └── playerStore.js   # State management
└── index.css            # Styles
```

## What's Next?

- Explore different views (Home, Browse, Now Playing)
- Create your first playlist
- Start playing your music!
- Customize the application to your liking

---

**Happy listening! 🎵**

For more detailed information, see the full [README.md](./README.md)