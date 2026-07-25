'use client';

import { useState, useCallback, useRef } from 'react';

interface PlaylistItem {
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

interface PlaylistEditorProps {
  items: PlaylistItem[];
  onReorder: (items: { id: string; urutan: number }[]) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
  onPushItem: (contentId: string) => Promise<void>;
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

export function PlaylistEditor({ items, onReorder, onRemove, onPushItem }: PlaylistEditorProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [pushingId, setPushingId] = useState<string | null>(null);
  const draggedItem = useRef<PlaylistItem | null>(null);

  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
    draggedItem.current = items[index];
  }, [items]);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  }, []);

  const handleDragEnd = useCallback(async () => {
    if (draggedIndex !== null && dragOverIndex !== null && draggedIndex !== dragOverIndex) {
      const newItems = [...items];
      const [removed] = newItems.splice(draggedIndex, 1);
      newItems.splice(dragOverIndex, 0, removed);

      // Update urutan
      const reordered = newItems.map((item, index) => ({
        id: item.id,
        urutan: index,
      }));

      await onReorder(reordered);
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
    draggedItem.current = null;
  }, [draggedIndex, dragOverIndex, items, onReorder]);

  const handlePush = async (contentId: string) => {
    setPushingId(contentId);
    try {
      await onPushItem(contentId);
    } finally {
      setPushingId(null);
    }
  };

  if (items.length === 0) {
    return (
      <div className="playlist-empty">
        <div className="playlist-empty-icon">📋</div>
        <div>No content in playlist</div>
        <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
          Attach content from the library to build this device&apos;s playlist
        </div>
      </div>
    );
  }

  return (
    <div className="playlist-container">
      {items.map((item, index) => (
        <div
          key={item.id}
          className={`playlist-item ${draggedIndex === index ? 'dragging' : ''} ${dragOverIndex === index ? 'drag-over' : ''}`}
          draggable
          onDragStart={() => handleDragStart(index)}
          onDragOver={(e) => handleDragOver(e, index)}
          onDragEnd={handleDragEnd}
          onDragLeave={() => setDragOverIndex(null)}
        >
          <span className="playlist-item-drag">⠿</span>
          <span className="playlist-item-order">{index + 1}</span>
          <div className="playlist-item-info">
            <div className="playlist-item-title">
              {item.content?.judul || 'Unknown Content'}
            </div>
            <div className="playlist-item-type">
              {getTypeIcon(item.content?.tipe || '')} {item.content?.tipe || 'unknown'}
            </div>
          </div>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handlePush(item.content_id)}
            disabled={pushingId === item.content_id}
            title="Push to device now"
          >
            {pushingId === item.content_id ? '⏳' : '📤'} Push
          </button>
          <button
            className="btn btn-sm btn-ghost text-danger"
            onClick={() => onRemove(item.id)}
            title="Remove from playlist"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
