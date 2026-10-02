import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Database,
  Eye,
  FileSearch,
  KeyRound,
  LockKeyhole,
  Network,
  Server,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { ProductBrand } from './ProductBrand';

interface OnboardingPageProps {
  onBack: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

const steps = [
  {
    shortLabel: 'Inventario',
    eyebrow: 'DESCUBRIMIENTO DE RECURSOS',
    title: 'Cinder crea un inventario del proyecto que vas a evaluar.',
    description: 'Consulta Cloud Asset Inventory y organiza la configuración de Storage, Compute, firewalls e IAM en un solo espacio.',
    instruction: 'Selecciona un servicio del inventario para descubrir qué información utiliza Cinder.',
    points: [
      'Identifica el tipo, la región y el proyecto de cada recurso.',
      'Conserva el contexto necesario para comprobar controles de seguridad.',
      'Muestra exactamente qué alcance fue incluido en la evaluación.',
    ],
  },
  {
    shortLabel: 'Acceso',
    eyebrow: 'CONEXIÓN DE SÓLO LECTURA',
    title: 'La conexión consulta configuración, pero no puede modificarla.',
    description: 'Una identidad dedicada autoriza al backend de Cinder para leer el inventario. Las credenciales de Google Cloud nunca se envían al navegador.',
    instruction: 'Prueba una acción para comprobar si la identidad de Cinder puede ejecutarla.',
    points: [
      'Permite listar recursos y leer su configuración.',
      'No permite cambiar IAM, redes o políticas del proyecto.',
      'La autorización se puede retirar desde Google Cloud.',
    ],
  },
  {
    shortLabel: 'Hallazgos',
    eyebrow: 'EVIDENCIA PARA REVISIÓN',
    title: 'Cada riesgo explica qué ocurrió y dónde revisarlo.',
    description: 'Un hallazgo relaciona el recurso afectado con la regla incumplida, la evidencia observada y una recomendación que tu equipo debe validar.',
    instruction: 'Selecciona una sección del hallazgo para entender qué aporta durante la revisión.',
    points: [
      'Severidad asociada al impacto de la configuración.',
      'Evidencia técnica vinculada al recurso evaluado.',
      'Recomendación sin aplicar cambios automáticos.',
    ],
  },
];

interface TutorialPreviewProps {
  onInteract: () => void;
}

const InventoryPreview: React.FC<TutorialPreviewProps> = ({ onInteract }) => {
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const resources = [
    { icon: Database, service: 'Cloud Storage', detail: '2 buckets', explanation: 'Revisa ubicación, cifrado, acceso público y políticas de cada bucket.' },
    { icon: Server, service: 'Compute Engine', detail: '3 recursos', explanation: 'Registra instancias, discos, redes asociadas y opciones de protección.' },
    { icon: Network, service: 'Firewall', detail: '2 reglas', explanation: 'Compara rangos de origen, puertos expuestos y destinos de cada regla.' },
    { icon: KeyRound, service: 'IAM', detail: '1 identidad', explanation: 'Relaciona miembros, roles y alcance para detectar privilegios excesivos.' },
  ];
  const selected = resources.find((resource) => resource.service === selectedService);

  const selectService = (service: string) => {
    setSelectedService(service);
    onInteract();
  };

  return (
    <div className="onboarding-visual h-full rounded-2xl border border-neutral-800 bg-neutral-950 p-5 sm:p-7">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">Ejemplo de inventario</p>
          <p className="mt-1 text-sm font-medium text-white">cinder-security-lab</p>
        </div>
        <span className="rounded-md border border-neutral-800 bg-black px-2 py-1 font-mono text-[10px] text-neutral-400">8 recursos</span>
      </div>
      <div className="mt-3 grid gap-2">
        {resources.map(({ icon: Icon, service, detail }, index) => (
          <button
            type="button"
            key={service}
            onClick={() => selectService(service)}
            aria-pressed={selectedService === service}
            className={`onboarding-visual-row flex w-full items-center justify-between gap-4 rounded-xl border px-3 py-3 text-left transition-all ${selectedService === service ? 'border-sky-800 bg-sky-950/25' : 'border-transparent hover:border-neutral-800 hover:bg-black'}`}
            style={{ animationDelay: `${120 + index * 90}ms` }}
          >
            <div className="flex items-center gap-3">
              <div className={`grid h-8 w-8 place-items-center rounded-lg border bg-black ${selectedService === service ? 'border-sky-800' : 'border-neutral-800'}`}><Icon className={`h-3.5 w-3.5 ${selectedService === service ? 'text-sky-300' : 'text-neutral-400'}`} /></div>
              <div><p className="text-xs font-medium text-neutral-200">{service}</p><p className="mt-0.5 text-[10px] text-neutral-600">Selecciona para inspeccionar</p></div>
            </div>
            <span className="font-mono text-[10px] text-neutral-500">{detail}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className={`tutorial-feedback mt-3 flex min-h-14 items-start gap-2 rounded-lg border px-3 py-3 text-[10px] leading-4 ${selected ? 'border-sky-950 bg-sky-950/15 text-sky-200' : 'border-neutral-800 bg-black text-neutral-500'}`}>
        {selected ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
        <span>{selected ? <><strong className="font-medium text-white">{selected.service}:</strong> {selected.explanation}</> : 'Elige una fila para ver qué configuración se incorpora al análisis.'}</span>
      </div>
    </div>
  );
};

const AccessPreview: React.FC<TutorialPreviewProps> = ({ onInteract }) => {
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const actions = [
    { label: 'Listar recursos', allowed: true, detail: 'El rol de sólo lectura permite descubrir los recursos del proyecto.' },
    { label: 'Leer configuración', allowed: true, detail: 'Cinder puede consultar propiedades necesarias para evaluar controles.' },
    { label: 'Modificar IAM', allowed: false, detail: 'La identidad no tiene permisos para cambiar roles o miembros.' },
    { label: 'Cambiar firewall', allowed: false, detail: 'Cinder no puede editar reglas de red ni aplicar remediaciones.' },
  ];
  const selected = actions.find((action) => action.label === selectedAction);

  const testAction = (label: string) => {
    setSelectedAction(label);
    onInteract();
  };

  return (
    <div className="onboarding-visual flex h-full flex-col justify-center rounded-2xl border border-neutral-800 bg-neutral-950 p-5 sm:p-7">
      <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">Simulador de permisos</p>
      <div className="mt-5 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
        {[
          [LockKeyhole, 'Identidad', 'Service account'],
          [Eye, 'Permisos', 'Sólo lectura'],
          [Cloud, 'Alcance', 'Proyecto GCP'],
        ].map(([Icon, title, detail], index) => {
          const ItemIcon = Icon as typeof Eye;
          return (
            <React.Fragment key={title as string}>
              <div className="rounded-xl border border-neutral-800 bg-black p-3 text-center">
                <ItemIcon className="mx-auto h-4 w-4 text-neutral-300" />
                <p className="mt-2 text-[11px] font-medium text-white">{title as string}</p>
                <p className="mt-1 font-mono text-[8px] text-neutral-600">{detail as string}</p>
              </div>
              {index < 2 && <ArrowRight className="mx-auto h-3.5 w-3.5 rotate-90 text-neutral-700 sm:rotate-0" />}
            </React.Fragment>
          );
        })}
      </div>
      <p className="mt-6 text-[10px] font-medium text-neutral-400">¿Qué ocurriría si Cinder intenta esta acción?</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {actions.map((action) => (
          <button
            type="button"
            key={action.label}
            onClick={() => testAction(action.label)}
            aria-pressed={selectedAction === action.label}
            className={`rounded-xl border px-3 py-3 text-left text-[11px] transition-all ${selectedAction === action.label ? 'border-sky-800 bg-sky-950/25 text-white' : 'border-neutral-800 bg-black text-neutral-400 hover:border-neutral-600 hover:text-white'}`}
          >
            {action.label}
          </button>
        ))}
      </div>
      <div aria-live="polite" className={`tutorial-feedback mt-3 min-h-16 rounded-xl border p-3 ${!selected ? 'border-neutral-800 bg-black' : selected.allowed ? 'border-emerald-950 bg-emerald-950/10' : 'border-red-950 bg-red-950/10'}`}>
        {!selected ? (
          <p className="flex items-center gap-2 text-[10px] text-neutral-500"><Eye className="h-3.5 w-3.5" /> Selecciona una acción para probar el acceso.</p>
        ) : (
          <><p className={`flex items-center gap-2 font-mono text-[9px] uppercase ${selected.allowed ? 'text-emerald-400' : 'text-red-400'}`}>{selected.allowed ? <Check className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}{selected.allowed ? 'Permitido' : 'Bloqueado'}</p><p className="mt-2 text-[10px] leading-4 text-neutral-400">{selected.detail}</p></>
        )}
      </div>
    </div>
  );
};

const FindingPreview: React.FC<TutorialPreviewProps> = ({ onInteract }) => {
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const fields = [
    { label: 'Recurso', value: 'cinder-lab-public-data', explanation: 'Ubica exactamente dónde existe la configuración que requiere revisión.' },
    { label: 'Control', value: 'Acceso público restringido', explanation: 'Indica la regla de seguridad con la que se comparó la configuración.' },
    { label: 'Evidencia', value: 'member: allUsers', explanation: 'Conserva el valor observado que provocó el hallazgo para poder comprobarlo.' },
    { label: 'Recomendación', value: 'Retirar el binding público', explanation: 'Propone una acción para revisión humana; Cinder no la ejecuta automáticamente.' },
  ];
  const selected = fields.find((field) => field.label === selectedField);

  const inspectField = (label: string) => {
    setSelectedField(label);
    onInteract();
  };

  return (
    <div className="onboarding-visual h-full rounded-2xl border border-neutral-800 bg-neutral-950 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-red-950 bg-red-950/20"><TriangleAlert className="h-4 w-4 text-red-400" /></div>
          <div><p className="text-sm font-medium text-white">Bucket con acceso público</p><p className="mt-0.5 font-mono text-[9px] text-neutral-600">Hallazgo de ejemplo · Cloud Storage</p></div>
        </div>
        <span className="rounded-md border border-red-950 bg-red-950/20 px-2 py-1 font-mono text-[9px] text-red-400">CRÍTICO</span>
      </div>
      <p className="mt-4 text-[10px] text-neutral-500">Selecciona cada bloque para conocer su función.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {fields.map((field) => (
          <button
            type="button"
            key={field.label}
            onClick={() => inspectField(field.label)}
            aria-pressed={selectedField === field.label}
            className={`rounded-xl border p-3 text-left transition-all ${selectedField === field.label ? 'border-sky-800 bg-sky-950/25' : 'border-neutral-800 bg-black hover:border-neutral-600'}`}
          >
            <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-neutral-600">{field.label === 'Evidencia' && <FileSearch className="h-3.5 w-3.5" />}{field.label === 'Recomendación' && <ShieldCheck className="h-3.5 w-3.5" />}{field.label}</p>
            <p className={`mt-2 break-all text-[11px] ${field.label === 'Evidencia' ? 'font-mono text-amber-300' : 'text-neutral-300'}`}>{field.value}</p>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="tutorial-feedback mt-3 flex min-h-14 items-start gap-2 rounded-xl border border-neutral-800 bg-black p-3 text-[10px] leading-4 text-neutral-400">
        {selected ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" /> : <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-600" />}
        <span>{selected ? <><strong className="font-medium text-white">{selected.label}:</strong> {selected.explanation}</> : 'Elige un bloque del hallazgo para ver por qué aparece en la revisión.'}</span>
      </div>
    </div>
  );
};

const previews = [InventoryPreview, AccessPreview, FindingPreview];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onBack, onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState(() => steps.map(() => false));
  const step = steps[currentStep];
  const Preview = previews[currentStep];
  const hasInteracted = interactedSteps[currentStep];

  const markInteraction = () => {
    setInteractedSteps((completed) => completed.map((value, index) => index === currentStep ? true : value));
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <header className="flex h-16 items-center justify-between border-b border-neutral-900 px-5 sm:px-8">
        <ProductBrand compact />
        <button onClick={onSkip} className="text-xs text-neutral-500 transition-colors hover:text-white">Omitir onboarding</button>
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-8 pt-5 sm:px-8 sm:pt-7">
        <nav className="grid grid-cols-3 border-b border-neutral-900" aria-label="Pasos del onboarding">
          {steps.map((item, index) => {
            const isActive = index === currentStep;
            const isComplete = interactedSteps[index];
            return (
              <button
                key={item.shortLabel}
                onClick={() => setCurrentStep(index)}
                aria-current={isActive ? 'step' : undefined}
                className={`relative flex min-w-0 items-center gap-2 px-1 pb-3 text-left transition-colors sm:gap-3 sm:px-3 ${isActive ? 'text-white' : 'text-neutral-600 hover:text-neutral-300'}`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[9px] ${isComplete ? 'border-emerald-900 bg-emerald-950 text-emerald-400' : isActive ? 'border-neutral-600 bg-neutral-900' : 'border-neutral-800'}`}>
                  {isComplete ? <Check className="h-3 w-3" /> : `0${index + 1}`}
                </span>
                <span className="truncate text-[10px] font-medium sm:text-xs">{item.shortLabel}</span>
                {isActive && <span className="absolute inset-x-0 -bottom-px h-px bg-white" />}
              </button>
            );
          })}
        </nav>

        <section key={currentStep} className="onboarding-stage grid gap-8 py-8 md:grid-cols-[minmax(0,.88fr)_minmax(360px,1.12fr)] md:items-center md:gap-10 lg:min-h-[560px] lg:gap-16" aria-live="polite">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-600">Paso {currentStep + 1} de {steps.length} · {step.eyebrow}</p>
            <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">{step.title}</h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-neutral-400">{step.description}</p>
            <div className={`mt-6 flex items-start gap-3 rounded-xl border p-4 transition-colors ${hasInteracted ? 'border-emerald-950 bg-emerald-950/10' : 'border-neutral-800 bg-neutral-950'}`}>
              <span className={`tutorial-pulse mt-1 h-2 w-2 shrink-0 rounded-full ${hasInteracted ? 'bg-emerald-400' : 'bg-sky-400'}`} />
              <div><p className={`font-mono text-[9px] uppercase tracking-[0.16em] ${hasInteracted ? 'text-emerald-400' : 'text-sky-400'}`}>{hasInteracted ? 'Interacción completada' : 'Tu turno'}</p><p className="mt-1.5 text-xs leading-5 text-neutral-300">{hasInteracted ? 'Ya puedes continuar. También puedes seguir explorando este ejemplo.' : step.instruction}</p></div>
            </div>
            <ul className="mt-6 space-y-3 border-t border-neutral-900 pt-5">
              {step.points.map((point, index) => (
                <li key={point} className="flex gap-3 text-xs leading-5 text-neutral-400"><span className="mt-0.5 font-mono text-[9px] text-neutral-700">0{index + 1}</span><span>{point}</span></li>
              ))}
            </ul>
          </div>

          <Preview onInteract={markInteraction} />
        </section>

        <div className="flex items-center justify-between border-t border-neutral-900 pt-5">
          <button onClick={currentStep === 0 ? onBack : () => setCurrentStep((index) => index - 1)} className="inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> {currentStep === 0 ? 'Volver al inicio' : 'Paso anterior'}</button>
          <div className="flex items-center gap-4">
            <span className={`hidden text-[10px] sm:block ${hasInteracted ? 'text-emerald-500' : 'text-neutral-600'}`}>{hasInteracted ? 'Paso completado' : 'Realiza la interacción para continuar'}</span>
            <button
              disabled={!hasInteracted}
              onClick={currentStep === steps.length - 1 ? onComplete : () => setCurrentStep((index) => index + 1)}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:bg-neutral-900 disabled:text-neutral-600"
            >
              {currentStep === steps.length - 1 ? 'Elegir cómo comenzar' : 'Siguiente paso'} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
