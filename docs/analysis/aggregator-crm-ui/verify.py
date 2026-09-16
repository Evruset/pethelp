"""Local verification of the recorded run. No API calls or database access."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
data = json.loads((root/'evidence.json').read_text())
steps = data['steps']
assert len(data['cases']) == 21
assert set(data['cases']) == {s['stage'] for s in steps}
state = {table:{r['id']:r for r in rows} for table,rows in data['baseline'].items()}
posts=[]
for i,s in enumerate(steps,1):
    assert int(s['n']) == i
    image=root/'screens'/s['img']
    assert image.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    for r in s['http']:
        if r['method']=='POST':
            posts.append(r)
            assert r['nest']['method']=='POST'
            if r.get('headers',{}).get('idempotency-key'):
                assert r['headers']['idempotency-key']==r['nest']['key']
    for table,changes in s['changes'].items():
        for change in changes:
            row = change['after'] or change['before']
            key = row['id']
            current=state.setdefault(table,{})
            assert current.get(key)==change['before'], (i,table,key)
            if change['after'] is None:
                del current[key]
            else:
                current[key]=change['after']
    for slot in state['slots'].values():
        assert 0 <= slot['held_count'] + slot['booked_count'] <= slot['capacity']
    if i==10:
        luna=s['changes']['holds'][0]
        for field in ('confirmation_sla_expires_at','expires_at','state'):
            assert luna['before'][field]==luna['after'][field]
    if i==12:
        assert [r['state'] for r in state['holds'].values()]==['MANUAL_CONFIRM_PENDING','CONFIRMED']
    if i in (47,104):
        assert not s['changes']
    if i in (30,36,109,125):
        assert s['changes']['swaps'][0]['after']['state']=={30:'DECLINED',36:'ACCEPTED',109:'EXPIRED',125:'DECLINED'}[i]
    if i==125:
        assert len(s['changes']['slots'])==2 and all(not x['after']['booked_count'] and not x['after']['held_count'] for x in s['changes']['slots'])
for table,rows in data['last'].items():
    assert state[table]=={r['id']:r for r in rows}
holds={r.get('pet_name'):r for r in state['holds'].values()}
assert len(holds)==len(state['holds'])==11
assert holds['Тиша']['state']=='EXPIRED'
assert holds['Графит']['state']=='CONFIRMED'
assert holds['Сима']['management_owner_id'] is None
assert holds['Ирис']['management_owner_id'] and holds['Ирис']['pet_id'] is None
assert holds[None]['pet_id'] and holds[None]['subject_kind']=='OWNER'
assert len([r for r in posts if r.get('status')==409])==1
assert len([r for r in posts if not r.get('status') and r['nest']['status']==201])==1
assert len(posts)==data['postTotal']
assert {r['lifecycle_state'] for r in state['appointments'].values()} >= {'CANCELLED_BY_USER','CANCELLED_BY_CLINIC','CONFIRMED','NO_SHOW'}
assert sum(r['lifecycle_state']=='NO_SHOW' for r in state['appointments'].values())==1
assert sum(r['event_type']=='APPOINTMENT_NO_SHOW' for r in state['events'].values())==1
print('Verified',len(data['cases']),'scenarios,',len(steps),'screens,',len(posts),'POSTs,',len(holds),'bookings')

assert all(p.get('status') == p['nest']['status'] for p in posts if p.get('status'))
assert sorted(p['status'] for p in posts if p.get('status',0) >= 400)==[404,409,422]
assert all(s['t']<=t['t'] for s,t in zip(steps,steps[1:]))
from datetime import datetime
no_show=next(a for a in state['appointments'].values() if a['lifecycle_state']=='NO_SHOW')
stamp=lambda t:datetime.fromisoformat(t.replace('Z','+00:00')).timestamp()
grace_end=stamp(state['slots'][no_show['slot_id']]['starts_at'])+600
assert steps[139]['t']/1000 < grace_end <= steps[140]['t']/1000 < stamp(no_show['no_show_at'])
assert state['slots'][no_show['slot_id']]['booked_count']==1
assert len(state['appointments'])==8
print('Checked no-show timing, retained capacity and HTTP response codes')
