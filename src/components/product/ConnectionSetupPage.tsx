import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Cloud, ExternalLink, FlaskConical, Info, KeyRound, LoaderCircle, RotateCw, ShieldCheck } from 'lucide-react';
import { ProductBrand } from './ProductBrand';
import { verifyGCPConnection } from '../../services/gcpConnection';
import type { GCPConnectionResult } from '../../types/gcpConnection';

interface ConnectionSetupPageProps {
  onBack: () => void;
  onEnterDemo: () => void;
  onEnterConnected: () => void;
}

export const ConnectionSetupPage: React.FC<ConnectionSetupPageProps> = ({ onBack, onEnterDemo, onEnterConnected }) => {
  const [showRequirements, setShowRequirements] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle');
  const [connectionResult, setConnectionResult] = useState<GCPConnectionResult | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const isFloci = connectionResult?.provider === 'floci-gcp';

  const checkConnection = async () => {
    setConnectionStatus('checking');
    setConnectionError(null);
    try {
      const result = await verifyGCPConnection();
      setConnectionResult(result);
      setConnectionStatus('connected');
    } catch (error) {
      setConnectionResult(null);
      setConnectionStatus('error');
      setConnectionError(error instanceof Error ? error.message : 'No fue posible verificar la conexión.');
    }
  };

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
          <article className="flex flex-col rounded-2xl border border-neutral-800 bg-neutral-950 px-6 pb-6 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
            <div className="flex items-start justify-between gap-4">
              <div className="cloud-module-icon grid h-10 w-10 place-items-center rounded-xl"><Cloud className="h-[22px] w-[22px] text-neutral-100" /></div>
              <span className={`rounded-full border px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider ${connectionStatus === 'connected' ? 'border-emerald-900/60 bg-emerald-950/30 text-emerald-300' : connectionStatus === 'error' ? 'border-red-900/60 bg-red-950/30 text-red-300' : 'border-sky-900/60 bg-sky-950/30 text-sky-300'}`}>
                {connectionStatus === 'connected' ? 'Conectado' : connectionStatus === 'error' ? 'Requiere atención' : 'Verificación disponible'}
              </span>
            </div>
            <h2 className="mt-6 pl-1 text-lg font-semibold text-white">Conectar Google Cloud</h2>
            <p className="mt-2 pl-1 text-xs leading-5 text-neutral-300">Utiliza Cloud Asset Inventory con ADC local o una identidad administrada en producción para consultar recursos reales.</p>
            <ul className="mt-6 space-y-3 pl-1 text-[11px] text-neutral-400">
              {['Proyecto de GCP con Cloud Asset API', 'Identidad con permisos mínimos de lectura', 'Autenticación administrada por el backend'].map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-400" /> {item}</li>)}
            </ul>
            <button
              onClick={() => void checkConnection()}
              disabled={connectionStatus === 'checking'}
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200 disabled:cursor-wait disabled:bg-neutral-800 disabled:text-neutral-500"
            >
              {connectionStatus === 'checking' ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : connectionStatus === 'connected' ? <RotateCw className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              {connectionStatus === 'checking' ? 'Consultando Google Cloud…' : connectionStatus === 'connected' ? 'Verificar nuevamente' : 'Verificar conexión real'}
            </button>
            <button onClick={() => setShowRequirements((shown) => !shown)} className="mt-3 inline-flex items-center justify-center gap-2 text-[10px] text-neutral-500 hover:text-white">
              {showRequirements ? 'Ocultar requisitos' : 'Revisar requisitos'} <ExternalLink className="h-3 w-3" />
            </button>

            {connectionStatus === 'error' && (
              <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-950 bg-red-950/10 p-3 text-[10px] leading-4 text-red-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                <span>{connectionError}</span>
              </div>
            )}

            {connectionResult && (
              <div className="mt-5 rounded-xl border border-emerald-950 bg-emerald-950/10 p-4" aria-live="polite">
                <p className="flex items-center gap-2 text-[10px] font-medium text-emerald-300"><Check className="h-3.5 w-3.5" /> {isFloci ? 'El laboratorio Floci respondió correctamente' : 'Cloud Asset Inventory respondió correctamente'}</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-[10px]">
                  <div><dt className="text-neutral-600">Proyecto</dt><dd className="mt-1 break-all font-mono text-neutral-300">{connectionResult.projectId}</dd></div>
                  <div><dt className="text-neutral-600">Recursos descubiertos</dt><dd className="mt-1 font-mono text-neutral-300">{connectionResult.discoveredAssets}{connectionResult.truncated ? '+' : ''}</dd></div>
                </dl>
                {connectionResult.sampleAssets.length > 0 && (
                  <div className="mt-4 border-t border-emerald-950/70 pt-3">
                    <p className="font-mono text-[8px] uppercase tracking-wider text-neutral-600">{isFloci ? 'Muestra del escenario local' : 'Muestra real del inventario'}</p>
                    <ul className="mt-2 space-y-2">
                      {connectionResult.sampleAssets.map((asset) => (
                        <li key={asset.name} className="min-w-0">
                          <p className="truncate text-[10px] text-neutral-300">{asset.displayName}</p>
                          <p className="truncate font-mono text-[8px] text-neutral-600">{asset.assetType} · {asset.location}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <button onClick={onEnterConnected} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-300 px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-200">
                  {isFloci ? 'Abrir laboratorio local' : 'Abrir inventario real'} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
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

        {showRequirements && (
          <section className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-6" aria-live="polite">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-neutral-800 bg-black"><KeyRound className="h-4 w-4 text-neutral-300" /></div>
              <div>
                <h2 className="text-sm font-semibold text-white">Qué necesitaremos para habilitar la conexión</h2>
                <p className="mt-1 text-xs leading-5 text-neutral-500">El backend verifica estos requisitos antes de abrir el espacio. Para pruebas sin nube también puede usar el laboratorio local Floci configurado por el equipo.</p>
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
