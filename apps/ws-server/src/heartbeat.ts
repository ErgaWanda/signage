import { connectionManager } from './connectionManager';
import { broadcastToDashboards } from './broadcast';
import { supabase } from './supabase';

const HEARTBEAT_TIMEOUT_MS = 30_000; // 30 seconds — mark offline if no heartbeat

// Map device_id -> timeout timer
const heartbeatTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

/**
 * Start or reset the heartbeat timer for a device.
 * If no heartbeat received within HEARTBEAT_TIMEOUT_MS, mark device offline.
 */
export function startHeartbeatTimer(deviceId: string): void {
  // Clear existing timer
  clearHeartbeatTimer(deviceId);

  const timer = setTimeout(async () => {
    console.log(`[Heartbeat] Timeout for device ${deviceId} — marking offline`);

    // Update status di database
    await supabase
      .from('devices')
      .update({ status: 'offline', last_seen: new Date().toISOString() })
      .eq('id', deviceId);

    // Broadcast ke dashboard
    broadcastToDashboards({
      type: 'device_status_changed',
      deviceId,
      status: 'offline',
      last_seen: new Date().toISOString(),
    });

    // Close socket dan hapus dari connection manager
    const socket = connectionManager.getDeviceSocket(deviceId);
    if (socket) {
      try {
        socket.close();
      } catch {
        // Socket mungkin sudah closed
      }
    }
    connectionManager.removeDevice(deviceId);
    heartbeatTimers.delete(deviceId);
  }, HEARTBEAT_TIMEOUT_MS);

  heartbeatTimers.set(deviceId, timer);
}

/**
 * Reset heartbeat timer (dipanggil saat menerima heartbeat message)
 */
export function resetHeartbeatTimer(deviceId: string): void {
  startHeartbeatTimer(deviceId);
}

/**
 * Clear heartbeat timer (dipanggil saat device disconnect atau unregister)
 */
export function clearHeartbeatTimer(deviceId: string): void {
  const timer = heartbeatTimers.get(deviceId);
  if (timer) {
    clearTimeout(timer);
    heartbeatTimers.delete(deviceId);
  }
}
