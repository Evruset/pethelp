import {matchesCatalogRegion,type CatalogRegion} from './catalog-region';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useSession} from '@/session/SessionProvider';
import {clinicName,serviceDisplay} from '@/ui/product-display';
import {clinicCatalogApi} from './clinic-catalog-api';
import {clinicServiceApi} from './clinic-service-api';
import type {ServiceIntent} from './ServiceDiscoveryScreen';
export function useServiceDiscovery(publicMode=false,region:CatalogRegion='all'){
 const {session}=useSession(),cache=useQueryClient();
 return useQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'service-discovery',...(region==='all'?[]:[region])],enabled:publicMode||Boolean(session),queryFn:async({signal})=>{
  const catalog=await clinicCatalogApi.list((publicMode?undefined:session!.opaqueCredential),signal);
  const snapshots=await Promise.all(catalog.clinics.filter(c=>matchesCatalogRegion(c.address,region)).map(c=>cache.fetchQuery({queryKey:['owner',publicMode?'public':session?.cacheScope,'clinic-services',c.clinicId,c.locationId],queryFn:()=>clinicServiceApi.read((publicMode?undefined:session!.opaqueCredential),c.clinicId,c.locationId,signal)})));
  const choices=new Map<string,ServiceIntent>();
  for(const c of snapshots)for(const service of c.services){const label=serviceDisplay(service.name).name;const composition=serviceDisplay(service.name);const description=composition.description==='Консультация/процедура по описанию'?null:composition.description;const key=JSON.stringify([label,description,composition.additionalCostConditions,...(!description&&!composition.additionalCostConditions?[c.clinicId,c.locationId,service.serviceId]:[])]);const item=choices.get(key)??{label,...(!description&&!composition.additionalCostConditions&&c.name?{origin:[clinicName(c.name),c.address].filter(Boolean).join(' · ')}:{}),...(description||composition.additionalCostConditions?{composition:[description,composition.additionalCostConditions].filter(Boolean).join(' · ')}:{}),offers:[]};item.offers.push({clinicId:c.clinicId,locationId:c.locationId,serviceId:service.serviceId});choices.set(key,item);}
  return [...choices.values()].sort((a,b)=>a.label.localeCompare(b.label,'ru'));
 }});
}
