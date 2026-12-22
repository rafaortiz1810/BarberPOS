'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { FileBarChart, Download, TrendingUp, TrendingDown, Users, Scissors, Package, DollarSign, CalendarDays, Gauge } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

type Group = 'day' | 'week' | 'month' | 'year';

const BARBER_COLORS: Record<string, string> = { DemoA: '#c9a96e', DemoB: '#5c9be0', DemoC: '#5cb88a' };
const FALLBACK_COLORS = ['#a05ce0', '#e0a55c', '#e05c5c'];
const GROUP_LABEL: Record<Group, string> = { day: 'Día', week: 'Semana', month: 'Mes', year: 'Año' };

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const money = (n: number) => `$${Math.round(n || 0).toLocaleString('es-CO')}`;
const num = (n: number) => (n || 0).toLocaleString('es-CO');

function presetRange(id: string, coverageFirst: string | null): { from: string; to: string; group: Group } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  switch (id) {
    case 'today': return { from: ymd(today), to: ymd(today), group: 'day' };
    case 'week': { const s = addDays(today, -today.getDay()); return { from: ymd(s), to: ymd(addDays(s, 6)), group: 'day' }; }
    case 'lastweek': { const s = addDays(today, -today.getDay() - 7); return { from: ymd(s), to: ymd(addDays(s, 6)), group: 'day' }; }
    case 'month': return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)), group: 'day' };
    case 'lastmonth': return { from: ymd(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: ymd(new Date(now.getFullYear(), now.getMonth(), 0)), group: 'day' };
    case '90': return { from: ymd(addDays(today, -89)), to: ymd(today), group: 'week' };
    case 'year': return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31`, group: 'month' };
    case 'lastyear': return { from: `${now.getFullYear() - 1}-01-01`, to: `${now.getFullYear() - 1}-12-31`, group: 'month' };
    default: return { from: coverageFirst || `${now.getFullYear()}-01-01`, to: ymd(today), group: 'year' };
  }
}

const PRESETS = [
  { id: 'today', label: 'Hoy' }, { id: 'week', label: 'Esta semana' }, { id: 'lastweek', label: 'Semana pasada' },
  { id: 'month', label: 'Este mes' }, { id: 'lastmonth', label: 'Mes pasado' }, { id: '90', label: 'Últimos 90 días' },
  { id: 'year', label: 'Este año' }, { id: 'lastyear', label: 'Año pasado' }, { id: 'all', label: 'Todo el histórico' },
];

function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev) return <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>sin período previo</span>;
  const pct = ((cur - prev) / prev) * 100;
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span style={{ fontSize: '0.7rem', color: up ? 'var(--success)' : 'var(--error)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <Icon size={12} /> {up ? '+' : ''}{pct.toFixed(1)}% vs período anterior
    </span>
  );
}

export default function ReportsPage() {
  const initial = useMemo(() => presetRange('month', null), []);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [group, setGroup] = useState<Group>(initial.group);
  const [barber, setBarber] = useState('all');
  const [preset, setPreset] = useState('month');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const qs = useMemo(() => `from=${from}&to=${to}&group=${group}&barber=${encodeURIComponent(barber)}`, [from, to, group, barber]);

  const load = useCallback(async () => {
    if (!from || !to) return;
    if (from > to) { setError('La fecha "Desde" no puede ser posterior a "Hasta".'); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports?${qs}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Error ${res.status}`);
      setData(json);
    } catch (e: any) {
      setError(e.message || 'No se pudo cargar el reporte');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [qs, from, to]);

  // eslint-disable-next-line
  useEffect(() => { load(); }, [load]);

  const applyPreset = (id: string) => {
    const r = presetRange(id, data?.coverage?.first ?? null);
    setPreset(id); setFrom(r.from); setTo(r.to); setGroup(r.group);
  };

  const barbers: string[] = data?.barbers ?? [];
  const color = (b: string, i: number) => BARBER_COLORS[b] || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
  const chartData = (data?.series ?? []).map((r: any) => ({
    label: r.label,
    ...Object.fromEntries(barbers.map(b => [b, (r.barbers[b]?.services ?? 0) + (r.barbers[b]?.products ?? 0)])),
  }));
  const t = data?.totals;

  const label: React.CSSProperties = { fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 4 };

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileBarChart size={26} /> Reportes
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            Producción, clientes y ventas de productos por día, semana, mes o año — por barbero y por rango de fechas.
            {data?.coverage?.first && ` Datos disponibles: ${data.coverage.first} → ${data.coverage.last}.`}
          </p>
        </div>
        <a href={`/api/reports?${qs}&format=xlsx`} className="btn-ghost" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
          <Download size={14} /> Exportar a Excel
        </a>
      </div>

      {/* Filtros */}
      <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {PRESETS.map(p => (
            <button key={p.id} onClick={() => applyPreset(p.id)} className={preset === p.id ? 'btn-gold' : 'btn-ghost'} style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem' }}>
              {p.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={label}><CalendarDays size={11} style={{ verticalAlign: -1 }} /> Desde</label>
            <input type="date" className="input-gold" value={from} max={to} onChange={e => { setFrom(e.target.value); setPreset(''); }} />
          </div>
          <div>
            <label style={label}><CalendarDays size={11} style={{ verticalAlign: -1 }} /> Hasta</label>
            <input type="date" className="input-gold" value={to} min={from} onChange={e => { setTo(e.target.value); setPreset(''); }} />
          </div>
          <div>
            <label style={label}>Barbero</label>
            <select className="input-gold" value={barber} onChange={e => setBarber(e.target.value)}>
              <option value="all">Todos</option>
              {barbers.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label style={label}>Agrupar por</label>
            <div style={{ display: 'flex', gap: 4 }}>
              {(Object.keys(GROUP_LABEL) as Group[]).map(g => (
                <button key={g} onClick={() => setGroup(g)} className={group === g ? 'btn-gold' : 'btn-ghost'} style={{ flex: 1, padding: '0.5rem 0.25rem', fontSize: '0.78rem' }}>
                  {GROUP_LABEL[g]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: '1rem' }}><span>⚠️</span><p>{error}</p></div>}
      {loading && !data && <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Cargando…</div>}

      {data && t && (
        <div style={{ opacity: loading ? 0.55 : 1, transition: 'opacity .15s' }}>
          {/* KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            {[
              { l: 'Producción total', v: money(t.production), i: DollarSign, c: '#c9a96e', extra: <Delta cur={t.production} prev={data.previous.production} /> },
              { l: 'Venta de servicios', v: money(t.services), i: Scissors, c: '#5c9be0', extra: null },
              { l: 'Venta de productos', v: money(t.products), i: Package, c: '#5cb88a', extra: <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{num(t.productSales)} ventas</span> },
              { l: 'Clientes atendidos', v: num(t.clients), i: Users, c: '#e0a55c', extra: <Delta cur={t.clients} prev={data.previous.clients} /> },
              { l: 'Ticket promedio', v: money(t.avgTicket), i: Gauge, c: '#a05ce0', extra: <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>servicios ÷ clientes</span> },
              { l: 'Días con ventas', v: num(t.workedDays), i: CalendarDays, c: '#5c9be0', extra: <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.avgClientsPerDay} clientes/día · {money(t.avgProductionPerDay)}/día</span> },
            ].map(({ l, v, i: Icon, c, extra }) => (
              <div key={l} className="kpi-card" style={{ padding: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{l}</p>
                    <p style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0.25rem 0' }}>{v}</p>
                    {extra}
                  </div>
                  <div style={{ padding: '0.55rem', borderRadius: 10, background: `${c}15`, height: 'fit-content' }}><Icon size={18} color={c} /></div>
                </div>
              </div>
            ))}
          </div>

          {/* Medios de pago */}
          <div className="glass-card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>Medios de pago</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
              {[
                { k: 'CASH', l: 'Efectivo', c: '#5cb88a' },
                { k: 'CARD', l: 'Tarjeta', c: '#5c9be0' },
                { k: 'TRANSFER', l: 'Transferencia', c: '#a05ce0' },
                { k: 'UNKNOWN', l: 'Sin dato (histórico Excel)', c: '#808080' },
              ].map(({ k, l, c }) => {
                const v = t.pay?.[k] ?? 0;
                const total = Object.values((t.pay ?? {}) as Record<string, number>).reduce((a, b) => a + b, 0);
                const pct = total ? (v / total) * 100 : 0;
                return (
                  <div key={k}>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{l}</p>
                    <p style={{ fontSize: '1.2rem', fontWeight: 700, color: v ? 'var(--text-primary)' : 'var(--text-muted)' }}>{money(v)}</p>
                    <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)', marginTop: 6 }}>
                      <div style={{ height: '100%', width: `${pct}%`, borderRadius: 2, background: c, boxShadow: `0 0 8px ${c}`, transition: 'width .4s ease' }} />
                    </div>
                    <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 3 }}>{pct.toFixed(1)}%</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gráfico */}
          <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
              Producción por {GROUP_LABEL[group].toLowerCase()} {barber === 'all' ? '(por barbero)' : `— ${barber}`}
            </h2>
            {chartData.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="label" stroke="#606060" fontSize={10} interval="preserveStartEnd" />
                  <YAxis stroke="#606060" fontSize={11} tickFormatter={v => (v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(v % 1_000_000 ? 1 : 0)}M` : `$${(v / 1000).toFixed(0)}k`)} />
                  <Tooltip contentStyle={{ background: '#1e1e1e', border: '1px solid rgba(201,169,110,0.2)', borderRadius: 10 }} formatter={(v: number) => money(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {barbers.filter(b => barber === 'all' || b === barber).map((b, i) => <Bar key={b} dataKey={b} stackId="a" fill={color(b, i)} />)}
                </BarChart>
              </ResponsiveContainer>
            ) : <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>Sin ventas en este rango.</p>}
          </div>

          {/* Por barbero */}
          <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>Resumen por barbero</h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="table-base">
                <thead><tr><th>Barbero</th><th>Clientes</th><th>Servicios</th><th>Productos</th><th>Producción</th><th>Propinas</th><th>Participación</th></tr></thead>
                <tbody>
                  {data.byBarber.map((b: any) => (
                    <tr key={b.name}>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{b.name}</td>
                      <td>{num(b.clients)}</td><td>{money(b.services)}</td><td>{money(b.products)}</td>
                      <td style={{ color: 'var(--gold)', fontWeight: 700 }}>{money(b.production)}</td>
                      <td>{b.tips ? money(b.tips) : '—'}</td><td>{b.share}%</td>
                    </tr>
                  ))}
                  {data.byBarber.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Sin datos</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detalle por período */}
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
              Detalle por {GROUP_LABEL[group].toLowerCase()} ({data.series.length})
            </h2>
            <div style={{ overflowX: 'auto', maxHeight: 520, overflowY: 'auto' }}>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Período</th><th>Clientes</th><th>Servicios</th><th>Productos</th><th>Producción</th>
                    {barbers.map(b => <th key={b}>{b}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.series.map((r: any) => (
                    <tr key={r.key}>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>{r.label}</td>
                      <td>{num(r.clients)}</td><td>{money(r.services)}</td><td>{money(r.products)}</td>
                      <td style={{ color: 'var(--gold)', fontWeight: 700 }}>{money(r.production)}</td>
                      {barbers.map(b => {
                        const x = r.barbers[b];
                        return <td key={b} style={{ whiteSpace: 'nowrap' }}>{x ? `${money(x.services + x.products)} · ${num(x.clients)} cl.` : '—'}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
                {data.series.length > 1 && (
                  <tfoot>
                    <tr style={{ fontWeight: 700 }}>
                      <td>Total</td><td>{num(t.clients)}</td><td>{money(t.services)}</td><td>{money(t.products)}</td>
                      <td style={{ color: 'var(--gold)' }}>{money(t.production)}</td>
                      {barbers.map(b => { const x = data.byBarber.find((y: any) => y.name === b); return <td key={b}>{x ? `${money(x.production)} · ${num(x.clients)} cl.` : '—'}</td>; })}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
              El histórico 2022–oct 2026 proviene de las planillas Excel, que no registran medio de pago ni propinas.
              &quot;Producción&quot; = venta de servicios + venta de productos.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
