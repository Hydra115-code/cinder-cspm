import React, { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Cloud, Eye, EyeOff, Info, LockKeyhole } from 'lucide-react';
import { ProductBrand } from './ProductBrand';

interface LoginPageProps {
  onBack: () => void;
  onContinue: (email: string) => void;
  onDemo: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBack, onContinue, onDemo }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setMessage('Escribe un correo válido para continuar.');
      return;
    }
    if (password.length < 8) {
      setMessage('La contraseña debe contener al menos 8 caracteres.');
      return;
    }
    onContinue(email.trim());
  };

  return (
    <div className="min-h-screen bg-black text-neutral-100 lg:grid lg:grid-cols-[.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden border-r border-neutral-900 bg-neutral-950 lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.1] [background-image:linear-gradient(rgba(255,255,255,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.18)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative"><ProductBrand /></div>
        <div className="relative max-w-md">
          <div className="mb-7 grid h-11 w-11 place-items-center rounded-xl border border-neutral-800 bg-black"><LockKeyhole className="h-5 w-5" /></div>
          <h1 className="text-4xl font-semibold tracking-[-0.04em] text-white">La seguridad de tu nube comienza con una identidad segura.</h1>
          <p className="mt-5 text-sm leading-6 text-neutral-400">La experiencia está preparada para separar la sesión del usuario y los permisos de lectura de Google Cloud.</p>
          <ul className="mt-8 space-y-3 text-xs text-neutral-400">
            {['Las credenciales de GCP nunca llegan al navegador', 'Acceso cloud separado de la cuenta del producto', 'Sesiones preparadas para OAuth/OIDC'].map((item) => (
              <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-400" /> {item}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-[10px] font-mono uppercase tracking-wider text-neutral-600">Cinder Identity Gateway</p>
      </aside>

      <main className="flex min-h-screen flex-col">
        <header className="flex h-16 items-center justify-between border-b border-neutral-900 px-5 sm:px-8 lg:justify-end">
          <div className="lg:hidden"><ProductBrand compact /></div>
          <button onClick={onBack} className="inline-flex items-center gap-2 text-xs text-neutral-400 hover:text-white lg:hidden"><ArrowLeft className="h-3.5 w-3.5" /> Volver</button>
          <p className="hidden text-xs text-neutral-500 lg:block">¿Aún no conoces Cinder? <button onClick={onDemo} className="font-medium text-white hover:underline">Explorar demo</button></p>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
          <div className="w-full max-w-sm">
            <button onClick={onBack} className="mb-10 hidden items-center gap-2 text-xs text-neutral-500 hover:text-white lg:inline-flex"><ArrowLeft className="h-3.5 w-3.5" /> Volver al sitio</button>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-600">Acceso a Cinder</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Bienvenido de nuevo</h2>
            <p className="mt-2 text-sm text-neutral-500">Ingresa a tu espacio de seguridad cloud.</p>

            <button
              type="button"
              onClick={() => setMessage('Google Workspace estará disponible al integrar OAuth/OIDC con el backend.')}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-xs font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-neutral-900"
            >
              <Cloud className="h-4 w-4" /> Continuar con Google Workspace
            </button>

            <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-neutral-900" /><span className="text-[10px] uppercase tracking-wider text-neutral-700">o con correo</span><div className="h-px flex-1 bg-neutral-900" /></div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <label className="block text-xs text-neutral-400">
                Correo de trabajo
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setMessage(null); }}
                  placeholder="nombre@empresa.com"
                  className="mt-2 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-sm text-white placeholder:text-neutral-700 focus:border-neutral-600 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-neutral-400">
                Contraseña
                <div className="relative mt-2">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => { setPassword(event.target.value); setMessage(null); }}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2.5 pr-10 text-sm text-white placeholder:text-neutral-700 focus:border-neutral-600 focus:outline-none"
                  />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-300">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {message && <p role="status" className="rounded-lg border border-amber-900/50 bg-amber-950/20 px-3 py-2 text-[11px] leading-5 text-amber-300">{message}</p>}

              <div className="flex justify-end"><button type="button" className="text-[11px] text-neutral-500 hover:text-white">¿Olvidaste tu contraseña?</button></div>
              <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200">Iniciar sesión <ArrowRight className="h-3.5 w-3.5" /></button>
            </form>

            <div className="mt-6 flex gap-2 rounded-lg border border-neutral-900 bg-neutral-950/60 p-3 text-[10px] leading-4 text-neutral-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>Durante esta fase, el acceso crea únicamente una sesión local de evaluación. La contraseña no se envía ni se almacena.</p>
            </div>
            <button onClick={onDemo} className="mt-5 w-full text-center text-xs text-neutral-500 hover:text-white">Continuar sin cuenta con la demostración</button>
          </div>
        </div>
      </main>
    </div>
  );
};
