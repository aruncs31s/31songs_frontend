// ...imports and type definitions remain at the top...
// ...imports and type definitions remain at the top...
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Play, Pause, SkipBack, SkipForward, Volume2, Search, Music, Users, Disc, RefreshCw, Clock, TrendingUp } from 'lucide-react';
import './App.css';
import { useLastPlayed } from './hooks/useLastPlayed';
import { useListeningTracker } from './hooks/useListeningTracker';
import { SessionManager } from './utils/sessionManager';
import StatsWidget from './components/StatsWidget';
import StatsView from './components/StatsView';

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
  size = 10,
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
        // src={`${API_BASE}/tracks/album-art/${encodeURIComponent(track.id)}`}
        src={`${API_BASE}/tracks/${encodeURIComponent(track.id)}/album-art/`}
        alt={`${track.album} cover`}
        className={`album-art ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'cover',
          borderRadius: '1rem',
          padding: '.5rem',
          ...style
        }}
        onError={() => setImageError(true)}
      />
    );
  };

function App() {
  const [selectedArtist, setSelectedArtist] = useState<any | null>(null);
  const [artistDetails, setArtistDetails] = useState<any | null>(null);

  // Fetch artist details by ID
  const fetchArtistDetails = async (artistId: string) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/artists/${artistId}`);
      setArtistDetails(response.data);
    } catch (error) {
      console.error('Error fetching artist details:', error);
      setArtistDetails(null);
    } finally {
      setLoading(false);
    }
  };
  const [selectedAlbum, setSelectedAlbum] = useState<any | null>(null);
  const [albumDetails, setAlbumDetails] = useState<any | null>(null);

  // Fetch album details by ID
  const fetchAlbumDetails = async (albumId: string) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/albums/${albumId}`);
      setAlbumDetails(response.data);
    } catch (error) {
      console.error('Error fetching album details:', error);
      setAlbumDetails(null);
    } finally {
      setLoading(false);
    }
  };
  const [tracks, setTracks] = useState<Track[]>([]);
  const [artists, setArtists] = useState<any[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  // Fetch artists from backend
  const fetchArtists = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/artists`, {
        params: { search: searchTerm }
      });
      setArtists(response.data);
    } catch (error) {
      console.error('Error fetching artists:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch albums from backend
  const fetchAlbums = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/albums`, {
        params: { search: searchTerm }
      });
      setAlbums(response.data);
    } catch (error) {
      console.error('Error fetching albums:', error);
    } finally {
      setLoading(false);
    }
  };
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'tracks' | 'artists' | 'albums' | 'stats'>('tracks');
  const [showLastPlayedNotification, setShowLastPlayedNotification] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  // Initialize listening tracker
  const { finalizeCurrentPlay } = useListeningTracker({
    currentTrack,
    isPlaying,
    currentTime,
    enabled: true,
  });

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
    // Finalize the previous track's play session
    if (currentTrack) {
      finalizeCurrentPlay();
    }

    setCurrentTrack(track);
    if (audioRef.current) {
      audioRef.current.src = `${API_BASE}/stream/${track.id}`;
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const playTrackById = async (trackId: string) => {
    try {
      // Find track in current list or fetch from API
      let track = tracks.find(t => t.id === trackId);
      if (!track) {
        const response = await axios.get(`${API_BASE}/tracks/${trackId}`);
        track = response.data;
      }
      if (track) {
        playTrack(track);
      }
    } catch (error) {
      console.error('Error playing track by ID:', error);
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

    // Finalize current track's play session
    finalizeCurrentPlay();

    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex < tracks.length - 1) {
      playTrack(tracks[currentIndex + 1]);
    }
  };

  const handlePrevious = () => {
    if (!currentTrack) return;

    // Finalize current track's play session
    finalizeCurrentPlay();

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

  // Initialize session on app load
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const sessionId = await SessionManager.getSessionId();
        console.log('[App] Session initialized:', sessionId);
      } catch (error) {
        console.error('[App] Error initializing session:', error);
      }
    };

    initializeSession();
  }, []);

  useEffect(() => {
    fetchTracks();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch artists/albums when view changes
  useEffect(() => {
    if (currentView === 'artists') {
      fetchArtists();
      setSelectedArtist(null);
      setArtistDetails(null);
    } else if (currentView === 'albums') {
      fetchAlbums();
      setSelectedAlbum(null);
      setAlbumDetails(null);
    }
  }, [currentView, searchTerm]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleTrackEnd = () => {
      // Finalize the track when it ends naturally
      finalizeCurrentPlay();
      handleNext();
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleTrackEnd);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleTrackEnd);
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
            <button
              onClick={() => setCurrentView('stats')}
              className={`nav-button ${currentView === 'stats' ? 'active' : ''}`}
            >
              <TrendingUp size={20} />
              {/* Statistics */}
              StatsView
            </button>
          </nav>

          {/* Quick Stats Widget */}
          <div style={{ padding: '1rem', borderTop: '1px solid #313244', borderBottom: '1px solid #313244' }}>
            <StatsWidget
              currentTrackId={currentTrack?.id}
              onPlayTrack={playTrackById}
            />
          </div>

          {/* Session Info */}
          <div style={{
            marginTop: 'auto',
            padding: '1rem',
            borderTop: '1px solid #313244',
            fontSize: '0.75rem',
            color: '#a6adc8'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Clock size={14} />
              <span>Session Active</span>
              {isRestored && (
                <span style={{
                  background: '#a6e3a1',
                  color: '#1e1e2e',
                  fontSize: '0.625rem',
                  padding: '0.125rem 0.375rem',
                  borderRadius: '0.75rem'
                }}>
                  Restored
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.625rem', color: '#6c7086', marginBottom: '0.5rem' }}>
              ID: {sessionId ? sessionId.substring(0, 12) + '...' : 'Loading...'}
            </div>
            <div style={{ display: 'flex', gap: '0.25rem', flexDirection: 'column' }}>
              <button
                onClick={saveCurrentState}
                disabled={!currentTrack}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.625rem',
                  background: currentTrack ? '#a6e3a1' : 'transparent',
                  border: `1px solid ${currentTrack ? '#a6e3a1' : '#6c7086'}`,
                  borderRadius: '0.25rem',
                  color: currentTrack ? '#1e1e2e' : '#a6adc8',
                  cursor: currentTrack ? 'pointer' : 'not-allowed',
                }}
                onMouseOver={(e) => {
                  if (currentTrack) {
                    e.currentTarget.style.backgroundColor = '#94e2d5';
                    e.currentTarget.style.borderColor = '#94e2d5';
                  }
                }}
                onMouseOut={(e) => {
                  if (currentTrack) {
                    e.currentTarget.style.backgroundColor = '#a6e3a1';
                    e.currentTarget.style.borderColor = '#a6e3a1';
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
                  border: '1px solid #313244',
                  borderRadius: '0.25rem',
                  color: '#a6adc8',
                  cursor: 'pointer',
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = '#6c7086'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = '#313244'}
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
              background: 'linear-gradient(135deg, #a6e3a1, #94e2d5)',
              color: '#1e1e2e',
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
              {currentView === 'stats' ? (
                <div className="p-6">
                  <StatsView
                    onPlayTrack={playTrackById}
                    currentTrackId={currentTrack?.id}
                  />
                  <StatsWidget />
                </div>
              ) : currentView === 'artists' ? (
                <>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textTransform: 'capitalize' }}>
                    Artists
                  </h2>
                  {selectedArtist && artistDetails ? (
                    <div className="artist-details" style={{ marginBottom: '2rem' }}>
                      <button
                        onClick={() => { setSelectedArtist(null); setArtistDetails(null); }}
                        style={{ marginBottom: '1rem', background: 'transparent', border: '1px solid #6c7086', borderRadius: '0.25rem', color: '#a6adc8', padding: '0.25rem 0.75rem', cursor: 'pointer' }}
                      >
                        ← Back to Artists
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1rem' }}>
                        <Users size={48} />
                        <div>
                          <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{artistDetails.name}</h3>
                        </div>
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 500, marginBottom: '0.5rem' }}>Tracks</h4>
                      {artistDetails.tracks && artistDetails.tracks.length > 0 ? (
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                          {artistDetails.tracks.map((track: any) => (
                            <li key={track.id} style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <Play size={18} style={{ color: '#a6e3a1', cursor: 'pointer' }} onClick={() => playTrack(track)} />
                              <span style={{ fontWeight: 500 }}>{track.title}</span>
                              <span style={{ color: '#a6adc8' }}>{track.album}</span>
                              <span style={{ color: '#6c7086', marginLeft: 'auto' }}>{formatTime(track.duration)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ color: '#6c7086' }}>No tracks found for this artist.</p>
                      )}
                    </div>
                  ) : artists.length === 0 ? (
                    <div className="no-music-container">
                      <Users size={64} style={{ color: '#374151', margin: '0 auto 1rem' }} />
                      <p style={{ color: '#9ca3af', fontSize: '1.125rem' }}>No artists found</p>
                    </div>
                  ) : (
                    <div className="artist-list">
                      {artists.map((artist) => (
                        <div
                          key={artist.id}
                          className="artist-item"
                          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '0.5rem', background: '#24273a', transition: 'background 0.2s' }}
                          onClick={() => { setSelectedArtist(artist); fetchArtistDetails(artist.id); }}
                          onMouseOver={e => (e.currentTarget.style.background = '#313244')}
                          onMouseOut={e => (e.currentTarget.style.background = '#24273a')}
                        >
                          <Users size={32} style={{ marginRight: '1rem' }} />
                          <span style={{ fontSize: '1.125rem', fontWeight: 500 }}>{artist.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : currentView === 'albums' ? (
                <>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textTransform: 'capitalize' }}>
                    Albums
                  </h2>
                  {selectedAlbum && albumDetails ? (
                    <div className="album-details" style={{ marginBottom: '2rem' }}>
                      <button
                        onClick={() => { setSelectedAlbum(null); setAlbumDetails(null); }}
                        style={{ marginBottom: '1rem', background: 'transparent', border: '1px solid #6c7086', borderRadius: '0.25rem', color: '#a6adc8', padding: '0.25rem 0.75rem', cursor: 'pointer' }}
                      >
                        ← Back to Albums
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1rem' }}>
                        <Disc size={48} />
                        <div>
                          <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{albumDetails.title}</h3>
                          {albumDetails.artist && (
                            <p style={{ color: '#a6adc8', margin: 0 }}>by {albumDetails.artist}</p>
                          )}
                          {albumDetails.year && (
                            <p style={{ color: '#6c7086', margin: 0 }}>Year: {albumDetails.year}</p>
                          )}
                        </div>
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 500, marginBottom: '0.5rem' }}>Tracks</h4>
                      {albumDetails.tracks && albumDetails.tracks.length > 0 ? (
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                          {albumDetails.tracks.map((track: any) => (
                            <li key={track.id} style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <Play size={18} style={{ color: '#a6e3a1', cursor: 'pointer' }} onClick={() => playTrack(track)} />
                              <span style={{ fontWeight: 500 }}>{track.title}</span>
                              <span style={{ color: '#a6adc8' }}>{track.artist}</span>
                              <span style={{ color: '#6c7086', marginLeft: 'auto' }}>{formatTime(track.duration)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ color: '#6c7086' }}>No tracks found for this album.</p>
                      )}
                    </div>
                  ) : albums.length === 0 ? (
                    <div className="no-music-container">
                      <Disc size={64} style={{ color: '#374151', margin: '0 auto 1rem' }} />
                      <p style={{ color: '#9ca3af', fontSize: '1.125rem' }}>No albums found</p>
                    </div>
                  ) : (
                    <div className="album-list">
                      {albums.map((album) => (
                        <div
                          key={album.id}
                          className="album-item"
                          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '0.5rem', background: '#24273a', transition: 'background 0.2s' }}
                          onClick={() => {
                            console.log('Album clicked:', album);
                            setSelectedAlbum(album);
                            if (album.id) {
                              fetchAlbumDetails(album.id);
                            } else {
                              console.error('Album has no id:', album);
                            }
                          }}
                          onMouseOver={e => (e.currentTarget.style.background = '#313244')}
                          onMouseOut={e => (e.currentTarget.style.background = '#24273a')}
                        >
                          <Disc size={32} style={{ marginRight: '1rem' }} />
                          <span style={{ fontSize: '1.125rem', fontWeight: 500 }}>{album.title}</span>
                          {album.artist && (
                            <span style={{ color: '#a6adc8', marginLeft: '0.5rem' }}>by {album.artist}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textTransform: 'capitalize' }}>
                    Tracks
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
                                  backgroundColor: 'rgba(30, 30, 46, 0.8)',
                                  borderRadius: '0.5rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                              >
                                {isPlaying ? (
                                  <Pause size={20} style={{ color: '#a6e3a1' }} />
                                ) : (
                                  <Play size={20} style={{ color: '#a6e3a1' }} />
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
                </>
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
