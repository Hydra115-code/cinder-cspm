import React from 'react';
import {
  ArrowRight,
  Braces,
  Cloud,
  Eye,
  FileSearch,
  KeyRound,
  LockKeyhole,
  Menu,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ProductBrand } from './ProductBrand';
import { ScrollReveal } from '../common/ScrollReveal';

const CloudSecurityModel = React.lazy(() => import('./CloudSecurityModel').then((module) => ({
  default: module.CloudSecurityModel,
})));

interface LandingPageProps {
  onLogin: () => void;
  onTryDemo: () => void;
}

const capabilities = [
  ['Inventario con contexto', 'Cada recurso conserva proyecto, servicio, región y relaciones necesarias para revisar su exposición.'],
  ['Riesgo priorizado', 'La severidad conecta la configuración observada con su impacto, no con una métrica abstracta.'],
  ['Una vista para decidir', 'La regla, el valor detectado y la recomendación permanecen juntos para facilitar la revisión humana.'],
];

const workflow = [
  ['1', 'Conecta un proyecto de Google Cloud', 'Autoriza una identidad de solo lectura sobre el proyecto que deseas evaluar.'],
  ['2', 'Evalúa la configuración', 'Cinder normaliza el inventario y comprueba cada recurso contra controles de seguridad definidos.'],
  ['3', 'Decide con contexto', 'Consulta el recurso afectado, la regla incumplida, la severidad y la recomendación correspondiente.'],
];

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onTryDemo }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const heroRef = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!heroRef.current) return;

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const animatedElements = heroRef.current.querySelectorAll('[data-hero-animate]');
      if (reducedMotion) {
        gsap.set(animatedElements, { clearProps: 'all' });
        return;
      }

      const timeline = gsap.timeline({ defaults: { ease: 'power4.out' } });
      timeline
        .from('[data-hero-title]', { autoAlpha: 0, y: 46, duration: 0.95 })
        .from('[data-hero-model]', { autoAlpha: 0, x: 54, scale: 0.97, duration: 1.15, clearProps: 'opacity,visibility,transform' }, 0.12)
        .from('[data-hero-copy]', { autoAlpha: 0, y: 22, duration: 0.68 }, 0.34)
        .from('[data-hero-actions]', { autoAlpha: 0, y: 18, duration: 0.62 }, 0.46)
        .from('[data-hero-point]', { autoAlpha: 0, y: 10, duration: 0.48, stagger: 0.08 }, 0.58);
    },
    { scope: heroRef },
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-black text-neutral-100 selection:bg-white selection:text-black">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-xl">
        <div className="mx-auto grid h-16 w-full max-w-[84rem] grid-cols-[1fr_auto_1fr] items-center px-5 lg:px-8">
          <button className="justify-self-start" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Ir al inicio">
            <ProductBrand compact />
          </button>

          <nav className="hidden items-center gap-7 text-xs text-neutral-400 md:flex" aria-label="Navegación pública">
            <a href="#servicios" className="transition-colors hover:text-white">Producto</a>
            <a href="#como-funciona" className="transition-colors hover:text-white">Cómo funciona</a>
            <a href="#seguridad" className="transition-colors hover:text-white">Seguridad</a>
          </nav>

          <div className="hidden items-center gap-2 justify-self-end md:flex">
            <button onClick={onLogin} className="rounded-lg px-4 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/5 hover:text-white">
              Iniciar sesión
            </button>
            <button onClick={onTryDemo} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-neutral-200">
              Explorar demo <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            className="col-start-3 justify-self-end rounded-lg border border-neutral-800 p-2 text-neutral-300 md:hidden"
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
        <section className="flex min-h-screen items-center bg-black pb-16 pt-24 sm:pt-28">
          <div ref={heroRef} className="mx-auto w-full max-w-[84rem] px-5 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center xl:gap-16">
              <div className="lg:col-span-7">
                <h1 data-hero-animate data-hero-title className="text-balance text-5xl font-semibold leading-[0.98] tracking-[-0.022em] text-white [word-spacing:0.03em] sm:text-6xl lg:text-[3.65rem] xl:text-[4.25rem]">
                  <span className="block"><span className="gcp-spectrum-text">Tu nube</span> cambia.</span>
                  <span className="mt-1 block text-balance">Tu postura de seguridad también.</span>
                </h1>
                <p data-hero-animate data-hero-copy className="mt-6 max-w-lg text-pretty text-sm leading-[1.65] text-neutral-400">
                  Cinder convierte la configuración de Google Cloud en evidencia clara: qué está expuesto, por qué importa y qué debe revisarse primero.
                </p>
                <div data-hero-animate data-hero-actions className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <button onClick={onTryDemo} className="group inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-neutral-200">
                    Explorar demo
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                  <a href="#como-funciona" className="inline-flex items-center justify-center rounded-lg border border-neutral-800 px-5 py-3 text-sm font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:text-white">
                    Cómo funciona
                  </a>
                </div>

                <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-xs font-medium text-neutral-300">
                  {['Acceso de solo lectura', 'No modifica recursos', 'Demo sin credenciales'].map((item) => (
                    <li key={item} data-hero-animate data-hero-point className="flex items-center gap-2.5">
                      <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-sky-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div data-hero-animate data-hero-model className="min-w-0 lg:col-span-5 lg:-translate-y-12 xl:-translate-y-14">
                <React.Suspense fallback={<div className="h-[390px] sm:h-[470px] lg:h-[560px]" aria-label="Cargando modelo de seguridad" />}>
                  <CloudSecurityModel />
                </React.Suspense>
              </div>
            </div>
          </div>
        </section>

        <section id="servicios" className="scroll-mt-20 border-y border-neutral-900 bg-[#07090c] px-5 py-24 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:gap-16">
            <ScrollReveal>
              <p className="text-sm font-medium text-sky-300">Lo que ves en Cinder</p>
              <h2 className="mt-4 max-w-lg text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">Un hallazgo explica el riesgo completo.</h2>
              <p className="mt-5 max-w-lg text-pretty text-sm leading-6 text-neutral-300">Del recurso afectado a la recomendación, la evidencia permanece en una sola vista para que el equipo pueda comprobarla antes de actuar.</p>
              <ol className="mt-10 border-t border-white/10">
                {capabilities.map(([title, description], index) => (
                  <li key={title} className="grid grid-cols-[32px_1fr] gap-4 border-b border-white/10 py-5">
                    <span className="text-sm text-sky-400">{index + 1}</span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{title}</h3>
                      <p className="mt-2 text-pretty text-xs leading-5 text-neutral-300">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </ScrollReveal>

            <ScrollReveal delay={100}>
              <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b0e13] shadow-[0_30px_90px_rgba(0,0,0,.45)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3">
                    <Cloud className="h-3.5 w-3.5 text-neutral-400" />
                    <span className="text-xs font-medium text-neutral-200">cinder-security-lab</span>
                  </div>
                  <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[10px] font-semibold text-red-300">CRÍTICO</span>
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex items-start gap-4">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-red-500/20 bg-red-500/10"><TriangleAlert className="h-5 w-5 text-red-300" /></div>
                    <div className="min-w-0">
                      <p className="text-xs text-neutral-300">Cloud Storage · CIS GCP 5.1</p>
                      <h3 className="mt-2 text-balance text-xl font-semibold tracking-[-0.02em] text-white">Bucket con lectura pública para allUsers</h3>
                    </div>
                  </div>

                  <dl className="mt-7 grid gap-5 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-medium text-neutral-400">Recurso afectado</dt>
                      <dd className="mt-1 break-all font-mono text-xs text-neutral-200">gs://cinder-lab-public-data</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-neutral-400">Regla incumplida</dt>
                      <dd className="mt-1 font-mono text-xs text-neutral-200">GCP-STORAGE-002</dd>
                    </div>
                  </dl>

                  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.025] p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-neutral-300"><Braces className="h-4 w-4 text-sky-300" /> Valor observado</div>
                    <code className="mt-3 block font-mono text-xs text-neutral-300">member: allUsers · role: roles/storage.objectViewer</code>
                  </div>

                  <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-medium text-neutral-400">Recomendación</p>
                      <p className="mt-1 text-xs text-neutral-200">Retirar el binding público para <code className="font-mono">allUsers</code>.</p>
                    </div>
                    <button onClick={onTryDemo} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/5">Ver en la demo <ArrowRight className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </article>
            </ScrollReveal>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-20 px-5 py-24 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[.8fr_1.2fr] lg:items-start lg:gap-16">
            <ScrollReveal className="lg:sticky lg:top-28">
              <p className="text-sm font-medium text-sky-300">Cómo funciona</p>
              <h2 className="mt-4 max-w-lg text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">De tu inventario cloud a una decisión informada.</h2>
              <p className="mt-5 max-w-md text-pretty text-sm leading-6 text-neutral-300">Cinder observa la configuración, contrasta controles y conserva la evidencia que una persona necesita para decidir qué corregir primero.</p>
            </ScrollReveal>
            <div className="border-t border-white/15">
              {workflow.map(([number, title, description], index) => (
                <ScrollReveal key={number} delay={index * 90} threshold={0.2} className="grid gap-5 border-b border-white/15 py-8 sm:grid-cols-[72px_1fr] sm:py-10 lg:min-h-[164px]">
                  <span className="text-4xl font-light tracking-[-0.04em] text-sky-400/80">{number}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{title}</h3>
                    <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-neutral-300">{description}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section id="seguridad" className="scroll-mt-20 border-y border-white/10 bg-[#06080b] px-5 py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ScrollReveal className="grid gap-14 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
              <div>
                <p className="text-sm font-medium text-sky-300">Alcance de la conexión</p>
                <h2 className="mt-4 max-w-lg text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">Permiso para observar, nunca para cambiar.</h2>
                <p className="mt-5 max-w-lg text-pretty text-sm leading-6 text-neutral-300">La integración está diseñada para consultar inventario y configuración. No solicita permisos de escritura sobre IAM, redes ni recursos.</p>

                <div className="mt-9 rounded-2xl border border-white/10 bg-black/40 p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-lg border border-sky-400/20 bg-sky-400/10"><KeyRound className="h-4 w-4 text-sky-300" /></div>
                    <div>
                      <p className="text-xs text-neutral-400">Rol previsto en Google Cloud</p>
                      <code className="mt-1 block font-mono text-sm text-white">roles/cloudasset.viewer</code>
                    </div>
                  </div>
                  <p className="mt-4 text-pretty text-xs leading-5 text-neutral-400">Permite consultar metadatos de Cloud Asset Inventory. La autorización puede retirarse desde Google Cloud.</p>
                </div>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {[
                  [Eye, 'Consulta acotada', 'La identidad asignada puede listar recursos y leer su configuración, sin ejecutar cambios.'],
                  [LockKeyhole, 'Credenciales fuera del navegador', 'La autenticación se gestiona en el backend; ninguna llave privada se incorpora a la interfaz.'],
                  [FileSearch, 'Registro auditable', 'Cada hallazgo conserva el recurso, la regla, el valor observado y una recomendación concreta.'],
                  [ShieldCheck, 'Decisión humana', 'Cinder prioriza y explica. Aplicar una corrección siempre permanece bajo control del equipo.'],
                ].map(([Icon, title, text]) => {
                  const SecurityIcon = Icon as typeof Eye;
                  return (
                    <div key={title as string} className="grid gap-5 py-6 sm:grid-cols-[48px_1fr] sm:py-7">
                      <div className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.035]">
                        <SecurityIcon className="h-5 w-5 text-sky-300" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">{title as string}</h3>
                        <p className="mt-2 max-w-xl text-pretty text-sm leading-6 text-neutral-300">{text as string}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollReveal>
          </div>
        </section>

        <section className="overflow-hidden px-5 py-24 lg:px-8">
          <ScrollReveal className="relative mx-auto grid max-w-7xl overflow-hidden rounded-3xl border border-sky-400/15 bg-[#0a1019] px-7 py-12 sm:px-12 lg:grid-cols-[1fr_.75fr] lg:items-center lg:px-16 lg:py-16">
            <div className="relative z-10">
              <h2 className="max-w-2xl text-balance text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">Conoce tu postura antes de que se convierta en un incidente.</h2>
              <p className="mt-5 max-w-xl text-pretty text-sm leading-6 text-neutral-300">Explora recursos, controles y hallazgos representativos en un entorno controlado. No necesitas conectar una cuenta de Google Cloud.</p>
              <button onClick={onTryDemo} className="group mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-neutral-200">
                Explorar demo <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            <div aria-hidden="true" className="relative mt-10 h-56 overflow-hidden lg:mt-0 lg:h-64">
              <React.Suspense fallback={<div className="h-full" />}>
                <CloudSecurityModel variant="core" />
              </React.Suspense>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-neutral-900 px-5 py-12 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1.3fr_.7fr_.7fr]">
            <div>
              <ProductBrand compact />
              <p className="mt-4 max-w-sm text-pretty text-xs leading-5 text-neutral-400">Seguridad cloud con contexto, evidencia verificable y control humano.</p>
            </div>
            <nav aria-label="Producto" className="flex flex-col items-start gap-3 text-xs text-neutral-300">
              <p className="font-semibold text-neutral-200">Producto</p>
              <a href="#servicios" className="hover:text-white">Hallazgos</a>
              <a href="#como-funciona" className="hover:text-white">Cómo funciona</a>
              <a href="#seguridad" className="hover:text-white">Seguridad</a>
              <button onClick={onLogin} className="hover:text-white">Iniciar sesión</button>
            </nav>
            <nav aria-label="Información legal" className="flex flex-col items-start gap-3 text-xs text-neutral-300">
              <p className="font-semibold text-neutral-200">Información</p>
              <a href="#privacidad" className="hover:text-white">Privacidad</a>
              <a href="#terminos" className="hover:text-white">Términos de la demo</a>
            </nav>
          </div>

          <div className="grid gap-6 py-8 text-[11px] leading-5 text-neutral-400 md:grid-cols-2">
            <p id="privacidad"><span className="font-semibold text-neutral-300">Privacidad.</span> La demo utiliza datos simulados y no solicita credenciales ni acceso a una cuenta real.</p>
            <p id="terminos"><span className="font-semibold text-neutral-300">Términos de la demo.</span> El entorno es demostrativo; toda recomendación debe validarse antes de aplicarse.</p>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 pt-6 text-[11px] text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Cinder.</p>
            <p>Google Cloud es una marca de Google LLC.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
