import {createElement,useState} from 'react';
import {Image,Platform,Text,View,type DimensionValue} from 'react-native';
import {ownerArtwork} from './owner-artwork.generated';
import {designTokens as d} from './owner-theme';
type Kind=keyof typeof ownerArtwork;
const labels:Record<Kind,string>={dog:'Иллюстрация собаки',cat:'Иллюстрация кошки',other:'Иллюстрация питомца',clinic:'Иллюстрация клиники, фото филиала пока нет',care:'Иллюстрация собаки и кошки'};
function ArtImage({kind,decorative,priority,photoUri}:{kind:Kind;decorative:boolean;priority:boolean;photoUri?:string}){
 const [failed,setFailed]=useState(false),art=ownerArtwork[kind];
 const branded=kind==='care'?require('../../assets/vetora-home/hero.webp'):kind==='clinic'?require('../../assets/vetora-home/icon-clinic.png'):undefined;
 const fallbackUri=typeof branded==='string'?branded:branded?.uri??branded?.default??art.uri;
 if(Platform.OS==='web')return createElement('img',{src:photoUri&&!failed?photoUri:fallbackUri,alt:decorative?'':photoUri&&!failed?'Фото питомца':labels[kind],loading:priority?'eager':'lazy',decoding:'async','data-owner-art':kind,'data-art-source':photoUri&&!failed?'provided-photo':'original-illustration',onError:()=>setFailed(true),style:{display:'block',width:'100%',height:'100%',objectFit:photoUri&&!failed?'cover':'contain'}});
 return <Image accessible={!decorative} accessibilityLabel={photoUri&&!failed?'Фото питомца':labels[kind]} source={photoUri&&!failed?{uri:photoUri}:branded??art.png} onError={()=>setFailed(true)} resizeMode={photoUri&&!failed?'cover':'contain'} style={{width:'100%',height:'100%'}}/>;
}
export function OwnerArtwork({kind,width='100%',height=160,decorative=false,priority=false,photoUri}:{kind:Kind;width?:DimensionValue;height?:number;decorative?:boolean;priority?:boolean;photoUri?:string}){
 return <View style={{width,height,overflow:'hidden',flexShrink:0}}><ArtImage key={photoUri??kind} kind={kind} decorative={decorative} priority={priority} photoUri={photoUri}/></View>;
}
type ClinicPhoto=Readonly<{uri:string;credit:string}>;
function ClinicVisualContent({compact,photo}:{compact:boolean;photo?:ClinicPhoto}){
 const [failed,setFailed]=useState(false);const actual=photo?.uri&&!failed;
 return <View style={{gap:d.space.micro,width:compact?160:'100%',minWidth:0}}>{actual?<Image accessibilityLabel="Фото филиала клиники" source={{uri:photo.uri}} onError={()=>setFailed(true)} resizeMode="cover" style={{width:'100%',height:compact?100:180,borderRadius:14}}/>:<OwnerArtwork kind="clinic" height={compact?90:144}/>}<Text style={{fontSize:d.type.caption.size,lineHeight:d.type.caption.line,color:d.color.muted}}>{actual?photo.credit:'Фото филиала пока нет'}</Text></View>;
}
export function ClinicVisual({compact=false,photo}:{compact?:boolean;photo?:ClinicPhoto}){return <ClinicVisualContent key={photo?.uri??'illustration'} compact={compact} photo={photo}/>;}
