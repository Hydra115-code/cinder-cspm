import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Copy, 
  Check, 
  Terminal, 
  FileCode2, 
  AlertTriangle
} from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export const FindingDetailDrawer: React.FC = () => {
  const { selectedFinding, setSelectedFindingId, showToast } = useCSPM();
  const [recipeTab, setRecipeTab] = useState<'gcloud' | 'terraform'>('gcloud');
  const [hasCopiedPayload, setHasCopiedPayload] = useState(false);
  const [hasCopiedRecipe, setHasCopiedRecipe] = useState(false);

  const backdropRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useGSAP(
    () => {
      if (selectedFinding && drawerRef.current && backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power2.out' }
        );
        gsap.fromTo(
          drawerRef.current,
          { x: '100%' },
          { x: '0%', duration: 0.35, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [selectedFinding?.id] }
  );

  useEffect(() => {
    if (!selectedFinding) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedFindingId(null);
    };

    window.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [selectedFinding, setSelectedFindingId]);

  if (!selectedFinding) return null;

  const handleClose = () => {
    if (drawerRef.current && backdropRef.current) {
      gsap.to(drawerRef.current, {
        x: '100%',
        duration: 0.25,
        ease: 'power3.in',
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.25,
        ease: 'power2.in',
        onComplete: () => setSelectedFindingId(null),
      });
    } else {
      setSelectedFindingId(null);
    }
  };

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(selectedFinding.rawJsonContext);
    setHasCopiedPayload(true);
    showToast('Evidencia copiada al portapapeles', 'info');
    setTimeout(() => setHasCopiedPayload(false), 2000);
  };

  const handleCopyRecipe = () => {
    const text = recipeTab === 'gcloud' 
      ? selectedFinding.remediationRecipes.gcloudCli 
      : selectedFinding.remediationRecipes.terraformHcl;
    navigator.clipboard.writeText(text);
    setHasCopiedRecipe(true);
    showToast('Recomendación copiada al portapapeles', 'info');
    setTimeout(() => setHasCopiedRecipe(false), 2000);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={handleClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
      />

      {/* Drawer */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Detalle del hallazgo"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-black border-l border-neutral-800 shadow-2xl flex flex-col text-xs text-neutral-300"
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-neutral-800 flex items-center justify-between bg-[#0a0a0a]">
          <div className="flex items-center gap-2">
            {selectedFinding.severity === 'CRITICAL' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-900 text-red-400 border border-neutral-800">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                CRÍTICA
              </span>
            )}
            {selectedFinding.severity === 'HIGH' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-900 text-amber-400 border border-neutral-800">
                ALTA
              </span>
            )}
            {selectedFinding.severity === 'MEDIUM' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-900 text-neutral-300 border border-neutral-800">
                MEDIA
              </span>
            )}
            {selectedFinding.severity === 'LOW' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-900 text-neutral-400 border border-neutral-800">
                BAJA
              </span>
            )}

            <span className="font-mono text-neutral-400 font-semibold">
              {selectedFinding.ruleId}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              ref={closeButtonRef}
              onClick={handleClose}
              aria-label="Cerrar detalle del hallazgo"
              className="p-1.5 text-neutral-400 hover:text-white rounded hover:bg-neutral-900 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body - Scrollable */}
        <div className="flex-1 p-5 space-y-5 overflow-y-auto bg-black">
          {/* Title */}
          <div>
            <h2 className="text-base font-bold text-white leading-snug">
              {selectedFinding.title}
            </h2>
            <div className="text-[11px] font-mono text-neutral-400 mt-1 truncate" title={selectedFinding.targetResource}>
              Recurso: {selectedFinding.targetResource}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#0a0a0a] border border-neutral-800">
            <div>
              <div className="text-[10px] uppercase font-mono text-neutral-500">PROYECTO GCP</div>
              <div className="text-neutral-200 font-mono text-[11px] truncate mt-0.5">
                {selectedFinding.project}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono text-neutral-500">RESPONSABLE</div>
              <div className="text-neutral-200 font-mono text-[11px] truncate mt-0.5">
                {selectedFinding.assignedLead}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono text-neutral-500">CONTROL</div>
              <div className="text-neutral-300 font-mono text-[11px] truncate mt-0.5">
                {selectedFinding.complianceTag}
              </div>
            </div>
          </div>

          {/* Description & Threat Vector */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              Descripción y vector de riesgo
            </div>
            <p className="text-neutral-300 leading-relaxed bg-[#0a0a0a] p-3 rounded-lg border border-neutral-800">
              {selectedFinding.description}
            </p>
            <div className="p-2.5 rounded-lg bg-neutral-950 border border-red-900/40 text-neutral-300 text-[11px] flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <div>
                <strong className="text-red-400 font-semibold">Vector de Riesgo:</strong>{' '}
                {selectedFinding.threatVector}
              </div>
            </div>
          </div>

          {/* Raw Security Context (IAM Policy JSON) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                Evidencia técnica (JSON)
              </span>
              <button
                onClick={handleCopyPayload}
                className="flex items-center gap-1 text-[11px] text-neutral-300 hover:text-white transition-colors font-mono"
              >
                {hasCopiedPayload ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{hasCopiedPayload ? 'Copiado' : 'Copiar evidencia'}</span>
              </button>
            </div>

            <pre className="p-3 rounded-lg bg-[#0a0a0a] border border-neutral-800 text-[11px] font-mono text-neutral-200 overflow-x-auto">
              {selectedFinding.rawJsonContext}
            </pre>
          </div>

          {/* Remediation Recipes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                Recomendaciones de remediación
              </span>
              <div className="flex items-center gap-1 bg-[#0a0a0a] p-0.5 rounded border border-neutral-800">
                <button
                  onClick={() => setRecipeTab('gcloud')}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                    recipeTab === 'gcloud' ? 'bg-neutral-800 text-white font-medium' : 'text-neutral-400'
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  gcloud CLI
                </button>
                <button
                  onClick={() => setRecipeTab('terraform')}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                    recipeTab === 'terraform' ? 'bg-neutral-800 text-white font-medium' : 'text-neutral-400'
                  }`}
                >
                  <FileCode2 className="w-3 h-3" />
                  Terraform HCL
                </button>
              </div>
            </div>

            <div className="relative">
              <pre className="p-3 rounded-lg bg-[#0a0a0a] border border-neutral-800 text-[11px] font-mono text-neutral-200 overflow-x-auto whitespace-pre-wrap">
                {recipeTab === 'gcloud'
                  ? selectedFinding.remediationRecipes.gcloudCli
                  : selectedFinding.remediationRecipes.terraformHcl}
              </pre>
              <button
                onClick={handleCopyRecipe}
                title="Copiar recomendación"
                className="absolute top-2 right-2 p-1.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white transition-colors"
              >
                {hasCopiedRecipe ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-[11px] text-neutral-500 font-mono">
              {selectedFinding.remediationRecipes.explanation}
            </p>
          </div>

          {/* Read-only contract */}
          <div className="pt-2 p-3 rounded-lg border border-amber-900/40 bg-amber-950/10 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-medium text-neutral-200">Remediación manual</div>
              <p className="text-[11px] leading-relaxed text-neutral-400">
                Cinder opera en modo de sólo lectura. La aplicación únicamente presenta evidencia y recomendaciones; un nuevo escaneo deberá confirmar cualquier corrección aplicada fuera de la plataforma.
              </p>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-3 bg-[#0a0a0a] border-t border-neutral-800 text-[10px] text-neutral-500 font-mono">
          <span className="truncate">Detectado por primera vez: {selectedFinding.firstFlagged}</span>
        </div>
      </aside>
    </div>,
    document.body
  );
};
