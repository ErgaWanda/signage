interface ConnectionStatusIndicatorProps {
  status: 'connected' | 'reconnecting' | 'disconnected';
  retryCount?: number;
}

/**
 * ConnectionStatusIndicator — small colored dot indicator.
 * Green = connected, Yellow = reconnecting, Red = disconnected.
 * Shown for demo/debug purposes on the device screen.
 */
export function ConnectionStatusIndicator({ status, retryCount = 0 }: ConnectionStatusIndicatorProps) {
  const getColor = () => {
    switch (status) {
      case 'connected': return '#22c55e';
      case 'reconnecting': return '#f59e0b';
      case 'disconnected': return '#ef4444';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'connected': return 'Connected';
      case 'reconnecting': return `Reconnecting${retryCount > 0 ? ` (#${retryCount})` : '...'}`;
      case 'disconnected': return 'Disconnected';
    }
  };

  return (
    <div className="connection-indicator">
      <span
        className="connection-dot"
        style={{ backgroundColor: getColor() }}
      />
      <span className="connection-label">{getLabel()}</span>
    </div>
  );
}
