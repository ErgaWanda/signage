import WebSocket from 'ws';
import type { DeviceStatusChangedMessage } from 'shared-types';

import { connectionManager } from './connectionManager';

/**
 * Broadcast a message to all connected dashboard sockets
 */
export function broadcastToDashboards(message: DeviceStatusChangedMessage): void {
  const dashboards = connectionManager.getDashboardSockets();
  const payload = JSON.stringify(message);

  let sent = 0;
  for (const socket of dashboards) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(payload);
      sent++;
    }
  }

  console.log(`[Broadcast] Sent to ${sent}/${dashboards.size} dashboards: ${message.type} (device: ${message.deviceId}, status: ${message.status})`);
}
