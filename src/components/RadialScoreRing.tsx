import React, { useId } from 'react';

interface RadialScoreRingProps {
  score: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

/**
 * Precision luxury circular score gauge with an Electric Cyan -> Cobalt gradient arc.
 */
export const RadialScoreRing: React.FC<RadialScoreRingProps> = ({
  score,
  max = 100,
  size = 'md',
  label,
}) => {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(max, Math.round(score || 0)));
  const pct = clamped / max;

  const dims = {
    sm: { px: 34, stroke: 2.75, font: 'text-[11px]' },
    md: { px: 48, stroke: 3.25, font: 'text-xs' },
    lg: { px: 58, stroke: 3.75, font: 'text-sm' },
  }[size];

  const radius = (dims.px - dims.stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="inline-flex items-center gap-2 shrink-0" title={label ? `${label}: ${clamped}/${max}` : `${clamped}/${max}`}>
      <div className="relative inline-flex items-center justify-center" style={{ width: dims.px, height: dims.px }}>
        <svg
          width={dims.px}
          height={dims.px}
          viewBox={`0 0 ${dims.px} ${dims.px}`}
          className="-rotate-90 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00D8FF" />
              <stop offset="65%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>

          {/* Subtle recessed track */}
          <circle
            cx={dims.px / 2}
            cy={dims.px / 2}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={dims.stroke}
          />

          {/* Illuminated Electric Blue arc */}
          <circle
            cx={dims.px / 2}
            cy={dims.px / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              filter: 'drop-shadow(0 0 6px rgba(0, 216, 255, 0.45))',
              transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </svg>
        <span className={`absolute font-mono num-ltr font-bold text-white ${dims.font}`}>
          {clamped}
        </span>
      </div>
      {label && (
        <span className="text-[11px] text-slate-400 leading-tight hidden sm:inline">
          {label}
        </span>
      )}
    </div>
  );
};
