'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { EffectiveSessionProvider, useEffectiveSession } from '@/components/auth/EffectiveSessionProvider';
import { clinicShellPersona, resolveClinicShellNavigation } from './clinicPortalShellNavigation';

const navigationPaths: Record<string, string> = {
  '': 'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
  queue: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  schedule: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18',
  'staff-scheduling': 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
  patients: 'M4 5h12v16H4zM8 5V2h12v15h-4M8 10h4m-4 5h3',
  'vet/visits': 'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 9v7m-3.5-3.5h7',
};

function ShellNavigation({ clinicId, locationId, patientsEnabled, workspaceHomeEnabled, pilot, compact = false }: { clinicId: string; locationId: string; patientsEnabled: boolean; workspaceHomeEnabled: boolean; pilot: boolean; compact?: boolean }) {
  const pathname = usePathname();
  const { session, loading, error, hasCapability, hasClinicScope, refresh } = useEffectiveSession();
  const basePath = `/clinics/${clinicId}/locations/${locationId}`;
  const hasExactScope = hasClinicScope(clinicId, locationId);
  const items = loading || error || !session || !hasExactScope
    ? []
    : resolveClinicShellNavigation(session.roles, hasCapability, patientsEnabled, workspaceHomeEnabled, pilot);

  if (loading) {
    return <p className="vh-v50-shell-state" aria-live="polite" aria-busy="true">Загрузка доступа…</p>;
  }

  if (error) {
    return (
      <div className="vh-v50-shell-state vh-v50-shell-state--error" role="alert">
        Разделы сейчас недоступны.{' '}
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
        title={pilot && !compact ? item.label : undefined}
        data-selected={selected ? 'true' : 'false'}
        onFocus={compact ? (event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
      >
        <span className="vh-v50-nav-icon" aria-hidden="true">
          {pilot && navigationPaths[item.href] ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={navigationPaths[item.href]} />
            </svg>
          ) : item.icon}
        </span>
        <span className="vh-v50-nav-label">{compact ? item.shortLabel : item.label}</span>
      </Link>
    );
  });
}

function ShellFrame({ clinicId, locationId, patientsEnabled, workspaceHomeEnabled, pilot, children }: { clinicId: string; locationId: string; patientsEnabled: boolean; workspaceHomeEnabled: boolean; pilot: boolean; children: ReactNode }) {
  const { session } = useEffectiveSession();
  const persona = clinicShellPersona(session?.roles ?? []);
  const roleLabel = persona === 'multi-role'
    ? 'Ресепшен и врач'
    : persona === 'reception'
      ? 'Ресепшен'
      : persona === 'veterinarian'
        ? 'Врач'
        : 'Сотрудник';

  return (
    <div
      className="vh-clinic-shell vh-v50-clinic-shell"
      data-testid="clinic-portal-shell"
      data-shell-version="v50"
      data-shell-role={persona}
      data-pilot={pilot || undefined}
    >
      <a className="vh-v50-skip-link vh-v51-skip-link" href="#clinic-v50-content">Перейти к содержимому</a>

      <aside className="vh-clinic-sidebar" aria-label="Навигация портала клиники">
        <div className="vh-clinic-brand" aria-label="VetHelp Clinic Portal">
          <span className="vh-clinic-brand-mark" aria-hidden="true">VH</span>
          <span className="vh-v50-brand-copy">
            <strong>VetHelp</strong>
            <small>Портал клиники</small>
          </span>
        </div>
        <p className="vh-v50-role-label">
          {pilot ? <>Рабочая область<strong>{roleLabel}</strong></> : <>Рабочее место · {roleLabel}</>}
        </p>
        <nav className="vh-clinic-nav" aria-label={`Разделы локации для роли ${roleLabel}`}>
          <ShellNavigation clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot} />
        </nav>
        <p className="vh-v50-authority-note">Доступные разделы зависят от вашей роли.</p>
      </aside>

      <div className="vh-clinic-main">
        <header className="vh-clinic-topbar" aria-label="Контекст клиники и локации">
          <div className="vh-v50-context-path">
            <p>Портал клиники</p>
            <strong className="vh-v50-context-title">{roleLabel}</strong>
          </div>
          <span className="vh-v50-location-badge" aria-label={`Рабочее место: ${roleLabel}`}>
            Рабочее место
          </span>
        </header>
        <div id="clinic-v50-content" className="vh-clinic-content" tabIndex={-1}>
          <div id="clinic-v51-content" className="vh-v50-content-compat">{children}</div>
        </div>
      </div>

      <nav className="vh-clinic-bottom-nav" aria-label="Быстрая навигация портала клиники">
          <ShellNavigation clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot} compact />
      </nav>
    </div>
  );
}

export function ClinicPortalShellV50Client({ clinicId, locationId, patientsEnabled, workspaceHomeEnabled, pilot, children }: { clinicId: string; locationId: string; patientsEnabled: boolean; workspaceHomeEnabled: boolean; pilot: boolean; children: ReactNode }) {
  return (
    <EffectiveSessionProvider>
      <ShellFrame clinicId={clinicId} locationId={locationId} patientsEnabled={patientsEnabled} workspaceHomeEnabled={workspaceHomeEnabled} pilot={pilot}>{children}</ShellFrame>
    </EffectiveSessionProvider>
  );
}
