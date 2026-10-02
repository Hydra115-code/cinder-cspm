import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Cloud, ExternalLink, FlaskConical, Info, KeyRound, ShieldCheck } from 'lucide-react';
import { ProductBrand } from './ProductBrand';

interface ConnectionSetupPageProps {
  onBack: () => void;
  onEnterDemo: () => void;
}

export const ConnectionSetupPage: React.FC<ConnectionSetupPageProps> = ({ onBack, onEnterDemo }) => {
  const [showRequirements, setShowRequirements] = useState(false);

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <header className="flex h-16 items-center justify-between border-b border-neutral-900 px-5 sm:px-8">
        <ProductBrand compact />
        <span className="hidden text-[10px] font-mono uppercase tracking-wider text-neutral-600 sm:inline">Configuración del espacio</span>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
        <button onClick={onBack} className="inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Volver al recorrido</button>
        <div className="mt-9 max-w-2xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-600">Elige cómo comenzar</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Tu primer espacio de seguridad cloud.</h1>
          <p className="mt-4 text-sm leading-6 text-neutral-400">Puedes recorrer el producto ahora con datos controlados o preparar una conexión de sólo lectura a Google Cloud.</p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <article className="flex flex-col rounded-2xl border border-neutral-800 bg-neutral-950 p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-neutral-800 bg-black"><Cloud className="h-5 w-5 text-neutral-300" /></div>
              <span className="rounded-full border border-sky-900/60 bg-sky-950/30 px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider text-sky-300">Conector en preparación</span>
            </div>
            <h2 className="mt-7 text-lg font-semibold text-white">Conectar Google Cloud</h2>
            <p className="mt-2 text-xs leading-5 text-neutral-500">Utiliza Cloud Asset Inventory y una service account dedicada para consultar recursos reales.</p>
            <ul className="mt-6 space-y-3 text-[11px] text-neutral-400">
              {['Proyecto de GCP con Cloud Asset API', 'Identidad con permisos mínimos de lectura', 'Autenticación administrada por el backend'].map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-400" /> {item}</li>)}
            </ul>
            <button onClick={() => setShowRequirements((shown) => !shown)} className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-200 hover:bg-neutral-900">
              {showRequirements ? 'Ocultar requisitos' : 'Revisar requisitos'} <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </article>

          <article className="relative flex flex-col overflow-hidden rounded-2xl border border-neutral-700 bg-white p-6 text-black sm:p-7">
            <div aria-hidden="true" className="absolute -right-20 -top-20 h-52 w-52 rounded-full bg-neutral-200 blur-3xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-neutral-300 bg-neutral-100"><FlaskConical className="h-5 w-5" /></div>
              <span className="rounded-full border border-neutral-300 bg-neutral-100 px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider text-neutral-600">Disponible ahora</span>
            </div>
            <h2 className="relative mt-7 text-lg font-semibold">Explorar espacio demo</h2>
            <p className="relative mt-2 text-xs leading-5 text-neutral-600">Conoce el flujo completo con un proyecto controlado, hallazgos representativos y cero credenciales.</p>
            <ul className="relative mt-6 space-y-3 text-[11px] text-neutral-700">
              {['8 recursos de ejemplo', '4 hallazgos priorizados', 'Controles y escaneos navegables'].map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5" /> {item}</li>)}
            </ul>
            <button onClick={onEnterDemo} className="relative mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800">Abrir espacio demo <ArrowRight className="h-3.5 w-3.5" /></button>
          </article>
        </div>

        {showRequirements && (
          <section className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-6" aria-live="polite">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-black"><KeyRound className="h-4 w-4 text-neutral-300" /></div>
              <div>
                <h2 className="text-sm font-semibold text-white">Qué necesitaremos para habilitar la conexión</h2>
                <p className="mt-1 text-xs leading-5 text-neutral-500">El backend aún no ejecuta el collector real. Cuando esté habilitado, este flujo verificará cada requisito antes de crear el espacio.</p>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ['1', 'Identificar proyecto', 'Project ID y alcance autorizado.'],
                ['2', 'Verificar identidad', 'ADC local o identidad administrada.'],
                ['3', 'Probar permisos', 'Consulta limitada a Cloud Asset Inventory.'],
              ].map(([number, title, text]) => (
                <div key={number} className="rounded-lg border border-neutral-800 bg-black p-4"><span className="font-mono text-[10px] text-neutral-600">PASO {number}</span><h3 className="mt-2 text-xs font-medium text-neutral-200">{title}</h3><p className="mt-1 text-[10px] leading-4 text-neutral-500">{text}</p></div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-neutral-900 p-3 text-[10px] leading-4 text-neutral-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Elegir la demo no crea accesos ni impide conectar un proyecto real posteriormente.</div>
      </main>
    </div>
  );
};
