import { prisma } from "@/lib/prisma";
import AdminBarbersClient from "./AdminBarbersClient";
import { Scissors } from "lucide-react";

export default async function BarbersAdminPage() {
  const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
  const allBarbers = await prisma.barber.findMany();
  const barbers = allBarbers.sort((a, b) => {
    const ai = BARBER_ORDER.indexOf(a.name);
    const bi = BARBER_ORDER.indexOf(b.name);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  return (
    <div className="animate-fade-up" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2rem', color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Scissors size={28} color="var(--gold)" />
          Gestión de Barberos
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Añade, modifica o desactiva personal.
        </p>
      </div>

      <AdminBarbersClient initialBarbers={barbers} />
    </div>
  );
}
