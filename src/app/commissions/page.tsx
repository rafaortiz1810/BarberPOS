import { prisma } from "@/lib/prisma";
import { DollarSign, Calendar, Scissors, Package } from "lucide-react";

function getCutoffDates() {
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

export default async function CommissionsPage() {
  const { start, end } = getCutoffDates();

  const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
  const allBarbers = await prisma.barber.findMany({
    include: {
      sales: {
        where: {
          date: {
            gte: start,
            lte: end
          }
        }
      }
    }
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
    let serviceCommissions = 0;
    let productCommissions = 0;
    let totalSales = 0;

    barber.sales.forEach(sale => {
      totalSales += sale.amount;
      if (sale.type === 'SERVICE') {
        serviceCommissions += sale.amount * 0.40;
      } else {
        productCommissions += sale.amount * 0.15;
      }
    });

    return {
      barber,
      serviceCommissions,
      productCommissions,
      totalCommissions: serviceCommissions + productCommissions,
      totalSales
    };
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white tracking-tight">Cálculo de Comisiones</h1>
        <div className="bg-gray-900/80 border border-gray-800 px-4 py-2 rounded-xl flex items-center space-x-3 text-sm">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span className="text-gray-300">
            Período: <span className="font-semibold text-white">{start.toLocaleString('es-CO')}</span> - <span className="font-semibold text-white">{end.toLocaleString('es-CO')}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {commissions.map(({ barber, serviceCommissions, productCommissions, totalCommissions, totalSales }) => (
          <div key={barber.id} className="bg-gray-900/50 backdrop-blur-xl border border-gray-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
            
            <h2 className="text-2xl font-bold text-white mb-4">{barber.name}</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-gray-800">
                <span className="text-gray-400 flex items-center space-x-2">
                  <Scissors className="w-4 h-4 text-blue-400" />
                  <span>Servicios (50%)</span>
                </span>
                <span className="text-white font-medium">${serviceCommissions.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-800">
                <span className="text-gray-400 flex items-center space-x-2">
                  <Package className="w-4 h-4 text-green-400" />
                  <span>Productos (10%)</span>
                </span>
                <span className="text-white font-medium">${productCommissions.toLocaleString('es-CO')}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-gray-300 font-medium">Total a Pagar</span>
                <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                  ${totalCommissions.toLocaleString('es-CO')}
                </span>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-gray-800 flex justify-between text-xs">
              <span className="text-gray-500">Ventas Registradas: {barber.sales.length}</span>
              <span className="text-gray-500">Ingreso Generado: ${totalSales.toLocaleString('es-CO')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
