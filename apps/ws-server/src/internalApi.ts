import { Router, Request, Response } from 'express';
import WebSocket from 'ws';
import type { InternalPushRequest, ContentPushMessage, PlaylistPushMessage } from 'shared-types';

import { connectionManager } from './connectionManager';

const router = Router();

/**
 * POST /internal/push
 * Endpoint internal dipanggil oleh Next.js API route untuk meneruskan push command ke device via WebSocket.
 *
 * Body: InternalPushRequest
 * - deviceId: target device
 * - content?: single content to push
 * - playlistItems?: array of playlist items to push
 */
router.post('/internal/push', (req: Request, res: Response) => {
  const { deviceId, content, playlistItems } = req.body as InternalPushRequest;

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
      res.status(400).json({ success: false, error: 'Either content or playlistItems is required' });
      return;
    }

    res.json({ success: true, message: 'Push command sent to device' });
  } catch (error) {
    console.error(`[InternalAPI] Error pushing to device ${deviceId}:`, error);
    res.status(500).json({ success: false, error: 'Failed to send push command' });
  }
});

export { router as internalApiRouter };
