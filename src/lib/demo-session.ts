import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
export const COOKIE_NAME="portfolio_demo_session";
const secret=()=>{const s=process.env.DEMO_SESSION_SECRET; return s && s.length>=32 ? s : null;};
const equal=(a:string,b:string)=>{const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length && timingSafeEqual(aa,bb);};
export function verifyDemoPassword(value:unknown){const p=process.env.DEMO_ADMIN_PASSWORD;return !!secret() && !!p && p.length>=12 && typeof value==="string" && equal(value,p);}
export function createDemoSession(){const k=secret();if(!k)throw new Error("Configura DEMO_SESSION_SECRET");const exp=String(Date.now()+3600000);return exp+"."+createHmac("sha256",k).update(exp).digest("hex");}
export function verifyDemoSession(store:{get:(name:string)=>{value:string}|undefined}){const k=secret();const raw=store.get(COOKIE_NAME)?.value;if(!k||!raw)return false;const [exp,sig,extra]=raw.split(".");return !extra && !!sig && /^\d{13}$/.test(exp) && Number(exp)>Date.now() && equal(sig,createHmac("sha256",k).update(exp).digest("hex"));}
