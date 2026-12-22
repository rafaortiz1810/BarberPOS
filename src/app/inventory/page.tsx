import { prisma } from "@/lib/prisma";
import { Package, AlertTriangle } from "lucide-react";

// Datos en vivo: nunca pre-generar esta página al compilar
export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  const products = await prisma.product.findMany({
    orderBy: [{ brand: 'asc' }, { name: 'asc' }]
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Inventario de Productos</h1>
        <div className="bg-purple-500/10 text-purple-400 px-4 py-2 rounded-full border border-purple-500/20 font-medium flex items-center space-x-2">
          <Package className="w-4 h-4" />
          <span>Total: {products.length} Items</span>
        </div>
      </div>

      <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800 rounded-2xl p-6 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="pb-4 text-sm font-medium text-gray-400 uppercase tracking-wider">Producto</th>
                <th className="pb-4 text-sm font-medium text-gray-400 uppercase tracking-wider">Marca</th>
                <th className="pb-4 text-sm font-medium text-gray-400 uppercase tracking-wider text-right">Precio ($)</th>
                <th className="pb-4 text-sm font-medium text-gray-400 uppercase tracking-wider text-right">Stock</th>
                <th className="pb-4 text-sm font-medium text-gray-400 uppercase tracking-wider text-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-gray-800/50 hover:bg-gray-800/20 transition-colors">
                  <td className="py-4 text-sm font-medium text-white">{product.name}</td>
                  <td className="py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-800 text-gray-300">
                      {product.brand}
                    </span>
                  </td>
                  <td className="py-4 text-sm font-medium text-gray-300 text-right">
                    ${product.price.toLocaleString('es-CO')}
                  </td>
                  <td className="py-4 text-sm font-bold text-white text-right">
                    {product.stock}
                  </td>
                  <td className="py-4 flex justify-center">
                    {product.stock === 0 ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Agotado</span>
                      </span>
                    ) : product.stock < 5 ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Bajo</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
