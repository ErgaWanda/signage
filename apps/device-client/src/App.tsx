import { useState, useEffect, useCallback } from 'react';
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

  // Handle remote disconnect from Admin or manual disconnect
  const handleRemoteDisconnect = useCallback(() => {
    localStorage.removeItem('signage-device-id');
    setDeviceId(null);
  }, []);

  const { connectionStatus, currentContent, retryCount, nextSlide } = useWebSocketClient(
    deviceId,
    handleRemoteDisconnect
  );

  const handleDeviceIdSet = (id: string) => {
    setDeviceId(id);
  };

  const handleDisconnect = () => {
    if (confirm('Apakah Anda yakin ingin memutus koneksi (Disconnect) dari perangkat ini?')) {
      handleRemoteDisconnect();
    }
  };

  // Wait for initialization
  if (!initialized) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner-device" />
        <div className="loading-text">Memuat Sistem...</div>
      </div>
    );
  }

  // Show setup screen if no device ID
  if (!deviceId) {
    return <DeviceSetupScreen onDeviceIdSet={handleDeviceIdSet} />;
  }

  return (
    <div className="device-app">
      {/* Connection status overlay with explicit Disconnect button */}
      <div className="status-overlay">
        <ConnectionStatusIndicator
          status={connectionStatus}
          retryCount={retryCount}
        />
        <button
          className="disconnect-btn"
          onClick={handleDisconnect}
          title="Putuskan koneksi perangkat ini"
        >
          Disconnect
        </button>
      </div>

      {/* Content area */}
      {currentContent ? (
        <ContentPlayer content={currentContent} onEnded={nextSlide} />
      ) : (
        <div className="waiting-screen">
          <div className="setup-logo-icon" style={{ marginBottom: 20 }}>⌘</div>
          <h2>Perangkat Signage Siap</h2>
          <p style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
            Device ID: <code style={{ fontFamily: 'monospace' }}>{deviceId}</code>
          </p>
          <p className="waiting-status" style={{ marginTop: 12 }}>
            {connectionStatus === 'connected'
              ? 'Menunggu dorongan tayangan konten dari dashboard admin...'
              : connectionStatus === 'reconnecting'
              ? 'Menghubungkan ulang ke server relay...'
              : 'Terputus dari server relay'}
          </p>

          <button
            className="disconnect-main-btn"
            onClick={handleDisconnect}
            style={{ marginTop: 28 }}
          >
            Disconnect Perangkat Ini
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

