import {test as base,expect,type Page} from '@playwright/test';
import ts from 'typescript';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(__dirname,'../../..');
const localRequire=createRequire(resolve(root,'package.json'));
// Bundle installed React/ReactDOM and the exact production TSX; no app server or backend.
const modules=new Map<string,string>();
function bundle(id:string):string{
 if(modules.has(id))return id;
 const source=readFileSync(id,'utf8');modules.set(id,'');
 const compiled=id.endsWith('.tsx')||id.endsWith('.ts')?ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText:source;
 const deps:Record<string,string>={};
 for(const m of compiled.matchAll(/require\(["']([^"']+)["']\)/g)){
  const name=m[1];
  if(name==='./ClinicalIncidentPanel'||name==='@/app/design-system'||name==='@/components/auth/EffectiveSessionProvider')deps[name]=name;
  else deps[name]=bundle(createRequire(id).resolve(name));
 }
 modules.set(id,`function(module,exports,load){const require=n=>load(${JSON.stringify(deps)}[n]);\n${compiled}\n}`);return id;
}
const component=bundle(resolve(root,'components/clinical/ClinicalWorkflowPanel.tsx'));
const react=bundle(localRequire.resolve('react')),dom=bundle(localRequire.resolve('react-dom/client'));
const readback=bundle(resolve(root,'lib/api/veterinarian-visits.ts'));
const registry=[...modules].map(([id,source])=>`${JSON.stringify(id)}:${source}`).join(',');
const ids={clinic:'10000000-0000-4000-8000-000000000001',location:'10000000-0000-4000-8000-000000000002',appointment:'10000000-0000-4000-8000-000000000003',pet:'10000000-0000-4000-8000-000000000004',visit:'10000000-0000-4000-8000-000000000005',result:'10000000-0000-4000-8000-000000000006',author:'10000000-0000-4000-8000-000000000007'};
const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Clinical component verification</title></head><body><div id="root"></div><script>
const process={env:{NODE_ENV:'development'}},registry={${registry}},cache={};
function load(id){if(cache[id])return cache[id].exports;const module={exports:{}};cache[id]=module;registry[id](module,module.exports,load);return module.exports;}
const React=load(${JSON.stringify(react)}),ReactDOM=load(${JSON.stringify(dom)});window.IS_REACT_ACT_ENVIRONMENT=true;
registry['@/app/design-system']=(m)=>m.exports={Button:({variant,...props})=>React.createElement('button',props),Status:({tone,...props})=>React.createElement('span',props)};
registry['@/components/auth/EffectiveSessionProvider']=(m)=>m.exports={useEffectiveSession:()=>({session:window.session})};
registry['./ClinicalIncidentPanel']=(m)=>m.exports={ClinicalIncidentPanel:()=>null};
const {ClinicalWorkflowPanel}=load(${JSON.stringify(component)}),{loadVeterinarianVisitClinicalReadback}=load(${JSON.stringify(readback)});
window.ids=${JSON.stringify(ids)};window.session={subjectId:ids.author,roles:['CLINIC_VETERINARIAN'],effectiveCapabilities:['clinical.visit.workspace.read','clinical.visit.complete'],clinicScopes:[{clinicId:ids.clinic,locationId:ids.location}]};
const now='2026-10-22T09:00:00.000Z';
window.overview={serverNow:now,scheduledEnd:now,appointmentVersion:1,unpublishedAgeSeconds:null,escalatedAt:null,appointmentId:ids.appointment,petId:ids.pet,bookingState:'COMPLETED',appointmentState:'COMPLETED',visitState:'COMPLETED',documentState:'DRAFT',visitId:ids.visit,visitVersion:1,assignmentGeneration:1,assignedDoctor:'Synthetic veterinarian',doctors:[],assignmentWarning:false};
window.snapshot={visitId:ids.visit,result:{id:ids.result,visitId:ids.visit,authorId:ids.author,status:'DRAFT',clinicalSummary:'SENSITIVE SERVER ORIGINAL',version:1,createdAt:now,updatedAt:now,publishedAt:null},amendments:[]};
window.calls=[];const rules=[],tokens=new Map();
window.transport={
 queue(id,match,outcome){let enter,complete;const entered=new Promise(r=>enter=r),completion=new Promise(r=>complete=r);const token={id,match,outcome,entered,enter,completion,complete};tokens.set(id,token);rules.push(token);},
 wait(id){return tokens.get(id).entered;},
 async release(id,outcome){const token=tokens.get(id);token.release(outcome);await token.completion;},
};
function response(outcome){if(outcome.network)throw new TypeError('Synthetic connection failure');return new Response(JSON.stringify(outcome.body??{code:'SYNTHETIC_RESPONSE'}),{status:outcome.status??200,headers:{'Content-Type':'application/json'}});}
window.fetch=async(input,init={})=>{
 const url=String(input),method=init.method??'GET',call={url,method,body:init.body??null,headers:init.headers??{}};calls.push(call);
 const i=rules.findIndex(t=>url.endsWith(t.match.path)&&method===(t.match.method??'GET'));
 if(i>=0){const t=rules.splice(i,1)[0];t.enter(call);let outcome=t.outcome;if(outcome.hold)outcome=await new Promise(r=>t.release=r);try{return response(outcome);}finally{t.complete();}}
 if(url.endsWith('/clinical-workflow'))return response({body:method==='GET'?structuredClone(overview):{petId:overview.petId,attestationId:'10000000-0000-4000-8000-000000000008',assignmentGeneration:overview.assignmentGeneration}});
 if(method==='GET'&&url.endsWith('/results'))return response({body:structuredClone(snapshot)});
 if(method==='PATCH'){snapshot.result={...snapshot.result,...JSON.parse(init.body),version:snapshot.result.version+1};return response({body:structuredClone(snapshot.result)});}
 if(url.endsWith('/publish')){snapshot.result.status='PUBLISHED';snapshot.result.publishedAt=now;return response({body:structuredClone(snapshot.result)});}
 if(url.endsWith('/amendments'))return response({body:{amendmentId:'10000000-0000-4000-8000-000000000009',resultId:ids.result,visitId:ids.visit,authorId:ids.author,version:1,content:JSON.parse(init.body).content,createdAt:now,publishedAt:now},status:201});
 throw Error('Unexpected component request '+method+' '+url);
};
let root;window.mount=async(published=false)=>{if(published){snapshot.result.status='PUBLISHED';snapshot.result.publishedAt=now;overview.documentState='PUBLISHED';snapshot.amendments=[{amendmentId:'10000000-0000-4000-8000-000000000009',resultId:ids.result,visitId:ids.visit,authorId:ids.author,version:1,content:'SENSITIVE EXISTING AMENDMENT',createdAt:now,publishedAt:now}];}
 // Exercise the real closed-contract readback parser before testing the editor.
 await loadVeterinarianVisitClinicalReadback({visitId:ids.visit});calls.length=0;root=ReactDOM.createRoot(document.getElementById('root'));window.props={clinicId:ids.clinic,locationId:ids.location,appointmentId:ids.appointment,patientName:'Synthetic patient A'};await window.rerender();};
