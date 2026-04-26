import { useState, useEffect } from 'react';
import { ArrowLeft, Play, Plus, Trash2, Music, Shuffle } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';
import TrackList from './TrackList';

export default function PlaylistView({ playlistId, onBack }) {
  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks]     = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddTrack, setShowAddTrack] = useState(false);
  const [availableTracks, setAvailableTracks] = useState([]);
  const { playTrack, setQueue, setShuffle } = usePlayerStore();

  useEffect(() => { fetchPlaylist(); }, [playlistId]); // eslint-disable-line

  const fetchPlaylist = async () => {
    setIsLoading(true);
    try {
      const [playlistRes, tracksRes] = await Promise.all([
        api.getPlaylist(playlistId),
        api.getPlaylistTracks(playlistId),
      ]);
      setPlaylist(playlistRes.data);
      setTracks(tracksRes.data || []);
    } catch (err) {
      console.error('Error fetching playlist:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAvailableTracks = async () => {
    try {
      const res = await api.getTracks({ limit: 1000 });
      const ids = new Set(tracks.map(t => t.id));
      setAvailableTracks((res.data || []).filter(t => !ids.has(t.id)));
    } catch (err) { console.error(err); }
  };

  const handleAddTrack = async (track) => {
    try {
      await api.addTrackToPlaylist(playlistId, track.id);
      setTracks(prev => [...prev, track]);
      setAvailableTracks(prev => prev.filter(t => t.id !== track.id));
    } catch (err) { console.error(err); }
  };

  const handleRemoveTrack = async (trackId) => {
    try {
      await api.removeTrackFromPlaylist(playlistId, trackId);
      setTracks(prev => prev.filter(t => t.id !== trackId));
    } catch (err) { console.error(err); }
  };

  const handlePlay = () => {
    if (tracks.length > 0) { setQueue(tracks); playTrack(tracks[0], tracks); }
  };

  const handleShuffle = () => {
    if (tracks.length > 0) { setShuffle(true); setQueue(tracks); playTrack(tracks[Math.floor(Math.random() * tracks.length)], tracks); }
  };

  const handleDeletePlaylist = async () => {
    if (window.confirm(`Delete playlist "${playlist?.name}"?`)) {
      try { await api.deletePlaylist(playlistId); onBack(); }
      catch (err) { console.error(err); }
    }
  };

  if (isLoading) {
    return (
      <div className="sp-main-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div style={{ color: '#b3b3b3' }}>Loading…</div>
      </div>
    );
  }

  return (
    <div className="sp-main-scroll">
      {/* Header */}
      <div className="sp-playlist-header">
        <div className="sp-playlist-cover">
          <Music size={64} style={{ color: '#fff', opacity: 0.5 }} />
        </div>
        <div className="sp-playlist-meta">
          <p className="sp-playlist-type">Playlist</p>
          <h1 className="sp-playlist-name">{playlist?.name || 'Untitled'}</h1>
          <p className="sp-playlist-count">{tracks.length} songs</p>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '24px 24px 8px', flexWrap: 'wrap' }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', color: '#b3b3b3',
            fontSize: 14, cursor: 'pointer', marginRight: 'auto',
            padding: '6px 0', transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#fff'}
          onMouseLeave={e => e.currentTarget.style.color = '#b3b3b3'}
        >
          <ArrowLeft size={18} /> Back
        </button>

        {/* Play */}
        <button
          onClick={handlePlay}
          disabled={tracks.length === 0}
          style={{
            width: 56, height: 56, borderRadius: '50%',
            background: '#1DB954', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: tracks.length === 0 ? 'not-allowed' : 'pointer',
            transition: 'transform 0.15s, background 0.15s',
            boxShadow: '0 8px 24px rgba(29,185,84,0.3)',
          }}
          onMouseEnter={e => { if (tracks.length > 0) e.currentTarget.style.transform = 'scale(1.06)'; }}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Play size={24} fill="#000" color="#000" />
        </button>

        {/* Shuffle */}
        <button
          onClick={handleShuffle}
          disabled={tracks.length === 0}
          style={{
            background: 'none', border: 'none', color: '#b3b3b3',
            cursor: 'pointer', padding: 8, borderRadius: '50%',
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#fff'}
          onMouseLeave={e => e.currentTarget.style.color = '#b3b3b3'}
          title="Shuffle play"
        >
          <Shuffle size={24} />
        </button>

        {/* Add songs */}
        <button
          onClick={() => { setShowAddTrack(true); fetchAvailableTracks(); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff', borderRadius: 99,
            padding: '8px 16px', fontSize: 14, fontWeight: 600,
            cursor: 'pointer', transition: 'border-color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#fff'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'}
        >
          <Plus size={16} /> Add Songs
        </button>

        {/* Delete */}
        <button
          onClick={handleDeletePlaylist}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: '1px solid rgba(255,76,76,0.4)',
            color: '#ff4c4c', borderRadius: 99,
            padding: '8px 16px', fontSize: 14, fontWeight: 600,
            cursor: 'pointer', transition: 'background 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#ff4c4c'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#ff4c4c'; }}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Track list */}
      <div style={{ padding: '0 24px 24px' }}>
        {tracks.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            padding: 64, color: '#b3b3b3', gap: 12,
          }}>
            <Music size={48} style={{ opacity: 0.3 }} />
            <p style={{ fontWeight: 700 }}>No songs yet</p>
            <p style={{ fontSize: 14 }}>Add songs to get started</p>
          </div>
        ) : (
          <TrackList tracks={tracks} showAlbum />
        )}
      </div>

      {/* Add Track Modal */}
      {showAddTrack && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
            zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
          }}
          onClick={() => setShowAddTrack(false)}
        >
          <div
            style={{
              background: '#282828', borderRadius: 12,
              width: '100%', maxWidth: 560,
              maxHeight: '80vh', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Add Songs</h2>
              <button
                onClick={() => setShowAddTrack(false)}
                style={{
                  background: 'none', border: 'none', color: '#b3b3b3',
                  cursor: 'pointer', fontSize: 20, padding: 4, borderRadius: '50%',
                  transition: 'color 0.15s',
                }}
                onMouseEnter={e => e.target.style.color = '#fff'}
                onMouseLeave={e => e.target.style.color = '#b3b3b3'}
              >✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
              {availableTracks.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#b3b3b3', padding: 32 }}>No tracks available</p>
              ) : (
                availableTracks.map((track) => (
                  <div
                    key={track.id}
                    style={{
                      display: 'flex', alignItems: 'center',
                      padding: '10px 12px', borderRadius: 6, gap: 12,
                      transition: 'background 0.12s', cursor: 'default',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{
                      width: 40, height: 40, borderRadius: 4,
                      background: 'linear-gradient(135deg,#282828,#404040)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, fontSize: 16, color: '#535353',
                    }}>♫</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 14, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {track.title}
                      </p>
                      <p style={{ fontSize: 12, color: '#b3b3b3', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {track.artist}
                      </p>
                    </div>
                    <button
                      onClick={() => handleAddTrack(track)}
                      style={{
                        padding: '6px 16px', borderRadius: 99,
                        background: '#1DB954', border: 'none',
                        color: '#000', fontSize: 13, fontWeight: 700,
                        cursor: 'pointer', flexShrink: 0,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.target.style.background = '#1ed760'}
                      onMouseLeave={e => e.target.style.background = '#1DB954'}
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
