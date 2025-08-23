import React, { useState, useEffect } from 'react';
import { Clock, Play, Pause, Volume2, RotateCcw, Server, Database, Wifi, WifiOff } from 'lucide-react';
import { SessionManager, SessionInfo, LastPlayedSnapshot } from '../utils/sessionManager';

interface LastPlayedDemoProps {
  className?: string;
}

const LastPlayedDemo: React.FC<LastPlayedDemoProps> = ({ className = '' }) => {
  const [sessionId, setSessionId] = useState<string>('');
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [lastPlayed, setLastPlayed] = useState<LastPlayedSnapshot | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [`${new Date().toLocaleTimeString()}: ${message}`, ...prev.slice(0, 9)]);
  };

  useEffect(() => {
    initializeDemo();
  }, []);

  const initializeDemo = async () => {
    try {
      addLog('Initializing session...');
      const id = await SessionManager.getSessionId();
      setSessionId(id);
      addLog(`Session created: ${id}`);
      
      // Test backend connection
      await testConnection();
      await loadSessionData();
    } catch (error) {
      addLog(`Error initializing: ${error}`);
    }
  };

  const testConnection = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/system/info');
      if (response.ok) {
        setIsConnected(true);
        addLog('✅ Backend connected');
      } else {
        throw new Error('Backend not responding');
      }
    } catch (error) {
      setIsConnected(false);
      addLog('❌ Backend offline - using local storage');
    }
  };

  const loadSessionData = async () => {
    try {
      const info = await SessionManager.getSessionInfo();
      setSessionInfo(info);
      
      const lastPlayedData = await SessionManager.getLastPlayedFromAPI();
      setLastPlayed(lastPlayedData);
      
      if (lastPlayedData) {
        addLog(`Loaded last played: ${lastPlayedData.trackId}`);
      }
    } catch (error) {
      addLog(`Error loading session data: ${error}`);
    }
  };

  const simulatePlayback = async () => {
    setIsSimulating(true);
    addLog('🎵 Starting playback simulation...');
    
    try {
      // Step 1: Start playing
      await SessionManager.updatePlaybackState(
        true,
        30.5,
        0.8,
        { id: 'demo_track_31songs' }
      );
      addLog('▶️ Playing at 30.5s, volume 80%');
      
      // Step 2: Progress simulation
      setTimeout(async () => {
        await SessionManager.updatePlaybackState(
          true,
          45.2,
          0.8,
          { id: 'demo_track_31songs' }
        );
        addLog('⏯️ Updated position to 45.2s');
        
        // Step 3: Pause
        setTimeout(async () => {
          await SessionManager.updatePlaybackState(
            false,
            52.1,
            0.8,
            { id: 'demo_track_31songs' }
          );
          addLog('⏸️ Paused at 52.1s');
          
          setIsSimulating(false);
          await loadSessionData();
        }, 1000);
      }, 2000);
    } catch (error) {
      addLog(`Simulation error: ${error}`);
      setIsSimulating(false);
    }
  };

  const manualSave = async () => {
    try {
      await SessionManager.setLastPlayedSnapshot(
        'manual_save_track',
        75.3,
        false,
        0.9
      );
      addLog('💾 Manual save completed');
      await loadSessionData();
    } catch (error) {
      addLog(`Manual save error: ${error}`);
    }
  };

  const clearSession = () => {
    SessionManager.clearPlaybackState();
    setSessionInfo(null);
    setLastPlayed(null);
    setSessionId('');
    addLog('🗑️ Session cleared');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`bg-gray-800 rounded-lg p-6 ${className}`}>
      <div className="flex items-center gap-2 mb-4">
        <Clock size={20} className="text-green-500" />
        <h3 className="text-lg font-semibold text-white">31Songs Last Played Demo</h3>
        <div className="ml-auto flex items-center gap-2">
          {isConnected ? (
            <div className="flex items-center gap-1 text-green-400 text-sm">
              <Wifi size={14} />
              <span>Connected</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-red-400 text-sm">
              <WifiOff size={14} />
              <span>Offline</span>
            </div>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Session Info */}
        <div className="bg-gray-700 rounded p-3">
          <div className="flex items-center gap-2 mb-2">
            <Server size={16} className="text-blue-400" />
            <p className="text-sm font-medium text-gray-300">Session Info</p>
          </div>
          {sessionInfo ? (
            <div className="space-y-1 text-xs text-gray-400">
              <div>ID: {sessionInfo.id}</div>
              <div>Created: {new Date(sessionInfo.createdAt).toLocaleString()}</div>
              <div>Last Active: {new Date(sessionInfo.lastActive).toLocaleString()}</div>
            </div>
          ) : (
            <div className="text-xs text-gray-500">
              {sessionId ? `Local ID: ${sessionId.substring(0, 20)}...` : 'Loading...'}
            </div>
          )}
        </div>
        
        {/* Last Played Info */}
        <div className="bg-gray-700 rounded p-3">
          <div className="flex items-center gap-2 mb-2">
            <Database size={16} className="text-purple-400" />
            <p className="text-sm font-medium text-gray-300">Last Played</p>
          </div>
          {lastPlayed ? (
            <div className="space-y-1 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                {lastPlayed.isPlaying ? (
                  <Play size={10} className="text-green-500" />
                ) : (
                  <Pause size={10} className="text-yellow-500" />
                )}
                <span>{lastPlayed.isPlaying ? 'Playing' : 'Paused'}</span>
              </div>
              <div>Track: {lastPlayed.trackId}</div>
              <div>Position: {formatTime(lastPlayed.position)}</div>
              <div>Volume: {Math.round(lastPlayed.volume * 100)}%</div>
              <div>Updated: {new Date(lastPlayed.updatedAt).toLocaleTimeString()}</div>
            </div>
          ) : (
            <div className="text-xs text-gray-500">No data</div>
          )}
        </div>
      </div>
      
      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={simulatePlayback}
          disabled={isSimulating}
          className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:opacity-50 text-white px-3 py-2 rounded text-sm font-medium transition-colors"
        >
          {isSimulating ? 'Simulating...' : '🎵 Simulate Playback'}
        </button>
        <button
          onClick={manualSave}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm font-medium transition-colors"
        >
          💾 Manual Save
        </button>
        <button
          onClick={clearSession}
          className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm font-medium transition-colors"
        >
          <RotateCcw size={14} />
        </button>
      </div>
      
      {/* Activity Log */}
      <div className="bg-gray-900 rounded p-3">
        <p className="text-sm font-medium text-gray-300 mb-2">Activity Log</p>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {logs.length > 0 ? (
            logs.map((log, index) => (
              <div key={index} className="text-xs text-gray-400 font-mono">
                {log}
              </div>
            ))
          ) : (
            <div className="text-xs text-gray-500">No activity yet</div>
          )}
        </div>
      </div>
      
      {/* API Integration Info */}
      <div className="mt-4 p-3 bg-gray-900 rounded">
        <p className="text-sm font-medium text-gray-300 mb-2">🔗 Backend Integration</p>
        <div className="text-xs text-gray-400 space-y-1">
          <div>• <code>POST /api/sessions</code> - Create session</div>
          <div>• <code>PUT /api/devices/playback</code> + <code>X-Session-ID</code> - Auto-save</div>
          <div>• <code>GET /api/sessions/:id/last-played</code> - Restore state</div>
          <div>• <code>PUT /api/sessions/:id/last-played</code> - Manual save</div>
        </div>
      </div>
      
      <div className="mt-4 text-xs text-gray-500 leading-relaxed">
        <p><strong>Demo Features:</strong></p>
        <p>1. Real backend session creation and management</p>
        <p>2. Auto-save via playback updates with X-Session-ID header</p>
        <p>3. Manual snapshot saves and restoration</p>
        <p>4. Offline fallback to localStorage</p>
        <p>5. Real-time activity logging</p>
      </div>
    </div>
  );
};

export default LastPlayedDemo;
