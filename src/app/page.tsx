import { prisma } from "@/lib/prisma";
import { Scissors, Package, TrendingUp, Calendar, CreditCard, Banknote, Smartphone, Sparkles, DollarSign, ArrowUpRight } from "lucide-react";
import WeeklyBarberCards from "@/components/BarberWeekCard";

function getWeekCutoff() {
  const now = new Date();
  // Week: Sunday 00:00 to Saturday 23:00
  const start = new Date(now);
  const day = start.getDay(); // 0=Sunday
  start.setDate(start.getDate() - day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6); // Saturday
  end.setHours(23, 0, 0, 0);
  return { start, end };
}

// Datos en vivo: nunca pre-generar esta página al compilar
export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const { start, end } = getWeekCutoff();

  // Month start
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  monthStart.setHours(0, 0, 0, 0);

  const queryStart = start < monthStart ? start : monthStart;

  // Current week and month live sales per barber
  // Custom order: DemoA, DemoB, DemoC
  const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
  const allBarbers = await prisma.barber.findMany({
    where: {
      OR: [
        { active: true },
        { sales: { some: { date: { gte: queryStart } } } }
      ]
    },
    include: {
      sales: {
        where: { date: { gte: queryStart } },
        orderBy: { date: 'asc' },
      },
    },
  });
  // Ventas históricas importadas desde Excel (no están en la tabla Sale del POS)
  const sixDaysAgo = new Date(); sixDaysAgo.setDate(sixDaysAgo.getDate() - 6); sixDaysAgo.setHours(0, 0, 0, 0);
  const histFrom = sixDaysAgo < queryStart ? sixDaysAgo : queryStart;
  const histRows = await prisma.historicalSale.findMany({ where: { date: { gte: histFrom } } });

  const barbers = allBarbers
    .map(b => ({ ...b, sales: [...b.sales, ...histRows.filter(h => h.barberName === b.name)] }))
    .sort((a, b) => {
      const ai = BARBER_ORDER.indexOf(a.name);
      const bi = BARBER_ORDER.indexOf(b.name);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });

  // Weekly chart: total per day
  const chartData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dEnd = new Date(d);
    dEnd.setHours(23, 59, 59, 999);
    const daySales = await prisma.sale.aggregate({
      where: { date: { gte: d, lte: dEnd } },
      _sum: { amount: true },
    });
    const histDay = histRows.filter(h => h.date >= d && h.date <= dEnd).reduce((acc, h) => acc + h.amount, 0);
    chartData.push({
      name: d.toLocaleDateString('es-CO', { weekday: 'short' }),
      total: (daySales._sum.amount || 0) + histDay,
    });
  }

  // Today's total sales and metrics
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const todaySales = [
    ...(await prisma.sale.findMany({ where: { date: { gte: todayStart, lte: todayEnd } } })),
    ...histRows.filter(h => h.date >= todayStart && h.date <= todayEnd),
  ];

  // 1. Servicios de hoy
  const todayServicesSales = todaySales.filter(s => s.type === 'SERVICE');
  const todayServicesAmount = todayServicesSales.reduce((acc, s) => acc + s.amount, 0);
  const todayServicesCount = todayServicesSales.reduce((acc, s) => acc + (s.clientsCount || 0), 0);

  // 2. Productos de hoy (evitando duplicar unidades de ventas mixtas)
  const todayProductsSales = todaySales.filter(s => s.type === 'PRODUCT');
  const todayProductsAmount = todayProductsSales.reduce((acc, s) => acc + s.amount, 0);
  const todayProductsCount = todayProductsSales.filter(s => 
    !s.notes || (!s.notes.includes('pago mixto - tarjeta') && !s.notes.includes('pago mixto - transferencia'))
  ).length;

  // 3. Medios de pago de hoy
  const todayCardAmount = todaySales.filter(s => s.paymentMethod === 'CARD').reduce((acc, s) => acc + s.amount, 0);
  const todayCashAmount = todaySales.filter(s => s.paymentMethod === 'CASH').reduce((acc, s) => acc + s.amount, 0);
  const todayTransferAmount = todaySales.filter(s => s.paymentMethod === 'TRANSFER').reduce((acc, s) => acc + s.amount, 0);

  // 4. Propinas de hoy
  const todayTipsAmount = todaySales.reduce((acc, s) => acc + (s.tip || 0), 0);

  // Totales generales de hoy
  const todayTotalAmount = todayServicesAmount + todayProductsAmount;
  const todayGrandTotal = todayTotalAmount + todayTipsAmount;

  // Week total
  const weekStats = await prisma.sale.aggregate({
    where: { date: { gte: start, lte: end } },
    _sum: { amount: true },
  });
  const weekAtenciones = await prisma.sale.aggregate({
    where: { date: { gte: start, lte: end }, type: 'SERVICE' },
    _sum: { clientsCount: true },
  });
  const weekHist = histRows.filter(h => h.date >= start && h.date <= end);
  weekStats._sum.amount = (weekStats._sum.amount || 0) + weekHist.reduce((acc, h) => acc + h.amount, 0);
  const weekAtencionesCount =
    (weekAtenciones._sum.clientsCount || 0) +
    weekHist.filter(h => h.type === 'SERVICE').reduce((acc, h) => acc + (h.clientsCount || 0), 0);

  const barberStats = barbers.map(b => {
    const weekSales = b.sales.filter(s => s.date >= start && s.date <= end);
    const monthSales = b.sales.filter(s => s.date >= monthStart);
    const todaySales = b.sales.filter(s => s.date >= todayStart && s.date <= todayEnd);

    const totalServices = weekSales.filter(s => s.type === 'SERVICE').reduce((acc, s) => acc + s.amount, 0);
    const totalProducts = weekSales.filter(s => s.type === 'PRODUCT').reduce((acc, s) => acc + s.amount, 0);
    const tips = weekSales.reduce((acc, s) => acc + (s.tip || 0), 0);
    const total = totalServices + totalProducts;
    
    const commServices = totalServices * 0.40;
    const commProducts = totalProducts * 0.15;
    const commission = commServices + commProducts;
    
    const monthTotal = monthSales.reduce((acc, s) => acc + s.amount, 0);
    const todayServices = todaySales.filter(s => s.type === 'SERVICE').reduce((acc, s) => acc + s.amount, 0);
    const todayProducts = todaySales.filter(s => s.type === 'PRODUCT').reduce((acc, s) => acc + s.amount, 0);
    const todayTotal = todayServices + todayProducts;
    const todayTips  = todaySales.reduce((acc, s) => acc + (s.tip || 0), 0);

    const servicesCount = weekSales.filter(s => s.type === 'SERVICE').reduce((acc, s) => acc + (s.clientsCount || 0), 0);
    const productsCount = weekSales.filter(s => s.type === 'PRODUCT' && (!s.notes || (!s.notes.includes('pago mixto - tarjeta') && !s.notes.includes('pago mixto - transferencia')))).length;

    const todayServicesCount = todaySales.filter(s => s.type === 'SERVICE').reduce((acc, s) => acc + (s.clientsCount || 0), 0);
    const todayProductsCount = todaySales.filter(s => s.type === 'PRODUCT' && (!s.notes || (!s.notes.includes('pago mixto - tarjeta') && !s.notes.includes('pago mixto - transferencia')))).length;

    return {
      id:       b.id,
      name:     b.name,
      servicesCount,
      productsCount,
      todayServicesCount,
      todayProductsCount,
      totalServices,
      totalProducts,
      total,
      tips,
      commServices,
      commProducts,
      commission,
      todayTotal,
      todayServices,
      todayProducts,
      todayTips,
    };
  });


  return (
    <div className="animate-fade-up" style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.2rem', color: 'var(--gold)', fontWeight: 700, letterSpacing: '-0.02em' }}>
              Demo Barbería
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '4px 10px', borderRadius: '999px',
              background: 'rgba(92, 184, 138, 0.12)', border: '1px solid rgba(92, 184, 138, 0.3)',
              color: '#5cb88a', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.04em'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#5cb88a', boxShadow: '0 0 8px #5cb88a' }} />
              OPERACIONES EN VIVO
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={15} color="var(--gold)" />
            {new Date().toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Global Today Total Badge */}
        <div style={{
          background: 'rgba(20, 24, 33, 0.7)',
          border: '1px solid rgba(201, 169, 110, 0.25)',
          borderRadius: 'var(--radius-lg)',
          padding: '0.75rem 1.25rem',
          backdropFilter: 'blur(16px)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          boxShadow: '0 8px 25px rgba(0,0,0,0.4)'
        }}>
          <div>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
              Facturación Hoy
            </p>
            <p style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
              ${todayTotalAmount.toLocaleString('es-CO')}
            </p>
          </div>
          {todayTipsAmount > 0 && (
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.08)', paddingLeft: '1rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                Con Propinas
              </p>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--gold)', marginTop: '2px' }}>
                ${todayGrandTotal.toLocaleString('es-CO')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ─── SECCIÓN DESTACADA: SERVICIOS VS PRODUCTOS DEL DÍA (GRANDE) ─── */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
          <Sparkles size={18} color="var(--gold)" />
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: 'var(--text-primary)', fontWeight: 600 }}>
            Ventas del Día: Servicios y Productos
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {/* SERVICIOS DEL DÍA */}
          <div className="glass-hero-service" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(201, 169, 110, 0.15)', border: '1px solid rgba(201, 169, 110, 0.3)', color: 'var(--gold-light)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
                  <Scissors size={13} />
                  Servicios del Día
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Monto total en cortes y atenciones</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.4rem' }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#f5e6c8', letterSpacing: '-0.02em', textShadow: '0 0 25px rgba(201, 169, 110, 0.3)' }}>
                    ${todayServicesAmount.toLocaleString('es-CO')}
                  </span>
                </div>
              </div>

              <div style={{
                width: '56px', height: '56px', borderRadius: '16px',
                background: 'linear-gradient(135deg, rgba(201,169,110,0.25) 0%, rgba(201,169,110,0.05) 100%)',
                border: '1px solid rgba(201, 169, 110, 0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 20px rgba(201, 169, 110, 0.15)',
                flexShrink: 0
              }}>
                <Scissors size={28} color="var(--gold)" />
              </div>
            </div>

            {/* Sub-indicador de Conteo */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              border: '1px solid rgba(201, 169, 110, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backdropFilter: 'blur(8px)'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Total Conteo Servicios
                </span>
                <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {todayServicesCount} {todayServicesCount === 1 ? 'atención' : 'atenciones'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Participación</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--gold)' }}>
                  {todayTotalAmount > 0 ? Math.round((todayServicesAmount / todayTotalAmount) * 100) : 0}% del día
                </p>
              </div>
            </div>
          </div>

          {/* PRODUCTOS DEL DÍA */}
          <div className="glass-hero-product" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(92, 184, 138, 0.15)', border: '1px solid rgba(92, 184, 138, 0.3)', color: '#7ee8b1', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
                  <Package size={13} />
                  Productos del Día
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Monto total en productos vendidos</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.4rem' }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#b9f7d4', letterSpacing: '-0.02em', textShadow: '0 0 25px rgba(92, 184, 138, 0.3)' }}>
                    ${todayProductsAmount.toLocaleString('es-CO')}
                  </span>
                </div>
              </div>

              <div style={{
                width: '56px', height: '56px', borderRadius: '16px',
                background: 'linear-gradient(135deg, rgba(92,184,138,0.25) 0%, rgba(92,184,138,0.05) 100%)',
                border: '1px solid rgba(92, 184, 138, 0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 20px rgba(92, 184, 138, 0.15)',
                flexShrink: 0
              }}>
                <Package size={28} color="var(--success)" />
              </div>
            </div>

            {/* Sub-indicador de Conteo */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              border: '1px solid rgba(92, 184, 138, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backdropFilter: 'blur(8px)'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Total Conteo Productos
                </span>
                <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {todayProductsCount} {todayProductsCount === 1 ? 'unidad' : 'unidades'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Participación</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--success)' }}>
                  {todayTotalAmount > 0 ? Math.round((todayProductsAmount / todayTotalAmount) * 100) : 0}% del día
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── DESGLOSE APARTE: MEDIOS DE PAGO Y PROPINAS DE HOY ─── */}
      <div style={{ marginBottom: '2.5rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
          Desglose de Medios de Pago &amp; Propinas de Hoy
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          {/* TARJETA */}
          <div className="hud-pill-card" style={{ borderLeft: '3px solid #5c9be0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Total Tarjeta
                </span>
                <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#9bc8f7', marginTop: '4px' }}>
                  ${todayCardAmount.toLocaleString('es-CO')}
                </p>
              </div>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(92,155,224,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CreditCard size={20} color="#5c9be0" />
              </div>
            </div>
          </div>

          {/* EFECTIVO */}
          <div className="hud-pill-card" style={{ borderLeft: '3px solid #5cb88a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Total Efectivo
                </span>
                <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#9de8c1', marginTop: '4px' }}>
                  ${todayCashAmount.toLocaleString('es-CO')}
                </p>
              </div>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(92,184,138,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Banknote size={20} color="#5cb88a" />
              </div>
            </div>
          </div>

          {/* TRANSFERENCIAS */}
          <div className="hud-pill-card" style={{ borderLeft: '3px solid #a05ce0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Transferencias
                </span>
                <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#caa1f7', marginTop: '4px' }}>
                  ${todayTransferAmount.toLocaleString('es-CO')}
                </p>
              </div>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(160,92,224,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={20} color="#a05ce0" />
              </div>
            </div>
          </div>

          {/* TOTAL PROPINAS */}
          <div className="hud-pill-card" style={{ borderLeft: '3px solid #e0a55c' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Total Propinas
                </span>
                <p style={{ fontSize: '1.35rem', fontWeight: 700, color: '#f7cca1', marginTop: '4px' }}>
                  ${todayTipsAmount.toLocaleString('es-CO')}
                </p>
              </div>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(224,165,92,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Sparkles size={20} color="#e0a55c" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── RESUMEN SEMANAL ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="glass-card" style={{ padding: '1.25rem', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
                Semana en Curso
              </p>
              <p style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                ${(weekStats._sum.amount || 0).toLocaleString('es-CO')}
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>
                {weekAtencionesCount} atenciones en total
              </p>
            </div>
            <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'rgba(201,169,110,0.1)', border: '1px solid rgba(201,169,110,0.2)' }}>
              <TrendingUp size={24} color="var(--gold)" />
            </div>
          </div>
        </div>
      </div>

      {/* Barber Week Production */}
      <div className="glass-card" style={{ padding: '1.75rem', marginBottom: '2rem', border: '1px solid rgba(201, 169, 110, 0.18)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.35rem', color: 'var(--text-primary)', fontWeight: 600 }}>
              Producción Semanal por Barbero
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>
              Seguimiento de producción, servicios y comisiones
            </p>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gold)', background: 'rgba(201,169,110,0.08)', padding: '4px 12px', borderRadius: '999px', border: '1px solid rgba(201,169,110,0.2)' }}>
            Período: {start.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} – {end.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
          </div>
        </div>
        <WeeklyBarberCards barbers={barberStats} />
      </div>

      {/* Footer info */}
      <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', opacity: 0.7 }}>
        Demo Barbería · Período: {start.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} – {end.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
      </div>
    </div>
  );
}
