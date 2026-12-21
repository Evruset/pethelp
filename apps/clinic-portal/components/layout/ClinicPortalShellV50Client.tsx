'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {useState, type ReactNode} from 'react';
import {ClinicDisplayProvider,useClinicDisplayContext} from './ClinicDisplayContext';
import {clinicName,isDemoName,timezoneLabel} from '@/lib/product-display';
import { EffectiveSessionProvider, useEffectiveSession } from '@/components/auth/EffectiveSessionProvider';
import { clinicShellPersona, resolveClinicShellNavigation, type ClinicShellNavigationItem } from './clinicPortalShellNavigation';
import vetoraLogo from '@/app/assets/vetora-logo.png';
import './clinic-portal-shell-iteration-07.css';

const navigationIcons: Record<ClinicShellNavigationItem['icon'], ReactNode> = {
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>,
  list: <path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  users: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-2a6 6 0 0 1 12 0v2H3zM17 15c2.2.1 4 1.9 4 4v1h-4"/></>,
  file: <path d="M6 2h8l5 5v15H6zM14 2v5h5M9 12h7M9 16h7"/>,
};

function ScopedContext({clinicId,locationId}:{clinicId:string;locationId:string}){
 const effective=useEffectiveSession();const context=useClinicDisplayContext();const allowed=!effective.loading&&!effective.error&&effective.hasClinicScope(clinicId,locationId);
 return <div className="vh-parity-scope">{context?<><strong>{clinicName(context.clinicName)}</strong><span>Филиал · {context.locationAddress||'Адрес уточняется'} · {timezoneLabel(context.timezone)}</span>{context.locationPhone?<span>{context.locationPhone}</span>:null}{isDemoName(context.clinicName)?<small>Демо · тестовые данные</small>:null}</>:<strong>{effective.loading?'Проверяем доступ…':allowed?'Рабочая локация · данные недоступны':'Рабочая локация недоступна'}</strong>}</div>;
}

