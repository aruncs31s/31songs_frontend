import { useState } from 'react';
import { Play, Pause, Plus, Heart, Clock } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

const Equalizer = () => (
  <div className="sp-eq">
    <div className="sp-eq-bar" />
    <div className="sp-eq-bar" />
    <div className="sp-eq-bar" />
  </div>
);

const TrackList = ({ tracks = [], onTrackSelect, showAlbum = true }) => {
  const { currentTrack, isPlaying, playTrack, addToQueue } = usePlayerStore();
  const [liked, setLiked] = useState({});

  if (!tracks || tracks.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#b3b3b3' }}>
        No tracks found
      </div>
    );
  }

  const handlePlay = (track) => {
    playTrack(track, tracks);
    if (onTrackSelect) onTrackSelect(track);
  };

  return (
    <div>
      {/* Table header */}
      <div className="sp-track-table-header">
        <span style={{ textAlign: 'center' }}>#</span>
        <span>Title</span>
        {showAlbum && <span>Album</span>}
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Clock size={14} />
        </span>
      </div>

      {/* Track rows */}
      <div style={{ marginTop: 8 }}>
        {tracks.map((track, index) => {
          const isCurrent = currentTrack?.id === track.id;
          const artUrl = track.hasAlbumArt ? api.getAlbumArt(track.id) : null;

          return (
            <div
              key={track.id || index}
              className={`sp-track-row ${isCurrent ? 'playing' : ''}`}
              style={{ gridTemplateColumns: showAlbum ? '40px 1fr 1fr 60px' : '40px 1fr 60px' }}
              onClick={() => handlePlay(track)}
            >
              {/* # / play icon */}
              <div className="sp-track-num">
                {isCurrent && isPlaying ? (
                  <Equalizer />
                ) : isCurrent ? (
                  <Play size={14} style={{ color: '#1DB954' }} />
                ) : (
                  <>
                    <span
                      className="sp-track-num-text"
                      style={{ color: '#b3b3b3', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {index + 1}
                    </span>
                    <Play
                      size={14}
                      className="sp-track-num-play"
                      style={{ color: '#fff' }}
                    />
                  </>
                )}
              </div>

              {/* Title + artist */}
              <div className="sp-track-main">
                <div className="sp-track-art">
                  {artUrl
                    ? <img src={artUrl} alt="" />
                    : <span>♫</span>
                  }
                </div>
                <div className="sp-track-info">
                  <p className={`sp-track-title ${isCurrent ? 'active' : ''}`}>
                    {track.title || 'Unknown Title'}
                  </p>
                  <p className="sp-track-artist">
                    {track.artist || 'Unknown Artist'}
                  </p>
                </div>
              </div>

              {/* Album */}
              {showAlbum && (
                <div className="sp-track-album">
                  {track.album || ''}
                </div>
              )}

              {/* Duration */}
              <div className="sp-track-duration">
                {fmt(track.duration)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TrackList;
