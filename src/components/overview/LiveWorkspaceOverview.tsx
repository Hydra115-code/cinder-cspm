import React from 'react';
import { ArrowRight, Check, Clock3, Layers, ShieldCheck } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

export const LiveWorkspaceOverview: React.FC = () => {
  const { selectedProject, resources, findings, cisBenchmarks, serviceDistributions, scans, setActiveSection } = useCSPM();
  const lastDiscovery = scans[0];
  const isLocalLab = selectedProject.org.startsWith('Floci GCP');
  const lastDiscoveryLabel = lastDiscovery
    ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(lastDiscovery.completedAt))
    : 'Sin registro';

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 bg-black p-4 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-white">Proyecto conectado</h1>
          <span className="rounded-md border border-emerald-950 bg-emerald-950/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">{isLocalLab ? 'LAB LOCAL · DESECHABLE' : 'SÓLO LECTURA'}</span>
        </div>
        <p className="mt-2 max-w-3xl text-xs leading-5 text-neutral-400">Cinder consultó {isLocalLab ? 'las APIs emuladas por Floci' : 'Cloud Asset Inventory'} para <span className="font-mono text-neutral-200">{selectedProject.name}</span> y evaluó la configuración con cuatro reglas deterministas. El resultado describe sólo este alcance inicial; no representa una certificación integral del proyecto.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5">
          <Layers className="h-4 w-4 text-sky-300" />
          <p className="mt-5 font-mono text-2xl text-white">{resources.length}</p>
          <p className="mt-1 text-[11px] text-neutral-500">Recursos compatibles descubiertos</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <p className="mt-5 font-mono text-2xl text-white">{findings.length}</p>
          <p className="mt-1 text-[11px] text-neutral-500">Hallazgos con evidencia {isLocalLab ? 'del escenario local' : 'real'}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5">
          <Clock3 className="h-4 w-4 text-neutral-500" />
          <p className="mt-5 font-mono text-2xl text-white">{cisBenchmarks.length}</p>
          <p className="mt-1 truncate text-[11px] text-neutral-500">Reglas ejecutadas · {lastDiscoveryLabel}</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-xl border border-neutral-800 bg-[#0a0a0a] p-5 sm:p-6">
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">Cobertura actual</p>
          <h2 className="mt-2 text-base font-semibold text-white">Servicios presentes en el inventario</h2>
          <div className="mt-5 divide-y divide-neutral-900">
            {serviceDistributions.map((distribution) => (
              <div key={distribution.service} className="flex items-center justify-between py-3 text-xs">
                <span className="flex items-center gap-2 text-neutral-300"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: distribution.color }} />{distribution.service}</span>
                <span className="font-mono text-neutral-500">{distribution.count} recursos</span>
              </div>
            ))}
            {serviceDistributions.length === 0 && <p className="py-6 text-xs text-neutral-500">No se encontraron recursos compatibles en el alcance conectado.</p>}
          </div>
          <button onClick={() => setActiveSection('resources')} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200">Abrir inventario <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6">
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">Cobertura de detección</p>
          <h2 className="mt-2 text-base font-semibold text-white">Qué revisa esta versión</h2>
          <ul className="mt-5 space-y-4">
            {['Acceso público en buckets mediante allUsers o allAuthenticatedUsers.', 'SSH/RDP abierto a Internet y roles Owner/Editor en cuentas de servicio.', 'Discos sin CMEK como control académico, sin afirmar que el cifrado predeterminado sea inseguro.'].map((item) => (
              <li key={item} className="flex gap-3 text-[11px] leading-5 text-neutral-400"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-600" />{item}</li>
            ))}
          </ul>
          <button onClick={() => setActiveSection('findings')} className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-white hover:text-neutral-300">Revisar evidencia <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
      </section>
    </div>
  );
};
