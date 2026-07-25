'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Device } from 'shared-types';
import { DeviceStatusBadge } from './DeviceStatusBadge';

interface DeviceTableProps {
  devices: Device[];
  deviceStatuses: Map<string, { status: 'online' | 'offline'; last_seen: string }>;
  onRefresh: () => void;
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec} seconds ago`;
  if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour > 1 ? 's' : ''} ago`;
  return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
}

export function DeviceTable({ devices, deviceStatuses, onRefresh }: DeviceTableProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editLokasi, setEditLokasi] = useState('');

  const getStatus = (device: Device): 'online' | 'offline' => {
    const wsStatus = deviceStatuses.get(device.id);
    return wsStatus ? wsStatus.status : device.status;
  };

  const getLastSeen = (device: Device): string | null => {
    const wsStatus = deviceStatuses.get(device.id);
    return wsStatus ? wsStatus.last_seen : device.last_seen;
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this device?')) return;
    setDeletingId(id);
    try {
      await fetch(`/api/devices/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch {
      alert('Failed to delete device');
    }
    setDeletingId(null);
  };

  const handleEdit = (device: Device) => {
    setEditingDevice(device);
    setEditNama(device.nama);
    setEditLokasi(device.lokasi);
  };

  const handleEditSubmit = async () => {
    if (!editingDevice) return;
    try {
      await fetch(`/api/devices/${editingDevice.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: editNama, lokasi: editLokasi }),
      });
      setEditingDevice(null);
      onRefresh();
    } catch {
      alert('Failed to update device');
    }
  };

  if (devices.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📺</div>
        <div className="empty-state-title">No devices yet</div>
        <div className="empty-state-desc">Add your first device to start managing your digital signage network.</div>
      </div>
    );
  }

  return (
    <>
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Location</th>
            <th>Status</th>
            <th>Last Seen</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => (
            <tr key={device.id}>
              <td>{device.nama}</td>
              <td>{device.lokasi}</td>
              <td>
                <DeviceStatusBadge status={getStatus(device)} />
              </td>
              <td>{formatRelativeTime(getLastSeen(device))}</td>
              <td>
                <div className="table-actions">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleEdit(device)}
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => router.push(`/devices/${device.id}`)}
                    title="Manage Playlist & Push Content"
                  >
                    📋 Kelola Playlist
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(device.id)}
                    disabled={deletingId === device.id}
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Edit Modal */}
      {editingDevice && (
        <div className="modal-overlay" onClick={() => setEditingDevice(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Device</h3>
              <button className="modal-close" onClick={() => setEditingDevice(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Device Name</label>
              <input
                className="form-input"
                value={editNama}
                onChange={(e) => setEditNama(e.target.value)}
                placeholder="e.g., Lobby Screen 1"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                className="form-input"
                value={editLokasi}
                onChange={(e) => setEditLokasi(e.target.value)}
                placeholder="e.g., Main Lobby, Floor 1"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingDevice(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEditSubmit}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
