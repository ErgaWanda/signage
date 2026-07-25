import { useState, useEffect } from 'react';
import { useWebSocketClient } from './hooks/useWebSocketClient';
import { ContentPlayer } from './components/ContentPlayer';
import { ConnectionStatusIndicator } from './components/ConnectionStatusIndicator';
import { DeviceSetupScreen } from './components/DeviceSetupScreen';

function App() {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Load device ID from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('signage-device-id');
    if (saved) {
      setDeviceId(saved);
    }
    setInitialized(true);
  }, []);

  const { connectionStatus, currentContent, retryCount } = useWebSocketClient(deviceId);

  const handleDeviceIdSet = (id: string) => {
    setDeviceId(id);
  };

  const handleReset = () => {
    localStorage.removeItem('signage-device-id');
    setDeviceId(null);
  };

  // Wait for initialization
  if (!initialized) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner-device" />
        <div className="loading-text">Initializing...</div>
      </div>
    );
  }

  // Show setup screen if no device ID
  if (!deviceId) {
    return <DeviceSetupScreen onDeviceIdSet={handleDeviceIdSet} />;
  }

  return (
    <div className="device-app">
      {/* Connection status indicator (top-right corner) */}
      <div className="status-overlay">
        <ConnectionStatusIndicator
          status={connectionStatus}
          retryCount={retryCount}
        />
        <button className="reset-btn" onClick={handleReset} title="Reset Device">
          ⚙️
        </button>
      </div>

      {/* Content area */}
      {currentContent ? (
        <ContentPlayer content={currentContent} />
      ) : (
        <div className="waiting-screen">
          <div className="waiting-icon">📺</div>
          <h2>Signage Device Ready</h2>
          <p>Device ID: <code>{deviceId}</code></p>
          <p className="waiting-status">
            {connectionStatus === 'connected'
              ? 'Waiting for content push from admin panel...'
              : connectionStatus === 'reconnecting'
              ? 'Reconnecting to server...'
              : 'Disconnected from server'}
          </p>
        </div>
      )}
    </div>
  );
}

export default App;
