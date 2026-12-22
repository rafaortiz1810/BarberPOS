"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateProductStock(id: number, newStock: number) {
  await prisma.product.update({
    where: { id },
    data: { stock: newStock }
  });
  revalidatePath('/admin/inventory');
}

export async function addProduct(data: { name: string, brand: string, price: number, stock: number }) {
  await prisma.product.create({
    data
  });
  revalidatePath('/admin/inventory');
}

export async function updateProduct(
  id: number,
  data: { name: string; brand: string; price: number; stock: number }
) {
  await prisma.product.update({
    where: { id },
    data,
  });
  revalidatePath('/admin/inventory');
}

export async function deleteProduct(id: number) {
  await prisma.product.delete({
    where: { id },
  });
  revalidatePath('/admin/inventory');
}

export async function renameBrand(oldName: string, newName: string) {
  const trimmed = newName.trim();
  if (!trimmed || trimmed === oldName) return;
  await prisma.product.updateMany({
    where: { brand: oldName },
    data: { brand: trimmed },
  });
  revalidatePath('/admin/inventory');
}

export async function deleteBrand(brandName: string) {
  await prisma.product.deleteMany({
    where: { brand: brandName },
  });
  revalidatePath('/admin/inventory');
}

