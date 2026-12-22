import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function seed(){
  if(await db.barber.count()) throw new Error("La base de demostracion ya tiene datos; no se modifica.");
  const a=await db.barber.create({data:{name:"DemoA"}});
  const b=await db.barber.create({data:{name:"DemoB"}});
  await db.barber.create({data:{name:"DemoC"}});
  const cut=await db.service.create({data:{name:"Corte clasico",default_price:8000}});
  await db.service.create({data:{name:"Corte y barba",default_price:12000}});
  const product=await db.product.create({data:{name:"Cera de ejemplo",brand:"Marca ficticia",price:4500,stock:12}});
  await db.sale.create({data:{type:"SERVICE",amount:8000,tip:1000,paymentMethod:"CARD",barberId:a.id,serviceId:cut.id}});
  await db.sale.create({data:{type:"PRODUCT",amount:4500,paymentMethod:"CASH",barberId:b.id,productId:product.id}});
  const d=new Date();await db.expense.create({data:{month:d.getMonth()+1,year:d.getFullYear(),category:"Otros",label:"Gasto ficticio",amount:2500}});
}
seed().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
