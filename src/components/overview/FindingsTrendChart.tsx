import React, { useState } from 'react';
import { useCSPM } from '../../context/CSPMContext';

export const FindingsTrendChart: React.FC = () => {
  const { trendHistory } = useCSPM();
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  // SVG Chart Dimensions
  const width = 640;
  const height = 180;
  const paddingX = 40;
  const paddingTop = 25;
  const paddingBottom = 35;

  const minVal = 130;
  const maxVal = 190;

  const getCoordinates = (index: number, val: number) => {
    const x = paddingX + (index / (trendHistory.length - 1)) * (width - 2 * paddingX);
    const y = paddingTop + ((maxVal - val) / (maxVal - minVal)) * (height - paddingTop - paddingBottom);
    return { x, y };
  };

  const points = trendHistory.map((item, idx) => getCoordinates(idx, item.totalFindings));

  // Build SVG path
  const pathD = points.reduce((acc, curr, idx) => {
    if (idx === 0) return `M ${curr.x} ${curr.y}`;
    const prev = points[idx - 1];
    const cx = (prev.x + curr.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }, '');

  // Build area fill path
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;

  return (
    <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-4 flex flex-col justify-between shadow-xs">
      {/* Chart Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Findings Evolution & Scan Trends
          </h3>
          <p className="text-xs text-neutral-400 font-mono">
            Last 7 automated security posture cycles
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-neutral-300">
            <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
            Total ({trendHistory[0]?.totalFindings} to {trendHistory[trendHistory.length - 1]?.totalFindings})
          </span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full h-[190px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="vercelTrendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line
            x1={paddingX}
            y1={paddingTop}
            x2={width - paddingX}
            y2={paddingTop}
            stroke="#262626"
            strokeDasharray="2 4"
          />
          <line
            x1={paddingX}
            y1={(height - paddingBottom + paddingTop) / 2}
            x2={width - paddingX}
            y2={(height - paddingBottom + paddingTop) / 2}
            stroke="#262626"
            strokeDasharray="2 4"
          />
          <line
            x1={paddingX}
            y1={height - paddingBottom}
            x2={width - paddingX}
            y2={height - paddingBottom}
            stroke="#333333"
          />

          {/* Area Fill */}
          <path d={areaD} fill="url(#vercelTrendGradient)" />

          {/* Line Stroke */}
          <path
            d={pathD}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Interactive Data Points */}
          {points.map((pt, idx) => {
            const dataItem = trendHistory[idx];
            const isHovered = hoveredPoint === idx;
            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPoint(idx)}
                onMouseLeave={() => setHoveredPoint(null)}
              >
                {/* Core dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 4.5 : 2.5}
                  fill="#000000"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {/* X Axis Label */}
                <text
                  x={pt.x}
                  y={height - 12}
                  textAnchor="middle"
                  fill="#737373"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {dataItem.label} ({dataItem.totalFindings})
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Box */}
        {hoveredPoint !== null && (
          <div
            className="absolute z-10 pointer-events-none transform -translate-x-1/2 -translate-y-full px-2.5 py-1.5 rounded bg-black border border-neutral-700 text-xs shadow-xl text-neutral-200 font-mono"
            style={{
              left: `${(points[hoveredPoint].x / width) * 100}%`,
              top: `${(points[hoveredPoint].y / height) * 100 - 8}%`,
            }}
          >
            <div className="font-semibold text-white">
              {trendHistory[hoveredPoint].date}
            </div>
            <div className="text-[11px] text-neutral-300">
              Hallazgos: <span className="font-bold text-white">{trendHistory[hoveredPoint].totalFindings}</span>
            </div>
            <div className="text-[10px] text-neutral-400">
              Críticos: <span className="text-red-400">{trendHistory[hoveredPoint].criticals}</span>
            </div>
          </div>
        )}
      </div>

      {/* Chart Footer Stats */}
      <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400 font-mono">
        <span className="flex items-center gap-1.5">
          <span>Net improvement:</span>
          <span className="text-white font-semibold">-38 issues</span>
        </span>
        <span className="text-[11px] text-neutral-500">
          CIS GCP Baseline Engine
        </span>
      </div>
    </div>
  );
};
