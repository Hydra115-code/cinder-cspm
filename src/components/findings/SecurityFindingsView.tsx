import React, { useState, useRef } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { 
  Search, 
  Filter, 
  Play, 
  RotateCw, 
  Check, 
  HardDrive,
  KeyRound,
  ShieldAlert,
  X
} from 'lucide-react';
import { GCPService } from '../../types/cspm';
import { FindingDetailDrawer } from './FindingDetailDrawer';

export const SecurityFindingsView: React.FC = () => {
  const { 
    findings, 
    selectedProject,
    cisBenchmarks,
    workspaceMode,
    selectedFinding, 
    setSelectedFindingId, 
    triggerLiveScan, 
    isLiveScanRunning
  } = useCSPM();

  const [searchFilter, setSearchFilter] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedService, setSelectedService] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const isLocalLab = workspaceMode === 'gcp' && selectedProject.org.startsWith('Floci GCP');

  // Filter findings
  const filteredFindings = findings.filter((item) => {
    // Preset filter
    if (activePreset === 'NEEDS_ACTION' && (item.status === 'RESOLVED' || item.severity === 'LOW')) return false;
    if (activePreset === 'PUBLIC_ASSETS' && !item.title.toLowerCase().includes('public') && !item.description.toLowerCase().includes('allusers')) return false;
    if (activePreset === 'IAM_ACCOUNTS' && item.service !== 'IAM & Service Accounts') return false;
    if (activePreset === 'CIS_VIOLATIONS' && !item.complianceTag.includes('CIS')) return false;

    // Severity
    if (selectedSeverity !== 'ALL' && item.severity !== selectedSeverity) return false;

    // Service
    if (selectedService !== 'ALL' && item.service !== selectedService) return false;

    // Status
    if (selectedStatus !== 'ALL' && item.status !== selectedStatus) return false;

    // Search query
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      const match =
        item.title.toLowerCase().includes(q) ||
        item.ruleId.toLowerCase().includes(q) ||
        item.targetResource.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.complianceTag.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  const hasActiveFilters = Boolean(
    searchFilter ||
    selectedSeverity !== 'ALL' ||
    selectedService !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    activePreset
  );

  const resetFilters = () => {
    setSearchFilter('');
    setSelectedSeverity('ALL');
    setSelectedService('ALL');
    setSelectedStatus('ALL');
    setActivePreset(null);
  };

  useGSAP(
    () => {
      if (tbodyRef.current && tbodyRef.current.children.length > 0) {
        gsap.fromTo(
          tbodyRef.current.children,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.22,
            stagger: 0.02,
            ease: 'power2.out',
          }
        );
      }
    },
    { dependencies: [searchFilter, selectedSeverity, selectedService, selectedStatus, activePreset] }
  );

  const getServiceIcon = (service: GCPService) => {
    switch (service) {
      case 'Cloud Storage':
        return <HardDrive className="w-3.5 h-3.5 text-neutral-400" />;
      case 'IAM & Service Accounts':
        return <KeyRound className="w-3.5 h-3.5 text-neutral-400" />;
      default:
        return <ShieldAlert className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  const getSeverityLabel = (severity: string) => ({
    CRITICAL: 'CRÍTICA',
    HIGH: 'ALTA',
    MEDIUM: 'MEDIA',
    LOW: 'BAJA',
  }[severity] ?? severity);

  const getStatusLabel = (status: string) => ({
    OPEN: 'ABIERTO',
    INVESTIGATING: 'EN REVISIÓN',
    RESOLVED: 'RESUELTO',
    SUPPRESSED: 'SUPRIMIDO',
  }[status] ?? status);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto relative bg-black">
      {/* Top 4 Summary Metrics (Image 1 header) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              HALLAZGOS ACTIVOS
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-white tabular-nums">
                {findings.filter(f => f.status !== 'RESOLVED').length}
              </span>
              <span className="text-[11px] font-mono text-neutral-500">{isLocalLab ? 'prueba local' : workspaceMode === 'gcp' ? 'detección real' : 'escenario actual'}</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-red-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              EN REVISIÓN
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-white tabular-nums">
                {findings.filter(f => f.status === 'INVESTIGATING').length}
              </span>
              <span className="text-xs text-neutral-400 font-mono">
                en investigación
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300">
            <Filter className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              REGLAS EVALUADAS
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-white tabular-nums">
                4
              </span>
              <span className="text-[11px] font-mono text-neutral-400">alcance inicial</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-emerald-400">
            <Check className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              {workspaceMode === 'gcp' ? 'CONTROLES APLICABLES' : 'PUNTAJE DE POSTURA'}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-emerald-400 tabular-nums">{workspaceMode === 'gcp' ? cisBenchmarks.filter((control) => control.status !== 'PARTIAL').length : `${selectedProject.postureScore}%`}</span>
              <span className="text-xs text-neutral-400 font-mono">
                {workspaceMode === 'gcp' ? `de ${cisBenchmarks.length} reglas` : 'referencia: 85%'}
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300 font-mono font-medium text-xs">
            CIS
          </div>
        </div>
      </div>

      {/* Main Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white">
              Hallazgos de seguridad
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
              {filteredFindings.length} activos
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            {workspaceMode === 'gcp'
              ? isLocalLab ? 'Hallazgos generados desde APIs emuladas por Floci. Cada fila incluye la configuración exacta que activó la regla.' : 'Hallazgos generados desde Cloud Asset Inventory. Cada fila incluye la configuración exacta que activó la regla.'
              : 'Evidencia simulada del laboratorio para validar reglas, severidad y recomendaciones antes de conectar GCP.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={triggerLiveScan}
            disabled={isLiveScanRunning}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-white hover:bg-neutral-200 text-black font-medium text-xs transition-colors"
          >
            {isLiveScanRunning ? <RotateCw className="w-3.5 h-3.5 animate-spin text-black" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isLiveScanRunning ? (workspaceMode === 'gcp' ? 'Evaluando GCP' : 'Simulación en curso') : (workspaceMode === 'gcp' ? 'Evaluar nuevamente' : 'Simular escaneo')}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 bg-[#0a0a0a] p-2.5 rounded-xl border border-neutral-800">
          {/* Search */}
          <div className="w-full sm:flex-1 sm:min-w-[240px] relative">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filtrar por regla, recurso o servicio..."
              className="w-full pl-9 pr-8 py-1.5 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-200 placeholder-neutral-500 text-xs focus:outline-none focus:border-neutral-700 font-mono"
            />
            {searchFilter && (
              <button
                onClick={() => setSearchFilter('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white text-xs"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Severity Dropdown */}
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="w-full sm:w-auto px-2.5 py-1.5 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs font-mono focus:outline-none focus:border-neutral-700"
          >
            <option value="ALL">Severidad: todas</option>
            <option value="CRITICAL">Crítica</option>
            <option value="HIGH">Alta</option>
            <option value="MEDIUM">Media</option>
            <option value="LOW">Baja</option>
          </select>

          {/* Service Dropdown */}
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="w-full sm:w-auto px-2.5 py-1.5 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs font-mono focus:outline-none focus:border-neutral-700"
          >
            <option value="ALL">Servicio: todos</option>
            <option value="Cloud Storage">Storage (GCS)</option>
            <option value="IAM & Service Accounts">IAM & Accounts</option>
            <option value="Compute Engine">Compute Engine</option>
          </select>

          {/* Status Dropdown */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full sm:w-auto px-2.5 py-1.5 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs font-mono focus:outline-none focus:border-neutral-700"
          >
            <option value="ALL">Estado: todos</option>
            <option value="OPEN">Abiertos</option>
            <option value="INVESTIGATING">En revisión</option>
            <option value="RESOLVED">Resueltos</option>
          </select>
        </div>

        {/* Saved Presets Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
            FILTROS RÁPIDOS:
          </span>
          <button
            onClick={() => setActivePreset(activePreset === 'NEEDS_ACTION' ? null : 'NEEDS_ACTION')}
            className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 text-xs ${
              activePreset === 'NEEDS_ACTION'
                ? 'bg-neutral-900 text-white border border-neutral-700 font-medium'
                : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            Requieren atención ({findings.filter(f => f.status !== 'RESOLVED').length})
          </button>
          <button
            onClick={() => setActivePreset(activePreset === 'PUBLIC_ASSETS' ? null : 'PUBLIC_ASSETS')}
            className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 text-xs ${
              activePreset === 'PUBLIC_ASSETS'
                ? 'bg-neutral-900 text-white border border-neutral-700 font-medium'
                : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
            Exposición pública ({findings.filter((finding) => finding.ruleId === 'GCP-STORAGE-002' || finding.ruleId === 'GCP-FIREWALL-001').length})
          </button>
          <button
            onClick={() => setActivePreset(activePreset === 'IAM_ACCOUNTS' ? null : 'IAM_ACCOUNTS')}
            className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 text-xs ${
              activePreset === 'IAM_ACCOUNTS'
                ? 'bg-neutral-900 text-white border border-neutral-700 font-medium'
                : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            IAM excesivo ({findings.filter((finding) => finding.service === 'IAM & Service Accounts').length})
          </button>
          <button
            onClick={() => setActivePreset(activePreset === 'CIS_VIOLATIONS' ? null : 'CIS_VIOLATIONS')}
            className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 text-xs ${
              activePreset === 'CIS_VIOLATIONS'
                ? 'bg-neutral-900 text-white border border-neutral-700 font-medium'
                : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Controles CIS ({findings.filter(f => f.complianceTag.includes('CIS')).length})
          </button>
        </div>
      </div>

      {/* Main Findings Table */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        {/* Table Top Controls */}
        <div className="p-3 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
          <div className="font-mono">
            Mostrando <strong className="text-white">{filteredFindings.length}</strong> de {findings.length} hallazgos
          </div>
          {hasActiveFilters && (
            <button onClick={resetFilters} className="font-mono text-[11px] text-neutral-300 hover:text-white">
              Restablecer filtros
            </button>
          )}
        </div>

        <div className="divide-y divide-neutral-900 md:hidden">
          {filteredFindings.map((finding) => {
            const isSelected = selectedFinding?.id === finding.id;
            return (
              <button
                key={finding.id}
                type="button"
                onClick={() => setSelectedFindingId(finding.id)}
                className={`w-full p-4 text-left space-y-3 transition-colors ${
                  isSelected ? 'bg-neutral-900/80' : 'hover:bg-neutral-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-800 ${
                    finding.severity === 'CRITICAL' ? 'bg-neutral-900 text-red-400' :
                    finding.severity === 'HIGH' ? 'bg-neutral-900 text-amber-400' :
                    'bg-neutral-900 text-neutral-300'
                  }`}>
                    {getSeverityLabel(finding.severity)}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">{getStatusLabel(finding.status)}</span>
                </div>
                <div>
                  <div className="text-sm font-medium text-neutral-100 leading-snug">{finding.title}</div>
                  <div className="mt-1 text-[10px] font-mono text-neutral-500">{finding.ruleId} · {finding.complianceTag}</div>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 min-w-0">
                  {getServiceIcon(finding.service)}
                  <span className="truncate">{finding.targetResource}</span>
                </div>
              </button>
            );
          })}
          {filteredFindings.length === 0 && (
            <div className="px-4 py-12 text-center text-neutral-500">
              <div className="text-sm text-neutral-300">No hay hallazgos con estos filtros</div>
              <div className="mt-1 text-[11px] font-mono">Prueba otra búsqueda o restablece los filtros.</div>
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-500 font-mono text-[10px] uppercase tracking-wider border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-4">Severidad</th>
                <th className="py-2.5 px-4">Hallazgo / regla</th>
                <th className="py-2.5 px-4">Recurso afectado</th>
                <th className="py-2.5 px-4">Control / responsable</th>
                <th className="py-2.5 px-4">Estado</th>
              </tr>
            </thead>
            <tbody ref={tbodyRef} className="divide-y divide-neutral-900">
              {filteredFindings.map((finding) => {
                const isSelected = selectedFinding?.id === finding.id;
                const isResolved = finding.status === 'RESOLVED';
                return (
                  <tr
                    key={finding.id}
                    onClick={() => setSelectedFindingId(finding.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedFindingId(finding.id);
                      }
                    }}
                    tabIndex={0}
                    aria-label={`Abrir detalle: ${finding.title}`}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-neutral-900/80 border-l-2 border-l-white'
                        : 'hover:bg-neutral-900/40'
                    }`}
                  >
                    {/* Severity */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {finding.severity === 'CRITICAL' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-red-400 border border-neutral-800">
                          CRÍTICA
                        </span>
                      )}
                      {finding.severity === 'HIGH' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-amber-400 border border-neutral-800">
                          ALTA
                        </span>
                      )}
                      {finding.severity === 'MEDIUM' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-neutral-300 border border-neutral-800">
                          MEDIA
                        </span>
                      )}
                      {finding.severity === 'LOW' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-neutral-400 border border-neutral-800">
                          BAJA
                        </span>
                      )}
                    </td>

                    {/* Finding / Rule */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-neutral-200 hover:text-white transition-colors">
                        {finding.title}
                      </div>
                      <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                        {finding.ruleId}
                      </div>
                    </td>

                    {/* Target Resource */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 font-mono text-[11px] text-neutral-300 max-w-xs truncate">
                        {getServiceIcon(finding.service)}
                        <span className="truncate" title={finding.targetResource}>
                          {finding.targetResource}
                        </span>
                      </div>
                    </td>

                    {/* Compliance / Lead */}
                    <td className="py-3 px-4">
                      <div className="text-[11px] font-mono text-neutral-300 truncate">
                        {finding.complianceTag}
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
                        {finding.assignedLead}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isResolved ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                          <Check className="w-3 h-3" />
                          RESUELTO
                        </span>
                      ) : finding.status === 'INVESTIGATING' ? (
                        <span className="text-[11px] font-mono text-amber-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                          EN REVISIÓN
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-neutral-300 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                          ABIERTO
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredFindings.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-neutral-500">
                    <div className="text-sm text-neutral-300">No hay hallazgos con estos filtros</div>
                    <div className="mt-1 text-[11px] font-mono">Prueba otra búsqueda o restablece los filtros.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Selected bar footer */}
        <div className="p-3 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
          <div className="font-mono text-[11px]">
            {selectedFinding ? (
              <span className="text-white font-medium">
                1 hallazgo seleccionado
              </span>
            ) : (
              <span>Selecciona un hallazgo para revisar evidencia y recomendaciones</span>
            )}
          </div>

          <span className={`font-mono text-[11px] ${workspaceMode === 'gcp' ? 'text-emerald-400' : 'text-amber-400'}`}>{isLocalLab ? 'FLOCI LOCAL · desechable' : workspaceMode === 'gcp' ? 'GCP REAL · sólo lectura' : 'DEMO · sólo lectura'}</span>
        </div>
      </div>

      {/* Slide-over Inspection Drawer */}
      <FindingDetailDrawer />
    </div>
  );
};
