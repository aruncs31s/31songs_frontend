import { useEffect, useRef, useCallback } from 'react';
import { StatsService } from '../utils/statsService';

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
}

interface UseListeningTrackerOptions {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  enabled?: boolean;
}

export const useListeningTracker = ({
  currentTrack,
  isPlaying,
  currentTime,
  enabled = true,
}: UseListeningTrackerOptions) => {
  const trackingDataRef = useRef<{
    trackId: string | null;
    startTime: number;
    lastRecordedTime: number;
    totalPlayedTime: number;
    lastUpdateTimestamp: number;
  }>({
    trackId: null,
    startTime: 0,
    lastRecordedTime: 0,
    totalPlayedTime: 0,
    lastUpdateTimestamp: 0,
  });

  const MINIMUM_PLAY_TIME = 5; // seconds - minimum time to count as a play
  const TRACKING_INTERVAL = 5; // seconds - how often to update tracking

  const finalizeCurrentTrack = useCallback(async () => {
    const trackingData = trackingDataRef.current;
    
    console.log(`[useListeningTracker] Finalizing track:`, {
      trackId: trackingData.trackId,
      currentTrack: currentTrack?.title,
      totalPlayedTime: trackingData.totalPlayedTime,
      minimumPlayTime: MINIMUM_PLAY_TIME
    });
    
    if (!trackingData.trackId || !currentTrack) return;

    // Only record if the track was played for a minimum amount of time
    if (trackingData.totalPlayedTime >= MINIMUM_PLAY_TIME) {
      try {
        await StatsService.recordTrackPlay(currentTrack, trackingData.totalPlayedTime);
        console.log(`Recorded ${trackingData.totalPlayedTime}s play for ${currentTrack.title}`);
      } catch (error) {
        console.error('Error recording track play:', error);
      }
    } else {
      console.log(`Track not recorded - played for only ${trackingData.totalPlayedTime}s (minimum: ${MINIMUM_PLAY_TIME}s)`);
    }

    // Reset tracking data
    trackingData.trackId = null;
    trackingData.startTime = 0;
    trackingData.lastRecordedTime = 0;
    trackingData.totalPlayedTime = 0;
  }, [currentTrack]);

  // Track when a new track starts playing
  useEffect(() => {
    if (!enabled || !currentTrack) return;

    const trackingData = trackingDataRef.current;
    
    console.log(`[useListeningTracker] Track changed:`, {
      newTrack: currentTrack.title,
      previousTrackId: trackingData.trackId,
      newTrackId: currentTrack.id
    });

    // If this is a new track, finalize the previous one
    if (trackingData.trackId && trackingData.trackId !== currentTrack.id) {
      finalizeCurrentTrack();
    }

    // Start tracking the new track
    if (trackingData.trackId !== currentTrack.id) {
      trackingData.trackId = currentTrack.id;
      trackingData.startTime = currentTime;
      trackingData.lastRecordedTime = currentTime;
      trackingData.totalPlayedTime = 0;
      console.log(`[useListeningTracker] Started tracking: ${currentTrack.title}`);
    }
  }, [currentTrack, enabled, currentTime, finalizeCurrentTrack]);

  // Track playback time
  useEffect(() => {
    if (!enabled || !currentTrack || !isPlaying) return;

    const trackingData = trackingDataRef.current;
    
    // Update played time
    if (trackingData.trackId === currentTrack.id) {
      const timeDiff = Math.abs(currentTime - trackingData.lastRecordedTime);
      
      console.log(`[useListeningTracker] Time update:`, {
        currentTime,
        lastRecordedTime: trackingData.lastRecordedTime,
        timeDiff,
        currentTotal: trackingData.totalPlayedTime
      });
      
      // Only count if the time difference is reasonable (not seeking)
      if (timeDiff <= TRACKING_INTERVAL + 2 && timeDiff > 0) {
        trackingData.totalPlayedTime += timeDiff;
        console.log(`[useListeningTracker] Added ${timeDiff}s, total now: ${trackingData.totalPlayedTime}s`);
      } else if (timeDiff > TRACKING_INTERVAL + 2) {
        console.log(`[useListeningTracker] Skipping large time jump: ${timeDiff}s (likely seeking)`);
      }
      
      trackingData.lastRecordedTime = currentTime;
    }
  }, [currentTime, isPlaying, currentTrack, enabled]);

  // Track when playback pauses or stops
  useEffect(() => {
    if (!enabled) return;

    const trackingData = trackingDataRef.current;

    if (!isPlaying && trackingData.trackId && currentTrack) {
      // Update final time when pausing
      const timeDiff = Math.abs(currentTime - trackingData.lastRecordedTime);
      if (timeDiff <= TRACKING_INTERVAL + 2) {
        trackingData.totalPlayedTime += timeDiff;
      }
      trackingData.lastRecordedTime = currentTime;
    }
  }, [isPlaying, currentTime, currentTrack, enabled]);

  // Track when the component unmounts or track changes
  useEffect(() => {
    return () => {
      if (enabled) {
        finalizeCurrentTrack();
      }
    };
  }, [enabled, finalizeCurrentTrack]);

  // Manual finalization (useful for when a track ends)
  const finalizeCurrentPlay = () => {
    if (enabled) {
      finalizeCurrentTrack();
    }
  };

  // Get current tracking stats for debugging
  const getCurrentTrackingStats = () => {
    const trackingData = trackingDataRef.current;
    return {
      isTracking: !!trackingData.trackId,
      trackId: trackingData.trackId,
      totalPlayedTime: trackingData.totalPlayedTime,
      startTime: trackingData.startTime,
      lastRecordedTime: trackingData.lastRecordedTime,
    };
  };

  return {
    finalizeCurrentPlay,
    getCurrentTrackingStats,
    isTracking: !!trackingDataRef.current.trackId,
  };
};
