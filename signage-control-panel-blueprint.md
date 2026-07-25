# Signage Control Panel — Project Blueprint

Dokumen ini adalah spesifikasi teknis lengkap untuk dieksekusi oleh AI coding agent. Ikuti struktur, stack, dan skema di bawah ini **persis seperti yang tertulis**, kecuali disebutkan "opsional/bebas kreatif".

---

## 1. Ringkasan Aplikasi

**Signage Control Panel** adalah sistem manajemen digital signage yang terdiri dari:
1. **Dashboard admin** — web app untuk CRUD device & content, atur playlist, push konten, monitor status device secara real-time.
2. **Device client** — aplikasi desktop (Electron) yang menampilkan content secara fullscreen, terhubung ke server via WebSocket untuk menerima status/command real-time.
3. **Backend** — REST API (CRUD) + WebSocket server (real-time status & command push), dengan Supabase Postgres sebagai database.

Semua requirement wajib dan bonus dari brief asli **wajib diimplementasikan semua** (tidak ada yang bersifat opsional dalam project ini).

---

## 2. Tech Stack Final

| Layer | Teknologi | Alasan |
|---|---|---|
| Dashboard admin + REST API | **Next.js (App Router)** | UI + API routes dalam satu project, DX modern, cocok untuk CRUD & auth |
| WebSocket server | **Node.js + `ws`** (proses terpisah dari Next.js) | Next.js tidak cocok menahan koneksi long-lived (serverless-first); WS server berdiri sendiri lebih eksplisit menunjukkan pemahaman real-time (heartbeat, broadcast, connection lifecycle) |
| Database | **Supabase (Postgres)** | Sesuai requirement wajib |
| File storage (upload content) | **Supabase Storage** | Terintegrasi langsung dengan Supabase yang sudah dipakai sebagai DB |
| Device client | **Electron + React** | Requirement bonus; reuse komponen player yang sama dengan halaman device client versi web |
| Auth | **JWT** (custom, tabel `admins` di Supabase, password di-hash pakai bcrypt) | Requirement bonus |
| Realtime protocol | **Native WebSocket (`ws` library)**, bukan Supabase Realtime | Supaya WS server, heartbeat, dan reconnection logic ditulis eksplisit oleh developer (bukan black-box SDK) — ini poin penilaian utama |

### Kenapa bukan Supabase Realtime langsung?
Supabase Realtime bisa broadcast perubahan tabel otomatis, tapi itu membuat logic reconnection & heartbeat "tersembunyi" di dalam SDK. Karena salah satu requirement bonus adalah **"penanganan reconnection pada device client"**, kita butuh WS server custom supaya reconnection logic itu benar-benar terlihat dan dikerjakan sendiri, bukan otomatis dari library pihak ketiga.

---

## 3. Struktur Folder (Monorepo)

