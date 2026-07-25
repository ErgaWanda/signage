import WebSocket from 'ws';

import { connectionManager } from '../connectionManager';
import { broadcastToDashboards } from '../broadcast';
import { clearHeartbeatTimer } from '../heartbeat';
import { supabase } from '../supabase';

/**
 * Handle socket disconnection.
 * - Jika device: mark offline, broadcast, cleanup heartbeat
 * - Jika dashboard: remove dari observer list
 */
export async function onDisconnect(socket: WebSocket): Promise<void> {
  // Cek apakah ini device socket
  const deviceId = connectionManager.getDeviceId(socket);

  if (deviceId) {
    console.log(`[Handler] Device disconnected: ${deviceId}`);

    // Clear heartbeat timer
    clearHeartbeatTimer(deviceId);

    // Remove dari connection manager
    connectionManager.removeDevice(deviceId);

    // Update status ke offline di database
    const now = new Date().toISOString();
    await supabase
      .from('devices')
      .update({ status: 'offline', last_seen: now })
      .eq('id', deviceId);

    // Broadcast ke dashboard
    broadcastToDashboards({
      type: 'device_status_changed',
      deviceId,
      status: 'offline',
      last_seen: now,
    });
  } else if (connectionManager.isDashboard(socket)) {
    console.log(`[Handler] Dashboard disconnected`);
    connectionManager.removeDashboard(socket);
  } else {
    console.log(`[Handler] Unknown socket disconnected`);
  }
}
