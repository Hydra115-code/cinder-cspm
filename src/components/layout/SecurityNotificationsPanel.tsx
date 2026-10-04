import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  AlertOctagon, 
  CheckCircle2, 
  X, 
  ArrowRight
} from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';
import { SecurityNotification } from '../../types/cspm';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export const SecurityNotificationsPanel: React.FC = () => {
  const { 
    setActiveSection, 
    setSelectedFindingId, 
    showToast,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    dataSourceKind,
    workspaceMode,
    selectedProject,
  } = useCSPM();
  const isLocalLab = workspaceMode === 'gcp' && selectedProject.org.startsWith('Floci GCP');

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'critical' | 'unread'>('all');
  const panelRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (isOpen && dropdownRef.current) {
        gsap.fromTo(
          dropdownRef.current,
          { opacity: 0, scale: 0.95, y: -6 },
          { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power2.out' }
        );
      }
    },
    { dependencies: [isOpen] }
  );

  // Unread critical count
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const criticalCount = notifications.filter((n) => n.severity === 'CRITICAL' && !n.isRead).length;

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const markAllAsRead = () => {
    markAllNotificationsRead();
    showToast('Todas las alertas marcadas como leídas', 'info');
  };

  const markAsRead = (id: string) => {
    markNotificationRead(id);
  };

  const handleInspectFinding = (notif: SecurityNotification) => {
    markAsRead(notif.id);
    setIsOpen(false);
    if (notif.findingId) {
      setActiveSection('findings');
      setSelectedFindingId(notif.findingId);
    } else {
      setActiveSection('scans');
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'critical') return n.severity === 'CRITICAL';
    if (activeTab === 'unread') return !n.isRead;
    return true;
  });

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        title="Notificaciones de Seguridad y Riesgos Críticos"
        aria-label={`Notificaciones de seguridad, ${unreadCount} sin leer`}
        aria-expanded={isOpen}
        className={`relative p-2 rounded-md transition-colors border ${
          isOpen
            ? 'bg-neutral-800 text-white border-neutral-700'
            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700'
        }`}
      >
        <Bell className="w-4 h-4" />
        
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold font-mono text-white shadow-xs">
            {unreadCount}
          </span>
        )}

        {criticalCount > 0 && (
          <span className="animate-ping absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500 opacity-75" />
        )}
      </button>

      {/* Popover Dropdown Panel */}
      {isOpen && (
        <div 
          ref={dropdownRef}
          role="dialog"
          aria-label="Notificaciones de seguridad"
          className="fixed left-3 right-3 top-14 mt-2 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:w-[420px] bg-[#0a0a0a] border border-neutral-800 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-3.5 border-b border-neutral-800 bg-black flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-neutral-900 border border-neutral-800 text-red-400">
                <AlertOctagon className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-white tracking-tight">
                  Notificaciones de Seguridad
                </h3>
                <p className="text-[10px] text-neutral-500 font-mono">
                  {isLocalLab ? 'Eventos del laboratorio local Floci' : workspaceMode === 'gcp' ? 'Eventos de la última evaluación real' : 'Eventos del último escenario simulado'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[10px] font-mono text-neutral-400 hover:text-white transition-colors"
                >
                  Marcar leídas
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar notificaciones"
                className="p-1 text-neutral-400 hover:text-white rounded hover:bg-neutral-900 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Segmented Filter Tabs */}
          <div className="px-3 pt-2 pb-1.5 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1 font-mono text-[11px]">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'all'
                    ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todos ({notifications.length})
              </button>
              <button
                onClick={() => setActiveTab('critical')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'critical'
                    ? 'bg-neutral-900 text-red-400 font-medium border border-neutral-700'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Críticos ({notifications.filter((n) => n.severity === 'CRITICAL').length})
              </button>
              <button
                onClick={() => setActiveTab('unread')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'unread'
                    ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                No leídos ({unreadCount})
              </button>
            </div>

            <span className="text-[10px] font-mono text-neutral-500">
              {isLocalLab ? 'Floci · local' : workspaceMode === 'gcp' ? 'GCP · sólo lectura' : dataSourceKind === 'mock' ? 'Demo local' : 'API local'}
            </span>
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-neutral-900 p-1">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-400 space-y-1">
                <CheckCircle2 className="w-5 h-5 text-neutral-500 mx-auto" />
                <div className="text-neutral-300 font-medium">Sin notificaciones pendientes</div>
                <p className="text-[11px] text-neutral-500">No se detectaron nuevas alertas en este filtro.</p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <button
                  type="button"
                  key={notif.id}
                  onClick={() => handleInspectFinding(notif)}
                  className={`w-full p-3 rounded-lg hover:bg-neutral-900/60 transition-colors cursor-pointer space-y-1.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${
                    !notif.isRead ? 'bg-neutral-950/80 border-l-2 border-l-red-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {notif.severity === 'CRITICAL' && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-mono text-[9px] bg-neutral-900 text-red-400 border border-neutral-800">
                          CRÍTICO
                        </span>
                      )}
                      {notif.severity === 'HIGH' && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-mono text-[9px] bg-neutral-900 text-amber-400 border border-neutral-800">
                          ALTO
                        </span>
                      )}
                      {notif.severity === 'LOW' && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded font-mono text-[9px] bg-neutral-900 text-neutral-300 border border-neutral-800">
                          INFO
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-neutral-500 truncate">
                        {notif.ruleCode}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                      {notif.timestamp}
                    </span>
                  </div>

                  <div className="font-medium text-neutral-100 text-xs leading-snug">
                    {notif.title}
                  </div>

                  <p className="text-[11px] text-neutral-400 leading-snug">
                    {notif.description}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[10px] font-mono text-neutral-500">
                    <span className="text-neutral-300 truncate max-w-[220px]" title={notif.resource}>
                      {notif.resource}
                    </span>

                    {notif.findingId && <span className="text-neutral-400">Ver evidencia →</span>}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer Navigation */}
          <div className="p-2.5 bg-black border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
            <button
              onClick={() => {
                setActiveSection('findings');
                setIsOpen(false);
              }}
              className="text-neutral-300 hover:text-white font-mono flex items-center gap-1 transition-colors"
            >
              <span>Ver todos los hallazgos</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            <span className="font-mono text-[10px] text-neutral-500">
              {dataSourceKind === 'mock' ? 'Datos de prueba locales' : 'Contrato v1 vía API'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
