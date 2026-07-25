'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Content } from 'shared-types';
import { ContentCard } from '@/components/ContentCard';
import { ContentUploadModal } from '@/components/ContentUploadModal';

export default function ContentsPage() {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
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
      fetchContents();
    } catch {
      alert('Failed to update content');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;
    try {
      await fetch(`/api/contents/${id}`, { method: 'DELETE' });
      fetchContents();
    } catch {
      alert('Failed to delete content');
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>
            <span className="page-header-icon">📁</span>
            Content Library
          </h1>
          <div className="page-subtitle">
            Manage images, videos, URLs, and text content for your signage displays
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          ➕ Add Content
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      ) : contents.length === 0 ? (
        <div className="glass-card">
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-title">No content yet</div>
            <div className="empty-state-desc">
              Upload images, videos, or add URLs and text to build your content library.
            </div>
          </div>
        </div>
      ) : (
        <div className="content-grid animate-fade-in">
          {contents.map((content) => (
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
              <h3 className="modal-title">Edit Content</h3>
              <button className="modal-close" onClick={() => setEditingContent(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                className="form-input"
                value={editJudul}
                onChange={(e) => setEditJudul(e.target.value)}
              />
            </div>
            {(editingContent.tipe === 'url' || editingContent.tipe === 'text') && (
              <div className="form-group">
                <label className="form-label">
                  {editingContent.tipe === 'url' ? 'URL' : 'Text Content'}
                </label>
                {editingContent.tipe === 'url' ? (
                  <input
                    className="form-input"
                    value={editPayloadUrl}
                    onChange={(e) => setEditPayloadUrl(e.target.value)}
                  />
                ) : (
                  <textarea
                    className="form-textarea"
                    value={editPayloadUrl}
                    onChange={(e) => setEditPayloadUrl(e.target.value)}
                  />
                )}
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingContent(null)}>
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
