import React, { useMemo, useState } from 'react';
import { ChevronDown, House, LogOut, Menu, Search } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';
import { SecurityNotificationsPanel } from './SecurityNotificationsPanel';
import { clearAuthenticationSession } from '../../services/authSession';
import {
  getSelectedProjectId,
  loadSessionContext,
  selectProject,
  type SessionOrganization,
} from '../../services/sessionContext';

export const TopNav: React.FC = () => {
  const { 
    activeSection,
    setIsCommandPaletteOpen,
    setIsMobileSidebarOpen,
    setIsSidebarCollapsed,
    dataSourceKind,
    dataSourceStatus,
    selectedProject,
    workspaceMode,
  } = useCSPM();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [sessionOrganization, setSessionOrganization] = useState<SessionOrganization | null>(null);
  const isLocalLab = workspaceMode === 'gcp' && selectedProject.org.startsWith('Floci GCP');

  React.useEffect(() => {
    if (dataSourceKind !== 'api') return;
    const controller = new AbortController();
    void loadSessionContext(controller.signal).then((context) => {
      const selectedId = window.localStorage.getItem('cinder:organization-id');
      setSessionOrganization(
        context.organizations.find((organization) => organization.id === selectedId)
          ?? context.organizations[0],
      );
    }).catch(() => undefined);
    return () => controller.abort();
  }, [dataSourceKind]);

  const profile = useMemo(() => {
    try {
      const stored = window.localStorage.getItem('cinder:preview-session');
      const parsed = stored ? JSON.parse(stored) as { email?: string } : null;
      const email = parsed?.email ?? 'evaluacion@cinder.local';
      const name = email.split('@')[0].replace(/[._-]+/g, ' ');
      const initials = name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'CE';
      return { email, name, initials };
    } catch {
      return { email: 'evaluacion@cinder.local', name: 'Cuenta de evaluación', initials: 'CE' };
    }
  }, []);

  const getSectionTitle = () => {
    switch (activeSection) {
      case 'overview': return 'Resumen de postura';
      case 'findings': return 'Hallazgos de seguridad';
      case 'scans': return 'Escaneos y validaciones';
      case 'resources': return 'Inventario de recursos';
      case 'compliance': return 'Controles de seguridad';
      case 'protocol': return 'Protocolo de investigación';
      default: return 'Postura de seguridad';
    }
  };

  return (
    <header className="h-14 overflow-x-clip border-b border-neutral-800 bg-black/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 z-10 sticky top-0">
      <button
        onClick={() => {
          setIsSidebarCollapsed(false);
          setIsMobileSidebarOpen(true);
        }}
        aria-label="Abrir navegación"
        className="lg:hidden p-2 rounded-md border border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Zone 1: Breadcrumbs Trail */}
      <div className="flex items-center gap-2 text-xs min-w-0 flex-1 md:flex-none">
        <span className="hidden sm:inline text-neutral-400 font-medium font-mono">
          Cinder-cspm
        </span>
        <span className="hidden sm:inline text-neutral-600">/</span>
        <span className="hidden md:inline text-neutral-400 font-medium">
          {selectedProject.name}
        </span>
        <span className="hidden md:inline text-neutral-600">/</span>
        <span className="text-white font-medium truncate">
          {getSectionTitle()}
        </span>
      </div>

      {/* Zone 2: Search Bar with ⌘K Shortcut */}
      <div className="hidden shrink-0 xl:block xl:flex-1 xl:max-w-md">
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          aria-label="Buscar recursos, reglas y hallazgos"
          className="w-9 md:w-full h-9 md:h-auto flex items-center justify-center md:justify-between px-2 md:px-3 md:py-1.5 rounded-md bg-neutral-900/70 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-neutral-200 transition-colors text-xs text-left group"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-neutral-500 group-hover:text-neutral-300 transition-colors" />
            <span className="hidden md:inline truncate">Buscar recursos, reglas y hallazgos...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 font-mono text-[10px] text-neutral-400">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Zone 3: Demo status and notifications */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md border ${
          dataSourceKind === 'mock'
            ? 'bg-sky-950/25 border-sky-900/60 text-sky-200'
            : 'bg-emerald-950/20 border-emerald-900/50 text-emerald-300'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${dataSourceStatus === 'loading' ? 'bg-neutral-400 animate-pulse' : dataSourceKind === 'mock' ? 'bg-sky-400' : 'bg-emerald-400'}`} />
          <span className="text-[11px] font-mono whitespace-nowrap sm:hidden">{dataSourceKind === 'mock' ? 'PRUEBA' : 'API'}</span>
          <span className="text-[11px] font-mono whitespace-nowrap hidden sm:inline">
            {isLocalLab ? 'FLOCI · laboratorio local' : workspaceMode === 'gcp' ? 'GCP · evaluación real' : dataSourceKind === 'mock' ? 'PRUEBA · datos simulados' : 'API · backend intermedio'}
          </span>
        </div>

        {/* Security Notifications Popover Panel */}
        <SecurityNotificationsPanel />

        {/* User profile and local session actions */}
        <div className="relative hidden border-l border-neutral-800 pl-2 xl:block">
          <button
            onClick={() => setIsProfileOpen((open) => !open)}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-neutral-900"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-700 bg-neutral-900 font-mono text-[10px] font-medium text-neutral-200">
              {profile.initials}
            </div>
            <div className="max-w-32 leading-tight">
              <div className="truncate text-[11px] font-medium capitalize text-neutral-200">{profile.name}</div>
              <div className="truncate font-mono text-[9px] text-neutral-500">{sessionOrganization ? `${sessionOrganization.role} · ${sessionOrganization.name}` : 'Sesión de evaluación'}</div>
            </div>
            <ChevronDown className="h-3 w-3 text-neutral-600" />
          </button>
          {isProfileOpen && (
            <div role="menu" className="absolute right-0 top-11 z-30 w-60 rounded-lg border border-neutral-800 bg-neutral-950 p-1.5 shadow-2xl">
              <div className="border-b border-neutral-800 px-2.5 py-2">
                <p className="truncate text-[11px] text-neutral-300">{profile.email}</p>
                <p className="mt-0.5 text-[9px] text-neutral-600">{sessionOrganization ? `${sessionOrganization.name} · ${sessionOrganization.role}` : 'Autenticación local temporal'}</p>
              </div>
              {sessionOrganization && sessionOrganization.projects.length > 0 && (
                <div className="border-b border-neutral-800 px-1 py-1.5">
                  <p className="px-1.5 pb-1 font-mono text-[9px] uppercase tracking-wider text-neutral-600">Proyecto activo</p>
                  {sessionOrganization.projects.map((projectId) => (
                    <button
                      key={projectId}
                      type="button"
                      role="menuitemradio"
                      aria-checked={getSelectedProjectId() === projectId}
                      onClick={() => {
                        selectProject(projectId);
                        window.location.reload();
                      }}
                      className={`w-full rounded px-1.5 py-1.5 text-left font-mono text-[10px] ${getSelectedProjectId() === projectId ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-900 hover:text-neutral-200'}`}
                    >
                      {projectId}
                    </button>
                  ))}
                </div>
              )}
              <button onClick={() => { window.location.hash = '#/'; }} role="menuitem" className="mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-neutral-400 hover:bg-neutral-900 hover:text-white"><House className="h-3.5 w-3.5" /> Volver al sitio</button>
              <button onClick={() => { clearAuthenticationSession(); window.location.hash = '#/login'; }} role="menuitem" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-neutral-400 hover:bg-neutral-900 hover:text-white"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
