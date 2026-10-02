import React, { useRef } from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { Play, RotateCw } from 'lucide-react';
import { ScoreGaugeCard } from './ScoreGaugeCard';
import { ExposureStatsCard } from './ExposureStatsCard';
import { SecurityScoreLineChart } from './SecurityScoreLineChart';
import { ServiceDensityCard } from './ServiceDensityCard';
import { PriorityFindingsTable } from './PriorityFindingsTable';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export const PostureOverview: React.FC = () => {
  const { 
    selectedProject, 
    triggerLiveScan,
    isLiveScanRunning
  } = useCSPM();

  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (containerRef.current) {
        const sections = containerRef.current.querySelectorAll('.gsap-section');
        gsap.fromTo(
          sections,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            stagger: 0.06,
            ease: 'power2.out',
          }
        );
      }
    },
    { dependencies: [selectedProject.id], scope: containerRef }
  );

  return (
    <div ref={containerRef} className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto bg-black">
      {/* Top Banner / Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Resumen de postura
            </h1>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-800 text-neutral-300">
              Proyecto: {selectedProject.name}
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-neutral-950 border border-neutral-800 text-neutral-400">
              ID: {selectedProject.id}
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Corte del análisis: 30 sep 2026, 14:32 UTC</span>
            <span className="text-neutral-600">·</span>
            <span className="font-mono text-neutral-300">
              {selectedProject.resourceCount.toLocaleString()} recursos evaluados
            </span>
          </p>
        </div>

        {/* Action Buttons in Vercel Monochromatic Style */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={triggerLiveScan}
            disabled={isLiveScanRunning}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium transition-all ${
              isLiveScanRunning
                ? 'bg-neutral-900 text-neutral-400 border border-neutral-800 cursor-not-allowed'
                : 'bg-white hover:bg-neutral-200 text-black shadow-xs active:scale-98'
            }`}
          >
            {isLiveScanRunning ? (
              <RotateCw className="w-3.5 h-3.5 animate-spin text-neutral-400" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>
              {isLiveScanRunning ? 'Simulación en curso...' : 'Simular escaneo'}
            </span>
          </button>
        </div>
      </div>

      {/* Row 1: Key Metrics Grid (ScoreGauge + ExposureStats) */}
      <div className="gsap-section grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ScoreGaugeCard />
        <ExposureStatsCard />
      </div>

      {/* Row 2: illustrative 30-day score scenario */}
      <div className="gsap-section">
        <SecurityScoreLineChart />
      </div>

      {/* Row 3: Distribution of the four initial rules */}
      <div className="gsap-section">
        <ServiceDensityCard />
      </div>

      {/* Row 4: Priority Attention Required (Top 3 Criticals) */}
      <div className="gsap-section">
        <PriorityFindingsTable />
      </div>
    </div>
  );
};
