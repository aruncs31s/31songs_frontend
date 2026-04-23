import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Music } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';
import TrackList from './TrackList';

export default function PlaylistView({ playlistId, onBack }) {
  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddTrack, setShowAddTrack] = useState(false);
  const [availableTracks, setAvailableTracks] = useState([]);
  const { playTrack, setQueue } = usePlayerStore();

  useEffect(() => {
    fetchPlaylist();
  }, [playlistId]);

  const fetchPlaylist = async () => {
    setIsLoading(true);
    try {
      const playlistRes = await api.getPlaylist(playlistId);
      setPlaylist(playlistRes.data);

      const tracksRes = await api.getPlaylistTracks(playlistId);
      setTracks(tracksRes.data || []);
    } catch (error) {
      console.error('Error fetching playlist:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAvailableTracks = async () => {
    try {
      const res = await api.getTracks({ limit: 1000 });
      const allTracks = res.data || [];
      const playlistTrackIds = new Set(tracks.map((t) => t.id));
      const filtered = allTracks.filter((t) => !playlistTrackIds.has(t.id));
      setAvailableTracks(filtered);
    } catch (error) {
      console.error('Error fetching available tracks:', error);
    }
  };

  const handleAddTrack = async (track) => {
    try {
      await api.addTrackToPlaylist(playlistId, track.id);
      setTracks([...tracks, track]);
      setAvailableTracks(availableTracks.filter((t) => t.id !== track.id));
    } catch (error) {
      console.error('Error adding track to playlist:', error);
    }
  };

  const handleRemoveTrack = async (trackId) => {
    try {
      await api.removeTrackFromPlaylist(playlistId, trackId);
      setTracks(tracks.filter((t) => t.id !== trackId));
    } catch (error) {
      console.error('Error removing track from playlist:', error);
    }
  };

  const handlePlayPlaylist = () => {
    if (tracks.length > 0) {
      setQueue(tracks);
      playTrack(tracks[0], tracks);
    }
  };

  const handleDeletePlaylist = async () => {
    if (window.confirm(`Delete playlist "${playlist?.name}"?`)) {
      try {
        await api.deletePlaylist(playlistId);
        onBack();
      } catch (error) {
        console.error('Error deleting playlist:', error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-400">Loading playlist...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col pb-20 md:pb-32">
      {/* Header */}
      <div className="p-4 md:p-6 bg-gradient-to-b from-primary/20 to-secondary border-b border-tertiary">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-4"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <div className="flex items-end gap-3 md:gap-4">
          <div className="w-20 md:w-32 h-20 md:h-32 bg-gradient-to-br from-primary to-green-700 rounded-lg flex items-center justify-center">
            <Music size={32} className="md:size-[64px] text-white opacity-50" />
          </div>

          <div className="flex-1">
            <p className="text-xs md:text-sm text-gray-400">PLAYLIST</p>
            <h1 className="text-2xl md:text-4xl font-bold mb-2">{playlist?.name}</h1>
            <p className="text-gray-400">{tracks.length} songs</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-4 md:mt-6 flex-wrap">
          <button
            onClick={handlePlayPlaylist}
            className="px-4 md:px-6 py-2 bg-primary text-black font-semibold rounded-full hover:bg-green-500 transition"
            disabled={tracks.length === 0}
          >
            Play
          </button>
          <button
            onClick={() => {
              setShowAddTrack(true);
              fetchAvailableTracks();
            }}
            className="px-4 md:px-6 py-2 border border-gray-600 text-white rounded-full hover:border-white transition flex items-center gap-2"
          >
            <Plus size={18} />
            <span className="hidden md:inline">Add Songs</span>
          </button>
          <button
            onClick={handleDeletePlaylist}
            className="px-4 md:px-6 py-2 border border-red-600 text-red-600 rounded-full hover:bg-red-600 hover:text-white transition flex items-center gap-2"
          >
            <Trash2 size={18} />
            <span className="hidden md:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Add Track Modal */}
      {showAddTrack && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-tertiary rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center sticky top-0 bg-tertiary">
              <h2 className="text-xl font-bold">Add Songs to Playlist</h2>
              <button
                onClick={() => setShowAddTrack(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-1">
              {availableTracks.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No tracks available</p>
              ) : (
                availableTracks.map((track) => (
                  <div
                    key={track.id}
                    className="flex items-center justify-between p-3 hover:bg-gray-800 rounded transition group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{track.title}</p>
                      <p className="text-sm text-gray-400 truncate">
                        {track.artist}
                      </p>
                    </div>
                    <button
                      onClick={() => handleAddTrack(track)}
                      className="ml-4 px-4 py-1 bg-primary text-black text-sm font-medium rounded hover:bg-green-500 transition opacity-0 group-hover:opacity-100"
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

      {/* Tracks */}
      <div className="flex-1 overflow-y-auto p-6">
        {tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <Music size={48} className="mb-2 opacity-50" />
            <p>No songs in this playlist</p>
          </div>
        ) : (
          <div className="space-y-1">
            {tracks.map((track, index) => (
              <div
                key={track.id}
                className="flex items-center gap-3 p-3 rounded hover:bg-tertiary transition group"
              >
                <span className="w-8 text-center text-gray-400 group-hover:hidden">
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0 cursor-pointer">
                  <p className="font-medium truncate">{track.title}</p>
                  <p className="text-sm text-gray-400 truncate">
                    {track.artist}
                  </p>
                </div>
                <button
                  onClick={() => handleRemoveTrack(track.id)}
                  className="text-gray-400 hover:text-red-500 transition opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
