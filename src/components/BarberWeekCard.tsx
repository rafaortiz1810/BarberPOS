'use client';

import { useState } from 'react';
import { Scissors, Package, ChevronDown, ChevronUp, Sparkles, TrendingUp, Calendar, Zap, DollarSign, Award } from 'lucide-react';

type BarberStat = {
  id: number;
  name: string;
  servicesCount: number;
  productsCount: number;
  todayServicesCount: number;
  todayProductsCount: number;
  totalServices: number;
  totalProducts: number;
  total: number;
  tips: number;
  commServices: number;
  commProducts: number;
  commission: number;
  todayTotal: number;
  todayServices: number;
  todayProducts: number;
  todayTips: number;
};

export default function WeeklyBarberCards({ barbers }: { barbers: BarberStat[] }) {
  // Card-level view mode: 'WEEK' or 'TODAY'
  const [viewModes, setViewModes] = useState<Record<number, 'WEEK' | 'TODAY'>>({});
  // Card-level details expansion toggle
  const [expandedDetails, setExpandedDetails] = useState<Record<number, boolean>>({});

  const toggleViewMode = (id: number, mode: 'WEEK' | 'TODAY') => {
    setViewModes(prev => ({ ...prev, [id]: mode }));
  };

  const toggleExpand = (id: number) => {
    setExpandedDetails(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
      {barbers.map((barber, idx) => {
        const mode = viewModes[barber.id] ?? 'TODAY';
        const isExpanded = !!expandedDetails[barber.id];

        // Amounts depending on current view mode
        const isWeek = mode === 'WEEK';
        const displayServicesAmount = isWeek ? barber.totalServices : barber.todayServices;
        const displayProductsAmount = isWeek ? barber.totalProducts : barber.todayProducts;
        const displayTotalAmount = isWeek ? barber.total : barber.todayTotal;
        const displayTipsAmount = isWeek ? barber.tips : barber.todayTips;

        // Ratio for visual proportion bar
        const totalSum = displayServicesAmount + displayProductsAmount;
        const servicesRatio = totalSum > 0 ? (displayServicesAmount / totalSum) * 100 : 50;
        const productsRatio = totalSum > 0 ? (displayProductsAmount / totalSum) * 100 : 0;

        return (
          <div key={barber.id} className="barber-card-premium">
            
            {/* Header: Barber Profile + Mode Switcher */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  position: 'relative',
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--gold) 0%, #8b7355 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: '#0d0f14',
                  boxShadow: '0 0 16px rgba(201, 169, 110, 0.35)',
                  border: '2px solid rgba(255, 255, 255, 0.25)',
                  flexShrink: 0
                }}>
                  {barber.name[0]}
                  <span style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: '11px',
                    height: '11px',
                    borderRadius: '50%',
                    background: '#5cb88a',
                    border: '2px solid #0d0f14',
                    boxShadow: '0 0 8px #5cb88a'
                  }} />
                </div>
                <div>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.15rem', color: 'var(--text-primary)', fontWeight: 700, lineHeight: 1.2 }}>
                    {barber.name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {isWeek
                        ? `${barber.servicesCount} serv · ${barber.productsCount} prod (semana)`
                        : `${barber.todayServicesCount} serv · ${barber.todayProductsCount} prod (hoy)`}
                    </span>
                  </div>
                </div>
              </div>

              {/* View Switcher: Semana vs Hoy */}
              <div style={{
                display: 'inline-flex',
                background: 'rgba(0, 0, 0, 0.4)',
                padding: '3px',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}>
                <button
                  type="button"
                  onClick={() => toggleViewMode(barber.id, 'WEEK')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: 'none',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: isWeek ? 'linear-gradient(135deg, var(--gold) 0%, var(--gold-dim) 100%)' : 'transparent',
                    color: isWeek ? '#0a0a0a' : 'var(--text-muted)',
                    boxShadow: isWeek ? '0 2px 8px rgba(201, 169, 110, 0.3)' : 'none',
                  }}
                >
                  Semana
                </button>
                <button
                  type="button"
                  onClick={() => toggleViewMode(barber.id, 'TODAY')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: 'none',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    background: !isWeek ? 'linear-gradient(135deg, #5c9be0 0%, #3e73b0 100%)' : 'transparent',
                    color: !isWeek ? '#ffffff' : 'var(--text-muted)',
                    boxShadow: !isWeek ? '0 2px 8px rgba(92, 155, 224, 0.3)' : 'none',
                  }}
                >
                  Hoy
                </button>
              </div>
            </div>

            {/* ─── EN PRIMER PLANO Y MÁS GRANDE: TOTAL SEMANAL POR SERVICIOS Y PRODUCTOS EN MONTO ─── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.1rem' }}>
              
              {/* Bloque Destacado: Total Servicios (En Primer Plano y Más Grande) */}
              <div className="barber-stat-hero-service" style={{ padding: '1.1rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--gold-light)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    <Scissors size={14} color="var(--gold)" />
                    {isWeek ? 'Total Semanal por Servicios' : 'Servicios de Hoy'}
                  </span>
                  <span style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-secondary)',
                    background: 'rgba(201, 169, 110, 0.15)',
                    border: '1px solid rgba(201, 169, 110, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 600
                  }}>
                    {isWeek ? `${barber.servicesCount} atenciones` : `${barber.todayServicesCount} atenciones hoy`}
                  </span>
                </div>
                <div style={{
                  fontSize: '2.15rem',
                  fontWeight: 800,
                  color: '#f5e6c8',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.05,
                  textShadow: '0 0 25px rgba(201, 169, 110, 0.3)',
                  marginTop: '0.2rem'
                }}>
                  ${displayServicesAmount.toLocaleString('es-CO')}
                </div>
              </div>

              {/* Bloque Destacado: Total Productos Vendidos (En Primer Plano y Más Grande) */}
              <div className="barber-stat-hero-product" style={{ padding: '1.1rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#7ee8b1',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    <Package size={14} color="var(--success)" />
                    {isWeek ? 'Total Semanal por Productos Vendidos' : 'Productos de Hoy'}
                  </span>
                  <span style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-secondary)',
                    background: 'rgba(92, 184, 138, 0.15)',
                    border: '1px solid rgba(92, 184, 138, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 600
                  }}>
                    {isWeek ? `${barber.productsCount} vendidos` : `${barber.todayProductsCount} vendidos hoy`}
                  </span>
                </div>
                <div style={{
                  fontSize: '2.15rem',
                  fontWeight: 800,
                  color: '#b9f7d4',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.05,
                  textShadow: '0 0 25px rgba(92, 184, 138, 0.3)',
                  marginTop: '0.2rem'
                }}>
                  ${displayProductsAmount.toLocaleString('es-CO')}
                </div>
              </div>

            </div>

            {/* Total Producción Combinada de la tarjeta */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.25)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '10px',
              padding: '0.55rem 0.85rem',
              marginBottom: '0.85rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500, opacity: 0.75 }}>
                  {isWeek ? 'Total semana' : 'Total hoy'}
                </span>
                <span style={{ fontSize: '0.92rem', fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '-0.01em' }}>
                  ${displayTotalAmount.toLocaleString('es-CO')}
                </span>
              </div>

              {/* Barra de Proporción Interactiva (Servicios vs Productos) */}
              <div style={{
                height: '6px',
                background: 'rgba(255, 255, 255, 0.06)',
                borderRadius: '999px',
                overflow: 'hidden',
                display: 'flex',
                gap: '2px'
              }}>
                <div
                  title={`Servicios: ${Math.round(servicesRatio)}%`}
                  style={{
                    height: '100%',
                    width: `${servicesRatio}%`,
                    background: 'linear-gradient(90deg, #c9a96e, #dfc08a)',
                    transition: 'width 0.4s ease'
                  }}
                />
                <div
                  title={`Productos: ${Math.round(productsRatio)}%`}
                  style={{
                    height: '100%',
                    width: `${productsRatio}%`,
                    background: 'linear-gradient(90deg, #5cb88a, #7ee8b1)',
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                <span>✂️ Servicios: {Math.round(servicesRatio)}%</span>
                <span>📦 Productos: {Math.round(productsRatio)}%</span>
              </div>
            </div>

            {/* Comisión Resumida & Botón Desplegable */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '12px',
              padding: '0.65rem 0.85rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={14} color="#5c9be0" />
                  <span style={{ fontSize: '0.75rem', color: '#5c9be0', fontWeight: 600 }}>
                    Comisión Semanal: ${barber.commission.toLocaleString('es-CO')}
                  </span>
                </div>
                
                <button
                  type="button"
                  onClick={() => toggleExpand(barber.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.7rem',
                    padding: '2px 6px',
                    borderRadius: '6px',
                    transition: 'color 0.2s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <span>{isExpanded ? 'Ocultar' : 'Detalles'}</span>
                  {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>

              {/* Acordeón Expandible de Comisiones y Propinas */}
              {isExpanded && (
                <div className="animate-fade-in" style={{
                  marginTop: '0.65rem',
                  paddingTop: '0.65rem',
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  fontSize: '0.72rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>✂️ Comisión Servicios (40%):</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      ${barber.commServices.toLocaleString('es-CO')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>📦 Comisión Productos (15%):</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      ${barber.commProducts.toLocaleString('es-CO')}
                    </span>
                  </div>
                  {barber.tips > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--warning)', marginTop: '2px' }}>
                      <span>💰 Propinas Semanales:</span>
                      <span style={{ fontWeight: 600 }}>
                        +${barber.tips.toLocaleString('es-CO')}
                      </span>
                    </div>
                  )}
                  {barber.todayTips > 0 && !isWeek && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--warning)' }}>
                      <span>💰 Propinas Hoy:</span>
                      <span style={{ fontWeight: 600 }}>
                        +${barber.todayTips.toLocaleString('es-CO')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        );
      })}

      {barbers.length === 0 && (
        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
          No hay ventas registradas esta semana aún.
        </div>
      )}
    </div>
  );
}

