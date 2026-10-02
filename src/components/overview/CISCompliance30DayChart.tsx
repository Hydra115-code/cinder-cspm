import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine 
} from 'recharts';
import { TrendingUp } from 'lucide-react';

// 30 days of continuous CIS Benchmark audit compliance tracking
const CIS_30_DAYS_DATA = [
  { date: 'Sep 01', day: 1, compliance: 82.4, level1: 86.2, level2: 74.5, testsPassed: 46 },
  { date: 'Sep 02', day: 2, compliance: 82.4, level1: 86.2, level2: 74.5, testsPassed: 46 },
  { date: 'Sep 03', day: 3, compliance: 83.1, level1: 87.0, level2: 75.0, testsPassed: 47 },
  { date: 'Sep 04', day: 4, compliance: 83.1, level1: 87.0, level2: 75.0, testsPassed: 47 },
  { date: 'Sep 05', day: 5, compliance: 83.8, level1: 88.1, level2: 75.2, testsPassed: 48 },
  { date: 'Sep 06', day: 6, compliance: 84.5, level1: 89.0, level2: 75.6, testsPassed: 48 },
  { date: 'Sep 07', day: 7, compliance: 84.5, level1: 89.0, level2: 75.6, testsPassed: 48 },
  { date: 'Sep 08', day: 8, compliance: 85.2, level1: 89.5, level2: 76.1, testsPassed: 49 },
  { date: 'Sep 09', day: 9, compliance: 85.2, level1: 89.5, level2: 76.1, testsPassed: 49 },
  { date: 'Sep 10', day: 10, compliance: 86.0, level1: 90.2, level2: 77.0, testsPassed: 50 },
  { date: 'Sep 11', day: 11, compliance: 85.8, level1: 90.0, level2: 76.8, testsPassed: 49 },
  { date: 'Sep 12', day: 12, compliance: 86.5, level1: 90.8, level2: 77.4, testsPassed: 50 },
  { date: 'Sep 13', day: 13, compliance: 87.2, level1: 91.5, level2: 78.0, testsPassed: 51 },
  { date: 'Sep 14', day: 14, compliance: 87.2, level1: 91.5, level2: 78.0, testsPassed: 51 },
  { date: 'Sep 15', day: 15, compliance: 88.0, level1: 92.0, level2: 79.2, testsPassed: 51 },
  { date: 'Sep 16', day: 16, compliance: 88.4, level1: 92.5, level2: 79.5, testsPassed: 52 },
  { date: 'Sep 17', day: 17, compliance: 88.4, level1: 92.5, level2: 79.5, testsPassed: 52 },
  { date: 'Sep 18', day: 18, compliance: 89.1, level1: 93.0, level2: 80.2, testsPassed: 52 },
  { date: 'Sep 19', day: 19, compliance: 89.8, level1: 93.8, level2: 81.0, testsPassed: 53 },
  { date: 'Sep 20', day: 20, compliance: 90.5, level1: 94.2, level2: 82.1, testsPassed: 53 },
  { date: 'Sep 21', day: 21, compliance: 90.5, level1: 94.2, level2: 82.1, testsPassed: 53 },
  { date: 'Sep 22', day: 22, compliance: 91.2, level1: 94.8, level2: 83.0, testsPassed: 54 },
  { date: 'Sep 23', day: 23, compliance: 91.8, level1: 95.2, level2: 84.0, testsPassed: 54 },
  { date: 'Sep 24', day: 24, compliance: 92.4, level1: 95.8, level2: 84.8, testsPassed: 55 },
  { date: 'Sep 25', day: 25, compliance: 92.4, level1: 95.8, level2: 84.8, testsPassed: 55 },
  { date: 'Sep 26', day: 26, compliance: 93.1, level1: 96.2, level2: 85.5, testsPassed: 55 },
  { date: 'Sep 27', day: 27, compliance: 93.5, level1: 96.5, level2: 86.0, testsPassed: 55 },
  { date: 'Sep 28', day: 28, compliance: 93.8, level1: 96.8, level2: 86.8, testsPassed: 56 },
  { date: 'Sep 29', day: 29, compliance: 94.0, level1: 97.0, level2: 87.2, testsPassed: 56 },
  { date: 'Today', day: 30, compliance: 94.2, level1: 97.2, level2: 87.5, testsPassed: 56 },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

// Vercel-style ultra minimalist tooltip
const MinimalistTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-md p-2.5 shadow-2xl text-[11px] font-mono leading-tight space-y-1">
        <div className="text-neutral-400 flex items-center justify-between gap-4">
          <span>{label}</span>
          <span className="text-white font-semibold tabular-nums">{data.compliance}%</span>
        </div>
        <div className="h-px bg-neutral-800 my-1" />
        <div className="flex items-center justify-between gap-4 text-neutral-400">
          <span>Level 1 Baseline</span>
          <span className="text-neutral-200 tabular-nums">{data.level1}%</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-neutral-400">
          <span>Level 2 Hardening</span>
          <span className="text-neutral-300 tabular-nums">{data.level2}%</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-neutral-400">
          <span>Passing Controls</span>
          <span className="text-white tabular-nums">{data.testsPassed} / 59</span>
        </div>
      </div>
    );
  }
  return null;
};

