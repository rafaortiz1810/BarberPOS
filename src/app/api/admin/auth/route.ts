import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createDemoSession, COOKIE_NAME, verifyDemoPassword } from "@/lib/demo-session";
export async function POST(request: Request) {
  const body = await request.json().catch(()=>null);
  if (!verifyDemoPassword(body?.password)) return NextResponse.json({error:"Credenciales invalidas o demo sin configurar"},{status:401});
  const token=createDemoSession();
  (await cookies()).set(COOKIE_NAME,token,{httpOnly:true,sameSite:"strict",secure:new URL(request.url).protocol==="https:",maxAge:3600,path:"/"});
  return NextResponse.json({success:true});
}
export async function DELETE(){ (await cookies()).delete(COOKIE_NAME); return NextResponse.json({success:true}); }
export async function PATCH(){return NextResponse.json({error:"No disponible en la demo"},{status:403});}
