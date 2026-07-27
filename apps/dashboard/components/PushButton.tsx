'use client';

import { useState } from 'react';
import { showError, showSuccess } from '@/lib/swal';

interface PushButtonProps {
  deviceId: string;
  contentId?: string;
  playlist?: boolean;
  label?: string;
  className?: string;
  onSuccess?: () => void;
}

export function PushButton({
  deviceId,
  contentId,
  playlist = false,
  label = '🚀 Push',
  className = 'btn btn-primary',
  onSuccess,
}: PushButtonProps) {
  const [loading, setLoading] = useState(false);

  const handlePush = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/devices/${deviceId}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_id: contentId,
          playlist,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        showSuccess('Pesan Pushed!', 'Tayangan berhasil dikirim ke perangkat.');
        onSuccess?.();
      } else {
        showError('Gagal Push', data.error || 'Terjadi kesalahan saat memicu push.');
      }
    } catch {
      showError('Gagal Push', 'Terjadi kesalahan koneksi jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      className={className}
      onClick={handlePush}
      disabled={loading}
    >
      {loading ? '⏳ Push...' : label}
    </button>
  );
}
