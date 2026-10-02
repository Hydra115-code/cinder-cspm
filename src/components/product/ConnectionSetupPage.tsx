import React from 'react';
import { ArrowLeft, ArrowRight, Check, Cloud, FlaskConical, LockKeyhole } from 'lucide-react';
import { ProductBrand } from './ProductBrand';

interface ConnectionSetupPageProps {
  onBack: () => void;
  onEnterDemo: () => void;
}

export const ConnectionSetupPage: React.FC<ConnectionSetupPageProps> = ({ onBack, onEnterDemo }) => {
  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <header className="h-16 border-b border-neutral-900">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 sm:px-8">
          <ProductBrand compact />
          <span className="hidden text-xs font-medium text-neutral-400 sm:inline">Configuración del espacio</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20">
        <button onClick={onBack} className="inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Volver al recorrido</button>
        <div className="mt-9 max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Tu primer espacio de seguridad cloud.</h1>
          <p className="mt-4 text-sm leading-6 text-neutral-400">Puedes recorrer el producto ahora con datos controlados o preparar una conexión de solo lectura a Google Cloud.</p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <article className="flex flex-col rounded-2xl border border-r-0 border-neutral-800 bg-neutral-950 px-6 pb-6 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
            <div className="cloud-module-icon grid h-10 w-10 place-items-center rounded-xl"><Cloud className="h-[22px] w-[22px] text-neutral-100" /></div>
            <h2 className="mt-6 pl-1 text-lg font-semibold text-white">Conectar Google Cloud</h2>
            <p className="mt-2 pl-1 text-xs leading-5 text-neutral-300">Conecta un proyecto con acceso de solo lectura para evaluar recursos y configuraciones reales.</p>
            <ul className="mt-6 space-y-3 pl-1 text-[11px] text-neutral-400">
              {['Inventario completo del proyecto', 'Permisos mínimos de lectura', 'Evaluación de configuraciones reales'].map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-400" /> {item}</li>)}
            </ul>
            <button type="button" disabled className="mt-auto flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-medium text-neutral-400">
              <LockKeyhole className="h-3.5 w-3.5" /> Conexión próximamente
            </button>
          </article>

          <article className="cloud-module-surface relative flex flex-col overflow-hidden rounded-2xl px-6 pb-6 pt-7 text-neutral-100 sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="absolute -right-20 -top-20 h-52 w-52 rounded-full bg-white/[0.045] blur-3xl" />
            <div className="cloud-module-icon relative grid h-10 w-10 place-items-center rounded-xl"><FlaskConical className="h-5 w-5 text-neutral-100" /></div>
            <h2 className="relative mt-6 pl-1 text-lg font-semibold text-white">Explorar espacio demo</h2>
            <p className="relative mt-2 pl-1 text-xs leading-5 text-neutral-400">Conoce el flujo completo con un proyecto controlado, hallazgos representativos y cero credenciales.</p>
            <ul className="relative mt-6 space-y-3 pl-1 text-[11px] text-neutral-300">
              {['8 recursos de ejemplo', '4 hallazgos priorizados', 'Controles y escaneos navegables'].map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-400" /> {item}</li>)}
            </ul>
            <button onClick={onEnterDemo} className="relative mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-100 px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-300">Explorar demo <ArrowRight className="h-3.5 w-3.5" /></button>
          </article>
        </div>

      </main>
    </div>
  );
};
