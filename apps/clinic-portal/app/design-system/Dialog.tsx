'use client';
import {useEffect,useRef,useState,type HTMLAttributes} from 'react';
import {createPortal} from 'react-dom';
type Props=HTMLAttributes<HTMLDivElement>&{onClose?:()=>void;busy?:boolean};
const candidates='button,input,textarea,select,a[href],[tabindex]';
function tabbables(panel:HTMLElement){return [...panel.querySelectorAll<HTMLElement>(candidates)].filter(element=>element.tabIndex>=0&&!element.matches(':disabled,input[type="hidden"]')&&!element.closest('[hidden],[inert],[aria-hidden="true"]')&&element.getClientRects().length>0&&getComputedStyle(element).visibility!=='hidden');}
function ModalFrame({className='',onClose,busy=false,sheet=false,...props}:Props&{sheet?:boolean}){
  const ref=useRef<HTMLDivElement>(null),[mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  useEffect(()=>{
    if(!mounted||!ref.current)return;
    const previous=document.activeElement as HTMLElement|null,panel=ref.current;
    const focusInside=()=>{(tabbables(panel)[0]??panel).focus();};
    const containFocus=(event:FocusEvent)=>{if(event.target instanceof Node&&!panel.contains(event.target))focusInside();};
    document.addEventListener('focusin',containFocus);focusInside();
    return()=>{document.removeEventListener('focusin',containFocus);if(previous?.isConnected)previous.focus();};
  },[mounted]);
  if(!mounted)return null;
  return createPortal(<div className={`vh-ds-overlay ${sheet?'vh-ds-overlay--sheet':''}`}><div {...props} ref={ref} tabIndex={-1} className={`${sheet?'vh-ds-sheet':'vh-ds-dialog'} ${className}`} role="dialog" aria-modal="true" aria-busy={busy||undefined} onKeyDown={event=>{
    props.onKeyDown?.(event);if(event.defaultPrevented)return;
    if(event.key==='Escape'&&!busy&&onClose){event.preventDefault();onClose();}
    if(event.key==='Tab'&&ref.current){const items=tabbables(ref.current),first=items[0],last=items[items.length-1];
      if(!items.length){event.preventDefault();ref.current.focus();}
      else if(event.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===ref.current)){event.preventDefault();first.focus();}
    }
  }}/></div>,document.body);
}
export function Dialog(props:Props){return <ModalFrame {...props}/>;}
export function Sheet(props:Props){return <ModalFrame {...props} sheet/>;}
