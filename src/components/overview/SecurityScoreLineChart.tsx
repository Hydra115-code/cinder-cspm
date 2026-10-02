import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import { TrendingUp, ArrowUpRight } from 'lucide-react';
import { useCSPM } from '../../context/CSPMContext';

interface DayScorePoint {
  date: string;
  day: number;
  score: number;
  target: number;
  criticalIssues: number;
  auditCycle: string;
}

// Trayectoria simulada para ilustrar cómo se presentaría la evolución del puntaje.
const SECURITY_SCORES_30_DAYS: DayScorePoint[] = [
  { date: 'Sep 02', day: 1, score: 71, target: 85, criticalIssues: 8, auditCycle: 'scn-8901' },
  { date: 'Sep 03', day: 2, score: 71, target: 85, criticalIssues: 8, auditCycle: 'scn-8904' },
  { date: 'Sep 04', day: 3, score: 72, target: 85, criticalIssues: 7, auditCycle: 'scn-8909' },
  { date: 'Sep 05', day: 4, score: 72, target: 85, criticalIssues: 7, auditCycle: 'scn-8912' },
  { date: 'Sep 06', day: 5, score: 73, target: 85, criticalIssues: 7, auditCycle: 'scn-8918' },
  { date: 'Sep 07', day: 6, score: 74, target: 85, criticalIssues: 6, auditCycle: 'scn-8924' },
  { date: 'Sep 08', day: 7, score: 74, target: 85, criticalIssues: 6, auditCycle: 'scn-8930' },
  { date: 'Sep 09', day: 8, score: 75, target: 85, criticalIssues: 6, auditCycle: 'scn-8935' },
  { date: 'Sep 10', day: 9, score: 76, target: 85, criticalIssues: 5, auditCycle: 'scn-8941' },
  { date: 'Sep 11', day: 10, score: 76, target: 85, criticalIssues: 5, auditCycle: 'scn-8948' },
  { date: 'Sep 12', day: 11, score: 78, target: 85, criticalIssues: 5, auditCycle: 'scn-8952' },
  { date: 'Sep 13', day: 12, score: 78, target: 85, criticalIssues: 4, auditCycle: 'scn-8959' },
  { date: 'Sep 14', day: 13, score: 79, target: 85, criticalIssues: 4, auditCycle: 'scn-8964' },
  { date: 'Sep 15', day: 14, score: 79, target: 85, criticalIssues: 4, auditCycle: 'scn-8970' },
  { date: 'Sep 16', day: 15, score: 80, target: 85, criticalIssues: 3, auditCycle: 'scn-8975' },
  { date: 'Sep 17', day: 16, score: 81, target: 85, criticalIssues: 3, auditCycle: 'scn-8981' },
  { date: 'Sep 18', day: 17, score: 81, target: 85, criticalIssues: 3, auditCycle: 'scn-8987' },
  { date: 'Sep 19', day: 18, score: 82, target: 85, criticalIssues: 3, auditCycle: 'scn-8992' },
  { date: 'Sep 20', day: 19, score: 83, target: 85, criticalIssues: 2, auditCycle: 'scn-8998' },
  { date: 'Sep 21', day: 20, score: 83, target: 85, criticalIssues: 2, auditCycle: 'scn-9003' },
  { date: 'Sep 22', day: 21, score: 84, target: 85, criticalIssues: 2, auditCycle: 'scn-9008' },
  { date: 'Sep 23', day: 22, score: 84, target: 85, criticalIssues: 2, auditCycle: 'scn-9012' },
  { date: 'Sep 24', day: 23, score: 85, target: 85, criticalIssues: 1, auditCycle: 'scn-9017' },
  { date: 'Sep 25', day: 24, score: 85, target: 85, criticalIssues: 1, auditCycle: 'scn-9022' },
  { date: 'Sep 26', day: 25, score: 86, target: 85, criticalIssues: 1, auditCycle: 'scn-9028' },
  { date: 'Sep 27', day: 26, score: 86, target: 85, criticalIssues: 1, auditCycle: 'scn-9034' },
  { date: 'Sep 28', day: 27, score: 87, target: 85, criticalIssues: 1, auditCycle: 'scn-9040' },
  { date: 'Sep 29', day: 28, score: 87, target: 85, criticalIssues: 1, auditCycle: 'sim-0028' },
  { date: 'Sep 30', day: 29, score: 88, target: 85, criticalIssues: 1, auditCycle: 'sim-0029' },
  { date: 'Hoy', day: 30, score: 88, target: 85, criticalIssues: 1, auditCycle: 'sim-0030' },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

const MinimalistScoreTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as DayScorePoint;
    const delta = data.score - SECURITY_SCORES_30_DAYS[0].score;
    return (
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-md p-3 shadow-2xl text-[11px] font-mono leading-tight space-y-1.5 min-w-[170px]">
        <div className="flex items-center justify-between text-neutral-400">
          <span>{label}</span>
          <span className="text-[10px] px-1 py-0.2 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
            {data.auditCycle}
          </span>
        </div>
        <div className="h-px bg-neutral-800" />
        <div className="flex items-center justify-between">
          <span className="text-neutral-400">Puntaje de postura</span>
          <span className="text-white font-bold text-sm tabular-nums">
            {data.score} <span className="text-neutral-500 text-xs font-normal">/ 100</span>
          </span>
        </div>
        <div className="flex items-center justify-between text-neutral-400 text-[10px]">
          <span>Cambio del escenario</span>
          <span className="text-emerald-400 font-semibold tabular-nums">+{delta} pts</span>
        </div>
        <div className="flex items-center justify-between text-neutral-400 text-[10px]">
          <span>Hallazgos críticos</span>
          <span className={data.criticalIssues > 0 ? 'text-red-400 font-semibold' : 'text-neutral-300'}>
            {data.criticalIssues} detectados
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export const SecurityScoreLineChart: React.FC = () => {
  const { selectedProject } = useCSPM();
  const [rangeFilter, setRangeFilter] = useState<'30d' | '14d' | '7d'>('30d');

  const sliceData = () => {
    switch (rangeFilter) {
      case '7d':
        return SECURITY_SCORES_30_DAYS.slice(-7);
      case '14d':
        return SECURITY_SCORES_30_DAYS.slice(-14);
      default:
        return SECURITY_SCORES_30_DAYS;
    }
  };

  const chartData = sliceData();
  const currentScore = chartData[chartData.length - 1].score;
  const initialScore = chartData[0].score;
  const delta = currentScore - initialScore;

  return (
    <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-5 shadow-xs space-y-4">
      {/* Vercel-style Clean Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              Evolución simulada del puntaje
            </span>
            <span className="text-neutral-700">·</span>
            <span className="text-[11px] font-mono text-neutral-400">
              Escenario ilustrativo de 30 días
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold font-mono text-white tabular-nums tracking-tight">
              {currentScore}
              <span className="text-sm font-normal text-neutral-500 ml-1">/ 100</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-mono text-emerald-400 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              +{delta} pts
            </span>
            <span className="text-[11px] text-neutral-500 font-mono hidden sm:inline">
              inicio del escenario: {initialScore} pts
            </span>
          </div>
        </div>

        {/* Range Segmented Controls (Vercel Style) */}
        <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-lg border border-neutral-800 text-xs font-mono">
          <button
            onClick={() => setRangeFilter('7d')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
              rangeFilter === '7d'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            7 días
          </button>
          <button
            onClick={() => setRangeFilter('14d')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
              rangeFilter === '14d'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            14 días
          </button>
          <button
            onClick={() => setRangeFilter('30d')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
              rangeFilter === '30d'
                ? 'bg-neutral-900 text-white font-medium border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            30 días
          </button>
        </div>
      </div>

      {/* Recharts LineChart */}
      <div className="h-48 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, left: -24, bottom: 0 }}
          >
            <CartesianGrid
              stroke="#1f1f1f"
              strokeDasharray="2 4"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#737373', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              interval={rangeFilter === '30d' ? 4 : rangeFilter === '14d' ? 2 : 0}
            />
            <YAxis
              domain={[65, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#525252', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              ticks={[70, 75, 80, 85, 90, 95, 100]}
              unit=" pts"
            />

            <Tooltip
              content={<MinimalistScoreTooltip />}
              cursor={{ stroke: '#404040', strokeWidth: 1, strokeDasharray: '3 3' }}
            />

            {/* Baseline Target Reference Line */}
            <ReferenceLine
              y={85}
              stroke="#525252"
              strokeDasharray="2 4"
              label={{
                value: 'META DEL ESCENARIO 85',
                position: 'right',
                fill: '#737373',
                fontSize: 9,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />

            <Line
              type="monotone"
              dataKey="score"
              stroke="#ffffff"
              strokeWidth={2}
              dot={{
                r: 2.5,
                fill: '#000000',
                stroke: '#ffffff',
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 5,
                fill: '#ffffff',
                stroke: '#000000',
                strokeWidth: 2,
              }}
              isAnimationActive={true}
              animationDuration={700}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Vercel-style Clean Footer Proof Row */}
      <div className="pt-2 border-t border-neutral-800 flex flex-wrap items-center justify-between text-[11px] font-mono text-neutral-400 gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-neutral-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Proyecto: {selectedProject.name}
          </span>
          <span className="text-neutral-700">·</span>
          <span>Datos ficticios para validar la visualización</span>
        </div>

        <div className="flex items-center gap-1 text-neutral-500">
          <span>Sin evaluación continua ni conexión a GCP</span>
          <span className="text-neutral-700">·</span>
          <span className="text-neutral-400">Prototipo de interfaz</span>
        </div>
      </div>
    </div>
  );
};
