import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Play, Pause, SkipBack, SkipForward, Volume2, Search, Music, Users, Disc, RefreshCw, Clock } from 'lucide-react';
import './App.css';
import { useLastPlayed } from './hooks/useLastPlayed';

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  year: number | null;
  track: number | null;
  filePath: string;
  fileName: string;
  hasAlbumArt: boolean;
  albumArtKey: string | null;
}

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

// Album Art Component
const AlbumArt: React.FC<{ 
  track: Track; 
  size?: number; 
  className?: string;
  style?: React.CSSProperties;
}> = ({ 
  track, 
  size = 48, 
  className = '',
  style = {}
}) => {
  const [imageError, setImageError] = useState(false);
  
  if (!track.hasAlbumArt || !track.albumArtKey || imageError) {
    return (
      <div 
        className={`track-icon ${className}`}
        style={{ width: `${size}px`, height: `${size}px`, ...style }}
      >
        <Music size={size > 48 ? 24 : 20} />
      </div>
    );
  }
  
  return (
    <img
      src={`${API_BASE}/albumart/${encodeURIComponent(track.albumArtKey)}`}
      alt={`${track.album} cover`}
      className={`album-art ${className}`}
      style={{ 
        width: `${size}px`, 
        height: `${size}px`, 
        objectFit: 'cover', 
        borderRadius: '0.5rem',
        ...style
      }}
      onError={() => setImageError(true)}
    />
  );
};

