// Fresh, local-only JWT fixtures. Existing DB membership still authorizes every read/action.
import {SignJWT} from 'jose';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
// Same public fixture signing values as the existing veterinary-journey test; no production identity provider.
const demoEnv={JWT_SECRET:'product-batch01-demo-jwt-secret-at-least-32',JWT_ISSUER:'vethelp-product-demo',JWT_AUDIENCE:'vethelp-api'};
export async function staffState(role:'admin'|'vet'){
 const state=JSON.parse(readFileSync(resolve('../../dev/product-batch01/demo-state.local.json'),'utf8'));
 const token=await new SignJWT({roles:[role==='admin'?'CLINIC_ADMIN':'CLINIC_VETERINARIAN'],clinicIds:state.clinics.map((c:{clinicId:string})=>c.clinicId),locationIds:state.clinics.map((c:{locationId:string})=>c.locationId)}).setProtectedHeader({alg:'HS256'}).setSubject(role==='admin'?state.adminId:state.vetId).setIssuer(demoEnv.JWT_ISSUER).setAudience(demoEnv.JWT_AUDIENCE).setIssuedAt().setExpirationTime('2h').sign(new TextEncoder().encode(demoEnv.JWT_SECRET));
 return {cookies:[{name:'vethelp_clinic_session',value:token,domain:'127.0.0.1',path:'/',expires:Math.floor(Date.now()/1000)+7200,httpOnly:true,secure:false,sameSite:'Lax' as const}],origins:[]};
}
