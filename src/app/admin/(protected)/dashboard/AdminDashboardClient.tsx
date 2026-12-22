'use client';

import { useState, useEffect, useCallback } from 'react';
import { BarChart2, DollarSign, Users, TrendingUp, CreditCard, Banknote, Smartphone, Trophy, Star, Award } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

type Period = 'day' | 'week' | 'month' | 'year' | 'all';

const PAYMENT_COLORS: Record<string, string> = {
  CASH:     '#5cb88a',
  CARD:     '#5c9be0',
  TRANSFER: '#a05ce0',
  UNKNOWN:  '#808080',
};

const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo', CARD: 'Tarjeta', TRANSFER: 'Transferencia', UNKNOWN: 'Sin dato (histórico Excel)',
};

const BARBER_COLORS = ['#c9a96e', '#5c9be0', '#5cb88a', '#e0a55c'];

export default function AdminDashboardClient() {
  const [period, setPeriod] = useState<Period>('week');
  const [data, setData] = useState<any>(null);
  const [bestWeeks, setBestWeeks] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [resData, resBest] = await Promise.all([
        fetch(`/api/analytics?period=${period}&source=all`),
        fetch('/api/analytics/best-weeks')
      ]);

      if (!resData.ok) {
        const err = await resData.json().catch(() => ({}));
        throw new Error(err.error || `Error ${resData.status}`);
      }
      const jsonData = await resData.json();
      setData(jsonData);

      if (resBest.ok) {
        const jsonBest = await resBest.json();
        setBestWeeks(jsonBest);
      }
    } catch (err: any) {
      setApiError(err.message || 'Error al cargar estadísticas');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period]);

  // eslint-disable-next-line
  useEffect(() => { fetchData(); }, [fetchData]);

  const pieData = data ? Object.entries(data.byPayment as Record<string,number>)
    .filter(([,v]) => v > 0)
    .map(([k, v]) => ({ name: PAYMENT_LABELS[k], value: v, key: k }))
    : [];

  const periodLabel: Record<Period, string> = {
    day: 'Hoy', week: 'Esta semana', month: 'Este mes', year: 'Este año', all: 'Histórico',
  };

  const kpiGroups = data ? {
    general: [
      { label: 'Ingresos Brutos', value: `$${(data.totalAmount||0).toLocaleString('es-CO')}`, icon: DollarSign, color: '#c9a96e' },
      { label: 'Utilidad Neta',   value: `$${(data.netIncome||0).toLocaleString('es-CO')}`,   icon: DollarSign, color: data.netIncome >= 0 ? 'var(--gold)' : 'var(--error)' },
      { label: 'Comisiones', value: `$${(data.totalCommissions||0).toLocaleString('es-CO')}`, icon: Users, color: '#e0a55c' },
      { label: 'Gastos', value: `$${(data.totalExpenses||0).toLocaleString('es-CO')}`, icon: Banknote, color: '#e05c5c' },
    ],
    operational: [
      { label: 'Total Propinas',  value: `$${(data.totalTips||0).toLocaleString('es-CO')}`,  icon: TrendingUp, color: '#5cb88a' },
      { label: 'Clientes Atendidos', value: data.count,                                       icon: Users,  color: '#5c9be0' },
    ],
    payments: [
      { label: 'Efectivo',        value: `$${(data.byPayment?.CASH||0).toLocaleString('es-CO')}`, icon: Banknote, color: '#5cb88a' },
      { label: 'Tarjeta',         value: `$${(data.byPayment?.CARD||0).toLocaleString('es-CO')}`, icon: CreditCard, color: '#5c9be0' },
      { label: 'Transferencia',   value: `$${(data.byPayment?.TRANSFER||0).toLocaleString('es-CO')}`, icon: Smartphone, color: '#a05ce0' },
      ...((data.byPayment?.UNKNOWN || 0) > 0
        ? [{ label: 'Sin dato (Excel)', value: `$${data.byPayment.UNKNOWN.toLocaleString('es-CO')}`, icon: BarChart2, color: '#808080' }]
        : []),
    ]
  } : null;

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1300px', margin: '0 auto' }}>

      {/* Header + Period Filter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>Panel de Estadísticas</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Vista: {periodLabel[period]}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(['day','week','month','year','all'] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={period === p ? 'btn-gold' : 'btn-ghost'}
              style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem' }}>
              {periodLabel[p]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
          Cargando datos...
        </div>
      ) : apiError ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="alert-error" style={{ display: 'inline-flex', maxWidth: '500px' }}>
            <span>⚠️</span>
            <div>
              <p style={{ fontWeight: 600 }}>Error al cargar estadísticas</p>
              <p style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '4px' }}>{apiError}</p>
            </div>
          </div>
          <br />
          <button onClick={fetchData} className="btn-ghost" style={{ marginTop: '1rem' }}>Reintentar</button>
        </div>
      ) : data && (
        <>
          {/* Récords de Ventas (Best Weeks) */}
          {bestWeeks && (
            <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '2rem', borderLeft: '4px solid var(--gold)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Trophy size={20} color="var(--gold)" />
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.2rem', color: 'var(--text-primary)' }}>
                  Récords de Ventas (Mejores Semanas)
                </h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                {/* Mes */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Del Mes</span>
                    <Star size={16} color="#5c9be0" />
                  </div>
                  {bestWeeks.month ? (
                    <>
                      <p style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                        ${bestWeeks.month.total.toLocaleString('es-CO')}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bestWeeks.month.label}</p>
                    </>
                  ) : <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Sin datos</p>}
                </div>

                {/* Año */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Del Año</span>
                    <Award size={16} color="#5cb88a" />
                  </div>
                  {bestWeeks.year ? (
                    <>
                      <p style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                        ${bestWeeks.year.total.toLocaleString('es-CO')}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bestWeeks.year.label}</p>
                    </>
                  ) : <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Sin datos</p>}
                </div>

                {/* Histórico */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(201,169,110,0.3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 600 }}>Histórico</span>
                    <Trophy size={16} color="var(--gold)" />
                  </div>
                  {bestWeeks.all ? (
                    <>
                      <p style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--gold)', marginTop: '0.25rem' }}>
                        ${bestWeeks.all.total.toLocaleString('es-CO')}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bestWeeks.all.label}</p>
                    </>
                  ) : <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Sin datos</p>}
                </div>
              </div>
            </div>
          )}

          {data.expenseCoverage?.monthsMissingExpenses > 0 && (
            <div className="alert-error" style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span>⚠️</span>
              <p style={{ fontSize: '0.85rem' }}>
                {data.expenseCoverage.monthsMissingExpenses} de {data.expenseCoverage.monthsWithSales} meses de este período no tienen gastos cargados,
                por lo que la <strong>Utilidad Neta</strong> está sobreestimada. Cárgalos en la sección Gastos.
              </p>
            </div>
          )}

          {/* KPI Sections */}
          {kpiGroups && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginBottom: '2.5rem' }}>
              
              {/* General Performance */}
              <div>
                <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Desempeño General</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  {kpiGroups.general.map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="kpi-card" style={{ padding: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                          <p style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.3rem' }}>{value}</p>
                        </div>
                        <div style={{ padding: '0.6rem', borderRadius: '10px', background: `${color}15` }}>
                          <Icon size={20} color={color} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Operativa & Pagos */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                <div>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Operativa y Clientes</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                    {kpiGroups.operational.map(({ label, value, icon: Icon, color }) => (
                      <div key={label} className="kpi-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                            <p style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.2rem' }}>{value}</p>
                          </div>
                          <div style={{ padding: '0.5rem', borderRadius: '8px', background: `${color}15` }}>
                            <Icon size={16} color={color} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Métodos de Pago</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                    {kpiGroups.payments.map(({ label, value, icon: Icon, color }) => (
                      <div key={label} className="kpi-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                            <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.2rem' }}>{value}</p>
                          </div>
                          <div style={{ padding: '0.4rem', borderRadius: '8px', background: `${color}15` }}>
                            <Icon size={14} color={color} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
            </div>
          )}

          {period !== 'day' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              {/* Daily chart */}
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  {period === 'year' ? 'Ingresos por Mes' : period === 'all' ? 'Ingresos por Año' : 'Ingresos por Día'}
                </h2>
                {data.daily?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={data.daily}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="date" stroke="#606060" fontSize={11} />
                      <YAxis stroke="#606060" fontSize={11} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ background: '#1e1e1e', border: '1px solid rgba(201,169,110,0.2)', borderRadius: '10px' }}
                        formatter={(v: number) => [`$${v.toLocaleString('es-CO')}`, 'Total']} />
                      <Bar dataKey="total" radius={[4,4,0,0]}>
                        {data.daily.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={BARBER_COLORS[index % BARBER_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>Sin datos para este período</p>}
              </div>
            </div>
          )}

          {/* Barber breakdown */}
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1.25rem' }}>
              Producción por Barbero
            </h2>
            {data.byBarber?.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.byBarber} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" stroke="#606060" fontSize={11} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" stroke="#606060" fontSize={12} width={80} />
                    <Tooltip contentStyle={{ background: '#1e1e1e', border: '1px solid rgba(201,169,110,0.2)', borderRadius: '10px' }}
                      formatter={(v: number) => [`$${v.toLocaleString('es-CO')}`, '']} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar dataKey="services" name="Servicios" stackId="a" fill="#c9a96e" radius={[0,0,0,0]} />
                    <Bar dataKey="products" name="Productos" stackId="a" fill="#5c9be0" radius={[0,4,4,0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div style={{ marginTop: '1.5rem', overflowX: 'auto' }}>
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>Barbero</th><th>Clientes</th><th>Servicios</th><th>Productos</th><th>Propinas</th><th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byBarber.map((b: any) => (
                        <tr key={b.name}>
                          <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{b.name}</td>
                          <td>{b.clients}</td>
                          <td>${(b.services||0).toLocaleString('es-CO')}</td>
                          <td>${(b.products||0).toLocaleString('es-CO')}</td>
                          <td style={{ color: 'var(--success)' }}>${(b.tips||0).toLocaleString('es-CO')}</td>
                          <td style={{ color: 'var(--gold)', fontWeight: 700 }}>${(b.total||0).toLocaleString('es-CO')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>Sin datos para este período</p>}
          </div>
        </>
      )}
    </div>
  );
}
