import {NotFoundException} from '@nestjs/common';
import type {PoolClient} from 'pg';
/** Stable persisted root, independent of feature/admission flags. Never cache permission. */
export async function clinicalRoot(client:PoolClient,id:string,write=false){
 const row=(await client.query<{id:string;safety_restricted:boolean;restriction_generation:number;restricted:boolean}>(`SELECT v.id,v.safety_restricted,v.restriction_generation,(v.safety_restricted OR EXISTS(SELECT 1 FROM clinical_schema.incident_restrictions r WHERE r.source_visit_id=v.id)) restricted FROM clinical_schema.visits v WHERE v.id=$1 ${write?'FOR UPDATE':'FOR SHARE'} OF v`,[id])).rows[0];
 if(!row)throw new NotFoundException({code:'CLINICAL_VISIT_NOT_FOUND'});return row;
}
export async function assertClinicalUnrestricted(client:PoolClient,id:string,write=false){const root=await clinicalRoot(client,id,write);if(root.safety_restricted||root.restricted)throw new NotFoundException({code:'CLINICAL_CONTENT_UNAVAILABLE'});return root;}
/** Materialize a bounded admission set under SHARE locks; later SQL may only use these IDs. */
export async function ownerClinicalAdmission(client:PoolClient,owner:string,pet:string){
 const rows=(await client.query<{id:string;restricted:boolean}>(`SELECT v.id,(v.safety_restricted OR EXISTS(SELECT 1 FROM clinical_schema.incident_restrictions r WHERE r.source_visit_id=v.id)) restricted FROM clinical_schema.visits v WHERE v.owner_id=$1 AND v.pet_id=$2 ORDER BY v.id FOR SHARE OF v`,[owner,pet])).rows;
 return{allowed:rows.filter(r=>!r.restricted).map(r=>r.id),restricted:rows.some(r=>r.restricted)};
}
