import React from 'react';
import {
  ArrowRight,
  BellRing,
  Cloud,
  Eye,
  FileCheck2,
  Layers3,
  Menu,
  ScanSearch,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { ProductBrand } from './ProductBrand';
import { ScrollReveal } from '../common/ScrollReveal';

interface LandingPageProps {
  onLogin: () => void;
  onTryDemo: () => void;
}

const services = [
  {
    icon: Layers3,
    eyebrow: 'VISIBILIDAD',
    title: 'Inventario cloud unificado',
    description: 'Descubre recursos de Storage, Compute, IAM y red desde una sola vista operativa.',
  },
  {
    icon: ScanSearch,
    eyebrow: 'DETECCIÓN',
    title: 'Configuraciones de riesgo',
    description: 'Prioriza exposición pública, permisos excesivos y controles de cifrado pendientes.',
  },
  {
    icon: FileCheck2,
    eyebrow: 'CUMPLIMIENTO',
    title: 'Controles verificables',
    description: 'Relaciona evidencia técnica con controles CIS para entender por qué algo incumple.',
  },
  {
    icon: BellRing,
    eyebrow: 'RESPUESTA',
    title: 'Hallazgos accionables',
    description: 'Convierte señales en contexto, severidad y recomendaciones de remediación revisables.',
  },
];

const workflow = [
  ['01', 'Conecta un proyecto de Google Cloud', 'Autoriza una identidad de sólo lectura sobre el proyecto que deseas evaluar.'],
  ['02', 'Evalúa la configuración', 'Cinder normaliza el inventario y comprueba cada recurso contra controles de seguridad definidos.'],
  ['03', 'Revisa hallazgos y evidencia', 'Consulta el recurso afectado, la regla incumplida, la severidad y la recomendación correspondiente.'],
];

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onTryDemo }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-black text-neutral-100 selection:bg-white selection:text-black">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Ir al inicio">
            <ProductBrand compact />
          </button>

          <nav className="hidden items-center gap-7 text-xs text-neutral-400 md:flex" aria-label="Navegación pública">
            <a href="#servicios" className="transition-colors hover:text-white">Producto</a>
            <a href="#como-funciona" className="transition-colors hover:text-white">Cómo funciona</a>
            <a href="#seguridad" className="transition-colors hover:text-white">Seguridad</a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <button onClick={onLogin} className="rounded-lg px-4 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/5 hover:text-white">
              Iniciar sesión
            </button>
            <button onClick={onTryDemo} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-neutral-200">
              Explorar demo <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            className="rounded-lg border border-neutral-800 p-2 text-neutral-300 md:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="border-t border-neutral-900 bg-black px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-sm">
              <a onClick={() => setMobileMenuOpen(false)} href="#servicios" className="rounded-lg px-3 py-2 text-neutral-300 hover:bg-neutral-900">Producto</a>
              <a onClick={() => setMobileMenuOpen(false)} href="#como-funciona" className="rounded-lg px-3 py-2 text-neutral-300 hover:bg-neutral-900">Cómo funciona</a>
              <a onClick={() => setMobileMenuOpen(false)} href="#seguridad" className="rounded-lg px-3 py-2 text-neutral-300 hover:bg-neutral-900">Seguridad</a>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-neutral-900 pt-4">
                <button onClick={onLogin} className="rounded-lg border border-neutral-800 px-3 py-2.5 text-xs">Iniciar sesión</button>
                <button onClick={onTryDemo} className="rounded-lg bg-white px-3 py-2.5 text-xs font-semibold text-black">Explorar demo</button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        <section className="flex min-h-[90vh] items-center bg-black px-5 pb-16 pt-28 sm:pt-32 lg:px-8">
          <ScrollReveal className="mx-auto w-full max-w-7xl" threshold={0.05}>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-500">
              Cloud Security Posture Management · Google Cloud
            </p>

            <div className="mt-7 grid gap-10 lg:grid-cols-12 lg:items-end">
              <h1 className="text-balance text-5xl font-semibold tracking-[-0.055em] text-white sm:text-6xl lg:col-span-8 lg:text-7xl xl:text-8xl">
                <span className="gcp-spectrum-text">Tu nube</span> cambia. Tu postura de seguridad también.
              </h1>

              <div className="lg:col-span-4 lg:pb-2">
                <p className="max-w-md text-sm leading-7 text-neutral-400">
                  Cinder convierte la configuración de Google Cloud en evidencia clara: qué está expuesto, por qué importa y qué debe revisarse primero.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                  <button onClick={onTryDemo} className="group inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-neutral-200">
                    Explorar Cinder
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                  <a href="#como-funciona" className="inline-flex items-center justify-center rounded-lg border border-neutral-800 px-5 py-3 text-sm font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:text-white">
                    Cómo funciona
                  </a>
                </div>
              </div>
            </div>

            <ul className="mt-14 flex flex-wrap gap-x-8 gap-y-3 text-[11px] text-neutral-500 lg:mt-18">
              {['Acceso de sólo lectura', 'No modifica recursos', 'Demo sin credenciales'].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </ScrollReveal>
        </section>

        <section id="servicios" className="scroll-mt-20 border-y border-neutral-900 bg-neutral-950/40 px-5 py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal className="max-w-2xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Capacidades del producto</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">De recursos dispersos a decisiones concretas.</h2>
              <p className="mt-4 text-sm leading-6 text-neutral-400">Una experiencia diseñada para que seguridad, infraestructura y cumplimiento compartan el mismo contexto.</p>
            </ScrollReveal>
            <ScrollReveal className="mt-12" delay={100}>
              <div className="grid gap-px overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-800 sm:grid-cols-2 lg:grid-cols-4">
                {services.map(({ icon: Icon, eyebrow, title, description }) => (
                  <article key={title} className="bg-black p-6 transition-colors hover:bg-neutral-950">
                    <div className="grid h-9 w-9 place-items-center rounded-lg border border-neutral-800 bg-neutral-950"><Icon className="h-4 w-4 text-neutral-300" /></div>
                    <p className="mt-8 font-mono text-[9px] tracking-[0.18em] text-neutral-600">{eyebrow}</p>
                    <h3 className="mt-2 text-sm font-semibold text-white">{title}</h3>
                    <p className="mt-3 text-xs leading-5 text-neutral-500">{description}</p>
                  </article>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-20 px-5 py-24 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
            <ScrollReveal className="lg:sticky lg:top-28">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Proceso de evaluación</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">De la conexión de Google Cloud a un hallazgo verificable.</h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-neutral-400">Cinder consulta recursos con permisos de lectura, evalúa su configuración y presenta evidencia para revisión humana.</p>
            </ScrollReveal>
            <div className="divide-y divide-neutral-900 border-y border-neutral-900">
              {workflow.map(([number, title, description], index) => (
                <ScrollReveal key={number} delay={index * 90} threshold={0.2} className="grid gap-4 py-8 sm:grid-cols-[72px_1fr]">
                  <span className="font-mono text-xs text-neutral-600">{number}</span>
                  <div>
                    <h3 className="text-base font-medium text-white">{title}</h3>
                    <p className="mt-2 max-w-xl text-xs leading-6 text-neutral-500">{description}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section id="seguridad" className="scroll-mt-20 px-5 pb-24 lg:px-8">
          <ScrollReveal className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
            <div className="grid lg:grid-cols-2">
              <div className="p-8 sm:p-10">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">Modelo de acceso</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Consulta la infraestructura sin permisos de escritura.</h2>
                <p className="mt-4 text-sm leading-6 text-neutral-400">Cinder descubre y evalúa configuraciones. No cambia políticas IAM, redes, recursos ni controles de seguridad del proyecto auditado.</p>
              </div>
              <div className="grid gap-px bg-neutral-800 sm:grid-cols-2">
                {[
                  [Eye, 'Sólo lectura', 'Permisos mínimos para descubrir y evaluar configuración.'],
                  [Cloud, 'Identidad administrada', 'Sin llaves privadas embebidas en el navegador.'],
                  [Zap, 'Evidencia trazable', 'Cada hallazgo conserva recurso, regla y contexto.'],
                  [ShieldCheck, 'Control humano', 'Las recomendaciones requieren revisión antes de actuar.'],
                ].map(([Icon, title, text]) => {
                  const SecurityIcon = Icon as typeof Eye;
                  return (
                    <div key={title as string} className="bg-black p-7">
                      <SecurityIcon className="h-4 w-4 text-neutral-400" />
                      <h3 className="mt-5 text-sm font-medium text-white">{title as string}</h3>
                      <p className="mt-2 text-xs leading-5 text-neutral-500">{text as string}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </section>

        <section className="border-t border-neutral-900 px-5 py-24 text-center lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Conoce tu postura antes de que se convierta en incidente.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-neutral-500">Recorre el onboarding y explora el producto con un entorno controlado. No necesitas conectar una cuenta de Google Cloud.</p>
            <button onClick={onTryDemo} className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-neutral-200">
              Iniciar recorrido <ArrowRight className="h-4 w-4" />
            </button>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-neutral-900 px-5 py-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-[11px] text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
          <ProductBrand compact />
          <p>© 2026 Cinder · Seguridad cloud con contexto.</p>
          <div className="flex gap-5"><a href="#seguridad" className="hover:text-neutral-300">Seguridad</a><a href="#servicios" className="hover:text-neutral-300">Producto</a></div>
        </div>
      </footer>
    </div>
  );
};
