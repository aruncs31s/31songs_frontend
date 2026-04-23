import { useEffect, useRef, useCallback, useState } from 'react';
import {
  Play, Pause, SkipBack, SkipForward,
  Volume2, VolumeX, Repeat, Shuffle, ListMusic,
  Heart, Repeat1, Cast, Wifi, WifiOff, ChevronUp,
  Monitor, Smartphone, Tablet
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useDeviceSync, DEVICE_ID } from '../hooks/useDeviceSync';
import NowPlayingScreen from './NowPlayingScreen';
import DevicePicker from './DevicePicker';
import api from '../services/api';

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

const DeviceTypeIcon = ({ type, size = 16 }) => {
  if (type === 'phone')  return <Smartphone size={size} />;
  if (type === 'tablet') return <Tablet size={size} />;
  return <Monitor size={size} />;
};

export default function Player() {
  const audioRef      = useRef(null);
  const progressRef   = useRef(null);
  const lastSyncRef   = useRef(0);
  const [dragging, setDragging] = useState(false);

  const {
    currentTrack, isPlaying, currentTime, duration, volume,
    repeat, shuffle, queue, queueIndex,
    setCurrentTime, setDuration, setIsPlaying,
    nextTrack, previousTrack, setVolume, setRepeat, setShuffle,
    showNowPlaying, setShowNowPlaying,
    showDevicePicker, setShowDevicePicker,
    devices, activeDeviceId, thisDeviceId, isConnected,
    isActiveDevice,
  } = usePlayerStore();

  // Each Player mounts the sync hook — only mounted once at App level
  const { broadcastPlaybackState, transferPlayback, isRemoteUpdateRef } = useDeviceSync();

  // Create audio element once
  if (!audioRef.current) audioRef.current = new Audio();

  const isActive = isActiveDevice();

  /* ─ Audio: load new track ─ */
  useEffect(() => {
    if (!currentTrack) return;
    const audio = audioRef.current;
    const src   = api.streamTrack(currentTrack.id);
    if (decodeURIComponent(audio.src) !== decodeURIComponent(src)) {
      audio.src = src;
      audio.load();
    }
    audio.volume = volume;
    if (isPlaying && isActive) audio.play().catch(() => {});
    else audio.pause();
  }, [currentTrack?.id]); // eslint-disable-line

  /* ─ Audio: play / pause ─ */
  useEffect(() => {
    if (!currentTrack) return;
    const audio = audioRef.current;
    if (isPlaying && isActive) audio.play().catch(() => {});
    else audio.pause();
    // Broadcast immediately on play/pause
    if (!isRemoteUpdateRef.current) {
      broadcastPlaybackState({ currentTrack, isPlaying, currentTime, volume, queue, queueIndex });
      lastSyncRef.current = Date.now();
    }
  }, [isPlaying]); // eslint-disable-line

  /* ─ Audio: volume ─ */
  useEffect(() => { audioRef.current.volume = volume; }, [volume]);

  /* ─ Audio: seek from remote ─ */
  useEffect(() => {
    if (isRemoteUpdateRef.current && Math.abs(audioRef.current.currentTime - currentTime) > 2) {
      audioRef.current.currentTime = currentTime;
    }
  }, [currentTime]); // eslint-disable-line

  /* ─ Audio: event listeners ─ */
  useEffect(() => {
    const audio = audioRef.current;

    const onTime = () => {
      if (dragging) return;
      setCurrentTime(audio.currentTime);
      if (isActive && Date.now() - lastSyncRef.current > 5000 && !isRemoteUpdateRef.current) {
        lastSyncRef.current = Date.now();
        broadcastPlaybackState({ currentTrack, isPlaying, currentTime: audio.currentTime, volume, queue, queueIndex });
      }
    };
    const onMeta  = () => setDuration(audio.duration);
    const onEnded = () => { repeat === 'one' ? (audio.currentTime = 0, audio.play()) : nextTrack(); };

    audio.addEventListener('timeupdate',    onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended',         onEnded);
    return () => {
      audio.removeEventListener('timeupdate',    onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended',         onEnded);
    };
  }); // run every render so closures stay fresh

  /* ─ Seek helpers ─ */
  const seek = useCallback((ratio) => {
    if (!duration) return;
    const t = Math.max(0, Math.min(ratio, 1)) * duration;
    audioRef.current.currentTime = t;
    setCurrentTime(t);
    broadcastPlaybackState({ currentTrack, isPlaying, currentTime: t, volume, queue, queueIndex });
  }, [duration, currentTrack, isPlaying, volume, queue, queueIndex, broadcastPlaybackState]); // eslint-disable-line

  const getRatioFromEvent = (e, el) => {
    const rect = el.getBoundingClientRect();
    return (e.clientX - rect.left) / rect.width;
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    setDragging(true);
    seek(getRatioFromEvent(e, progressRef.current));
    const onMove = (mv) => seek(getRatioFromEvent(mv, progressRef.current));
    const onUp   = (mv) => { seek(getRatioFromEvent(mv, progressRef.current)); setDragging(false); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
  };

  const cycleRepeat = () => {
    const m = ['off', 'all', 'one'];
    setRepeat(m[(m.indexOf(repeat) + 1) % m.length]);
  };

  const toggleMute = () => setVolume(volume > 0 ? 0 : 0.7);

  const pct = duration ? (currentTime / duration) * 100 : 0;
  const albumArtUrl = currentTrack?.hasAlbumArt ? api.getAlbumArt(currentTrack.id) : null;

  // Current playing device info
  const activeDevice  = devices.find(d => d.id === (activeDeviceId || thisDeviceId));
  const isOnThisDevice = !activeDeviceId || activeDeviceId === thisDeviceId;
  const deviceLabel   = isOnThisDevice ? 'This device' : (activeDevice?.name ?? 'Another device');
  const deviceType    = activeDevice?.type ?? 'computer';

  return (
    <>
      {/* ══ Full-screen Now Playing ══ */}
      {showNowPlaying && (
        <NowPlayingScreen onSeek={(t) => { audioRef.current.currentTime = t; setCurrentTime(t); }} />
      )}

      {/* ══ Device Picker popup ══ */}
      {showDevicePicker && (
        <div className="sp-device-picker-anchor">
          <DevicePicker onTransfer={transferPlayback} />
        </div>
      )}

      {/* ══ PLAYER BAR ══ */}
      <div className="sp-player">

        {/* ── LEFT: Track info ── */}
        <div className="sp-player-left">
          {currentTrack ? (
            <>
              {/* Album art — click to open full-screen */}
              <button
                className="sp-art"
                onClick={() => setShowNowPlaying(true)}
                aria-label="Open Now Playing"
              >
                {albumArtUrl
                  ? <img src={albumArtUrl} alt="" className="sp-art-img" />
                  : <div className="sp-art-placeholder"><span>♫</span></div>
                }
                <div className="sp-art-hover-hint"><ChevronUp size={14} /></div>
              </button>

              <div className="sp-track-meta">
                <button
                  className="sp-track-title"
                  onClick={() => setShowNowPlaying(true)}
                >
                  {currentTrack.title}
                </button>
                <span className="sp-track-artist">{currentTrack.artist}</span>
              </div>

              <button className="sp-icon-btn" aria-label="Like">
                <Heart size={16} />
              </button>
            </>
          ) : (
            <div className="text-xs text-gray-600 pl-4">Nothing playing yet</div>
          )}
        </div>

        {/* ── CENTER: Controls + progress ── */}
        <div className="sp-player-center">
          <div className="sp-controls">
            <button
              className={`sp-icon-btn ${shuffle ? 'sp-icon-active' : ''}`}
              onClick={() => setShuffle(!shuffle)}
              title="Shuffle"
            >
              <Shuffle size={16} />
            </button>

            <button className="sp-icon-btn sp-icon-lg" onClick={previousTrack} title="Previous">
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button
              className="sp-play-btn"
              onClick={() => setIsPlaying(!isPlaying)}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying
                ? <Pause size={20} fill="currentColor" />
                : <Play  size={20} fill="currentColor" className="ml-0.5" />
              }
            </button>

            <button className="sp-icon-btn sp-icon-lg" onClick={nextTrack} title="Next">
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              className={`sp-icon-btn ${repeat !== 'off' ? 'sp-icon-active' : ''}`}
              onClick={cycleRepeat}
              title={`Repeat: ${repeat}`}
            >
              {repeat === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
            </button>
          </div>

          {/* Progress bar */}
          <div className="sp-progress-row">
            <span className="sp-time">{fmt(currentTime)}</span>
            <div
              ref={progressRef}
              className="sp-progress"
              onMouseDown={handleMouseDown}
            >
              <div className="sp-progress-track">
                <div className="sp-progress-fill" style={{ width: `${pct}%` }} />
                <div className="sp-progress-thumb" style={{ left: `${pct}%` }} />
              </div>
            </div>
            <span className="sp-time sp-time-right">{fmt(duration)}</span>
          </div>
        </div>

        {/* ── RIGHT: Volume + Device ── */}
        <div className="sp-player-right">
          <button className="sp-icon-btn" title="Queue">
            <ListMusic size={16} />
          </button>

          {/* Device button — the main entry point */}
          <button
            className={`sp-device-btn ${showDevicePicker ? 'sp-icon-active' : ''}`}
            onClick={() => setShowDevicePicker(!showDevicePicker)}
            title="Connect to a device"
          >
            <DeviceTypeIcon type={deviceType} size={16} />
            {isConnected
              ? <span className="sp-device-online-dot" />
              : <WifiOff size={8} className="sp-device-offline-icon" />
            }
          </button>

          {/* Volume */}
          <div className="sp-volume">
            <button className="sp-icon-btn" onClick={toggleMute}>
              {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <div className="sp-vol-track-wrap">
              <div className="sp-vol-track" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setVolume((e.clientX - rect.left) / rect.width);
              }}>
                <div className="sp-vol-fill" style={{ width: `${volume * 100}%` }} />
                <div className="sp-vol-thumb" style={{ left: `${volume * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Playing-on bar (below player, right side) ── */}
      <div className="sp-playing-on-bar">
        <button
          className="sp-playing-on-btn"
          onClick={() => setShowDevicePicker(!showDevicePicker)}
        >
          <Cast size={11} className={isConnected ? 'text-green-400' : 'text-gray-600'} />
          <span>
            {isOnThisDevice ? 'Listening on' : 'Playing on'}
            {' '}
            <span className={isOnThisDevice ? 'text-white' : 'text-green-400'}>
              {deviceLabel}
            </span>
          </span>
        </button>
      </div>
    </>
  );
}