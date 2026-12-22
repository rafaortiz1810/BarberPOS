import { prisma } from "@/lib/prisma";
import POSClient from "./POSClient";
import TodaySalesList from "@/components/TodaySalesList";
import { Scissors } from "lucide-react";

// Datos en vivo: nunca pre-generar esta página al compilar
export const dynamic = 'force-dynamic';

export default async function POSPage() {
  const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
  const allBarbers = await prisma.barber.findMany({ 
    where: { active: true },
  });
  const barbers = allBarbers.sort((a, b) => {
    const ai = BARBER_ORDER.indexOf(a.name);
    const bi = BARBER_ORDER.indexOf(b.name);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
  const services = await prisma.service.findMany({ orderBy: { default_price: 'asc' } });
  const products = await prisma.product.findMany({
    where: { stock: { gt: 0 } },
    orderBy: [{ brand: 'asc' }, { name: 'asc' }],
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySales = await prisma.sale.findMany({
    where: { date: { gte: todayStart } },
    include: { barber: true, service: true, product: true },
    orderBy: { date: 'desc' },
  });

  return (
    <div className="animate-fade-up" style={{ maxWidth: '1240px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.2rem', color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 700 }}>
            <Scissors size={28} color="var(--gold)" />
            Registrar Atención o Venta
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
            Registro rápido diario para barberos y venta de productos por marca
          </p>
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          padding: '6px 14px', borderRadius: '999px',
          background: 'rgba(201,169,110,0.08)', border: '1px solid rgba(201,169,110,0.2)',
          color: 'var(--gold-light)', fontSize: '0.75rem', fontWeight: 600
        }}>
          <span>📅 Registros de Hoy: {todaySales.length}</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: '2rem', alignItems: 'start' }}>
        <POSClient barbers={barbers} services={services} products={products} />
        <TodaySalesList sales={todaySales} barbers={barbers} services={services} />
      </div>
    </div>
  );
}
