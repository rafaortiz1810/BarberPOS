'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Minus, DollarSign, Users, Scissors, CreditCard,
  ArrowLeftRight, Search, Calendar, History, Sparkles, CheckSquare, Square
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────── */
interface PeriodStats {
  label: string;
  from: string;
  to: string;
  totalAmount: number;
  totalTips: number;
  clientsCount: number;
  totalCommissions: number;
  serviceRevenue: number;
  productRevenue: number;
  byBarber: { name: string; total: number; services: number; products: number; clients: number; tips: number }[];
  byPayment: Record<string, number>;
  daily: { date: string; total: number }[];
  dailyByDayIndex?: Record<number, number>;
}

interface TwoPeriodsData {
  type: 'TWO_PERIODS';
  periodA: PeriodStats;
  periodB: PeriodStats;
  deltas: Record<string, { absolute: number; percent: number | null }>;
}

interface MonthMultiyearResult extends PeriodStats {
  year: number;
  daysInMonth: number;
}

interface MonthMultiyearData {
  type: 'MONTH_MULTIYEAR';
  month: number;
  monthLabel: string;
  years: number[];
  results: MonthMultiyearResult[];
  comparisons: {
    year: number;
    label: string;
    totalAmountDiff: number;
    totalAmountPct: number | null;
    clientsCountDiff: number;
    clientsCountPct: number | null;
  }[];
}

/* ─── Constants ──────────────────────────────────────────────── */
const PALETTE = [
  '#c9a96e', // Gold (Principal)
  '#5c9be0', // Blue
  '#5cb88a', // Green
  '#e0a55c', // Amber
  '#a05ce0', // Purple
  '#e05c8a', // Pink
];

const COLORS = {
  A:   '#c9a96e',
  B:   '#5c9be0',
  pos: '#5cb88a',
  neg: '#e05c5c',
};

const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo', CARD: 'Tarjeta', TRANSFER: 'Transferencia',
};

