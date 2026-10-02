import React from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { HardDrive, KeyRound, Server, ChevronRight } from 'lucide-react';

export const ServiceDensityCard: React.FC = () => {
  const { serviceDistributions, setActiveSection } = useCSPM();

  const getServiceIcon = (name: string) => {
    switch (name) {
      case 'Cloud Storage':
        return <HardDrive className="w-3.5 h-3.5 text-neutral-400 shrink-0" />;
      case 'IAM & Service Accounts':
        return <KeyRound className="w-3.5 h-3.5 text-neutral-400 shrink-0" />;
      default:
        return <Server className="w-3.5 h-3.5 text-neutral-400 shrink-0" />;
    }
  };

  return (
    <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 text-xs">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Hallazgos por servicio
          </h3>
          <p className="text-xs text-neutral-400 font-mono">
            Distribución del escenario simulado
          </p>
        </div>
        <span className="text-[11px] font-mono text-neutral-500">
          4 hallazgos
        </span>
      </div>

      {/* Progress Bars List */}
      <div className="space-y-3 my-1">
        {serviceDistributions.map((item) => (
          <div key={item.service} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {getServiceIcon(item.service)}
                <span className="text-neutral-300 font-medium truncate">
                  {item.service}
                </span>
              </div>
              <span className="font-mono text-neutral-300 tabular-nums">
                {item.percentage}%{' '}
                <span className="text-neutral-500 text-[11px]">({item.count} hallazgos)</span>
              </span>
            </div>

            {/* Horizontal progress bar in Vercel white/neutral */}
            <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
              <div
                className="h-full rounded-full bg-neutral-200 transition-all duration-500 ease-out"
                style={{
                  width: `${item.percentage}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Footer link */}
      <div className="pt-3 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
        <span className="font-mono text-[11px] text-neutral-500">
          3 servicios del alcance inicial
        </span>
        <button
          onClick={() => setActiveSection('resources')}
          className="text-neutral-300 hover:text-white font-mono text-[11px] transition-colors flex items-center gap-1"
        >
          <span>Ver recursos</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
