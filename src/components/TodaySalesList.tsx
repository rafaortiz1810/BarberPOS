'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Trash2,
  Pencil,
  Scissors,
  Package,
  X,
  Save,
  CreditCard,
  Banknote,
  Smartphone,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

type BarberOption = { id: number; name: string };
type ServiceOption = { id: number; name: string; default_price: number };

type Sale = {
  id: number;
  type: string;
  amount: number;
  tip: number;
  date: Date | string;
  barberId: number;
  serviceId?: number | null;
  productId?: number | null;
  clientsCount?: number;
  isMainSale?: boolean;
  notes?: string | null;
  barber: { id?: number; name: string };
  paymentMethod: string;
  service?: { id?: number; name: string; default_price?: number } | null;
  product?: { id?: number; name: string } | null;
};

const EDIT_PAYMENT_METHODS = [
  { value: 'CARD', label: 'Tarjeta', icon: CreditCard, color: '#5c9be0' },
  { value: 'CASH', label: 'Efectivo', icon: Banknote, color: '#5cb88a' },
  { value: 'TRANSFER', label: 'Transferencia', icon: Smartphone, color: '#a05ce0' },
] as const;

export default function TodaySalesList({
  sales,
  barbers = [],
  services = [],
}: {
  sales: Sale[];
  barbers?: BarberOption[];
  services?: ServiceOption[];
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<number | null>(null);

  // Edit modal state
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [editBarberId, setEditBarberId] = useState('');
  const [editServiceId, setEditServiceId] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editTip, setEditTip] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('CARD');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!editingSale) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditingSale(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingSale, saving]);

  const groupedByBarber = useMemo(() => {
    const groups: Record<
      string,
      {
        sales: Sale[];
        totalCash: number;
        totalCard: number;
        totalTransfer: number;
        serviceNumbers: Map<number, number>;
        serviceCount: number;
      }
    > = {};

    for (const sale of sales) {
      const bName = sale.barber.name;
      if (!groups[bName]) {
        groups[bName] = {
          sales: [],
          totalCash: 0,
          totalCard: 0,
          totalTransfer: 0,
          serviceNumbers: new Map(),
          serviceCount: 0,
        };
      }
      groups[bName].sales.push(sale);
      if (sale.paymentMethod === 'CASH') groups[bName].totalCash += sale.amount;
      else if (sale.paymentMethod === 'CARD') groups[bName].totalCard += sale.amount;
      else if (sale.paymentMethod === 'TRANSFER') groups[bName].totalTransfer += sale.amount;
    }

    // Number each barber's services chronologically (1 = first service of the day)
    for (const group of Object.values(groups)) {
      const chronological = [...group.sales].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.id - b.id
      );
      let count = 0;
      for (const s of chronological) {
        if (s.type === 'SERVICE' && (s.clientsCount ?? 1) > 0) {
          count += 1;
          group.serviceNumbers.set(s.id, count);
        }
      }
      group.serviceCount = count;
    }

    return Object.entries(groups);
  }, [sales]);

  const openEditModal = (sale: Sale) => {
    setEditingSale(sale);
    setEditBarberId(String(sale.barberId));
    setEditServiceId(sale.serviceId ? String(sale.serviceId) : '');
    setEditAmount(String(sale.amount));
    setEditTip(sale.tip > 0 ? String(sale.tip) : '0');
    setEditPaymentMethod(
      EDIT_PAYMENT_METHODS.some((m) => m.value === sale.paymentMethod) ? sale.paymentMethod : 'CARD'
    );
    setEditError(null);
  };

  const closeEditModal = () => {
    if (saving) return;
    setEditingSale(null);
    setEditError(null);
  };

  const handleEditServiceChange = (id: string) => {
    setEditServiceId(id);
    const svc = services.find((s) => String(s.id) === id);
    if (svc && svc.default_price > 0) {
      setEditAmount(String(svc.default_price));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;

    setSaving(true);
    setEditError(null);

    try {
      const parsedAmount = parseFloat(editAmount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        throw new Error('Por favor ingresa un monto válido mayor a 0');
      }
      const parsedTip = editTip.trim() === '' ? 0 : parseFloat(editTip);
      if (!Number.isFinite(parsedTip) || parsedTip < 0) {
        throw new Error('La propina no puede ser negativa');
      }
      if (!editBarberId) {
        throw new Error('Por favor selecciona un barbero');
      }
      if (editingSale.type === 'SERVICE' && !editServiceId) {
        throw new Error('Por favor selecciona un servicio');
      }

      const res = await fetch(`/api/sales/${editingSale.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barberId: parseInt(editBarberId, 10),
          serviceId: editingSale.type === 'SERVICE' ? parseInt(editServiceId, 10) : undefined,
          amount: parsedAmount,
          tip: parsedTip,
          paymentMethod: editPaymentMethod,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Error al actualizar el registro');
      }

      setEditingSale(null);
      router.refresh();
    } catch (err: any) {
      setEditError(err instanceof TypeError ? 'Error de conexión con el servidor' : err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este registro? Esta acción deshará la venta.')) return;

    setDeleting(id);
    try {
      const res = await fetch(`/api/sales/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al eliminar');
      }
      router.refresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeleting(null);
    }
  };

  // Ensure current sale's barber/service appear in select options even if inactive/missing
  const barberOptions = useMemo(() => {
    if (!editingSale) return barbers;
    if (barbers.some((b) => b.id === editingSale.barberId)) return barbers;
    return [...barbers, { id: editingSale.barberId, name: editingSale.barber.name }];
  }, [barbers, editingSale]);

  const serviceOptions = useMemo(() => {
    if (!editingSale || editingSale.type !== 'SERVICE' || !editingSale.serviceId) return services;
    if (services.some((s) => s.id === editingSale.serviceId)) return services;
    return [
      ...services,
      {
        id: editingSale.serviceId,
        name: editingSale.service?.name || 'Servicio',
        default_price: editingSale.service?.default_price ?? editingSale.amount,
      },
    ];
  }, [services, editingSale]);

  return (
    <>
      <div className="glass-card animate-fade-up" style={{ padding: '1.5rem', maxHeight: '600px', overflowY: 'auto' }}>
        <h2
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '1.25rem',
            color: 'var(--text-primary)',
            marginBottom: '1rem',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            paddingBottom: '0.5rem',
          }}
        >
          Registros de Hoy
        </h2>

        {sales.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', marginTop: '2rem' }}>
            No hay registros para el día de hoy.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {groupedByBarber.map(([barberName, data]) => (
              <div key={barberName} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px dashed rgba(255,255,255,0.1)',
                    paddingBottom: '4px',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--gold)' }}>{barberName}</h3>
                    {data.serviceCount > 0 && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          color: 'var(--gold-light)',
                          background: 'rgba(201,169,110,0.12)',
                          border: '1px solid rgba(201,169,110,0.25)',
                          borderRadius: '999px',
                          padding: '1px 8px',
                        }}
                      >
                        {data.serviceCount} {data.serviceCount === 1 ? 'servicio' : 'servicios'}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', gap: '8px' }}>
                    <span>💵 ${data.totalCash.toLocaleString('es-CO')}</span>
                    <span>💳 ${data.totalCard.toLocaleString('es-CO')}</span>
                    <span>🏦 ${data.totalTransfer.toLocaleString('es-CO')}</span>
                  </div>
                </div>

                {data.sales.map((sale) => {
                  const serviceNumber = data.serviceNumbers.get(sale.id);
                  const isMixedSecondary = sale.type === 'SERVICE' && serviceNumber === undefined;
                  const timeStr = new Date(sale.date).toLocaleTimeString('es-CO', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={sale.id}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.875rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        transition: 'background 0.2s ease',
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                      onMouseOut={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    >
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div
                          style={{
                            fontSize: '0.85rem',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          {serviceNumber !== undefined && (
                            <span
                              style={{
                                minWidth: '22px',
                                height: '20px',
                                padding: '0 6px',
                                borderRadius: '999px',
                                background: 'rgba(201, 169, 110, 0.14)',
                                border: '1px solid rgba(201, 169, 110, 0.32)',
                                color: 'var(--gold-light)',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                              title={`Servicio #${serviceNumber} de ${barberName}`}
                            >
                              #{serviceNumber}
                            </span>
                          )}
                          {isMixedSecondary && (
                            <span
                              style={{
                                padding: '0 5px',
                                height: '18px',
                                borderRadius: '999px',
                                background: 'rgba(224, 165, 92, 0.12)',
                                border: '1px solid rgba(224, 165, 92, 0.28)',
                                color: '#e0a55c',
                                fontSize: '0.62rem',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                              title="Parte de pago mixto"
                            >
                              Mixto
                            </span>
                          )}
                          {sale.type === 'SERVICE' ? (
                            <Scissors size={14} color="var(--gold)" style={{ flexShrink: 0 }} />
                          ) : (
                            <Package size={14} color="var(--success)" style={{ flexShrink: 0 }} />
                          )}
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {sale.type === 'SERVICE' ? sale.service?.name || 'Servicio' : sale.product?.name || 'Producto'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {timeStr} · Medio:{' '}
                          {sale.paymentMethod === 'CASH'
                            ? 'Efectivo'
                            : sale.paymentMethod === 'CARD'
                            ? 'Tarjeta'
                            : 'Transferencia'}
                        </div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold)', marginTop: '2px' }}>
                          ${sale.amount.toLocaleString('es-CO')}
                          {sale.tip > 0 && (
                            <span style={{ color: 'var(--success)', fontWeight: 400, marginLeft: '4px' }}>
                              + ${sale.tip.toLocaleString('es-CO')} prop
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(sale)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--gold)',
                            cursor: 'pointer',
                            padding: '0.45rem',
                            opacity: 0.8,
                            transition: 'opacity 0.2s ease, background 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 'var(--radius-sm)',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.background = 'rgba(201,169,110,0.1)';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.opacity = '0.8';
                            e.currentTarget.style.background = 'transparent';
                          }}
                          title="Editar registro"
                          aria-label="Editar registro"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(sale.id)}
                          disabled={deleting === sale.id}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--error, #ef4444)',
                            cursor: deleting === sale.id ? 'not-allowed' : 'pointer',
                            padding: '0.45rem',
                            opacity: deleting === sale.id ? 0.5 : 0.8,
                            transition: 'opacity 0.2s ease, background 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 'var(--radius-sm)',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.opacity = '1';
                            e.currentTarget.style.background = 'rgba(224,92,92,0.1)';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.opacity = deleting === sale.id ? '0.5' : '0.8';
                            e.currentTarget.style.background = 'transparent';
                          }}
                          title="Eliminar registro"
                          aria-label="Eliminar registro"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Sale Modal */}
      {editingSale && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: 'var(--gold)' }}>
                  {editingSale.type === 'SERVICE' ? 'Editar Servicio' : 'Editar Venta de Producto'}
                </h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {editingSale.type === 'PRODUCT' && editingSale.product?.name
                    ? editingSale.product.name
                    : 'Modifica los datos del registro de hoy'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={saving}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            {editError && (
              <div className="alert-error" style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
                <span>⚠️</span>
                <p>{editError}</p>
              </div>
            )}

            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: '0.35rem',
                  }}
                >
                  Barbero
                </label>
                <select
                  className="input-gold"
                  value={editBarberId}
                  onChange={(e) => setEditBarberId(e.target.value)}
                  required
                  disabled={saving}
                >
                  <option value="">— Selecciona un barbero —</option>
                  {barberOptions.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {editingSale.type === 'SERVICE' && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Servicio
                  </label>
                  <select
                    className="input-gold"
                    value={editServiceId}
                    onChange={(e) => handleEditServiceChange(e.target.value)}
                    required
                    disabled={saving}
                  >
                    <option value="">— Selecciona un servicio —</option>
                    {serviceOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {s.default_price > 0 ? ` — $${s.default_price.toLocaleString('es-CO')}` : ' — Monto libre'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Monto ($)
                  </label>
                  <input
                    type="number"
                    className="input-gold"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    required
                    min="1"
                    step="any"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Propina ($)
                  </label>
                  <input
                    type="number"
                    className="input-gold"
                    value={editTip}
                    onChange={(e) => setEditTip(e.target.value)}
                    min="0"
                    step="any"
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: '0.35rem',
                  }}
                >
                  Medio de Pago
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {EDIT_PAYMENT_METHODS.map(({ value, label, icon: Icon, color }) => {
                    const selected = editPaymentMethod === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setEditPaymentMethod(value)}
                        disabled={saving}
                        style={{
                          padding: '0.625rem 0.25rem',
                          borderRadius: 'var(--radius-sm)',
                          border: selected ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.08)',
                          background: selected ? `${color}15` : 'rgba(255,255,255,0.02)',
                          color: selected ? color : 'var(--text-muted)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.25rem',
                          cursor: saving ? 'not-allowed' : 'pointer',
                          transition: 'all 0.2s ease',
                          fontFamily: 'Inter, sans-serif',
                          fontWeight: 500,
                          fontSize: '0.72rem',
                        }}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn-ghost" onClick={closeEditModal} disabled={saving} style={{ padding: '0.6rem 1rem' }}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-gold"
                  disabled={saving}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 1.25rem' }}
                >
                  <Save size={15} />
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
