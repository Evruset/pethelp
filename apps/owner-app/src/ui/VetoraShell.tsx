import type {ReactNode} from 'react';
import Head from 'expo-router/head';
import {router} from 'expo-router';
import {ownerBrand} from './owner-theme';
import {vetoraShellCSS} from './vetora-shell-css';
import {DimensionalIcon,discoveryHomeArtworkCSS} from '../guest/DiscoveryHomeArtwork';
import {discoveryHomeCSS,discoveryHomeAdaptations,discoveryHomeMobileFix,discoveryHomeContrastFix} from '../guest/discovery-home-css.generated';

const value=require('../../assets/vetora-home/logo.png');
const logo:string=typeof value==='string'?value:value.uri??value.default;
export type ShellDestination='home'|'clinics'|'services'|'bookings'|'health'|'profile';
type Props={children:ReactNode;id?:string;brand?:string;title?:string;contained?:boolean;area?:'portal'|'account';active?:ShellDestination;disabled?:boolean;profileLabel?:string;onHome?():void;onClinics?():void;onServices?():void;onProfile?():void;onBookings?:()=>void;onHealth?:()=>void;onReceipts?:()=>void;};

/** The single web sidebar/topbar for discovery, booking, login and the Owner cabinet. */
export function VetoraShell({children,id='vetora-shell',brand=ownerBrand.name,title,contained=false,area='account',active,disabled=false,profileLabel='Войти',onHome,onClinics,onServices,onProfile,onBookings,onHealth,onReceipts}:Props){
 const items:{id:string;icon:Parameters<typeof DimensionalIcon>[0]['name'];label:string;action:(()=>void)|undefined}[]=[
  {id:'home',icon:'home',label:'Главная',action:onHome},
  {id:'clinics',icon:'clinic',label:'Клиники',action:onClinics},
  {id:'doctors',icon:'person',label:'Врачи',action:undefined},
  {id:'services',icon:'file',label:'Услуги',action:onServices},
  ...(onBookings?[{id:'bookings',icon:'calendar' as const,label:'Записи',action:onBookings}]:[]),
  ...(onHealth?[{id:'health',icon:'heart' as const,label:'Здоровье',action:onHealth}]:[]),
 ];
 const navigation=<>{items.filter(item=>(area==='account'?['home','bookings','health']:['home','clinics','services']).includes(item.id)).map(item=><button key={item.id} aria-label={item.id==='doctors'?'Врачи — скоро':item.id==='bookings'?'Все мои записи':item.label} className={'nav-link'+(active===item.id?' active':'')} aria-current={active===item.id?'page':undefined} disabled={disabled||!item.action} onClick={item.action}><span className="nav-icon"><DimensionalIcon name={item.icon}/></span><span className="nav-text">{item.label}</span>{item.id==='doctors'?<span className="disabled-note">Скоро</span>:null}</button>)}</>;
 const brandmark=<><span className="logo-paw"><img src={logo} alt=""/></span><span className="brand-name">{brand}</span></>;
 const css=(discoveryHomeCSS+discoveryHomeAdaptations+discoveryHomeMobileFix+discoveryHomeContrastFix+discoveryHomeArtworkCSS).replaceAll('#vh-home','#'+id)+vetoraShellCSS.replaceAll('#vetora-shell','#'+id);
 return <div id={id} className={'vetora-shell '+area+'-shell'+(contained?' shell-contained':'')}><Head>{title?<title>{title}</title>:null}<style>{css}</style></Head><div className="layout">
  <aside className="sidebar" aria-label={area==='account'?'Личный кабинет':'Боковая панель'}><div className="logo">{brandmark}</div><nav className="nav" aria-label={area==='account'?'Навигация кабинета':'Навигация портала'}>{navigation}</nav></aside>
  <div className="main"><header className="topbar"><button className="header-brand logo" aria-label={brand+' — главная портала'} disabled={disabled||!onHome} onClick={area==='account'?()=>router.push('/(app)/explore'):onHome}>{brandmark}</button><span className="header-context">{area==='account'?'Личный кабинет':'Клиники и услуги для питомцев'}</span>{area==='account'?<nav className="portal-nav" aria-label="Навигация портала"><button className="nav-link" disabled={disabled||!onClinics} onClick={area==='account'?()=>router.push('/(app)/explore?view=clinics'):onClinics}>Клиники</button><button className="nav-link" disabled={disabled||!onServices} onClick={area==='account'?()=>router.push('/(app)/explore?view=services'):onServices}>Услуги</button></nav>:null}<div className="top-actions">{onReceipts?<button className="top-icon" aria-label="Мои гостевые заявки" disabled={disabled} onClick={onReceipts}><DimensionalIcon name="file"/></button>:null}<button className="login-btn" aria-label={profileLabel} disabled={disabled||!onProfile} onClick={onProfile}><DimensionalIcon name="person"/>{profileLabel}</button></div></header><div className="shell-content">{children}</div></div>
 </div><nav className="mobile-bottom" aria-label={area==='account'?'Мобильная навигация кабинета':'Мобильная навигация портала'}>{navigation}</nav></div>;
}
