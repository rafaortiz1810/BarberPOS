'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Home, ShoppingCart, Lock, Power } from 'lucide-react';

const publicLinks = [
  { href: '/',    icon: Home,         label: 'Dashboard', color: '#c9a96e' },
  { href: '/pos', icon: ShoppingCart, label: 'Registrar', color: '#5cb88a' },
];

export default function Sidebar() {
  const pathname = usePathname();

  // Admin routes have their own full-width layout with AdminNav — hide sidebar
  if (pathname.startsWith('/admin')) return null;

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <aside
      style={{
        width: '230px',
        minWidth: '230px',
        background: 'rgba(14, 16, 20, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRight: '1px solid var(--gold-border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        flexShrink: 0,
        position: 'relative',
        zIndex: 2,
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: '1.75rem 1.25rem 1.5rem',
          borderBottom: '1px solid var(--gold-border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div
          style={{
            width: '78px',
            height: '78px',
            borderRadius: '50%',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '2px solid var(--gold-border)',
            boxShadow: '0 4px 20px rgba(201,169,110,0.15)',
            flexShrink: 0,
          }}
        >
          <Image
            src="/logo.png"
            alt="Demo Barbería Logo"
            width={74}
            height={74}
            style={{ objectFit: 'cover' }}
          />
        </div>
        <div style={{ textAlign: 'center' }}>
          <p
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '1.1rem',
              fontWeight: 700,
              color: 'var(--gold)',
              lineHeight: 1.2,
            }}
          >
            Demo
          </p>
          <p
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '0.8rem',
              fontWeight: 400,
              color: 'var(--text-muted)',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            Barbería
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav
        style={{
          flex: 1,
          padding: '1rem 0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          overflowY: 'auto',
        }}
      >
        <p
          style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            padding: '0.5rem 0.75rem',
            marginBottom: '0.25rem',
          }}
        >
          Acceso General
        </p>

        {publicLinks.map(({ href, icon: Icon, label, color }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                color: active ? color : 'var(--text-secondary)',
                background: active ? `${color}12` : 'transparent',
                border: active ? `1px solid ${color}30` : '1px solid transparent',
                transition: 'all 0.2s ease',
                fontSize: '0.875rem',
                fontWeight: active ? 600 : 400,
              }}
            >
              <Icon size={18} color={active ? color : 'var(--text-muted)'} />
              {label}
            </Link>
          );
        })}

        <div style={{ borderTop: '1px solid var(--gold-border)', margin: '0.75rem 0' }} />

        <p
          style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            padding: '0.5rem 0.75rem',
            marginBottom: '0.25rem',
          }}
        >
          Administrador
        </p>

        <Link
          href="/admin"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.875rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            textDecoration: 'none',
            color: 'var(--gold)',
            background: 'rgba(201,169,110,0.08)',
            border: '1px solid var(--gold-border)',
            transition: 'all 0.2s ease',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <Lock size={18} color="var(--gold)" />
          Panel Admin
          <span
            style={{
              marginLeft: 'auto',
              fontSize: '0.65rem',
              background: 'rgba(201,169,110,0.15)',
              color: 'var(--gold)',
              padding: '2px 6px',
              borderRadius: '999px',
              fontWeight: 700,
            }}
          >
            🔐
          </span>
        </Link>
      </nav>

      {/* Footer */}
      <div
        style={{
          padding: '1rem 1.25rem',
          borderTop: '1px solid var(--gold-border)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: '0.65rem',
            color: 'var(--text-muted)',
            textAlign: 'center',
            opacity: 0.8,
          }}
        >
          <p style={{ margin: '0 0 4px 0' }}>© 2026 Demo Barbería</p>
          <p style={{ margin: 0, lineHeight: 1.4 }}>
            Desarrollado por
            <br />
            <strong style={{ color: 'var(--gold)', fontWeight: 600 }}>
              RROC · Cibersecurity &amp; Software
            </strong>
          </p>
        </div>

        <button
          onClick={async () => {
            if (confirm('¿Estás seguro que deseas apagar la aplicación? Tendrás que volver a abrirla desde el acceso directo.')) {
              try {
                alert('Funcion omitida de la demo.');
                alert('La aplicación se ha apagado. Puedes cerrar esta ventana.');
                // Optionally close window if browser allows
                window.close();
              } catch (e) {
                console.error(e);
                alert('Error al intentar apagar la aplicación.');
              }
            }
          }}
          style={{
            marginTop: '1rem',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: 'rgba(239, 68, 68, 0.1)',
            color: '#ef4444',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
          }}
        >
          <Power size={16} />
          Apagar Aplicativo
        </button>
      </div>
    </aside>
  );
}
