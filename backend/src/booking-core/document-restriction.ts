import type {DatabaseService} from '../database/database.service';
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { PoolClient } from 'pg';
/** Stable document row is the admission lease; never feature-flag persisted denial. */
export async function documentRoot(client: PoolClient, id: string, ownerId: string, petId: string, write = false) {
  const row = (await client.query<{ id: string; restricted: boolean; generation: number; version: number }>(`
    SELECT d.id,(d.safety_restricted OR EXISTS(SELECT 1 FROM medical_schema.document_restrictions r WHERE r.document_id=d.id)) AS restricted,
      d.restriction_generation AS generation,d.restriction_version AS version
    FROM pet_schema.pet_documents d WHERE d.id=$1 AND d.owner_id=$2 AND d.pet_id=$3
      AND d.deleted_at IS NULL AND d.doc_type IN ('PASSPORT','HISTORY')
    FOR ${write ? 'UPDATE' : 'SHARE'} OF d`, [id, ownerId, petId])).rows[0];
  if (!row) throw new NotFoundException({ code: 'MEDICAL_SHARE_NOT_FOUND' });
  return row;
}
export async function assertDocumentUnrestricted(client: PoolClient, id: string, ownerId: string, petId: string) {
  const root = await documentRoot(client, id, ownerId, petId);
  if (root.restricted) throw new NotFoundException({ code: 'MEDICAL_SHARE_NOT_FOUND' });
  return root;
}

/** SQL predicate for the same persisted root, not a separate permission cache. Aliases are source constants. */
export function documentUnrestrictedSql(alias: string) {
  if (!/^[a-z][a-z_]*$/.test(alias)) throw new Error('INVALID_DOCUMENT_SQL_ALIAS');
  return `(NOT ${alias}.safety_restricted AND NOT EXISTS(SELECT 1 FROM medical_schema.document_restrictions dr WHERE dr.document_id=${alias}.id))`;
}
/** Lease only roots represented by this response/command, in one stable-ID batch before share locks. */
export async function lockDocumentDisclosure(client: PoolClient, owner: string, pet: string, ids: string[]) {
  const unique=[...new Set(ids)].sort();if(!unique.length)return;
  const rows=(await client.query<{id:string}>(`SELECT d.id FROM pet_schema.pet_documents d
    WHERE d.owner_id=$1 AND d.pet_id=$2 AND d.id=ANY($3::uuid[]) AND d.deleted_at IS NULL
      AND d.doc_type IN ('PASSPORT','HISTORY') AND ${documentUnrestrictedSql('d')}
    ORDER BY d.id FOR SHARE OF d`,[owner,pet,unique])).rows;
  if(rows.length!==unique.length)throw new ServiceUnavailableException({code:'DOCUMENT_ADMISSION_RETRY'});
}
/** Repeat the complete disclosure admission after snapshot invalidation, never an individual SQL statement. */
export async function documentDisclosureTransaction<T>(db: Pick<DatabaseService,'withTransaction'>, work:(client:PoolClient)=>Promise<T>, retryShareKey=false):Promise<T>{
  for(let attempt=0;attempt<3;attempt++){
    try{return await db.withTransaction(work,{isolationLevel:'REPEATABLE READ'});}
    catch(error){const e=error as {code?:string;constraint?:string};
      const retry=e.code==='40001'||(retryShareKey&&e.code==='23505'&&e.constraint==='appointment_data_shares_owner_id_idempotency_key_key');
      if(!retry)throw error;if(attempt===2)throw new ServiceUnavailableException({code:'DOCUMENT_ADMISSION_RETRY'});
    }
  }
  throw new ServiceUnavailableException({code:'DOCUMENT_ADMISSION_RETRY'});
}
