// Session management utilities for persistent playback sessions
// Integrates with 31Songs Go backend API

export interface PlaybackSession {
  sessionId: string;
  currentTrack: {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
  } | null;
  currentTime: number;
  volume: number;
  isPlaying: boolean;
  lastUpdated: string;
}

export interface LastPlayedSnapshot {
  trackId: string;
  position: number;
  isPlaying: boolean;
  volume: number;
  deviceId?: string;
  updatedAt: string;
}

export interface SessionInfo {
  id: string;
  createdAt: string;
  lastActive: string;
  lastPlayed?: LastPlayedSnapshot;
}

export class SessionManager {
  private static readonly SESSION_STORAGE_KEY = 'music_player_session';
  private static readonly API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';
  private static currentSessionId: string | null = null;

  // Create a new session with the backend
  static async createSession(): Promise<string> {
    try {
      const response = await fetch(`${this.API_BASE}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const sessionData = await response.json();
        const sessionId = sessionData.id || sessionData.sessionId;
        localStorage.setItem('music_player_session_id', sessionId);
        this.currentSessionId = sessionId;
        console.log('Created new session:', sessionId);
        return sessionId;
      } else {
        throw new Error(`Failed to create session: ${response.status}`);
      }
    } catch (error) {
      console.error('Error creating session:', error);
      // Fallback to local session ID
      return this.generateLocalSessionId();
    }
  }

  // Generate a local session ID as fallback
  static generateLocalSessionId(): string {
    const sessionId = `local_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('music_player_session_id', sessionId);
    this.currentSessionId = sessionId;
    return sessionId;
  }

  // Get existing session ID or create a new one
  static async getSessionId(): Promise<string> {
    if (this.currentSessionId) {
      return this.currentSessionId;
    }

    let sessionId = localStorage.getItem('music_player_session_id');
    
    if (!sessionId) {
      return await this.createSession();
    }

    // Try to touch the existing session to verify it's still valid
    try {
      await this.touchSession(sessionId);
      this.currentSessionId = sessionId;
      return sessionId;
    } catch (error) {
      console.log('Session invalid, creating new one:', error);
      return await this.createSession();
    }
  }

  // Touch session to update last active time
  static async touchSession(sessionId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE}/sessions/${sessionId}/touch`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to touch session: ${response.status}`);
      }
    } catch (error) {
      console.error('Error touching session:', error);
      // Don't throw here, let the session continue to work locally
    }
  }

  // Save current playback state to localStorage (for offline access)
  static savePlaybackState(state: Omit<PlaybackSession, 'sessionId' | 'lastUpdated'>): void {
    const session: PlaybackSession = {
      ...state,
      sessionId: this.currentSessionId || 'unknown',
      lastUpdated: new Date().toISOString(),
    };
    
    localStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  // Load playback state from localStorage
  static loadPlaybackState(): PlaybackSession | null {
    try {
      const stored = localStorage.getItem(this.SESSION_STORAGE_KEY);
      if (!stored) return null;
      
      const session: PlaybackSession = JSON.parse(stored);
      
      // Check if session is not too old (24 hours)
      const lastUpdated = new Date(session.lastUpdated);
      const now = new Date();
      const hoursSinceUpdate = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceUpdate > 24) {
        this.clearPlaybackState();
        return null;
      }
      
      return session;
    } catch (error) {
      console.error('Error loading playback state:', error);
      return null;
    }
  }

  // Clear stored playback state
  static clearPlaybackState(): void {
    localStorage.removeItem(this.SESSION_STORAGE_KEY);
    localStorage.removeItem('music_player_session_id');
    this.currentSessionId = null;
  }

  // Send playback update to the backend with auto-save last played
  static async updatePlaybackState(
    isPlaying: boolean,
    currentTime: number,
    volume: number,
    currentTrack: { id: string } | null
  ): Promise<void> {
    try {
      const sessionId = await this.getSessionId();
      
      const payload = {
        isPlaying,
        currentTime: Math.round(currentTime * 100) / 100,
        volume: Math.round(volume * 100) / 100,
        currentTrack: currentTrack ? { id: currentTrack.id } : null,
      };

      // Use the backend's auto-save feature with X-Session-ID header
      const response = await fetch(`${this.API_BASE}/devices/playback`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to update playback: ${response.status}`);
      }
      
      // Also save to localStorage for offline access
      this.savePlaybackState({
        currentTrack: currentTrack ? {
          id: currentTrack.id,
          title: '',
          artist: '',
          album: '',
          duration: 0,
        } : null,
        currentTime,
        volume,
        isPlaying,
      });
    } catch (error) {
      console.error('Error updating playback state:', error);
      // Still save locally even if API call fails
      this.savePlaybackState({
        currentTrack: currentTrack ? {
          id: currentTrack.id,
          title: '',
          artist: '',
          album: '',
          duration: 0,
        } : null,
        currentTime,
        volume,
        isPlaying,
      });
    }
  }

  // Get last played session data from backend API
  static async getLastPlayedFromAPI(): Promise<LastPlayedSnapshot | null> {
    try {
      const sessionId = await this.getSessionId();
      
      const response = await fetch(`${this.API_BASE}/sessions/${sessionId}/last-played`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        return await response.json();
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching last played from API:', error);
      return null;
    }
  }

  // Set last played snapshot directly (for manual saves)
  static async setLastPlayedSnapshot(
    trackId: string,
    position: number,
    isPlaying: boolean,
    volume: number,
    deviceId?: string
  ): Promise<void> {
    try {
      const sessionId = await this.getSessionId();
      
      const snapshot: Omit<LastPlayedSnapshot, 'updatedAt'> = {
        trackId,
        position,
        isPlaying,
        volume,
        deviceId,
      };

      const response = await fetch(`${this.API_BASE}/sessions/${sessionId}/last-played`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(snapshot),
      });

      if (!response.ok) {
        throw new Error(`Failed to set last played: ${response.status}`);
      }
    } catch (error) {
      console.error('Error setting last played snapshot:', error);
    }
  }

  // Get session info from backend
  static async getSessionInfo(): Promise<SessionInfo | null> {
    try {
      const sessionId = await this.getSessionId();
      
      const response = await fetch(`${this.API_BASE}/sessions/${sessionId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        return await response.json();
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching session info:', error);
      return null;
    }
  }

  // Create a throttled version of updatePlaybackState to prevent too many API calls
  static createThrottledUpdate(delay: number = 2000) {
    let timeoutId: NodeJS.Timeout | null = null;
    let lastUpdateTime = 0;
    
    return (
      isPlaying: boolean,
      currentTime: number,
      volume: number,
      currentTrack: { id: string } | null
    ) => {
      const now = Date.now();
      
      // If we're playing and it's been less than the delay since last update, throttle
      if (isPlaying && timeoutId && (now - lastUpdateTime) < delay) {
        clearTimeout(timeoutId);
      }
      
      timeoutId = setTimeout(() => {
        this.updatePlaybackState(isPlaying, currentTime, volume, currentTrack);
        lastUpdateTime = Date.now();
        timeoutId = null;
      }, isPlaying ? delay : 0); // Immediate update for pause/stop
    };
  }
}
