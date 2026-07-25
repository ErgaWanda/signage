'use client';

import { useState, useRef } from 'react';

interface ContentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
}

export function ContentUploadModal({ isOpen, onClose, onSubmit }: ContentUploadModalProps) {
  const [judul, setJudul] = useState('');
  const [tipe, setTipe] = useState<'image' | 'video' | 'url' | 'text'>('image');
  const [file, setFile] = useState<File | null>(null);
  const [urlValue, setUrlValue] = useState('');
  const [textValue, setTextValue] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!judul.trim()) return alert('Title is required');

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('judul', judul);
      formData.append('tipe', tipe);

      if (tipe === 'image' || tipe === 'video') {
        if (!file) return alert('Please select a file');
        formData.append('file', file);
      } else if (tipe === 'url') {
        if (!urlValue.trim()) return alert('URL is required');
        formData.append('payload_url', urlValue);
      } else if (tipe === 'text') {
        if (!textValue.trim()) return alert('Text content is required');
        formData.append('payload_url', textValue);
      }

      await onSubmit(formData);

      // Reset form
      setJudul('');
      setTipe('image');
      setFile(null);
      setUrlValue('');
      setTextValue('');
      onClose();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to create content');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Add New Content</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="form-group">
          <label className="form-label">Title</label>
          <input
            className="form-input"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="e.g., Summer Promo Banner"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Content Type</label>
          <select
            className="form-select"
            value={tipe}
            onChange={(e) => setTipe(e.target.value as 'image' | 'video' | 'url' | 'text')}
          >
            <option value="image">🖼️ Image</option>
            <option value="video">🎬 Video</option>
            <option value="url">🌐 URL / Webpage</option>
            <option value="text">📝 Text</option>
          </select>
        </div>

        {(tipe === 'image' || tipe === 'video') && (
          <div className="form-group">
            <label className="form-label">Upload File</label>
            <input
              ref={fileInputRef}
              type="file"
              className="form-file-input"
              accept={tipe === 'image' ? 'image/*' : 'video/*'}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className={`form-file-label ${file ? 'has-file' : ''}`}
            >
              {file ? (
                <>✅ {file.name}</>
              ) : (
                <>📁 Click to select {tipe} file</>
              )}
            </label>
          </div>
        )}

        {tipe === 'url' && (
          <div className="form-group">
            <label className="form-label">URL</label>
            <input
              className="form-input"
              type="url"
              value={urlValue}
              onChange={(e) => setUrlValue(e.target.value)}
              placeholder="https://example.com"
            />
          </div>
        )}

        {tipe === 'text' && (
          <div className="form-group">
            <label className="form-label">Text Content</label>
            <textarea
              className="form-textarea"
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder="Enter your text content here..."
            />
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? '⏳ Uploading...' : '✅ Create Content'}
          </button>
        </div>
      </div>
    </div>
  );
}
