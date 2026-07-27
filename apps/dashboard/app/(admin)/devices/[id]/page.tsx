'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import type { Device, Content } from 'shared-types';
import { useWsClient } from '@/lib/ws-client';
import { DeviceStatusBadge } from '@/components/DeviceStatusBadge';
import { PlaylistEditor } from '@/components/PlaylistEditor';
import { confirmAction, showError, showSuccess } from '@/lib/swal';

interface PlaylistItemData {
  id: string;
  content_id: string;
  urutan: number;
  durasi_detik?: number;
  content?: { id: string; judul: string; tipe: string; payload_url: string };
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return '—';
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 10) return 'Just now';
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return new Date(dateStr).toLocaleDateString('en-US');
}

function typeLabel(tipe: string) {
  return { image: 'Gambar', video: 'Video', text: 'Teks' }[tipe] ?? tipe;
}

export default function DeviceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [device, setDevice] = useState<Device | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItemData[]>([]);
  const [allContents, setAllContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [attaching, setAttaching] = useState(false);
  const [pushing, setPushing] = useState(false);

  const { deviceStatuses } = useWsClient();

  const fetchDevice = useCallback(async () => {
    const res = await fetch(`/api/devices/${id}`);
    const d = await res.json();
    if (d.success) setDevice(d.data); else router.push('/devices');
  }, [id, router]);

  const fetchPlaylist = useCallback(async () => {
    const res = await fetch(`/api/playlists/${id}`);
    const d = await res.json();
    if (d.success) setPlaylistItems(d.data.items);
  }, [id]);

  const fetchContents = useCallback(async () => {
    const res = await fetch('/api/contents');
    const d = await res.json();
    if (d.success) setAllContents(d.data);
  }, []);

  useEffect(() => {
    Promise.all([fetchDevice(), fetchPlaylist(), fetchContents()]).then(() => setLoading(false));
  }, [fetchDevice, fetchPlaylist, fetchContents]);

  const status = device ? (deviceStatuses.get(device.id)?.status ?? 'offline') : 'offline';
  const lastSeen = device ? (deviceStatuses.get(device.id)?.last_seen ?? device.last_seen) : null;

  const autoPush = async () => {
    try {
      await fetch(`/api/devices/${id}/push`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlist: true }),
      });
    } catch { /* offline */ }
  };

  const handleManualPush = async () => {
    setPushing(true);
    await autoPush();
    showSuccess('Playlist Berhasil Pushed!', 'Tayangan terbaru dikirim ke layar.');
    setTimeout(() => setPushing(false), 800);
  };

  const handleReorder = async (items: { id: string; urutan: number; durasi_detik?: number | string }[]) => {
    const parsedItems = items.map((x) => ({
      id: x.id,
      urutan: Number(x.urutan) || 0,
      durasi_detik: Number(x.durasi_detik) || 10,
    }));

    setPlaylistItems((prev) => {
      const dm = new Map(parsedItems.map((x) => [x.id, x.durasi_detik]));
      const om = new Map(parsedItems.map((x) => [x.id, x.urutan]));
      return [...prev]
        .map((it) => ({
          ...it,
          urutan: om.has(it.id) ? (om.get(it.id) as number) : it.urutan,
          durasi_detik: dm.has(it.id) ? (dm.get(it.id) as number) : (it.durasi_detik || 10),
        }))
        .sort((a, b) => a.urutan - b.urutan);
    });

    const res = await fetch(`/api/playlists/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: parsedItems }),
    });

    const d = await res.json();
    if (d.success && d.data?.items) {
      setPlaylistItems(d.data.items);
    }

    await autoPush();
  };

  const handleRemove = async (itemId: string) => {
    await fetch(`/api/playlists/${id}?itemId=${itemId}`, { method: 'DELETE' });
    showSuccess('Item Dihapus dari Playlist');
    fetchPlaylist();
  };

  const handlePushItem = async (contentId: string) => {
    const res = await fetch(`/api/devices/${id}/push`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content_id: contentId }),
    });
    if (!res.ok) {
      const d = await res.json();
      showError('Gagal Push Item', d.error || 'Terjadi kesalahan');
    } else {
      showSuccess('Item Berhasil Ditembak ke Layar!');
    }
  };

  const handleAttach = async () => {
    if (!selected.size) return;
    setAttaching(true);
    await Promise.all(
      Array.from(selected).map((cid) =>
        fetch(`/api/playlists/${id}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content_id: cid }),
        })
      )
    );
    setAttaching(false);
    setShowModal(false);
    setSelected(new Set());
    showSuccess('Konten Ditambahkan ke Playlist!');
    fetchPlaylist();
  };

  const toggle = (cid: string) =>
    setSelected((p) => { const n = new Set(p); n.has(cid) ? n.delete(cid) : n.add(cid); return n; });

  if (loading) {
    return (
      <div className="loading-spinner"><div className="spinner" /></div>
    );
  }
  if (!device) return null;

  return (
    <>
      {/* ─── Back Button & Header ─── */}
      <div style={{ marginBottom: 24 }}>
        <button
          onClick={() => router.push('/devices')}
          className="btn btn-secondary btn-sm"
          style={{ marginBottom: 12 }}
        >
          Kembali ke Daftar Perangkat
        </button>

        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 12 }}>
              {device.nama}
              <DeviceStatusBadge status={status} />
            </h1>
            <div style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
              Lokasi: <b>{device.lokasi}</b> &nbsp;·&nbsp; ID: <code style={{ fontFamily: 'monospace' }}>{device.id}</code> &nbsp;·&nbsp; Last Seen: {formatTime(lastSeen)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {status === 'online' && (
              <button
                className="btn btn-danger"
                onClick={async () => {
                  const confirmed = await confirmAction(
                    'Putuskan Koneksi Perangkat?',
                    'Client Electron pada perangkat ini akan terlepas dari server relay.',
                    'Ya, Disconnect'
                  );
                  if (!confirmed) return;

                  await fetch(`/api/devices/${id}/push`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ disconnect: true }),
                  });
                  showSuccess('Perangkat Ditembak Disconnect!');
                  fetchDevice();
                }}
              >
                Disconnect
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => { setShowModal(true); fetchContents(); }}>
              + Tambah Konten
            </button>
            <button className="btn btn-primary" onClick={handleManualPush} disabled={pushing}>
              {pushing ? 'Mengirim...' : 'Push Playlist ke Layar'}
            </button>
          </div>
        </div>
      </div>

      {/* ─── Device Overview Cards Grid ─── */}
      <div className="stat-cards-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Nama Perangkat</span>
          </div>
          <div className="stat-card-value" style={{ fontSize: '1.25rem' }}>{device.nama}</div>
          <div className="stat-card-subtext">{device.lokasi}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Status Real-time</span>
          </div>
          <div style={{ marginTop: 4 }}><DeviceStatusBadge status={status} /></div>
          <div className="stat-card-subtext" style={{ marginTop: 8 }}>Aktif: {formatTime(lastSeen)}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Playlist</span>
          </div>
          <div className="stat-card-value">{playlistItems.length} Materi</div>
          <div className="stat-card-subtext">Siklus tayangan aktif</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Device ID</span>
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, fontFamily: 'monospace', color: 'var(--foreground)', marginTop: 4, wordBreak: 'break-all' }}>
            {device.id.slice(0, 16)}...
          </div>
          <div className="stat-card-subtext">Unique Client Key</div>
        </div>
      </div>

      {/* ─── Playlist Editor Card Section ─── */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Kelola Playlist & Durasi Tayangan</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
              Geser ikon ⠿ untuk mengubah urutan, klik tombol detik untuk mengubah durasi tampil secara langsung.
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => { setShowModal(true); fetchContents(); }}
          >
            + Tambah Konten
          </button>
        </div>

        <div className="card-body">
          <PlaylistEditor
            items={playlistItems}
            onReorder={handleReorder}
            onRemove={handleRemove}
            onPushItem={handlePushItem}
            onPushAll={handleManualPush}
          />
        </div>
      </div>

      {/* ─── Modal Tambah Konten ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Pilih Konten Media</h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Pilih materi dari perpustakaan untuk ditambahkan ke playlist perangkat ini
                </div>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            <div style={{ maxHeight: 360, overflowY: 'auto', padding: '4px 0' }}>
              {allContents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📁</div>
                  <div className="empty-state-title">Perpustakaan Konten Kosong</div>
                  <div className="empty-state-desc">Buat materi baru terlebih dahulu di menu Konten Media</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {allContents.map((c) => {
                    const isSel = selected.has(c.id);
                    return (
                      <div
                        key={c.id}
                        onClick={() => toggle(c.id)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 12,
                          padding: '10px 14px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
                          border: isSel ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                          background: isSel ? 'var(--secondary)' : '#ffffff',
                          transition: 'all 0.12s ease',
                        }}
                      >
                        <div style={{
                          width: 20, height: 20, borderRadius: 4, flexShrink: 0,
                          border: isSel ? 'none' : '1px solid var(--border)',
                          background: isSel ? 'var(--primary)' : '#ffffff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.7rem', fontWeight: 800, color: '#ffffff',
                        }}>{isSel ? '✓' : ''}</div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.judul}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                            Tipe: {typeLabel(c.tipe)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginRight: 'auto' }}>
                {selected.size} konten dipilih
              </span>
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setSelected(new Set()); }}>
                Batal
              </button>
              <button
                className="btn btn-primary"
                onClick={handleAttach}
                disabled={!selected.size || attaching}
              >
                {attaching ? 'Menambahkan...' : `Tambahkan (${selected.size})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
