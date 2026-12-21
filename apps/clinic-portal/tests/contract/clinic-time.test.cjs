const {test}=require('node:test');const assert=require('node:assert/strict');
const {localInputValue,clinicLocalInstant}=require(process.env.CLINIC_TIME_MODULE);
test('clinic local values are independent of the device timezone',()=>{assert.equal(localInputValue(new Date('2026-10-13T08:00:00Z'),'Europe/Moscow'),'2026-10-13T11:00');assert.equal(clinicLocalInstant('2026-10-13T11:00','Europe/Moscow'),'2026-10-13T08:00:00.000Z');assert.equal(clinicLocalInstant('2026-10-13T11:00','America/Los_Angeles'),'2026-10-13T18:00:00.000Z');});
test('rejects impossible calendar values and DST gaps',()=>{for(const value of ['2026-02-30T12:00','2026-03-08T02:30','invalid'])assert.throws(()=>clinicLocalInstant(value,'America/New_York'));});
test('transport offsets preserve their actual instant',()=>{assert.equal(clinicLocalInstant('2026-10-13T11:00:00+03:00','America/New_York'),'2026-10-13T08:00:00.000Z');});
