import { prisma } from "@/lib/prisma";
import { DollarSign, Calendar, Scissors, Package, Gift } from "lucide-react";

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

export default async function CommissionsPage() {
  const { start, end } = getWeekCutoff();

  const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
  const allBarbers = await prisma.barber.findMany({
    include: {
      sales: { where: { date: { gte: start, lte: end } } },
    },
  });
  const histRows = await prisma.historicalSale.findMany({ where: { date: { gte: start, lte: end } } });
  const barbers = allBarbers
    .map(b => ({ ...b, sales: [...b.sales, ...histRows.filter(h => h.barberName === b.name)] }))
    .sort((a, b) => {
      const ai = BARBER_ORDER.indexOf(a.name);
      const bi = BARBER_ORDER.indexOf(b.name);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });

  const commissions = barbers.map(barber => {
    let svcComm = 0, prodComm = 0, totalSales = 0, totalTips = 0;
    barber.sales.forEach(sale => {
      totalSales += sale.amount;
      totalTips  += sale.tip || 0;
      if (sale.type === 'SERVICE') svcComm  += sale.amount * 0.40;
      else                         prodComm += sale.amount * 0.15;
    });
    return { barber, svcComm, prodComm, totalComm: svcComm + prodComm, totalSales, totalTips, totalPago: svcComm + prodComm + totalTips };
  });

  const grandTotal = commissions.reduce((s, c) => s + c.totalPago, 0);

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>Comisiones y Propinas</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Para el pago del sábado</p>
        </div>
        <div className="glass-card" style={{ padding: '0.625rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <Calendar size={14} color="var(--gold)" />
          <span style={{ color: 'var(--text-secondary)' }}>
            {start.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })} — {end.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </div>

      {/* Grand total banner */}
      <div className="glass-card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid rgba(201,169,110,0.3)' }}>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total a pagar esta semana (todos los barberos):</span>
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '2rem', color: 'var(--gold)', fontWeight: 700 }}>
          ${grandTotal.toLocaleString('es-CO')}
        </span>
      </div>

      {/* Barber cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {commissions.map(({ barber, svcComm, prodComm, totalComm, totalSales, totalTips, totalPago }) => (
          <div key={barber.id} className="glass-card" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, var(--gold-dim), var(--gold))' }} />

            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '1.25rem' }}>
              {barber.name}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  <Scissors size={14} color="var(--gold)" /> Servicios (50%)
                </span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>${svcComm.toLocaleString('es-CO')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  <Package size={14} color="var(--info)" /> Productos (10%)
                </span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>${prodComm.toLocaleString('es-CO')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px dashed rgba(255,255,255,0.08)' }}>
                <span style={{ color: '#5c9be0', fontSize: '0.875rem', fontWeight: 600 }}>
                  Total Comisión
                </span>
                <span style={{ color: '#5c9be0', fontWeight: 700 }}>${totalComm.toLocaleString('es-CO')}</span>
              </div>
              {totalTips > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    <Gift size={14} color="var(--success)" /> Propinas Semana (100%)
                  </span>
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>${totalTips.toLocaleString('es-CO')}</span>
                </div>
              )}
            </div>

            <hr className="gold-divider" />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Total a entregar:</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold)' }}>
                ${totalPago.toLocaleString('es-CO')}
              </span>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              <span>{barber.sales.length} registros</span>
              <span>Producción Generada: ${totalSales.toLocaleString('es-CO')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
