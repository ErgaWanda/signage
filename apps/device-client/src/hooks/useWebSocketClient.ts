import { useEffect, useRef, useState, useCallback } from 'react';
import type { ContentPushMessage, PlaylistPushMessage } from 'shared-types';

type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

interface ContentItem {
  id: string;
  tipe: 'image' | 'video' | 'url' | 'text';
  payload_url: string;
  judul: string;
}

interface UseWebSocketClientReturn {
  connectionStatus: ConnectionStatus;
  currentContent: ContentItem | null;
  playlistItems: ContentItem[];
  retryCount: number;
}

const WS_URL = 'ws://localhost:4001';
const HEARTBEAT_INTERVAL_MS = 10_000; // 10 seconds
const MAX_BACKOFF_MS = 30_000; // 30 seconds cap

/**
 * WebSocket client hook for device.
 * Handles: connect, register, heartbeat (10s), exponential backoff reconnection.
 * Formula: delay = min(1000 * 2^n, 30000) ms
 */
export function useWebSocketClient(deviceId: string | null): UseWebSocketClientReturn {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [currentContent, setCurrentContent] = useState<ContentItem | null>(null);
  const [playlistItems, setPlaylistItems] = useState<ContentItem[]>([]);
  const [retryCount, setRetryCount] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const retryCountRef = useRef(0);
  const playlistIndexRef = useRef(0);
  const playlistTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Playlist auto-cycle: switch content every 10s when playing playlist
  const startPlaylistCycle = useCallback((items: ContentItem[]) => {
    if (items.length === 0) return;

    // Show first item
    playlistIndexRef.current = 0;
    setCurrentContent(items[0]);

    if (items.length === 1) return;

    // Cycle through items
    if (playlistTimerRef.current) clearInterval(playlistTimerRef.current);
    playlistTimerRef.current = setInterval(() => {
      playlistIndexRef.current = (playlistIndexRef.current + 1) % items.length;
      setCurrentContent(items[playlistIndexRef.current]);
    }, 10_000); // 10 seconds per slide
  }, []);

  const connect = useCallback(() => {
    if (!deviceId) return;

    setConnectionStatus('reconnecting');

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to server');
        setConnectionStatus('connected');
        retryCountRef.current = 0;
        setRetryCount(0);

        // Send register message
        ws.send(JSON.stringify({
          type: 'register',
          deviceId,
        }));

        // Start heartbeat
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
        }
        heartbeatIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: 'heartbeat',
              deviceId,
            }));
          }
        }, HEARTBEAT_INTERVAL_MS);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case 'content_push': {
              const msg = data as ContentPushMessage;
              // Stop playlist cycle if running
              if (playlistTimerRef.current) {
                clearInterval(playlistTimerRef.current);
              }
              setCurrentContent({
                id: msg.content.id,
                tipe: msg.content.tipe,
                payload_url: msg.content.payload_url,
                judul: msg.content.judul,
              });
              console.log(`[WS] Content pushed: ${msg.content.judul}`);
              break;
            }

            case 'playlist_push': {
              const msg = data as PlaylistPushMessage;
              const items = msg.items
                .sort((a, b) => a.urutan - b.urutan)
                .map((item) => ({
                  id: item.id,
                  tipe: item.tipe as ContentItem['tipe'],
                  payload_url: item.payload_url,
                  judul: item.judul,
                }));
              setPlaylistItems(items);
              startPlaylistCycle(items);
              console.log(`[WS] Playlist pushed: ${items.length} items`);
              break;
            }

            case 'registered':
              console.log('[WS] Device registered successfully');
              break;

            case 'error':
              console.error('[WS] Server error:', data.message);
              break;

            default:
              console.log('[WS] Unknown message:', data);
          }
        } catch (err) {
          console.error('[WS] Failed to parse message:', err);
        }
      };

      ws.onclose = () => {
        console.log('[WS] Connection closed');
        setConnectionStatus('disconnected');

        // Stop heartbeat
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
        }

        // Exponential backoff reconnection
        const attempt = retryCountRef.current;
        const delay = Math.min(1000 * Math.pow(2, attempt), MAX_BACKOFF_MS);
        retryCountRef.current = attempt + 1;
        setRetryCount(attempt + 1);

        console.log(`[WS] Reconnecting in ${delay}ms (attempt ${attempt + 1})`);
        setConnectionStatus('reconnecting');

        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, delay);
      };

      ws.onerror = (error) => {
        console.error('[WS] Error:', error);
        ws.close();
      };
    } catch (err) {
      console.error('[WS] Failed to create WebSocket:', err);
      setConnectionStatus('disconnected');

      // Retry
      const attempt = retryCountRef.current;
      const delay = Math.min(1000 * Math.pow(2, attempt), MAX_BACKOFF_MS);
      retryCountRef.current = attempt + 1;
      setRetryCount(attempt + 1);

      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    }
  }, [deviceId, startPlaylistCycle]);

  useEffect(() => {
    if (deviceId) {
      connect();
    }

    return () => {
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (playlistTimerRef.current) clearInterval(playlistTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [deviceId, connect]);

  return {
    connectionStatus,
    currentContent,
    playlistItems,
    retryCount,
  };
}
