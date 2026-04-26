import { useState } from 'react';
import { Home, Music, ListMusic, Settings, Plus, Library } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';

const navItems = [
  { id: 'home',        label: 'Home',   icon: Home },
  { id: 'browse',      label: 'Browse', icon: Music },
  { id: 'now-playing', label: 'Queue',  icon: ListMusic },
];

export default function Sidebar({ playlists = [], onPlaylistSelect, onNavigate, currentPage }) {
  const { currentTrack, isPlaying, setShowNowPlaying } = usePlayerStore();
  const albumArtUrl = currentTrack?.hasAlbumArt ? api.getAlbumArt(currentTrack.id) : null;

  return (
    <aside className="sp-sidebar">
      {/* Logo */}
      <div className="sp-sidebar-logo">
        <span className="sp-sidebar-logo-text">
          31<span>Songs</span>
        </span>
      </div>

      {/* Top nav */}
      <nav style={{ padding: '8px 8px 0' }}>
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`sp-nav-item ${active ? 'active' : ''}`}
              title={label}
            >
              <Icon size={20} style={{ flexShrink: 0 }} />
              <span>{label}</span>
              {active && <span className="sp-active-dot" />}
            </button>
          );
        })}
      </nav>

      {/* Library card */}
      <div className="sp-library-card">
        <div className="sp-library-header">
          <button className="sp-library-title" title="Your Library">
            <Library size={18} />
            <span>Your Library</span>
          </button>
          <button className="sp-library-add-btn" title="Create playlist">
            <Plus size={18} />
          </button>
        </div>

        <div className="sp-library-list">
          {playlists.length === 0 ? (
            <div style={{ padding: '12px 8px' }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 6 }}>
                Create your first playlist
              </p>
              <p style={{ fontSize: 12, color: '#b3b3b3', marginBottom: 12 }}>
                It's easy, we'll help you
              </p>
              <button
                style={{
                  padding: '8px 16px',
                  borderRadius: 99,
                  border: 'none',
                  background: '#fff',
                  color: '#000',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.target.style.background = '#f0f0f0'}
                onMouseLeave={e => e.target.style.background = '#fff'}
              >
                Create playlist
              </button>
            </div>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                onClick={() => onPlaylistSelect(pl.id)}
                className="sp-playlist-item"
                title={pl.name}
              >
                <div className="sp-playlist-img">🎵</div>
                <div className="sp-playlist-info">
                  <p className="sp-playlist-name">{pl.name}</p>
                  <p className="sp-playlist-sub">Playlist</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Now playing mini in sidebar */}
      {currentTrack && (
        <button
          className="sp-now-playing-mini"
          onClick={() => setShowNowPlaying(true)}
          title="Open Now Playing"
        >
          <div className="sp-now-playing-mini-art">
            {albumArtUrl
              ? <img src={albumArtUrl} alt="" />
              : <span>♫</span>
            }
          </div>
          <div className="sp-now-playing-mini-info">
            <p className="sp-now-playing-mini-title">{currentTrack.title}</p>
            <p className="sp-now-playing-mini-artist">{currentTrack.artist}</p>
          </div>
          {isPlaying && (
            <div className="sp-eq">
              <div className="sp-eq-bar" />
              <div className="sp-eq-bar" />
              <div className="sp-eq-bar" />
            </div>
          )}
        </button>
      )}

      {/* Footer */}
      <div style={{ padding: '8px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <button
          className="sp-nav-item"
          title="Settings"
          style={{ marginBottom: 0 }}
        >
          <Settings size={20} style={{ flexShrink: 0 }} />
          <span className="sp-sidebar-footer-label">Settings</span>
        </button>
      </div>
    </aside>
  );
}