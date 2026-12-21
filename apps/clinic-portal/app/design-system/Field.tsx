'use client';
import {useId,type InputHTMLAttributes} from 'react';
type FieldProps=InputHTMLAttributes<HTMLInputElement>&{label:string;hint?:string;error?:string};
export function Field({label,hint,error,id,...props}:FieldProps){const generated=useId(),fieldId=id??generated;const describedBy=[props['aria-describedby'],hint&&`${fieldId}-hint`,error&&`${fieldId}-error`].filter(Boolean).join(' ')||undefined;return <label className="vh-ds-field" htmlFor={fieldId}><span>{label}</span><input {...props} id={fieldId} aria-invalid={error?true:props['aria-invalid']} aria-describedby={describedBy}/>{hint&&<small id={`${fieldId}-hint`}>{hint}</small>}{error&&<small id={`${fieldId}-error`} role="alert">{error}</small>}</label>;}
