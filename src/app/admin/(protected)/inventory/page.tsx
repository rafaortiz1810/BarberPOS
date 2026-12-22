import { prisma } from "@/lib/prisma";
import InventoryClient from "./InventoryClient";

export default async function AdminInventoryPage() {
  const products = await prisma.product.findMany({
    orderBy: [{ brand: 'asc' }, { name: 'asc' }],
  });

  return <InventoryClient initialProducts={products} />;
}
