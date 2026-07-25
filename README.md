# 🖥️ Signage Control Panel

Sistem manajemen digital signage lengkap dengan dashboard admin, WebSocket server real-time, dan Electron device client.

## 📐 Architecture

```
┌─────────────────┐     REST API      ┌─────────────────┐
│   Dashboard      │◄────────────────►│   Next.js API    │
│   (React/Next)   │                   │   Routes         │
│                  │    WebSocket      │                  │
│   Browser WS  ───┤◄────────────────►├──► Supabase DB   │
└─────────────────┘                   └─────────────────┘
                                              │
                    ┌─────────────────┐       │ Internal HTTP
                    │   WS Server     │◄──────┘
                    │   (Node + ws)   │
                    │   Port 4001     │
                    └────────┬────────┘
                             │ WebSocket
                    ┌────────▼────────┐
                    │  Device Client  │
                    │  (Electron)     │
                    │  Fullscreen     │
                    └─────────────────┘
```

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Dashboard + API | Next.js (App Router), TypeScript |
| WebSocket Server | Node.js + `ws` (standalone) |
| Database | Supabase (Postgres) |
| File Storage | Supabase Storage |
| Device Client | Electron + React |
| Auth | JWT (bcrypt + jsonwebtoken) |

## 📁 Project Structure

```
signage-control-panel/
├── apps/
│   ├── dashboard/          # Next.js — admin UI + REST API + JWT auth
│   ├── ws-server/          # Node.js — WebSocket server standalone
│   └── device-client/      # Electron + React — device display
├── packages/
│   └── shared-types/       # Shared TypeScript types
├── supabase/
│   └── migrations/         # Database schema
└── package.json            # Root monorepo config
```

## 🚀 Quick Start

### 1. Setup Supabase

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run the migration SQL in `supabase/migrations/001_init.sql` via SQL Editor
3. Create a Storage bucket named `content-files` (set to public)

### 2. Configure Environment

```bash
# Dashboard
cp apps/dashboard/.env.example apps/dashboard/.env.local
# Edit with your Supabase credentials

# WS Server
cp apps/ws-server/.env.example apps/ws-server/.env
# Edit with your Supabase credentials
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development

```bash
# Terminal 1: WebSocket Server
npm run dev:ws

# Terminal 2: Dashboard
npm run dev:dashboard

# Terminal 3: Device Client (web mode)
npm run dev:device
```

### 5. Default Login

- **Email:** admin@signage.local
- **Password:** admin123

## 📡 WebSocket Protocol

### Device → Server
- `register` — device connects and identifies itself
- `heartbeat` — sent every 10s to stay online

### Server → Dashboard
- `device_status_changed` — real-time status updates

### Server → Device
- `content_push` — push single content
- `playlist_push` — push entire playlist

### Reconnection (Device Client)
- Exponential backoff: `min(1000 * 2^n, 30000)` ms
- Auto re-register on reconnect
- Visual indicator: 🟢 connected, 🟡 reconnecting, 🔴 disconnected

## ✅ Requirements Checklist

### Wajib
- ✅ Tabel `devices` & `contents` di Supabase
- ✅ REST API CRUD penuh untuk `devices` dan `contents`
- ✅ WebSocket server: broadcast status online/offline real-time
- ✅ Dashboard admin: CRUD device, CRUD content, upload file, attach content
- ✅ Device client menampilkan content sesuai tipe

### Bonus
- ✅ Playlist device-content (ordered) + command push
- ✅ Device client Electron
- ✅ Autentikasi JWT (bcrypt, httpOnly cookie, middleware)
- ✅ Reconnection handling (exponential backoff + re-register)
