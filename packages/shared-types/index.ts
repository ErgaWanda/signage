// ============================================================
// Signage Control Panel — Shared Types
// Digunakan di: dashboard, ws-server, device-client
// ============================================================

// --- Database Entities ---

export interface Device {
  id: string;
  nama: string;
  lokasi: string;
  status: 'online' | 'offline';
  last_seen: string | null;
  created_at: string;
}

export interface Content {
  id: string;
  judul: string;
  tipe: 'image' | 'video' | 'text';
  payload_url: string;
  created_at: string;
}

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface Playlist {
  id: string;
  device_id: string;
  created_at: string;
}

export interface PlaylistItem {
  id: string;
  playlist_id: string;
  content_id: string;
  urutan: number;
  durasi_detik?: number;
  // Joined fields (optional, populated on GET)
  content?: Content;
}

// --- WebSocket Messages ---

// Client → Server
export interface RegisterMessage {
  type: 'register';
  deviceId: string;
}

export interface HeartbeatMessage {
  type: 'heartbeat';
  deviceId: string;
}

export interface SubscribeDashboardMessage {
  type: 'subscribe_dashboard';
}

// Server → Client (Dashboard)
export interface DeviceStatusChangedMessage {
  type: 'device_status_changed';
  deviceId: string;
  status: 'online' | 'offline';
  last_seen: string;
}

// Server → Client (Device)
export interface ContentPushMessage {
  type: 'content_push';
  content: {
    id: string;
    tipe: Content['tipe'];
    payload_url: string;
    judul: string;
  };
}

export interface PlaylistPushMessage {
  type: 'playlist_push';
  items: Array<{
    id: string;
    tipe: Content['tipe'];
    payload_url: string;
    judul: string;
    urutan: number;
    durasi_detik?: number;
  }>;
}

// Union type for all WS messages
export type WSMessageFromClient =
  | RegisterMessage
  | HeartbeatMessage
  | SubscribeDashboardMessage;

export type WSMessageFromServer =
  | DeviceStatusChangedMessage
  | ContentPushMessage
  | PlaylistPushMessage;

export type WSMessage = WSMessageFromClient | WSMessageFromServer;

// --- API Types ---

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface CreateDeviceRequest {
  nama: string;
  lokasi: string;
}

export interface UpdateDeviceRequest {
  nama?: string;
  lokasi?: string;
}

export interface CreateContentRequest {
  judul: string;
  tipe: Content['tipe'];
  file?: File;
  payload_url?: string;
}

export interface UpdateContentRequest {
  judul?: string;
  tipe?: Content['tipe'];
  payload_url?: string;
}

export interface AttachPlaylistRequest {
  content_id: string;
  urutan: number;
  durasi_detik?: number;
}

export interface ReorderPlaylistRequest {
  items: Array<{ id: string; urutan: number; durasi_detik?: number }>;
}

export interface PushCommandRequest {
  content_id?: string;
  playlist?: boolean;
}

// --- API Response Wrapper ---

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// --- Internal API (Next.js → WS Server) ---

export interface InternalPushRequest {
  deviceId: string;
  content?: ContentPushMessage['content'];
  playlistItems?: PlaylistPushMessage['items'];
}
