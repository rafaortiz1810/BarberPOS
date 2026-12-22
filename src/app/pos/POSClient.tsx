'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import ServicePicker from './ServicePicker';
import { CheckCircle2, User, Scissors, Package, Banknote, CreditCard, Smartphone, Shuffle, Search, Tag, Check, X } from 'lucide-react';

type Barber  = { id: number; name: string };
type Service = { id: number; name: string; default_price: number };
type Product = { id: number; name: string; price: number; stock: number; brand: string };

const PAYMENT_METHODS = [
  { value: 'CARD',     label: 'Tarjeta',       icon: CreditCard,  color: '#5c9be0' },
  { value: 'CASH',     label: 'Efectivo',      icon: Banknote,    color: '#5cb88a' },
  { value: 'TRANSFER', label: 'Transferencia', icon: Smartphone,  color: '#a05ce0' },
  { value: 'MIXED',    label: 'Mixto',         icon: Shuffle,     color: '#e0a55c' },
];

export default function POSClient({ barbers, services, products }: {
  barbers: Barber[];
  services: Service[];
  products: Product[];
}) {
  const router = useRouter();
  const [barberId, setBarberId] = useState('');
  const [type, setType] = useState<'SERVICE' | 'PRODUCT'>('SERVICE');
  const [serviceId, setServiceId] = useState('');
  const [productId, setProductId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [tip, setTip] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<{ amount: number; tip: number; barber: string } | null>(null);

  // Mixed payment breakdown state
  const [mixedCashAmount, setMixedCashAmount] = useState('');
  const [mixedOtherAmount, setMixedOtherAmount] = useState('');
  const [mixedOtherMethod, setMixedOtherMethod] = useState<'CARD' | 'TRANSFER'>('CARD');

  // Track suggested price for products
  const [suggestedPrice, setSuggestedPrice] = useState<number | null>(null);

  // Submenú de marcas y filtro de búsqueda para PRODUCTOS
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extracción dinámica de marcas y conteo de productos disponibles
  const brands = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach(p => {
      const b = (p.brand || '').trim() || 'Otras';
      map[b] = (map[b] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [products]);

  // Lista filtrada por marca y buscador en tiempo real
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const b = (p.brand || '').trim() || 'Otras';
      const matchesBrand = selectedBrand === 'ALL' || b.toLowerCase() === selectedBrand.toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || b.toLowerCase().includes(q);
      return matchesBrand && matchesSearch;
    });
  }, [products, selectedBrand, searchQuery]);

  const selectedProductObj = products.find(p => p.id.toString() === productId);

  const handleServiceChange = (id: string) => {
    setServiceId(id);
    const svc = services.find(s => s.id.toString() === id);
    if (svc && svc.default_price > 0) setAmount(svc.default_price.toString());
    else setAmount('');
  };

  const handleProductChange = (id: string) => {
    setProductId(id);
    const prod = products.find(p => p.id.toString() === id);
    if (prod) {
      setAmount(prod.price.toString());
      setSuggestedPrice(prod.price);
    } else {
      setSuggestedPrice(null);
    }
  };

  const handlePaymentMethodChange = (value: string) => {
    setPaymentMethod(value);
    if (value !== 'MIXED') {
      setMixedCashAmount('');
      setMixedOtherAmount('');
    }
  };

  // Auto-calculate the other amount when cash amount changes
  const handleMixedCashChange = (val: string) => {
    setMixedCashAmount(val);
    const total = parseFloat(amount) || 0;
    const cash = parseFloat(val) || 0;
    if (cash >= 0 && cash <= total) {
      setMixedOtherAmount((total - cash).toString());
    }
  };

  // Auto-calculate cash amount when other amount changes
  const handleMixedOtherChange = (val: string) => {
    setMixedOtherAmount(val);
    const total = parseFloat(amount) || 0;
    const other = parseFloat(val) || 0;
    if (other >= 0 && other <= total) {
      setMixedCashAmount((total - other).toString());
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      if (!barberId) {
        throw new Error('Por favor selecciona un barbero');
      }
      if (type === 'SERVICE' && !serviceId) {
        throw new Error('Por favor selecciona un servicio');
      }
      if (type === 'PRODUCT' && !productId) {
        throw new Error('Por favor selecciona un producto del catálogo');
      }
      if (!amount || parseFloat(amount) <= 0) {
        throw new Error('Por favor ingresa un monto válido');
      }

      const barberName = barbers.find(b => b.id.toString() === barberId)?.name || '';
      const totalAmount = parseFloat(amount) || 0;

      // Validate mixed payment breakdown
      if (paymentMethod === 'MIXED') {
        const cashAmt = parseFloat(mixedCashAmount) || 0;
        const otherAmt = parseFloat(mixedOtherAmount) || 0;
        if (cashAmt + otherAmt !== totalAmount) {
          throw new Error(`El desglose mixto ($${cashAmt} + $${otherAmt} = $${cashAmt + otherAmt}) no coincide con el monto total ($${totalAmount})`);
        }
        if (cashAmt <= 0 && otherAmt <= 0) {
          throw new Error('Debe especificar los montos del pago mixto');
        }
      }

      if (paymentMethod === 'MIXED') {
        // Send mixed payment with breakdown
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type, amount, barberId,
            paymentMethod: 'MIXED',
            cashAmount: parseFloat(mixedCashAmount) || 0,
            otherAmount: parseFloat(mixedOtherAmount) || 0,
            otherMethod: mixedOtherMethod,
            tip: parseFloat(tip) || 0,
            productId: type === 'PRODUCT' ? productId : undefined,
            serviceId: type === 'SERVICE' ? serviceId : undefined,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Error al registrar venta');
        }
      } else {
        // Regular single payment
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type, amount, barberId, paymentMethod,
            tip: parseFloat(tip) || 0,
            productId: type === 'PRODUCT' ? productId : undefined,
            serviceId: type === 'SERVICE' ? serviceId : undefined,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Error al registrar venta');
        }
      }

      setLastSale({ amount: parseFloat(amount), tip: parseFloat(tip) || 0, barber: barberName });
      setSuccess(true);
      setServiceId(''); setProductId(''); setAmount(''); setTip('');
      setPaymentMethod('CARD');
      setMixedCashAmount(''); setMixedOtherAmount('');
      setSuggestedPrice(null);
      router.refresh();
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      // fetch lanza TypeError cuando no hay conexión con el servidor: en ese caso la venta no se guardó
      setError(err instanceof TypeError
        ? 'No se pudo contactar el servidor: la venta NO quedó registrada. Verifica que la aplicación esté abierta e inténtalo de nuevo.'
        : err.message);
    } finally {
      setLoading(false);
    }
  };

  const totalRecibido = (parseFloat(amount) || 0) + (parseFloat(tip) || 0);

  return (
    <div className="glass-card animate-fade-up" style={{ maxWidth: '640px', padding: '2rem' }}>
      <form onSubmit={onSubmit}>

        {/* Success */}
        {success && lastSale && (
          <div className="alert-success animate-fade-in" style={{ marginBottom: '1.5rem' }}>
            <CheckCircle2 size={20} />
            <div>
              <p style={{ fontWeight: 600 }}>¡Venta registrada!</p>
              <p style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                {lastSale.barber} · ${lastSale.amount.toLocaleString('es-CO')}
                {lastSale.tip > 0 && ` + $${lastSale.tip.toLocaleString('es-CO')} propina`}
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="alert-error animate-fade-in" style={{ marginBottom: '1.5rem' }}>
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {/* Barber selector */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
            <User size={14} />
            Barbero
          </label>
          <select value={barberId} onChange={e => setBarberId(e.target.value)} required className="input-gold">
            <option value="">— Selecciona un barbero —</option>
            {barbers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        {/* Type toggle */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.5rem' }}>
            Tipo de Venta
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            {[
              { v: 'SERVICE', label: 'Servicio', Icon: Scissors, color: '#c9a96e' },
              { v: 'PRODUCT', label: 'Producto', Icon: Package,  color: '#5cb88a' },
            ].map(({ v, label, Icon, color }) => (
              <button key={v} type="button" onClick={() => setType(v as any)} style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                border: type === v ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.06)',
                background: type === v ? `${color}15` : 'rgba(255,255,255,0.02)',
                color: type === v ? color : 'var(--text-muted)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem',
                cursor: 'pointer', transition: 'all 0.2s ease',
                fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '0.875rem',
              }}>
                <Icon size={22} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Service / Product selector */}
        {type === 'SERVICE' ? (
          <div style={{ marginBottom: '1.5rem' }} className="animate-fade-in">
            <ServicePicker
              services={services}
              selectedId={serviceId}
              onSelect={handleServiceChange}
              onClear={() => { setServiceId(''); setAmount(''); }}
            />
          </div>
        ) : (
          <div style={{ marginBottom: '1.5rem' }} className="animate-fade-in">
            {/* Encabezado del selector con contador */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Tag size={13} color="var(--gold)" />
                Submenú de Marcas
              </label>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {filteredProducts.length} {filteredProducts.length === 1 ? 'producto' : 'productos'}
              </span>
            </div>

            {/* Submenú interactivo por marcas (Glass Pills) */}
            <div style={{
              display: 'flex',
              gap: '0.5rem',
              overflowX: 'auto',
              paddingBottom: '0.6rem',
              marginBottom: '0.75rem',
              scrollbarWidth: 'thin',
            }}>
              <button
                type="button"
                onClick={() => setSelectedBrand('ALL')}
                className={`brand-pill ${selectedBrand === 'ALL' ? 'active' : ''}`}
              >
                <span>Todas</span>
                <span style={{
                  fontSize: '0.68rem',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  background: selectedBrand === 'ALL' ? 'rgba(201,169,110,0.3)' : 'rgba(255,255,255,0.08)',
                  color: selectedBrand === 'ALL' ? 'var(--gold-light)' : 'var(--text-muted)',
                }}>
                  {products.length}
                </span>
              </button>

              {brands.map(([brandName, count]) => (
                <button
                  key={brandName}
                  type="button"
                  onClick={() => setSelectedBrand(brandName)}
                  className={`brand-pill ${selectedBrand.toLowerCase() === brandName.toLowerCase() ? 'active' : ''}`}
                >
                  <span>{brandName}</span>
                  <span style={{
                    fontSize: '0.68rem',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: selectedBrand.toLowerCase() === brandName.toLowerCase() ? 'rgba(201,169,110,0.3)' : 'rgba(255,255,255,0.08)',
                    color: selectedBrand.toLowerCase() === brandName.toLowerCase() ? 'var(--gold-light)' : 'var(--text-muted)',
                  }}>
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {/* Buscador en tiempo real */}
            <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre o marca..."
                className="input-gold"
                style={{ paddingLeft: '2.4rem', paddingRight: searchQuery ? '2.4rem' : '1rem', fontSize: '0.85rem' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Catálogo Interactivo con scroll suave y estilo Glass */}
            <div style={{
              maxHeight: '230px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              paddingRight: '4px',
              marginBottom: '0.75rem',
            }}>
              {filteredProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', background: 'rgba(255,255,255,0.01)', borderRadius: 'var(--radius-md)', border: '1px dashed rgba(255,255,255,0.08)' }}>
                  No se encontraron productos para {selectedBrand !== 'ALL' ? `la marca "${selectedBrand}"` : 'esta búsqueda'}.
                </div>
              ) : (
                filteredProducts.map(p => {
                  const isSelected = productId === p.id.toString();
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleProductChange(p.id.toString())}
                      className={`product-item-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                        <div style={{
                          width: '28px', height: '28px', borderRadius: '8px',
                          background: isSelected ? 'rgba(92,184,138,0.2)' : 'rgba(255,255,255,0.04)',
                          border: isSelected ? '1px solid rgba(92,184,138,0.4)' : '1px solid rgba(255,255,255,0.06)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                          transition: 'all 0.2s ease',
                        }}>
                          {isSelected ? <Check size={14} color="var(--success)" /> : <Package size={14} color="var(--text-muted)" />}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p style={{
                            fontSize: '0.85rem',
                            fontWeight: isSelected ? 600 : 500,
                            color: isSelected ? 'var(--text-primary)' : '#e0e0e0',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}>
                            {p.name}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              color: 'var(--gold)',
                              background: 'rgba(201,169,110,0.1)',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              fontWeight: 500
                            }}>
                              {p.brand}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: p.stock <= 2 ? 'var(--warning)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: p.stock <= 2 ? '#e0a55c' : '#5cb88a', boxShadow: p.stock > 0 ? '0 0 6px rgba(92,184,138,0.5)' : 'none' }} />
                              Stock: {p.stock}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: isSelected ? 'var(--success)' : 'var(--text-primary)' }}>
                          ${p.price.toLocaleString('es-CO')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pill de Confirmación de selección */}
            {selectedProductObj && (
              <div className="animate-fade-in" style={{
                background: 'linear-gradient(135deg, rgba(92,184,138,0.12) 0%, rgba(92,184,138,0.03) 100%)',
                border: '1px solid rgba(92,184,138,0.3)',
                borderRadius: 'var(--radius-md)',
                padding: '0.65rem 0.85rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', minWidth: 0 }}>
                  <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0 }} />
                  <span style={{ color: 'var(--text-muted)' }}>Elegido:</span>
                  <strong style={{ color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedProductObj.name}</strong>
                  <span style={{ color: 'var(--gold)', fontSize: '0.72rem', flexShrink: 0 }}>({selectedProductObj.brand})</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setProductId(''); setAmount(''); setSuggestedPrice(null); }}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.72rem', textDecoration: 'underline', flexShrink: 0 }}
                >
                  Quitar
                </button>
              </div>
            )}
          </div>
        )}

        {/* Amount */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.5rem' }}>
            Monto ($)
          </label>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
            required min="0" placeholder="0" className="input-gold" />
          {type === 'PRODUCT' && suggestedPrice !== null && suggestedPrice > 0 && parseFloat(amount) !== suggestedPrice && (
            <p style={{ fontSize: '0.7rem', color: 'var(--warning)', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
              💡 Precio sugerido: ${suggestedPrice.toLocaleString('es-CO')} — Monto libre por promoción
            </p>
          )}
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.5rem' }}>
            Medio de Pago
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
            {PAYMENT_METHODS.map(({ value, label, icon: Icon, color }) => (
              <button key={value} type="button" onClick={() => handlePaymentMethodChange(value)} style={{
                padding: '0.625rem 0.25rem',
                borderRadius: 'var(--radius-sm)',
                border: paymentMethod === value ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.06)',
                background: paymentMethod === value ? `${color}15` : 'rgba(255,255,255,0.02)',
                color: paymentMethod === value ? color : 'var(--text-muted)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem',
                cursor: 'pointer', transition: 'all 0.2s ease',
                fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: '0.7rem',
              }}>
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mixed Payment Breakdown */}
        {paymentMethod === 'MIXED' && (
          <div style={{
            marginBottom: '1.25rem',
            background: 'rgba(224,165,92,0.06)',
            border: '1px solid rgba(224,165,92,0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
          }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#e0a55c', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
              Desglose de Pago Mixto
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  💵 En Efectivo
                </label>
                <input
                  type="number"
                  value={mixedCashAmount}
                  onChange={e => handleMixedCashChange(e.target.value)}
                  required
                  min="0"
                  placeholder="0"
                  className="input-gold"
                  style={{ fontSize: '0.9rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  {mixedOtherMethod === 'CARD' ? '💳 En Tarjeta' : '📱 En Transferencia'}
                </label>
                <input
                  type="number"
                  value={mixedOtherAmount}
                  onChange={e => handleMixedOtherChange(e.target.value)}
                  required
                  min="0"
                  placeholder="0"
                  className="input-gold"
                  style={{ fontSize: '0.9rem' }}
                />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Segundo medio de pago:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button type="button" onClick={() => setMixedOtherMethod('CARD')} style={{
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  border: mixedOtherMethod === 'CARD' ? '1px solid #5c9be0' : '1px solid rgba(255,255,255,0.06)',
                  background: mixedOtherMethod === 'CARD' ? '#5c9be015' : 'rgba(255,255,255,0.02)',
                  color: mixedOtherMethod === 'CARD' ? '#5c9be0' : 'var(--text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s ease',
                  fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: '0.75rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}>
                  <CreditCard size={14} /> Tarjeta
                </button>
                <button type="button" onClick={() => setMixedOtherMethod('TRANSFER')} style={{
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  border: mixedOtherMethod === 'TRANSFER' ? '1px solid #a05ce0' : '1px solid rgba(255,255,255,0.06)',
                  background: mixedOtherMethod === 'TRANSFER' ? '#a05ce015' : 'rgba(255,255,255,0.02)',
                  color: mixedOtherMethod === 'TRANSFER' ? '#a05ce0' : 'var(--text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s ease',
                  fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: '0.75rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}>
                  <Smartphone size={14} /> Transferencia
                </button>
              </div>
            </div>
            {/* Validation feedback */}
            {parseFloat(amount) > 0 && (parseFloat(mixedCashAmount) || 0) + (parseFloat(mixedOtherAmount) || 0) !== parseFloat(amount) && (
              <p style={{ fontSize: '0.7rem', color: 'var(--error)', marginTop: '0.5rem' }}>
                ⚠️ La suma del desglose (${((parseFloat(mixedCashAmount) || 0) + (parseFloat(mixedOtherAmount) || 0)).toLocaleString('es-CO')}) debe ser igual al monto total (${(parseFloat(amount) || 0).toLocaleString('es-CO')})
              </p>
            )}
          </div>
        )}

        {/* Tip */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.5rem' }}>
            Propina (opcional) 💰
          </label>
          <input type="number" value={tip} onChange={e => setTip(e.target.value)}
            min="0" placeholder="0" className="input-gold" />
        </div>

        {/* Summary */}
        {(parseFloat(amount) > 0 || parseFloat(tip) > 0) && (
          <div style={{
            background: 'rgba(201,169,110,0.06)',
            border: '1px solid var(--gold-border)',
            borderRadius: 'var(--radius-md)',
            padding: '0.875rem 1rem',
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Venta: ${(parseFloat(amount) || 0).toLocaleString('es-CO')}</span>
              {parseFloat(tip) > 0 && <span style={{ color: 'var(--success)' }}> + ${parseFloat(tip).toLocaleString('es-CO')} propina</span>}
            </div>
            <div style={{ fontWeight: 700, color: 'var(--gold)', fontSize: '1rem' }}>
              Cobro Total: ${totalRecibido.toLocaleString('es-CO')}
            </div>
          </div>
        )}

        {/* Submit */}
        <button type="submit" disabled={loading} className="cp-submit">
          {loading ? 'Registrando…' : '▸ Registrar Venta'}
        </button>
      </form>
    </div>
  );
}