```
signage-control-panel/
├── apps/
│   ├── dashboard/                 # Next.js — admin UI + REST API + JWT auth
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   └── login/page.tsx
│   │   │   ├── (admin)/
│   │   │   │   ├── devices/
│   │   │   │   │   ├── page.tsx              # list devices
│   │   │   │   │   └── [id]/page.tsx         # device detail + playlist + push
│   │   │   │   └── contents/
│   │   │   │       └── page.tsx              # library content (CRUD + upload)
│   │   │   ├── api/
│   │   │   │   ├── auth/login/route.ts
│   │   │   │   ├── devices/route.ts          # GET (list), POST (create)
│   │   │   │   ├── devices/[id]/route.ts     # GET, PUT, DELETE
│   │   │   │   ├── devices/[id]/push/route.ts
│   │   │   │   ├── contents/route.ts
│   │   │   │   ├── contents/[id]/route.ts
│   │   │   │   └── playlists/[deviceId]/route.ts
│   │   │   └── layout.tsx
│   │   ├── components/
│   │   │   ├── DeviceStatusBadge.tsx
│   │   │   ├── DeviceTable.tsx
│   │   │   ├── ContentCard.tsx
│   │   │   ├── ContentUploadModal.tsx
│   │   │   ├── PlaylistEditor.tsx            # drag-and-drop urutan content
│   │   │   └── PushButton.tsx
│   │   ├── lib/
│   │   │   ├── supabase.ts                   # Supabase client (service role)
│   │   │   ├── jwt.ts                        # sign/verify token
│   │   │   ├── auth-middleware.ts
│   │   │   └── ws-client.ts                  # hook: subscribe ke WS server dari browser
│   │   └── .env.local
│   │
│   ├── ws-server/                 # Node.js — WebSocket server standalone
│   │   ├── src/
│   │   │   ├── index.ts                      # entry point, HTTP + WS server
│   │   │   ├── connectionManager.ts          # simpan map device_id <-> socket
│   │   │   ├── heartbeat.ts                  # timer & timeout logic
│   │   │   ├── handlers/
│   │   │   │   ├── onDeviceRegister.ts
│   │   │   │   ├── onDashboardSubscribe.ts
│   │   │   │   ├── onHeartbeat.ts
│   │   │   │   └── onDisconnect.ts
│   │   │   ├── broadcast.ts                  # broadcast ke semua dashboard
│   │   │   ├── supabase.ts
│   │   │   └── internalApi.ts                # endpoint HTTP internal untuk terima trigger push dari Next.js
│   │   └── .env
│   │
│   └── device-client/             # Electron + React
│       ├── electron/
│       │   ├── main.ts                       # main process, buat window fullscreen kiosk
│       │   └── preload.ts
│       ├── src/
│       │   ├── App.tsx
│       │   ├── components/
│       │   │   ├── ContentPlayer.tsx         # render sesuai tipe (image/video/url/text)
│       │   │   ├── ConnectionStatusIndicator.tsx
│       │   │   └── DeviceSetupScreen.tsx     # input device_id pertama kali run
│       │   ├── hooks/
│       │   │   └── useWebSocketClient.ts     # connect, heartbeat, reconnect w/ backoff
│       │   └── lib/
│       │       └── api.ts                    # fetch REST API (playlist awal)
│       └── package.json
│
├── packages/
│   └── shared-types/               # (opsional tapi disarankan) tipe TypeScript bersama
│       └── index.ts                # Device, Content, PlaylistItem, WSMessage types
│
├── supabase/
│   └── migrations/
│       └── 001_init.sql            # semua CREATE TABLE
│
└── README.md
```

**Catatan kerapian kode:**
- Gunakan TypeScript di semua service (dashboard, ws-server, device-client).
- Pisahkan `handlers/` per jenis pesan WS — jangan taruh semua logic dalam satu file `index.ts` yang panjang.
- Gunakan `packages/shared-types` supaya tipe `Device`, `Content`, `WSMessage` konsisten di ketiga aplikasi (tidak duplikat/berbeda-beda).
- Environment variable (Supabase URL, service role key, JWT secret, WS server URL) **wajib** di `.env`, jangan hardcode.

---

## 4. Database Schema (Supabase Postgres)

```sql
-- Tabel wajib
create table devices (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  lokasi text not null,
  status text not null default 'offline' check (status in ('online', 'offline')),
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table contents (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  tipe text not null check (tipe in ('image', 'video', 'url', 'text')),
  payload_url text not null,
  created_at timestamptz not null default now()
);

-- Tabel pendukung auth (bonus: JWT)
create table admins (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Tabel pendukung playlist (bonus: playlist device-content + push)
create table playlists (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references devices(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table playlist_items (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  content_id uuid not null references contents(id) on delete cascade,
  urutan integer not null default 0
);
```

**Supabase Storage:** buat bucket `content-files` (public read) untuk upload image/video. Kolom `payload_url` di tabel `contents` menyimpan public URL dari bucket ini (untuk tipe `url`/`text`, `payload_url` diisi langsung dengan value-nya).

---

## 5. REST API — CRUD Lengkap

Semua route di bawah `Authorization: Bearer <JWT>`, **kecuali** `/api/auth/login`.

### Auth
| Method | Endpoint | Body | Response |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `{ token }` |

### Devices (CRUD wajib)
| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| GET | `/api/devices` | - | List semua device |
| GET | `/api/devices/:id` | - | Detail satu device |
| POST | `/api/devices` | `{ nama, lokasi }` | Buat device baru (status default `offline`) |
| PUT | `/api/devices/:id` | `{ nama?, lokasi? }` | Update device |
| DELETE | `/api/devices/:id` | - | Hapus device |

### Contents (CRUD wajib)
| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| GET | `/api/contents` | - | List semua content |
| GET | `/api/contents/:id` | - | Detail satu content |
| POST | `/api/contents` | `multipart/form-data: judul, tipe, file/url` | Upload file (jika image/video) ke Supabase Storage, lalu simpan record |
| PUT | `/api/contents/:id` | `{ judul?, tipe?, payload_url? }` | Update content |
| DELETE | `/api/contents/:id` | - | Hapus content |

