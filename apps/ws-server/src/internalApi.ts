import { Router, Request, Response } from 'express';
import WebSocket from 'ws';
import type { InternalPushRequest, ContentPushMessage, PlaylistPushMessage } from 'shared-types';

import { connectionManager } from './connectionManager';
import { broadcastToDashboards } from './broadcast';
import { clearHeartbeatTimer } from './heartbeat';
import { supabase } from './supabase';

const router = Router();

/**
 * POST /internal/push
 * Endpoint internal dipanggil oleh Next.js API route untuk meneruskan push/disconnect command ke device via WebSocket.
 */
router.post('/internal/push', (req: Request, res: Response) => {
  const { deviceId, content, playlistItems, disconnect } = req.body as InternalPushRequest & { disconnect?: boolean };

  if (!deviceId) {
    res.status(400).json({ success: false, error: 'deviceId is required' });
    return;
  }

  const socket = connectionManager.getDeviceSocket(deviceId);

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    res.status(404).json({
      success: false,
      error: `Device ${deviceId} is not connected`,
    });
    return;
  }

  try {
    if (disconnect) {
      // 1. Block device from re-registering for 15 seconds to prevent race conditions
      connectionManager.blockDevice(deviceId, 15000);

      // 2. Clear heartbeat timer for this device
      clearHeartbeatTimer(deviceId);

      // 3. Update database status to offline immediately
      supabase
        .from('devices')
        .update({ status: 'offline', last_seen: new Date().toISOString() })
        .eq('id', deviceId)
        .then(() => {});

      // 4. Broadcast status offline to dashboards
      broadcastToDashboards({
        type: 'device_status_changed',
        deviceId,
        status: 'offline',
        last_seen: new Date().toISOString(),
      });

      // 5. Send disconnect command to device client
      socket.send(JSON.stringify({ type: 'disconnect', message: 'Disconnected by Admin' }));

      // 6. Cleanly close socket & unregister from connection manager
      setTimeout(() => {
        try {
          socket.onclose = null;
          socket.onerror = null;
          socket.close();
        } catch {}
        connectionManager.removeDevice(deviceId);
      }, 50);

      console.log(`[InternalAPI] Disconnect command sent to device ${deviceId}`);
      res.json({ success: true, message: 'Device disconnected successfully' });
      return;
    }

    if (content) {
      // Push single content
      const message: ContentPushMessage = {
        type: 'content_push',
        content,
      };
      socket.send(JSON.stringify(message));
      console.log(`[InternalAPI] Pushed content "${content.judul}" to device ${deviceId}`);
    } else if (playlistItems) {
      // Push entire playlist
      const message: PlaylistPushMessage = {
        type: 'playlist_push',
        items: playlistItems,
      };
      socket.send(JSON.stringify(message));
      console.log(`[InternalAPI] Pushed playlist (${playlistItems.length} items) to device ${deviceId}`);
    } else {
      res.status(400).json({ success: false, error: 'Either content, playlistItems, or disconnect is required' });
      return;
    }

    res.json({ success: true, message: 'Push command sent to device' });
  } catch (error) {
    console.error(`[InternalAPI] Error pushing to device ${deviceId}:`, error);
    res.status(500).json({ success: false, error: 'Failed to send command to device' });
  }
});

export { router as internalApiRouter };
