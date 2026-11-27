import React from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { ProductBrand } from './ProductBrand';
import { renderGoogleSignInButton } from '../../services/authSession';

const CloudSecurityModel = React.lazy(() => import('./CloudSecurityModel').then((module) => ({
  default: module.CloudSecurityModel,
})));

interface LoginPageProps {
  onBack: () => void;
  onContinue: (email: string) => void;
  onDemo: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBack, onContinue, onDemo }) => {
  const googleButton = React.useRef<HTMLDivElement>(null);
  const [authenticationError, setAuthenticationError] = React.useState<string | null>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';

  React.useEffect(() => {
    if (!googleClientId || !googleButton.current) return;
    void renderGoogleSignInButton(
      googleButton.current,
      googleClientId,
      ({ email }) => onContinue(email),
      setAuthenticationError,
    );
  }, [googleClientId, onContinue]);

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

            {googleClientId ? (
              <div ref={googleButton} className="flex min-h-11 w-full items-center justify-center overflow-hidden rounded-lg" aria-label="Continuar con Google" />
            ) : (
              <div className="flex w-full items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950 px-4 py-3 text-xs text-neutral-500">
                Inicio con Google no configurado
              </div>
            )}
            {authenticationError && <p role="alert" className="mt-4 text-pretty text-center text-[11px] leading-5 text-red-300">{authenticationError}</p>}
            <p className="mt-4 text-pretty text-center text-[11px] leading-5 text-neutral-500">Cinder utiliza el token únicamente durante esta sesión y el backend valida su firma antes de permitir acceso.</p>
          </div>
        </section>
      </main>
    </div>
  );
};
