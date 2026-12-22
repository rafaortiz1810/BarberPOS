import { verifyDemoSession } from "@/lib/demo-session";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import PDFDocument from 'pdfkit';

function isAdmin(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return verifyDemoSession(cookieStore);
}

export async function POST(request: Request): Promise<Response> {
  try {
    const cookieStore = await cookies();
    if (!isAdmin(cookieStore)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { type, period, from, to } = await request.json();

    const now = new Date();
    let fromDate: Date, toDate: Date = new Date(now);
    toDate.setHours(23, 59, 59, 999);

    switch (period) {
      case 'day':
        fromDate = new Date(now);
        fromDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        fromDate = new Date(now);
        const day = fromDate.getDay();
        fromDate.setDate(fromDate.getDate() - day);
        fromDate.setHours(0, 0, 0, 0);
        toDate = new Date(fromDate);
        toDate.setDate(fromDate.getDate() + 6);
        toDate.setHours(23, 0, 0, 0);
        break;
      case 'month':
        fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
        toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case 'custom':
        fromDate = new Date(from || now.toISOString());
        if (to) toDate = new Date(to);
        break;
      default:
        fromDate = new Date(now);
        fromDate.setHours(0, 0, 0, 0);
    }

    if (type === 'sales') {
      const liveSales = await prisma.sale.findMany({
        where: { date: { gte: fromDate, lte: toDate } },
        include: { barber: true, product: true, service: true },
        orderBy: { date: 'desc' },
      });
      const historical = await prisma.historicalSale.findMany({
        where: { date: { gte: fromDate, lte: toDate } },
        orderBy: { date: 'desc' },
      });
      const sales = [
        ...liveSales,
        ...historical.map(h => ({ date: h.date, amount: h.amount, tip: h.tip, barber: { name: h.barberName }, service: null, product: null })),
      ].sort((a, b) => b.date.getTime() - a.date.getTime());

      // Crear PDF y capturar en buffer
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: any) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));

      // Header
      doc.fontSize(20).text('Reporte de Ventas', { align: 'center' });
      doc.fontSize(10).text('Barbería Demo', { align: 'center' });
      doc.fontSize(9).text(`Período: ${fromDate.toLocaleDateString('es-CO')} - ${toDate.toLocaleDateString('es-CO')}`, { align: 'center' });
      doc.moveDown();

      // Resumen
      const totalVentas = sales.reduce((s, v) => s + v.amount, 0);
      const totalPropinas = sales.reduce((s, v) => s + (v.tip || 0), 0);

      doc.fontSize(11).text(`Total Ventas: $${totalVentas.toLocaleString('es-CO')}`);
      doc.text(`Total Propinas: $${totalPropinas.toLocaleString('es-CO')}`);
      doc.text(`Total Recibido: $${(totalVentas + totalPropinas).toLocaleString('es-CO')}`);
      doc.text(`Transacciones: ${sales.length}`);
      doc.moveDown();

      // Tabla de ventas
      doc.fontSize(9).text('DETALLE DE VENTAS', { underline: true });
      sales.slice(0, 50).forEach(s => {
        const fecha = new Date(s.date).toLocaleString('es-CO', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
        const concepto = s.service?.name || s.product?.name || 'Venta';
        const pago = `$${s.amount}`;
        doc.fontSize(8).text(`${fecha} | ${s.barber.name.substring(0, 10)} | ${concepto.substring(0, 20)} | ${pago}`);
      });

      doc.end();

      // Esperar a que se complete el PDF
      const buffer = await new Promise<Buffer>((resolve) => {
        doc.on('end', () => {
          resolve(Buffer.concat(chunks));
        });
      });

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="Ventas_${new Date().toISOString().split('T')[0]}.pdf"`,
        },
      });
    }

    return NextResponse.json({ error: 'Tipo de exportación no válido' }, { status: 400 });
  } catch (error) {
    console.error('[Export PDF]', error);
    return NextResponse.json({ error: 'Error al exportar PDF' }, { status: 500 });
  }
}
