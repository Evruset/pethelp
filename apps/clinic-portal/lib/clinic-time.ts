export function localInputValue(date:Date,timeZone='UTC'){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
 const get=(type:string)=>parts.find(p=>p.type===type)!.value;
 return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}
// Convert an explicitly labelled clinic-local form value; transport ISO instants stay unchanged.
export function clinicLocalInstant(value:string,timeZone='UTC'){
 if(/(?:Z|[+-]\d{2}:\d{2})$/.test(value))return new Date(value).toISOString();
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);if(!m)throw Error('INVALID_LOCAL_TIME');
 const desired=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);let candidate=desired;
 for(let i=0;i<3;i++){const local=localInputValue(new Date(candidate),timeZone);const seen=Date.parse(local+'Z');candidate+=desired-seen;}
 if(localInputValue(new Date(candidate),timeZone)!==value)throw Error('INVALID_LOCAL_TIME');
 return new Date(candidate).toISOString();
}
