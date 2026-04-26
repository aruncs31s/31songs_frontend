import { useState, useEffect } from 'react';
import { Play, Music2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Player from './components/Player';
import MobilePlayer from './components/MobilePlayer';
import MobileNav from './components/MobileNav';
import TrackList from './components/TrackList';
import PlaylistView from './components/PlaylistView';
import NowPlayingScreen from './components/NowPlayingScreen';
import { usePlayerStore } from './store/playerStore';
import api from './services/api';
import './index.css';

/* ─── Home Page ─────────────────────────────────────── */
function HomePage() {
  const [tracks, setTracks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const { playTrack } = usePlayerStore();

  useEffect(() => { fetchInitialData(); }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const [tracksRes, statsRes] = await Promise.all([
        api.getTracks({ limit: 50 }),
        api.getRecentlyPlayedStats().catch(() => null),
      ]);
      setTracks(tracksRes.data || []);
      setStats(statsRes?.data || null);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="sp-main-scroll">
      {/* Hero header */}
      <div className="sp-content-header">
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 6 }}>
          Good evening
        </h1>
        <p style={{ color: '#b3b3b3', fontSize: 14 }}>
          Your music library — stream anywhere, pick up where you left off.
        </p>
      </div>

      <div className="sp-content-section">
        {/* Stats */}
        {stats && stats.totalTracks > 0 && (
          <>
            <h2 className="sp-section-title">Your Stats</h2>
            <div className="sp-stats-grid" style={{ marginBottom: 32 }}>
              {[
                { label: 'Total Tracks', value: stats.totalTracks, accent: true },
                { label: 'Times Played', value: stats.timesPlayed },
                { label: 'Total Listened', value: formatHours(stats.totalDuration) },
                { label: 'Avg. Duration', value: formatSeconds(stats.avgDuration) },
              ].map(({ label, value, accent }) => (
                <div key={label} className="sp-stat-card">
                  <p className="sp-stat-label">{label}</p>
                  <p className={`sp-stat-value ${accent ? 'sp-stat-accent' : ''}`}>{value}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Quick picks — recent tracks */}
        {tracks.length > 0 && (
          <>
            <h2 className="sp-section-title">Recently Added</h2>
            <div className="sp-featured-grid" style={{ marginBottom: 32 }}>
              {tracks.slice(0, 8).map((track) => {
                const art = track.hasAlbumArt ? api.getAlbumArt(track.id) : null;
                return (
                  <div
                    key={track.id}
                    className="sp-featured-item"
                    onClick={() => playTrack(track, tracks)}
                  >
                    <div className="sp-featured-art">
                      {art ? <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '♫'}
                    </div>
                    <span className="sp-featured-text">{track.title}</span>
                    <button
                      className="sp-featured-play"
                      onClick={(e) => { e.stopPropagation(); playTrack(track, tracks); }}
                      aria-label={`Play ${track.title}`}
                    >
                      <Play size={20} fill="currentColor" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* All tracks */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 className="sp-section-title" style={{ marginBottom: 0 }}>All Tracks</h2>
          {tracks.length > 0 && (
            <span style={{ fontSize: 13, color: '#b3b3b3' }}>{tracks.length} songs</span>
          )}
        </div>
        {isLoading ? (
          <LoadingSpinner />
        ) : tracks.length > 0 ? (
          <TrackList tracks={tracks} onTrackSelect={(t) => playTrack(t, tracks)} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}

/* ─── Browse Page ───────────────────────────────────── */
function BrowsePage() {
  const [view, setView] = useState('tracks');
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { playTrack } = usePlayerStore();

  useEffect(() => { fetchItems(); }, [view]); // eslint-disable-line

  const fetchItems = async () => {
    setIsLoading(true);
    try {
      let res;
      if (view === 'tracks')       res = await api.getTracks({ limit: 100 });
      else if (view === 'artists') res = await api.getArtists({ limit: 100 });
      else if (view === 'albums')  res = await api.getAlbums({ limit: 100 });
      setItems(res.data || []);
    } catch (err) {
      console.error('Error fetching:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="sp-main-scroll">
      <div className="sp-content-header">
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 16 }}>Browse</h1>
        {/* Filter pills */}
        <div style={{ display: 'flex', gap: 8 }}>
          {['tracks', 'artists', 'albums'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '6px 16px',
                borderRadius: 99,
                border: 'none',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'background 0.15s, color 0.15s',
                background: view === v ? '#fff' : 'rgba(255,255,255,0.12)',
                color: view === v ? '#000' : '#fff',
              }}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="sp-content-section">
        {isLoading ? (
          <LoadingSpinner />
        ) : view === 'tracks' ? (
          <TrackList tracks={items} onTrackSelect={(t) => playTrack(t, items)} />
        ) : (
          <div className="sp-card-grid">
            {items.map((item) => (
              <div key={item.id || item.name} className="sp-card">
                <div className="sp-card-art">
                  <span>♪</span>
                  <button className="sp-card-play-btn" aria-label="Play">
                    <Play size={22} fill="currentColor" />
                  </button>
                </div>
                <p className="sp-card-name">{item.name || item.title}</p>
                <p className="sp-card-sub">
                  {item.artist || (item.trackCount ? `${item.trackCount} tracks` : '')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Queue Page ────────────────────────────────────── */
function QueuePage() {
  const { queue, queueIndex, setQueueIndex, removeFromQueue, playTrack } = usePlayerStore();

  return (
    <div className="sp-main-scroll">
      <div className="sp-content-header">
        <h1 style={{ fontSize: 32, fontWeight: 900 }}>Up Next</h1>
      </div>
      <div className="sp-content-section">
        {queue.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 0', color: '#b3b3b3' }}>
            <Music2 size={64} style={{ marginBottom: 16, opacity: 0.3 }} />
            <p style={{ fontSize: 18, fontWeight: 700 }}>Queue is empty</p>
            <p style={{ fontSize: 14, marginTop: 8 }}>Start playing a track to fill it up</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {queue.map((track, index) => {
              const isCurrent = index === queueIndex;
              return (
                <div
                  key={`${track.id}-${index}`}
                  onClick={() => { setQueueIndex(index); playTrack(track); }}
                  className={isCurrent ? 'sp-track-row playing' : 'sp-track-row'}
                  style={{ gridTemplateColumns: '40px 1fr auto' }}
                >
                  <div className="sp-track-num">
                    {isCurrent
                      ? <Equalizer />
                      : <span className="sp-track-num-text" style={{ display: 'block' }}>{index + 1}</span>
                    }
                  </div>
                  <div className="sp-track-main">
                    <div className="sp-track-art"><span>♫</span></div>
                    <div className="sp-track-info">
                      <p className={`sp-track-title ${isCurrent ? 'active' : ''}`}>{track.title}</p>
                      <p className="sp-track-artist">{track.artist}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFromQueue(index); }}
                    style={{
                      background: 'none', border: 'none', color: '#535353',
                      cursor: 'pointer', fontSize: 12, padding: '4px 8px', borderRadius: 4,
                      transition: 'color 0.15s',
                    }}
                    onMouseEnter={e => e.target.style.color = '#ff4c4c'}
                    onMouseLeave={e => e.target.style.color = '#535353'}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── App Shell ─────────────────────────────────────── */
export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const {
    playTrack, setVolume, setCurrentTime, setCurrentTrack,
    showNowPlaying, setShowNowPlaying,
  } = usePlayerStore();

  useEffect(() => {
    initializeApp();
    fetchPlaylists();
  }, []); // eslint-disable-line

  const initializeApp = async () => {
    try {
      let sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        const res = await api.createSession();
        sessionId = res.data.id;
        localStorage.setItem('sessionId', sessionId);
      }
      try {
        const res = await api.getLastPlayed(sessionId);
        const lp = res?.data;
        if (lp?.trackId) {
          const trackRes = await api.getTrack(lp.trackId);
          const track = trackRes?.data;
          if (track) {
            setCurrentTrack(track);
            if (lp.volume)   setVolume(lp.volume);
            if (lp.position) setCurrentTime(lp.position);
          }
        }
      } catch { /* no last played — fine */ }
    } catch (err) {
      console.error('Error initializing app:', err);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await api.getPlaylists();
      setPlaylists(res.data || []);
    } catch (err) {
      console.error('Error fetching playlists:', err);
    }
  };

  const navigate = (page) => {
    setCurrentPage(page);
    if (page !== 'playlist') setSelectedPlaylistId(null);
  };

  return (
    <div className="spotify-root">
      {/* ── Body: sidebar + main ── */}
      <div className="spotify-body">
        {/* Left sidebar */}
        <Sidebar
          playlists={playlists}
          onPlaylistSelect={(id) => { setSelectedPlaylistId(id); setCurrentPage('playlist'); }}
          onNavigate={navigate}
          currentPage={currentPage}
        />

        {/* Main panel */}
        <main className="sp-main">
          {currentPage === 'home' && <HomePage />}
          {(currentPage === 'tracks' || currentPage === 'browse') && <BrowsePage />}
          {currentPage === 'now-playing' && <QueuePage />}
          {currentPage === 'playlist' && selectedPlaylistId && (
            <PlaylistView
              playlistId={selectedPlaylistId}
              onBack={() => setCurrentPage('home')}
            />
          )}
        </main>
      </div>

      {/* ── Desktop player bar ── */}
      <div className="sp-player-wrap">
        <Player />
      </div>

      {/* ── Mobile mini player + bottom nav ── */}
      <MobilePlayer onOpenNowPlaying={() => setShowNowPlaying(true)} />
      <MobileNav currentPage={currentPage} onNavigate={navigate} />

      {/* ── Full-screen now playing overlay ── */}
      {showNowPlaying && (
        <NowPlayingScreen onClose={() => setShowNowPlaying(false)} />
      )}
    </div>
  );
}

/* ─── Shared tiny components ─────────────────────────── */
function LoadingSpinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#b3b3b3', gap: 12 }}>
      <div style={{
        width: 24, height: 24, borderRadius: '50%',
        border: '2px solid #535353', borderTopColor: '#1DB954',
        animation: 'spin 0.8s linear infinite',
      }} />
      Loading…
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function EmptyState() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 0', color: '#b3b3b3' }}>
      <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#282828', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Play size={32} style={{ color: '#535353', marginLeft: 4 }} />
      </div>
      <p style={{ fontWeight: 700, marginBottom: 8 }}>No tracks found</p>
      <p style={{ fontSize: 14 }}>Upload some music to get started</p>
    </div>
  );
}

function Equalizer() {
  return (
    <div className="sp-eq">
      <div className="sp-eq-bar" />
      <div className="sp-eq-bar" />
      <div className="sp-eq-bar" />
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
