import axios from 'axios';

const API_BASE_URL = '/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Add session ID to requests if available
axiosInstance.interceptors.request.use((config) => {
  const sessionId = localStorage.getItem('sessionId');
  if (sessionId) {
    config.headers['X-Session-ID'] = sessionId;
  }
  return config;
});

// API Service Object
const api = {
  // System
  getSystemInfo: () => axiosInstance.get('/system/info'),
  scanLibrary: () => axiosInstance.post('/system/scan'),

  // Tracks
  getTracks: (params = {}) => axiosInstance.get('/tracks', { params }),
  getTrack: (id) => axiosInstance.get(`/tracks/${id}`),
  streamTrack: (id) => `${API_BASE_URL}/tracks/${id}/stream`,
  getAlbumArt: (id) => `${API_BASE_URL}/tracks/${id}/album-art`,
  searchTracks: (query) => axiosInstance.get('/tracks/search', { params: { q: query } }),

  // Albums
  getAlbums: (params = {}) => axiosInstance.get('/albums', { params }),
  getAlbum: (artist, album) => axiosInstance.get(`/albums/${artist}/${album}`),
  searchAlbums: (query) => axiosInstance.get('/albums/search', { params: { q: query } }),

  // Artists
  getArtists: (params = {}) => axiosInstance.get('/artists', { params }),
  getArtist: (name) => axiosInstance.get(`/artists/${name}`),
  searchArtists: (query) => axiosInstance.get('/artists/search', { params: { q: query } }),

  // Playlists
  getPlaylists: () => axiosInstance.get('/playlists'),
  createPlaylist: (data) => axiosInstance.post('/playlists', data),
  getPlaylist: (id) => axiosInstance.get(`/playlists/${id}`),
  updatePlaylist: (id, data) => axiosInstance.put(`/playlists/${id}`, data),
  deletePlaylist: (id) => axiosInstance.delete(`/playlists/${id}`),
  getPlaylistTracks: (id) => axiosInstance.get(`/playlists/${id}/tracks`),
  addTrackToPlaylist: (id, trackId) => axiosInstance.post(`/playlists/${id}/tracks`, { trackId }),
  removeTrackFromPlaylist: (id, trackId) => axiosInstance.delete(`/playlists/${id}/tracks/${trackId}`),
  reorderPlaylistTracks: (id, data) => axiosInstance.put(`/playlists/${id}/tracks/reorder`, data),
  getPlaylistStats: (id) => axiosInstance.get(`/playlists/${id}/stats`),

  // Devices
  getDevices: () => axiosInstance.get('/devices'),
  getActiveDevice: () => axiosInstance.get('/devices/active'),
  setActiveDevice: (deviceId) => axiosInstance.put('/devices/active', { deviceId }),
  getPlaybackState: () => axiosInstance.get('/devices/playback'),
  updatePlaybackState: (data) => axiosInstance.put('/devices/playback', data),
  sendPlaybackCommand: (data) => axiosInstance.post('/devices/playback/command', data),

  // Sessions
  createSession: () => axiosInstance.post('/sessions'),
  touchSession: (id) => axiosInstance.put(`/sessions/${id}/touch`),
  getLastPlayed: (id) => axiosInstance.get(`/sessions/${id}/last-played`),
  setLastPlayed: (id, data) => axiosInstance.put(`/sessions/${id}/last-played`, data),
  restorePlayback: (id) => axiosInstance.get(`/sessions/${id}/restore-last-played`),

  // Recently Played
  getRecentlyPlayed: (params = {}) => axiosInstance.get('/recently-played', { params }),
  getRecentlyPlayedUnique: (params = {}) => axiosInstance.get('/recently-played/unique', { params }),
  getRecentlyPlayedStats: () => axiosInstance.get('/recently-played/stats'),
  getTopPlayed: (params = {}) => axiosInstance.get('/recently-played/top', { params }),
  addToRecentlyPlayed: (data) => axiosInstance.post('/recently-played/add', data),
  getSessionRecentlyPlayed: (sessionId, params = {}) => axiosInstance.get(`/recently-played/session/${sessionId}`, { params }),
};

export default api;
