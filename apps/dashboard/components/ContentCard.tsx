'use client';

import type { Content } from 'shared-types';

interface ContentCardProps {
  content: Content;
  onEdit: (content: Content) => void;
  onDelete: (id: string) => void;
}

function getTypeBadge(tipe: string) {
  switch (tipe) {
    case 'image':
      return { label: 'Gambar', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
    case 'video':
      return { label: 'Video', bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
    case 'text':
      return { label: 'Teks', bg: '#f3e8ff', color: '#6b21a8', border: '#e9d5ff' };
    default:
      return { label: tipe, bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' };
  }
}

export function ContentCard({ content, onEdit, onDelete }: ContentCardProps) {
  const isImage = content.tipe === 'image';
  const isVideo = content.tipe === 'video';
  const badge = getTypeBadge(content.tipe);

  return (
    <div className="content-card">
      {/* Thumbnail preview */}
      <div className="content-card-thumb" style={{ position: 'relative', height: 170, background: '#0f172a' }}>
        {isImage && content.payload_url ? (
          <img src={content.payload_url} alt={content.judul} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : isVideo && content.payload_url ? (
          <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <video src={content.payload_url} muted preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{
              position: 'absolute', width: 44, height: 44, borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff'
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
          </div>
        ) : (
          <div style={{
            width: '100%', height: '100%', padding: 20, background: 'linear-gradient(135deg, #1e293b, #0f172a)',
            color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.95rem', fontWeight: 600, textAlign: 'center', lineHeight: 1.4
          }}>
            "{content.payload_url || 'Pengumuman Teks'}"
          </div>
        )}

        <div style={{
          position: 'absolute', top: 10, right: 10,
          background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`,
          padding: '3px 8px', borderRadius: 'var(--radius-full)', fontSize: '0.7rem', fontWeight: 700
        }}>
          {badge.label}
        </div>
      </div>

      {/* Card body */}
      <div className="content-card-body">
        <div className="content-card-title">{content.judul}</div>

        <div className="content-card-meta">
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
            Dibuat: {content.created_at ? new Date(content.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Baru'}
          </span>
        </div>
      </div>

      {/* Action buttons footer */}
      <div className="content-card-actions">
        <button
          className="btn btn-secondary btn-sm"
          style={{ flex: 1 }}
          onClick={() => onEdit(content)}
        >
          Edit
        </button>

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onDelete(content.id)}
          title="Hapus Konten"
          style={{ color: '#ef4444' }}
        >
          Hapus
        </button>
      </div>
    </div>
  );
}

