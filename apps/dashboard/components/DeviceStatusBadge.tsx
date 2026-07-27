'use client';

interface DeviceStatusBadgeProps {
  status: 'online' | 'offline';
}

export function DeviceStatusBadge({ status }: DeviceStatusBadgeProps) {
  return (
    <span className={`status-badge status-badge-${status}`}>
      <span className="status-dot-container">
        {status === 'online' && <span className="status-dot-pulse" />}
        <span className={`status-dot status-dot-${status}`} />
      </span>
      <span style={{ textTransform: 'capitalize' }}>{status}</span>
    </span>
  );
}

