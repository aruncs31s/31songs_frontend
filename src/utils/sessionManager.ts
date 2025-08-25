// Session management utilities for persistent playback sessions
// Integrates with 31Songs Go backend API

import axios from 'axios';

export interface LastPlayedSnapshot {
  trackId: string;
  position: number;
  isPlaying: boolean;
  volume: number;
  deviceId?: string;
  updatedAt?: string;
}

export interface SessionInfo {
  id: string;
  deviceId?: string;
  createdAt?: string;
  lastActiveAt?: string;
}

export interface PlaybackState {
  currentTrack: {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
  };
  currentTime: number;
  volume: number;
  isPlaying: boolean;
  lastUpdated?: string;
}

export class SessionManager {
  private static readonly API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';
  private static readonly SESSION_STORAGE_KEY = 'playback_session';

  // Create or get session ID
  static async getSessionId(): Promise<string> {
    let sessionId = sessionStorage.getItem('session_id') || localStorage.getItem('session_id');
    
    if (!sessionId) {
      try {
        const response = await axios.post(`${this.API_BASE}/sessions`);
        if (response.data && !response.data.error && response.data.data.id) {
          sessionId = response.data.data.id;
          if (sessionId) {
            sessionStorage.setItem('session_id', sessionId);
            localStorage.setItem('session_id', sessionId);
            console.log('[SessionManager] Created new session:', sessionId);
          }
        }
      } catch (error) {
        console.error('[SessionManager] Error creating session:', error);
        // Generate a fallback local session ID
        sessionId = `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('session_id', sessionId);
        localStorage.setItem('session_id', sessionId);
      }
    }
    
    return sessionId || 'fallback-session';
  }

  // Get session info
  static async getSessionInfo(): Promise<SessionInfo> {
    const sessionId = await this.getSessionId();
    return {
      id: sessionId,
      deviceId: 'frontend-player',
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    };
  }

  // Update playback state (for demos)
  static async updatePlaybackState(
    isPlaying: boolean,
    currentTime: number,
    volume: number,
    track: { id: string }
  ): Promise<void> {
    await this.setLastPlayedSnapshot(track.id, currentTime, isPlaying, volume);
  }

  // Get last played from backend
  static async getLastPlayedFromAPI(): Promise<LastPlayedSnapshot | null> {
    try {
      const sessionId = await this.getSessionId();
      const response = await axios.get(`${this.API_BASE}/sessions/${sessionId}/last-played`);
      
      if (response.data && !response.data.error && response.data.data) {
        console.log('[SessionManager] Retrieved last played from backend:', response.data.data);
        return response.data.data;
      }
    } catch (error) {
      console.error('[SessionManager] Error getting last played from API:', error);
    }
    
    return null;
  }

  // Set last played snapshot to backend
  static async setLastPlayedSnapshot(
    trackId: string, 
    position: number, 
    isPlaying: boolean, 
    volume: number
  ): Promise<void> {
    try {
      const sessionId = await this.getSessionId();
      const snapshot: LastPlayedSnapshot = {
        trackId,
        position,
        isPlaying,
        volume,
        deviceId: 'frontend-player'
      };
      
      const response = await axios.put(
        `${this.API_BASE}/sessions/${sessionId}/last-played`,
        snapshot
      );
      
      if (response.data && !response.data.error) {
        console.log('[SessionManager] Last played snapshot saved to backend');
      }
    } catch (error) {
      console.error('[SessionManager] Error saving last played to backend:', error);
    }
  }

  // Create throttled update function
  static createThrottledUpdate(intervalMs: number) {
    let lastUpdate = 0;
    let timeoutId: NodeJS.Timeout | null = null;

    return (isPlaying: boolean, currentTime: number, volume: number, track: { id: string }) => {
      const now = Date.now();
      
      // Clear any pending timeout
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      
      // If enough time has passed, update immediately
      if (now - lastUpdate >= intervalMs) {
        this.setLastPlayedSnapshot(track.id, currentTime, isPlaying, volume);
        lastUpdate = now;
      } else {
        // Otherwise, schedule an update
        const remainingTime = intervalMs - (now - lastUpdate);
        timeoutId = setTimeout(() => {
          this.setLastPlayedSnapshot(track.id, currentTime, isPlaying, volume);
          lastUpdate = Date.now();
          timeoutId = null;
        }, remainingTime);
      }
    };
  }

  // Save playback state locally (fallback)
  static savePlaybackState(state: PlaybackState): void {
    try {
      const stateWithTimestamp = {
        ...state,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(stateWithTimestamp));
      console.log('[SessionManager] Playback state saved locally');
    } catch (error) {
      console.error('[SessionManager] Error saving playback state locally:', error);
    }
  }

  // Load playback state locally (fallback)
  static loadPlaybackState(): PlaybackState | null {
    try {
      const stored = localStorage.getItem(this.SESSION_STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored);
        console.log('[SessionManager] Loaded playback state from local storage');
        return state;
      }
    } catch (error) {
      console.error('[SessionManager] Error loading playback state locally:', error);
    }
    return null;
  }

  // Clear playback state
  static clearPlaybackState(): void {
    localStorage.removeItem(this.SESSION_STORAGE_KEY);
    sessionStorage.removeItem('session_id');
    localStorage.removeItem('session_id');
    console.log('[SessionManager] Playback state cleared');
  }
}
