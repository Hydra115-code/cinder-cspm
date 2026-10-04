import React from 'react';
import { CheckCircle2, Clock3, Play, SearchCheck } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

export const LiveScanSummary: React.FC = () => {
  const { scans, findings, cisBenchmarks, selectedProject, triggerLiveScan, isLiveScanRunning } = useCSPM();
  const latest = scans[0];
  const isLocalLab = selectedProject.org.startsWith('Floci GCP');
  const completedLabel = latest
    ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(latest.completedAt))
    : 'Sin ejecución';

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 bg-black p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-white">Evaluación de configuración</h1>
            <span className="rounded border border-emerald-950 bg-emerald-950/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">{isLocalLab ? 'FLOCI · LAB LOCAL' : 'GCP REAL · SÓLO LECTURA'}</span>
          </div>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-neutral-400">Cinder consulta {isLocalLab ? 'APIs locales emuladas por Floci' : 'Cloud Asset Inventory'} y ejecuta cuatro reglas deterministas. No modifica recursos ni aplica remediaciones.</p>
        </div>
        <button onClick={triggerLiveScan} disabled={isLiveScanRunning} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-50">
          <Play className="h-3.5 w-3.5" /> {isLiveScanRunning ? 'Evaluando…' : 'Ejecutar nuevamente'}
        </button>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5"><SearchCheck className="h-4 w-4 text-sky-300" /><p className="mt-5 font-mono text-2xl text-white">{latest?.assetsEvaluated ?? 0}</p><p className="mt-1 text-[11px] text-neutral-500">Activos recolectados para evaluación</p></div>
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /><p className="mt-5 font-mono text-2xl text-white">{cisBenchmarks.length}</p><p className="mt-1 text-[11px] text-neutral-500">Reglas ejecutadas · {findings.length} hallazgos</p></div>
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5"><Clock3 className="h-4 w-4 text-neutral-500" /><p className="mt-5 text-sm font-medium text-neutral-200">{completedLabel}</p><p className="mt-1 font-mono text-[10px] text-neutral-500">Última evaluación · motor {latest?.duration ?? '—'}</p></div>
      </section>

      <section className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5 sm:p-6">
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">Registro más reciente</p>
        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div><p className="text-neutral-500">Origen</p><p className="mt-1 text-neutral-200">{latest?.trigger ?? '—'}</p></div>
          <div><p className="text-neutral-500">Alcance</p><p className="mt-1 truncate font-mono text-neutral-200">{latest?.targetScope ?? '—'}</p></div>
          <div><p className="text-neutral-500">Estado</p><p className="mt-1 text-emerald-400">{latest?.status === 'COMPLETED' ? 'Completado' : latest?.status ?? '—'}</p></div>
          <div><p className="text-neutral-500">Resultado</p><p className="mt-1 text-neutral-200">{latest?.findingsDelta.text ?? `${findings.length} hallazgos`}</p></div>
        </div>
      </section>
    </div>
  );
};