function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'tracks' | 'artists' | 'albums'>('tracks');
  const [showLastPlayedNotification, setShowLastPlayedNotification] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);

  // Initialize last played functionality
  const { sessionId, clearSession, saveCurrentState, isRestored } = useLastPlayed({
    currentTrack,
    isPlaying,
    currentTime,
    volume,
    onRestoreTrack: async (trackId: string, savedTime: number, savedVolume: number) => {
      try {
        // Find the track in our current tracks list
        let trackToRestore = tracks.find(t => t.id === trackId);
        
        // If not found in current tracks, fetch it from the API
        if (!trackToRestore) {
          try {
            const response = await axios.get(`${API_BASE}/tracks/${trackId}`);
            trackToRestore = response.data;
          } catch (error) {
            console.error('Error fetching track for restoration:', error);
            return;
          }
        }
        
        if (trackToRestore) {
          setCurrentTrack(trackToRestore);
          setVolume(savedVolume);
          setShowLastPlayedNotification(true);
          
          // Set up audio with restored state
          if (audioRef.current) {
            audioRef.current.src = `${API_BASE}/stream/${trackToRestore.id}`;
            audioRef.current.volume = savedVolume;
            
            // Wait for metadata to load before setting time
            const handleLoadedMetadata = () => {
              if (audioRef.current) {
                audioRef.current.currentTime = savedTime;
                audioRef.current.removeEventListener('loadedmetadata', handleLoadedMetadata);
              }
            };
            
            audioRef.current.addEventListener('loadedmetadata', handleLoadedMetadata);
            audioRef.current.load();
          }
          
          // Hide notification after 5 seconds
          setTimeout(() => setShowLastPlayedNotification(false), 5000);
        }
      } catch (error) {
        console.error('Error restoring track:', error);
      }
    },
  });

  const fetchTracks = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/tracks`, {
        params: { search: searchTerm }
      });
      setTracks(response.data);
    } catch (error) {
      console.error('Error fetching tracks:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshLibrary = async () => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/refresh`);
      await fetchTracks();
    } catch (error) {
      console.error('Error refreshing library:', error);
    } finally {
      setLoading(false);
    }
  };

  const playTrack = (track: Track) => {
    setCurrentTrack(track);
    if (audioRef.current) {
      audioRef.current.src = `${API_BASE}/stream/${track.id}`;
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleNext = () => {
    if (!currentTrack) return;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex < tracks.length - 1) {
      playTrack(tracks[currentIndex + 1]);
    }
  };

  const handlePrevious = () => {
    if (!currentTrack) return;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex > 0) {
      playTrack(tracks[currentIndex - 1]);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (audio) {
      const newTime = (parseFloat(e.target.value) / 100) * duration;
      audio.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  useEffect(() => {
    fetchTracks();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    
    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleNext);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleNext);
    };
  }, [currentTrack, tracks]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchTracks();
  }, [searchTerm]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <h1 className="logo">
            <Music size={28} />
            Local Player
          </h1>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="search-container">
              <Search className="search-icon" size={20} />
              <input
                type="text"
                placeholder="Search tracks, artists, albums..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            
            <button
              onClick={refreshLibrary}
              disabled={loading}
              className="refresh-btn"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <div className="main-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <nav>
            <button
              onClick={() => setCurrentView('tracks')}
              className={`nav-button ${currentView === 'tracks' ? 'active' : ''}`}
            >
              <Music size={20} />
              Tracks
            </button>
            <button
              onClick={() => setCurrentView('artists')}
              className={`nav-button ${currentView === 'artists' ? 'active' : ''}`}
            >
              <Users size={20} />
              Artists
            </button>
            <button
              onClick={() => setCurrentView('albums')}
              className={`nav-button ${currentView === 'albums' ? 'active' : ''}`}
            >
              <Disc size={20} />
              Albums
            </button>
          </nav>
          
          {/* Session Info */}
          <div style={{ 
            marginTop: 'auto', 
            padding: '1rem', 
            borderTop: '1px solid #374151',
            fontSize: '0.75rem',
            color: '#9ca3af'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Clock size={14} />
              <span>Session Active</span>
              {isRestored && (
                <span style={{ 
                  background: '#1DB954', 
                  color: 'white', 
                  fontSize: '0.625rem', 
                  padding: '0.125rem 0.375rem', 
                  borderRadius: '0.75rem' 
                }}>
                  Restored
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.625rem', color: '#6b7280', marginBottom: '0.5rem' }}>
              ID: {sessionId ? sessionId.substring(0, 12) + '...' : 'Loading...'}
            </div>
            <div style={{ display: 'flex', gap: '0.25rem', flexDirection: 'column' }}>
              <button
                onClick={saveCurrentState}
                disabled={!currentTrack}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.625rem',
                  background: currentTrack ? '#1DB954' : 'transparent',
                  border: `1px solid ${currentTrack ? '#1DB954' : '#374151'}`,
                  borderRadius: '0.25rem',
                  color: currentTrack ? 'white' : '#9ca3af',
                  cursor: currentTrack ? 'pointer' : 'not-allowed',
                }}
                onMouseOver={(e) => {
                  if (currentTrack) {
                    e.currentTarget.style.backgroundColor = '#1ed760';
                    e.currentTarget.style.borderColor = '#1ed760';
                  }
                }}
                onMouseOut={(e) => {
                  if (currentTrack) {
                    e.currentTarget.style.backgroundColor = '#1DB954';
                    e.currentTarget.style.borderColor = '#1DB954';
                  }
                }}
              >
                Save Now
              </button>
              <button
                onClick={clearSession}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.625rem',
                  background: 'transparent',
                  border: '1px solid #374151',
                  borderRadius: '0.25rem',
                  color: '#9ca3af',
                  cursor: 'pointer',
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = '#6b7280'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = '#374151'}
              >
                Clear Session
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {/* Last Played Notification */}
          {showLastPlayedNotification && (
            <div style={{
              background: 'linear-gradient(135deg, #1DB954, #1ed760)',
              color: 'white',
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              animation: 'slideIn 0.3s ease-out',
            }}>
              <Clock size={16} />
              <span style={{ fontSize: '0.875rem' }}>
                Restored your last played session
              </span>
              <button
                onClick={() => setShowLastPlayedNotification(false)}
                style={{
                  marginLeft: 'auto',
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  borderRadius: '0.25rem',
                }}
              >
                ×
              </button>
            </div>
          )}
          
          {loading ? (
            <div className="loading-container">
              <div style={{ textAlign: 'center' }}>
                <RefreshCw className="animate-spin" size={48} style={{ margin: '0 auto 1rem' }} />
                <p style={{ color: '#9ca3af' }}>Loading library...</p>
              </div>
            </div>
          ) : (
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textTransform: 'capitalize' }}>
                {currentView}
              </h2>
              
              {tracks.length === 0 ? (
                <div className="no-music-container">
                  <Music size={64} style={{ color: '#374151', margin: '0 auto 1rem' }} />
                  <p style={{ color: '#9ca3af', fontSize: '1.125rem' }}>No music found</p>
                  <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>
                    Make sure you have music files in your ~/Music directory
                  </p>
                  <button
                    onClick={refreshLibrary}
                    className="refresh-btn"
                    style={{ marginTop: '1rem' }}
                  >
                    Scan for Music
                  </button>
                </div>
              ) : (
                <div className="track-list">
                  {tracks.map((track) => (
                    <div
                      key={track.id}
                      className={`track-item ${currentTrack?.id === track.id ? 'active' : ''}`}
                      onClick={() => playTrack(track)}
                    >
                      <div style={{ position: 'relative' }}>
                        <AlbumArt track={track} size={48} />
                        {currentTrack?.id === track.id && (
                          <div 
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              backgroundColor: 'rgba(0, 0, 0, 0.6)',
                              borderRadius: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {isPlaying ? (
                              <Pause size={20} style={{ color: '#1DB954' }} />
                            ) : (
                              <Play size={20} style={{ color: '#1DB954' }} />
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="track-info">
                        <p className="track-title">{track.title}</p>
                        <p className="track-artist">{track.artist}</p>
                      </div>
                      
                      <div className="track-meta">
                        <p>{track.album}</p>
                        <p>{formatTime(track.duration)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Now Playing Bar */}
      {currentTrack && (
        <footer className="player-bar">
          <div className="player-content">
            {/* Track Info */}
            <div className="player-track-info">
              <AlbumArt track={currentTrack} size={48} style={{ marginRight: '12px' }} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <p className="track-title" style={{ fontSize: '14px', fontWeight: 500, margin: 0 }}>
                  {currentTrack.title}
                </p>
                <p className="track-artist" style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>
                  {currentTrack.artist}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="player-controls">
              <div className="control-buttons">
                <button onClick={handlePrevious} className="control-btn">
                  <SkipBack size={20} />
                </button>
                <button onClick={togglePlayPause} className="play-btn">
                  {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                </button>
                <button onClick={handleNext} className="control-btn">
                  <SkipForward size={20} />
                </button>
              </div>
              
              {/* Progress Bar */}
              <div className="progress-container">
                <span className="time-display">
                  {formatTime(currentTime)}
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={progress}
                  onChange={handleSeek}
                  className="progress-bar"
                />
                <span className="time-display">
                  {formatTime(duration)}
                </span>
              </div>
            </div>

            {/* Volume */}
            <div className="volume-controls">
              <Volume2 size={20} />
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => {
                  const newVolume = parseFloat(e.target.value);
                  setVolume(newVolume);
                  if (audioRef.current) {
                    audioRef.current.volume = newVolume;
                  }
                }}
                className="volume-slider"
              />
            </div>
          </div>
        </footer>
      )}

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
    </div>
  );
}

export default App;
