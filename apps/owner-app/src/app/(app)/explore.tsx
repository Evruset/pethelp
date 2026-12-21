import {router,useLocalSearchParams} from 'expo-router';
import {PublicAggregator} from '@/guest/PublicAggregator';
export default function ExploreScreen(){const {view}=useLocalSearchParams<{view?:string}>();return <PublicAggregator key={view??'home'} initialView={view==='clinics'||view==='services'?view:undefined} onOwnerHome={()=>router.replace('/(app)')}/>;}
