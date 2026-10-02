import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

export const ExposureStatsCard: React.FC = () => {
  const { findings, setActiveSection } = useCSPM();
  const activeFindings = findings.filter((finding) => finding.status !== 'RESOLVED');
  const severityCount = (severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW') => (
    activeFindings.filter((finding) => finding.severity === severity).length
  );

  const severities = [
    ['CRÍTICA', severityCount('CRITICAL'), 'text-rose-400'],
    ['ALTA', severityCount('HIGH'), 'text-amber-400'],
    ['MEDIA', severityCount('MEDIUM'), 'text-neutral-200'],
    ['BAJA', severityCount('LOW'), 'text-neutral-400'],
  ] as const;

  return (
    <>
      <div className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-[#0a0a0a] p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-300">Hallazgos activos</span>
          <span className="rounded border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">4 reglas</span>
        </div>

        <div className="my-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tabular-nums tracking-tight text-white">{activeFindings.length}</span>
            <span className="text-xs text-neutral-300">configuraciones por revisar</span>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-neutral-400">El orden combina severidad, exposición y alcance del recurso.</p>
        </div>

        <button onClick={() => setActiveSection('findings')} className="flex items-center justify-between border-t border-neutral-800/80 pt-3 text-[11px] text-neutral-300 hover:text-white">
          Ver los tres hallazgos prioritarios <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-[#0a0a0a] p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-300">Distribución por severidad</span>
          <span className="font-mono text-[10px] text-neutral-400">{activeFindings.length} activos</span>
        </div>

        <div className="my-3 grid grid-cols-2 gap-2">
          {severities.map(([label, count, color]) => (
            <div key={label} className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
              <div className="font-mono text-[9px] uppercase text-neutral-400">{label}</div>
              <div className={`font-mono text-xl font-bold tabular-nums ${color}`}>{count}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-neutral-800/80 pt-3 text-[11px] text-neutral-400">
          <span>Alcance</span>
          <span className="font-mono text-neutral-300">Storage · IAM · Compute</span>
        </div>
      </div>
    </>
  );
};
