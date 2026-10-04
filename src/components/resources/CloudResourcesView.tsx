import React, { useState } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { 
  Search, 
  ShieldCheck, 
  ChevronRight,
  Layers,
  Clock3,
} from 'lucide-react';
import type { MonitoredResource } from '../../types/cspm';

export const CloudResourcesView: React.FC = () => {
  const { showToast, setActiveSection, resources, workspaceMode, selectedProject } = useCSPM();
  const [filterType, setFilterType] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const isLive = workspaceMode === 'gcp';
  const isLocalLab = isLive && selectedProject.org.startsWith('Floci GCP');
  const formatDiscoveryTime = (value: string) => isLive
    ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
    : value;

  const filtered = resources.filter((r) => {
    if (filterType !== 'ALL' && r.service !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return r.name.toLowerCase().includes(q) || r.type.toLowerCase().includes(q);
    }
    return true;
  });

  const renderResourceStatus = (resource: MonitoredResource) => {
    if (resource.status === 'NOT_EVALUATED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950/30 text-sky-300 border border-sky-900/60">
          <Clock3 className="h-3 w-3" />
          SIN EVALUAR
        </span>
      );
    }
    if (resource.status === 'EXPOSED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-900 text-red-400 border border-neutral-800">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          EXPOSICIÓN PÚBLICA
        </span>
      );
    }
    if (resource.status === 'DRIFT_DETECTED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-900 text-amber-400 border border-neutral-800">
          CONFIGURACIÓN DE RIESGO
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-900 text-neutral-300 border border-neutral-800">
        <ShieldCheck className="w-3 h-3 text-emerald-400" />
        CONFORME
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto bg-black text-neutral-200">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-neutral-400" />
            Inventario de recursos
          </h1>
          <p className="text-xs text-neutral-400 mt-1 font-mono">
            {isLive
              ? selectedProject.postureStatus === 'EVALUATED'
                ? isLocalLab ? 'Recursos del laboratorio Floci evaluados con las reglas que aplican a su tipo.' : 'Recursos reales descubiertos mediante Cloud Asset Inventory y evaluados con las reglas que aplican a su tipo.'
                : isLocalLab ? 'Recursos locales descubiertos mediante APIs emuladas; la evaluación aún no ha terminado.' : 'Recursos reales descubiertos mediante Cloud Asset Inventory; la evaluación aún no ha terminado.'
              : 'Conjunto controlado de recursos simulados para validar la interfaz antes de conectar Cloud Asset Inventory.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs px-2.5 py-1 rounded bg-neutral-900 border border-neutral-800 text-neutral-300">
            {isLive ? 'Alcance compatible' : 'Total simulado'}: <strong className="text-white">{resources.length} recursos</strong>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-[#0a0a0a] p-3 rounded-xl border border-neutral-800">
        <div className="w-full sm:flex-1 sm:min-w-[260px] relative">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nombre, URI o tipo de recurso..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs font-mono placeholder-neutral-500 focus:outline-none focus:border-neutral-700"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-300 text-xs font-mono focus:outline-none"
        >
          <option value="ALL">Todos los servicios</option>
          <option value="Cloud Storage">Cloud Storage (GCS)</option>
          <option value="IAM & Service Accounts">IAM & Service Accounts</option>
          <option value="Compute Engine">Compute Engine</option>
        </select>
      </div>

      {/* Asset Table */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        <div className="divide-y divide-neutral-900 md:hidden">
          {filtered.map((resource) => (
            <div key={resource.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-neutral-200 font-mono break-words">{resource.name}</div>
                  <div className="mt-1 text-[10px] font-mono text-neutral-500">{resource.type}</div>
                </div>
                {renderResourceStatus(resource)}
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div className="text-neutral-500">Servicio</div>
                  <div className="text-neutral-300">{resource.service}</div>
                </div>
                <div>
                  <div className="text-neutral-500">Región</div>
                  <div className="font-mono text-neutral-300">{resource.region}</div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-neutral-900 pt-3 text-[11px]">
                <span className="font-mono text-neutral-500">{formatDiscoveryTime(resource.lastScanned)}</span>
                {resource.status === 'NOT_EVALUATED' ? (
                  <span className="text-sky-300">Evaluación pendiente</span>
                ) : resource.findingsCount > 0 ? (
                  <button
                    onClick={() => {
                      setActiveSection('findings');
                      showToast(`Abriendo los hallazgos del laboratorio desde ${resource.name}`, 'info');
                    }}
                    className="inline-flex items-center gap-1 text-neutral-300 hover:text-white"
                  >
                    Ver {resource.findingsCount} hallazgo
                    <ChevronRight className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-emerald-400">Sin hallazgos</span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-4 py-12 text-center text-neutral-500">
              <div className="text-sm text-neutral-300">No se encontraron recursos</div>
              <div className="mt-1 text-[11px] font-mono">{isLive && resources.length === 0 ? 'La evaluación finalizó, pero el proyecto no contiene buckets, instancias, discos, firewalls o cuentas de servicio visibles en este alcance.' : 'Ajusta el servicio o el texto de búsqueda.'}</div>
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-500 font-mono text-[10px] uppercase tracking-wider border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-4">Recurso</th>
                <th className="py-2.5 px-4">Tipo / servicio</th>
                <th className="py-2.5 px-4">Región / alcance</th>
                <th className="py-2.5 px-4">Postura</th>
                <th className="py-2.5 px-4">Hallazgos</th>
                <th className="py-2.5 px-4">{isLive ? 'Descubierto' : 'Última simulación'}</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900">
              {filtered.map((res) => (
                <tr key={res.id} className="hover:bg-neutral-900/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-neutral-200 font-mono">
                      {res.name}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-neutral-300 text-[11px]">{res.service}</div>
                    <div className="text-[10px] font-mono text-neutral-500 truncate max-w-xs">{res.type}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-400">
                    {res.region}
                  </td>
                  <td className="py-3 px-4">
                    {renderResourceStatus(res)}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {res.status === 'NOT_EVALUATED' ? (
                      <span className="text-sky-300">Pendiente</span>
                    ) : res.findingsCount > 0 ? (
                      <span className="text-red-400 font-semibold">
                        {res.findingsCount} hallazgo{res.findingsCount > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-emerald-400">0</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-400">
                    {formatDiscoveryTime(res.lastScanned)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {res.status === 'NOT_EVALUATED' ? (
                      <span className="text-neutral-600 font-mono text-[11px]">Sin evaluar</span>
                    ) : res.findingsCount > 0 ? (
                      <button
                        onClick={() => {
                          setActiveSection('findings');
                          showToast(`Abriendo los hallazgos del laboratorio desde ${res.name}`, 'info');
                        }}
                        className="text-neutral-400 hover:text-white font-mono text-[11px] inline-flex items-center gap-0.5 transition-colors"
                      >
                        <span>Ver hallazgos</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-neutral-600 font-mono text-[11px]">Sin hallazgos</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-neutral-500">
                    <div className="text-sm text-neutral-300">No se encontraron recursos</div>
                    <div className="mt-1 text-[11px] font-mono">{isLive && resources.length === 0 ? 'La evaluación finalizó, pero el proyecto no contiene buckets, instancias, discos, firewalls o cuentas de servicio visibles en este alcance.' : 'Ajusta el servicio o el texto de búsqueda.'}</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