### Playlist (bonus)
| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| GET | `/api/playlists/:deviceId` | - | Ambil daftar content dalam playlist device ini, terurut |
| POST | `/api/playlists/:deviceId` | `{ content_id, urutan }` | Attach content ke playlist device |
| PUT | `/api/playlists/:deviceId` | `{ items: [{id, urutan}] }` | Update urutan (drag-and-drop reorder) |
| DELETE | `/api/playlists/:deviceId/:itemId` | - | Lepas content dari playlist |

### Push command (bonus)
| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| POST | `/api/devices/:id/push` | `{ content_id }` atau `{ playlist: true }` | Next.js API meneruskan trigger ini ke `ws-server` lewat internal HTTP call, lalu `ws-server` kirim event ke device via WebSocket |

---

## 6. WebSocket Protocol (ws-server)

WS server berjalan sebagai proses terpisah (misal port `4001`). Ada dua jenis client yang connect:

### 6.1 Device client → WS server

**Saat pertama connect (register):**
```json
{ "type": "register", "deviceId": "uuid-device" }
```
Server action:
- Simpan mapping `deviceId -> socket` di `connectionManager`.
- Update Supabase: `status = 'online'`, `last_seen = now()`.
- Broadcast ke semua dashboard: `device_status_changed`.
- Mulai heartbeat timer untuk koneksi ini.

**Heartbeat (dikirim device tiap 10 detik):**
```json
{ "type": "heartbeat", "deviceId": "uuid-device" }
```
Server action: reset timeout timer, update `last_seen`.

**Jika tidak ada heartbeat dalam 30 detik:**
- Server tandai `status = 'offline'` di Supabase.
- Broadcast `device_status_changed` ke dashboard.
- Hapus socket dari `connectionManager`.

### 6.2 Dashboard → WS server

**Saat dashboard buka halaman:**
```json
{ "type": "subscribe_dashboard" }
```
Server action: tandai socket ini sebagai observer, ikut menerima semua broadcast (tidak dianggap device).

**Event yang diterima dashboard (broadcast dari server):**
```json
{
  "type": "device_status_changed",
  "deviceId": "uuid-device",
  "status": "online",
  "last_seen": "2026-07-25T10:00:00Z"
}
```

### 6.3 Push command → device tertentu

Dipicu oleh `POST /api/devices/:id/push` di Next.js, yang memanggil endpoint internal di `ws-server` (`internalApi.ts`), lalu `ws-server` mengirim ke socket device yang sesuai:
```json
{
  "type": "content_push",
  "content": {
    "id": "uuid-content",
    "tipe": "image",
    "payload_url": "https://.../file.jpg",
    "judul": "Promo Agustus"
  }
}
```
Device client menerima ini dan langsung mengganti tampilan `ContentPlayer` tanpa reload.

### 6.4 Reconnection logic (di device client — bonus wajib)

Diimplementasikan di `useWebSocketClient.ts`:
- Saat koneksi `onclose`/`onerror`, jangan langsung retry — pakai **exponential backoff**: percobaan ke-n delay = `min(1000 * 2^n, 30000)` ms (mulai 1 detik, cap di 30 detik).
- Setiap retry berhasil connect → kirim ulang `register` (karena server tidak menyimpan state device yang sedang disconnect).
- Tampilkan indikator kecil di UI device client (`ConnectionStatusIndicator`) — hijau (connected), kuning (reconnecting), merah (disconnected) — untuk kebutuhan demo/debug.

---

## 7. Autentikasi JWT (bonus)

- `POST /api/auth/login` menerima `email` + `password`, cek ke tabel `admins` (bandingkan hash pakai bcrypt), jika valid → sign JWT (payload: `{ adminId, email }`, expiry misal 24 jam) pakai secret dari `.env`.
- Token disimpan dashboard sebagai **httpOnly cookie** (lebih aman daripada localStorage, mencegah akses via JS/XSS).
- Middleware (`auth-middleware.ts`) memverifikasi token di setiap API route kecuali `/api/auth/login`. Jika tidak valid/expired → response `401`.
- Halaman dashboard di luar `/login` di-redirect ke login jika tidak ada token valid (cek di server component / middleware Next.js).

---

## 8. Dashboard Admin — Detail Halaman & UX

### 8.1 Halaman Login
- Form email + password sederhana, kreatif secara visual bebas (branding "Signage Control Panel").

### 8.2 Halaman Devices (`/devices`)
- Tabel: Nama, Lokasi, Status (badge real-time: hijau pulse = online, abu = offline), Last Seen (format relatif, misal "2 menit lalu"), Aksi (Edit/Hapus/Kelola).
- Badge status **wajib update otomatis** tanpa refresh — subscribe ke WS server dari client component, dengarkan event `device_status_changed`, update state React.
- Tombol "+ Tambah Device" → modal form → `POST /api/devices`.

