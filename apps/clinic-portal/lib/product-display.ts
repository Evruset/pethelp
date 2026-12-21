export const isDemoName=(value:string)=>/^(?:СИНТЕТИКА|ДЕМО)\s*[·:]| · СИНТЕТИКА · /.test(value);
export const clinicName=(value:string)=>value.replace(/^(?:СИНТЕТИКА|ДЕМО)\s*[·:]\s*/, '').trim()||'Клиника';
export function serviceDisplay(value:string,amount?:string){
 const marker=value.indexOf(' · СИНТЕТИКА · ');
 const name=marker<0?value: value.slice(0,marker);
 const suffix=marker<0?'':value.slice(marker+' · СИНТЕТИКА · '.length);
 const match=/^от (\d+(?:[.,]\d+)?) ₽; (.+)$/.exec(suffix);
 const parts=match?.[2].split(';').map(s=>s.trim())??[];
 return {name,demonstration:marker>=0,fromPrice:Boolean(match&&amount!==undefined&&Number(match[1].replace(',','.'))===Number(amount)),description:parts[0]??null,additionalCostConditions:parts.slice(1).join('; ')||null};
}
export function timezoneLabel(zone:string){return zone==='Europe/Moscow'?'МСК':zone;}
export const speciesName=(value:string)=>({DOG:'Собака',CAT:'Кошка',OTHER:'Другой вид'}[value]??'Вид не указан');
