import React from 'react';
import { ArrowRight, Clock3 } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

const copy = {
  findings: {
    eyebrow: 'HALLAZGOS REALES',
    title: 'El inventario está conectado; la detección aún no.',
    description: 'Cinder no mostrará hallazgos simulados dentro de este espacio. Esta sección se habilitará cuando las reglas puedan respaldar cada resultado con evidencia obtenida de GCP.',
  },
  scans: {
    eyebrow: 'EVALUACIÓN DE POLÍTICAS',
    title: 'El descubrimiento terminó, pero todavía no existe un escaneo de seguridad.',
    description: 'Cloud Asset Inventory ya entregó los recursos compatibles. El siguiente módulo recolectará su configuración y ejecutará las reglas de seguridad sin modificar el proyecto.',
  },
  compliance: {
    eyebrow: 'CUMPLIMIENTO',
    title: 'Aún no hay controles evaluados para este proyecto.',
    description: 'Mostrar un porcentaje ahora implicaría asumir resultados que todavía no existen. La cobertura CIS aparecerá después de implementar y validar cada regla.',
  },
} as const;

export const LiveEvaluationPending: React.FC<{ section: keyof typeof copy }> = ({ section }) => {
  const { setActiveSection } = useCSPM();
  const content = copy[section];

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
      <div className="mt-8 max-w-2xl rounded-2xl border border-neutral-800 bg-[#0a0a0a] p-6 sm:p-8">
        <div className="grid h-10 w-10 place-items-center rounded-xl border border-neutral-800 bg-black"><Clock3 className="h-4 w-4 text-sky-300" /></div>
        <p className="mt-8 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">{content.eyebrow}</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white">{content.title}</h1>
        <p className="mt-4 text-xs leading-6 text-neutral-400">{content.description}</p>
        <button onClick={() => setActiveSection('resources')} className="mt-7 inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-200 hover:bg-neutral-900">Revisar inventario real <ArrowRight className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
};
