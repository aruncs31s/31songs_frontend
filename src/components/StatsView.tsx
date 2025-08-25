import React from 'react';

interface StatsViewProps {
  onPlayTrack?: (trackId: string) => void;
  currentTrackId?: string;
  className?: string;
}

const StatsView: React.FC<StatsViewProps> = ({ className = '' }) => {
  return (
    <div className={`bg-gray-800 rounded-lg p-6 ${className}`}>
      <h2 className="text-xl font-bold text-white mb-4">Statistics</h2>
      <p className="text-gray-400">Statistics will be displayed .</p>
    </div>
  );
};

export default StatsView;
