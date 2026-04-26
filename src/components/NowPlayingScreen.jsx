import { useEffect, useRef } from 'react';
import {
  ChevronDown, SkipBack, SkipForward, Play, Pause,
  Volume2, Repeat, Shuffle, ListMusic, Cast, Heart, Share2, Repeat1
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export default function NowPlayingScreen() {
  const progressRef = useRef(null);
  const {
    currentTrack, isPlaying, currentTime, duration, volume,
    repeat, shuffle, queue, queueIndex,
    setIsPlaying, setVolume, setRepeat, setShuffle,
    nextTrack, previousTrack,
    setShowNowPlaying, setShowDevicePicker,
    devices, activeDeviceId, thisDeviceId, isConnected,
    seekTo,
  } = usePlayerStore();

  // Close on Escape
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') setShowNowPlaying(false); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [setShowNowPlaying]);

  const getRatio = (e, el) => {
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  };

  const handleProgressDown = (e) => {
    e.preventDefault();
    if (!seekTo) return;
    seekTo(getRatio(e, progressRef.current) * duration);
    const onMove = (mv) => seekTo(getRatio(mv, progressRef.current) * duration);
    const onUp   = (mv) => { seekTo(getRatio(mv, progressRef.current) * duration); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const cycleRepeat = () => {
    const m = ['off', 'all', 'one'];
    setRepeat(m[(m.indexOf(repeat) + 1) % m.length]);
  };

  const pct = duration ? (currentTime / duration) * 100 : 0;
  const albumArtUrl = currentTrack?.hasAlbumArt ? api.getAlbumArt(currentTrack.id) : null;

  const activeDevice  = devices.find(d => d.id === (activeDeviceId || thisDeviceId));
  const isOnThisDevice = !activeDeviceId || activeDeviceId === thisDeviceId;
  const deviceLabel   = isOnThisDevice ? 'This device' : (activeDevice?.name ?? 'Another device');

  return (
    <div className="now-playing-screen" role="dialog" aria-modal="true">
      {/* Blurred background */}
      <div
        className="now-playing-bg"
        style={albumArtUrl ? { backgroundImage: `url(${albumArtUrl})` } : {}}
      />
      <div className="now-playing-bg-overlay" />

      <div className="now-playing-content">

        {/* Top bar */}
        <div className="now-playing-topbar">
          <button
            className="now-playing-close"
            onClick={() => setShowNowPlaying(false)}
            aria-label="Collapse"
          >
            <ChevronDown size={28} />
          </button>
          <span className="now-playing-context-label">
            {queue.length > 1
              ? `${queueIndex + 1} of ${queue.length} · Queue`
              : 'Now Playing'}
          </span>
          <button className="now-playing-more" aria-label="Share">
            <Share2 size={20} />
          </button>
        </div>

        {/* Album art */}
        <div className="now-playing-art-container">
          <div className={`now-playing-art ${isPlaying ? 'now-playing-art-playing' : ''}`}>
            {albumArtUrl
              ? <img src={albumArtUrl} alt={currentTrack?.title} className="now-playing-art-img" />
              : <div className="now-playing-art-placeholder"><span className="now-playing-art-note">♫</span></div>
            }
          </div>
        </div>

        {/* Track info + like */}
        <div className="now-playing-track-row">
          <div className="now-playing-track-info">
            <h2 className="now-playing-title">{currentTrack?.title || 'Nothing playing'}</h2>
            <p className="now-playing-artist">{currentTrack?.artist || '—'}</p>
            {currentTrack?.album && <p className="now-playing-album">{currentTrack.album}</p>}
          </div>
          <button className="now-playing-like" aria-label="Like"><Heart size={22} /></button>
        </div>

        {/* Progress */}
        <div className="now-playing-progress-section">
          <div
            ref={progressRef}
            className="now-playing-progress-bar"
            onMouseDown={handleProgressDown}
          >
            <div className="now-playing-progress-track">
              <div className="now-playing-progress-fill" style={{ width: `${pct}%` }} />
              <div className="now-playing-progress-thumb" style={{ left: `${pct}%` }} />
            </div>
          </div>
          <div className="now-playing-time-row">
            <span>{fmt(currentTime)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="now-playing-controls">
          <button
            className={`np-ctrl-btn ${shuffle ? 'np-ctrl-active' : ''}`}
            onClick={() => setShuffle(!shuffle)}
          >
            <Shuffle size={20} />
          </button>
          <button className="np-ctrl-btn np-ctrl-secondary" onClick={previousTrack}>
            <SkipBack size={30} fill="currentColor" />
          </button>
          <button className="np-ctrl-play" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying
              ? <Pause size={32} fill="currentColor" />
              : <Play size={32} fill="currentColor" className="ml-1" />
            }
          </button>
          <button className="np-ctrl-btn np-ctrl-secondary" onClick={nextTrack}>
            <SkipForward size={30} fill="currentColor" />
          </button>
          <button
            className={`np-ctrl-btn ${repeat !== 'off' ? 'np-ctrl-active' : ''}`}
            onClick={cycleRepeat}
          >
            {repeat === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
          </button>
        </div>

        {/* Volume */}
        <div className="now-playing-volume-row">
          <Volume2 size={16} className="text-white/40 flex-shrink-0" />
          <input
            type="range" min={0} max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => setVolume(e.target.value / 100)}
            className="now-playing-volume-slider"
          />
        </div>

        {/* Device / playing on */}
        <div className="now-playing-device-row">
          <button
            className="now-playing-device-btn"
            onClick={() => { setShowNowPlaying(false); setTimeout(() => setShowDevicePicker(true), 60); }}
          >
            <Cast size={18} className={isConnected ? 'text-green-400' : 'text-gray-600'} />
            <div className="now-playing-device-info">
              <span className="now-playing-device-label">
                {isOnThisDevice ? 'Listening on' : 'Playing on'}
              </span>
              <span className="now-playing-device-name">{deviceLabel}</span>
            </div>
          </button>
          <button className="np-ctrl-btn" onClick={() => setShowNowPlaying(false)}>
            <ListMusic size={20} />
          </button>
        </div>

      </div>
    </div>
  );
}