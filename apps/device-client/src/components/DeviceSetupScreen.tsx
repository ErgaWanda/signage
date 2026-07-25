import { useState } from 'react';

interface DeviceSetupScreenProps {
  onDeviceIdSet: (deviceId: string) => void;
}

/**
 * DeviceSetupScreen — shown on first run when no device_id is set.
 * Input device ID (UUID from the admin panel), saved to localStorage.
 */
export function DeviceSetupScreen({ onDeviceIdSet }: DeviceSetupScreenProps) {
  const [deviceId, setDeviceId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = deviceId.trim();

    if (!trimmed) {
      setError('Please enter a Device ID');
      return;
    }

    // Basic UUID validation (loose)
    if (trimmed.length < 8) {
      setError('Device ID seems too short. Use the UUID from the admin panel.');
      return;
    }

    // Save to localStorage
    localStorage.setItem('signage-device-id', trimmed);
    onDeviceIdSet(trimmed);
  };

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-logo">
          <div className="setup-logo-icon">S</div>
          <h1>Signage Device</h1>
          <p>Enter your Device ID from the admin panel to get started</p>
        </div>

        {error && <div className="setup-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="setup-field">
            <label htmlFor="device-id">Device ID</label>
            <input
              id="device-id"
              type="text"
              value={deviceId}
              onChange={(e) => { setDeviceId(e.target.value); setError(''); }}
              placeholder="e.g., a1b2c3d4-e5f6-7890-abcd-ef1234567890"
              autoFocus
            />
          </div>
          <button type="submit" className="setup-btn">
            🔗 Connect Device
          </button>
        </form>

        <div className="setup-hint">
          You can find your Device ID in the admin panel under Devices → Device Detail
        </div>
      </div>
    </div>
  );
}
