import React, { useRef } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { 
  ShieldAlert, 
  Check, 
  ChevronRight,
  HardDrive,
  KeyRound,
  Eye
} from 'lucide-react';

export const PriorityFindingsTable: React.FC = () => {
  const { 
    findings, 
    setSelectedFindingId, 
    setActiveSection
  } = useCSPM();

  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  // Top 3 criticals or high findings that need priority attention
  const priorityFindings = findings.slice(0, 3);

  useGSAP(
    () => {
      if (tbodyRef.current && tbodyRef.current.children.length > 0) {
        gsap.fromTo(
          tbodyRef.current.children,
          { opacity: 0, x: -6 },
          { opacity: 1, x: 0, duration: 0.25, stagger: 0.04, ease: 'power2.out' }
        );
      }
    },
    { dependencies: [findings] }
  );

  const getServiceIcon = (service: string) => {
    switch (service) {
      case 'Cloud Storage':
        return <HardDrive className="w-3.5 h-3.5 text-neutral-400" />;
      case 'IAM & Service Accounts':
        return <KeyRound className="w-3.5 h-3.5 text-neutral-400" />;
      default:
        return <ShieldAlert className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  const openFinding = (findingId: string) => {
    setActiveSection('findings');
    setSelectedFindingId(findingId);
  };

  return (
    <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl overflow-hidden shadow-xs">
      {/* Table Header Controls */}
      <div className="p-4 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-white">
            Hallazgos prioritarios
          </h3>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-900 text-red-400 border border-neutral-800">
            Top 3 por severidad
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={() => setActiveSection('findings')}
            className="text-neutral-300 hover:text-white font-medium flex items-center gap-1 transition-colors"
          >
            Ver todos <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="divide-y divide-neutral-900 md:hidden">
        {priorityFindings.map((finding) => (
          <button
            key={finding.id}
            type="button"
            onClick={() => openFinding(finding.id)}
            className="w-full p-4 text-left space-y-3 hover:bg-neutral-900/50 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-800 ${
                finding.severity === 'CRITICAL' ? 'bg-neutral-900 text-rose-400' :
                finding.severity === 'HIGH' ? 'bg-neutral-900 text-amber-400' :
                'bg-neutral-900 text-neutral-300'
              }`}>
                {finding.severity === 'CRITICAL' ? 'CRÍTICA' : finding.severity === 'HIGH' ? 'ALTA' : 'MEDIA'}
              </span>
              <span className="text-[10px] font-mono text-neutral-400">
                {finding.status === 'INVESTIGATING' ? 'EN REVISIÓN' : finding.status === 'RESOLVED' ? 'RESUELTO' : 'ABIERTO'}
              </span>
            </div>
            <div>
              <div className="text-sm font-medium text-neutral-100 leading-snug">{finding.title}</div>
              <div className="mt-1 text-[10px] font-mono text-neutral-500">{finding.complianceTag} · {finding.ruleId}</div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 min-w-0">
              {getServiceIcon(finding.service)}
              <span className="truncate">{finding.targetResource}</span>
              <ChevronRight className="ml-auto w-3.5 h-3.5 shrink-0" />
            </div>
          </button>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-950 text-neutral-500 font-mono text-[10px] uppercase tracking-wider border-b border-neutral-800">
            <tr>
              <th className="py-2.5 px-4">Hallazgo y regla</th>
              <th className="py-2.5 px-4">Severidad</th>
              <th className="py-2.5 px-4">Recurso afectado</th>
              <th className="py-2.5 px-4">Estado</th>
              <th className="py-2.5 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody ref={tbodyRef} className="divide-y divide-neutral-900">
            {priorityFindings.map((finding) => {
              const isResolved = finding.status === 'RESOLVED';
              return (
                <tr 
                  key={finding.id}
                  className="hover:bg-neutral-900/50 transition-colors group cursor-pointer"
                  onClick={() => openFinding(finding.id)}
                >
                  {/* Finding & Rule */}
                  <td className="py-3 px-4">
                    <div className="font-medium text-neutral-200 group-hover:text-white transition-colors">
                      {finding.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 flex items-center gap-2 mt-0.5 font-mono">
                      <span>{finding.complianceTag}</span>
                      <span>·</span>
                      <span>Regla: {finding.ruleId}</span>
                    </div>
                  </td>

                  {/* Severity */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    {finding.severity === 'CRITICAL' && (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider bg-neutral-900 text-rose-400 border border-neutral-800">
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
                  </td>

                  {/* Target GCP Resource */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-neutral-300 max-w-xs truncate">
                      {getServiceIcon(finding.service)}
                      <span className="truncate" title={finding.targetResource}>
                        {finding.targetResource}
                      </span>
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

                  {/* Quick Remediation Action Button */}
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {isResolved ? (
                      <span className="text-[11px] font-mono text-neutral-500 italic">
                        Confirmado por escaneo
                      </span>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openFinding(finding.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800 hover:border-neutral-700 shadow-xs transition-all active:scale-98"
                        title={finding.remediationRecipes.explanation}
                      >
                        <Eye className="w-3 h-3 text-neutral-300" />
                        <span>Ver recomendación</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Table Footer Status */}
      <div className="p-3 bg-neutral-950 border-t border-neutral-800 flex flex-wrap items-center justify-between text-xs text-neutral-400 gap-2">
        <span className="font-mono text-[11px]">
          Mostrando 3 de {findings.length} hallazgos del proyecto actual
        </span>
        <span className="font-mono text-[11px] text-neutral-400">Ordenados por severidad y fecha</span>
      </div>
    </div>
  );
};
