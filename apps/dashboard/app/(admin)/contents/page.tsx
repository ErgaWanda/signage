'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Content } from 'shared-types';
import { ContentCard } from '@/components/ContentCard';
import { ContentUploadModal } from '@/components/ContentUploadModal';
import { confirmDelete, showError, showSuccess } from '@/lib/swal';

export default function ContentsPage() {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'other'>('all');

  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [editJudul, setEditJudul] = useState('');
  const [editPayloadUrl, setEditPayloadUrl] = useState('');

  const fetchContents = useCallback(async () => {
    try {
      const res = await fetch('/api/contents');
      const data = await res.json();
      if (data.success) {
        setContents(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch contents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContents();
  }, [fetchContents]);

  const handleUpload = async (formData: FormData) => {
    const res = await fetch('/api/contents', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Upload failed');
    }

    showSuccess('Konten Berhasil Diunggah!');
    fetchContents();
  };

  const handleEdit = (content: Content) => {
    setEditingContent(content);
    setEditJudul(content.judul);
    setEditPayloadUrl(content.payload_url);
  };

  const handleEditSubmit = async () => {
    if (!editingContent) return;
    try {
      await fetch(`/api/contents/${editingContent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judul: editJudul, payload_url: editPayloadUrl }),
      });
      setEditingContent(null);
      showSuccess('Konten Berhasil Diperbarui!');
      fetchContents();
    } catch {
      showError('Gagal Memperbarui Konten');
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = await confirmDelete('Hapus Konten Media?', 'Konten ini akan dihapus permanen dari perpustakaan.');
    if (!confirmed) return;

    try {
      await fetch(`/api/contents/${id}`, { method: 'DELETE' });
      showSuccess('Konten Berhasil Dihapus!');
      fetchContents();
    } catch {
      showError('Gagal Menghapus Konten');
    }
  };

  // Stats calculation
  const totalContents = contents.length;
  const imageCount = contents.filter(c => c.tipe === 'image').length;
  const videoCount = contents.filter(c => c.tipe === 'video').length;
  const otherCount = totalContents - imageCount - videoCount;

  // Filtered content list
  const filteredContents = useMemo(() => {
    return contents.filter((c) => {
      const matchSearch = c.judul.toLowerCase().includes(search.toLowerCase());
      let matchType = true;
      if (typeFilter === 'image') matchType = c.tipe === 'image';
      else if (typeFilter === 'video') matchType = c.tipe === 'video';
      else if (typeFilter === 'other') matchType = c.tipe === 'text';

      return matchSearch && matchType;
    });
  }, [contents, search, typeFilter]);

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, letterSpacing: '-0.02em' }}>Konten Media</h1>
          <div style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
            Perpustakaan materi tayangan (gambar, video, dan teks) untuk signage
          </div>
        </div>

        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)} style={{ gap: 6 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Tambah Konten Media
        </button>
      </div>

      {/* 4 Stat Cards Grid */}
      <div className="stat-cards-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Materi Media</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          </div>
          <div className="stat-card-value">{totalContents} File</div>
          <div className="stat-card-subtext">Tersimpan di storage</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Gambar (Photos)</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </div>
          <div className="stat-card-value" style={{ color: '#2563eb' }}>{imageCount} Items</div>
          <div className="stat-card-subtext">Format JPG, PNG, WebP</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Video Tayangan</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
          </div>
          <div className="stat-card-value" style={{ color: '#d97706' }}>{videoCount} Items</div>
          <div className="stat-card-subtext">Format MP4, WebM</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Teks Pengumuman</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <div className="stat-card-value" style={{ color: '#7c3aed' }}>{otherCount} Items</div>
          <div className="stat-card-subtext">Running text & pengumuman</div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 240, maxWidth: 400, position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Cari judul konten..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ fontSize: '0.82rem', paddingLeft: 34 }}
            />
            <svg
              width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }}
            >
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', fontWeight: 500, marginRight: 4 }}>Filter Tipe:</span>
            <button
              type="button"
              className={`btn btn-sm ${typeFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTypeFilter('all')}
            >
              Semua ({totalContents})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${typeFilter === 'image' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTypeFilter('image')}
            >
              Gambar ({imageCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${typeFilter === 'video' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTypeFilter('video')}
            >
              Video ({videoCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${typeFilter === 'other' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTypeFilter('other')}
            >
              Teks ({otherCount})
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      ) : filteredContents.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">Tidak ada konten ditemukan</div>
            <div className="empty-state-desc">
              {search ? `Tidak ada konten yang cocok dengan "${search}"` : 'Belum ada konten media.'}
            </div>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowUploadModal(true)}>
              + Tambah Konten Pertama
            </button>
          </div>
        </div>
      ) : (
        <div className="content-grid animate-fade-in">
          {filteredContents.map((content) => (
            <ContentCard
              key={content.id}
              content={content}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <ContentUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSubmit={handleUpload}
      />

      {/* Edit Modal */}
      {editingContent && (
        <div className="modal-overlay" onClick={() => setEditingContent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Detail Konten</h3>
              <button className="modal-close" onClick={() => setEditingContent(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Judul Konten</label>
              <input
                className="form-input"
                value={editJudul}
                onChange={(e) => setEditJudul(e.target.value)}
              />
            </div>
            {editingContent.tipe === 'text' && (
              <div className="form-group">
                <label className="form-label">Teks Tayangan</label>
                <textarea
                  className="form-textarea"
                  value={editPayloadUrl}
                  onChange={(e) => setEditPayloadUrl(e.target.value)}
                />
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingContent(null)}>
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
