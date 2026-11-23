import React from 'react';

interface PriceRangeBarProps {
  currentPrice: number;
  lowValue: number;
  highValue: number;
  fairValue?: number;
  buyZoneThreshold?: number;
  compact?: boolean;
  showLabels?: boolean;
  lowLabel?: string;
  highLabel?: string;
}

/**
 * Clean horizontal institutional range bar plotting Current Price relative to
 * Fair Value / Buy Zone (or Bear -> Bull spectrum) with tabular numerals.
 */
export const PriceRangeBar: React.FC<PriceRangeBarProps> = ({
  currentPrice,
  lowValue,
  highValue,
  fairValue,
  buyZoneThreshold,
  compact = false,
  showLabels = false,
  lowLabel,
  highLabel,
}) => {
  const safeLow = Math.min(lowValue, currentPrice * 0.92);
  const safeHigh = Math.max(highValue, currentPrice * 1.08, safeLow + 1);
  const span = safeHigh - safeLow;

  const clampPct = (val: number) => Math.max(2, Math.min(98, ((val - safeLow) / span) * 100));

  const currentPct = clampPct(currentPrice);
  const fairPct = typeof fairValue === 'number' && fairValue > 0 ? clampPct(fairValue) : null;
  const buyPct = typeof buyZoneThreshold === 'number' && buyZoneThreshold > 0 ? clampPct(buyZoneThreshold) : null;

  const isInBuyZone = typeof buyZoneThreshold === 'number' ? currentPrice <= buyZoneThreshold : false;
  const isBelowFair = typeof fairValue === 'number' ? currentPrice <= fairValue : false;

  const markerColor = isInBuyZone
    ? 'bg-emerald-400 ring-emerald-400/30'
    : isBelowFair
    ? 'bg-cyan-400 ring-cyan-400/30'
    : 'bg-amber-400 ring-amber-400/30';

  return (
    <div className="w-full" dir="ltr">
      <div className={`relative w-full ${compact ? 'h-1.5' : 'h-2'} rounded-full bg-white/[0.08]`}>
        {/* Buy Zone shaded segment */}
        {buyPct !== null && (
          <div
            className="absolute inset-y-0 left-0 rounded-l-full bg-emerald-500/25"
            style={{ width: `${buyPct}%` }}
          />
        )}

        {/* Fair Value reference tick */}
        {fairPct !== null && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-cyan-400/80 rounded-full"
            style={{ left: `${fairPct}%` }}
            title={fairValue ? `Fair Value $${fairValue.toFixed(0)}` : undefined}
          />
        )}

        {/* Current price dot */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 ${
            compact ? 'w-2.5 h-2.5' : 'w-3 h-3'
          } rounded-full ring-2 ${markerColor}`}
          style={{ left: `${currentPct}%` }}
          title={`Current $${currentPrice.toFixed(2)}`}
        />
      </div>

      {showLabels && (
        <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono tabular-nums text-slate-400">
          <span>
            {lowLabel ? `${lowLabel} ` : ''}${lowValue.toFixed(0)}
          </span>
          {fairValue && (
            <span className="text-cyan-300">
              FV ${fairValue.toFixed(0)}
            </span>
          )}
          <span>
            {highLabel ? `${highLabel} ` : ''}${highValue.toFixed(0)}
          </span>
        </div>
      )}
    </div>
  );
};
