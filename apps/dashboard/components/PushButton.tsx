'use client';

import { useState } from 'react';

interface PushButtonProps {
  deviceId: string;
  label?: string;
  variant?: 'playlist' | 'content';
  contentId?: string;
}

export function PushButton({ deviceId, label = 'Push Playlist', variant = 'playlist', contentId }: PushButtonProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handlePush = async () => {
    setLoading(true);
    setSuccess(false);

    try {
      const body = variant === 'playlist'
        ? { playlist: true }
        : { content_id: contentId };

      const res = await fetch(`/api/devices/${deviceId}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
      } else {
        const data = await res.json();
        alert(data.error || 'Push failed');
      }
    } catch {
      alert('Failed to push');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      className={`btn ${success ? 'btn-secondary' : 'btn-primary'}`}
      onClick={handlePush}
      disabled={loading}
    >
      {loading ? '⏳ Pushing...' : success ? '✅ Sent!' : `📤 ${label}`}
    </button>
  );
}
