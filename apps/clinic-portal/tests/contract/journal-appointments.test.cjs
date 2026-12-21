const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadJournalAppointments,journalAppointmentsComplete}=require(process.env.JOURNAL_APPOINTMENTS_MODULE);
const input={clinicId:'clinic',locationId:'branch',day:'2026-10-14',timezone:'Europe/Moscow',signal:new AbortController().signal};
const item=(id,time,statusCode='SCHEDULED')=>({appointmentId:id,aggregateVersion:1,statusCode,slot:{startsAt:time,endsAt:'2026-10-15T15:00:00Z'},pet:{id:'pet',name:'Pet',speciesLabel:'Кошка'},service:null});
const snapshot=(items,nextCursor=null)=>({clinicId:'clinic',locationId:'branch',serverNow:'2026-10-14T05:00:00Z',items,nextCursor});
test('reads BOTH buckets, retains cancelled future appointments and applies branch day',async()=>{
 const calls=[];
 const result=await loadJournalAppointments(input,undefined,async q=>{calls.push(q.bucket);return snapshot(q.bucket==='upcoming'?[item('a','2026-10-13T22:00:00Z')]:[item('b','2026-10-14T09:00:00Z','CANCELLED')]);});
 assert.deepEqual(calls,['upcoming','history']);assert.deepEqual(result.items.map(x=>x.appointmentId),['a','b']);assert.equal(journalAppointmentsComplete(result),true);
});
test('does not declare empty after a bounded prefix; resumes exact opaque cursors',async()=>{
 const calls=[];const fetch=async q=>{calls.push([q.bucket,q.cursor,q.limit]);if(q.bucket==='history')return snapshot([]);if(!q.cursor)return snapshot([item('a','2026-10-12T09:00:00Z')],'opaque+/1');if(q.cursor==='opaque+/1')return snapshot([item('b','2026-10-13T09:00:00Z')],'opaque+/2');return snapshot([item('c','2026-10-14T09:00:00Z')]);};
 const first=await loadJournalAppointments(input,undefined,fetch);assert.equal(first.items.length,0);assert.equal(journalAppointmentsComplete(first),false);
 const second=await loadJournalAppointments(input,first,fetch);assert.equal(journalAppointmentsComplete(second),true);assert.equal(second.items[0].appointmentId,'c');assert.deepEqual(calls[3],['upcoming','opaque+/2',100]);assert.equal(first.items.length,0);
});
test('stops only after sorted timestamps pass selected day',async()=>{
 let calls=0;const result=await loadJournalAppointments(input,undefined,async q=>{calls++;return snapshot([item(q.bucket,q.bucket==='upcoming'?'2026-10-15T09:00:00Z':'2026-10-13T09:00:00Z')],'unused');});
 assert.equal(calls,2);assert.equal(journalAppointmentsComplete(result),true);
});
test('rejects cursor cycles, duplicate rows and unstable ordering',async()=>{
 for(const mode of ['cycle','duplicate','order'])await assert.rejects(loadJournalAppointments(input,undefined,async q=>{
  if(q.bucket==='history')return snapshot([]);
  if(!q.cursor)return snapshot([item('a','2026-10-13T09:00:00Z')],'one');
  return snapshot([item(mode==='duplicate'?'a':'b',mode==='order'?'2026-10-12T09:00:00Z':'2026-10-13T10:00:00Z')],mode==='cycle'?'one':null);
 }));
});
test('rejects cross-scope responses and conflicting snapshots instead of choosing a client status',async()=>{
 await assert.rejects(loadJournalAppointments(input,undefined,async()=>({...snapshot([]),locationId:'other'})),/SCOPE/);
 await assert.rejects(loadJournalAppointments(input,undefined,async q=>snapshot([item('a','2026-10-14T09:00:00Z',q.bucket==='upcoming'?'SCHEDULED':'CANCELLED')])),/CONFLICT/);
});
test('authorization and technical errors propagate, never become a complete empty day',async()=>{
 for(const status of [401,403,503])await assert.rejects(loadJournalAppointments(input,undefined,async()=>{throw Object.assign(new Error('read failed'),{status});}),{status});
});
