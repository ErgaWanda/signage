# 🖥️ Signage Control Panel

Sistem Manajemen Digital Signage modern dan lengkap berbasis monorepo. Terdiri dari **Dashboard Admin (Next.js)**, **WebSocket Server Real-Time (Node.js)**, dan **Device Client (Web & Electron Desktop App)**.

---

## 🚀 Quick Start (Cara Cepat Menjalankan)

### 1. Install Dependencies
```bash
npm install
```

### 2. Jalankan Aplikasi

#### 💡 PILIHAN A: Menyalakan SEMUA Service + Window Electron Desktop (All-in-One)
```bash
npm run dev:all
```
> *Satu perintah untuk menyalakan Backend WebSocket (`:4001`), Dashboard Admin (`:3000`), Device Web (`:5173`), DAN otomatis memunculkan **Window Desktop Electron** secara bersamaan!*

#### 💡 PILIHAN B: Menyalakan Mode Web Saja
```bash
npm run dev
```
> *Menyalakan Backend WebSocket (`:4001`), Dashboard Admin (`:3000`), dan Device Client Web (`:5173`).*

---

## 🌐 URL Akses & Layanan

| Komponen | URL / Perintah | Keterangan |
|---|---|---|
| 🖥️ **Dashboard Admin** | [`http://localhost:3000`](http://localhost:3000) | Panel kelola device, media content, dan push playlist |
| 📺 **Device Client (Web)** | [`http://localhost:5173`](http://localhost:5173) | Simulasi layar player versi browser |
| 💻 **Device Client (Electron)** | `npm run dev:electron` | Aplikasi Desktop Kiosk Pop-up terpisah (Fullscreen) |
| ⚡ **WebSocket Server** | `ws://localhost:4001` | Engine relay real-time status & instant push |

---

## 🔐 Kredensial Login Default Admin

* **URL Login:** [`http://localhost:3000/login`](http://localhost:3000/login)
* **Email:** `admin@signage.local`
* **Password:** `admin123`

---

## 📐 Arsitektur & Alur Komunikasi

```
┌─────────────────┐     REST API      ┌─────────────────┐
│   Dashboard     │◄────────────────►│   Next.js API   │
│   (React/Next)  │                   │   Routes        │
│                 │    WebSocket      │                 │
│   Browser WS ───┤◄────────────────►├──► Supabase DB  │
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
                    │ (Web/Electron)  │
                    │ Kiosk Fullscreen│
                    └─────────────────┘
```

---

## 🛠️ Tech Stack & Struktur Monorepo

```
signage-control-panel/
├── apps/
│   ├── dashboard/       # Next.js (App Router) — Admin UI + REST API + Auth JWT
│   ├── ws-server/       # Node.js + ws — Real-time WebSocket Server (Port 4001)
│   └── device-client/   # Vite React + Electron — Display Player (Web & Desktop App)
├── packages/
│   └── shared-types/    # Shared TypeScript Interfaces (Device, Content, WSMessage)
└── supabase/
    └── migrations/      # 001_init.sql — Postgres Database Schema & Storage
```

---

## ✅ Requirements Checklist

### 🔹 Requirement Wajib (Minimum)
- [x] **Database Supabase Postgres**: Tabel `devices` & `contents`.
- [x] **Storage Bucket**: Bucket `content-files` untuk file gambar & video.
- [x] **REST API CRUD**: Endpoint lengkap untuk `devices` dan `contents`.
- [x] **WebSocket Server Real-time**: Broadcast status online/offline device ke Dashboard Admin tanpa refresh halaman.
- [x] **Dashboard Admin**: Kelola device, media content, upload file, dan attach ke device.
- [x] **Device Client**: Player pasif untuk menampilkan media (Gambar, Video, Teks) secara fullscreen.

### 🌟 Requirement Bonus (Advanced Features)
- [x] **Playlist Device-Content**: Pengaturan urutan tayang (drag & drop) dan durasi detik per slide.
- [x] **Instant Push Command**: Menembak tayangan terbaru dari Dashboard ke layar device secara real-time via WebSocket.
- [x] **Electron Kiosk Desktop App**: Jendela desktop terpisah, Kiosk mode, single instance lock, dan Power-Save Blocker (24/7 anti-sleep).
- [x] **Auth JWT**: Hashing bcrypt, httpOnly Cookie aman XSS, proteksi middleware route.
- [x] **Reconnection Handling**: Exponential backoff reconnection ($1000 \times 2^n$ ms, cap 30s) & auto re-register.

---

## 🎬 Panduan Uji Penggunaan (Demo Steps)

1. Jalankan `npm run dev:all` dari root project.
2. Window **Desktop Electron** akan otomatis muncul secara fullscreen. Catat **Device ID** yang tertera di layar.
3. Buka Dashboard Admin di browser [`http://localhost:3000`](http://localhost:3000) dan login dengan `admin@signage.local` / `admin123`.
4. Masuk ke menu **Perangkat Signage** $\rightarrow$ Klik nama device $\rightarrow$ Tambahkan konten media ke playlist.
5. Klik **`🚀 Push Playlist ke Layar`**.
6. Jendela **Electron Desktop** akan langsung berganti tayangan secara real-time tanpa refresh!
