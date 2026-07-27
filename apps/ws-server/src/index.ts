import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';
import path from 'path';
import type { WSMessageFromClient } from 'shared-types';

import { onDeviceRegister } from './handlers/onDeviceRegister';
import { onDashboardSubscribe } from './handlers/onDashboardSubscribe';
import { onHeartbeat } from './handlers/onHeartbeat';
import { onDisconnect } from './handlers/onDisconnect';
import { internalApiRouter } from './internalApi';
import { supabase } from './supabase';

// Load environment variables from monorepo root first, then local
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const PORT = parseInt(process.env.PORT || '4001', 10);

// ─── Express (Internal HTTP API) ──────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Internal API routes (untuk terima push dari Next.js)
app.use(internalApiRouter);

// ─── HTTP + WebSocket Server ──────────────────────────────────
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on('connection', (socket: WebSocket) => {
  console.log(`[WS] New connection established`);

  socket.on('message', async (raw: Buffer | string) => {
    try {
      const data = JSON.parse(raw.toString()) as WSMessageFromClient;

      switch (data.type) {
        case 'register':
          await onDeviceRegister(socket, data);
          break;

        case 'subscribe_dashboard':
          onDashboardSubscribe(socket);
          break;

        case 'heartbeat':
          await onHeartbeat(data);
          break;

        default:
          console.warn(`[WS] Unknown message type:`, data);
          socket.send(JSON.stringify({
            type: 'error',
            message: `Unknown message type: ${(data as { type: string }).type}`,
          }));
      }
    } catch (err) {
      console.error('[WS] Failed to parse message:', err);
      socket.send(JSON.stringify({
        type: 'error',
        message: 'Invalid JSON message',
      }));
    }
  });

  socket.on('close', async () => {
    await onDisconnect(socket);
  });

  socket.on('error', async (error) => {
    console.error('[WS] Socket error:', error.message);
    await onDisconnect(socket);
  });
});

// ─── Start Server ─────────────────────────────────────────────
server.listen(PORT, async () => {
  try {
    // Reset any stale online device statuses in DB to offline on startup
    await supabase.from('devices').update({ status: 'offline' }).neq('status', 'offline');
  } catch (err) {
    console.error('[WS] Failed to sync initial device status to DB:', err);
  }

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║     Signage Control Panel — WebSocket Server    ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  WebSocket:   ws://localhost:${PORT}                ║`);
  console.log(`║  Dashboard:   http://localhost:3000              ║`);
  console.log('║  Status:      ✅ Running                        ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
});
