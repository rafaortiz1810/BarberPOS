'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        router.refresh();
        router.push('/admin/dashboard');
        return; // loading stays true while the page navigates away
      } else {
        const data = await res.json();
        setError(data.error || 'Contraseña incorrecta');
      }
    } catch {
      setError('Error de conexión. Intente de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'transparent',
    }}>
      <div className="glass-card animate-fade-up" style={{ width: '100%', maxWidth: '400px', padding: '2.5rem', textAlign: 'center' }}>
        {/* Logo */}
        <div style={{
          width: '90px', height: '90px',
          borderRadius: '50%',
          background: '#fff',
          margin: '0 auto 1.5rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden',
          border: '2px solid var(--gold-border)',
          boxShadow: '0 0 30px rgba(201,169,110,0.2)',
        }}>
          <Image src="/logo.png" alt="Demo Barbería" width={86} height={86} style={{ objectFit: 'cover' }} />
        </div>

        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', color: 'var(--gold)', marginBottom: '0.25rem' }}>
          Panel Administrador
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '2rem' }}>
          Demo Barbería — Acceso restringido
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ position: 'relative', marginBottom: '1rem' }}>
            <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
              <Lock size={16} />
            </div>
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Contraseña de administrador"
              required
              className="input-gold"
              style={{ paddingLeft: '2.75rem', paddingRight: '2.75rem' }}
            />
            <button type="button" onClick={() => setShow(!show)} style={{
              position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
            }}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && (
            <div className="alert-error animate-fade-in" style={{ marginBottom: '1rem', justifyContent: 'center' }}>
              <span>⚠️</span> {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-gold" style={{ width: '100%', padding: '0.875rem' }}>
            {loading ? 'Verificando...' : 'Ingresar al Panel'}
          </button>
        </form>

        {/* Back to general panel */}
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            marginTop: '1.25rem',
            padding: '0.6rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(255,255,255,0.07)',
            color: 'var(--text-muted)',
            fontSize: '0.8rem',
            fontWeight: 500,
            textDecoration: 'none',
            transition: 'all 0.2s ease',
          }}
          className="admin-back-btn"
        >
          <ArrowLeft size={14} />
          Volver al panel general
        </Link>

        <p style={{ marginTop: '1rem', fontSize: '0.72rem', color: 'var(--text-muted)', opacity: 0.6 }}>
          Acceso exclusivo para administradores de Demo Barbería
        </p>
      </div>
    </div>
  );
}