const MONTH_NAMES = [
  { value: 1,  label: 'Enero' },
  { value: 2,  label: 'Febrero' },
  { value: 3,  label: 'Marzo' },
  { value: 4,  label: 'Abril' },
  { value: 5,  label: 'Mayo' },
  { value: 6,  label: 'Junio' },
  { value: 7,  label: 'Julio' },
  { value: 8,  label: 'Agosto' },
  { value: 9,  label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const AVAILABLE_YEARS = [2026, 2025, 2024, 2023, 2022];

/* ─── Helpers ────────────────────────────────────────────────── */
function fmt(n: number) {
  return `$${Math.round(n || 0).toLocaleString('es-CO')}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function subtractDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function firstOfMonth(date: string) {
  return `${date.slice(0, 7)}-01`;
}

function lastOfMonth(date: string) {
  const [y, m] = date.split('-').map(Number);
  return new Date(y, m, 0).toISOString().slice(0, 10);
}

/* ─── Delta Badge ────────────────────────────────────────────── */
function DeltaBadge({ delta, unit = '$' }: { delta: { absolute: number; percent: number | null }; unit?: string }) {
  const abs    = delta.absolute;
  const pct    = delta.percent;
  const isZero = abs === 0;
  const isPos  = abs > 0;
  const color  = isZero ? 'var(--text-muted)' : isPos ? COLORS.pos : COLORS.neg;
  const Icon   = isZero ? Minus : isPos ? TrendingUp : TrendingDown;
  const sign   = isPos ? '+' : '';

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color }}>
      <Icon size={13} />
      {unit === '$' ? `${sign}${fmt(Math.abs(abs))}` : `${sign}${Math.abs(abs).toLocaleString('es-CO')}`}
      {pct !== null && (
        <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>({sign}{Math.abs(pct).toFixed(1)}%)</span>
      )}
    </span>
  );
}

/* ─── KPI Card ───────────────────────────────────────────────── */
function KpiCompare({
  label, icon: Icon, iconColor, valA, valB, delta, unit = '$',
}: {
  label: string; icon: any; iconColor: string;
  valA: number; valB: number;
  delta: { absolute: number; percent: number | null };
  unit?: string;
}) {
  const fv = (v: number) => unit === '$' ? fmt(v) : (v || 0).toLocaleString('es-CO');
  return (
    <div className="glass-card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
        <div style={{ padding: '0.4rem', borderRadius: '8px', background: `${iconColor}15` }}>
          <Icon size={15} color={iconColor} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <div>
          <p style={{ fontSize: '0.65rem', color: COLORS.A, fontWeight: 600, marginBottom: '2px' }}>Período A</p>
          <p style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>{fv(valA)}</p>
        </div>
        <div>
          <p style={{ fontSize: '0.65rem', color: COLORS.B, fontWeight: 600, marginBottom: '2px' }}>Período B</p>
          <p style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>{fv(valB)}</p>
        </div>
      </div>
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.5rem' }}>
        <DeltaBadge delta={delta} unit={unit} />
      </div>
    </div>
  );
}

/* ─── Tooltip ────────────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e1e1e', border: '1px solid rgba(201,169,110,0.2)', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.8rem' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: '0.4rem' }}>{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.fill || p.stroke || p.color, fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? fmt(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

/* ─── Date Range Picker ──────────────────────────────────────── */
function DateRangePicker({
  label, color, from, to,
  onFromChange, onToChange,
}: {
  label: string; color: string;
  from: string; to: string;
  onFromChange: (v: string) => void;
  onToChange:   (v: string) => void;
}) {
  const t = today();

  const quick = [
    { label: 'Hoy',          fn: () => { onFromChange(t);                    onToChange(t);             } },
    { label: 'Ayer',         fn: () => { const y = subtractDays(t, 1); onFromChange(y); onToChange(y); } },
    { label: 'Esta semana',  fn: () => {
        const d = new Date(); const day = d.getDay();
        const sun = subtractDays(t, day); const sat = subtractDays(t, day - 6);
        onFromChange(sun); onToChange(sat > t ? t : sat);
    }},
    { label: 'Este mes',     fn: () => { onFromChange(firstOfMonth(t)); onToChange(t); } },
    { label: 'Mes pasado',   fn: () => {
        const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
        const iso = d.toISOString().slice(0, 10);
        onFromChange(firstOfMonth(iso)); onToChange(lastOfMonth(iso));
    }},
    { label: 'Mismo mes año ant.', fn: () => {
        const curM = t.slice(5, 7);
        const prevY = parseInt(t.slice(0, 4), 10) - 1;
        const fromIso = `${prevY}-${curM}-01`;
        onFromChange(fromIso);
        onToChange(lastOfMonth(fromIso));
    }},
    { label: 'Últ. 30 días', fn: () => { onFromChange(subtractDays(t, 29)); onToChange(t); } },
    { label: 'Este año',     fn: () => { onFromChange(`${new Date().getFullYear()}-01-01`); onToChange(t); } },
  ];

  return (
    <div style={{
      background: `${color}08`,
      border: `1px solid ${color}30`,
      borderRadius: '12px',
      padding: '1rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.85rem' }}>
        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: color }} />
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '0.85rem' }}>
        <div>
          <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Desde
          </label>
          <input
            type="date"
            value={from}
            max={to || t}
            onChange={e => onFromChange(e.target.value)}
            className="input-gold"
            style={{ fontSize: '0.85rem', padding: '0.5rem 0.65rem', width: '100%', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Hasta
          </label>
          <input
            type="date"
            value={to}
            min={from}
            max={t}
            onChange={e => onToChange(e.target.value)}
            className="input-gold"
            style={{ fontSize: '0.85rem', padding: '0.5rem 0.65rem', width: '100%', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
        {quick.map(q => (
          <button
            key={q.label}
            type="button"
            onClick={q.fn}
            style={{
              fontSize: '0.68rem', padding: '3px 8px',
              borderRadius: '999px',
              border: `1px solid ${color}30`,
              background: `${color}0d`,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseOver={e => { e.currentTarget.style.background = `${color}25`; e.currentTarget.style.color = color; }}
            onMouseOut={e  => { e.currentTarget.style.background = `${color}0d`; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            {q.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */
export default function MetricsClient() {
  const t = today();
  const currentMonthNum = new Date().getMonth() + 1; // 1-12

  // Pestaña activa: 'MONTH_VS_YEARS' o 'CALENDAR'
  const [activeTab, setActiveTab] = useState<'MONTH_VS_YEARS' | 'CALENDAR'>('MONTH_VS_YEARS');

  // Estado para MODO MES VS AÑOS ANTERIORES
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonthNum);
  const [selectedYears, setSelectedYears] = useState<number[]>([2026, 2025, 2024, 2023]);

  // Estado para MODO CALENDARIO LIBRE (2 períodos)
  const defaultFromA = firstOfMonth(t);
  const defaultFromB = (() => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  })();
  const defaultToB = lastOfMonth(defaultFromB);

  const [fromA, setFromA] = useState(defaultFromA);
  const [toA,   setToA]   = useState(t);
  const [fromB, setFromB] = useState(defaultFromB);
  const [toB,   setToB]   = useState(defaultToB);

  // Estados de datos
  const [twoPeriodsData, setTwoPeriodsData] = useState<TwoPeriodsData | null>(null);
  const [multiYearData,  setMultiYearData]  = useState<MonthMultiyearData | null>(null);
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState<string | null>(null);

  /* ── Fetch Comparativa Mes vs Años Anteriores ── */
  const fetchMonthComparison = useCallback(async () => {
    if (selectedYears.length === 0) {
      setError('Selecciona al menos un año para comparar.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const sortedYears = [...selectedYears].sort((a, b) => b - a);
      const url = `/api/analytics/compare?monthCompare=true&month=${selectedMonth}&years=${sortedYears.join(',')}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Error ${res.status}`);
      }
      const data = await res.json();
      setMultiYearData(data);
    } catch (e: any) {
      setError(e.message || 'Error al cargar comparativa');
      setMultiYearData(null);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYears]);

  /* ── Fetch Calendario 2 Períodos ── */
  const fetchTwoPeriodsComparison = useCallback(async () => {
    if (!fromA || !toA || !fromB || !toB) {
      setError('Completa las cuatro fechas antes de comparar.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url = `/api/analytics/compare?fromA=${fromA}&toA=${toA}&fromB=${fromB}&toB=${toB}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Error ${res.status}`);
      }
      const data = await res.json();
      setTwoPeriodsData(data);
    } catch (e: any) {
      setError(e.message || 'Error al cargar comparativa');
      setTwoPeriodsData(null);
    } finally {
      setLoading(false);
    }
  }, [fromA, toA, fromB, toB]);

  // Carga inicial automática de Mes en curso vs Años anteriores
  useEffect(() => {
    fetchMonthComparison();
  }, [fetchMonthComparison]);

  const toggleYear = (yr: number) => {
    if (selectedYears.includes(yr)) {
      if (selectedYears.length === 1) return; // Mantener al menos 1
      setSelectedYears(selectedYears.filter(y => y !== yr));
    } else {
      setSelectedYears([...selectedYears, yr]);
    }
  };

  /* ── Preparar datos para gráficos de Mes vs Años Anteriores ── */
  const multiYearOverviewBarData = multiYearData ? multiYearData.results.map((r, idx) => ({
    year: r.year.toString(),
    label: r.label,
    total: r.totalAmount,
    servicios: r.serviceRevenue,
    productos: r.productRevenue,
    propinas: r.totalTips,
    clientes: r.clientsCount,
    fill: PALETTE[idx % PALETTE.length],
  })) : [];

  // Superposición diaria del mes (Día 1 al 31) año tras año
  const multiYearDailyOverlay = multiYearData ? (() => {
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    return days.map(day => {
      const row: any = { day: `Día ${day}` };
      multiYearData.results.forEach(r => {
        row[r.year.toString()] = r.dailyByDayIndex?.[day] ?? null;
      });
      return row;
    });
  })() : [];

  // Barberos multianual
  const multiYearBarberData = multiYearData ? (() => {
    const barberMap: Record<string, any> = {};
    multiYearData.results.forEach(r => {
      r.byBarber.forEach(b => {
        if (!barberMap[b.name]) barberMap[b.name] = { name: b.name };
        barberMap[b.name][r.year.toString()] = b.total;
      });
    });
    return Object.values(barberMap);
  })() : [];

  /* ── Preparar datos para Modo Calendario ── */
  const barberDataTwo = twoPeriodsData ? (() => {
    const names = Array.from(new Set([
      ...twoPeriodsData.periodA.byBarber.map(b => b.name),
      ...twoPeriodsData.periodB.byBarber.map(b => b.name),
    ]));
    return names.map(name => {
      const a = twoPeriodsData.periodA.byBarber.find(b => b.name === name);
      const b = twoPeriodsData.periodB.byBarber.find(b => b.name === name);
      return {
        name,
        A: a?.total || 0, B: b?.total || 0,
        clientsA: a?.clients || 0, clientsB: b?.clients || 0,
        tipsA: a?.tips || 0, tipsB: b?.tips || 0,
      };
    });
  })() : [];

  const paymentDataTwo = twoPeriodsData
    ? Object.keys(PAYMENT_LABELS).map(k => ({
        name: PAYMENT_LABELS[k],
        A: twoPeriodsData.periodA.byPayment[k] || 0,
        B: twoPeriodsData.periodB.byPayment[k] || 0,
      }))
    : [];

  const typeDataTwo = twoPeriodsData ? [
    { name: 'Servicios', A: twoPeriodsData.periodA.serviceRevenue, B: twoPeriodsData.periodB.serviceRevenue },
    { name: 'Productos', A: twoPeriodsData.periodA.productRevenue, B: twoPeriodsData.periodB.productRevenue },
    { name: 'Propinas',  A: twoPeriodsData.periodA.totalTips,      B: twoPeriodsData.periodB.totalTips      },
  ] : [];

  const radarDataTwo = twoPeriodsData ? (() => {
    const names = Array.from(new Set([
      ...twoPeriodsData.periodA.byBarber.map(b => b.name),
      ...twoPeriodsData.periodB.byBarber.map(b => b.name),
    ]));
    return names.map(name => ({
      name,
      A: twoPeriodsData.periodA.byBarber.find(b => b.name === name)?.total || 0,
      B: twoPeriodsData.periodB.byBarber.find(b => b.name === name)?.total || 0,
    }));
  })() : [];

  const mergedDailyTwo = twoPeriodsData ? (() => {
    const maxLen = Math.max(twoPeriodsData.periodA.daily.length, twoPeriodsData.periodB.daily.length);
    return Array.from({ length: maxLen }, (_, i) => ({
      idx: `Día ${i + 1}`,
      A:   twoPeriodsData.periodA.daily[i]?.total ?? null,
      B:   twoPeriodsData.periodB.daily[i]?.total ?? null,
      labelA: twoPeriodsData.periodA.daily[i]?.date ?? '',
      labelB: twoPeriodsData.periodB.daily[i]?.date ?? '',
    }));
  })() : [];

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1300px', margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ArrowLeftRight size={24} color="var(--gold)" />
            Métricas de Comparación
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
            Compara la producción del mes seleccionado versus años anteriores o escoge rangos exactos en el calendario
          </p>
        </div>

        {/* Pestañas de modo */}
        <div style={{
          display: 'flex',
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(201,169,110,0.25)',
          borderRadius: '10px',
          padding: '4px',
          gap: '4px'
        }}>
          <button
            onClick={() => setActiveTab('MONTH_VS_YEARS')}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '0.45rem 1rem', fontSize: '0.8rem', fontWeight: 600,
              borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: activeTab === 'MONTH_VS_YEARS' ? 'var(--gold)' : 'transparent',
              color: activeTab === 'MONTH_VS_YEARS' ? '#0a0a0a' : 'var(--text-muted)',
              transition: 'all 0.15s ease',
            }}
          >
            <History size={14} />
            Mes vs Años Anteriores
          </button>
          <button
            onClick={() => {
              setActiveTab('CALENDAR');
              if (!twoPeriodsData) fetchTwoPeriodsComparison();
            }}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '0.45rem 1rem', fontSize: '0.8rem', fontWeight: 600,
              borderRadius: '8px', border: 'none', cursor: 'pointer',
              background: activeTab === 'CALENDAR' ? 'var(--gold)' : 'transparent',
              color: activeTab === 'CALENDAR' ? '#0a0a0a' : 'var(--text-muted)',
              transition: 'all 0.15s ease',
            }}
          >
            <Calendar size={14} />
            Calendario Libre (2 Períodos)
          </button>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* 1. MODO: MES VS AÑOS ANTERIORES                               */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {activeTab === 'MONTH_VS_YEARS' && (
        <>
          {/* Panel de Filtros para Mes vs Años */}
          <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1rem' }}>
              <Sparkles size={16} color="var(--gold)" />
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Configurar Comparativa Anual por Mes
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              
              {/* Selector de Mes */}
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>
                  1. Selecciona el Mes a Comparar
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
                  {MONTH_NAMES.map(m => {
                    const isSelected = selectedMonth === m.value;
                    const isCurrent = currentMonthNum === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setSelectedMonth(m.value)}
                        style={{
                          padding: '0.45rem 0.25rem',
                          fontSize: '0.75rem',
                          borderRadius: '6px',
                          border: isSelected ? '1px solid var(--gold)' : '1px solid rgba(255,255,255,0.08)',
                          background: isSelected ? 'rgba(201,169,110,0.18)' : 'rgba(255,255,255,0.02)',
                          color: isSelected ? 'var(--gold-light)' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          fontWeight: isSelected ? 700 : 500,
                          transition: 'all 0.15s ease',
                          position: 'relative',
                        }}
                      >
                        {m.label}
                        {isCurrent && (
                          <span style={{
                            position: 'absolute', top: '2px', right: '4px',
                            width: '4px', height: '4px', borderRadius: '50%', background: '#5cb88a'
                          }} title="Mes en curso" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selector de Años (Checkbox) */}
              <div>
                <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>
                  2. Años a Comparar
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {AVAILABLE_YEARS.map(yr => {
                    const isChecked = selectedYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleYear(yr)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.8rem',
                          borderRadius: '8px',
                          border: isChecked ? '1px solid var(--gold)' : '1px solid rgba(255,255,255,0.08)',
                          background: isChecked ? 'rgba(201,169,110,0.15)' : 'rgba(255,255,255,0.02)',
                          color: isChecked ? 'var(--gold)' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: isChecked ? 700 : 500,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isChecked ? <CheckSquare size={14} color="var(--gold)" /> : <Square size={14} />}
                        {yr}
                      </button>
                    );
                  })}
                </div>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Puedes comparar el mes en curso o cualquier otro mes histórico contra todos los años disponibles en el sistema.
                </p>
              </div>

            </div>

            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={fetchMonthComparison}
                disabled={loading}
                className="btn-gold"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', padding: '0.55rem 1.4rem' }}
              >
                <Search size={15} />
                {loading ? 'Consultando...' : 'Generar Comparativa Anual'}
              </button>
            </div>
          </div>

          {/* Resultados Mes vs Años */}
          {!loading && multiYearData && (
            <>
              {/* Tarjetas resumen por cada año */}
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(240px, 1fr))`, gap: '1rem', marginBottom: '1.5rem' }}>
                {multiYearData.results.map((r, idx) => {
                  const color = PALETTE[idx % PALETTE.length];
                  const comp = multiYearData.comparisons.find(c => c.year === r.year);
                  return (
                    <div key={r.year} className="glass-card" style={{ padding: '1.25rem', borderTop: `3px solid ${color}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {r.label}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          {r.clientsCount} clientes
                        </span>
                      </div>

                      <p style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0.25rem 0' }}>
                        {fmt(r.totalAmount)}
                      </p>

                      <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                        <span>Serv: {fmt(r.serviceRevenue)}</span>
                        <span>Prod: {fmt(r.productRevenue)}</span>
                      </div>

                      {/* Comparativa vs el año más reciente */}
                      {idx > 0 && comp && (
                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                          <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                            Vs. {multiYearData.results[0].year}:
                          </p>
                          <DeltaBadge delta={{ absolute: -comp.totalAmountDiff, percent: comp.totalAmountPct ? -comp.totalAmountPct : null }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Gráficos de Producción Multianual */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                
                {/* Barras: Comparativa Total por Año */}
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Ingresos Totales en {multiYearData.monthLabel} por Año
                  </h2>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Comparativa directa de la producción del mes a través de los años
                  </p>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={multiYearOverviewBarData} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="year" stroke="#808080" fontSize={12} />
                      <YAxis stroke="#808080" fontSize={11} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="total" name="Total Ingresos" radius={[6, 6, 0, 0]}>
                        {multiYearOverviewBarData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Composición: Servicios vs Productos por Año */}
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Servicios vs Productos en {multiYearData.monthLabel}
                  </h2>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Desglose por tipo de venta en cada año
                  </p>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={multiYearOverviewBarData} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="year" stroke="#808080" fontSize={12} />
                      <YAxis stroke="#808080" fontSize={11} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="servicios" name="Servicios" stackId="a" fill="#c9a96e" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="productos" name="Productos" stackId="a" fill="#5c9be0" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

              </div>

              {/* Gráfico de Evolución Diaria Superpuesta del Mes (Día 1 al 31) */}
              <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Evolución Día a Día de {multiYearData.monthLabel} (Superposición Anual)
                </h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Permite observar qué días fueron más fuertes en cada año durante el mismo mes
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={multiYearDailyOverlay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="day" stroke="#808080" fontSize={10} interval={1} />
                    <YAxis stroke="#808080" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {multiYearData.years.map((yr, idx) => (
                      <Line
                        key={yr}
                        connectNulls
                        type="monotone"
                        dataKey={yr.toString()}
                        name={`Año ${yr}`}
                        stroke={PALETTE[idx % PALETTE.length]}
                        strokeWidth={idx === 0 ? 3 : 2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Gráfico por Barberos Multianual */}
              {multiYearBarberData.length > 0 && (
                <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Producción por Barbero en {multiYearData.monthLabel} por Año
                  </h2>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={multiYearBarberData} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" stroke="#808080" fontSize={11} />
                      <YAxis stroke="#808080" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {multiYearData.years.map((yr, idx) => (
                        <Bar
                          key={yr}
                          dataKey={yr.toString()}
                          name={`Año ${yr}`}
                          fill={PALETTE[idx % PALETTE.length]}
                          radius={[4, 4, 0, 0]}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Tabla Comparativa Multianual Completa */}
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  Tabla Resumen Comparativa: {multiYearData.monthLabel} a través de los Años
                </h2>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>Año</th>
                        <th>Total Ingresos</th>
                        <th>Servicios</th>
                        <th>Productos</th>
                        <th>Clientes</th>
                        <th>Propinas</th>
                        <th>Comisiones</th>
                        <th>Diferencia vs {multiYearData.results[0].year}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multiYearData.results.map((r, idx) => {
                        const isBase = idx === 0;
                        const baseTotal = multiYearData.results[0].totalAmount;
                        const diff = r.totalAmount - baseTotal;
                        const pct = baseTotal !== 0 ? (diff / baseTotal) * 100 : null;
                        const color = PALETTE[idx % PALETTE.length];

                        return (
                          <tr key={r.year}>
                            <td style={{ color, fontWeight: 700 }}>
                              {r.year} {isBase && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>(Base)</span>}
                            </td>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{fmt(r.totalAmount)}</td>
                            <td>{fmt(r.serviceRevenue)}</td>
                            <td>{fmt(r.productRevenue)}</td>
                            <td style={{ fontWeight: 600 }}>{r.clientsCount}</td>
                            <td>{fmt(r.totalTips)}</td>
                            <td>{fmt(r.totalCommissions)}</td>
                            <td>
                              {isBase ? (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Referencia</span>
                              ) : (
                                <DeltaBadge delta={{ absolute: diff, percent: pct }} />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* 2. MODO: CALENDARIO LIBRE (2 PERÍODOS EXACTOS)                */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {activeTab === 'CALENDAR' && (
        <>
          <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1rem' }}>
              <Calendar size={16} color="var(--gold)" />
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Selecciona 2 rangos de fechas personalizados
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <DateRangePicker
                label="Período A"
                color={COLORS.A}
                from={fromA} to={toA}
                onFromChange={setFromA} onToChange={setToA}
              />
              <DateRangePicker
                label="Período B"
                color={COLORS.B}
                from={fromB} to={toB}
                onFromChange={setFromB} onToChange={setToB}
              />
            </div>

            <button
              onClick={fetchTwoPeriodsComparison}
              disabled={loading || !fromA || !toA || !fromB || !toB}
              className="btn-gold"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', padding: '0.65rem 1.5rem' }}
            >
              <Search size={16} />
              {loading ? 'Comparando...' : 'Comparar Períodos'}
            </button>
          </div>

          {twoPeriodsData && (
            <>
              {/* Etiquetas de período */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                  { p: twoPeriodsData.periodA, color: COLORS.A, label: 'A' },
                  { p: twoPeriodsData.periodB, color: COLORS.B, label: 'B' },
                ].map(({ p, color, label }) => (
                  <div key={label} style={{ background: `${color}0d`, border: `1px solid ${color}30`, borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: `${color}20`, border: `2px solid ${color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color }}>{label}</span>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Período {label}</p>
                      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{p.label}</p>
                    </div>
                    <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                      <p style={{ fontSize: '1.1rem', fontWeight: 800, color }}>{fmt(p.totalAmount)}</p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.clientsCount} clientes</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <KpiCompare label="Ingresos Brutos"     icon={DollarSign} iconColor="#c9a96e" valA={twoPeriodsData.periodA.totalAmount}      valB={twoPeriodsData.periodB.totalAmount}      delta={twoPeriodsData.deltas.totalAmount}      />
                <KpiCompare label="Clientes Atendidos"  icon={Users}      iconColor="#5c9be0" valA={twoPeriodsData.periodA.clientsCount}     valB={twoPeriodsData.periodB.clientsCount}     delta={twoPeriodsData.deltas.clientsCount}     unit="u" />
                <KpiCompare label="Propinas"            icon={Scissors}   iconColor="#5cb88a" valA={twoPeriodsData.periodA.totalTips}        valB={twoPeriodsData.periodB.totalTips}        delta={twoPeriodsData.deltas.totalTips}        />
                <KpiCompare label="Comisiones Barberos" icon={CreditCard} iconColor="#e0a55c" valA={twoPeriodsData.periodA.totalCommissions} valB={twoPeriodsData.periodB.totalCommissions} delta={twoPeriodsData.deltas.totalCommissions} />
              </div>

              {/* Gráficas 2 períodos */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    Producción por Barbero
                  </h2>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={barberDataTwo} barCategoryGap="25%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" stroke="#606060" fontSize={11} />
                      <YAxis stroke="#606060" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="A" name={`A · ${twoPeriodsData.periodA.label}`} fill={COLORS.A} radius={[4,4,0,0]} />
                      <Bar dataKey="B" name={`B · ${twoPeriodsData.periodB.label}`} fill={COLORS.B} radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="glass-card" style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    Tipo de Ingreso
                  </h2>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={typeDataTwo} barCategoryGap="25%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" stroke="#606060" fontSize={11} />
                      <YAxis stroke="#606060" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="A" name={`A · ${twoPeriodsData.periodA.label}`} fill={COLORS.A} radius={[4,4,0,0]} />
                      <Bar dataKey="B" name={`B · ${twoPeriodsData.periodB.label}`} fill={COLORS.B} radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="glass-card" style={{ padding: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    Métodos de Pago
                  </h2>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={paymentDataTwo} barCategoryGap="25%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" stroke="#606060" fontSize={11} />
                      <YAxis stroke="#606060" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="A" name={`A · ${twoPeriodsData.periodA.label}`} fill={COLORS.A} radius={[4,4,0,0]} />
                      <Bar dataKey="B" name={`B · ${twoPeriodsData.periodB.label}`} fill={COLORS.B} radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {radarDataTwo.length > 0 && (
                  <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                      Radar de Barberos
                    </h2>
                    <ResponsiveContainer width="100%" height={240}>
                      <RadarChart data={radarDataTwo} cx="50%" cy="50%" outerRadius="70%">
                        <PolarGrid stroke="rgba(255,255,255,0.08)" />
                        <PolarAngleAxis dataKey="name" stroke="#808080" fontSize={11} />
                        <Radar name={`A · ${twoPeriodsData.periodA.label}`} dataKey="A" stroke={COLORS.A} fill={COLORS.A} fillOpacity={0.25} />
                        <Radar name={`B · ${twoPeriodsData.periodB.label}`} dataKey="B" stroke={COLORS.B} fill={COLORS.B} fillOpacity={0.20} />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Tooltip content={<CustomTooltip />} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Superposición Diaria 2 períodos */}
              {mergedDailyTwo.length > 1 && (
                <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Evolución Diaria Superpuesta
                  </h2>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={mergedDailyTwo}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="idx" stroke="#606060" fontSize={10} />
                      <YAxis stroke="#606060" fontSize={10} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line connectNulls type="monotone" dataKey="A" name={`A · ${twoPeriodsData.periodA.label}`} stroke={COLORS.A} strokeWidth={2} dot={{ r: 3, fill: COLORS.A }} />
                      <Line connectNulls type="monotone" dataKey="B" name={`B · ${twoPeriodsData.periodB.label}`} stroke={COLORS.B} strokeWidth={2} dot={{ r: 3, fill: COLORS.B }} strokeDasharray="5 3" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Tabla Resumen 2 períodos */}
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  Resumen General
                </h2>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>Métrica</th>
                        <th style={{ color: COLORS.A }}>A — {twoPeriodsData.periodA.label}</th>
                        <th style={{ color: COLORS.B }}>B — {twoPeriodsData.periodB.label}</th>
                        <th>Diferencia</th>
                        <th>Variación %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: 'Ingresos Brutos',    vA: twoPeriodsData.periodA.totalAmount,      vB: twoPeriodsData.periodB.totalAmount,      d: twoPeriodsData.deltas.totalAmount,      u: '$' },
                        { label: 'Servicios',           vA: twoPeriodsData.periodA.serviceRevenue,   vB: twoPeriodsData.periodB.serviceRevenue,   d: twoPeriodsData.deltas.serviceRevenue,   u: '$' },
                        { label: 'Productos',           vA: twoPeriodsData.periodA.productRevenue,   vB: twoPeriodsData.periodB.productRevenue,   d: twoPeriodsData.deltas.productRevenue,   u: '$' },
                        { label: 'Clientes Atendidos',  vA: twoPeriodsData.periodA.clientsCount,     vB: twoPeriodsData.periodB.clientsCount,     d: twoPeriodsData.deltas.clientsCount,     u: 'u' },
                        { label: 'Total Propinas',      vA: twoPeriodsData.periodA.totalTips,        vB: twoPeriodsData.periodB.totalTips,        d: twoPeriodsData.deltas.totalTips,        u: '$' },
                        { label: 'Comisiones',          vA: twoPeriodsData.periodA.totalCommissions, vB: twoPeriodsData.periodB.totalCommissions, d: twoPeriodsData.deltas.totalCommissions, u: '$' },
                      ].map(row => {
                        const abs   = row.d.absolute;
                        const pct   = row.d.percent;
                        const color = abs > 0 ? COLORS.pos : abs < 0 ? COLORS.neg : 'var(--text-muted)';
                        const sign  = abs > 0 ? '+' : '';
                        const fv    = (v: number) => row.u === '$' ? fmt(v) : (v || 0).toLocaleString('es-CO');
                        return (
                          <tr key={row.label}>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{row.label}</td>
                            <td style={{ color: COLORS.A, fontWeight: 700 }}>{fv(row.vA)}</td>
                            <td style={{ color: COLORS.B, fontWeight: 700 }}>{fv(row.vB)}</td>
                            <td style={{ color, fontWeight: 700 }}>{sign}{fv(Math.abs(abs))}</td>
                            <td style={{ color, fontWeight: 600 }}>{pct !== null ? `${sign}${Math.abs(pct).toFixed(1)}%` : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Mensaje de error general */}
      {error && (
        <div className="alert-error" style={{ margin: '1.5rem 0' }}>
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Estado de carga */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
          Cargando comparativa...
        </div>
      )}

    </div>
  );
}
