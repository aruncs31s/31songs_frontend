import { useState } from 'react';
import { Music, ListMusic, Heart, Settings, Plus, Home, Menu, X, Cast } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';

export default function Sidebar({ playlists = [], onPlaylistSelect, onNavigate, currentPage }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { currentTrack, isPlaying, setShowNowPlaying, devices, isConnected } = usePlayerStore();

  const navItems = [
    { id: 'home',        label: 'Home',       icon: Home },
    { id: 'browse',      label: 'Browse',     icon: Music },
    { id: 'now-playing', label: 'Queue',      icon: ListMusic },
  ];

  const navigate = (id) => {
    onNavigate(id);
    setIsMobileOpen(false);
  };

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-tertiary rounded-lg shadow-lg"
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          ${isCollapsed ? 'w-[72px]' : 'w-60'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          fixed lg:relative z-50 flex flex-col h-screen
          bg-black/95 border-r border-white/5
          transition-all duration-300 ease-in-out
        `}
      >
        {/* Logo bar */}
        <div className="flex items-center justify-between p-4 border-b border-white/5 h-[64px]">
          {!isCollapsed && (
            <span className="text-lg font-extrabold text-primary tracking-tight">
              31 Songs
            </span>
          )}
          <button
            onClick={() => isCollapsed ? setIsCollapsed(false) : setIsCollapsed(true)}
            className="text-gray-500 hover:text-white transition hidden lg:block p-1 rounded"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Music size={18} />
          </button>
          <button
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white transition p-1"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = currentPage === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm
                  transition-all duration-150 text-left
                  ${active
                    ? 'bg-white/10 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }
                `}
                title={isCollapsed ? label : undefined}
              >
                <Icon size={18} className="flex-shrink-0" />
                {!isCollapsed && <span>{label}</span>}
                {active && !isCollapsed && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}

          {/* Playlists section */}
          {!isCollapsed && (
            <div className="pt-4 mt-2 border-t border-white/5">
              <div className="flex items-center justify-between px-3 mb-2">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Playlists
                </span>
                <button className="text-gray-500 hover:text-white transition p-0.5 rounded">
                  <Plus size={14} />
                </button>
              </div>

              <div className="space-y-0.5">
                {playlists.length === 0 ? (
                  <p className="px-3 text-xs text-gray-600 italic py-2">No playlists yet</p>
                ) : (
                  playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => { onPlaylistSelect(pl.id); setIsMobileOpen(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition truncate"
                      title={pl.name}
                    >
                      {pl.name}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </nav>

        {/* Now Playing mini card in sidebar */}
        {currentTrack && !isCollapsed && (
          <button
            onClick={() => setShowNowPlaying(true)}
            className="m-3 p-3 bg-tertiary rounded-xl hover:bg-gray-700 transition text-left group"
            title="Open Now Playing"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center flex-shrink-0">
                {isPlaying ? (
                  <span className="text-primary text-xs animate-pulse font-bold">▶</span>
                ) : (
                  <span className="text-primary text-xs font-bold">❚❚</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate">{currentTrack.title}</p>
                <p className="text-[10px] text-gray-400 truncate">{currentTrack.artist}</p>
              </div>
            </div>
          </button>
        )}

        {/* Footer */}
        <div className="p-3 border-t border-white/5 space-y-1">
          {/* Device status */}
          {!isCollapsed && (
            <div className="flex items-center gap-2 px-3 py-1.5">
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-green-500' : 'bg-gray-600'}`} />
              <span className="text-[10px] text-gray-500">
                {isConnected
                  ? `${devices.length} device${devices.length !== 1 ? 's' : ''} connected`
                  : 'Offline'
                }
              </span>
            </div>
          )}
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition">
            <Settings size={18} className="flex-shrink-0" />
            {!isCollapsed && <span>Settings</span>}
          </button>
        </div>
      </div>
    </>
  );
}