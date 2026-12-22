'use client';

import { useState, useEffect, useCallback, Fragment } from 'react';
import { Clock, Trash2, Search } from 'lucide-react';

const PAYMENT_LABELS: Record<string, { label: string; color: string }> = {
  CASH:     { label: 'Efectivo',      color: '#5cb88a' },
  CARD:     { label: 'Tarjeta',       color: '#5c9be0' },
  TRANSFER: { label: 'Transferencia', color: '#a05ce0' },
};

/** Returns true if the given YYYY-MM-DD string is today in local time */
function isTodayLocal(dateStr: string): boolean {
  const now = new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return (
    now.getFullYear() === y &&
    now.getMonth() + 1 === m &&
    now.getDate() === d
  );
}

export default function HistoryPage() {
  const today = new Date().toLocaleDateString('sv'); // 'sv' locale = YYYY-MM-DD in local time
  const [selectedDate, setSelectedDate] = useState(today);
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const fetchSales = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      // Use local midnight boundaries — avoid the 'Z' suffix so we don't force UTC
      const from = `${selectedDate}T00:00:00`;
      const to   = `${selectedDate}T23:59:59`;
      const res = await fetch(`/api/sales?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&limit=200`);
      if (!res.ok) throw new Error('Error al cargar registros');
      const data = await res.json();
      setSales(Array.isArray(data) ? data : []);
    } catch {
      setFetchError('No se pudieron cargar los registros. Intente de nuevo.');
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  // eslint-disable-next-line
  useEffect(() => { fetchSales(); }, [fetchSales]);

  const handleDelete = async (id: number) => {
    // First click = ask for confirm; second click = execute
    if (confirmDelete !== id) {
      setConfirmDelete(id);
      return;
    }

    setDeleting(id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/sales/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSales(prev => prev.filter(s => s.id !== id));
        setConfirmDelete(null);
      } else {
        const data = await res.json();
        setDeleteError(data.error || 'Error al eliminar el registro');
        setConfirmDelete(null);
      }
    } catch {
      setDeleteError('Error de conexión al eliminar. Intente de nuevo.');
      setConfirmDelete(null);
    } finally {
      setDeleting(null);
    }
  };

  const canDelete = isTodayLocal(selectedDate);
  const totalDay  = sales.reduce((s, sale) => s + sale.amount, 0);
  const totalTips = sales.reduce((s, sale) => s + (sale.tip || 0), 0);
  const totalAtenciones = sales.filter(s => s.type === 'SERVICE').reduce((acc, s) => acc + (s.clientsCount || 0), 0);

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>Historial de Registros</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            {canDelete ? '✏️ Puedes eliminar registros del día de hoy' : '🔒 Solo lectura — registros de días anteriores'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="input-gold"
            style={{ width: '160px' }}
          />
        </div>
      </div>

      {/* Delete error alert */}
      {deleteError && (
        <div className="alert-error animate-fade-in" style={{ marginBottom: '1rem' }}>
          <span>⚠️</span> {deleteError}
          <button
            onClick={() => setDeleteError(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--error)', cursor: 'pointer', fontSize: '1rem' }}
          >
            ×
          </button>
        </div>
      )}

      {/* Summary */}
      {sales.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {[
            { label: 'Atenciones',    value: totalAtenciones,                               color: 'var(--gold)' },
            { label: 'Total del día', value: `$${totalDay.toLocaleString('es-CO')}`,         color: 'var(--text-primary)' },
            { label: 'Propinas',      value: `$${totalTips.toLocaleString('es-CO')}`,        color: 'var(--success)' },
            { label: 'Registros',     value: sales.length,                                  color: 'var(--text-muted)' },
          ].map(({ label, value, color }) => (
            <div key={label} className="glass-card" style={{ padding: '1rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color, marginTop: '0.2rem' }}>{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Cargando...</div>
        ) : fetchError ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
            <p>{fetchError}</p>
            <button onClick={fetchSales} className="btn-ghost" style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
              Reintentar
            </button>
          </div>
        ) : sales.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <Clock size={32} style={{ opacity: 0.3, marginBottom: '0.5rem', display: 'block', margin: '0 auto 0.5rem' }} />
            <p>No hay registros para esta fecha.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table-base">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Barbero</th>
                  <th>Tipo</th>
                  <th>Medio Pago</th>
                  <th style={{ textAlign: 'right' }}>Monto</th>
                  <th style={{ textAlign: 'right' }}>Propina</th>
                  {canDelete && <th style={{ textAlign: 'center' }}>Acción</th>}
                </tr>
              </thead>
              <tbody>
                {Object.entries(
                  sales.reduce((acc, sale) => {
                    const bName = sale.barber?.name || 'Sin Barbero';
                    if (!acc[bName]) acc[bName] = { name: bName, sales: [], totalCash: 0, totalCard: 0, totalTransfer: 0 };
                    acc[bName].sales.push(sale);
                    if (sale.paymentMethod === 'CASH') acc[bName].totalCash += sale.amount;
                    else if (sale.paymentMethod === 'CARD') acc[bName].totalCard += sale.amount;
                    else if (sale.paymentMethod === 'TRANSFER') acc[bName].totalTransfer += sale.amount;
                    return acc;
                  }, {} as Record<string, { name: string; sales: any[]; totalCash: number; totalCard: number; totalTransfer: number }>)
                ).map(([bName, data]: [string, any]) => (
                  <Fragment key={bName}>
                    <tr>
                      <td colSpan={canDelete ? 7 : 6} style={{ background: 'rgba(255,255,255,0.05)', fontWeight: 'bold', color: 'var(--gold)', padding: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{bName}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Efectivo: ${data.totalCash.toLocaleString('es-CO')} | Tarjeta: ${data.totalCard.toLocaleString('es-CO')} | Transf: ${data.totalTransfer.toLocaleString('es-CO')}
                          </span>
                        </div>
                      </td>
                    </tr>
                    {data.sales.map((sale: any) => {
                      const pm = PAYMENT_LABELS[sale.paymentMethod] || { label: sale.paymentMethod, color: '#888' };
                      const time = new Date(sale.date).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
                      return (
                        <tr key={sale.id}>
                          <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{time}</td>
                          <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{sale.barber?.name}</td>
                          <td>
                            <span className={sale.type === 'SERVICE' ? 'badge badge-gold' : 'badge badge-blue'}>
                              {sale.type === 'SERVICE' ? 'Servicio' : 'Producto'}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: pm.color }}>{pm.label}</span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                            ${sale.amount.toLocaleString('es-CO')}
                          </td>
                          <td style={{ textAlign: 'right', color: sale.tip > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                            {sale.tip > 0 ? `+$${sale.tip.toLocaleString('es-CO')}` : '—'}
                          </td>
                          {canDelete && (
                            <td style={{ textAlign: 'center' }}>
                              <button
                                onClick={() => handleDelete(sale.id)}
                                disabled={deleting === sale.id}
                                className="btn-danger"
                                style={{ fontSize: '0.75rem' }}
                              >
                                {deleting === sale.id
                                  ? '...'
                                  : confirmDelete === sale.id
                                  ? '¿Confirmar?'
                                  : <><Trash2 size={13} style={{ display: 'inline', marginRight: '4px' }} />Eliminar</>}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
