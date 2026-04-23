import React, { useState, useEffect } from 'react';
import { Play, Pause, Plus, Heart } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import api from '../services/api';

const TrackList = ({ tracks = [], onTrackSelect, showPlaylist = false }) => {
  const { currentTrack, isPlaying, playTrack, addToQueue } = usePlayerStore();
  const [liked, setLiked] = useState({});
  const [loading, setLoading] = useState(false);

  const handlePlayTrack = (track) => {
    playTrack(track, tracks);
    if (onTrackSelect) onTrackSelect(track);
  };

  const handleAddToQueue = (e, track) => {
    e.stopPropagation();
    addToQueue(track);
  };

  const handleLike = (e, trackId) => {
    e.stopPropagation();
    setLiked((prev) => ({
      ...prev,
      [trackId]: !prev[trackId],
    }));
  };

  const formatDuration = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!tracks || tracks.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <p>No tracks found</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {tracks.map((track, index) => (
        <div
          key={track.id || index}
          onClick={() => handlePlayTrack(track)}
          className={`flex items-center gap-2 md:gap-4 p-2 md:p-3 rounded-lg cursor-pointer transition-colors group ${
            currentTrack?.id === track.id
              ? 'bg-gray-700'
              : 'hover:bg-gray-800 bg-transparent'
          }`}
        >
          {/* Play button / Track number */}
          <div className="w-6 md:w-8 text-center">
            {currentTrack?.id === track.id && isPlaying ? (
              <Pause size={14} className="md:size-16 text-primary mx-auto" />
            ) : currentTrack?.id === track.id ? (
              <Play size={14} className="md:size-16 text-primary mx-auto" />
            ) : (
              <span className="text-gray-400 text-xs md:text-sm group-hover:hidden">
                {index + 1}
              </span>
            )}
            {currentTrack?.id !== track.id && (
              <Play
                size={14}
                className="md:size-16 text-gray-400 group-hover:text-white mx-auto hidden group-hover:block"
              />
            )}
          </div>

          {/* Track info */}
          <div className="flex-1 min-w-0">
            <p className="text-white truncate font-medium text-sm">
              {track.title || 'Unknown Title'}
            </p>
            <p className="text-gray-400 truncate text-xs">
              {track.artist || 'Unknown Artist'}
            </p>
          </div>

          {/* Album */}
          {!showPlaylist && (
            <div className="hidden md:block text-gray-400 text-xs truncate max-w-[150px]">
              {track.album || 'Unknown Album'}
            </div>
          )}

          {/* Actions - always visible on mobile */}
          <div className="flex md:hidden items-center gap-1">
            <button
              onClick={(e) => handleAddToQueue(e, track)}
              className="p-2 hover:text-primary transition-colors text-gray-400"
              title="Add to queue"
            >
              <Plus size={16} />
            </button>
            <button
              onClick={(e) => handleLike(e, track.id)}
              className={`p-2 transition-colors ${
                liked[track.id] ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
              }`}
              title="Like track"
            >
              <Heart size={16} fill={liked[track.id] ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="hidden md:flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => handleAddToQueue(e, track)}
              className="p-1 hover:text-primary transition-colors text-gray-400"
              title="Add to queue"
            >
              <Plus size={16} />
            </button>
            <button
              onClick={(e) => handleLike(e, track.id)}
              className={`p-1 transition-colors ${
                liked[track.id] ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
              }`}
              title="Like track"
            >
              <Heart size={16} fill={liked[track.id] ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Duration */}
          <div className="text-gray-400 text-xs w-8 md:w-12 text-right">
            {formatDuration(track.duration)}
          </div>
        </div>
      ))}
    </div>
  );
};

export default TrackList;
