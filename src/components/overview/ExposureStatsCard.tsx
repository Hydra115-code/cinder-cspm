import React from 'react';
import { ShieldAlert, AlertOctagon, CheckCircle2, ChevronRight, Check } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

export const ExposureStatsCard: React.FC = () => {
  const { selectedProject, findings, setActiveSection } = useCSPM();

  const criticalCount = findings.filter(f => f.severity === 'CRITICAL' && f.status !== 'RESOLVED').length;
  const highCount = findings.filter(f => f.severity === 'HIGH' && f.status !== 'RESOLVED').length;
  const mediumCount = findings.filter(f => f.severity === 'MEDIUM' && f.status !== 'RESOLVED').length;
  const lowCount = findings.filter(f => f.severity === 'LOW' && f.status !== 'RESOLVED').length;

  return (
    <>
      {/* Card 2: Active Findings */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
            Hallazgos activos
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-900 text-neutral-400 border border-neutral-800">
            1 laboratorio
          </span>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-white tabular-nums tracking-tight">
              {findings.filter(f => f.status !== 'RESOLVED').length}
            </span>
            <span className="text-xs text-neutral-400">configuraciones de riesgo</span>
          </div>
        </div>

        <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-neutral-300">
            <span className="text-neutral-300 font-mono font-medium">4</span>
            <span className="text-[11px] text-neutral-400">reglas evaluadas</span>
          </div>
          <div className="text-[11px] text-neutral-400 font-mono">
            Sólo lectura
          </div>
        </div>
      </div>

      {/* Card 3: Severe Exposure */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
            Exposición prioritaria
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.2 rounded bg-neutral-900 text-rose-400 border border-neutral-800">
            Revisión necesaria
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 my-2">
          <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800">
            <div className="text-[10px] uppercase font-mono text-neutral-500">CRÍTICA</div>
            <div className="text-2xl font-bold font-mono text-rose-400 tabular-nums">
              {criticalCount}
            </div>
            <div className="text-[10px] text-neutral-400 truncate">Acceso público</div>
          </div>
          <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800">
            <div className="text-[10px] uppercase font-mono text-neutral-500">ALTA</div>
            <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
              {highCount}
            </div>
            <div className="text-[10px] text-neutral-400 truncate">IAM y firewall</div>
          </div>
        </div>

        <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px] text-neutral-400">
          <span>Alcance:</span>
          <span className="font-mono text-neutral-300">Storage · IAM · Compute</span>
        </div>
      </div>

      {/* Card 4: Auditing & Hygiene */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
            Cobertura de reglas
          </span>
          <button 
            onClick={() => setActiveSection('compliance')}
            className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-0.5 font-medium transition-colors"
          >
            Ver reglas <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 my-2">
          <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800">
            <div className="text-[10px] uppercase font-mono text-neutral-500">MEDIA</div>
            <div className="text-2xl font-bold font-mono text-neutral-200 tabular-nums">
              {mediumCount}
            </div>
            <div className="text-[10px] text-neutral-400 truncate">Disco sin CMEK</div>
          </div>
          <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800">
            <div className="text-[10px] uppercase font-mono text-neutral-500">BAJA</div>
            <div className="text-2xl font-bold font-mono text-neutral-400 tabular-nums">
              {lowCount}
            </div>
            <div className="text-[10px] text-neutral-400 truncate">Sin hallazgos</div>
          </div>
        </div>

        <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px] text-neutral-400">
          <span>Datos:</span>
          <span className="font-mono text-emerald-400 flex items-center gap-1">
            <Check className="w-3 h-3" /> Simulados
          </span>
        </div>
      </div>
    </>
  );
};
