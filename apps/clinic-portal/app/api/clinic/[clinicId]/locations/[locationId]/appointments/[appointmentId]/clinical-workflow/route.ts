import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getClinicSession,canAccessClinicLocation } from '@/lib/auth/clinic-session';
import { CLINICAL_UUID } from '@/lib/api/clinical-result-bff';
type Context={params:Promise<{clinicId:string;locationId:string;appointmentId:string}>};
const reply=(code:string,status:number)=>NextResponse.json({code},{status,headers:{'Cache-Control':'no-store'}});
async function proxy(request:Request,context:Context,method:'GET'|'POST'){
  const p=await context.params;const session=await getClinicSession();
  if(!session||![p.clinicId,p.locationId,p.appointmentId].every(x=>CLINICAL_UUID.test(x))||!canAccessClinicLocation(session,p.clinicId,p.locationId)||!session.roles.some(r=>['CLINIC_ADMIN','CLINIC_RECEPTIONIST','CLINIC_VETERINARIAN'].includes(r)))return reply('CLINICAL_CONTEXT_UNAVAILABLE',403);
  let body:string|undefined;const headers:Record<string,string>={Authorization:`Bearer ${session.token}`,Accept:'application/json','X-Correlation-ID':randomUUID()};
  if(method==='POST'){
    body=await request.text();if(body.length>4096)return reply('INVALID_REQUEST',400);
    const key=request.headers.get('Idempotency-Key'),match=request.headers.get('If-Match');if(!key||!CLINICAL_UUID.test(key)||!match||!/^(?:\d+|"\d+")$/.test(match))return reply('INVALID_REQUEST',400);
    headers['Idempotency-Key']=key;headers['If-Match']=match;headers['Content-Type']='application/json';
  }
  try{const upstream=await fetch(`${process.env.VETHELP_API_BASE_URL?.replace(/\/$/,'')}/v1/clinic/${p.clinicId}/locations/${p.locationId}/appointments/${p.appointmentId}/clinical-workflow`,{method,headers,body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});return NextResponse.json(await upstream.json().catch(()=>({code:'BACKEND_UNAVAILABLE'})),{status:upstream.status,headers:{'Cache-Control':'no-store'}});}catch{return reply('BACKEND_UNAVAILABLE',503);}
}
export const GET=(r:Request,c:Context)=>proxy(r,c,'GET');
export const POST=(r:Request,c:Context)=>proxy(r,c,'POST');
