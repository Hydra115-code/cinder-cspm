import React from 'react';
import { 
  LayoutDashboard, 
  ShieldAlert, 
  Layers, 
  Activity, 
  FileCheck2, 
  ChevronLeft, 
  ChevronRight, 
  ExternalLink,
  BookOpen,
  X,
} from 'lucide-react';
import { useCSPM, NavigationSection } from '../../context/CSPMContext';

export const Sidebar: React.FC = () => {
  const { 
    activeSection, 
    setActiveSection, 
    isSidebarCollapsed, 
    toggleSidebar, 
    findings,
    cisBenchmarks,
    isLiveScanRunning,
    selectedProject,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    dataSourceKind,
    dataSourceStatus,
    workspaceMode,
  } = useCSPM();

  const activeFindingsCount = findings.filter(f => f.status === 'OPEN' || f.status === 'INVESTIGATING').length;
  const isLocalLab = workspaceMode === 'gcp' && selectedProject.org.startsWith('Floci GCP');

  const navItems: Array<{
    id: NavigationSection;
    label: string;
    icon: React.ReactNode;
    badge?: number | string;
    pulseBadge?: boolean;
  }> = [
    {
      id: 'overview',
      label: 'Resumen',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'findings',
      label: 'Hallazgos',
      icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
      badge: activeFindingsCount,
    },
    {
      id: 'resources',
      label: 'Recursos',
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'scans',
      label: 'Escaneos',
      icon: <Activity className="w-4 h-4 shrink-0" />,
      pulseBadge: isLiveScanRunning,
    },
    {
      id: 'compliance',
      label: 'Cumplimiento',
      icon: <FileCheck2 className="w-4 h-4 shrink-0" />,
      badge: workspaceMode === 'gcp' ? `${cisBenchmarks.length} reglas` : '4 reglas',
    },
  ];

  return (
    <>
      {isMobileSidebarOpen && (
        <button
          type="button"
          aria-label="Cerrar navegación"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}
    <aside
      aria-label="Navegación principal"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-neutral-800/80 bg-black text-neutral-300 transition-all duration-200 ease-in-out select-none lg:relative lg:inset-auto lg:z-20 ${
        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      } ${
        isSidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-14 px-3.5 border-b border-neutral-800/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
          {!isSidebarCollapsed && (
            <span className="whitespace-nowrap text-sm font-semibold tracking-[-0.03em] text-white">Cinder</span>
          )}
          {isSidebarCollapsed && <span className="font-mono text-sm font-semibold text-white">C</span>}
        </div>

        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={toggleSidebar}
          title={isSidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          className="hidden lg:block p-1 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors shrink-0"
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
        <button
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-label="Cerrar navegación"
          className="lg:hidden p-1 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Current workspace */}
      {!isSidebarCollapsed ? (
        <div className="p-2.5 border-b border-neutral-800/60">
          <div className="w-full px-2.5 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs">
            <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">{dataSourceKind === 'mock' ? 'Proyecto' : 'Proyecto conectado'}</div>
            <div className="text-[11px] font-mono text-neutral-300 truncate">{selectedProject.name}</div>
            <div className="text-[10px] text-neutral-500 truncate">{selectedProject.org}</div>
          </div>
        </div>
      ) : (
        <div className="py-2.5 flex justify-center border-b border-neutral-800/60">
          <div 
            title={selectedProject.name}
            className="w-7 h-7 rounded-md bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 text-xs font-mono"
          >
            GCP
          </div>
        </div>
      )}

      {/* Main Navigation Items */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setIsMobileSidebarOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              title={isSidebarCollapsed ? item.label : undefined}
              className={`w-full flex items-center rounded-md transition-all text-xs font-medium ${
                isSidebarCollapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'
              } ${
                isActive
                  ? 'bg-neutral-900 text-white border border-neutral-800 shadow-xs'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60 border border-transparent'
              }`}
            >
              {item.icon}

              {!isSidebarCollapsed && (
                <span className="truncate flex-1 text-left">{item.label}</span>
              )}

              {!isSidebarCollapsed && item.badge !== undefined && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isActive
                      ? 'bg-neutral-800 text-white font-medium'
                      : 'bg-neutral-900 text-neutral-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}

              {!isSidebarCollapsed && item.pulseBadge && (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Audit Service Account Status Bar */}
      <div className="p-2 border-t border-neutral-800/80 bg-neutral-950/60">
        {!isSidebarCollapsed ? (
          <div className="p-2 rounded-lg bg-[#0a0a0a] border border-neutral-850 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-neutral-400 font-mono">
              <span className="flex items-center gap-1.5 text-neutral-300">
                <span className={`w-1.5 h-1.5 rounded-full ${dataSourceKind === 'mock' ? 'bg-sky-400' : dataSourceStatus === 'ready' ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                {dataSourceKind === 'mock' ? 'Conexión pendiente' : isLocalLab ? 'Laboratorio Floci activo' : 'Google Cloud conectado'}
              </span>
              <span className={`text-[9px] ${dataSourceKind === 'mock' ? 'text-neutral-400' : 'text-emerald-400'}`}>{dataSourceKind === 'mock' ? 'PRUEBA' : isLocalLab ? 'LOCAL' : 'API'}</span>
            </div>
            <p className="text-[10px] text-neutral-400 font-mono truncate">
              {dataSourceKind === 'mock' ? 'Sin credenciales configuradas' : dataSourceStatus === 'ready' ? isLocalLab ? 'Escenario desechable disponible' : 'Inventario real disponible' : 'Fuente no disponible'}
            </p>
            <div className="flex gap-1 pt-0.5">
              <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-900 text-neutral-400 font-mono">
                solo lectura
              </span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-900 text-neutral-400 font-mono">
                {isLocalLab ? 'sin credenciales cloud' : 'cloudasset.viewer'}
              </span>
            </div>
            {dataSourceKind === 'mock' && (
              <button onClick={() => { window.location.hash = '#/connect'; }} className="mt-1.5 w-full rounded border border-neutral-800 px-2 py-1 text-[9px] text-neutral-400 transition-colors hover:border-neutral-700 hover:text-white">
                Configurar conexión
              </button>
            )}
          </div>
        ) : (
          <div className="flex justify-center" title={isLocalLab ? 'Laboratorio Floci local' : workspaceMode === 'gcp' ? 'Google Cloud conectado' : 'Modo demostración: conexión a GCP pendiente'}>
            <span className={`w-2 h-2 rounded-full ${workspaceMode === 'gcp' ? 'bg-emerald-400' : 'bg-sky-400'}`}></span>
          </div>
        )}
      </div>

      {/* Footer Info & Protocol Reference */}
      <div className="p-2.5 border-t border-neutral-800/80 text-neutral-400 text-xs">
        {!isSidebarCollapsed ? (
          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveSection('protocol');
                setIsMobileSidebarOpen(false);
              }}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded text-left text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors text-[11px]"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-neutral-400" />
                <span>Investigación y método</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
            <div className="px-2 pt-0.5 text-[10px] text-neutral-500">
              Documentación técnica · 2026
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => {
                setActiveSection('protocol');
                setIsMobileSidebarOpen(false);
              }}
              title="Investigación y método"
              className="p-1 rounded text-neutral-400 hover:text-white"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
    </>
  );
};