### 8.3 Halaman Contents (`/contents`)
- Grid card: thumbnail (image/video) atau ikon (url/text), judul, tipe, tanggal.
- Tombol "+ Tambah Content" → modal:
  - Pilih tipe → jika image/video, tampilkan file picker (upload ke Supabase Storage); jika url/text, tampilkan input teks.
  - Submit → `POST /api/contents`.
- Edit/Hapus per card.

### 8.4 Halaman Device Detail (`/devices/:id`) — tempat "attach content" + playlist + push
- Info device di atas (nama, lokasi, status live, last seen).
- **Playlist Editor**: list content yang sudah di-attach ke device ini, bisa di-drag untuk ubah urutan (`urutan` di `playlist_items`), tombol hapus per item.
- Tombol "+ Attach Content" → buka panel/modal berisi library content (dari `/api/contents`) → pilih satu/lebih → `POST /api/playlists/:deviceId`.
- Tombol "Push Now" (per item atau untuk seluruh playlist) → `POST /api/devices/:id/push` → device berubah tampilan real-time.

### 8.5 Prinsip UX
- Semua perubahan status/koneksi device **tidak boleh butuh refresh manual** — ini yang paling utama dinilai dari sisi real-time.
- Gunakan loading state & optimistic UI secukupnya saat create/update/delete supaya terasa responsif.
- Desain visual bebas kreatif — tidak harus mengikuti template generik, boleh eksplorasi warna/branding sendiri selama tetap fungsional dan rapi.

---

## 9. Device Client (Electron)

- Saat pertama kali dijalankan: tampilkan `DeviceSetupScreen` untuk input `device_id` (disimpan di local storage/`electron-store`, supaya tidak perlu input ulang tiap buka app).
- Setelah `device_id` ada: fetch playlist awal via `GET /api/playlists/:deviceId`, lalu connect ke WS server dan `register`.
- Tampilan fullscreen/kiosk mode (`main.ts` set `fullscreen: true`, `kiosk: true` opsional).
- `ContentPlayer` render sesuai tipe:
  - `image` → `<img>` fullscreen
  - `video` → `<video autoPlay loop muted>`
  - `url` → `<webview>` atau `<iframe>`
  - `text` → styled fullscreen div
- Menerima `content_push` dari WS server → langsung switch content yang ditampilkan.
- Reconnection logic sesuai bagian 6.4.

---

## 10. Checklist Requirement (untuk verifikasi akhir)

### Wajib
- [ ] Tabel `devices` & `contents` di Supabase sesuai kolom yang diminta
- [ ] REST API CRUD penuh untuk `devices` dan `contents`
- [ ] WebSocket server: broadcast status online/offline real-time ke dashboard tanpa refresh
- [ ] Dashboard admin: CRUD device, CRUD content, upload file, attach content ke device
- [ ] Halaman device client menampilkan content sesuai tipe

### Bonus (semua dikejar)
- [ ] Playlist device-content (ordered) + command push konten ke device tertentu
- [ ] Device client dibangun sebagai aplikasi Electron
- [ ] Autentikasi JWT untuk dashboard admin (tabel `admins`, bcrypt, middleware)
- [ ] Reconnection handling di device client (exponential backoff + re-register otomatis)

---

## 11. Urutan Pengerjaan yang Disarankan

1. Setup Supabase (jalankan migration, buat bucket storage).
2. Bangun REST API CRUD di Next.js (devices, contents) + test manual (Postman/curl).
3. Bangun `ws-server` standalone: register, heartbeat, timeout, broadcast.
4. Hubungkan dashboard ke `ws-server` untuk status real-time (paling krusial untuk dinilai).
5. Bangun UI dashboard: Devices, Contents, Device Detail (playlist + push).
6. Tambahkan JWT auth (login page, middleware, proteksi route).
7. Bangun device client versi web dulu (React biasa) — pastikan render content + WS + reconnection jalan.
8. Bungkus device client dengan Electron (`main.ts`, kiosk mode) — reuse komponen React yang sama.
9. Uji end-to-end: nyalakan device client → status online di dashboard → push content → tampilan berubah → matikan device → status offline otomatis → nyalakan lagi → reconnect otomatis.

---

*Dokumen ini adalah acuan tunggal (single source of truth) untuk implementasi. Jika ada bagian yang ambigu saat eksekusi, ikuti prinsip: requirement wajib tidak boleh disederhanakan, requirement bonus dikerjakan penuh, dan desain visual UI bebas dikembangkan selama tetap konsisten dengan prinsip UX di bagian 8.5.*
