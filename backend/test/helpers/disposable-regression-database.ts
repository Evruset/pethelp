import {randomUUID} from 'node:crypto';
import {Pool} from 'pg';
import {config} from '../../src/config';
import {DatabaseService} from '../../src/database/database.service';

/** Explicit local-only test mode: each legacy fixture receives a NEW fully migrated
 * database. Append-only audit/OCR triggers stay enabled; no fixture graph is reset.
 * The empty template and each failed/passed database are retained for diagnosis.
 */
export async function useFreshDisposableRegressionDatabase(database:DatabaseService):Promise<boolean>{
 if(process.env.POLISH_ISOLATED_LEGACY!=='true')return false;
 const template=new URL(config.databaseUrl);
 if(process.env.NODE_ENV!=='test'||template.hostname!=='127.0.0.1'||template.port!=='55518'||template.pathname!=='/owner_visual_polish_01_regression')throw Error('DISPOSABLE_REGRESSION_TEMPLATE_REQUIRED');
 const name='owner_visual_polish_01_case_'+randomUUID().replaceAll('-','');
 await database.pool.end();
 const maintenance=new URL(template);maintenance.pathname='/postgres';const admin=new Pool({connectionString:maintenance.toString(),max:1});
 try{await admin.query(`CREATE DATABASE "${name}" TEMPLATE "owner_visual_polish_01_regression"`);}finally{await admin.end();}
 const target=new URL(template);target.pathname='/'+name;
 Object.defineProperty(database,'pool',{value:new Pool({connectionString:target.toString(),max:20,idleTimeoutMillis:10_000,connectionTimeoutMillis:700}),configurable:true});
 return true;
}
