import { useEffect, useRef, useCallback, useState } from 'react';
import {
  Play, Pause, SkipBack, SkipForward,
  Volume2, VolumeX, Repeat, Shuffle, ListMusic,
  Heart, Repeat1, Cast, WifiOff, ChevronUp,
  Monitor, Smartphone, Tablet
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useDeviceSync, DEVICE_ID } from '../hooks/useDeviceSync';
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
  const audioRef    = useRef(null);
  const progressRef = useRef(null);
  const lastSyncRef = useRef(0);
  const prevActiveRef = useRef(null);   // track previous activeDeviceId value
  const [dragging, setDragging] = useState(false);

  const {
    currentTrack, isPlaying, currentTime, duration, volume,
    repeat, shuffle, queue, queueIndex, forcePlayTick,
    setCurrentTime, setDuration, setIsPlaying,
    nextTrack, previousTrack, setVolume, setRepeat, setShuffle,
    showNowPlaying, setShowNowPlaying,
    showDevicePicker, setShowDevicePicker,
    devices, activeDeviceId, thisDeviceId, isConnected,
    isActiveDevice, registerSeek,
  } = usePlayerStore();

  const { broadcastPlaybackState, transferPlayback, isRemoteUpdateRef } = useDeviceSync();

  // Create audio element once
  if (!audioRef.current) audioRef.current = new Audio();

  // Register seek callback in store so NowPlayingScreen can call it
  const seek = useCallback((ratio) => {
    if (!duration) return;
    const t = Math.max(0, Math.min(ratio, 1)) * duration;
    audioRef.current.currentTime = t;
    setCurrentTime(t);
    broadcastPlaybackState({ currentTrack, isPlaying, currentTime: t, volume, queue, queueIndex });
    lastSyncRef.current = Date.now();
  }, [duration, currentTrack, isPlaying, volume, queue, queueIndex, broadcastPlaybackState]); // eslint-disable-line

  // Keep store's seekTo up-to-date whenever seek changes
  useEffect(() => { registerSeek((t) => { audioRef.current.currentTime = t; setCurrentTime(t); }); }, []); // eslint-disable-line

  const isActive = isActiveDevice();

  // ─────────────────────────────────────────────────────────────────────────
  // CORE FIX: Watch activeDeviceId — when THIS device becomes the active one,
  // immediately load + seek + play, regardless of whether isPlaying changed.
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const wasThisDeviceActive =
      prevActiveRef.current === null ||          // initial state
      prevActiveRef.current === thisDeviceId ||  // was already this device
      prevActiveRef.current === '';              // no active device (= local)

    const isNowThisDeviceActive =
      !activeDeviceId || activeDeviceId === thisDeviceId;

    const justBecameActive = !wasThisDeviceActive && isNowThisDeviceActive;
    const justBecameInactive = wasThisDeviceActive && !isNowThisDeviceActive;

    if (justBecameActive && currentTrack) {
      // ── This device was just selected: load track, seek, play immediately ──
      const audio = audioRef.current;
      const src   = api.streamTrack(currentTrack.id);

      const startPlaying = () => {
        // Sync to exact server position
        if (Math.abs(audio.currentTime - currentTime) > 0.5) {
          audio.currentTime = currentTime;
        }
        audio.volume = volume;
        if (isPlaying) {
          audio.play().catch(e => console.warn('[Player] Transfer auto-play blocked:', e));
        }
      };

      if (decodeURIComponent(audio.src) !== decodeURIComponent(src)) {
        // Track differs — reload it first
        audio.src = src;
        audio.load();
        audio.addEventListener('canplay', startPlaying, { once: true });
      } else {
        // Same track — just seek + play
        startPlaying();
      }
    }

    if (justBecameInactive) {
      // ── This device is no longer active: stop its audio ──
      audioRef.current.pause();
    }

    prevActiveRef.current = activeDeviceId;
  }, [activeDeviceId, thisDeviceId]); // eslint-disable-line

  // ─────────────────────────────────────────────────────────────────────────
  // Load / play when currentTrack changes (normal local play)
  // ─────────────────────────────────────────────────────────────────────────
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

  // ─────────────────────────────────────────────────────────────────────────
  // forcePlayTick: triggered by the 'play' command from another device.
  // Since isPlaying might already be true, we can't rely on [isPlaying] effect.
  // Instead, directly call audio.play() whenever this counter increments.
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (forcePlayTick === 0) return; // skip initial mount
    if (!currentTrack) return;
    const audio = audioRef.current;
    // Sync position before playing
    if (Math.abs(audio.currentTime - currentTime) > 1) {
      audio.currentTime = currentTime;
    }
    audio.play().catch(e => console.warn('[Player] forcePlay blocked by browser:', e));
  }, [forcePlayTick]); // eslint-disable-line

  // ─────────────────────────────────────────────────────────────────────────
  // Play / pause toggle (local)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentTrack) return;
    const audio = audioRef.current;
    if (isPlaying && isActive) audio.play().catch(() => {});
    else audio.pause();

    // Broadcast state change immediately (not from a remote update)
    if (!isRemoteUpdateRef.current) {
      broadcastPlaybackState({
        currentTrack, isPlaying,
        currentTime: audio.currentTime, // use real position, not stale store value
        volume, queue, queueIndex,
      });
      lastSyncRef.current = Date.now();
    }
  }, [isPlaying]); // eslint-disable-line

  // ─────────────────────────────────────────────────────────────────────────
  // Remote seek: when server pushes a new currentTime, sync audio
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isRemoteUpdateRef.current && Math.abs(audioRef.current.currentTime - currentTime) > 1) {
      audioRef.current.currentTime = currentTime;
    }
  }, [currentTime]); // eslint-disable-line

  // Volume
  useEffect(() => { audioRef.current.volume = volume; }, [volume]);

  // ─────────────────────────────────────────────────────────────────────────
  // Audio events (runs every render so closures are always fresh)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const audio = audioRef.current;

    const onTime = () => {
      if (dragging) return;
      setCurrentTime(audio.currentTime);
      // Throttled sync: only the active device pushes playback state
      if (isActive && !isRemoteUpdateRef.current && Date.now() - lastSyncRef.current > 4000) {
        lastSyncRef.current = Date.now();
        broadcastPlaybackState({
          currentTrack, isPlaying,
          currentTime: audio.currentTime,
          volume, queue, queueIndex,
        });
      }
    };

    const onMeta  = () => setDuration(audio.duration);
    const onEnded = () => {
      if (repeat === 'one') { audio.currentTime = 0; audio.play(); }
      else nextTrack();
    };

    audio.addEventListener('timeupdate',     onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended',          onEnded);
    return () => {
      audio.removeEventListener('timeupdate',     onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended',          onEnded);
    };
  }); // intentionally no deps — runs every render for fresh closures

  // ─────────────────────────────────────────────────────────────────────────
  // Seek helpers
  // ─────────────────────────────────────────────────────────────────────────

  const getRatio = (e, el) => {
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    setDragging(true);
    seek(getRatio(e, progressRef.current));
    const onMove = (mv) => seek(getRatio(mv, progressRef.current));
    const onUp   = (mv) => {
      seek(getRatio(mv, progressRef.current));
      setDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
  };

  const cycleRepeat = () => {
    const m = ['off', 'all', 'one'];
    setRepeat(m[(m.indexOf(repeat) + 1) % m.length]);
  };

  const toggleMute = () => setVolume(volume > 0 ? 0 : 0.7);

  const pct         = duration ? (currentTime / duration) * 100 : 0;
  const albumArtUrl = currentTrack?.hasAlbumArt ? api.getAlbumArt(currentTrack.id) : null;

  const activeDevice    = devices.find(d => d.id === (activeDeviceId || thisDeviceId));
  const isOnThisDevice  = !activeDeviceId || activeDeviceId === thisDeviceId;
  const deviceLabel     = isOnThisDevice ? 'This device' : (activeDevice?.name ?? 'Another device');
  const deviceType      = activeDevice?.type ?? 'computer';

  return (
    <>

      {/* ══ Device Picker popup ══ */}
      {showDevicePicker && (
        <div className="sp-device-picker-anchor">
          <DevicePicker onTransfer={transferPlayback} />
        </div>
      )}

      {/* ══ SPOTIFY PLAYER BAR ══ */}
      <div className="sp-player">

        {/* ── LEFT: Track info ── */}
        <div className="sp-player-left">
          {currentTrack ? (
            <>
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
              <div
                className="sp-vol-track"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setVolume((e.clientX - rect.left) / rect.width);
                }}
              >
                <div className="sp-vol-fill"  style={{ width: `${volume * 100}%` }} />
                <div className="sp-vol-thumb" style={{ left: `${volume * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}