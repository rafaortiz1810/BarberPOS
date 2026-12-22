import { NextResponse } from "next/server";
const disabled=()=>NextResponse.json({error:"Integracion no disponible en esta edicion de portafolio"},{status:403});
export const GET=disabled,POST=disabled,PUT=disabled,PATCH=disabled,DELETE=disabled;
