'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {useEffectiveSession} from '@/components/auth/EffectiveSessionProvider';
import {fetchClinicWorkspaceHome,type ClinicWorkspaceContext} from '@/lib/api/clinic-workspace-home';
type Display=ClinicWorkspaceContext&{serverNow:string};
const Context=createContext<Display|null>(null);
export const useClinicDisplayContext=()=>useContext(Context);
export function ClinicDisplayProvider({clinicId,locationId,children}:{clinicId:string;locationId:string;children:ReactNode}){
 const effective=useEffectiveSession();const identity=`${effective.session?.subjectId}:${JSON.stringify(effective.session?.effectiveCapabilities)}:${JSON.stringify(effective.session?.clinicScopes)}:${clinicId}:${locationId}`;
 const allowed=!effective.loading&&!effective.error&&Boolean(effective.session)&&effective.hasClinicScope(clinicId,locationId);
 const [owned,setOwned]=useState<{identity:string;context:Display}|null>(null);
 useEffect(()=>{setOwned(null);if(!allowed)return;let active=true;const abort=new AbortController();void fetchClinicWorkspaceHome({clinicId,locationId,signal:abort.signal}).then(value=>{if(active&&value.context)setOwned({identity,context:{...value.context,serverNow:value.serverNow}});}).catch(()=>{});return()=>{active=false;abort.abort();};},[allowed,identity,clinicId,locationId]);
 return <Context.Provider value={allowed&&owned?.identity===identity?owned.context:null}>{children}</Context.Provider>;
}
