import React, { useState, useRef } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { 
  Play, 
  Clock, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Search, 
  SlidersHorizontal, 
  ShieldCheck, 
  Server, 
  StopCircle, 
} from 'lucide-react';
import { ScanExecution } from '../../types/cspm';

export const ScansAndAuditsView: React.FC = () => {
  const { 
    scans, 
    isLiveScanRunning, 
    liveScanProgress, 
    triggerLiveScan, 
    abortLiveScan, 
    simulationMode, 
    setSimulationMode, 
    showToast 
  } = useCSPM();

  const [activeTab, setActiveTab] = useState<'all' | 'failures'>('all');
  const [scopeFilter, setScopeFilter] = useState('');
  const showSimulationControls = import.meta.env.VITE_SHOW_SIMULATION_CONTROLS === 'true';
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scanRowsRef = useRef<HTMLTableSectionElement>(null);

  useGSAP(
    () => {
      if (progressBarRef.current && isLiveScanRunning) {
        gsap.to(progressBarRef.current, {
          width: `${liveScanProgress}%`,
          duration: 0.3,
          ease: 'power1.out',
        });
      }
    },
    { dependencies: [liveScanProgress, isLiveScanRunning] }
  );

  useGSAP(
    () => {
      if (scanRowsRef.current && scanRowsRef.current.children.length > 0) {
        gsap.fromTo(
          scanRowsRef.current.children,
          { opacity: 0, y: 5 },
          { opacity: 1, y: 0, duration: 0.2, stagger: 0.02, ease: 'power2.out' }
        );
      }
    },
    { dependencies: [activeTab, scopeFilter] }
  );

  const filteredScans = scans.filter((s) => {
    if (activeTab === 'failures' && s.status !== 'FAILED' && s.status !== 'WARNING') return false;
    if (scopeFilter.trim()) {
      const q = scopeFilter.toLowerCase();
      return (
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.targetScope.toLowerCase().includes(q) ||
        s.trigger.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: ScanExecution['status']) => {
    switch (status) {
      case 'RUNNING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-white border border-neutral-700">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            EN CURSO
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono tracking-wider bg-neutral-900 text-emerald-400 px-2 py-0.5 rounded border border-neutral-800">
            <CheckCircle2 className="w-3 h-3" />
            COMPLETADO
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono tracking-wider bg-neutral-900 text-amber-400 px-2 py-0.5 rounded border border-neutral-800">
            <AlertTriangle className="w-3 h-3" />
            ADVERTENCIA
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono tracking-wider bg-neutral-900 text-red-400 px-2 py-0.5 rounded border border-neutral-800">
            <XCircle className="w-3 h-3" />
            FALLIDO
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto bg-black text-neutral-200">
      {/* View Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Escaneos y validaciones
            </h1>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
              prototipo UI
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1 max-w-3xl font-mono">
            Historial de ejecuciones simuladas para validar la experiencia antes de conectar las API de Google Cloud.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={triggerLiveScan}
            disabled={isLiveScanRunning}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-800 text-xs font-medium transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isLiveScanRunning ? 'Simulación en curso' : 'Simular escaneo'}</span>
          </button>
        </div>
      </div>

      {/* Active Continuous Scan Banner */}
      {isLiveScanRunning && (
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xl space-y-3">
          {/* Banner Top Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              <strong className="text-white">Simulación local del laboratorio</strong>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-neutral-900 text-neutral-200 border border-neutral-700">
                EN CURSO ({liveScanProgress}%)
              </span>
              <span className="font-mono text-neutral-500 text-[11px]">
                ID: scan-demo-local
              </span>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-mono text-neutral-300">
              <span>RECURSOS: <strong className="text-white">{Math.min(8, Math.ceil(liveScanProgress / 12.5))} / 8</strong></span>
              <button
                onClick={abortLiveScan}
                className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors flex items-center gap-1"
              >
                <StopCircle className="w-3 h-3" />
                Cancelar
              </button>
            </div>
          </div>

          <div className="text-[11px] text-neutral-400 font-mono">
            Evaluando datos simulados de Cloud Storage, IAM, Compute Engine y reglas de firewall.
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden border border-neutral-800">
            <div
              ref={progressBarRef}
              className="h-full bg-white"
              style={{ width: `${liveScanProgress}%` }}
            />
          </div>

          {/* Subtitle / Phase */}
          <div className="flex flex-wrap items-center justify-between text-[10px] font-mono text-neutral-400 pt-1">
            <span>Escenario controlado: detección de allUsers, roles primitivos, 0.0.0.0/0 y discos sin CMEK.</span>
            <span className="text-amber-400">Sin llamadas a GCP</span>
          </div>
        </div>
      )}

      {/* 4 Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-mono uppercase text-neutral-400">SIMULACIONES</span>
            <Activity className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="my-2">
            <div className="text-3xl font-bold font-mono text-white tabular-nums">{scans.length}</div>
          </div>
          <div className="text-[11px] font-mono text-neutral-400">Escenarios locales registrados</div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-mono uppercase text-neutral-400">DURACIÓN PROMEDIO</span>
            <Clock className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <div className="text-3xl font-bold font-mono text-white tabular-nums">11s</div>
          </div>
          <div className="text-[11px] font-mono text-neutral-500">
            Datos simulados en memoria
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-mono uppercase text-neutral-400">REGLAS CUBIERTAS</span>
            <ShieldCheck className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <div className="text-3xl font-bold font-mono text-white tabular-nums">4</div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
              alcance inicial
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
            <div className="h-full bg-white rounded-full" style={{ width: '100%' }} />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-mono uppercase text-neutral-400">RECURSOS SIMULADOS</span>
            <Server className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="my-2">
            <div className="text-3xl font-bold font-mono text-white tabular-nums">8</div>
          </div>
          <div className="text-[11px] font-mono text-neutral-500 truncate">
            Storage · IAM · Compute · Firewall
          </div>
        </div>
      </div>

      {/* Execution History Section */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        {/* Table Filter Top Bar */}
        <div className="p-4 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              Historial de simulaciones
            </h3>
            <span className="text-xs font-mono text-neutral-400">
              Mostrando {filteredScans.length} de {scans.length}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                placeholder="Filtrar por alcance o ID..."
                className="w-full sm:w-auto pl-8 pr-3 py-1 rounded-md bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 placeholder-neutral-500 font-mono focus:outline-none focus:border-neutral-700"
              />
            </div>

            <div className="flex items-center gap-1 bg-neutral-950 p-0.5 rounded-lg border border-neutral-800 text-xs">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  activeTab === 'all' ? 'bg-neutral-900 text-white font-medium border border-neutral-700' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todas
              </button>
              <button
                onClick={() => setActiveTab('failures')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  activeTab === 'failures' ? 'bg-neutral-900 text-white font-medium border border-neutral-700' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Con errores
              </button>
            </div>
          </div>
        </div>

        {/* Mobile execution cards */}
        <div className="divide-y divide-neutral-900 md:hidden">
          {filteredScans.map((scan) => (
            <div key={scan.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-neutral-100">{scan.name}</div>
                  <div className="mt-1 text-[10px] font-mono text-neutral-500">{scan.id} · {scan.trigger}</div>
                </div>
                {getStatusBadge(scan.status)}
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div className="text-neutral-500">Alcance</div>
                  <div className="font-mono text-neutral-300">{scan.targetScope}</div>
                </div>
                <div>
                  <div className="text-neutral-500">Recursos</div>
                  <div className="font-mono text-neutral-300">{scan.assetsEvaluated} / {scan.totalAssets}</div>
                </div>
                <div>
                  <div className="text-neutral-500">Resultado</div>
                  <div className="font-mono text-neutral-300">
                    {scan.findingsDelta.newFindings ? `+${scan.findingsDelta.newFindings} nuevos` : scan.findingsDelta.text ?? 'Sin cambios'}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-500">Duración</div>
                  <div className="font-mono text-neutral-300">{scan.duration}</div>
                </div>
              </div>
              <div className="border-t border-neutral-900 pt-2 text-[10px] font-mono text-neutral-500">{scan.completedAt}</div>
            </div>
          ))}
          {filteredScans.length === 0 && (
            <div className="px-4 py-12 text-center text-neutral-500">
              <div className="text-sm text-neutral-300">No hay simulaciones para mostrar</div>
              <div className="mt-1 text-[11px] font-mono">Cambia el filtro o inicia una simulación local.</div>
            </div>
          )}
        </div>

        {/* Desktop history table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-500 font-mono text-[10px] uppercase tracking-wider border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Escenario y origen</th>
                <th className="py-2.5 px-4">Alcance</th>
                <th className="py-2.5 px-4">Recursos</th>
                <th className="py-2.5 px-4">Resultado</th>
                <th className="py-2.5 px-4">Duración</th>
                <th className="py-2.5 px-4">Estado</th>
                <th className="py-2.5 px-4">Finalizado</th>
              </tr>
            </thead>
            <tbody ref={scanRowsRef} className="divide-y divide-neutral-900">
              {filteredScans.map((scan) => (
                <tr key={scan.id} className="hover:bg-neutral-900/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-neutral-200 font-medium">
                    {scan.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-neutral-100">{scan.name}</div>
                    <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                      {scan.trigger}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-300">
                    {scan.targetScope}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-300">
                    {scan.assetsEvaluated} / {scan.totalAssets}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {scan.findingsDelta.resolved ? (
                      <span className="text-emerald-400">-{scan.findingsDelta.resolved} resueltos </span>
                    ) : null}
                    {scan.findingsDelta.newFindings ? (
                      <span className="text-red-400">+{scan.findingsDelta.newFindings} nuevos </span>
                    ) : null}
                    {scan.findingsDelta.criticals ? (
                      <span className="text-red-400">+{scan.findingsDelta.criticals} críticos </span>
                    ) : null}
                    {scan.findingsDelta.text ? (
                      <span className="text-neutral-400">{scan.findingsDelta.text}</span>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-300">
                    {scan.duration}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {getStatusBadge(scan.status)}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-400">
                    {scan.completedAt}
                  </td>
                </tr>
              ))}
              {filteredScans.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-neutral-500">
                    <div className="text-sm text-neutral-300">No hay simulaciones para mostrar</div>
                    <div className="mt-1 text-[11px] font-mono">Cambia el filtro o inicia una simulación local.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Demo status bar */}
        <div className="p-3 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400 font-mono">
          <span className="text-[11px] text-neutral-500">Historial local de demostración</span>
          <span className="text-[11px] text-amber-400">Sin persistencia ni conexión a GCP</span>
        </div>
      </div>

      {/* State Simulation Controller (Preview Mode) */}
      {showSimulationControls && <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-mono text-[11px] text-neutral-400">
          <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400" />
          <span>State Simulation Controller (Preview Mode):</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSimulationMode('default');
              showToast('Vista normal de tabla restablecida', 'info');
            }}
            className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
              simulationMode === 'default'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            Default Table
          </button>
          <button
            onClick={() => {
              setSimulationMode('skeleton');
              showToast('Simulando estado de carga / esqueleto...', 'info');
            }}
            className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
              simulationMode === 'skeleton'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            Loading Skeleton
          </button>
          <button
            onClick={() => {
              setSimulationMode('clean');
              showToast('Simulando postura limpia: 0 vulnerabilidades detectadas', 'success');
            }}
            className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
              simulationMode === 'clean'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            Zero Findings / Clean
          </button>
          <button
            onClick={() => {
              setSimulationMode('error');
              showToast('Simulando error de permisos IAM (HTTP 403 Forbidden)', 'error');
            }}
            className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
              simulationMode === 'error'
                ? 'bg-neutral-800 text-red-400 border border-neutral-700'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            IAM Error State
          </button>
        </div>
      </div>}
    </div>
  );
};
