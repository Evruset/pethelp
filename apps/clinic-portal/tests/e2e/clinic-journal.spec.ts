import {test,expect,type BrowserContext} from '@playwright/test';
import {createServer,type Server,type ServerResponse} from 'node:http';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {SignJWT} from 'jose';
import AxeBuilder from '@axe-core/playwright';
const clinicId='11111111-1111-4111-8111-111111111111',locationId='22222222-2222-4222-8222-222222222222';
const petId='33333333-3333-4333-8333-333333333333',holdId='44444444-4444-4444-8444-444444444444';
const cancelledId='55555555-5555-4555-8555-555555555555';
const evidenceBase=process.env.DESIGN_SYSTEM_EVIDENCE_DIR??'../../docs/product/evidence/PRODUCT-UI-PARITY-02';
const captures:unknown[]=[];
async function capture(page:import('@playwright/test').Page,id:string){const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();const violations=axe.violations.filter(v=>v.impact==='serious'||v.impact==='critical').map(v=>v.id);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);await page.screenshot({path:`${evidenceBase}/${id}.png`});captures.push({id,source:'TEST_INJECTED_BUILT_UI',violations,overflow});expect(violations).toEqual([]);expect(overflow).toBe(false);}
const at='2026-10-13T22:30:00.000Z',base=`/clinics/${clinicId}/locations/${locationId}`;
let detailReads = 0;
let server:Server,mode='ready',confirmed=false,declined=false,commands=0,readDenied=false,sessionDenied=false,homeRequests=0,readOnlyRole=false;
const json=(r:ServerResponse,status:number,value:unknown)=>{r.writeHead(status,{'Content-Type':'application/json'});r.end(JSON.stringify(value));};
const appointment=(id:string,statusCode='SCHEDULED')=>({appointmentId:id,aggregateVersion:1,statusCode,slot:{startsAt:'2026-10-14T09:00:00Z',endsAt:'2026-10-14T09:30:00Z'},pet:{id:petId,name:id===holdId?'Барни':'Луна',speciesLabel:'Кошка'},service:{displayName:'Консультация'}});
const pending=(id=holdId,start='2026-10-14T09:00:00Z')=>({holdId:id,version:4,holdExpiresAt:'2026-10-13T23:00:00Z',manualConfirmPendingAt:'2026-10-13T22:25:00Z',confirmationSlaExpiresAt:'2026-10-13T23:00:00Z',slot:{id:petId,startsAt:start,endsAt:new Date(Date.parse(start)+1800000).toISOString()},pet:{id:petId,name:'Барни',species:'cat'},service:{displayName:'Консультация'},latestAudit:null});
const queue=()=>({clinicId,locationId,serverNow:at,items:mode==='empty'||confirmed||declined?[]:mode==='many'?Array.from({length:50},(_,i)=>pending(`44444444-4444-4444-8444-${String(i+1).padStart(12,'0')}`)):mode==='hidden-head'?[pending(cancelledId,'2026-10-15T09:00:00Z'),pending()]:[pending()]});
function metadata(){return {clinicId,locationId,serverNow:at,generatedAt:at,freshness:{state:'FRESH',maxAgeSeconds:30},context:{clinicName:'Клиника синтетического журнала',locationAddress:'Филиал для проверки',locationPhone:null,timezone:'Europe/Moscow'},sections:['QUEUE','SCHEDULE','APPOINTMENTS','VETERINARIAN','QUALITY'].map(kind=>({kind,availability:kind==='QUEUE'||kind==='APPOINTMENTS'?'TEMPORARILY_UNAVAILABLE':'NOT_CONFIGURED',generatedAt:at}))};}
test.describe.configure({mode:'serial'});
test.use({timezoneId:'America/New_York'});
test.beforeAll(async()=>{server=createServer(async(req,res)=>{const u=new URL(req.url!,'http://127.0.0.1:3212');
 if(u.pathname==='/v1/auth/session')return json(res,200,{subjectId:'journal-user',roles:readOnlyRole?['CLINIC_VETERINARIAN']:['CLINIC_RECEPTIONIST'],effectiveCapabilities:sessionDenied?[]:['booking.queue.read','appointment.registry.read','schedule.read',...(mode==='desk-patients'||mode==='desk-guest'?['patient.admin.read']:[])],clinicScopes:sessionDenied?[]:[{clinicId,locationId}]});
 if(u.pathname.endsWith('/workspace-home')){homeRequests++;return json(res,mode==='missing-shell'&&homeRequests===2?503:200,mode==='missing-shell'&&homeRequests===2?{}:metadata());}
 if(u.pathname.endsWith('/booking-queue'))return json(res,readDenied?403:200,readDenied?{code:'LOCATION_SCOPE_DENIED'}:queue());
 if(u.pathname.endsWith(`/appointments/${cancelledId}`)){
   detailReads++;
   const guest=mode==='desk-guest';
   return readDenied ? json(res,403,{}) : json(res,200,{
     clinicId,locationId,serverNow:at,availableActions:[],
     appointment:{appointmentId:cancelledId,aggregateVersion:1,statusCode:'CANCELLED',createdAt:at},
     schedule:{...appointment(cancelledId).slot,timezone:'Europe/Moscow',sourceLabel:'Вручную'},
     owner:guest ? null : {displayName:'Нина',phone:'+79991112233'},
     ...(guest ? {subjectKind:'GUEST',guestContact:{displayName:'Гость',phone:'+79991112233',phoneVerified:false}} : {}),
     pet:{id:guest ? null : petId,displayName:'Луна',speciesLabel:'Кошка',breed:'Сибирская'},
     service:{displayName:'Консультация'},veterinarian:{displayName:'Анна Петрова'},resource:null,
   });
 }
 if(u.pathname.endsWith('/appointments')){
   if(mode==='error')return json(res,503,{code:'BACKEND_UNAVAILABLE'});
   const items=mode==='empty'?[]:u.searchParams.get('bucket')==='history'?[appointment(cancelledId,'CANCELLED')]:confirmed?[appointment(holdId)]:[];
   const contacts=u.searchParams.get('contacts')==='yes' && mode==='desk-patients';
   return json(res,200,{clinicId,locationId,serverNow:at,nextCursor:null,items:contacts
     ? items.map(item=>({...item,contact:{displayName:'Нина',phone:'+79991112233',email:'nina@example.test'}})) : items});
 }
 if(u.pathname.endsWith('/confirm')||u.pathname.endsWith('/decline')){commands++;expect(req.headers['if-match']).toBe('4');expect(req.headers['idempotency-key']).toMatch(/^[a-f0-9-]{36}$/);if(mode==='conflict')return json(res,409,{code:'HOLD_VERSION_CONFLICT'});if(mode==='command-denied')return json(res,403,{code:'LOCATION_SCOPE_DENIED'});confirmed=u.pathname.endsWith('/confirm');declined=!confirmed;return json(res,200,{status:confirmed?'CONFIRMED':'DECLINED'});}
 return json(res,404,{code:'NOT_FOUND'});
 });await new Promise<void>(r=>server.listen(3212,'127.0.0.1',r));});
