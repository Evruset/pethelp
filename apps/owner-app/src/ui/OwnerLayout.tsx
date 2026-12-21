import {VetoraShell} from './VetoraShell';
import {OwnerArtwork} from './OwnerArtwork';
import {ownerDesign as o} from './owner-design';
import {createContext,useContext,useState,useRef,useEffect,type PropsWithChildren,type ReactNode} from 'react';
import {Image,Platform,Pressable,ScrollView,Text,useWindowDimensions,View,type ImageSourcePropType} from 'react-native';
import {designTokens as d} from './owner-theme';
import {uiTokens as t} from './tokens';

const icons={
 home:require('../../assets/vetora-home/icon-home.png'),plus:require('../../assets/vetora-home/icon-plus.png'),calendar:require('../../assets/vetora-home/icon-calendar.png'),heart:require('../../assets/vetora-home/icon-heart.png'),person:require('../../assets/vetora-home/icon-person.png'),search:require('../../assets/vetora-home/icon-search.png'),paw:require('../../assets/vetora-home/icon-paw.png'),clinic:require('../../assets/vetora-home/icon-clinic.png'),file:require('../../assets/vetora-home/icon-file.png'),arrow:require('../../assets/vetora-home/icon-arrow.png'),shield:require('../../assets/vetora-home/icon-shield.png'),clock:require('../../assets/vetora-home/icon-clock.png'),check:require('../../assets/vetora-home/icon-check.png'),therapy:require('../../assets/vetora-home/therapy.png'),vaccination:require('../../assets/vetora-home/vaccination.png'),diagnostic:require('../../assets/vetora-home/diagnostic.png'),surgery:require('../../assets/vetora-home/surgery.png'),dental:require('../../assets/vetora-home/dental.png'),
} satisfies Record<string,ImageSourcePropType>;
export type OwnerIconName=keyof typeof icons;
export function OwnerIcon({name,size=28,color}:{name:OwnerIconName;size?:number;color?:string}){
 // Explicit semantic status/directional colors retain their meaning; decorative art keeps its materials.
 const semanticTint=color&&(['clock','check','shield','arrow'] as OwnerIconName[]).includes(name)?color:undefined;
 return <Image accessible={false} source={icons[name]} resizeMode="contain" style={{width:size,height:size,tintColor:semanticTint}}/>;
}
export function OwnerBrand({compact=false}:{compact?:boolean}){return <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Image accessible={false} source={require('../../assets/vetora-home/logo.png')} resizeMode="contain" style={{width:compact?32:40,height:compact?32:40}}/>{!compact?<Text style={{fontSize:27,fontWeight:'800',letterSpacing:-1.2,color:d.color.ink}}>Vetora</Text>:null}</View>;}
export type OwnerDestination='home'|'book'|'bookings'|'health'|'profile';
type Navigation={area?:'portal'|'account';onReceipts?():void;onClinics?():void;onServices?():void;onLeaveAuth?():void;discoveryActive?:'clinics'|'services';profileLabel?:string;active:OwnerDestination;onHome():void;onBook():void;onBookings():void;onHealth():void;onProfile():void};
const NavigationContext=createContext<Navigation|null>(null);
const SummaryActions=createContext<ReactNode>(null);
export const OwnerNavigationProvider=NavigationContext.Provider;
export function useOwnerViewport(){const {width}=useWindowDimensions();return {width,mobile:width<d.layout.tablet,tablet:width>=d.layout.tablet&&width<d.layout.desktop,desktop:width>=d.layout.desktop};}

