import { useEffect, useRef, useState } from 'react';
import { SessionManager } from '../utils/sessionManager';

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
}

interface UseLastPlayedOptions {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  onRestoreTrack?: (trackId: string, currentTime: number, volume: number) => void;
}

export const useLastPlayed = ({
  currentTrack,
  isPlaying,
  currentTime,
  volume,
  onRestoreTrack,
}: UseLastPlayedOptions) => {
  const throttledUpdateRef = useRef(SessionManager.createThrottledUpdate(2000));
  const hasRestoredRef = useRef(false);
  const [sessionId, setSessionId] = useState<string>('');

  // Initialize session and restore last played on component mount
  useEffect(() => {
    const initializeSession = async () => {
      if (hasRestoredRef.current) return;
      
      try {
        // Get or create session
        const id = await SessionManager.getSessionId();
        setSessionId(id);
        
        // Try to get last played from backend API
        let lastPlayed = await SessionManager.getLastPlayedFromAPI();
        
        // Fallback to localStorage if API doesn't have data
        if (!lastPlayed) {
          const localSession = SessionManager.loadPlaybackState();
          if (localSession && localSession.currentTrack) {
            lastPlayed = {
              trackId: localSession.currentTrack.id,
              position: localSession.currentTime,
              isPlaying: localSession.isPlaying,
              volume: localSession.volume,
              updatedAt: localSession.lastUpdated,
            };
          }
        }
        
        if (lastPlayed && lastPlayed.trackId && onRestoreTrack) {
          console.log('Restoring last played session:', lastPlayed);
          onRestoreTrack(
            lastPlayed.trackId,
            lastPlayed.position || 0,
            lastPlayed.volume || 1
          );
          hasRestoredRef.current = true;
        }
      } catch (error) {
        console.error('Error initializing session:', error);
      }
    };

    initializeSession();
  }, [onRestoreTrack]);

  // Auto-capture playback updates with backend integration
  useEffect(() => {
    if (!currentTrack) return;

    throttledUpdateRef.current(
      isPlaying,
      currentTime,
      volume,
      { id: currentTrack.id }
    );
  }, [currentTrack, isPlaying, currentTime, volume]);

  // Save state when the page is about to unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (currentTrack) {
        // Save immediately to localStorage for instant persistence
        SessionManager.savePlaybackState({
          currentTrack: {
            id: currentTrack.id,
            title: currentTrack.title,
            artist: currentTrack.artist,
            album: currentTrack.album,
            duration: currentTrack.duration,
          },
          currentTime,
          volume,
          isPlaying,
        });

        // Also try to save to backend (fire and forget)
        SessionManager.setLastPlayedSnapshot(
          currentTrack.id,
          currentTime,
          isPlaying,
          volume
        ).catch(console.error);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [currentTrack, currentTime, volume, isPlaying]);

  // Manual save function for user-triggered saves
  const saveCurrentState = async () => {
    if (currentTrack) {
      try {
        await SessionManager.setLastPlayedSnapshot(
          currentTrack.id,
          currentTime,
          isPlaying,
          volume
        );
        console.log('Manually saved current state to backend');
      } catch (error) {
        console.error('Error manually saving state:', error);
      }
    }
  };

  return {
    sessionId,
    clearSession: () => {
      SessionManager.clearPlaybackState();
      hasRestoredRef.current = false;
      setSessionId('');
    },
    saveCurrentState,
    isRestored: hasRestoredRef.current,
  };
};
