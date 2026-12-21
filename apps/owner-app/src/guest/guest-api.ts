import {apiClient,type ApiClient} from '@/api/client';
import {parseBookingResult,type BookingResult} from '@/booking/booking-api';
import type {AvailabilityHandoff} from '@/clinics/availability-api';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const receiptToken=(s:unknown):s is string=>typeof s==='string'&&/^gbr_[A-Za-z0-9_-]{43}$/.test(s);
const obj=(x:unknown):Record<string,unknown>=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('INVALID_GUEST_RESPONSE');return x as Record<string,unknown>;};
const iso=(x:unknown):x is string=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
export type GuestCommand=AvailabilityHandoff&{contactName:string;contactPhone:string;petName:string;petSpecies:'DOG'|'CAT'|'OTHER';termsAcknowledged:true;privacyAcknowledged:true;termsVersion:'GUEST_BOOKING_V1'};
export type GuestReceipt={submission:'NOT_SENT'|'UNCERTAIN'|'SUBMITTED';token:string;idempotencyKey:string;expiresAt:string;context:AvailabilityHandoff};
export type GuestStatus={holdId:string;state:string;status:'PENDING_CONFIRMATION'|'CONFIRMED'|'REJECTED'|'CANCELLED'|'EXPIRED'|'UNKNOWN';aggregateVersion:number;slotId:string;startsAt:string;endsAt:string;timezone:string;clinicName:string;address:string;serviceName:string;serverNow:string;receiptExpiresAt:string;notificationDelivered:false};
export function parseGuestStatus(raw:unknown):GuestStatus{
 const x=obj(raw);const keys=['holdId','state','status','aggregateVersion','slotId','startsAt','endsAt','timezone','clinicName','address','serviceName','serverNow','receiptExpiresAt','notificationDelivered'];
 if(Object.keys(x).sort().join()!==keys.sort().join()||!UUID.test(String(x.holdId))||!UUID.test(String(x.slotId))||!Number.isInteger(x.aggregateVersion)||Number(x.aggregateVersion)<1||!['PENDING_CONFIRMATION','CONFIRMED','REJECTED','CANCELLED','EXPIRED','UNKNOWN'].includes(String(x.status))||!iso(x.startsAt)||!iso(x.endsAt)||Date.parse(x.endsAt)<=Date.parse(x.startsAt)||!iso(x.serverNow)||!iso(x.receiptExpiresAt)||x.notificationDelivered!==false||['state','timezone','clinicName','address','serviceName'].some(k=>typeof x[k]!=='string'||!(x[k] as string).trim()||(x[k] as string).length>4096))throw Error('INVALID_GUEST_RESPONSE');
 try{new Intl.DateTimeFormat('ru-RU',{timeZone:x.timezone as string});}catch{throw Error('INVALID_GUEST_RESPONSE');}return x as unknown as GuestStatus;
}
export function createGuestApi(client:ApiClient=apiClient){return{
 async bootstrap(context:AvailabilityHandoff):Promise<GuestReceipt>{const {clinicId,locationId,serviceId}=context;const x=obj(await client.request('v1/guest/booking-contexts',{method:'POST',body:{clinicId,locationId,serviceId}}));if(!receiptToken(x.receiptToken)||!UUID.test(String(x.idempotencyKey))||!iso(x.expiresAt)||x.phoneVerified!==false)throw Error('INVALID_GUEST_RESPONSE');return{submission:'NOT_SENT',token:x.receiptToken,idempotencyKey:x.idempotencyKey as string,expiresAt:x.expiresAt,context};},
 async create(receipt:GuestReceipt,command:GuestCommand):Promise<{booking:BookingResult;receiptExpiresAt:string}>{const x=obj(await client.request('v1/guest/booking-holds',{method:'POST',headers:{'X-Guest-Receipt':receipt.token,'Idempotency-Key':receipt.idempotencyKey},body:command}));if(!iso(x.receiptExpiresAt)||x.phoneVerified!==false)throw Error('INVALID_GUEST_RESPONSE');const booking=parseBookingResult(x.booking);if(booking.slotId!==command.slotId)throw Error('INVALID_GUEST_RESPONSE');return{booking,receiptExpiresAt:x.receiptExpiresAt};},
 async read(receipt:GuestReceipt):Promise<GuestStatus>{return parseGuestStatus(await client.request('v1/guest/booking-status',{headers:{'X-Guest-Receipt':receipt.token}}));},
 async revoke(receipt:GuestReceipt){await client.request('v1/guest/receipt/revoke',{method:'POST',headers:{'X-Guest-Receipt':receipt.token}});},
};}
export const guestApi=createGuestApi();
