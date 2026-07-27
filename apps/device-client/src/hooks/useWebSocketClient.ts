import { useEffect, useRef, useState, useCallback } from 'react';
import type { ContentPushMessage, PlaylistPushMessage } from 'shared-types';

type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

interface ContentItem {
  id: string;
  tipe: 'image' | 'video' | 'text';
  payload_url: string;
  judul: string;
  durasi_detik?: number;
}

interface UseWebSocketClientReturn {
  connectionStatus: ConnectionStatus;
  currentContent: ContentItem | null;
  playlistItems: ContentItem[];
  retryCount: number;
  nextSlide: () => void;
}

const WS_URL = 'ws://localhost:4001';
const HEARTBEAT_INTERVAL_MS = 10_000; // 10 seconds
const MAX_BACKOFF_MS = 30_000; // 30 seconds cap

/**
 * WebSocket client hook for device.
 * Handles: connect, register, heartbeat (10s), exponential backoff reconnection.
 */
export function useWebSocketClient(
  deviceId: string | null,
  onRemoteDisconnect?: () => void
): UseWebSocketClientReturn {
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
  const deviceIdRef = useRef(deviceId);
  const isDisconnectingRef = useRef(false);

  useEffect(() => {
    deviceIdRef.current = deviceId;
    if (deviceId) {
      isDisconnectingRef.current = false;
    }
  }, [deviceId]);

  const playlistItemsRef = useRef<ContentItem[]>([]);
  const playNextRef = useRef<(index: number) => void>(() => {});

  const nextSlide = useCallback(() => {
    const items = playlistItemsRef.current;
    if (items.length <= 1) return;

    if (playlistTimerRef.current) {
      clearTimeout(playlistTimerRef.current);
      playlistTimerRef.current = undefined;
    }

    const nextIndex = (playlistIndexRef.current + 1) % items.length;
    if (playNextRef.current) {
      playNextRef.current(nextIndex);
    }
  }, []);

  // Playlist auto-cycle: switch content dynamically based on per-item durasi_detik
  const startPlaylistCycle = useCallback((items: ContentItem[]) => {
    if (items.length === 0) return;
    playlistItemsRef.current = items;

    if (playlistTimerRef.current) clearTimeout(playlistTimerRef.current);

    const playNext = (index: number) => {
      playlistIndexRef.current = index;
      const item = items[index];
      setCurrentContent(item);

      if (items.length <= 1) return;

      // Clear any existing playlist timer
      if (playlistTimerRef.current) {
        clearTimeout(playlistTimerRef.current);
        playlistTimerRef.current = undefined;
      }

      // FOR VIDEO ITEMS: Do NOT set any timeout timer!
      // Video plays completely until HTML5 video onEnded fires naturally.
      if (item.tipe === 'video') {
        return;
      }

      // FOR IMAGE & TEXT ITEMS: Set timer based on durasi_detik
      const durationMs = (item.durasi_detik && item.durasi_detik > 0 ? item.durasi_detik : 10) * 1000;

      playlistTimerRef.current = setTimeout(() => {
        const nextIndex = (index + 1) % items.length;
        playNext(nextIndex);
      }, durationMs);
    };

    playNextRef.current = playNext;
    playNext(0);
  }, []);

  const connect = useCallback(() => {
    if (!deviceId || isDisconnectingRef.current) return;

    setConnectionStatus('reconnecting');

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isDisconnectingRef.current) {
          ws.close();
          return;
        }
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
          if (ws.readyState === WebSocket.OPEN && !isDisconnectingRef.current) {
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
              if (playlistTimerRef.current) {
                clearTimeout(playlistTimerRef.current);
                playlistTimerRef.current = undefined;
              }
              setPlaylistItems([]);
              setCurrentContent({
                id: msg.content.id,
                tipe: msg.content.tipe,
                payload_url: msg.content.payload_url,
                judul: msg.content.judul,
              });
              console.log(`[WS] Single content pushed: ${msg.content.judul}`);
              break;
            }

            case 'playlist_push': {
              const rawItems = (data as any).playlistItems || (data as any).items || [];
              const items: ContentItem[] = rawItems
                .slice()
                .sort((a: any, b: any) => (a.urutan ?? 0) - (b.urutan ?? 0))
                .map((item: any) => ({
                  id: item.id,
                  tipe: item.tipe as ContentItem['tipe'],
                  payload_url: item.payload_url,
                  judul: item.judul,
                  durasi_detik: Number(item.durasi_detik) || 10,
                }));
              setPlaylistItems(items);
              if (items.length === 0) {
                console.warn(`[WS] Received empty playlist_push`);
              } else if (items.length === 1) {
                if (playlistTimerRef.current) {
                  clearTimeout(playlistTimerRef.current);
                  playlistTimerRef.current = undefined;
                }
                setCurrentContent(items[0]);
                console.log(`[WS] Single item playlist pushed: ${items[0].judul}`);
              } else {
                startPlaylistCycle(items);
                console.log(`[WS] Playlist pushed: ${items.length} items cycling automatically`);
              }
              break;
            }

            case 'disconnect': {
              console.log('[WS] Remote disconnect requested by Admin — terminating session permanently');
              isDisconnectingRef.current = true;
              deviceIdRef.current = null;

              if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
              if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
              if (playlistTimerRef.current) clearTimeout(playlistTimerRef.current);

              setConnectionStatus('disconnected');
              setCurrentContent(null);
              setPlaylistItems([]);

              if (wsRef.current) {
                wsRef.current.onclose = null;
                wsRef.current.onerror = null;
                wsRef.current.close();
              }

              onRemoteDisconnect?.();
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

        // CRITICAL FIX: Do not attempt reconnect if deviceId was reset/removed or disconnecting
        if (!deviceIdRef.current || isDisconnectingRef.current) {
          console.log('[WS] Skipping auto-reconnect due to remote disconnect/reset');
          return;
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
        if (wsRef.current && !isDisconnectingRef.current) {
          wsRef.current.close();
        }
      };
    } catch (err) {
      console.error('[WS] Failed to create WebSocket:', err);
      setConnectionStatus('disconnected');

      if (!deviceIdRef.current || isDisconnectingRef.current) return;

      const attempt = retryCountRef.current;
      const delay = Math.min(1000 * Math.pow(2, attempt), MAX_BACKOFF_MS);
      retryCountRef.current = attempt + 1;
      setRetryCount(attempt + 1);

      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    }
  }, [deviceId, startPlaylistCycle, onRemoteDisconnect]);

  useEffect(() => {
    if (deviceId && !isDisconnectingRef.current) {
      connect();
    }

    return () => {
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (playlistTimerRef.current) clearTimeout(playlistTimerRef.current);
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
    nextSlide,
  };
}
