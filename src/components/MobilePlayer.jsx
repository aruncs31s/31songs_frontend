import { Play, Pause } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';

/**
 * Mobile mini-player bar that sits just above the bottom navigation.
 * Visible only on screens < 768px (via CSS).
 */
export default function MobilePlayer({ onOpenNowPlaying }) {
  const { currentTrack, isPlaying, setIsPlaying, currentTime, duration } = usePlayerStore();

  if (!currentTrack) return null;

  const albumArtUrl = currentTrack.hasAlbumArt ? api.getAlbumArt(currentTrack.id) : null;
  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className="sp-mobile-player"
      onClick={onOpenNowPlaying}
      role="button"
      aria-label="Open Now Playing"
    >
      {/* Art */}
      <div className="sp-mobile-player-art">
        {albumArtUrl
          ? <img src={albumArtUrl} alt="" />
          : <span>♫</span>
        }
      </div>

      {/* Info */}
      <div className="sp-mobile-player-info">
        <p className="sp-mobile-player-title">{currentTrack.title}</p>
        <p className="sp-mobile-player-artist">{currentTrack.artist}</p>
      </div>

      {/* Play/Pause */}
      <button
        onClick={(e) => { e.stopPropagation(); setIsPlaying(!isPlaying); }}
        style={{
          background: 'none', border: 'none',
          color: '#fff', cursor: 'pointer',
          padding: 8, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform 0.1s',
        }}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying
          ? <Pause size={28} fill="currentColor" />
          : <Play  size={28} fill="currentColor" />
        }
      </button>

      {/* Progress bar at bottom */}
      <div className="sp-mobile-player-progress">
        <div className="sp-mobile-player-progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
