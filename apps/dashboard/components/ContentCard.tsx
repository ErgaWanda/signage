'use client';

import type { Content } from 'shared-types';

interface ContentCardProps {
  content: Content;
  onEdit: (content: Content) => void;
  onDelete: (id: string) => void;
}

function getTypeIcon(tipe: string): string {
  switch (tipe) {
    case 'image': return '🖼️';
    case 'video': return '🎬';
    case 'url': return '🌐';
    case 'text': return '📝';
    default: return '📄';
  }
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ContentCard({ content, onEdit, onDelete }: ContentCardProps) {
  const renderThumbnail = () => {
    switch (content.tipe) {
      case 'image':
        return <img src={content.payload_url} alt={content.judul} />;
      case 'video':
        return <video src={content.payload_url} muted />;
      default:
        return <span>{getTypeIcon(content.tipe)}</span>;
    }
  };

  return (
    <div className="content-card">
      <div className="content-card-thumb">
        {renderThumbnail()}
      </div>
      <div className="content-card-body">
        <div className="content-card-title">{content.judul}</div>
        <div className="content-card-meta">
          <span className="content-card-type">
            {getTypeIcon(content.tipe)} {content.tipe}
          </span>
          <span className="content-card-date">{formatDate(content.created_at)}</span>
        </div>
      </div>
      <div className="content-card-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(content)}>
          ✏️ Edit
        </button>
        <button
          className="btn btn-ghost btn-sm text-danger"
          onClick={() => onDelete(content.id)}
        >
          🗑️ Delete
        </button>
      </div>
    </div>
  );
}
