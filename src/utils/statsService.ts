// Statistics and history service for tracking listening habits
// Integrates with 31Songs backend and local storage

import { SessionManager } from './sessionManager';

export interface PlayedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  playCount: number;
  lastPlayed: string;
  totalPlayTime: number; // in seconds
}

export interface ListeningStats {
  totalTracks: number;
  totalPlayTime: number;
  averagePlayTime: number;
  mostPlayedGenre?: string;
  listeningStreak: number;
  totalEntries?: number;
  uniqueTracks?: number;
  completedPlays?: number;
}

export class StatsService {
  private static readonly STATS_STORAGE_KEY = 'music_player_stats';
  private static readonly RECENT_TRACKS_KEY = 'recent_tracks';
  private static readonly API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

  // Record a track play - NOW INTEGRATES WITH BACKEND
  static async recordTrackPlay(track: {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
  }, playedDuration: number): Promise<void> {
    console.log(`[StatsService] Recording track play: ${track.title} for ${playedDuration}s`);

    try {
      // Try backend first
      const sessionId = await SessionManager.getSessionId();
      const completed = playedDuration >= (track.duration * 0.5); // >50% = completed

      const response = await fetch(`${this.API_BASE}/recently-played`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          trackId: track.id,
          sessionId,
          deviceId: 'frontend-player',
          duration: playedDuration,
          completed
        })
      });

      if (response.ok) {
        console.log('[StatsService] Track play recorded to backend');
        window.dispatchEvent(new Event('stats_updated'));
        return;
      }
    } catch (error) {
      console.warn('[StatsService] Backend recording failed, using localStorage fallback:', error);
    }

    // Fallback to localStorage
    this.recordTrackPlayLocal(track, playedDuration);
  }

  // Local recording (fallback)
  private static recordTrackPlayLocal(track: {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
  }, playedDuration: number): void {
    console.log(`[StatsService] Recording track play: ${track.title} for ${playedDuration}s`);
    try {
      const stats = this.getLocalStats();
      const now = new Date().toISOString();

      // Update or create track entry
      const existingTrack = stats.find(t => t.id === track.id);
      if (existingTrack) {
        existingTrack.playCount++;
        existingTrack.lastPlayed = now;
        existingTrack.totalPlayTime += playedDuration;
      } else {
        stats.push({
          ...track,
          playCount: 1,
          lastPlayed: now,
          totalPlayTime: playedDuration,
        });
      }

      // Keep only top 1000 tracks to prevent unlimited growth
      stats.sort((a, b) => b.playCount - a.playCount);
      const trimmedStats = stats.slice(0, 1000);

      localStorage.setItem(this.STATS_STORAGE_KEY, JSON.stringify(trimmedStats));

      // Update recent tracks
      this.updateRecentTracks(track);

      window.dispatchEvent(new Event('stats_updated'));

      console.log(`Recorded play for ${track.title} - ${playedDuration}s`);
    } catch (error) {
      console.error('Error recording track play:', error);
    }
  }

  // Update recent tracks list
  private static updateRecentTracks(track: {
    id: string;
    title: string;
    artist: string;
    album: string;
    duration: number;
  }): void {
    try {
      let recentTracks = this.getRecentTracks();

      // Remove if already exists
      recentTracks = recentTracks.filter(t => t.id !== track.id);

      // Add to beginning
      recentTracks.unshift({
        ...track,
        playCount: 0,
        lastPlayed: new Date().toISOString(),
        totalPlayTime: 0,
      });

      // Keep only 50 recent tracks
      recentTracks = recentTracks.slice(0, 50);

      localStorage.setItem(this.RECENT_TRACKS_KEY, JSON.stringify(recentTracks));
    } catch (error) {
      console.error('Error updating recent tracks:', error);
    }
  }

  // Get local statistics
  static getLocalStats(): PlayedTrack[] {
    try {
      const stored = localStorage.getItem(this.STATS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading local stats:', error);
      return [];
    }
  }

  // Get recent tracks
  static getRecentTracks(): PlayedTrack[] {
    try {
      const stored = localStorage.getItem(this.RECENT_TRACKS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading recent tracks:', error);
      return [];
    }
  }

  // Get most played tracks - NOW USES BACKEND
  static async getMostPlayedTracks(limit: number = 20): Promise<PlayedTrack[]> {
    try {
      // Try backend first
      const response = await fetch(`${this.API_BASE}/recently-played/top?limit=${limit}`);
      if (response.ok) {
        const data = await response.json();
        if (!data.error && data.data) {
          console.log('[StatsService] Got most played from backend:', data.data.length);
          return data.data.map((item: any) => ({
            id: item.track.id,
            title: item.track.title,
            artist: item.track.artist,
            album: item.track.album,
            duration: item.track.duration,
            playCount: item.playCount,
            lastPlayed: item.lastPlayedAt || new Date().toISOString(),
            totalPlayTime: item.totalDuration || 0
          }));
        }
      }
    } catch (error) {
      console.warn('[StatsService] Backend most played failed, using localStorage:', error);
    }

    // Fallback to localStorage
    const stats = this.getLocalStats();
    return stats
      .filter(track => track.playCount > 0)
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, limit);
  }

  // Get recently played tracks - NOW USES BACKEND
  static async getRecentlyPlayedTracks(limit: number = 20): Promise<PlayedTrack[]> {
    try {
      // Try backend first
      const response = await fetch(`${this.API_BASE}/recently-played?limit=${limit}`);
      if (response.ok) {
        const data = await response.json();
        if (!data.error && data.data) {
          console.log('[StatsService] Got recently played from backend:', data.data.length);
          return data.data.map((item: any) => ({
            id: item.track.id,
            title: item.track.title,
            artist: item.track.artist,
            album: item.track.album,
            duration: item.track.duration,
            playCount: 1,
            lastPlayed: item.entry.playedAt,
            totalPlayTime: item.entry.duration || 0
          }));
        }
      }
    } catch (error) {
      console.warn('[StatsService] Backend recently played failed, using localStorage:', error);
    }

    // Fallback to localStorage
    return this.getRecentTracks().slice(0, limit);
  }

  // Get listening statistics - NOW USES BACKEND
  static async getListeningStats(): Promise<ListeningStats> {
    try {
      // Try backend first
      const response = await fetch(`${this.API_BASE}/recently-played/stats`);
      if (response.ok) {
        const data = await response.json();
        if (!data.error && data.data) {
          console.log('[StatsService] Got stats from backend:', data.data);
          const backendStats = data.data;
          return {
            totalTracks: backendStats.uniqueTracks || 0,
            totalPlayTime: backendStats.totalDuration || 0,
            averagePlayTime: backendStats.totalEntries > 0 ? (backendStats.totalDuration / backendStats.totalEntries) : 0,
            listeningStreak: this.calculateListeningStreak(),
            totalEntries: backendStats.totalEntries || 0,
            uniqueTracks: backendStats.uniqueTracks || 0,
            completedPlays: backendStats.completedPlays || 0
          };
        }
      }
    } catch (error) {
      console.warn('[StatsService] Backend stats failed, using localStorage:', error);
    }

    // Fallback to localStorage
    const stats = this.getLocalStats();

    if (stats.length === 0) {
      return {
        totalTracks: 0,
        totalPlayTime: 0,
        averagePlayTime: 0,
        listeningStreak: 0,
        totalEntries: 0,
        uniqueTracks: 0,
        completedPlays: 0
      };
    }

    const totalPlayTime = stats.reduce((sum, track) => sum + track.totalPlayTime, 0);
    const totalPlays = stats.reduce((sum, track) => sum + track.playCount, 0);

    return {
      totalTracks: stats.length,
      totalPlayTime,
      averagePlayTime: totalPlays > 0 ? totalPlayTime / totalPlays : 0,
      listeningStreak: this.calculateListeningStreak(),
      totalEntries: totalPlays,
      uniqueTracks: stats.length,
      completedPlays: stats.filter(t => t.playCount > 0).length
    };
  }

  // Calculate listening streak (days with activity)
  private static calculateListeningStreak(): number {
    const recentTracks = this.getRecentTracks();
    if (recentTracks.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let streak = 0;
    let currentDate = new Date(today);

    for (let i = 0; i < 30; i++) { // Check last 30 days
      const dayStart = new Date(currentDate);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      const hasActivity = recentTracks.some(track => {
        const playDate = new Date(track.lastPlayed);
        return playDate >= dayStart && playDate <= dayEnd;
      });

      if (hasActivity) {
        streak++;
      } else if (streak > 0) {
        break; // End of consecutive streak
      }

      currentDate.setDate(currentDate.getDate() - 1);
    }

    return streak;
  }

  // Format duration for display
  static formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  // Clear all statistics
  static clearStats(): void {
    localStorage.removeItem(this.STATS_STORAGE_KEY);
    localStorage.removeItem(this.RECENT_TRACKS_KEY);
    window.dispatchEvent(new Event('stats_updated'));
    console.log('All statistics cleared');
  }

  // Export statistics as JSON
  static exportStats(): string {
    const stats = this.getLocalStats();
    const recent = this.getRecentTracks();
    const listeningStats = this.getListeningStats();

    return JSON.stringify({
      mostPlayed: stats,
      recentlyPlayed: recent,
      statistics: listeningStats,
      exportedAt: new Date().toISOString(),
    }, null, 2);
  }

  // Import statistics from JSON
  static importStats(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);

      if (data.mostPlayed) {
        localStorage.setItem(this.STATS_STORAGE_KEY, JSON.stringify(data.mostPlayed));
      }

      if (data.recentlyPlayed) {
        localStorage.setItem(this.RECENT_TRACKS_KEY, JSON.stringify(data.recentlyPlayed));
      }

      console.log('Statistics imported successfully');
      return true;
    } catch (error) {
      console.error('Error importing statistics:', error);
      return false;
    }
  }

  // Get track details from backend if needed
  static async enrichTrackData(trackIds: string[]): Promise<Map<string, any>> {
    const trackMap = new Map();

    try {
      // Batch fetch track details from backend
      const promises = trackIds.map(async (id) => {
        try {
          const response = await fetch(`${this.API_BASE}/tracks/${id}`);
          if (response.ok) {
            const track = await response.json();
            trackMap.set(id, track);
          }
        } catch (error) {
          console.error(`Error fetching track ${id}:`, error);
        }
      });

      await Promise.all(promises);
    } catch (error) {
      console.error('Error enriching track data:', error);
    }

    return trackMap;
  }
}
