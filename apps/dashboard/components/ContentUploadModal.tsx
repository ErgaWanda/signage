'use client';

import { useState, useRef } from 'react';
import { showError } from '@/lib/swal';

interface ContentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
}

type ContentType = 'image' | 'video' | 'text';

export function ContentUploadModal({ isOpen, onClose, onSubmit }: ContentUploadModalProps) {
  const [tipe, setTipe] = useState<ContentType>('image');
  const [judul, setJudul] = useState('');
  const [textValue, setTextValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('judul', judul);
      formData.append('tipe', tipe);

      if (tipe === 'image' || tipe === 'video') {
        if (!selectedFile) {
          showError('Pilih File', 'Silakan pilih file gambar/video terlebih dahulu.');
          setSubmitting(false);
          return;
        }
        formData.append('file', selectedFile);
      } else if (tipe === 'text') {
        if (!textValue.trim()) {
          showError('Isi Teks', 'Silakan masukkan teks tayangan terlebih dahulu.');
          setSubmitting(false);
          return;
        }
        formData.append('payload_url', textValue);
      }

      await onSubmit(formData);
      resetForm();
      onClose();
    } catch (err: any) {
      showError('Gagal Mengunggah', err.message || 'Terjadi kesalahan saat mengunggah konten');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setJudul('');
    setTextValue('');
    setSelectedFile(null);
    setTipe('image');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Tambah / Unggah Konten Signage</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Tipe Selector Tabs */}
          <div className="form-group">
            <label className="form-label">Tipe Konten Tayangan</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { type: 'image', label: 'Gambar' },
                { type: 'video', label: 'Video' },
                { type: 'text', label: 'Teks' },
              ].map(({ type, label }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTipe(type as ContentType)}
                  style={{
                    padding: '9px 6px',
                    borderRadius: 'var(--radius-md)',
                    border: tipe === type ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                    background: tipe === type ? 'var(--primary)' : '#ffffff',
                    color: tipe === type ? '#ffffff' : 'var(--muted-foreground)',
                    fontWeight: tipe === type ? 700 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Judul Field */}
          <div className="form-group">
            <label className="form-label">Judul Konten</label>
            <input
              className="form-input"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="misal: Banner Promo Diskon 50%"
              required
              autoFocus
            />
          </div>

          {/* Dynamic input based on type */}
          {(tipe === 'image' || tipe === 'video') && (
            <div className="form-group">
              <label className="form-label">File {tipe === 'image' ? 'Gambar (JPG, PNG, WebP)' : 'Video (MP4, WebM)'}</label>
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                accept={tipe === 'image' ? 'image/*' : 'video/*'}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setSelectedFile(e.target.files[0]);
                  }
                }}
              />
              <div
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  gap: 10, padding: '28px 20px', border: '2px dashed var(--border)', borderRadius: 'var(--radius-lg)',
                  cursor: 'pointer', textAlign: 'center', background: 'var(--secondary)', transition: 'all 0.15s ease'
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <div>
                  {selectedFile ? (
                    <strong style={{ color: 'var(--foreground)' }}>{selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</strong>
                  ) : (
                    <>
                      <strong style={{ color: 'var(--foreground)' }}>Klik untuk memilih file {tipe}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
                        Format {tipe === 'image' ? 'JPG, PNG, WebP' : 'MP4, WebM'} (Maksimal 50 MB)
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {tipe === 'text' && (
            <div className="form-group">
              <label className="form-label">Isi Teks Pengumuman / Running Text</label>
              <textarea
                className="form-textarea"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Tuliskan pesan atau kalimat pengumuman yang ingin ditampilkan..."
                required
              />
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Mengunggah...' : 'Unggah & Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

