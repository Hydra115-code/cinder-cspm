import React, { useState } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { 
  FileCheck2, 
  AlertTriangle, 
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

export const ComplianceView: React.FC = () => {
  const { cisBenchmarks, findings, selectedProject, workspaceMode, showToast, setActiveSection } = useCSPM();
  const isLocalLab = workspaceMode === 'gcp' && selectedProject.org.startsWith('Floci GCP');
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | 'Level 1' | 'Level 2'>('ALL');

  const filtered = cisBenchmarks.filter(
    (item) => selectedLevel === 'ALL' || item.level === selectedLevel
  );

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto bg-black text-neutral-200">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-neutral-400" />
              Controles de seguridad seleccionados
            </h1>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300">
              {isLocalLab ? 'FLOCI LOCAL' : workspaceMode === 'gcp' ? 'GCP REAL' : 'DEMO'}
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1 max-w-2xl font-mono">
            {workspaceMode === 'gcp'
              ? 'Resultado de cuatro reglas deterministas sobre la configuración recolectada. No equivale a una auditoría CIS completa.'
              : 'Subconjunto académico inspirado en CIS GCP, limitado a cuatro reglas del alcance inicial.'}
          </p>
        </div>

      </div>

      {/* Compliance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-mono uppercase text-neutral-400">CONTROLES EVALUADOS</div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-bold font-mono text-white">{cisBenchmarks.length}</span>
            <span className="text-xs text-neutral-500 font-mono">reglas del alcance</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
            <div className="h-full bg-white rounded-full" style={{ width: '100%' }} />
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-mono uppercase text-neutral-400">NIVEL 1</div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-bold font-mono text-red-400">{findings.filter((finding) => finding.complianceTag.includes('CIS')).length}</span>
            <span className="text-xs text-neutral-500 font-mono">hallazgos activos</span>
          </div>
          <p className="text-[11px] text-neutral-400">
            Reglas de mínimo impacto operacional y máxima protección.
          </p>
        </div>

        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-mono uppercase text-neutral-400">NIVEL 2</div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-bold font-mono text-amber-400">{findings.filter((finding) => finding.complianceTag === 'Control académico CMEK').length}</span>
            <span className="text-xs text-neutral-500 font-mono">hallazgo activo</span>
          </div>
          <p className="text-[11px] text-neutral-400">
            Cifrado de discos sensibles con claves administradas por el cliente (CMEK).
          </p>
        </div>
      </div>

      {/* Rules Breakdown List */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-neutral-800 flex items-center justify-between text-xs">
          <span className="font-semibold text-white">
            Reglas ejecutadas en esta evaluación
          </span>
          <div className="flex items-center gap-1 font-mono text-[11px]">
            <button
              onClick={() => setSelectedLevel('ALL')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                selectedLevel === 'ALL' ? 'bg-neutral-900 text-white font-medium border border-neutral-700' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setSelectedLevel('Level 1')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                selectedLevel === 'Level 1' ? 'bg-neutral-900 text-white font-medium border border-neutral-700' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Nivel 1
            </button>
            <button
              onClick={() => setSelectedLevel('Level 2')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                selectedLevel === 'Level 2' ? 'bg-neutral-900 text-white font-medium border border-neutral-700' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Nivel 2
            </button>
          </div>
        </div>

        <div className="divide-y divide-neutral-900">
          {filtered.map((item) => (
            <div key={item.id} className="p-4 hover:bg-neutral-900/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-neutral-200 font-semibold text-xs">
                    {item.code}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
                    {item.level}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-500">
                    {item.service}
                  </span>
                </div>
                <div className="font-medium text-neutral-100 text-sm">
                  {item.title}
                </div>
                <p className="text-neutral-400 text-[11px] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {item.status === 'NON_COMPLIANT' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-red-400 bg-neutral-900 px-2.5 py-1 rounded border border-neutral-800">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {item.findingsCount} {item.findingsCount === 1 ? 'hallazgo activo' : 'hallazgos activos'}
                  </span>
                ) : item.status === 'COMPLIANT' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-neutral-900 px-2.5 py-1 rounded border border-neutral-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Sin hallazgos
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400 bg-neutral-900 px-2.5 py-1 rounded border border-neutral-800">
                    Sin recursos aplicables
                  </span>
                )}

                <button
                  onClick={() => {
                    setActiveSection('findings');
                    showToast(`Visualizando hallazgos asociados a regla ${item.code}`, 'info');
                  }}
                  className="p-1 rounded hover:bg-neutral-900 text-neutral-400 hover:text-white transition-colors"
                  title="Ver hallazgos de este control"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-4 py-12 text-center text-neutral-500">
              <div className="text-sm text-neutral-300">No hay controles en este nivel</div>
              <div className="mt-1 text-[11px] font-mono">Selecciona otro filtro para continuar.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
