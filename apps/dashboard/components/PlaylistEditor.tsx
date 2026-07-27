'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface PlaylistItem {
  id: string;
  content_id: string;
  urutan: number;
  durasi_detik?: number;
  content?: { id: string; judul: string; tipe: string; payload_url: string };
}

interface PlaylistEditorProps {
  items: PlaylistItem[];
  onReorder: (items: { id: string; urutan: number; durasi_detik?: number }[]) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
  onPushItem: (contentId: string) => Promise<void>;
  onPushAll?: () => Promise<void>;
}

const PRESETS = [5, 10, 15, 30, 60];

function typeLabel(tipe: string) {
  return { image: 'Gambar', video: 'Video', text: 'Teks' }[tipe] ?? tipe;
}

export function PlaylistEditor({ items, onReorder, onRemove, onPushItem, onPushAll }: PlaylistEditorProps) {
  const [local, setLocal] = useState<PlaylistItem[]>(items);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [pushingId, setPushingId] = useState<string | null>(null);
  const [pushingAll, setPushingAll] = useState(false);
  const [bulkVal, setBulkVal] = useState(10);
  const [videoDurations, setVideoDurations] = useState<Record<string, number>>({});
  const dragRef = useRef<PlaylistItem | null>(null);

  useEffect(() => { setLocal(items); }, [items]);

  const hasMultiple = local.length > 1;

  const getItemSec = (it: PlaylistItem) => {
    if (it.content?.tipe === 'video') {
      return videoDurations[it.id] ?? 15;
    }
    return it.durasi_detik || 10;
  };

  const totalSec = local.reduce((s, it) => s + getItemSec(it), 0);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;

  const save = (arr: PlaylistItem[]) => {
    setLocal(arr);
    onReorder(arr.map((it, i) => ({ id: it.id, urutan: i, durasi_detik: it.durasi_detik || 10 })));
  };

  const setAll = (v: number) =>
    save(
      local.map((it) =>
        it.content?.tipe === 'video'
          ? it
          : { ...it, durasi_detik: Math.max(1, Math.min(3600, v)) }
      )
    );

  const setOne = (itemId: string, v: number) =>
    save(local.map((it) => it.id === itemId ? { ...it, durasi_detik: Math.max(1, Math.min(3600, v)) } : it));

  const move = (e: React.MouseEvent, idx: number, dir: 'up' | 'down') => {
    e.preventDefault(); e.stopPropagation();
    const next = dir === 'up' ? idx - 1 : idx + 1;
    if (next < 0 || next >= local.length) return;
    const arr = [...local];
    [arr[idx], arr[next]] = [arr[next], arr[idx]];
    save(arr);
  };

  const onDragStart = useCallback((idx: number) => {
    setDraggedIdx(idx); dragRef.current = local[idx];
  }, [local]);

  const onDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault(); setDragOverIdx(idx);
  }, []);

  const onDrop = useCallback(() => {
    if (draggedIdx !== null && dragOverIdx !== null && draggedIdx !== draggedIdx) {
      const arr = [...local];
      const [rem] = arr.splice(draggedIdx, 1);
      arr.splice(dragOverIdx, 0, rem);
      save(arr);
    }
    setDraggedIdx(null); setDragOverIdx(null); dragRef.current = null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggedIdx, dragOverIdx, local]);

  const push = async (e: React.MouseEvent, cid: string) => {
    e.preventDefault(); e.stopPropagation();
    setPushingId(cid);
    try { await onPushItem(cid); } finally { setPushingId(null); }
  };

  const handlePushAllClick = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!onPushAll) return;
    setPushingAll(true);
    try { await onPushAll(); } finally { setPushingAll(false); }
  };

  const remove = async (e: React.MouseEvent, id: string) => {
    e.preventDefault(); e.stopPropagation();
    setLocal((p) => p.filter((it) => it.id !== id));
    await onRemove(id);
  };

  if (local.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '36px 20px', border: '1px dashed var(--border)', borderRadius: 'var(--radius-lg)' }}>
        <div className="empty-state-icon">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
        </div>
        <div className="empty-state-title">Playlist Masih Kosong</div>
        <div className="empty-state-desc">Klik "+ Tambah Konten" di atas untuk memasukkan materi tayangan ke perangkat ini.</div>
      </div>
    );
  }

  return (
    <div style={{ userSelect: 'none' }}>

      {/* Hidden Video Metadata Detectors */}
      {local.map((it) => (
        it.content?.tipe === 'video' && it.content.payload_url ? (
          <video
            key={`vdetect-${it.id}`}
            src={it.content.payload_url}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const dur = Math.round(e.currentTarget.duration);
              if (dur > 0 && videoDurations[it.id] !== dur) {
                setVideoDurations((prev) => ({ ...prev, [it.id]: dur }));
              }
            }}
            style={{ display: 'none' }}
          />
        ) : null
      ))}

      {/* Summary & Bulk Duration Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12, padding: '14px 18px', marginBottom: 16,
        background: 'var(--secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
      }}>
        {/* Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>Total Konten: </span>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--foreground)' }}>{local.length} Item</span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>Mode Tayangan: </span>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: hasMultiple ? 'var(--foreground)' : '#059669' }}>
              {hasMultiple
                ? `Rotasi (${min > 0 ? `${min}m ` : ''}${sec}s / Siklus)`
                : 'Tampil Kontinu Terus (1 Materi)'}
            </span>
          </div>

          {onPushAll && (
            <button
              type="button"
              onClick={handlePushAllClick}
              disabled={pushingAll}
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 8, padding: '5px 14px', fontSize: '0.78rem', fontWeight: 600, gap: 6 }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              {pushingAll ? 'Pushing Playlist...' : 'Push Semua (Playlist)'}
            </button>
          )}
        </div>

        {/* Bulk Set All */}
        {hasMultiple && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', fontWeight: 500 }}>Durasi Gambar & Teks:</span>
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setBulkVal(p);
                  setAll(p);
                }}
                className={`btn btn-sm ${bulkVal === p ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '3px 8px', fontSize: '0.75rem' }}
              >
                {p}s
              </button>
            ))}

            <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginLeft: 4 }}>
              <input
                type="number" min={1} max={3600} value={bulkVal}
                onChange={(e) => setBulkVal(parseInt(e.target.value, 10) || 10)}
                style={{
                  width: 52, padding: '3px 6px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)', background: '#ffffff',
                  color: 'var(--foreground)', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600,
                }}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setAll(bulkVal);
                }}
                className="btn btn-primary btn-sm"
                style={{ padding: '3px 10px', fontSize: '0.75rem' }}
              >
                Terapkan ke Semua
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Item List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {local.map((item, idx) => {
          const dur = item.durasi_detik || 10;
          const vDur = videoDurations[item.id];
          const isDragging = draggedIdx === idx;
          const isOver = dragOverIdx === idx;

          return (
            <div
              key={item.id}
              onDragOver={(e) => onDragOver(e, idx)}
              onDragLeave={() => setDragOverIdx(null)}
              onDrop={onDrop}
              style={{
                borderRadius: 'var(--radius-md)',
                border: isOver ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                background: isDragging ? 'var(--secondary)' : '#ffffff',
                opacity: isDragging ? 0.5 : 1,
                transition: 'all 0.15s ease',
                boxShadow: 'var(--shadow-subtle)',
                overflow: 'hidden',
              }}
            >
              {/* Main item row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                {/* Drag handle */}
                {hasMultiple && (
                  <span
                    draggable onDragStart={() => onDragStart(idx)} onDragEnd={onDrop}
                    style={{ color: 'var(--muted-foreground)', cursor: 'grab', fontSize: '1.1rem', padding: '0 2px', flexShrink: 0 }}
                    title="Geser untuk ubah urutan"
                  >⠿</span>
                )}

                {/* Move buttons */}
                {hasMultiple && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => move(e, idx, 'up')}
                      disabled={idx === 0}
                      style={{
                        width: 20, height: 16, borderRadius: 4, border: '1px solid var(--border)',
                        background: 'transparent',
                        color: idx === 0 ? 'var(--border)' : 'var(--muted-foreground)',
                        cursor: idx === 0 ? 'not-allowed' : 'pointer', fontSize: '0.6rem',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >▲</button>
                    <button
                      type="button"
                      onClick={(e) => move(e, idx, 'down')}
                      disabled={idx === local.length - 1}
                      style={{
                        width: 20, height: 16, borderRadius: 4, border: '1px solid var(--border)',
                        background: 'transparent',
                        color: idx === local.length - 1 ? 'var(--border)' : 'var(--muted-foreground)',
                        cursor: idx === local.length - 1 ? 'not-allowed' : 'pointer', fontSize: '0.6rem',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >▼</button>
                  </div>
                )}

                {/* Number Badge */}
                <div style={{
                  width: 30, height: 30, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                  background: 'var(--primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '0.8rem', color: '#ffffff',
                }}>{idx + 1}</div>

                {/* Media Thumbnail Badge */}
                <div style={{
                  width: 44, height: 32, borderRadius: 6, overflow: 'hidden',
                  background: 'var(--secondary)', border: '1px solid var(--border)',
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)'
                }}>
                  {item.content?.tipe === 'image' && item.content.payload_url ? (
                    <img src={item.content.payload_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : item.content?.tipe === 'video' ? (
                    <span>🎬</span>
                  ) : (
                    <span>📝</span>
                  )}
                </div>

                {/* Title & Type */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.content?.judul || 'Materi Tanpa Judul'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                    {typeLabel(item.content?.tipe || '')} &nbsp;·&nbsp; {
                      item.content?.tipe === 'video'
                        ? `Durasi Video: ${vDur ? `${vDur} Detik` : 'Menganalisis...'} (Otomatis)`
                        : hasMultiple
                        ? `Durasi: ${dur} Detik`
                        : 'Tampil Kontinu Terus'
                    }
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={(e) => push(e, item.content_id)}
                    disabled={!!pushingId}
                    className="btn btn-secondary btn-sm"
                    style={{ gap: 4 }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                    {pushingId === item.content_id ? 'Pushing...' : 'Push Item'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => remove(e, item.id)}
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#ef4444' }}
                    title="Hapus dari playlist"
                  >
                    Hapus
                  </button>
                </div>
              </div>

              {/* Per-item Duration Presets row */}
              {hasMultiple && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
                  padding: '8px 16px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--secondary)',
                }}>
                  {item.content?.tipe === 'video' ? (
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', fontWeight: 500 }}>
                      <b>Konten Video:</b> Durasi tayang terdeteksi <b>{vDur ? `${vDur} detik` : 'otomatis'}</b> sesuai file video.
                    </span>
                  ) : (
                    <>
                      <span style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', fontWeight: 500 }}>Durasi:</span>
                      {PRESETS.map((p) => {
                        const active = dur === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOne(item.id, p); }}
                            style={{
                              padding: '3px 9px', borderRadius: 'var(--radius-sm)', fontSize: '0.72rem',
                              border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                              background: active ? 'var(--primary)' : '#ffffff',
                              color: active ? '#ffffff' : 'var(--muted-foreground)',
                              cursor: 'pointer', fontWeight: active ? 600 : 400,
                              transition: 'all 0.1s ease',
                            }}
                          >
                            {p}s
                          </button>
                        );
                      })}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 'auto' }}>
                        <input
                          type="number" min={1} max={3600} value={dur}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => { const v = parseInt(e.target.value, 10); if (!isNaN(v)) setOne(item.id, v); }}
                          style={{
                            width: 50, padding: '3px 6px', borderRadius: 'var(--radius-sm)', textAlign: 'center',
                            border: '1px solid var(--border)', background: '#ffffff',
                            color: 'var(--foreground)', fontWeight: 600, fontSize: '0.75rem',
                          }}
                        />
                        <span style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>detik</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

