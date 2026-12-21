const test = require('node:test');
const assert = require('node:assert/strict');
const {isJournalDay,journalDayAt,shiftJournalDay,journalReturnHref}=require(process.env.JOURNAL_DAY_MODULE);

test('only real, complete Gregorian calendar days enter URL context',()=>{
 for(const day of ['2026-10-14','2024-02-29','0001-01-01'])assert.equal(isJournalDay(day),true);
 for(const day of ['2026-02-29','2026-04-31','2026-1-01','2026-10-14T00:00Z','0000-01-01','https://other.test',null])assert.equal(isJournalDay(day),false);
});
test('branch-local day follows the supplied server instant across date boundaries',()=>{
 assert.equal(journalDayAt('2026-10-14T22:30:00Z','Europe/Moscow'),'2026-10-15');
 assert.equal(journalDayAt('2026-10-14T22:30:00Z','America/New_York'),'2026-10-14');
 assert.equal(journalDayAt('2026-10-14T22:30:00Z','UTC'),'2026-10-14');
 assert.throws(()=>journalDayAt('invalid','UTC'));
 assert.throws(()=>journalDayAt('2026-10-14T22:30:00Z','invalid-zone'));
});
test('day navigation crosses leap years and DST calendar days without device-zone arithmetic',()=>{
 assert.equal(shiftJournalDay('2024-03-01',-1),'2024-02-29');
 assert.equal(shiftJournalDay('2026-12-31',1),'2027-01-01');
 assert.equal(shiftJournalDay('2026-03-08',1),'2026-03-09');
 assert.equal(shiftJournalDay('2026-11-01',-1),'2026-10-31');
 assert.equal(shiftJournalDay('0099-12-31',1),'0100-01-01');
 assert.throws(()=>shiftJournalDay('2026-02-30',1));
});
test('return links are constructed from same-scope paths, never arbitrary return URLs',()=>{
 assert.equal(journalReturnHref('clinic','branch','2026-10-14'),'/clinics/clinic/locations/branch/appointments?day=2026-10-14');
 assert.equal(journalReturnHref('../clinic','a/b','2026-10-14'),'/clinics/..%2Fclinic/locations/a%2Fb/appointments?day=2026-10-14');
 assert.throws(()=>journalReturnHref('clinic','branch','//other.test'));
});
