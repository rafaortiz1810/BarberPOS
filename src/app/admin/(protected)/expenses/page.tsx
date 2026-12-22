'use client';

import { useState, useEffect, useCallback } from 'react';
import { TrendingDown, Plus, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const CATEGORIES: Record<string, { label: string; color: string; emoji: string }> = {
  ARRIENDO:   { label: 'Arriendo',                    color: '#e05c5c', emoji: '🏠' },
  SERVICIOS:  { label: 'Servicios (Agua, Luz, Internet)', color: '#e0a55c', emoji: '💡' },
  CONTADOR:   { label: 'Contador',                    color: '#a05ce0', emoji: '📊' },
  PUBLICIDAD: { label: 'Publicidad',                  color: '#5c9be0', emoji: '📱' },
  TOALLAS:    { label: 'Proveedores de Toallas',       color: '#5cb88a', emoji: '🧺' },
  PRODUCTOS:  { label: 'Compra de Productos',          color: '#c9a96e', emoji: '🛍️' },
  IMPUESTOS:  { label: 'Impuestos',                    color: '#e0c95c', emoji: '🧾' },
  VARIOS:     { label: 'Gastos Varios',                color: '#888',    emoji: '📦' },
};

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

/** Returns the last day of a month (handles Feb, 30-day months, etc.) */
function lastDayOfMonth(year: number, month: number): string {
  // month is 1-12; Date(year, month, 0) gives last day of (month-1)+1 = month
  const day = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function ExpensesPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [expenses, setExpenses] = useState<any[]>([]);
  const [income, setIncome] = useState(0);
  const [totalExp, setTotalExp] = useState(0);
  const [totalCommissions, setTotalCommissions] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category: 'ARRIENDO', label: '', amount: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const fromStr = `${year}-${String(month).padStart(2, '0')}-01`;
      const toStr   = lastDayOfMonth(year, month);

      const [expRes, incRes] = await Promise.all([
        fetch(`/api/expenses?month=${month}&year=${year}`),
        fetch(`/api/analytics?period=custom&from=${fromStr}&to=${toStr}&source=all`),
      ]);

      const expData = await expRes.json();
      const incData = await incRes.json();

      setExpenses(expData.expenses || []);
      setTotalExp(expData.total || 0);
      setIncome(incData.totalAmount || 0);

      let comms = 0;
      if (incData.byBarber) {
        for (const b of incData.byBarber) {
          comms += (b.services || 0) * 0.40 + (b.products || 0) * 0.15;
        }
      }
      setTotalCommissions(comms);
    } catch (err) {
      console.error('[Expenses fetchData]', err);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  // eslint-disable-next-line
  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.label.trim() || !form.amount) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          month, year,
          category: form.category,
          label: form.label.trim(),
          amount: parseFloat(form.amount),
        }),
      });
      if (res.ok) {
        setShowModal(false);
        setForm({ category: 'ARRIENDO', label: '', amount: '' });
        await fetchData();
      } else {
        const data = await res.json();
        setSaveError(data.error || 'Error al guardar el gasto');
      }
    } catch {
      setSaveError('Error de conexión. Intente de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      if (res.ok) {
        // Recalculate from the actual expenses list to avoid stale closure
        setExpenses(prev => {
          const removed = prev.find(e => e.id === id);
          if (removed) setTotalExp(t => Math.max(0, t - removed.amount));
          return prev.filter(e => e.id !== id);
        });
      }
    } catch (err) {
      console.error('[Expenses handleDelete]', err);
    } finally {
      setDeleting(null);
    }
  };

  const netProfit = income - totalExp - totalCommissions;
  const byCategory = Object.entries(CATEGORIES)
    .map(([k, v]) => ({
      name: v.emoji + ' ' + v.label.split('(')[0].trim(),
      total: expenses.filter(e => e.category === k).reduce((s, e) => s + e.amount, 0),
      color: v.color,
    }))
    .filter(c => c.total > 0);

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>Gastos y Ganancias</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Control financiero mensual</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="input-gold" style={{ width: '130px', fontSize: '0.85rem' }}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="input-gold" style={{ width: '90px', fontSize: '0.85rem' }}>
            {[2022, 2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowModal(true)} className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.6rem 1rem', fontSize: '0.85rem' }}>
            <Plus size={16} /> Agregar gasto
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Ingresos del Mes',  value: income,            color: 'var(--success)' },
          { label: 'Total Gastos',       value: totalExp,          color: 'var(--error)' },
          { label: 'Pago a Barberos',    value: totalCommissions,  color: '#e0a55c' },
          { label: 'Ganancia Neta',      value: netProfit,         color: netProfit >= 0 ? 'var(--gold)' : 'var(--error)' },
        ].map(({ label, value, color }) => (
          <div key={label} className="kpi-card">
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 700, color, marginTop: '0.25rem' }}>
              ${value.toLocaleString('es-CO')}
            </p>
            {label === 'Ganancia Neta' && income > 0 && (
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {((netProfit / income) * 100).toFixed(1)}% margen
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="expenses-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Expense list */}
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--gold-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)' }}>
              {MONTHS[month - 1]} {year}
            </h2>
            <span className="badge badge-red">{expenses.length} gastos</span>
          </div>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</div>
          ) : expenses.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <TrendingDown size={28} style={{ opacity: 0.3, marginBottom: '0.5rem', display: 'block', margin: '0 auto 0.5rem' }} />
              <p>No hay gastos registrados para este mes.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Categoría</th><th>Descripción</th><th style={{ textAlign: 'right' }}>Monto</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(exp => {
                    const cat = CATEGORIES[exp.category];
                    return (
                      <tr key={exp.id}>
                        <td>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: cat?.color || '#888' }}>
                            {cat?.emoji} {cat?.label?.split('(')[0].trim() || exp.category}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-primary)' }}>{exp.label}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--error)' }}>
                          ${exp.amount.toLocaleString('es-CO')}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button onClick={() => handleDelete(exp.id)} disabled={deleting === exp.id} className="btn-danger">
                            {deleting === exp.id ? '...' : <Trash2 size={13} />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Category chart */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
            Por Categoría
          </h2>
          {byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis type="number" stroke="#606060" fontSize={10} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" stroke="#606060" fontSize={10} width={120} />
                <Tooltip
                  formatter={(v: number) => [`$${v.toLocaleString('es-CO')}`, 'Total']}
                  contentStyle={{ background: '#1e1e1e', border: '1px solid rgba(201,169,110,0.2)', borderRadius: '10px' }}
                />
                {byCategory.map((c, i) => (
                  <Bar key={i} dataKey="total" fill={c.color} radius={[0, 4, 4, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Sin gastos aún
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', color: 'var(--gold)', marginBottom: '1.5rem' }}>
              Agregar Gasto
            </h2>

            {saveError && (
              <div className="alert-error animate-fade-in" style={{ marginBottom: '1rem' }}>
                <span>⚠️</span> {saveError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                  Categoría
                </label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-gold">
                  {Object.entries(CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>{v.emoji} {v.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                  Descripción
                </label>
                <input
                  type="text"
                  value={form.label}
                  onChange={e => setForm({ ...form, label: e.target.value })}
                  placeholder="Ej: Arriendo mes agosto"
                  className="input-gold"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                  Monto ($)
                </label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={e => setForm({ ...form, amount: e.target.value })}
                  placeholder="0"
                  className="input-gold"
                  min="0"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button onClick={() => { setShowModal(false); setSaveError(null); }} className="btn-ghost" style={{ flex: 1 }}>
                Cancelar
              </button>
              <button onClick={handleSave} disabled={saving || !form.label.trim() || !form.amount} className="btn-gold" style={{ flex: 1 }}>
                {saving ? 'Guardando...' : 'Guardar Gasto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