window.rerender=async()=>React.act(async()=>{root.render(React.createElement(React.StrictMode,null,React.createElement(ClinicalWorkflowPanel,props)));});
window.act=React.act;
window.unmount=async()=>React.act(async()=>root.unmount());
</script></body></html>`;
export const test=base.extend<{editor:Editor}>({editor:async({page},use)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://clinical-component.test/**',r=>r.fulfill({contentType:'text/html',body:html}));await page.goto('https://clinical-component.test/');await use(new Editor(page));await page.evaluate(async()=>{if((window as any).unmount)await (window as any).unmount();});expect(errors).toEqual([]);}});
export {expect,ids};
export class Editor{
 constructor(readonly page:Page){}
 async mount(published=false){await this.page.evaluate(p=>(window as any).mount(p),published);await expect(this.page.getByRole('heading',{name:'Консультация',exact:true})).toBeVisible();await expect(this.textbox(published)).toBeVisible();await expect(this.textbox(published)).toBeEnabled();}
 textbox(amendment=false){return this.page.getByRole('textbox',{name:amendment?'Текст уточнения':'Текст осмотра',exact:true});}
 async click(name:string){const button=this.page.getByRole('button',{name,exact:true});await expect(button).toBeEnabled();await button.evaluate(async el=>{await (window as any).act(async()=>{(el as HTMLButtonElement).click();});});}
 async enter(text:string,amendment=false){const input=this.textbox(amendment);await expect(input).toBeVisible();await expect(input).toBeEnabled();await input.evaluate(async(el,value)=>{await (window as any).act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});},text);await expect(input).toHaveValue(text);}
 async attest(){await this.page.getByRole('checkbox',{name:'Я сверил пациента и открытую запись',exact:true}).evaluate(async el=>{await(window as any).act(async()=>{(el as HTMLInputElement).click();});});await this.click('Подтвердить пациента');await expect(this.page.getByText('Пациент подтверждён для текущего назначения. Подтверждение действует 30 минут.',{exact:true})).toBeVisible();}
 async queue(id:string,path:string,outcome:unknown,method='GET'){await this.page.evaluate(({id,path,outcome,method})=>(window as any).transport.queue(id,{path,method},outcome),{id,path,outcome,method});}
 async wait(id:string){return this.page.evaluate(id=>(window as any).transport.wait(id),id);}
 async release(id:string,outcome:unknown){await this.page.evaluate(async({id,outcome})=>{await(window as any).act(async()=>{await(window as any).transport.release(id,outcome);});},{id,outcome});}
 async refresh(){await this.click('Обновить данные');}
 async read(){await this.click('Прочитать серверную версию');}
 async denyState(){await expect(this.page.getByRole('heading',{name:'Заключение недоступно',exact:true})).toBeVisible();await expect(this.page.locator('textarea')).toHaveCount(0);await expect(this.page.locator('body')).not.toContainText('SENSITIVE');await expect(this.page.getByRole('button',{name:/Сохранить черновик|Опубликовать|Прочитать серверную версию|Подтвердить пациента/})).toHaveCount(0);}
 async snapshot(){return this.page.evaluate(()=>structuredClone((window as any).snapshot));}
}
