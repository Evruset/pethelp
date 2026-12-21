import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {receiptToken,type GuestReceipt} from './guest-api';
const INDEX='vethelp.guest.receipts.v1',KEY='vethelp.guest.receipt.';
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
async function read(key:string){return Platform.OS==='web'?window.sessionStorage.getItem(key):SecureStore.getItemAsync(key);}
async function write(key:string,value:string){if(Platform.OS==='web'){window.sessionStorage.setItem(key,value);return;}await SecureStore.setItemAsync(key,value);}
async function remove(key:string){if(Platform.OS==='web'){window.sessionStorage.removeItem(key);return;}await SecureStore.deleteItemAsync(key);}
async function index():Promise<string[]>{const raw=await read(INDEX);if(!raw)return[];try{const x:unknown=JSON.parse(raw);return Array.isArray(x)&&x.length<=5&&x.every(uuid)?x:[];}catch{return[];}}
export async function readGuestReceipts():Promise<GuestReceipt[]>{const keys=await index(),out:GuestReceipt[]=[];for(const key of keys){const raw=await read(KEY+key);if(!raw)continue;try{const x=JSON.parse(raw);if(['NOT_SENT','UNCERTAIN','SUBMITTED'].includes(x.submission)&&receiptToken(x.token)&&x.idempotencyKey===key&&typeof x.expiresAt==='string'&&Number.isFinite(Date.parse(x.expiresAt))&&x.context&&['clinicId','locationId','serviceId','slotId'].every(k=>uuid(x.context[k]))&&Number.isInteger(x.context.expectedSlotVersion)&&x.context.expectedSlotVersion>0)out.push(x);}catch{/* Invalid local data grants no authority. */}}return out;}
export async function saveGuestReceipt(receipt:GuestReceipt){const keys=await index();if(!keys.includes(receipt.idempotencyKey)&&keys.length>=5){const unused=(await readGuestReceipts()).find(r=>r.submission==='NOT_SENT');if(!unused)throw Error('GUEST_LOCAL_RECEIPT_LIMIT');await remove(KEY+unused.idempotencyKey);keys.splice(keys.indexOf(unused.idempotencyKey),1);}await write(KEY+receipt.idempotencyKey,JSON.stringify(receipt));await write(INDEX,JSON.stringify([receipt.idempotencyKey,...keys.filter(k=>k!==receipt.idempotencyKey)]));}
export async function removeGuestReceipt(receipt:GuestReceipt){await remove(KEY+receipt.idempotencyKey);await write(INDEX,JSON.stringify((await index()).filter(k=>k!==receipt.idempotencyKey)));}
