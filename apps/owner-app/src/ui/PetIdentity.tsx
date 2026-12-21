import {designTokens as d} from '@/ui/owner-theme';
import {Text,View} from 'react-native';
import {OwnerArtwork} from './OwnerArtwork';
import {uiTokens} from './tokens';
export const petSpeciesLabel=(species?:string)=>species==='CAT'?'Кошка':species==='DOG'?'Собака':species==='OTHER'?'Другой питомец':'Питомец';
// Use only supplied photos; otherwise clearly illustrative species artwork, never an attributed portrait.
export function PetIdentity({name,species,photoUri}:{name:string;species?:string;photoUri?:string}){return <View style={{flexDirection:'row',alignItems:'center',gap:d.space.control}}><View accessible={false} style={{width:56,height:56,borderRadius:16,backgroundColor:uiTokens.color.soft,alignItems:'center',justifyContent:'center'}}><OwnerArtwork kind={species==='DOG'?'dog':species==='CAT'?'cat':'other'} height={56} width={56} decorative photoUri={photoUri}/></View><View style={{flex:1,minWidth:0,gap:d.space.micro}}><Text style={{fontSize:d.type.body.size,fontWeight:'600',color:uiTokens.color.ink}}>{name}</Text><Text style={{fontSize:d.type.caption.size,lineHeight:d.type.caption.line,color:uiTokens.color.muted}}>{petSpeciesLabel(species)}</Text></View></View>;}