export const CISCompliance30DayChart: React.FC = () => {
  const [activeMetric, setActiveMetric] = useState<'compliance' | 'level1' | 'level2'>('compliance');

  const currentScore = CIS_30_DAYS_DATA[CIS_30_DAYS_DATA.length - 1].compliance;
  const initialScore = CIS_30_DAYS_DATA[0].compliance;
  const delta = (currentScore - initialScore).toFixed(1);

  return (
    <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-5 shadow-xs space-y-4">
      {/* Vercel-style Minimalist Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              Benchmark Posture · 30 Days
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-[11px] font-mono text-neutral-300">
              CIS GCP v2.0
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold font-mono text-white tabular-nums tracking-tight">
              {currentScore}%
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-mono text-emerald-400 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              +{delta}%
            </span>
            <span className="text-[11px] text-neutral-500 hidden sm:inline font-mono">
              vs day 1 (82.4%)
            </span>
          </div>
        </div>

        {/* Minimalist Segmented Tabs (Vercel Style) */}
        <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-lg border border-neutral-800 text-xs">
          <button
            onClick={() => setActiveMetric('compliance')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
              activeMetric === 'compliance'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Global Posture
          </button>
          <button
            onClick={() => setActiveMetric('level1')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
              activeMetric === 'level1'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Level 1 (97.2%)
          </button>
          <button
            onClick={() => setActiveMetric('level2')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
              activeMetric === 'level2'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Level 2 (87.5%)
          </button>
        </div>
      </div>

      {/* Minimalist Recharts Area Visualization in Vercel Monochrome */}
      <div className="h-44 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={CIS_30_DAYS_DATA}
            margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
          >
            <defs>
              {/* Minimalist monochromatic white gradient */}
              <linearGradient id="vercelAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#737373', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              interval={4}
            />
            <YAxis
              domain={[75, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#525252', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              ticks={[80, 85, 90, 95, 100]}
              unit="%"
            />

            <Tooltip
              content={<MinimalistTooltip />}
              cursor={{ stroke: '#404040', strokeWidth: 1, strokeDasharray: '3 3' }}
            />

            {/* Target 95% Reference Line */}
            <ReferenceLine
              y={95}
              stroke="#525252"
              strokeDasharray="2 4"
              label={{
                value: 'TARGET 95%',
                position: 'right',
                fill: '#737373',
                fontSize: 9,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />

            <Area
              type="monotone"
              dataKey={activeMetric}
              stroke="#ffffff"
              strokeWidth={1.5}
              fill="url(#vercelAreaGradient)"
              activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2, fill: '#000000' }}
              isAnimationActive={true}
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Vercel-style clean footer proof row */}
      <div className="pt-2 border-t border-neutral-800 flex flex-wrap items-center justify-between text-[11px] font-mono text-neutral-400 gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-neutral-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            56 de 59 controles conformes
          </span>
          <span className="text-neutral-600">·</span>
          <span>3 hallazgos residuales en remediación</span>
        </div>

        <div className="flex items-center gap-1 text-neutral-500">
          <span>Continuous daily evaluation</span>
          <span className="text-neutral-700">·</span>
          <span className="text-neutral-400">GCP Asset API</span>
        </div>
      </div>
    </div>
  );
};
