'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { DeviceStatusChangedMessage } from 'shared-types';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface UseWsClientReturn {
  status: ConnectionStatus;
  lastEvent: DeviceStatusChangedMessage | null;
  deviceStatuses: Map<string, { status: 'online' | 'offline'; last_seen: string }>;
}

/**
 * React hook: subscribe ke WS server dari browser (dashboard side).
 * Mendengarkan event `device_status_changed` untuk real-time status update.
 */
export function useWsClient(): UseWsClientReturn {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [lastEvent, setLastEvent] = useState<DeviceStatusChangedMessage | null>(null);
  const [deviceStatuses, setDeviceStatuses] = useState<Map<string, { status: 'online' | 'offline'; last_seen: string }>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const connect = useCallback(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4001';

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        // Subscribe sebagai dashboard
        ws.send(JSON.stringify({ type: 'subscribe_dashboard' }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'device_status_changed') {
            const msg = data as DeviceStatusChangedMessage;
            setLastEvent(msg);
            setDeviceStatuses((prev) => {
              const next = new Map(prev);
              next.set(msg.deviceId, { status: msg.status, last_seen: msg.last_seen });
              return next;
            });
          }
          // Handle initial subscribed message with connected devices
          if (data.type === 'subscribed' && data.connectedDevices) {
            setDeviceStatuses((prev) => {
              const next = new Map(prev);
              for (const deviceId of data.connectedDevices) {
                next.set(deviceId, { status: 'online', last_seen: new Date().toISOString() });
              }
              return next;
            });
          }
        } catch {
          // Ignore parse errors
        }
      };

      ws.onclose = () => {
        setStatus('disconnected');
        // Reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          setStatus('connecting');
          connect();
        }, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      setStatus('disconnected');
      reconnectTimeoutRef.current = setTimeout(() => {
        setStatus('connecting');
        connect();
      }, 3000);
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { status, lastEvent, deviceStatuses };
}
