'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart2,
  Clock,
  DollarSign,
  FileBarChart,
  Package,
  Settings,
  LogOut,
  TrendingDown,
  Scissors,
  Users,
  GitCompareArrows,
} from 'lucide-react';


const adminLinks = [
  { href: '/admin/dashboard',   icon: BarChart2,          label: 'Dashboard'    },
  { href: '/admin/reports',     icon: FileBarChart,       label: 'Reportes'     },
  { href: '/admin/metrics',     icon: GitCompareArrows,   label: 'Métricas'     },
  { href: '/admin/history',     icon: Clock,              label: 'Historial'    },
  { href: '/admin/commissions', icon: DollarSign,         label: 'Comisiones'   },
  { href: '/admin/expenses',    icon: TrendingDown,       label: 'Gastos'       },
  { href: '/admin/inventory',   icon: Package,            label: 'Inventario'   },
  { href: '/admin/services',    icon: Scissors,           label: 'Servicios'    },
  { href: '/admin/barbers',     icon: Users,              label: 'Barberos'     },
  { href: '/admin/settings',    icon: Settings,           label: 'Config.'      },
];


export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } finally {
      router.refresh();
      router.push('/admin');
    }
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(10, 10, 10, 0.97)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--gold-border)',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: '56px',
          paddingLeft: '1.25rem',
          paddingRight: '1rem',
          gap: '0',
        }}
      >
        {/* Brand mark */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            marginRight: '1.25rem',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: '#fff',
              overflow: 'hidden',
              border: '1px solid var(--gold-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Image src="/logo.png" alt="Logo" width={28} height={28} style={{ objectFit: 'cover' }} />
          </div>
          <span
            style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--gold)',
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
            }}
          >
            Admin
          </span>
        </div>

        {/* Separator */}
        <div
          style={{
            width: '1px',
            height: '20px',
            background: 'var(--gold-border)',
            marginRight: '0.75rem',
            flexShrink: 0,
          }}
        />

        {/* Navigation tabs — scrollable on small screens */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            flex: 1,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            minWidth: 0,
          }}
          className="admin-nav-scroll"
        >
          {adminLinks.map(({ href, icon: Icon, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '0.375rem 0.75rem',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--gold)' : 'var(--text-muted)',
                  background: active ? 'rgba(201,169,110,0.1)' : 'transparent',
                  border: `1px solid ${active ? 'rgba(201,169,110,0.25)' : 'transparent'}`,
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
                className="admin-nav-link"
              >
                <Icon size={13} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          title="Cerrar sesión"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '0.375rem 0.75rem',
            borderRadius: '6px',
            background: 'transparent',
            border: '1px solid transparent',
            color: 'var(--error)',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 500,
            fontFamily: 'Inter, sans-serif',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            marginLeft: '0.5rem',
          }}
          className="admin-logout-btn"
        >
          <LogOut size={13} />
          Salir
        </button>
      </div>
    </header>
  );
}
