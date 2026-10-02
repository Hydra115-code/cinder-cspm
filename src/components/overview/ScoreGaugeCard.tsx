import React, { useRef } from 'react';
import { TrendingUp } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export const ScoreGaugeCard: React.FC = () => {
  const { selectedProject } = useCSPM();
  const score = selectedProject.postureScore;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (score / 100) * circumference;

  const circleRef = useRef<SVGCircleElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Animate progress circle stroke
      if (circleRef.current) {
        gsap.fromTo(
          circleRef.current,
          { strokeDashoffset: circumference },
          {
            strokeDashoffset: targetOffset,
            duration: 1.2,
            ease: 'power3.out',
          }
        );
      }

      // Animate score counter number
      if (numberRef.current) {
        const counter = { val: 0 };
        gsap.to(counter, {
          val: score,
          duration: 1.2,
          ease: 'power3.out',
          onUpdate: () => {
            if (numberRef.current) {
              numberRef.current.textContent = Math.round(counter.val).toString();
            }
          },
        });
      }
    },
    { dependencies: [score], scope: cardRef }
  );

  return (
    <div
      ref={cardRef}
      className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
          Puntaje de seguridad
        </span>
        <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400">
          <TrendingUp className="w-3 h-3" />
          escenario base
        </span>
      </div>

      {/* Main Metric & Circular Meter */}
      <div className="flex items-center gap-4 my-2">
        <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke="#262626"
              strokeWidth="7"
            />
            {/* Progress ring in pure minimalist Vercel white */}
            <circle
              ref={circleRef}
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke="#ffffff"
              strokeWidth="7"
              strokeDasharray={circumference}
              strokeDashoffset={circumference}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              ref={numberRef}
              className="text-2xl font-bold font-mono text-white tabular-nums tracking-tight"
            >
              {score}
            </span>
            <span className="text-[10px] text-neutral-500 font-mono">/ 100</span>
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-neutral-100">
            Postura del laboratorio
          </div>
          <p className="text-[11px] text-neutral-400 leading-tight">
            {selectedProject.criticalFindings} hallazgo crítico en el escenario actual.
          </p>
        </div>
      </div>

      {/* Benchmark Compliance Sub-Scores */}
      <div className="pt-2 border-t border-neutral-800/80 grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center justify-between bg-neutral-950 px-2 py-1 rounded border border-neutral-800 text-[11px] font-mono">
          <span className="text-neutral-500">CIS GCP:</span>
          <span className="text-neutral-200 font-medium">88%</span>
        </div>
        <div className="flex items-center justify-between bg-neutral-950 px-2 py-1 rounded border border-neutral-800 text-[11px] font-mono">
          <span className="text-neutral-500">Reglas:</span>
          <span className="text-neutral-200 font-medium">4 activas</span>
        </div>
      </div>
    </div>
  );
};
