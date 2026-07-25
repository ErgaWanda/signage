import WebSocket from 'ws';

import { connectionManager } from '../connectionManager';

/**
 * Handle dashboard subscription message.
 * Tandai socket ini sebagai observer — akan menerima semua broadcast status device.
 */
export function onDashboardSubscribe(socket: WebSocket): void {
  connectionManager.addDashboard(socket);

  socket.send(JSON.stringify({
    type: 'subscribed',
    message: 'Dashboard subscribed to device status updates',
    connectedDevices: connectionManager.getConnectedDeviceIds(),
  }));

  console.log(`[Handler] Dashboard subscribed`);
}
