import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Player from './components/Player';
import TrackList from './components/TrackList';
import PlaylistView from './components/PlaylistView';
import NowPlayingScreen from './components/NowPlayingScreen';
import { usePlayerStore } from './store/playerStore';
import api from './services/api';
import './index.css';

function HomePage() {
  const [tracks, setTracks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const { setQueue, playTrack } = usePlayerStore();

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const [tracksRes, statsRes] = await Promise.all([
        api.getTracks({ limit: 50 }),
        api.getRecentlyPlayedStats().catch(() => null),
      ]);
      setTracks(tracksRes.data || []);
      setStats(statsRes?.data || null);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayTrack = (track) => {
    playTrack(track, tracks);
  };

  return (
    <div className="flex-1 overflow-y-auto main-scroll">
      {/* Hero Section */}
      <div className="bg-gradient-to-b from-primary/20 to-secondary p-6 md:p-12 border-b border-tertiary">
        <h1 className="text-3xl md:text-5xl font-bold mb-3">Welcome to 31 Songs</h1>
        <p className="text-gray-400 text-sm md:text-base max-w-xl">
          Your music library. Stream on any device, pick up right where you left off.
        </p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="p-4 md:p-8 border-b border-tertiary">
          <h2 className="text-xl font-bold mb-4">Your Stats</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Total Tracks',   value: stats.totalTracks || 0 },
              { label: 'Times Played',   value: stats.timesPlayed || 0 },
              { label: 'Total Listened', value: formatHours(stats.totalDuration) },
              { label: 'Avg. Duration',  value: formatSeconds(stats.avgDuration) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-tertiary p-4 rounded-xl">
                <p className="text-gray-400 text-xs mb-1">{label}</p>
                <p className="text-2xl font-bold text-primary">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tracks */}
      <div className="p-4 md:p-8">
        <h2 className="text-xl font-bold mb-4">All Tracks</h2>
        {isLoading ? (
          <div className="text-center text-gray-500 py-12">Loading tracks…</div>
        ) : tracks.length > 0 ? (
          <TrackList tracks={tracks} onTrackSelect={handlePlayTrack} />
        ) : (
          <div className="text-center text-gray-500 py-12">No tracks found</div>
        )}
      </div>
    </div>
  );
}

function BrowsePage() {
  const [view, setView] = useState('tracks');
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { playTrack } = usePlayerStore();

  useEffect(() => { fetchItems(); }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchItems = async () => {
    setIsLoading(true);
    try {
      let res;
      if (view === 'tracks')       res = await api.getTracks({ limit: 100 });
      else if (view === 'artists') res = await api.getArtists({ limit: 100 });
      else if (view === 'albums')  res = await api.getAlbums({ limit: 100 });
      setItems(res.data || []);
    } catch (error) {
      console.error('Error fetching:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto main-scroll p-4 md:p-8">

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {['tracks', 'artists', 'albums'].map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-5 py-2 rounded-full text-sm font-semibold transition whitespace-nowrap ${
              view === v ? 'bg-primary text-black' : 'bg-tertiary text-white hover:bg-gray-700'
            }`}
          >
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center text-gray-500 py-12">Loading…</div>
      ) : view === 'tracks' ? (
        <TrackList tracks={items} onTrackSelect={(t) => playTrack(t, items)} />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item) => (
            <div
              key={item.id || item.name}
              className="bg-tertiary rounded-xl p-4 hover:bg-gray-700 transition cursor-pointer group"
            >
              <div className="w-full aspect-square bg-gradient-to-br from-primary/40 to-green-900 rounded-lg flex items-center justify-center mb-3 group-hover:scale-105 transition">
                <span className="text-4xl opacity-40">♪</span>
              </div>
              <p className="font-semibold truncate text-sm">{item.name || item.title}</p>
              <p className="text-xs text-gray-400 truncate mt-0.5">
                {item.artist || (item.trackCount ? `${item.trackCount} tracks` : '')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NowPlayingQueuePage() {
  const { queue, currentTrack, queueIndex, setQueueIndex, removeFromQueue, playTrack } = usePlayerStore();

  return (
    <div className="flex-1 overflow-y-auto main-scroll p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-6">Up Next</h1>

      {queue.length === 0 ? (
        <div className="text-center text-gray-500 py-16">
          <p className="text-5xl mb-4">♫</p>
          <p>Queue is empty. Start playing a track!</p>
        </div>
      ) : (
        <div className="space-y-1">
          {queue.map((track, index) => {
            const isCurrent = index === queueIndex;
            return (
              <div
                key={`${track.id}-${index}`}
                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition group ${
                  isCurrent
                    ? 'bg-primary/15 border border-primary/30'
                    : 'hover:bg-tertiary'
                }`}
                onClick={() => {
                  setQueueIndex(index);
                  playTrack(track);
                }}
              >
                <span className={`w-6 text-center text-sm font-mono flex-shrink-0 ${isCurrent ? 'text-primary' : 'text-gray-500'}`}>
                  {isCurrent ? '▶' : index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold truncate text-sm ${isCurrent ? 'text-primary' : ''}`}>{track.title}</p>
                  <p className="text-xs text-gray-400 truncate">{track.artist}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); removeFromQueue(index); }}
                  className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition px-2 py-1 text-xs rounded"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const { playTrack, setVolume, setCurrentTime, setCurrentTrack, showNowPlaying, setShowNowPlaying } = usePlayerStore();

  useEffect(() => {
    initializeApp();
    fetchPlaylists();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const initializeApp = async () => {
    try {
      // Ensure session exists
      let sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        const res = await api.createSession();
        sessionId = res.data.id;
        localStorage.setItem('sessionId', sessionId);
      }

      // Restore last played state from server — this is what allows cross-device continuity
      try {
        const res = await api.getLastPlayed(sessionId);
        const lp = res?.data;
        if (lp?.trackId) {
          // Fetch the track details
          const trackRes = await api.getTrack(lp.trackId);
          const track = trackRes?.data;
          if (track) {
            setCurrentTrack(track);
            if (lp.volume)   setVolume(lp.volume);
            if (lp.position) setCurrentTime(lp.position);
            // Don't auto-play on restore; let the user decide
          }
        }
      } catch {
        // No last played state — that's fine
      }
    } catch (error) {
      console.error('Error initializing app:', error);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await api.getPlaylists();
      setPlaylists(res.data || []);
    } catch (error) {
      console.error('Error fetching playlists:', error);
    }
  };

return (
    <div className="flex h-screen bg-secondary overflow-hidden">
      <Sidebar
        playlists={playlists}
        onPlaylistSelect={(id) => { setSelectedPlaylistId(id); setCurrentPage('playlist'); }}
        onNavigate={setCurrentPage}
        currentPage={currentPage}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'tracks' && <BrowsePage />}
        {currentPage === 'browse' && <BrowsePage />}
        {currentPage === 'now-playing' && <NowPlayingQueuePage />}
        {currentPage === 'playlist' && selectedPlaylistId && (
          <PlaylistView
            playlistId={selectedPlaylistId}
            onBack={() => setCurrentPage('home')}
          />
        )}

        <Player />

        {showNowPlaying && currentTrack && (
          <NowPlayingScreen onClose={() => setShowNowPlaying(false)} />
        )}
      </div>
    </div>
  );
}

/* Helpers */
function formatHours(seconds) {
  if (!seconds) return '0h';
  return `${Math.floor(seconds / 3600)}h`;
}
function formatSeconds(seconds) {
  if (!seconds) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
