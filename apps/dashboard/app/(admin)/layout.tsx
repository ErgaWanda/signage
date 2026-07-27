'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    document.cookie = 'auth-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
    router.push('/login');
    router.refresh();
  };

  const getPageTitle = () => {
    if (pathname.startsWith('/devices/')) return 'Detail Perangkat & Playlist';
    if (pathname.startsWith('/devices')) return 'Perangkat Signage';
    if (pathname.startsWith('/contents')) return 'Perpustakaan Media';
    return 'Control Panel';
  };

  return (
    <div className="admin-layout">
      {/* Sidebar Kiri */}
      <aside className="sidebar">
        {/* Header Brand */}
        <div className="sidebar-header">
          <Link href="/devices" className="sidebar-brand">
            <div className="sidebar-logo">⌘</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-brand-text">Signage Panel</div>
              <div className="sidebar-brand-sub">Central Management</div>
            </div>
          </Link>
        </div>

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          <div className="sidebar-group">
            <div className="sidebar-group-title">NAVIGASI TERPUSAT</div>
            <Link
              href="/devices"
              className={`nav-item ${pathname.startsWith('/devices') ? 'active' : ''}`}
            >
              <div className="nav-item-left">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                <span>Perangkat Signage</span>
              </div>
            </Link>

            <Link
              href="/contents"
              className={`nav-item ${pathname.startsWith('/contents') ? 'active' : ''}`}
            >
              <div className="nav-item-left">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                <span>Konten Media</span>
              </div>
            </Link>
          </div>
        </nav>

        {/* User Footer Profile & Signout */}
        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={handleLogout} title="Klik untuk keluar">
            <div className="sidebar-user-avatar">AD</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Administrator</div>
              <div className="sidebar-user-email">admin@signage.local</div>
            </div>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </div>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="main-wrapper">
        {/* Top Navbar */}
        <header className="top-navbar">
          <div className="top-nav-left">
            <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', fontWeight: 500 }}>
              System /
            </span>
            <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--foreground)' }}>
              {getPageTitle()}
            </span>
          </div>

          <div className="top-nav-right">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', background: 'var(--secondary)', borderRadius: 'var(--radius-full)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
              <span className="status-dot status-dot-online" />
              Relay Live
            </div>

            <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ color: '#ef4444', gap: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              Keluar
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}

