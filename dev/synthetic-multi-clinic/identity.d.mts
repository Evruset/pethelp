export type FixtureAccount={login:string;role:string;clinic_id:string;location_id:string;owner_id:string;account_id:string};
export type FixtureSession={token:string;expiresAt:string;userId:string};
export const base:string;
export function account(login:string):Promise<FixtureAccount>;
export function credential(account:FixtureAccount):Promise<FixtureSession>;
export function api(path:string,session:FixtureSession,method?:string,body?:unknown,version?:number,key?:string):Promise<{status:number;json:any}>;
