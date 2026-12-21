'use client';
import {useEffect,useRef,type ReactNode} from 'react';

/** Native modality keeps journal/day controls inert while an existing operation is open. */
export function QueueDialog({children,labelledBy,onClose,busy=false,className=''}:{children:ReactNode;labelledBy:string;onClose:()=>void;busy?:boolean;className?:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const dialog=ref.current;
    dialog?.showModal();
    const heading=dialog?.querySelector<HTMLElement>('h2');
    heading?.setAttribute('tabindex','-1');heading?.focus();
    return()=>{dialog?.close();if(trigger?.isConnected&&trigger!==document.body)trigger.focus();else document.getElementById('journal-title')?.focus();};
  },[]);
  return <dialog ref={ref} aria-labelledby={labelledBy} className={`vh-queue-modal ${className}`} onCancel={event=>{if(event.target!==event.currentTarget)return;event.preventDefault();if(!busy)onClose();}}>{children}</dialog>;
}
