import React from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { ProductBrand } from './ProductBrand';

const CloudSecurityModel = React.lazy(() => import('./CloudSecurityModel').then((module) => ({
  default: module.CloudSecurityModel,
})));

interface LoginPageProps {
  onBack: () => void;
  onContinue: (email: string) => void;
  onDemo: () => void;
}

const GoogleLogo: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
    <path fill="#4285F4" d="M21.6 12.23c0-.74-.07-1.45-.19-2.14H12v4.05h5.38a4.6 4.6 0 0 1-2 3.02v2.63h3.24c1.9-1.75 2.98-4.33 2.98-7.56Z" />
    <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.43l-3.24-2.63c-.9.6-2.05.96-3.38.96-2.6 0-4.81-1.76-5.6-4.13H3.05v2.7A10 10 0 0 0 12 22Z" />
    <path fill="#FBBC05" d="M6.4 13.77A6 6 0 0 1 6.09 12c0-.61.1-1.2.3-1.77v-2.7H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.47l3.34-2.7Z" />
    <path fill="#EA4335" d="M12 6.1c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.94 5.53l3.34 2.7C7.2 7.86 9.4 6.1 12 6.1Z" />
  </svg>
);

export const LoginPage: React.FC<LoginPageProps> = ({ onBack, onDemo }) => {
  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <header className="h-16 border-b border-neutral-900">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 sm:px-8">
          <ProductBrand compact />
          <button onClick={onBack} className="inline-flex items-center gap-2 text-xs text-neutral-300 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Volver al sitio</button>
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1.08fr_.92fr] lg:items-stretch lg:py-10">
        <section className="relative hidden min-h-[560px] overflow-hidden rounded-3xl border border-sky-400/15 bg-[#080d15] p-10 lg:flex lg:flex-col">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(56,189,248,.11),transparent_48%)]" />
          <div className="relative z-10 max-w-md">
            <p className="text-sm font-medium text-sky-300">Acceso a Cinder</p>
            <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-0.03em] text-white">La seguridad de tu nube comienza con una identidad segura.</h1>
            <p className="mt-5 text-pretty text-sm leading-6 text-neutral-300">La cuenta del producto y los permisos de lectura de Google Cloud permanecen separados.</p>
          </div>

          <div className="relative z-0 my-auto h-72">
            <React.Suspense fallback={<div className="h-full" />}>
              <CloudSecurityModel variant="core" />
            </React.Suspense>
          </div>

          <ul className="relative z-10 grid gap-3 text-xs text-neutral-300 sm:grid-cols-2">
            {['Credenciales fuera del navegador', 'Cambios siempre bajo control humano'].map((item) => (
              <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-sky-300" /> {item}</li>
            ))}
          </ul>
        </section>

        <section className="flex items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <p className="text-sm font-medium text-sky-300">Tu espacio de seguridad</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.025em] text-white">Comienza con la demo</h2>
            <p className="mt-3 text-pretty text-sm leading-6 text-neutral-300">Explora el producto con datos controlados. No necesitas crear una cuenta ni conectar Google Cloud.</p>

            <button onClick={onDemo} className="group mt-8 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-black transition-colors hover:bg-neutral-200">
              Explorar demo sin cuenta <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <div className="my-7 flex items-center gap-3"><div className="h-px flex-1 bg-neutral-900" /><span className="text-[11px] text-neutral-500">Acceso para equipos</span><div className="h-px flex-1 bg-neutral-900" /></div>

            <button type="button" disabled className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-4 py-3 text-xs font-medium text-neutral-400">
              <GoogleLogo /> Continuar con Google · Próximamente
            </button>
            <p className="mt-4 text-pretty text-center text-[11px] leading-5 text-neutral-500">El acceso autenticado se habilitará cuando la integración de identidad esté disponible.</p>
          </div>
        </section>
      </main>
    </div>
  );
};