function NavigationItem({icon,label,selected,onPress,compact=false,disabled=false}:{disabled?:boolean;icon:OwnerIconName;label:string;selected:boolean;onPress():void;compact?:boolean}){
 const [focused,setFocused]=useState(false);
 return <Pressable accessibilityRole="button" accessibilityLabel={label==='Записи'?'Все мои записи':label} aria-current={selected?'page':undefined} disabled={disabled} accessibilityState={{disabled}} onPress={onPress} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={{minHeight:d.control.comfortable,minWidth:0,flex:compact?1:undefined,flexDirection:compact?'column':'row',alignItems:'center',justifyContent:compact?'center':'flex-start',paddingHorizontal:compact?4:16,paddingVertical:d.space.tight,gap:compact?5:12,backgroundColor:selected&&!compact?t.color.soft:'transparent',borderRadius:12,borderWidth:2,borderColor:focused?t.color.primary:'transparent'}}>
  <OwnerIcon name={icon} size={compact?28:34} color={selected?t.color.primary:t.color.muted}/><Text style={{fontSize:compact?d.type.caption.size:d.type.body.size,lineHeight:compact?d.type.caption.line:d.type.label.line,fontWeight:selected?'700':'500',color:selected?t.color.primary:t.color.muted}}>{label}</Text>
 </Pressable>;
}
function NavigationBar({rail=false,desktop=false,disabled=false}:{rail?:boolean;desktop?:boolean;disabled?:boolean}){
 const nav=useContext(NavigationContext);if(!nav)return null;
 const items:[OwnerDestination,OwnerIconName,string,()=>void][]=[['home','home','Главная',nav.onHome],['book','plus','Записаться',nav.onBook],['bookings','calendar','Записи',nav.onBookings],['health','heart','Здоровье',nav.onHealth]];
 return <View role="navigation" accessibilityLabel="Навигация владельца" style={{flexDirection:desktop||rail?'column':'row',gap:desktop?8:0,paddingHorizontal:desktop?12:4,paddingVertical:desktop?16:6}}>{items.map(([id,icon,label,action])=><NavigationItem key={id} icon={icon} label={label} selected={nav.active===id} disabled={disabled} onPress={action} compact={!desktop}/>)}</View>;
}
export function OwnerScaffold({children,title,onBack,backLabel='Назад',backDisabled=false,step,footer,layout='content',navigation=true,summaryActions=false}:PropsWithChildren<{title:string;onBack?():void;backLabel?:string;backDisabled?:boolean;step?:string;footer?:ReactNode;layout?:'content'|'auth'|'detail';navigation?:boolean;summaryActions?:boolean}>){
 const v=useOwnerViewport(),nav=useContext(NavigationContext),wide=!v.mobile,authenticated=Boolean(nav)&&navigation&&layout!=='auth';
 const headingRef=useRef<Text>(null);
 useEffect(()=>{if(Platform.OS!=='web')return;const frame=requestAnimationFrame(()=>headingRef.current?.focus?.());return()=>cancelAnimationFrame(frame);},[title]);
 const frameWidth=layout==='auth'?d.layout.detail:o.layout.workspace;
 const [backFocused,setBackFocused]=useState(false);
 const pageBody=<View role="main" style={{flex:1,minWidth:0,minHeight:0}}>
   <View style={{minHeight:v.mobile?56:76,backgroundColor:'#fff',borderBottomWidth:wide?1:0,borderColor:t.color.subtleBorder,paddingHorizontal:v.mobile?20:32,flexDirection:'row',alignItems:'center',gap:d.space.control}}>
    {onBack?<Pressable accessibilityRole="button" accessibilityLabel={backLabel} disabled={backDisabled} onPress={onBack} onFocus={()=>setBackFocused(true)} onBlur={()=>setBackFocused(false)} style={{minWidth:d.control.minimum,minHeight:44,borderRadius:11,borderWidth:2,borderColor:backFocused?t.color.primary:'transparent',alignItems:'center',justifyContent:'center',opacity:backDisabled?0.5:1,transform:[{rotate:backLabel==='Начать вход заново'?'0deg':'180deg'}],paddingHorizontal:backLabel==='Начать вход заново'?8:0,maxWidth:backLabel==='Начать вход заново'?140:undefined}}><>{backLabel==='Начать вход заново'?<Text style={{fontSize:d.type.caption.size,lineHeight:d.type.caption.line,fontWeight:'600',color:t.color.primary,textAlign:'center'}}>{backLabel}</Text>:<OwnerIcon name="arrow" color={t.color.ink}/>}</></Pressable>:null}
    <Text ref={headingRef} aria-level={1} {...(Platform.OS==='web'?{tabIndex:-1}:{})} accessibilityRole="header" style={{fontSize:v.mobile?d.type.section.size:d.type.title.size,lineHeight:v.mobile?d.type.section.line:d.type.title.line,fontWeight:'700',letterSpacing:-.4,color:t.color.ink,flex:1}}>{title==='VetHelp'?'Vetora':title}</Text>
    {Platform.OS!=='web'&&nav&&navigation?<Pressable accessibilityRole="button" accessibilityLabel={nav.profileLabel??"Профиль"} disabled={backDisabled} onPress={nav.onProfile} style={{minWidth:d.control.minimum,height:d.control.minimum,paddingHorizontal:nav.profileLabel?8:0,borderRadius:14,backgroundColor:'#edf7f9',borderWidth:1,borderColor:'#bfdce4',flexDirection:'row',gap:6,alignItems:'center',justifyContent:'center'}}>{nav.profileLabel?<><OwnerIcon name="person" size={28}/><Text style={{fontSize:d.type.caption.size,fontWeight:'600',color:t.color.primary}}>{nav.profileLabel}</Text></>:<OwnerIcon name="person" size={20} color={t.color.muted}/>}</Pressable>:null}
   </View>
   <ScrollView tabIndex={Platform.OS==='web'?0:undefined} accessibilityLabel={title} keyboardShouldPersistTaps="handled" style={{flex:1}} contentContainerStyle={{flexGrow:1,width:'100%',maxWidth:frameWidth,alignSelf:'center',padding:v.mobile?d.space.component:v.tablet?d.space.section:d.space.page,paddingTop:v.mobile?d.space.tight:d.space.section,paddingBottom:d.space.section,gap:d.space.component}}>
    {process.env.EXPO_PUBLIC_PRODUCT_DEMO==='true'?<Text style={{fontSize:d.type.caption.size,color:t.color.muted}}>Демо · тестовые данные</Text>:null}
    {step?<Text style={{color:t.color.muted,fontSize:d.type.caption.size,fontWeight:'600'}}>{step}</Text>:null}
    {layout==='auth'&&wide?<View style={{flexDirection:'row',gap:d.space.region,flex:1,alignItems:'center'}}><View style={{flex:1,gap:d.space.section,padding:d.space.section}}><OwnerArtwork kind="care" width="100%" height={220} decorative priority/><Text style={{fontSize:v.desktop?44:32,lineHeight:v.desktop?52:40,fontWeight:'700',letterSpacing:-1,color:t.color.ink}}>Рядом, когда{`\n`}нужна забота</Text><Text style={{fontSize:d.type.body.size,lineHeight:d.type.section.line,color:t.color.muted,maxWidth:380}}>Питомцы, запись в клинику и история здоровья — в одном месте.</Text></View><View style={{flex:1,maxWidth:440,backgroundColor:'#fff',borderRadius:24,padding:v.desktop?32:24,gap:d.space.component,borderWidth:1,borderColor:t.color.subtleBorder}}>{children}{footer?<View style={{paddingTop:d.space.control,gap:d.space.tight}}>{footer}</View>:null}</View></View>:<SummaryActions.Provider value={wide&&summaryActions?footer:null}>{children}</SummaryActions.Provider>}
    {footer&&wide&&layout!=='auth'&&!summaryActions?<View testID="inline-actions" style={{alignSelf:'flex-start',maxWidth:'100%',gap:d.space.tight,padding:d.space.section,borderRadius:d.radius.card,backgroundColor:d.color.surface}}>{footer}</View>:null}
   </ScrollView>
   {footer&&!wide?<View testID="sticky-actions" style={{backgroundColor:'#fff',borderTopWidth:1,borderColor:t.color.subtleBorder,paddingHorizontal:d.space.section,paddingVertical:d.space.control}}><View style={{width:'100%',maxWidth:wide?440:1180,alignSelf:wide?'flex-end':'center',gap:d.space.tight}}>{footer}</View></View>:null}
   {Platform.OS!=='web'&&authenticated&&v.mobile?<View style={{backgroundColor:'#fff',borderTopWidth:1,borderColor:t.color.subtleBorder,paddingBottom:Platform.OS==='ios'?16:0}}><NavigationBar disabled={backDisabled}/></View>:null}
  </View>;
 if(Platform.OS==='web'){
  const navigate=(action?:(()=>void))=>action?()=>{nav?.onLeaveAuth?.();action();}:undefined;
  return <VetoraShell area={nav?.area} onReceipts={nav?.onReceipts} contained title={`${title==='VetHelp'?'Vetora':title} · Vetora`} active={!nav||layout==='auth'?undefined:nav.active==='book'?nav.discoveryActive??'services':nav.active==='home'?'home':nav.active==='bookings'?'bookings':nav.active==='health'?'health':'profile'} disabled={backDisabled||!navigation||!nav} profileLabel={nav?nav.profileLabel??'Профиль':'Войти'} onHome={navigate(nav?.onHome)} onClinics={navigate(nav?.onClinics??nav?.onBook)} onServices={navigate(nav?.onServices??nav?.onBook)} onProfile={nav?.onProfile} onBookings={!nav||nav.profileLabel==='Войти'?undefined:navigate(nav.onBookings)} onHealth={!nav||nav.profileLabel==='Войти'?undefined:navigate(nav.onHealth)}>{pageBody}</VetoraShell>;
 }
 return <View style={{flex:1,flexDirection:'row',backgroundColor:v.mobile?d.color.surface:d.color.canvas,minHeight:0}}>
  {authenticated&&wide?<View role="complementary" accessibilityLabel="Боковая панель Vetora" style={{width:v.desktop?o.layout.rail:o.layout.compactRail,backgroundColor:'#fff',borderRightWidth:1,borderColor:t.color.subtleBorder,paddingTop:d.space.section}}><View style={{paddingHorizontal:v.desktop?24:12,alignItems:v.desktop?'flex-start':'center',gap:d.space.tight}}><OwnerBrand compact={!v.desktop}/></View><View style={{height:24}}/><NavigationBar rail={v.tablet} desktop={v.desktop} disabled={backDisabled}/></View>:null}
{pageBody}
 </View>;
}

