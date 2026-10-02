import React, { useState, useEffect, useRef } from 'react';
import { useCSPM, NavigationSection } from '../../context/CSPMContext';
import { 
  Search, 
  X, 
  ShieldAlert, 
  LayoutDashboard, 
  Activity, 
  Layers, 
  FileCheck2, 
  GraduationCap, 
  Play,
  ArrowRight
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

const QUICK_NAV: Array<{ id: NavigationSection; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Ir al resumen de postura', icon: <LayoutDashboard className="w-4 h-4 text-neutral-400" /> },
  { id: 'findings', label: 'Ir a hallazgos de seguridad', icon: <ShieldAlert className="w-4 h-4 text-neutral-400" /> },
  { id: 'scans', label: 'Ir al historial de simulaciones', icon: <Activity className="w-4 h-4 text-neutral-400" /> },
  { id: 'resources', label: 'Ir al inventario de recursos', icon: <Layers className="w-4 h-4 text-neutral-400" /> },
  { id: 'compliance', label: 'Ir a controles de seguridad', icon: <FileCheck2 className="w-4 h-4 text-neutral-400" /> },
  { id: 'protocol', label: 'Ver protocolo académico', icon: <GraduationCap className="w-4 h-4 text-neutral-400" /> },
];

export const CommandPalette: React.FC = () => {
  const { 
    isCommandPaletteOpen, 
    setIsCommandPaletteOpen, 
    setActiveSection, 
    findings, 
    setSelectedFindingId,
    triggerLiveScan
  } = useCSPM();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (isCommandPaletteOpen && overlayRef.current && dialogRef.current) {
        gsap.fromTo(
          overlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: 'power2.out' }
        );
        gsap.fromTo(
          dialogRef.current,
          { opacity: 0, scale: 0.96, y: -8 },
          { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [isCommandPaletteOpen] }
  );

  useEffect(() => {
    if (!isCommandPaletteOpen) {
      setQuery('');
    }
  }, [isCommandPaletteOpen]);

  const normalizedQuery = query.trim().toLowerCase();
  const showScanAction = !normalizedQuery || 'simular escaneo del laboratorio'.includes(normalizedQuery);
  const matchedFindings = findings.filter((finding) => {
    if (!normalizedQuery) return false;
    return (
      finding.title.toLowerCase().includes(normalizedQuery) ||
      finding.ruleId.toLowerCase().includes(normalizedQuery) ||
      finding.targetResource.toLowerCase().includes(normalizedQuery) ||
      finding.service.toLowerCase().includes(normalizedQuery)
    );
  }).slice(0, 4);
  const matchedNavigation = QUICK_NAV.filter((item) =>
    !normalizedQuery || item.label.toLowerCase().includes(normalizedQuery)
  );
  const totalResults = Number(showScanAction) + matchedFindings.length + matchedNavigation.length;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isCommandPaletteOpen]);

  useEffect(() => {
    if (!isCommandPaletteOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsCommandPaletteOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isCommandPaletteOpen, setIsCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const handleClose = () => {
    if (overlayRef.current && dialogRef.current) {
      gsap.to(dialogRef.current, {
        opacity: 0,
        scale: 0.96,
        y: -6,
        duration: 0.16,
        ease: 'power2.in',
      });
      gsap.to(overlayRef.current, {
        opacity: 0,
        duration: 0.16,
        ease: 'power2.in',
        onComplete: () => setIsCommandPaletteOpen(false),
      });
    } else {
      setIsCommandPaletteOpen(false);
    }
  };

  const handleAction = (cb: () => void) => {
    cb();
    handleClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown' && totalResults > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % totalResults);
    }
    if (event.key === 'ArrowUp' && totalResults > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + totalResults) % totalResults);
    }
    if (event.key === 'Enter' && totalResults > 0) {
      event.preventDefault();
      dialogRef.current
        ?.querySelectorAll<HTMLButtonElement>('[data-palette-item="true"]')
        [activeIndex]?.click();
    }
  };

  return (
    <div 
      ref={overlayRef}
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
    >
      <div 
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda y navegación rápida"
        className="w-full max-w-xl bg-[#0a0a0a] border border-neutral-800 rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-neutral-800 flex items-center gap-3 bg-black">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar recurso, regla o sección..."
            className="w-full bg-transparent text-white placeholder-neutral-500 text-xs focus:outline-none font-mono"
          />
          <button
            onClick={handleClose}
            aria-label="Cerrar búsqueda"
            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3 text-xs">
          {/* Quick Actions */}
          {showScanAction && <div>
            <div className="px-2 py-1 text-[10px] font-mono uppercase text-neutral-500 font-semibold">
              Acciones de demostración
            </div>
            <div className="space-y-0.5">
              <button
                onClick={() => handleAction(triggerLiveScan)}
                data-palette-item="true"
                aria-selected={activeIndex === 0}
                className={`w-full flex items-center justify-between p-2 rounded-lg text-neutral-300 hover:text-white transition-colors text-left ${activeIndex === 0 ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-900'}`}
              >
                <div className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 text-neutral-400 fill-current" />
                  <span>Simular escaneo del laboratorio</span>
                </div>
                <span className="text-[10px] font-mono text-amber-400">DEMO</span>
              </button>
            </div>
          </div>}

          {/* Matched Findings */}
          {matchedFindings.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase text-neutral-500 font-semibold">
                Hallazgos
              </div>
              <div className="space-y-1">
                {matchedFindings.map((f, index) => {
                  const itemIndex = Number(showScanAction) + index;
                  return (
                  <button
                    key={f.id}
                    data-palette-item="true"
                    aria-selected={activeIndex === itemIndex}
                    onClick={() =>
                      handleAction(() => {
                        setActiveSection('findings');
                        setSelectedFindingId(f.id);
                      })
                    }
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-neutral-300 hover:text-white transition-colors text-left ${activeIndex === itemIndex ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-900'}`}
                  >
                    <div className="truncate pr-2">
                      <div className="font-medium text-neutral-200 truncate">{f.title}</div>
                      <div className="text-[10px] font-mono text-neutral-500 truncate">{f.targetResource}</div>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400 shrink-0">
                      {f.ruleId}
                    </span>
                  </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation Sections */}
          {matchedNavigation.length > 0 && <div>
            <div className="px-2 py-1 text-[10px] font-mono uppercase text-neutral-500 font-semibold">
              Navegación
            </div>
            <div className="space-y-0.5">
              {matchedNavigation.map((item, index) => {
                const itemIndex = Number(showScanAction) + matchedFindings.length + index;
                return (
                <button
                  key={item.id}
                  data-palette-item="true"
                  aria-selected={activeIndex === itemIndex}
                  onClick={() => handleAction(() => setActiveSection(item.id))}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-neutral-300 hover:text-white transition-colors text-left ${activeIndex === itemIndex ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-900'}`}
                >
                  <div className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>
                );
              })}
            </div>
          </div>}

          {totalResults === 0 && (
            <div className="px-4 py-10 text-center">
              <Search className="mx-auto h-5 w-5 text-neutral-600" />
              <div className="mt-2 text-sm text-neutral-300">No encontramos coincidencias</div>
              <p className="mt-1 text-[11px] font-mono text-neutral-500">Busca por regla, recurso, servicio o sección.</p>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="p-2.5 bg-black border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500 font-mono">
          <span>↑↓ navegar · Enter abrir</span>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-[10px] text-neutral-400">
              ESC
            </kbd>
            <span>para cerrar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
