import { useEffect, useRef } from 'react';
import {
  Monitor, Smartphone, Tablet, Wifi, WifiOff,
  Volume2, Check, X, Cast
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';

const DEVICE_ICONS = {
  phone: Smartphone,
  tablet: Tablet,
  computer: Monitor,
};

function DeviceIcon({ type, size = 20, className = '' }) {
  const Icon = DEVICE_ICONS[type] || Monitor;
  return <Icon size={size} className={className} />;
}

export default function DevicePicker({ onTransfer }) {
  const panelRef = useRef(null);
  const {
    devices,
    thisDeviceId,
    activeDeviceId,
    isConnected,
    setShowDevicePicker,
  } = usePlayerStore();

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setShowDevicePicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [setShowDevicePicker]);

  const handleSelect = (deviceId) => {
    if (deviceId === activeDeviceId) return;
    onTransfer(deviceId);
    setShowDevicePicker(false);
  };

  const sortedDevices = [...devices].sort((a, b) => {
    if (a.id === thisDeviceId) return -1;
    if (b.id === thisDeviceId) return 1;
    if (a.id === activeDeviceId) return -1;
    if (b.id === activeDeviceId) return 1;
    return 0;
  });

  return (
    <div
      ref={panelRef}
      className="device-picker-panel"
      role="dialog"
      aria-label="Connect to a device"
    >
      {/* Header */}
      <div className="device-picker-header">
        <div className="device-picker-title">
          <Cast size={16} className="text-green-400" />
          <span>Connect to a device</span>
        </div>
        <button
          onClick={() => setShowDevicePicker(false)}
          className="device-picker-close"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      {/* Connection indicator */}
      <div className="device-picker-status">
        {isConnected ? (
          <span className="status-connected">
            <Wifi size={12} />
            <span>Connected</span>
          </span>
        ) : (
          <span className="status-disconnected">
            <WifiOff size={12} />
            <span>Reconnecting…</span>
          </span>
        )}
      </div>

      {/* Device list */}
      <div className="device-picker-list">
        {sortedDevices.length === 0 ? (
          <div className="device-picker-empty">
            <WifiOff size={32} className="text-gray-600 mb-2" />
            <p className="text-sm text-gray-500">No other devices online</p>
            <p className="text-xs text-gray-600 mt-1">
              Open 31 Songs on another device to see it here
            </p>
          </div>
        ) : (
          sortedDevices.map((device) => {
            const isThis = device.id === thisDeviceId;
            const isActive = device.id === activeDeviceId ||
              (activeDeviceId === null && isThis);

            return (
              <button
                key={device.id}
                className={`device-item ${isActive ? 'device-item-active' : ''}`}
                onClick={() => handleSelect(device.id)}
                disabled={isThis && isActive}
              >
                <div className={`device-item-icon ${isActive ? 'device-item-icon-active' : ''}`}>
                  <DeviceIcon type={device.type} size={22} />
                  {isActive && (
                    <span className="device-active-dot" aria-label="Currently playing" />
                  )}
                </div>
                <div className="device-item-info">
                  <span className="device-item-name">
                    {device.name}
                    {isThis && (
                      <span className="device-this-badge">This device</span>
                    )}
                  </span>
                  {isActive && (
                    <span className="device-item-playing">
                      <Volume2 size={10} />
                      <span>Playing here</span>
                    </span>
                  )}
                </div>
                {isActive && (
                  <Check size={16} className="text-green-400 flex-shrink-0" />
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="device-picker-footer">
        <p className="text-xs text-gray-600 text-center">
          Music plays from one device at a time
        </p>
      </div>
    </div>
  );
}
