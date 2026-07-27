'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Device } from 'shared-types';
import { useWsClient } from '@/lib/ws-client';
import { DeviceTable } from '@/components/DeviceTable';
import { showError, showSuccess } from '@/lib/swal';

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newLokasi, setNewLokasi] = useState('');
  const [creating, setCreating] = useState(false);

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
        showSuccess('Perangkat Berhasil Ditambahkan!');
        fetchDevices();
      } else {
        const d = await res.json();
        showError('Gagal Menambah Perangkat', d.error || 'Terjadi kesalahan');
      }
    } catch {
      showError('Gagal Menambah Perangkat', 'Terjadi kesalahan jaringan');
    } finally {
      setCreating(false);
    }
  };

  const totalCount = devices.length;
  const onlineCount = devices.filter((d) => {
    const s = deviceStatuses.get(d.id);
    return s ? s.status === 'online' : false;
  }).length;
  const offlineCount = totalCount - onlineCount;

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, letterSpacing: '-0.02em' }}>Perangkat Signage</h1>
          <div style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
            Kelola dan pantau status koneksi layar digital di seluruh lokasi
          </div>
        </div>

        <button className="btn btn-primary" onClick={() => setShowAddModal(true)} style={{ gap: 6 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Tambah Perangkat
        </button>
      </div>

      {/* Stat Cards Grid */}
      <div className="stat-cards-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Perangkat</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          </div>
          <div className="stat-card-value">{totalCount}</div>
          <div className="stat-card-subtext">Terdaftar di sistem</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Perangkat Online</span>
            <span className="status-dot-container">
              <span className="status-dot-pulse" />
              <span className="status-dot status-dot-online" />
            </span>
          </div>
          <div className="stat-card-value" style={{ color: '#047857' }}>{onlineCount}</div>
          <div className="stat-card-subtext">Terkoneksi real-time</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Perangkat Offline</span>
            <span className="status-dot status-dot-offline" />
          </div>
          <div className="stat-card-value" style={{ color: '#64748b' }}>{offlineCount}</div>
          <div className="stat-card-subtext">Tidak aktif / terputus</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Relay Server</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>
          </div>
          <div className="stat-card-value" style={{ fontSize: '1.35rem', textTransform: 'capitalize' }}>
            {wsStatus === 'connected' ? 'Aktif (Connected)' : wsStatus}
          </div>
          <div className="stat-card-subtext">Relay WebSocket Status</div>
        </div>
      </div>

      {/* Main Devices Table Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Daftar Perangkat Digital Signage</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
              Klik "Kelola Playlist" pada perangkat untuk mengatur tayangan
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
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
              <h3 className="modal-title">Tambah Perangkat Baru</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Nama Perangkat</label>
              <input
                className="form-input"
                value={newNama}
                onChange={(e) => setNewNama(e.target.value)}
                placeholder="misal: Layar Lobby Utama"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Lokasi Perangkat</label>
              <input
                className="form-input"
                value={newLokasi}
                onChange={(e) => setNewLokasi(e.target.value)}
                placeholder="misal: Gedung A, Lantai 1"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                Batal
              </button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={creating || !newNama.trim()}>
                {creating ? 'Menyimpan...' : 'Simpan Perangkat'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

