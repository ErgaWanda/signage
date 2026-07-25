'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Device } from 'shared-types';
import { useWsClient } from '@/lib/ws-client';
import { DeviceTable } from '@/components/DeviceTable';

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newLokasi, setNewLokasi] = useState('');
  const [creating, setCreating] = useState(false);

  // WebSocket connection for real-time status
  const { status: wsStatus, deviceStatuses } = useWsClient();

  const fetchDevices = useCallback(async () => {
    try {
      const res = await fetch('/api/devices');
      const data = await res.json();
      if (data.success) {
        setDevices(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch devices:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const handleCreate = async () => {
    if (!newNama.trim() || !newLokasi.trim()) return;
    setCreating(true);

    try {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: newNama, lokasi: newLokasi }),
      });

      if (res.ok) {
        setNewNama('');
        setNewLokasi('');
        setShowAddModal(false);
        fetchDevices();
      }
    } catch {
      alert('Failed to create device');
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>
            <span className="page-header-icon">📺</span>
            Devices
          </h1>
          <div className="page-subtitle">
            Manage your digital signage devices
            <span style={{ marginLeft: 12 }}>
              <span className={`ws-status ws-status-${wsStatus}`}>
                <span className={`status-dot status-dot-${wsStatus === 'connected' ? 'online' : 'offline'}`} style={{ width: 6, height: 6 }} />
                WS {wsStatus}
              </span>
            </span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          ➕ Add Device
        </button>
      </div>

      <div className="glass-card animate-fade-in">
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner" />
          </div>
        ) : (
          <DeviceTable
            devices={devices}
            deviceStatuses={deviceStatuses}
            onRefresh={fetchDevices}
          />
        )}
      </div>

      {/* Add Device Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Device</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Device Name</label>
              <input
                className="form-input"
                value={newNama}
                onChange={(e) => setNewNama(e.target.value)}
                placeholder="e.g., Lobby Screen 1"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                className="form-input"
                value={newLokasi}
                onChange={(e) => setNewLokasi(e.target.value)}
                placeholder="e.g., Main Lobby, Floor 1"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
                {creating ? '⏳ Creating...' : '✅ Create Device'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
