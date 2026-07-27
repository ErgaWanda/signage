import { useState } from 'react';

interface DeviceSetupScreenProps {
  onDeviceIdSet: (deviceId: string) => void;
}

export function DeviceSetupScreen({ onDeviceIdSet }: DeviceSetupScreenProps) {
  const [deviceId, setDeviceId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = deviceId.trim();

    if (!trimmed) {
      setError('Silakan masukkan Device ID terlebih dahulu');
      return;
    }

    if (trimmed.length < 8) {
      setError('Device ID terlalu pendek. Gunakan UUID dari admin control panel.');
      return;
    }

    localStorage.setItem('signage-device-id', trimmed);
    onDeviceIdSet(trimmed);
  };

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-logo">
          <div className="setup-logo-icon">⌘</div>
          <h1>Signage Screen Setup</h1>
          <p>Masukkan Device ID dari Control Panel Admin untuk menghubungkan layar</p>
        </div>

        {error && <div className="setup-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="setup-field">
            <label htmlFor="device-id">Device Key / ID</label>
            <input
              id="device-id"
              type="text"
              value={deviceId}
              onChange={(e) => { setDeviceId(e.target.value); setError(''); }}
              placeholder="e.g., eaf0bc30-d98e-4d0a-b528-fc93beb175e2"
              autoFocus
            />
          </div>
          <button type="submit" className="setup-btn">
            Hubungkan Layar Ini
          </button>
        </form>

        <div className="setup-hint">
          Device ID dapat Anda salin langsung dari menu Perangkat Signage pada Admin Panel
        </div>
      </div>
    </div>
  );
}

