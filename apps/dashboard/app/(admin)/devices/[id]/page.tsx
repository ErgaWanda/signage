'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import type { Device, Content } from 'shared-types';
import { useWsClient } from '@/lib/ws-client';
import { DeviceStatusBadge } from '@/components/DeviceStatusBadge';
import { PlaylistEditor } from '@/components/PlaylistEditor';
import { PushButton } from '@/components/PushButton';

interface PlaylistItemData {
  id: string;
  content_id: string;
  urutan: number;
  content?: {
    id: string;
    judul: string;
    tipe: string;
    payload_url: string;
  };
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function DeviceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [device, setDevice] = useState<Device | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItemData[]>([]);
  const [allContents, setAllContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [selectedContentIds, setSelectedContentIds] = useState<Set<string>>(new Set());
  const [attaching, setAttaching] = useState(false);

  const { deviceStatuses } = useWsClient();

  const fetchDevice = useCallback(async () => {
    try {
      const res = await fetch(`/api/devices/${id}`);
      const data = await res.json();
      if (data.success) {
        setDevice(data.data);
      } else {
        router.push('/devices');
      }
    } catch {
      router.push('/devices');
    }
  }, [id, router]);

  const fetchPlaylist = useCallback(async () => {
    try {
      const res = await fetch(`/api/playlists/${id}`);
      const data = await res.json();
      if (data.success) {
        setPlaylistItems(data.data.items);
      }
    } catch (err) {
      console.error('Failed to fetch playlist:', err);
    }
  }, [id]);

  const fetchContents = useCallback(async () => {
    try {
      const res = await fetch('/api/contents');
      const data = await res.json();
      if (data.success) {
        setAllContents(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch contents:', err);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchDevice(), fetchPlaylist(), fetchContents()]).then(() => {
      setLoading(false);
    });
  }, [fetchDevice, fetchPlaylist, fetchContents]);

  const getDeviceStatus = (): 'online' | 'offline' => {
    if (!device) return 'offline';
    const wsStatus = deviceStatuses.get(device.id);
    return wsStatus ? wsStatus.status : device.status;
  };

  const getLastSeen = (): string | null => {
    if (!device) return null;
    const wsStatus = deviceStatuses.get(device.id);
    return wsStatus ? wsStatus.last_seen : device.last_seen;
  };

  const handleReorder = async (items: { id: string; urutan: number }[]) => {
    try {
      await fetch(`/api/playlists/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      fetchPlaylist();
    } catch {
      alert('Failed to reorder');
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await fetch(`/api/playlists/${id}?itemId=${itemId}`, {
        method: 'DELETE',
      });
      fetchPlaylist();
    } catch {
      alert('Failed to remove item');
    }
  };

  const handlePushItem = async (contentId: string) => {
    try {
      const res = await fetch(`/api/devices/${id}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content_id: contentId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Push failed');
      }
    } catch {
      alert('Failed to push');
    }
  };

  const handleAttachContent = async () => {
    if (selectedContentIds.size === 0) return;
    setAttaching(true);

    try {
      const promises = Array.from(selectedContentIds).map((contentId) =>
        fetch(`/api/playlists/${id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content_id: contentId }),
        })
      );
      await Promise.all(promises);
      setShowAttachModal(false);
      setSelectedContentIds(new Set());
      fetchPlaylist();
    } catch {
      alert('Failed to attach content');
    } finally {
      setAttaching(false);
    }
  };

  const toggleContentSelection = (contentId: string) => {
    setSelectedContentIds((prev) => {
      const next = new Set(prev);
      if (next.has(contentId)) {
        next.delete(contentId);
      } else {
        next.add(contentId);
      }
      return next;
    });
  };

  const getTypeIcon = (tipe: string) => {
    switch (tipe) {
      case 'image': return '🖼️';
      case 'video': return '🎬';
      case 'url': return '🌐';
      case 'text': return '📝';
      default: return '📄';
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (!device) return null;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>
            <span className="page-header-icon">📺</span>
            {device.nama}
          </h1>
          <div className="page-subtitle">
            Device detail — manage playlist and push content
          </div>
        </div>
        <button className="btn btn-secondary" onClick={() => router.push('/devices')}>
          ← Back to Devices
        </button>
      </div>

      {/* Device Info Cards */}
      <div className="device-info-grid animate-fade-in">
        <div className="device-info-card">
          <div className="device-info-label">Name</div>
          <div className="device-info-value">{device.nama}</div>
        </div>
        <div className="device-info-card">
          <div className="device-info-label">Location</div>
          <div className="device-info-value">{device.lokasi}</div>
        </div>
        <div className="device-info-card">
          <div className="device-info-label">Status</div>
          <div className="device-info-value">
            <DeviceStatusBadge status={getDeviceStatus()} />
          </div>
        </div>
        <div className="device-info-card">
          <div className="device-info-label">Last Seen</div>
          <div className="device-info-value">{formatRelativeTime(getLastSeen())}</div>
        </div>
        <div className="device-info-card">
          <div className="device-info-label">Device ID</div>
          <div className="device-info-value" style={{ fontSize: '0.7rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {device.id}
          </div>
        </div>
      </div>

      {/* Playlist Section */}
      <div className="glass-card animate-slide-up">
        <div className="card-header">
          <h2 className="card-title">📋 Playlist</h2>
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" onClick={() => { setShowAttachModal(true); fetchContents(); }}>
              ➕ Attach Content
            </button>
            <PushButton deviceId={id} label="Push Playlist" variant="playlist" />
          </div>
        </div>

        <PlaylistEditor
          items={playlistItems}
          onReorder={handleReorder}
          onRemove={handleRemoveItem}
          onPushItem={handlePushItem}
        />
      </div>

      {/* Attach Content Modal */}
      {showAttachModal && (
        <div className="modal-overlay" onClick={() => setShowAttachModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3 className="modal-title">Attach Content to Playlist</h3>
              <button className="modal-close" onClick={() => setShowAttachModal(false)}>×</button>
            </div>

            {allContents.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <div className="empty-state-icon">📁</div>
                <div className="empty-state-title">No content available</div>
                <div className="empty-state-desc">
                  Create content first in the Contents page
                </div>
              </div>
            ) : (
              <div className="content-selector">
                {allContents.map((content) => (
                  <div
                    key={content.id}
                    className={`content-selector-item ${selectedContentIds.has(content.id) ? 'selected' : ''}`}
                    onClick={() => toggleContentSelection(content.id)}
                  >
                    <span className="content-selector-icon">{getTypeIcon(content.tipe)}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="truncate" style={{ fontWeight: 500, fontSize: '0.85rem' }}>{content.judul}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{content.tipe}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-footer">
              <span className="text-muted" style={{ fontSize: '0.8rem', marginRight: 'auto' }}>
                {selectedContentIds.size} selected
              </span>
              <button className="btn btn-secondary" onClick={() => setShowAttachModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleAttachContent}
                disabled={selectedContentIds.size === 0 || attaching}
              >
                {attaching ? '⏳ Attaching...' : `✅ Attach (${selectedContentIds.size})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
