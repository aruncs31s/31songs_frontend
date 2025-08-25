import React, { useState, useEffect } from 'react';
import { TrendingUp, Clock, Music, Eye, EyeOff } from 'lucide-react';
import { StatsService, PlayedTrack } from '../utils/statsService';

interface StatsWidgetProps {
  currentTrackId?: string;
  onPlayTrack?: (trackId: string) => void;
  className?: string;
}

const StatsWidget: React.FC<StatsWidgetProps> = ({ 
  currentTrackId, 
  onPlayTrack, 
  className = '' 
}) => {
  const [mostPlayed, setMostPlayed] = useState<PlayedTrack[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<PlayedTrack[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeSection, setActiveSection] = useState<'most' | 'recent'>('most');

  useEffect(() => {
    loadStats();
    
    // Refresh stats every 30 seconds when widget is visible
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const [mostPlayedData, recentPlayedData] = await Promise.all([
        StatsService.getMostPlayedTracks(5),
        StatsService.getRecentlyPlayedTracks(5)
      ]);
      setMostPlayed(mostPlayedData);
      setRecentlyPlayed(recentPlayedData);
    } catch (error) {
      console.error('[StatsWidget] Error loading stats:', error);
    }
  };

  const formatPlayCount = (count: number) => {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays > 0) return `${diffDays}d`;
    if (diffHours > 0) return `${diffHours}h`;
    return 'now';
  };

  const QuickTrackItem: React.FC<{ track: PlayedTrack; showCount?: boolean }> = ({ 
    track, 
    showCount = false 
  }) => (
    <div 
      className="flex items-center gap-2 p-2 rounded cursor-pointer transition-colors"
      style={{
        backgroundColor: currentTrackId === track.id ? 'rgba(166, 227, 161, 0.2)' : 'transparent'
      }}
      onMouseEnter={(e) => {
        if (currentTrackId !== track.id) {
          e.currentTarget.style.backgroundColor = 'rgba(69, 71, 90, 0.5)';
        }
      }}
      onMouseLeave={(e) => {
        if (currentTrackId !== track.id) {
          e.currentTarget.style.backgroundColor = 'transparent';
        }
      }}
      onClick={() => onPlayTrack?.(track.id)}
    >
      <div 
        className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: '#585b70' }}
      >
        <Music size={12} style={{ color: '#a6adc8' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: '#cdd6f4' }}>{track.title}</p>
        <p className="text-xs truncate" style={{ color: '#a6adc8' }}>{track.artist}</p>
      </div>
      {showCount && (
        <span className="text-xs flex-shrink-0" style={{ color: '#a6e3a1' }}>
          {formatPlayCount(track.playCount)}
        </span>
      )}
      {!showCount && (
        <span className="text-xs flex-shrink-0" style={{ color: '#6c7086' }}>
          {formatTimeAgo(track.lastPlayed)}
        </span>
      )}
    </div>
  );

  if (!isExpanded) {
    // Collapsed widget - just show toggle button
    return (
      <div 
        className={`rounded-lg p-3 ${className}`}
        style={{ backgroundColor: '#313244' }}
      >
        <button
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2 transition-colors w-full"
          style={{ color: '#a6adc8' }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#cdd6f4'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#a6adc8'}
        >
          <Eye size={16} />
          <span className="text-sm">Show listening stats</span>
          <div className="ml-auto flex items-center gap-1 text-xs" style={{ color: '#6c7086' }}>
            <TrendingUp size={12} />
            <span>{mostPlayed.length}</span>
            <Clock size={12} />
            <span>{recentlyPlayed.length}</span>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`rounded-lg ${className}`}
      style={{ backgroundColor: '#313244' }}
    >
      {/* Header */}
      <div className="p-3 border-b" style={{ borderColor: '#45475a' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} style={{ color: '#a6e3a1' }} />
            <span className="text-sm font-medium" style={{ color: '#cdd6f4' }}>Quick Stats</span>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="transition-colors"
            style={{ color: '#6c7086' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#cdd6f4'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#6c7086'}
          >
            <EyeOff size={16} />
          </button>
        </div>
        
        {/* Section Toggle */}
        <div className="flex gap-1 mt-2">
          <button
            onClick={() => setActiveSection('most')}
            className="px-2 py-1 rounded text-xs font-medium transition-colors"
            style={{
              backgroundColor: activeSection === 'most' ? '#a6e3a1' : 'transparent',
              color: activeSection === 'most' ? '#1e1e2e' : '#6c7086'
            }}
            onMouseEnter={(e) => {
              if (activeSection !== 'most') e.currentTarget.style.color = '#cdd6f4';
            }}
            onMouseLeave={(e) => {
              if (activeSection !== 'most') e.currentTarget.style.color = '#6c7086';
            }}
          >
            Most Played ({mostPlayed.length})
          </button>
          <button
            onClick={() => setActiveSection('recent')}
            className="px-2 py-1 rounded text-xs font-medium transition-colors"
            style={{
              backgroundColor: activeSection === 'recent' ? '#a6e3a1' : 'transparent',
              color: activeSection === 'recent' ? '#1e1e2e' : '#6c7086'
            }}
            onMouseEnter={(e) => {
              if (activeSection !== 'recent') e.currentTarget.style.color = '#cdd6f4';
            }}
            onMouseLeave={(e) => {
              if (activeSection !== 'recent') e.currentTarget.style.color = '#6c7086';
            }}
          >
            Recent ({recentlyPlayed.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-3">
        {activeSection === 'most' && (
          <div className="space-y-1">
            {mostPlayed.length > 0 ? (
              mostPlayed.map((track, index) => (
                <div key={track.id} className="flex items-center gap-2">
                  <span className={`text-xs font-bold w-4 text-center ${
                    index < 3 ? 'text-yellow-400' : 'text-gray-500'
                  }`}>
                    {index + 1}
                  </span>
                  <QuickTrackItem track={track} showCount />
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">
                No listening history yet
              </p>
            )}
          </div>
        )}

        {activeSection === 'recent' && (
          <div className="space-y-1">
            {recentlyPlayed.length > 0 ? (
              recentlyPlayed.map((track) => (
                <QuickTrackItem 
                  key={`${track.id}-${track.lastPlayed}`} 
                  track={track} 
                />
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">
                No recent plays
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsWidget;
