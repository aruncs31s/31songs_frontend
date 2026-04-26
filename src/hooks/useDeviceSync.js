import { useEffect, useRef, useCallback } from 'react';
import { usePlayerStore } from '../store/playerStore';

// Generate a stable device ID for this browser instance
function getDeviceId() {
  let id = localStorage.getItem('deviceId');
  if (!id) {
    id = 'dev-' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('deviceId', id);
  }
  return id;
}

// Detect device type from user agent
function detectDeviceType() {
  const ua = navigator.userAgent;
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android|blackberry|mini|windows\sce|palm/i.test(ua)) return 'phone';
  return 'computer';
}

// Detect device name
function detectDeviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) {
    return /tablet/i.test(ua) ? 'Android Tablet' : 'Android Phone';
  }
  if (/Macintosh/i.test(ua)) return 'MacBook';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Unknown Device';
}

const DEVICE_ID = getDeviceId();
const DEVICE_TYPE = detectDeviceType();
const DEVICE_NAME = detectDeviceName();

export { DEVICE_ID, DEVICE_TYPE, DEVICE_NAME };

export function useDeviceSync() {
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const syncThrottleRef = useRef(null);
  const isRemoteUpdateRef = useRef(false);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    volume,
    queue,
    queueIndex,
    setCurrentTrack,
    setIsPlaying,
    setCurrentTime,
    setVolume,
    setQueue,
    setQueueIndex,
    setDevices,
    setActiveDeviceId,
    setConnected,
    setThisDeviceId,
  } = usePlayerStore();

  const connect = useCallback(() => {
    // Determine WebSocket URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/api/ws`;

    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[DeviceSync] Connected to server');
      setConnected(true);
      setThisDeviceId(DEVICE_ID);

      // Register this device
      ws.send(JSON.stringify({
        type: 'register',
        data: {
          id: DEVICE_ID,
          name: DEVICE_NAME,
          type: DEVICE_TYPE,
          userAgent: navigator.userAgent,
        },
      }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleServerMessage(msg);
      } catch (e) {
        console.error('[DeviceSync] Failed to parse message:', e);
      }
    };

    ws.onclose = () => {
      console.log('[DeviceSync] Disconnected from server');
      setConnected(false);
      // Auto-reconnect after 3 seconds
      reconnectTimerRef.current = setTimeout(() => connect(), 3000);
    };

    ws.onerror = (err) => {
      console.error('[DeviceSync] WebSocket error:', err);
      ws.close();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleServerMessage = useCallback((msg) => {
    switch (msg.type) {
      case 'devices':
        setDevices(msg.data || []);
        break;

      case 'playback': {
        // Playback state pushed from server (from active device)
        const state = msg.data;
        if (!state) break;
        isRemoteUpdateRef.current = true;
        if (state.currentTrack !== undefined) setCurrentTrack(state.currentTrack);
        if (state.isPlaying !== undefined) setIsPlaying(state.isPlaying);
        if (state.currentTime !== undefined) setCurrentTime(state.currentTime);
        if (state.volume !== undefined) setVolume(state.volume);
        if (state.queue && state.queue.length > 0) {
          setQueue(state.queue);
        }
        if (state.queueIndex !== undefined) setQueueIndex(state.queueIndex);
        setTimeout(() => { isRemoteUpdateRef.current = false; }, 100);
        break;
      }

      case 'active_device':
        setActiveDeviceId(msg.data);
        break;

      case 'command': {
        // A command was sent to this device specifically
        const { command, data } = msg.data || {};
        if (!command) break;
        isRemoteUpdateRef.current = true;
        switch (command) {
          case 'play':
            // Use forcePlay so audio starts even if isPlaying was already true
            usePlayerStore.getState().forcePlay();
            break;
          case 'pause':
            setIsPlaying(false);
            break;
          case 'seek':
            if (typeof data === 'number') setCurrentTime(data);
            break;
          case 'volume':
            if (typeof data === 'number') setVolume(data);
            break;
          case 'track':
            if (data?.track) setCurrentTrack(data.track);
            break;
          case 'next':
            usePlayerStore.getState().nextTrack();
            break;
          case 'previous':
            usePlayerStore.getState().previousTrack();
            break;
        }
        setTimeout(() => { isRemoteUpdateRef.current = false; }, 100);
        break;
      }

      case 'pong':
        break;

      default:
        break;
    }
  }, [setDevices, setCurrentTrack, setIsPlaying, setCurrentTime, setVolume, setQueue, setQueueIndex, setActiveDeviceId]);

  // Send a message to the server
  const send = useCallback((type, data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }));
    }
  }, []);

  // Broadcast playback state to all other devices (throttled)
  const broadcastPlaybackState = useCallback((state) => {
    if (isRemoteUpdateRef.current) return;
    if (syncThrottleRef.current) clearTimeout(syncThrottleRef.current);
    syncThrottleRef.current = setTimeout(() => {
      send('playback_update', {
        ...state,
        deviceId: DEVICE_ID,
        timestamp: Date.now(),
      });
    }, 300);
  }, [send]);

  // Transfer playback to another device
  // Steps: (1) push our exact current state so the server is up-to-date,
  //         (2) switch the active device,
  //         (3) server will immediately relay the state to the new device.
  const transferPlayback = useCallback((targetDeviceId) => {
    const s = usePlayerStore.getState();

    // Immediately push a fresh snapshot so server has the latest position
    // isPlaying is forced true so the receiving device auto-starts
    send('playback_update', {
      currentTrack: s.currentTrack,
      isPlaying:    true,          // force-play on target
      currentTime:  s.currentTime, // most up-to-date position
      volume:       s.volume,
      queue:        s.queue,
      queueIndex:   s.queueIndex,
      deviceId:     DEVICE_ID,
      timestamp:    Date.now(),
    });

    // Small delay so the state snapshot arrives before the switch command
    setTimeout(() => {
      send('set_active_device', { deviceId: targetDeviceId });
      setActiveDeviceId(targetDeviceId);
      // Make sure our own store reflects playing=true
      usePlayerStore.getState().setIsPlaying(true);
    }, 80);
  }, [send, setActiveDeviceId]);

  // Send a command to another device
  const sendCommand = useCallback((targetDeviceId, command, data) => {
    send('device_command', { targetDeviceId, command, data });
  }, [send]);

  // Keep pinging to detect disconnects
  useEffect(() => {
    const pingInterval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
    return () => clearInterval(pingInterval);
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimerRef.current);
      clearTimeout(syncThrottleRef.current);
      wsRef.current?.close();
      setConnected(false);
    };
  }, [connect]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    broadcastPlaybackState,
    transferPlayback,
    sendCommand,
    isRemoteUpdateRef,
    send,
  };
}
