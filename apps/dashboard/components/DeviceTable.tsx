'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { Device } from 'shared-types';
import { DeviceStatusBadge } from './DeviceStatusBadge';
import { confirmDelete, confirmAction, showError, showSuccess } from '@/lib/swal';

interface DeviceTableProps {
  devices: Device[];
  deviceStatuses: Map<string, { status: 'online' | 'offline'; last_seen: string }>;
  onRefresh: () => void;
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function DeviceTable({ devices, deviceStatuses, onRefresh }: DeviceTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editLokasi, setEditLokasi] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getStatus = (device: Device): 'online' | 'offline' => {
    const wsStatus = deviceStatuses.get(device.id);
    if (wsStatus) return wsStatus.status;
    return 'offline';
  };

  const getLastSeen = (device: Device): string | null => {
    const wsStatus = deviceStatuses.get(device.id);
    return wsStatus ? wsStatus.last_seen : device.last_seen;
  };

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const matchSearch =
        d.nama.toLowerCase().includes(search.toLowerCase()) ||
        d.lokasi.toLowerCase().includes(search.toLowerCase()) ||
        d.id.toLowerCase().includes(search.toLowerCase());

      const status = getStatus(d);
      const matchStatus = statusFilter === 'all' || status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [devices, search, statusFilter, deviceStatuses]);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDisconnect = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirmAction(
      'Putuskan Koneksi Perangkat?',
      'Koneksi Client Electron pada perangkat ini akan langsung terlepas dan kembali ke layar setup.',
      'Ya, Disconnect'
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/devices/${id}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disconnect: true }),
      });
      if (res.ok) {
        showSuccess('Perangkat Berhasil Di-disconnect!');
        onRefresh();
      } else {
        const d = await res.json();
        showError('Gagal Disconnect', d.error || 'Terjadi kesalahan');
      }
    } catch {
      showError('Gagal Disconnect', 'Terjadi kesalahan jaringan');
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = await confirmDelete('Hapus Perangkat?', 'Perangkat ini akan dihapus permanen.');
    if (!confirmed) return;

    setDeletingId(id);
    try {
      await fetch(`/api/devices/${id}`, { method: 'DELETE' });
      showSuccess('Perangkat Berhasil Dihapus');
      onRefresh();
    } catch {
      showError('Gagal Menghapus', 'Perangkat tidak dapat dihapus');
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
      showSuccess('Perangkat Diperbarui');
      onRefresh();
    } catch {
      showError('Gagal Diperbarui', 'Terjadi kesalahan saat menyimpan data');
    }
  };

  return (
    <>
      {/* Search & Filter Controls Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
        padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--secondary)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 240, maxWidth: 400 }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Cari nama perangkat, lokasi, atau ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 34, background: '#ffffff', fontSize: '0.82rem' }}
            />
            <svg
              width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }}
            >
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', fontWeight: 500 }}>Filter Status:</span>
          {(['all', 'online', 'offline'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
              style={{ fontSize: '0.75rem', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {st !== 'all' && <span className={`status-dot status-dot-${st}`} />}
              {st === 'all' ? 'Semua' : st === 'online' ? 'Online' : 'Offline'}
            </button>
          ))}
        </div>
      </div>

      {/* Table Area */}
      {filteredDevices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>
          </div>
          <div className="empty-state-title">Perangkat tidak ditemukan</div>
          <div className="empty-state-desc">
            {search ? `Tidak ada perangkat yang cocok dengan "${search}"` : 'Belum ada perangkat yang terdaftar.'}
          </div>
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>PERANGKAT</th>
              <th>LOKASI</th>
              <th>STATUS REAL-TIME</th>
              <th>LAST SEEN</th>
              <th style={{ textAlign: 'right', paddingRight: 20 }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {filteredDevices.map((device) => {
              const status = getStatus(device);
              return (
                <tr key={device.id}>
                  <td>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--foreground)', fontSize: '0.88rem' }}>{device.nama}</div>
                      <div
                        onClick={(e) => handleCopyId(device.id, e)}
                        title="Klik untuk salin Device ID"
                        style={{
                          fontSize: '0.7rem', color: 'var(--muted-foreground)', fontFamily: 'monospace',
                          cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
                          marginTop: 2, padding: '2px 6px', background: 'var(--secondary)', borderRadius: 4
                        }}
                      >
                        ID: {device.id.slice(0, 8)}... {copiedId === device.id ? '✓ tersalin' : '📋'}
                      </div>
                    </div>
                  </td>
                  <td style={{ fontWeight: 500, color: '#334155' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      {device.lokasi}
                    </div>
                  </td>
                  <td>
                    <DeviceStatusBadge status={status} />
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>
                    {formatRelativeTime(getLastSeen(device))}
                  </td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                      {status === 'online' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={(e) => handleDisconnect(device.id, e)}
                          title="Putuskan koneksi (Disconnect) perangkat ini"
                          style={{ padding: '5px 10px', fontSize: '0.75rem', color: '#ef4444', borderColor: '#fecaca', background: '#fef2f2' }}
                        >
                          Disconnect
                        </button>
                      )}
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => router.push(`/devices/${device.id}`)}
                        style={{ gap: 4 }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        Kelola Playlist
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleEdit(device)}
                        title="Edit Perangkat"
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDelete(device.id)}
                        disabled={deletingId === device.id}
                        title="Hapus Perangkat"
                        style={{ color: '#ef4444' }}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Edit Modal */}
      {editingDevice && (
        <div className="modal-overlay" onClick={() => setEditingDevice(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Perangkat</h3>
              <button className="modal-close" onClick={() => setEditingDevice(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Nama Perangkat</label>
              <input
                className="form-input"
                value={editNama}
                onChange={(e) => setEditNama(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Lokasi Perangkat</label>
              <input
                className="form-input"
                value={editLokasi}
                onChange={(e) => setEditLokasi(e.target.value)}
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingDevice(null)}>
                Batal
              </button>
              <button className="btn btn-primary" onClick={handleEditSubmit}>
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
