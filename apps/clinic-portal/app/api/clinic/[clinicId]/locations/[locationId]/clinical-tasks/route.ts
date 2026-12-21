import {NextResponse} from 'next/server';
import {getClinicSession,canAccessClinicLocation} from '@/lib/auth/clinic-session';
import {CLINICAL_UUID} from '@/lib/api/clinical-result-bff';
export async function GET(_r:Request,c:{params:Promise<{clinicId:string;locationId:string}>}){
 const p=await c.params,s=await getClinicSession();if(!s||!s.roles.some(r=>['CLINIC_VETERINARIAN','CLINIC_ADMIN','CLINIC_RECEPTIONIST'].includes(r))||![p.clinicId,p.locationId].every(x=>CLINICAL_UUID.test(x))||!canAccessClinicLocation(s,p.clinicId,p.locationId))return NextResponse.json({code:'NOT_FOUND'},{status:404});
 try{const r=await fetch(`${process.env.VETHELP_API_BASE_URL?.replace(/\/$/,'')}/v1/clinic/${p.clinicId}/locations/${p.locationId}/clinical-tasks`,{headers:{Authorization:`Bearer ${s.token}`},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});return NextResponse.json(await r.json(),{status:r.status,headers:{'Cache-Control':'no-store'}});}catch{return NextResponse.json({code:'BACKEND_UNAVAILABLE'},{status:503});}
}