export function OwnerColumns({primary,secondary,ratio=1.6}:{primary:ReactNode;secondary:ReactNode;ratio?:number}){
 const {desktop,width}=useOwnerViewport(),actions=useContext(SummaryActions);
 // Reserve enough primary-column width after accounting for the shell and rail.
 const stacked=width<1100;
 return <View style={{flexDirection:stacked?'column':'row',gap:d.space.section,alignItems:'flex-start'}}>
  <View testID="owner-primary" style={{flexGrow:stacked?0:ratio,flexShrink:stacked?0:1,flexBasis:stacked?'auto':0,minWidth:0,width:stacked?'100%':undefined,gap:d.space.component}}>{primary}</View>
  {secondary||actions?<View testID="owner-secondary" style={{flexGrow:0,flexShrink:0,flexBasis:'auto',width:stacked?'100%':width>=1440?o.layout.summary:desktop?300:260,minWidth:0,gap:d.space.component,...(!stacked&&Platform.OS==='web'?{position:'sticky' as 'relative',top:d.space.section}:{})}}>{secondary}{actions?<View testID="summary-actions" style={{backgroundColor:d.color.surface,borderRadius:d.radius.card,padding:d.space.section,gap:d.space.tight,borderWidth:1,borderColor:d.color.border}}>{actions}</View>:null}</View>:null}
 </View>;
}
export function OwnerSection({title,action,children}:{title:string;action?:ReactNode;children:ReactNode}){return <View style={{gap:d.space.control}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:d.space.control}}><Text accessibilityRole="header" style={{fontSize:d.type.section.size,lineHeight:d.type.section.line,fontWeight:'700',color:t.color.ink}}>{title}</Text>{action}</View>{children}</View>;}
export function OwnerQuietRow({icon,title,subtitle,onPress,label}:{icon:OwnerIconName;title:string;subtitle?:string;onPress():void;label?:string}){const [focused,setFocused]=useState(false);return <Pressable accessibilityRole="button" accessibilityLabel={label??title} onPress={onPress} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={{minHeight:72,paddingVertical:d.space.component,paddingHorizontal:focused?10:0,flexDirection:'row',alignItems:'center',gap:d.space.component,borderBottomWidth:1,borderColor:focused?t.color.primary:'#edf0f4',backgroundColor:'#fff',borderRadius:focused?10:0}}><View style={{width:44,height:d.control.minimum,borderRadius:13,backgroundColor:t.color.soft,alignItems:'center',justifyContent:'center'}}><OwnerIcon name={icon} size={28}/></View><View style={{flex:1,minWidth:0,gap:d.space.micro}}><Text style={{fontSize:d.type.body.size,lineHeight:d.type.label.line,fontWeight:'600',color:t.color.ink}}>{title}</Text>{subtitle?<Text style={{fontSize:d.type.caption.size,lineHeight:d.type.caption.line,color:t.color.muted}}>{subtitle}</Text>:null}</View><OwnerIcon name="arrow" size={16} color={t.color.muted}/></Pressable>;}
