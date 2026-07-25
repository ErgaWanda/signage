'use client';

interface DeviceStatusBadgeProps {
  status: 'online' | 'offline';
}

export function DeviceStatusBadge({ status }: DeviceStatusBadgeProps) {
  return (
    <span className={`status-badge status-badge-${status}`}>
      <span className={`status-dot status-dot-${status}`} />
      {status}
    </span>
  );
}
