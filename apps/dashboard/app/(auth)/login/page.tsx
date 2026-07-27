'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/devices');
        router.refresh();
      } else {
        setError(data.error || 'Login gagal. Periksa kembali email dan password Anda.');
      }
    } catch {
      setError('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">⌘</div>
          <h1>Signage Control Panel</h1>
          <p>Sistem Pengelolaan Digital Signage Terpusat</p>
        </div>

        {error && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
            borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '0.8rem',
            marginBottom: 20, textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Alamat Email</label>
            <input
              id="email"
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@signage.local"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Kata Sandi (Password)</label>
            <input
              id="password"
              className="form-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', padding: '10px 16px', marginTop: 8 }}
          >
            {loading ? 'Memproses Masuk...' : 'Masuk ke Control Panel'}
          </button>
        </form>

        <div style={{
          textAlign: 'center', marginTop: 24, padding: '10px 14px',
          background: 'var(--secondary)', borderRadius: 'var(--radius-md)',
          fontSize: '0.75rem', color: 'var(--muted-foreground)'
        }}>
          <div>Akun Demo Sistem:</div>
          <div style={{ marginTop: 4, fontFamily: 'monospace', fontWeight: 600, color: 'var(--foreground)' }}>
            admin@signage.local / admin123
          </div>
        </div>
      </div>
    </div>
  );
}

