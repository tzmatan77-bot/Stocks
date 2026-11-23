import React, { useMemo } from 'react';

interface MiniSparklineProps {
  seed: string;
  changePercent: number;
  width?: number;
  height?: number;
}

/**
 * Deterministic lightweight SVG sparkline reflecting directional momentum
 * without external chart overhead inside high-density stock tables.
 */
export const MiniSparkline: React.FC<MiniSparklineProps> = ({
  seed,
  changePercent,
  width = 72,
  height = 24,
}) => {
  const isPositive = changePercent >= 0;

  const pathData = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }

    const pointsCount = 12;
    const raw: number[] = [];
    let level = 50;
    const drift = Math.max(-3.2, Math.min(3.2, changePercent * 0.7));

    for (let i = 0; i < pointsCount; i++) {
      hash = (hash * 1664525 + 1013904223) >>> 0;
      const noise = ((hash % 1000) / 1000 - 0.5) * 6;
      level += drift + noise;
      raw.push(level);
    }

    // Ensure final endpoint direction matches live daily change sign
    const startVal = raw[0];
    const endVal = raw[raw.length - 1];
    if (isPositive && endVal < startVal) {
      raw[raw.length - 1] = startVal + Math.max(4, Math.abs(changePercent) * 2.5);
    } else if (!isPositive && endVal > startVal) {
      raw[raw.length - 1] = startVal - Math.max(4, Math.abs(changePercent) * 2.5);
    }

    const min = Math.min(...raw);
    const max = Math.max(...raw);
    const range = max - min || 1;
    const padY = 3;

    return raw
      .map((val, idx) => {
        const x = (idx / (pointsCount - 1)) * width;
        const y = height - padY - ((val - min) / range) * (height - padY * 2);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [seed, changePercent, width, height, isPositive]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="overflow-visible shrink-0"
    >
      <path
        d={pathData}
        stroke={isPositive ? '#10B981' : '#F43F5E'}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
