import React, { useRef } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export const Toast: React.FC = () => {
  const { toastMessage } = useCSPM();
  const toastRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (toastMessage && toastRef.current) {
        gsap.fromTo(
          toastRef.current,
          { y: 20, opacity: 0, scale: 0.95 },
          { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [toastMessage] }
  );

  if (!toastMessage) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <div 
        ref={toastRef}
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 px-4 py-3 rounded-lg bg-[#0a0a0a] border border-neutral-800 shadow-2xl text-xs text-neutral-200 max-w-[calc(100vw-2.5rem)] sm:max-w-md"
      >
        {toastMessage.type === 'success' && (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        {toastMessage.type === 'info' && (
          <Info className="w-4 h-4 text-neutral-300 shrink-0" />
        )}
        {toastMessage.type === 'error' && (
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
        )}
        <span className="font-mono text-xs text-neutral-200">{toastMessage.text}</span>
      </div>
    </div>
  );
};
