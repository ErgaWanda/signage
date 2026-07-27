import WebSocket from 'ws';
import type { RegisterMessage } from 'shared-types';

import { connectionManager } from '../connectionManager';
import { broadcastToDashboards } from '../broadcast';
import { startHeartbeatTimer } from '../heartbeat';
import { supabase } from '../supabase';

/**
 * Handle device registration message.
 * - Simpan mapping deviceId -> socket
 * - Update status device ke 'online' di database
 * - Broadcast perubahan status ke semua dashboard
 * - Mulai heartbeat timer
 */
export async function onDeviceRegister(
  socket: WebSocket,
  message: RegisterMessage
): Promise<void> {
  const { deviceId } = message;

  console.log(`[Handler] Device registering: ${deviceId}`);

  // Check if device is blocked due to recent admin disconnect
  if (connectionManager.isDeviceBlocked(deviceId)) {
    console.warn(`[Handler] Rejecting registration for blocked device: ${deviceId}`);
    socket.send(JSON.stringify({
      type: 'error',
      message: `Device ${deviceId} was disconnected by admin.`,
    }));
    try { socket.close(); } catch {}
    return;
  }

  // Validasi: cek apakah device exists di database
  const { data: device, error } = await supabase
    .from('devices')
    .select('id')
    .eq('id', deviceId)
    .single();

  if (error || !device) {
    console.warn(`[Handler] Device not found in database: ${deviceId}`);
    socket.send(JSON.stringify({
      type: 'error',
      message: `Device ${deviceId} not found in database`,
    }));
    return;
  }

  // Register di connection manager
  connectionManager.registerDevice(deviceId, socket);

  // Update status ke online di database
  const now = new Date().toISOString();
  await supabase
    .from('devices')
    .update({ status: 'online', last_seen: now })
    .eq('id', deviceId);

  // Broadcast ke semua dashboard
  broadcastToDashboards({
    type: 'device_status_changed',
    deviceId,
    status: 'online',
    last_seen: now,
  });

  // Mulai heartbeat timer
  startHeartbeatTimer(deviceId);

  // Kirim konfirmasi ke device
  socket.send(JSON.stringify({
    type: 'registered',
    deviceId,
    message: 'Device registered successfully',
  }));

  console.log(`[Handler] Device registered successfully: ${deviceId}`);

  // Auto-send assigned playlist to device on register if exists (Tanpa perlu restart TV)
  try {
    const { data: playlist } = await supabase
      .from('playlists')
      .select('id')
      .eq('device_id', deviceId)
      .single();

    if (playlist) {
      const { data: items } = await supabase
        .from('playlist_items')
        .select('*, content:contents(*)')
        .eq('playlist_id', playlist.id)
        .order('urutan', { ascending: true });

      if (items && items.length > 0) {
        const playlistItems = items.map((item: any) => ({
          id: item.content.id,
          tipe: item.content.tipe,
          payload_url: item.content.payload_url,
          judul: item.content.judul,
          urutan: item.urutan,
          durasi_detik: item.durasi_detik || 10,
        }));

        socket.send(JSON.stringify({
          type: 'playlist_push',
          deviceId,
          playlistItems,
        }));
        console.log(`[Handler] Auto-pushed initial playlist (${playlistItems.length} items) to device ${deviceId}`);
      }
    }
  } catch (err) {
    console.error('[Handler] Failed to auto-send initial playlist on register:', err);
  }
}