test.afterAll(async()=>{const file=`${evidenceBase}/controlled-results.json`;const prior:typeof captures=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];const merged=new Map([...prior,...captures].map(value=>[(value as {id:string}).id,value]));writeFileSync(file,JSON.stringify([...merged.values()],null,2));await new Promise<void>(r=>server.close(()=>r()));});
async function login(context:BrowserContext,url:string){const token=await new SignJWT({roles:['CLINIC_RECEPTIONIST'],clinicIds:[clinicId],locationIds:[locationId]}).setSubject('journal-user').setProtectedHeader({alg:'HS256'}).sign(new TextEncoder().encode('clinic-e2e-secret-at-least-32-bytes'));await context.addCookies([{name:'vethelp_clinic_session',value:token,url,httpOnly:true,sameSite:'Lax'}]);}
test.beforeEach(async({context,baseURL})=>{mode='ready';homeRequests=0;readOnlyRole=false;confirmed=false;declined=false;commands=0;readDenied=false;sessionDenied=false;await login(context,baseURL!);});
async function open(page:import('@playwright/test').Page){await page.goto(`${base}/appointments`);await expect(page.getByRole('heading',{name:'Журнал записи',exact:true})).toBeVisible();await expect(page.locator('.vh-journal-day input[type=date]')).toHaveValue('2026-10-14');await expect(page.getByRole('button',{name:'Решить заявку →',exact:true})).toBeVisible();}
test('server branch day, both registry buckets and safe day/detail context',async({page})=>{await open(page);await expect(page.locator('.vh-journal')).toContainText('МСК');await expect(page.locator('.vh-journal-list')).toContainText('Отменена');await page.getByRole('button',{name:'Сегодня',exact:true}).click();await expect(page.locator('.vh-journal-list')).toContainText('Отменена');await expect(page.getByRole('link',{name:'Открыть запись'})).toHaveAttribute('href',`${base}/appointments/${cancelledId}?day=2026-10-14`);await page.getByRole('button',{name:'Следующий день'}).click();await expect(page.locator('.vh-journal-day input[type=date]')).toHaveValue('2026-10-15');await expect(page.getByText('На выбранный день записей нет.',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Сегодня',exact:true}).click();await expect(page.locator('.vh-journal-day input[type=date]')).toHaveValue('2026-10-14');});
test('hidden global FIFO head never makes filtered request actionable',async({page})=>{mode='hidden-head';await open(page);await expect(page.getByText('Сначала обработайте первую заявку филиала за 2026-10-15.',{exact:false})).toBeVisible();await page.getByRole('button',{name:'Решить заявку →'}).click();await expect(page.getByRole('button',{name:'Ожидает очередь',exact:true})).toBeDisabled();expect(commands).toBe(0);await page.keyboard.press('Escape');await page.getByRole('button',{name:'Открыть этот день'}).click();await page.getByRole('button',{name:'Решить заявку →'}).click();await expect(page.getByRole('button',{name:'Подтвердить',exact:true})).toBeEnabled();});
test('confirm uses existing command guards then refreshes queue AND appointment registry',async({page})=>{await open(page);await page.getByRole('button',{name:'Решить заявку →'}).click();await expect(page.getByRole('heading',{name:'Заявка · Барни'})).toBeFocused();await page.getByRole('button',{name:'Подтвердить',exact:true}).click();await expect(page.getByText('Нет ожидающих заявок на выбранный день.',{exact:true})).toBeVisible();await expect(page.locator('.vh-journal-list')).toContainText('Барни');await expect(page.locator('#journal-title')).toBeFocused();expect(commands).toBe(1);});
test('reject native reason dialog traps focus and performs guarded authoritative readback',async({page})=>{await open(page);await page.getByRole('button',{name:'Решить заявку →'}).click();await page.getByRole('button',{name:'Отклонить',exact:true}).click();await expect(page.getByRole('heading',{name:'Отклонить заявку'})).toBeFocused();await expect(page.getByRole('button',{name:'Предыдущий день'})).toBeDisabled();await page.getByLabel('Причина отклонения',{exact:true}).fill('Синтетическая проверка отказа');await page.getByRole('button',{name:'Отклонить заявку',exact:true}).click();await expect(page.getByText('Нет ожидающих заявок на выбранный день.',{exact:true})).toBeVisible();expect(commands).toBe(1);expect(declined).toBe(true);});
test('409 fences stale request and never adds a confirmed appointment',async({page})=>{mode='conflict';await open(page);await page.getByRole('button',{name:'Решить заявку →'}).click();await page.getByRole('button',{name:'Подтвердить',exact:true}).click();await expect(page.getByRole('button',{name:'Недоступно',exact:true})).toBeDisabled();await expect(page.locator('.vh-journal-list')).not.toContainText('Барни');expect(confirmed).toBe(false);expect(commands).toBe(1);await capture(page,'conflict-fenced');});
test('403 command and scope loss purge all protected journal facts',async({page})=>{mode='command-denied';await open(page);await page.getByRole('button',{name:'Решить заявку →'}).click();await page.getByRole('button',{name:'Подтвердить',exact:true}).click();await expect(page.getByText('Доступ к журналу утрачен. Защищённые данные скрыты.',{exact:true})).toBeVisible();await expect(page.getByText('Барни',{exact:true})).toHaveCount(0);await capture(page,'access-lost-command');mode='ready';await page.reload();await expect(page.locator('#journal-title')).toBeVisible();sessionDenied=true;await page.evaluate(()=>window.dispatchEvent(new Event('vethelp:session-changed')));await expect(page.getByText('Нет доступа к журналу этой локации.',{exact:true})).toBeVisible();await expect(page.locator('.vh-journal')).toHaveCount(0);await capture(page,'access-lost-session');});
test('empty, failed and delayed reads remain distinct',async({page})=>{mode='empty';await page.goto(`${base}/appointments`);await expect(page.getByText('На выбранный день записей нет.',{exact:true})).toBeVisible();await capture(page,'empty-day');mode='error';await page.getByRole('button',{name:'Обновить записи',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'Не удалось получить полный актуальный список.'})).toBeVisible();await expect(page.getByText('На выбранный день записей нет.',{exact:true})).toHaveCount(0);await capture(page,'stale-error');let release:()=>void=()=>{};const gate=new Promise<void>(r=>release=r);await page.route('**/api/clinic/*/locations/*/appointments?*',async route=>{await gate;await route.continue().catch(()=>{});});mode='empty';await page.getByRole('button',{name:'Обновить записи',exact:true}).click();await expect(page.getByText('Загружаем записи…',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Сегодня',exact:true}).click();await capture(page,'loading');release();await expect(page.getByText('На выбранный день записей нет.',{exact:true})).toBeVisible();});
test('390/768/1440 and 200% viewport reflow have no overflow and Axe serious/critical = 0',async({page})=>{await open(page);for(const width of [390,768,1440,720]){await page.setViewportSize({width,height:width===720?450:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(results.violations.filter(v=>v.impact==='serious'||v.impact==='critical')).toEqual([]);await capture(page,`mock-${width}`);}});

test('full queue prefix stays explicitly incomplete, never falsely empty',async({page})=>{mode='many';await page.goto(`${base}/appointments?day=2026-10-16`);await expect(page.getByText('Загружены первые 50 заявок филиала. Список за день может быть неполным.',{exact:true})).toBeVisible();await expect(page.getByText('Среди загруженных заявок нет заявок на этот день. Полнота списка не подтверждена.',{exact:true})).toBeVisible();await capture(page,'queue-prefix-incomplete');});
 test('read-only role receives no decision commands despite queue read access',async({page})=>{readOnlyRole=true;await open(page);await page.getByRole('button',{name:'Решить заявку →'}).click();await expect(page.getByRole('button',{name:'Подтвердить',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Отклонить',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Другое время',exact:true})).toHaveCount(0);expect(commands).toBe(0);await capture(page,'read-only-request');});
 test('queue refresh 403 purges both feeds',async({page})=>{await open(page);await expect(page.locator('.vh-journal-list')).toContainText('Луна');readDenied=true;await page.locator('.vh-journal-requests').getByRole('button',{name:'Обновить',exact:true}).click();await expect(page.getByText('Доступ к журналу утрачен. Защищённые данные скрыты.',{exact:true})).toBeVisible();await expect(page.locator('.vh-journal-list')).toHaveCount(0);await capture(page,'access-lost-poll');});
 test('metadata failure fences journal facts or preserves the authoritative timezone, and retry recovers',async({page})=>{mode='missing-shell';await page.route('**/api/clinic/*/locations/*/appointments?*',async route=>{const payload={clinicId,locationId,serverNow:at,nextCursor:null,items:new URL(route.request().url()).searchParams.get('bucket')==='history'?[{...appointment(cancelledId,'CANCELLED'),slot:{startsAt:'2026-10-13T22:00:00Z',endsAt:'2026-10-13T22:30:00Z'}}]:[]};await route.fulfill({status:200,json:payload});});await page.goto(`${base}/appointments`);const ready=page.getByRole('heading',{name:'Журнал записи',exact:true}),unavailable=page.getByRole('heading',{name:'Журнал временно недоступен',exact:true});await expect.poll(async()=>await ready.isVisible()||await unavailable.isVisible()).toBe(true);if(await unavailable.isVisible()){await expect(page.locator('.vh-journal-list')).toHaveCount(0);await page.getByRole('button',{name:'Повторить',exact:true}).click();}await expect(ready).toBeVisible();await expect(page.locator('.vh-journal-list')).toContainText('14 октября');await expect(page.locator('.vh-journal-list')).toContainText('01:00');await expect(page.locator('.vh-journal-list')).toContainText('МСК');await expect(page.locator('.vh-journal-list')).not.toContainText('UTC');});
test('initial server-clock error hides protected feeds and has an honest retry',async({page})=>{await page.route('**/api/clinic/*/locations/*/workspace-home',r=>r.fulfill({status:503,json:{}}));await page.goto(`${base}/appointments`);await expect(page.getByRole('heading',{name:'Журнал временно недоступен',exact:true})).toBeVisible();await expect(page.getByText('Барни',{exact:true})).toHaveCount(0);await capture(page,'metadata-error');});
test('initial server-clock loading is separate from an empty day',async({page})=>{let release:()=>void=()=>{};const gate=new Promise<void>(r=>release=r);await page.route('**/api/clinic/*/locations/*/workspace-home',async r=>{await gate;await r.continue().catch(()=>{});});await page.goto(`${base}/appointments`);await expect(page.getByText('Загружаем рабочий день филиала…',{exact:true})).toBeVisible();await capture(page,'metadata-loading');release();await expect(page.locator('#journal-title')).toBeVisible();});
test('initial wrong-scope queue is rejected while authorized appointment feed remains available',async({page})=>{await page.route('**/api/clinic/*/locations/*/booking-queue',r=>r.fulfill({status:200,json:{...queue(),locationId:petId}}));await page.goto(`${base}/appointments`);await expect(page.getByRole('alert').filter({hasText:'Заявки временно недоступны.'})).toBeVisible();await expect(page.locator('.vh-journal-list')).toContainText('Луна');await expect(page.getByText('Барни',{exact:true})).toHaveCount(0);await capture(page,'queue-error');});
test('appointment refresh 401 purges both feeds',async({page})=>{await open(page);await expect(page.locator('.vh-journal-list')).toContainText('Луна');await page.route('**/api/clinic/*/locations/*/appointments?*',r=>r.fulfill({status:401,json:{}}));await page.getByRole('button',{name:'Обновить записи',exact:true}).click();await expect(page.getByText('Доступ к журналу утрачен. Защищённые данные скрыты.',{exact:true})).toBeVisible();await expect(page.locator('.vh-journal-list')).toHaveCount(0);await capture(page,'access-lost-appointment');});

test('720CSS reflow keeps below-fold decision keyboard reachable inside native modal',async({page})=>{await page.setViewportSize({width:720,height:450});await open(page);const trigger=page.getByRole('button',{name:'Решить заявку →',exact:true});await trigger.scrollIntoViewIfNeeded();await trigger.focus();await page.keyboard.press('Enter');const modal=page.getByRole('dialog',{name:'Заявка · Барни',exact:true});await expect(modal.getByRole('heading',{name:'Заявка · Барни',exact:true})).toBeFocused();const confirm=modal.getByRole('button',{name:'Подтвердить',exact:true});await confirm.scrollIntoViewIfNeeded();await confirm.focus();await expect(confirm).toBeFocused();const box=await confirm.boundingBox();expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(720);expect(box!.y+box!.height).toBeLessThanOrEqual(450);await capture(page,'reflow-decision-reachable');const focusTrail=[];for(let i=0;i<10;i++){await page.keyboard.press('Tab');const focus=await modal.evaluate(el=>({inside:el.contains(document.activeElement),tag:document.activeElement?.tagName,documentFocus:document.hasFocus()}));focusTrail.push(focus);expect(focus.inside||focus.tag==='BODY'&&!focus.documentFocus).toBe(true);}writeFileSync(`${evidenceBase}/reflow-focus.json`,JSON.stringify({source:'TEST_INJECTED_BUILT_UI',focusTrail,nativeModalOrBrowserChromeOnly:true},null,2));await page.keyboard.press('Escape');await expect(trigger).toBeFocused();});

test('search stays within loaded day records and makes no additional read or mutation',async({page})=>{confirmed=true;await page.goto(`${base}/appointments`);await expect(page.getByRole('heading',{name:'Журнал записи',exact:true})).toBeVisible();await expect(page.locator('.vh-journal-list')).toContainText('Барни');const search=page.getByRole('searchbox',{name:'Поиск в загруженных записях'});await search.fill('нет такого пациента');await expect(page.locator('.vh-journal-list li')).toHaveCount(0);await expect(page.getByRole('status').filter({hasText:'Поиск ограничен выбранным днём'})).toContainText('Найдено: 0');await search.fill('Консультация');await expect(page.locator('.vh-journal-list')).toContainText('Барни');expect(commands).toBe(0);});

async function workspace(page:import('@playwright/test').Page) {
  await page.route('**/api/clinic/*/locations/*/workspace-home', route => route.fulfill({json:{
    ...metadata(),
    sections: metadata().sections.map(section => {
      const available = {...section, availability:'AVAILABLE'};
      if (section.kind === 'QUEUE') return {...available,
        facts:{waitingCount:1,requiresActionCount:0,oldestWaitAgeBucket:'5_TO_10_MIN',slaRisk:'NONE'},
        action:{route:'queue',labelKey:'WORKSPACE_OPEN_QUEUE'}};
      if (section.kind === 'APPOINTMENTS') return {...available,
        facts:{todayCount:0,requiresActionCount:0,nextScheduledAt:null},
        action:{route:'appointments',labelKey:'WORKSPACE_OPEN_APPOINTMENTS'}};
      return section;
    }),
  }}));
  await page.goto(base);
  await expect(page.locator('.desk-requests-header')).toBeVisible();
}

test('reception workspace shows scoped daily feeds and clears both on access loss', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await workspace(page);
  const requests=page.locator('.vh-journal-requests');
  await expect(requests).toContainText('Барни');
  await expect(page.locator('.vh-journal-list')).toContainText('Луна');
  await expect(page.locator('.crm-counts strong')).toHaveText(['0','0','0','1']);
  await expect(page.getByRole('heading',{name:'Заявки на выбранный день'})).toHaveCount(0);
  await expect(requests.locator('tbody tr')).toHaveCSS('border-inline-start-width','5px');
  expect(await requests.evaluate(el => {
    const box = el.getBoundingClientRect();
    const controls = document.querySelector('.vh-journal-day')!.getBoundingClientRect();
    const counts = document.querySelector('.crm-counts')!.getBoundingClientRect();
    const visits = document.querySelector('.vh-journal-appointments')!.getBoundingClientRect();
    return counts.bottom <= visits.top && visits.top <= controls.top &&
      controls.bottom <= box.top && box.bottom <= visits.bottom;
  })).toBe(true);
  await expect(requests).not.toContainText('Загружено по филиалу');
  await expect(page.getByRole('button',{name:'Профиль клиента'})).toHaveCount(0);
  await capture(page,'workspace-1440');
  await page.getByRole('button',{name:'Свернуть меню'}).click();
  await expect(page.getByRole('button',{name:'Развернуть меню'})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await capture(page,'workspace-390');
  readDenied=true;
  await requests.getByRole('button',{name:'Обновить',exact:true}).click();
  await expect(page.locator('.vh-workspace-feedback[role=alert]')).toContainText('Нет доступа');
  await expect(page.locator('.vh-workspace')).toHaveCount(0);
});

test('workspace keeps only live approvals, respecting the first pending request across days', async ({page}) => {
  const expired = {...pending(petId), confirmationSlaExpiresAt:'2026-10-13T22:29:59Z',
    pet:{id:petId, name:'Истекла', species:'cat'}};
  const firstOtherDay = {...pending(cancelledId,'2026-10-15T09:00:00Z'),
    holdExpiresAt:'2026-10-15T08:55:00Z',confirmationSlaExpiresAt:'2026-10-15T08:55:00Z'};
  let earlier = true;
  await page.route('**/api/clinic/*/locations/*/booking-queue', route => route.fulfill({
    json:{...queue(),items:earlier ? [expired,firstOtherDay,pending()] : [expired,pending()]},
  }));
  await workspace(page);
  const requests = page.locator('.vh-journal-requests');
  await expect(requests).not.toContainText('Истекла');
  await expect(requests.locator('tbody tr')).toHaveCount(1);
  await expect(requests).toContainText('1 на согласовании');
  const decision = requests.getByRole('button',{name:/Решить заявку/});
  await decision.click();
  await expect(page.getByRole('button',{name:'Ожидает очередь'})).toBeDisabled();
  await page.keyboard.press('Escape');
  await requests.getByRole('button',{name:'Открыть этот день'}).click();
  await expect(requests).toContainText('Ответить до 15.10, 11:55');
  await page.getByRole('button',{name:'Сегодня',exact:true}).click();
  await expect(requests).toContainText('Осталось на ответ');
  earlier = false;
  await requests.getByRole('button',{name:'Обновить',exact:true}).click();
  await expect(requests.getByRole('button',{name:'Открыть этот день'})).toHaveCount(0);
  await decision.click();
  await expect(page.getByRole('button',{name:'Подтвердить',exact:true})).toBeEnabled();
  await page.keyboard.press('Escape');
  expect(commands).toBe(0);
});

test('workspace searches doctor, local start and calendar day without hiding pending approvals', async ({page}) => {
  let pages = 0;
  await page.route('**/api/clinic/*/locations/*/appointments?*', route => {
    pages++;
    const items = new URL(route.request().url()).searchParams.get('bucket') === 'history' ? [] : [
      {...appointment(holdId), veterinarian:{displayName:'Семён Петров'}},
      {...appointment(cancelledId),veterinarian:{displayName:'Вера Иванова'},
        slot:{startsAt:'2026-10-15T06:30:00Z',endsAt:'2026-10-15T07:00:00Z'}},
    ];
    return route.fulfill({json:{clinicId,locationId,serverNow:at,nextCursor:null,items}});
  });
  await workspace(page);
  const list = page.locator('.vh-journal-list');
  const search = page.getByRole('searchbox');
  await expect(list).toContainText('Семён Петров');
  const reads = pages;
  await search.fill('Семен 12:00');
  await expect(list).toContainText('Барни');
  await search.fill('09:00');
  await expect(list.locator('li')).toHaveCount(0);
  await expect(page.locator('.desk-priority')).toContainText('Барни');
  expect(pages).toBe(reads);
  await search.fill('15.10.2026 Иванова 9:30');
  await expect(page.locator('.vh-journal-day input[type=date]')).toHaveValue('2026-10-15');
  await expect(list).toContainText('Луна');
  await expect(page.locator('.desk-priority')).not.toContainText('Барни');
  await search.fill('2026-10-14');
  await expect(list).toContainText('Барни');
  expect(commands).toBe(0);
});

test('workspace opens a scoped visit and limited customer preview, full card in a separate tab',async ({page})=>{
  test.skip(process.env.VETHELP_CLINIC_PATIENTS_REGISTRY!=='true','Requires patient registry');
  mode='desk-patients';
  detailReads=0;
  await workspace(page);
  const home=page.url();
  const row=page.locator('.desk-visit');
  const open=row.getByRole('button',{name:'Открыть запись'});
  const client=row.getByRole('button',{name:'Профиль клиента'});
  await expect(client).toHaveCount(0);
  await expect(row).toContainText('Нина');
  await expect(row).toContainText('+79991112233');
  await expect(row).toContainText('nina@example.test');
  expect(detailReads).toBe(0);
  const response = page.waitForResponse(r => r.url().endsWith(`/appointments/${cancelledId}?view=preview`));
  await open.click();
  const data = await (await response).json();
  expect(data.client).toEqual({ownerName:'Нина', phoneLast4:'2233', breed:'Сибирская'});
  expect(JSON.stringify(data)).not.toContain('+79991112233');
  const popup=page.getByRole('dialog');
  await expect(popup.getByRole('heading',{name:'Карточка записи'})).toBeFocused();
  await expect(popup).toContainText('Анна Петрова');
  await expect(popup).toContainText('12:00–12:30');
  await expect(popup.getByRole('button',{name:'Профиль клиента'})).toHaveCount(0);
  await expect(popup).toContainText('Нина');
  await expect(popup).toContainText('+79991112233');
  await expect(popup).toContainText('nina@example.test');
  expect(detailReads).toBe(1);
  const full=popup.getByRole('link',{name:/Открыть полную карточку/});
  await expect(full).toHaveAttribute('rel','noopener noreferrer');
  const [card]=await Promise.all([page.waitForEvent('popup'),full.click()]);
  await expect(card).toHaveURL(`${base}/patients/${petId}`);
  await card.close();
  await expect(page).toHaveURL(home);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await expect(popup).toContainText('nina@example.test');
  await page.setViewportSize({width:390,height:844});
  await capture(page,'workspace-client-390');
  await popup.getByRole('button',{name:'Закрыть'}).click();
  await expect(open).toBeFocused();
  readDenied=true;
  await open.click();
  await expect(page.locator('.vh-workspace-feedback[role=alert]')).toContainText('Нет доступа');
  await expect(page.locator('.vh-workspace')).toHaveCount(0);
  expect(commands).toBe(0);
});

test('workspace follows the configured confirmation deadline when the original hold has expired', async ({page}) => {
  const first = {...pending(cancelledId), holdExpiresAt:'2026-10-13T22:29:00Z',
    pet:{id:petId,name:'Снежок',species:'cat'}};
  await page.route('**/api/clinic/*/locations/*/booking-queue',route=>route.fulfill({
    json:{...queue(),items:[first,pending()]},
  }));
  await workspace(page);
  const requests = page.locator('.vh-journal-requests');
  const pilot = process.env.MVP_SCOPE_PROFILE === 'PILOT_V1';
  await expect(requests.locator('tbody tr')).toHaveCount(pilot ? 2 : 1);
  await requests.getByRole('button',{name:/Решить заявку/}).first().click();
  await expect(page.getByRole('heading',{name:pilot ? 'Заявка · Снежок' : 'Заявка · Барни'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Подтвердить',exact:true})).toBeEnabled();
  expect(commands).toBe(0);
});

test('workspace preview omits owner and guest contacts without a readable patient',async ({page})=>{
  for (const state of ['ready','desk-guest']) {
    mode=state;
    const response = await page.request.get(`/api/clinic/${clinicId}/locations/${locationId}/appointments/${cancelledId}?view=preview`);
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toContain('no-store');
    const preview=await response.json();
    expect(preview.client).toBeNull();
    expect(preview.pet.id).toBe(state==='desk-guest' ? null : petId);
    expect(JSON.stringify(preview)).not.toMatch(/79991112233|2233|Нина|Гость|Сибирская|guestContact|ownerName|phoneLast4/);
  }
});
