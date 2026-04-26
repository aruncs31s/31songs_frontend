import { create } from 'zustand';

export const usePlayerStore = create((set, get) => ({
  // Playback state
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.7,
  queue: [],
  queueIndex: 0,
  repeat: 'off', // off, one, all
  shuffle: false,
  forcePlayTick: 0,  // bumped each time we need to force-start audio
  seekTo: null,      // (t: number) => void — set by Player.jsx

  // UI state
  showQueue: false,
  showPlaylist: false,
  selectedPlaylistId: null,
  showNowPlaying: false,   // full-screen Now Playing overlay

  // Device sync state
  devices: [],           // [{id, name, type, isActive, lastSeen}]
  activeDeviceId: null,  // ID of the device currently playing
  thisDeviceId: null,    // ID of this device
  isConnected: false,    // WebSocket connection status
  showDevicePicker: false,

  // Player controls
  setCurrentTrack: (track) => set({ currentTrack: track }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  forcePlay: () => set((s) => ({ isPlaying: true, forcePlayTick: s.forcePlayTick + 1 })),
  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration }),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setQueue: (queue) => set({ queue, queueIndex: 0 }),
  setQueueIndex: (index) => set({ queueIndex: index }),
  setRepeat: (mode) => set({ repeat: mode }),
  setShuffle: (shuffle) => set({ shuffle }),

  // UI controls
  setShowQueue: (show) => set({ showQueue: show }),
  setShowPlaylist: (show) => set({ showPlaylist: show }),
  setSelectedPlaylistId: (id) => set({ selectedPlaylistId: id }),
  setShowNowPlaying: (show) => set({ showNowPlaying: show }),
  setShowDevicePicker: (show) => set({ showDevicePicker: show }),
  registerSeek: (fn) => set({ seekTo: fn }),

  // Device sync controls
  setDevices: (devices) => set({ devices }),
  setActiveDeviceId: (id) => set({ activeDeviceId: id }),
  setThisDeviceId: (id) => set({ thisDeviceId: id }),
  setConnected: (connected) => set({ isConnected: connected }),

  // Playback methods
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlayPause: () => {
    const state = get();
    set({ isPlaying: !state.isPlaying });
  },

  nextTrack: () => {
    const state = get();
    if (state.queue.length === 0) return;
    let newIndex;

    if (state.shuffle) {
      newIndex = Math.floor(Math.random() * state.queue.length);
    } else {
      newIndex = state.queueIndex + 1;
      if (newIndex >= state.queue.length) {
        if (state.repeat === 'all') {
          newIndex = 0;
        } else {
          return; // end of queue, no wrap
        }
      }
    }
    set({ queueIndex: newIndex, currentTrack: state.queue[newIndex], currentTime: 0 });
  },

  previousTrack: () => {
    const state = get();
    if (state.queue.length === 0) return;
    // If played > 3 seconds, restart current track
    if (state.currentTime > 3) {
      set({ currentTime: 0 });
      return;
    }
    let newIndex = state.queueIndex - 1;
    if (newIndex < 0) newIndex = state.repeat === 'all' ? state.queue.length - 1 : 0;
    set({ queueIndex: newIndex, currentTrack: state.queue[newIndex], currentTime: 0 });
  },

  addToQueue: (track) => {
    const state = get();
    set({ queue: [...state.queue, track] });
  },

  removeFromQueue: (index) => {
    const state = get();
    const newQueue = state.queue.filter((_, i) => i !== index);
    set({ queue: newQueue });
    if (state.queueIndex >= newQueue.length && state.queueIndex > 0) {
      set({ queueIndex: state.queueIndex - 1 });
    }
  },

  clearQueue: () => set({ queue: [], queueIndex: 0, currentTrack: null }),

  playTrack: (track, queue = null) => {
    if (queue) {
      const index = queue.findIndex((t) => t.id === track.id);
      set({ queue, queueIndex: index >= 0 ? index : 0 });
    }
    set({ currentTrack: track, isPlaying: true, currentTime: 0 });
  },

  // Computed helper: is this device the active (playing) device?
  isActiveDevice: () => {
    const state = get();
    return state.activeDeviceId === null || state.activeDeviceId === state.thisDeviceId;
  },
}));