function ShellNavigation({ clinicId, locationId, patientsEnabled, appointmentsEnabled, workspaceHomeEnabled, pilot, compact = false }: { clinicId: string; locationId: string; patientsEnabled: boolean; appointmentsEnabled?: boolean; workspaceHomeEnabled: boolean; pilot: boolean; compact?: boolean }) {
  const pathname = usePathname();
  const { session, loading, error, hasCapability, hasClinicScope, refresh } = useEffectiveSession();
  const basePath = `/clinics/${clinicId}/locations/${locationId}`;
  const hasExactScope = hasClinicScope(clinicId, locationId);
  const items = loading || error || !session || !hasExactScope
    ? []
    : resolveClinicShellNavigation(session.roles, hasCapability, patientsEnabled, workspaceHomeEnabled, pilot, appointmentsEnabled);

  if (loading) {
    return <p className="vh-v50-shell-state" aria-live="polite" aria-busy="true">Загрузка доступа…</p>;
  }

  if (error) {
    return (
      <div className="vh-v50-shell-state vh-v50-shell-state--error" role="alert">
        Доступ к capability-разделам недоступен.{' '}
        <button type="button" onClick={() => void refresh()}>Повторить</button>
      </div>
    );
  }

  if (!session) {
    return <p className="vh-v50-shell-state" role="status">Сессия не найдена. Войдите снова.</p>;
  }

  if (!hasExactScope) {
    return <p className="vh-v50-shell-state vh-v50-shell-state--forbidden" role="alert">Нет доступа к этой локации.</p>;
  }

  if (items.length === 0) {
    return <p className="vh-v50-shell-state" role="status">Нет доступных разделов.</p>;
  }

  return items.map((item) => {
    const href = item.href ? `${basePath}/${item.href}` : basePath;
    const selected = item.href ? pathname === href || pathname.startsWith(`${href}/`) : pathname === basePath;
    return (
      <Link
        key={item.href}
        className={compact ? 'vh-clinic-bottom-nav-item' : 'vh-clinic-nav-item'}
        href={href}
        aria-current={selected ? 'page' : undefined}
        aria-label={item.ariaLabel}
        title={!compact ? item.label : undefined}
        data-selected={selected ? 'true' : 'false'}
        onFocus={compact ? (event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
      >
        <svg className="vh-v50-nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {navigationIcons[item.icon]}
        </svg>
        <span className="vh-v50-nav-label">{compact ? item.shortLabel : item.label}</span>
      </Link>
    );
  });
}

function ShellFrame({ clinicId, locationId, patientsEnabled, appointmentsEnabled, workspaceHomeEnabled, pilot, children }: { clinicId: string; locationId: string; patientsEnabled: boolean; appointmentsEnabled?: boolean; workspaceHomeEnabled: boolean; pilot: boolean; children: ReactNode }) {
  const { session } = useEffectiveSession();
  const [collapsed, setCollapsed] = useState(false);
  const persona = clinicShellPersona(session?.roles ?? []);
  const roleLabel = persona === 'multi-role'
    ? 'Ресепшен и врач'
    : persona === 'reception'
      ? session?.roles.includes('CLINIC_ADMIN')?'Администратор':'Регистратура'
      : persona === 'veterinarian'
        ? 'Врач'
        : 'Сотрудник';

  return (
    <div
      className="vh-clinic-shell vh-v50-clinic-shell vh-crm-shell"
      data-testid="clinic-portal-shell"
      data-shell-version="v50"
      data-shell-role={persona}
      data-pilot={pilot || undefined}
      data-sidebar-collapsed={collapsed || undefined}
    >
      <a className="vh-v50-skip-link vh-v51-skip-link" href="#clinic-v50-content">Перейти к содержимому</a>

      <aside className="vh-clinic-sidebar" aria-label="Навигация портала клиники">
        <div className="vh-clinic-brand">
          <button
            type="button"
            className="vh-crm-sidebar-toggle"
            aria-label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
            aria-controls="clinic-v50-navigation"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(value => !value)}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
          <div className="vh-crm-brand-lockup">
            <Image className="vh-v50-brand-logo" src={vetoraLogo} alt="" width={32} height={36} unoptimized />
            <strong className="vh-v50-brand-copy">Vetora</strong>
          </div>
        </div>
        <p className="vh-v50-role-label">
          Рабочая область<strong>{roleLabel}</strong>
        </p>
        <nav id="clinic-v50-navigation" className="vh-clinic-nav" aria-label={`Разделы локации для роли ${roleLabel}`}>
          <ShellNavigation clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} appointmentsEnabled={appointmentsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot} />
        </nav>
        <div className="vh-crm-sidebar-context" aria-label="Контекст клиники и локации">
          <ScopedContext clinicId={clinicId} locationId={locationId}/>
        </div>
      </aside>

      <div className="vh-clinic-main">
        <header className="vh-clinic-topbar" aria-label="Контекст клиники и локации">
          <div className="vh-v50-context-path">
            <ScopedContext clinicId={clinicId} locationId={locationId}/>
            <p className="vh-parity-role">{roleLabel}</p>
          </div>
        </header>
        <div id="clinic-v50-content" className="vh-clinic-content" tabIndex={-1}>
          <div id="clinic-v51-content" className="vh-v50-content-compat">{children}</div>
        </div>
      </div>

      <nav className="vh-clinic-bottom-nav" aria-label="Быстрая навигация портала клиники">
          <ShellNavigation clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} appointmentsEnabled={appointmentsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot} compact />
      </nav>
    </div>
  );
}

export function ClinicPortalShellV50Client({ clinicId, locationId, patientsEnabled, appointmentsEnabled, workspaceHomeEnabled, pilot, children }: { clinicId: string; locationId: string; patientsEnabled: boolean; appointmentsEnabled?: boolean; workspaceHomeEnabled: boolean; pilot: boolean; children: ReactNode }) {
  return (
    <EffectiveSessionProvider>
      <ClinicDisplayProvider clinicId={clinicId} locationId={locationId}><ShellFrame clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} appointmentsEnabled={appointmentsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot}>{children}</ShellFrame></ClinicDisplayProvider>
    </EffectiveSessionProvider>
  );
}
