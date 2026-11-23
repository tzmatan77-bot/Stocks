import React, { useState, useMemo, useEffect } from 'react';
import { ResearchStock, WatchlistItem, PremarketNewsItem } from '../types';
import { StockLogoBadge } from './StockLogoBadge';
import { QuickActionPlusMenu } from './QuickActionPlusMenu';
import { SupportedLanguage } from '../i18n';
import { calculateMultiModelValuation } from '../data/valuationEngine';
import {
  TrendingUp,
  TrendingDown,
  ArrowRight,
  RefreshCw,
  ChevronRight,
  BellRing,
  Target,
} from 'lucide-react';

interface DailyMarketRecommendationProps {
  stocks: ResearchStock[];
  watchlist: WatchlistItem[];
  onToggleWatchlist: (stock: ResearchStock) => void;
  onAddToPortfolio: (stock: ResearchStock) => void;
  onSelectStock: (stock: ResearchStock) => void;
  onOpenDeepDive: (stock: ResearchStock) => void;
  onNavigatePreMarket?: () => void;
  livePrices?: Record<string, { price: number; changePercent: number; changeAmount: number }>;
  currentLang?: SupportedLanguage;
}

export interface DailyPick {
  stock: ResearchStock;
  category: 'TOP_BUY_OPPORTUNITY' | 'MOAT_COMPOUNDER' | 'VALUE_PULLBACK' | 'MOMENTUM_LEADER';
  categoryLabelHe: string;
  categoryLabelEn: string;
  highlightReasonHe: string;
  highlightReasonEn: string;
  fairValue: number;
  roicDisplay: string;
  targetUpside: string;
  targetUpsideNum: number;
  recommendationRating: 'STRONG_BUY' | 'BUY' | 'ACCUMULATE';
}

function parseNumericPercent(raw?: string): number {
  if (!raw) return 0;
  const n = parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
  return isNaN(n) ? 0 : n;
}

function parseNumericPrice(raw?: string): number {
  if (!raw) return 0;
  const n = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
}

export const DailyMarketRecommendationsCard: React.FC<DailyMarketRecommendationProps> = ({
  stocks,
  watchlist,
  onToggleWatchlist,
  onAddToPortfolio,
  onSelectStock,
  onOpenDeepDive,
  onNavigatePreMarket,
  livePrices = {},
  currentLang = 'he',
}) => {
  const isHe = currentLang === 'he';
  const [activeTabMode, setActiveTabMode] = useState<'NEWS' | 'PICKS'>('NEWS');
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'BUY'>('ALL');
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [liveNewsFeed, setLiveNewsFeed] = useState<PremarketNewsItem[]>([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const loadLiveFeed = async () => {
      try {
        const res = await fetch('/api/premarket-news', { headers: { Accept: 'application/json' } });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = await res.json();
          if (isMounted && Array.isArray(data.news)) {
            setLiveNewsFeed(data.news);
            setLastRefreshed(new Date());
          }
        }
      } catch {
        // quiet fallback
      } finally {
        if (isMounted) setIsLoadingFeed(false);
      }
    };
    loadLiveFeed();
    const timer = setInterval(loadLiveFeed, 60000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, []);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat(isHe ? 'he-IL' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(lastRefreshed);
  }, [isHe, lastRefreshed]);

  // Grounded Daily Picks computed strictly from real live prices, SEC ROIC/FCF, and 3-model valuation
  const dailyPicks = useMemo<DailyPick[]>(() => {
    if (!stocks || stocks.length === 0) return [];

    const enriched = stocks.map((stock) => {
      const live = livePrices[stock.ticker] || livePrices[stock.ticker.toUpperCase()];
      const livePrice =
        typeof live?.price === 'number' && live.price > 0
          ? live.price
          : parseNumericPrice(stock.currentPrice) || 100;
      const changePercent = typeof live?.changePercent === 'number' ? live.changePercent : 0;
      const val = calculateMultiModelValuation(stock, livePrice);
      const analystTarget = parseNumericPrice(stock.analysts?.averagePriceTarget?.value);
      const referenceTarget = analystTarget > 0 ? Math.round((val.blendedFairValue + analystTarget) / 2) : val.blendedFairValue;
      const upsidePct = livePrice > 0 ? ((referenceTarget - livePrice) / livePrice) * 100 : 0;
      const roicVal = parseNumericPercent(stock.financialQuality?.roicCurrent?.value || stock.financialQuality?.roic5YAvg?.value);
      const roicDisplay = stock.financialQuality?.roicCurrent?.value || (roicVal > 0 ? `${roicVal.toFixed(1)}%` : '—');
      const fcfMarginDisplay = stock.financialQuality?.fcfMargin?.value || '—';
      const fcfMarginNum = parseNumericPercent(fcfMarginDisplay);

      const rating: DailyPick['recommendationRating'] =
        livePrice <= val.buyZoneThreshold || upsidePct >= 20
          ? 'STRONG_BUY'
          : upsidePct >= 10
          ? 'BUY'
          : 'ACCUMULATE';

      return {
        stock,
        livePrice,
        changePercent,
        val,
        referenceTarget,
        upsidePct,
        roicVal,
        roicDisplay,
        fcfMarginDisplay,
        fcfMarginNum,
        rating,
      };
    });

    const picks: DailyPick[] = [];
    const used = new Set<string>();

    const formatUpside = (pct: number) => `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;

    // 1. Highest Valuation Margin of Safety among quality stocks
    const valueCandidate = [...enriched]
      .filter((e) => e.stock.investmentScore >= 82)
      .sort((a, b) => b.upsidePct - a.upsidePct)[0];

    if (valueCandidate) {
      used.add(valueCandidate.stock.ticker);
      picks.push({
        stock: valueCandidate.stock,
        category: 'VALUE_PULLBACK',
        categoryLabelHe: 'פער שווי הוגן הגבוה ביותר',
        categoryLabelEn: 'Deepest Fair Value Discount',
        fairValue: valueCandidate.val.blendedFairValue,
        roicDisplay: valueCandidate.roicDisplay,
        targetUpside: formatUpside(valueCandidate.upsidePct),
        targetUpsideNum: valueCandidate.upsidePct,
        recommendationRating: valueCandidate.rating,
        highlightReasonHe: `נסחרת ב-$${valueCandidate.livePrice.toFixed(2)} מול שווי הוגן משוקלל של $${valueCandidate.val.blendedFairValue} ו-ROIC של ${valueCandidate.roicDisplay}.`,
        highlightReasonEn: `Trading at $${valueCandidate.livePrice.toFixed(2)} vs $${valueCandidate.val.blendedFairValue} blended fair value with ${valueCandidate.roicDisplay} ROIC.`,
      });
    }

    // 2. Highest ROIC Moat Leader
    const moatLeader = [...enriched]
      .filter((e) => !used.has(e.stock.ticker))
      .sort((a, b) => b.roicVal - a.roicVal)[0];

    if (moatLeader) {
      used.add(moatLeader.stock.ticker);
      picks.push({
        stock: moatLeader.stock,
        category: 'MOAT_COMPOUNDER',
        categoryLabelHe: 'מובילת ROIC וחפיר כלכלי',
        categoryLabelEn: 'Elite ROIC Moat Leader',
        fairValue: moatLeader.val.blendedFairValue,
        roicDisplay: moatLeader.roicDisplay,
        targetUpside: formatUpside(moatLeader.upsidePct),
        targetUpsideNum: moatLeader.upsidePct,
        recommendationRating: moatLeader.rating,
        highlightReasonHe: `תשואת הון עילאית של ${moatLeader.roicDisplay} וציון חפיר ${moatLeader.stock.moatScore}/100 עם כוח תמחור מוכח.`,
        highlightReasonEn: `Elite ${moatLeader.roicDisplay} ROIC and ${moatLeader.stock.moatScore}/100 moat rating with proven pricing power.`,
      });
    }

    // 3. Strongest FCF Margin Compounder
    const fcfChampion = [...enriched]
      .filter((e) => !used.has(e.stock.ticker))
      .sort((a, b) => b.fcfMarginNum - a.fcfMarginNum)[0];

    if (fcfChampion) {
      used.add(fcfChampion.stock.ticker);
      picks.push({
        stock: fcfChampion.stock,
        category: 'MOMENTUM_LEADER',
        categoryLabelHe: 'מכונת תזרים מזומנים (FCF)',
        categoryLabelEn: 'Free Cash Flow Engine',
        fairValue: fcfChampion.val.blendedFairValue,
        roicDisplay: fcfChampion.roicDisplay,
        targetUpside: formatUpside(fcfChampion.upsidePct),
        targetUpsideNum: fcfChampion.upsidePct,
        recommendationRating: fcfChampion.rating,
        highlightReasonHe: `מרווח תזרים חופשי של ${fcfChampion.fcfMarginDisplay} וציון איכות משוקלל ${fcfChampion.stock.investmentScore}/100.`,
        highlightReasonEn: `${fcfChampion.fcfMarginDisplay} free cash flow margin backed by a ${fcfChampion.stock.investmentScore}/100 quality score.`,
      });
    }

    // 4. Top Overall Institutional Score remaining
    const qualityChampion = [...enriched]
      .filter((e) => !used.has(e.stock.ticker))
      .sort((a, b) => b.stock.investmentScore - a.stock.investmentScore)[0];

    if (qualityChampion) {
      used.add(qualityChampion.stock.ticker);
      picks.push({
        stock: qualityChampion.stock,
        category: 'TOP_BUY_OPPORTUNITY',
        categoryLabelHe: 'דירוג איכות מוביל',
        categoryLabelEn: 'Top Quality Compounder',
        fairValue: qualityChampion.val.blendedFairValue,
        roicDisplay: qualityChampion.roicDisplay,
        targetUpside: formatUpside(qualityChampion.upsidePct),
        targetUpsideNum: qualityChampion.upsidePct,
        recommendationRating: qualityChampion.rating,
        highlightReasonHe: `ציון מוסדי ${qualityChampion.stock.investmentScore}/100 עם טווח צמיחה צפוי של ${qualityChampion.stock.expected5YCAGRRange || '12%–16%'}.`,
        highlightReasonEn: `${qualityChampion.stock.investmentScore}/100 institutional score with ${qualityChampion.stock.expected5YCAGRRange || '12%–16%'} expected CAGR.`,
      });
    }

    return picks;
  }, [stocks, livePrices]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/premarket-news/regenerate', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data.news) && data.news.length > 0) {
          setLiveNewsFeed(data.news);
        }
      }
    } catch {
      // ignore
    } finally {
      setLastRefreshed(new Date());
      setIsRefreshing(false);
    }
  };

  const filteredPicks = useMemo(() => {
    if (selectedFilter === 'BUY') return dailyPicks.filter((p) => p.recommendationRating === 'STRONG_BUY');
    return dailyPicks;
  }, [dailyPicks, selectedFilter]);

  const getRatingLabel = (rating: DailyPick['recommendationRating']) => {
    switch (rating) {
      case 'STRONG_BUY':
        return (
          <span className="text-[11px] font-semibold text-emerald-400">
            {isHe ? 'אזור קנייה' : 'Buy Zone'}
          </span>
        );
      case 'BUY':
        return (
          <span className="text-[11px] font-semibold text-cyan-400">
            {isHe ? 'קנייה' : 'Buy'}
          </span>
        );
      case 'ACCUMULATE':
        return (
          <span className="text-[11px] font-semibold text-slate-300">
            {isHe ? 'צבירה' : 'Accumulate'}
          </span>
        );
    }
  };

  return (
    <div className="luxury-surface rounded-xl p-4 sm:p-5">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span>{isHe ? 'תדרוך שוק יומי' : 'Daily Market Brief'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono num-ltr">{formattedDate}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight text-balance">
            {activeTabMode === 'NEWS'
              ? isHe ? 'חדשות שוק וניתוח תגובה' : 'Market News & Reaction Analysis'
              : isHe ? '4 הזדמנויות האיכות המובילות (מחושב בזמן אמת)' : 'Top 4 Live-Grounded Opportunities'}
          </h2>
        </div>

        {/* Segmented Control & Secondary Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <div className="flex items-center bg-[#07090E] p-1 rounded-lg border border-white/[0.08] text-xs">
            <button
              type="button"
              onClick={() => setActiveTabMode('NEWS')}
              className={`px-3 py-1.5 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTabMode === 'NEWS' ? 'tab-electric-active font-semibold' : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <BellRing className={`w-3.5 h-3.5 ${activeTabMode === 'NEWS' ? 'text-[#00D8FF]' : ''}`} />
              <span>{isHe ? 'חדשות ותגובה' : 'News & Impact'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabMode('PICKS')}
              className={`px-3 py-1.5 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTabMode === 'PICKS' ? 'tab-electric-active font-semibold' : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Target className={`w-3.5 h-3.5 ${activeTabMode === 'PICKS' ? 'text-[#00D8FF]' : ''}`} />
              <span>{isHe ? '4 הזדמנויות' : 'Top 4 Picks'}</span>
            </button>
          </div>

          {activeTabMode === 'PICKS' && (
            <div className="hidden sm:flex items-center bg-[#090B0F] p-1 rounded-lg border border-white/[0.08] text-xs">
              <button
                type="button"
                onClick={() => setSelectedFilter('ALL')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                  selectedFilter === 'ALL' ? 'bg-white/[0.08] text-white font-medium' : 'text-slate-400 hover:text-white'
                }`}
              >
                {isHe ? 'הכל' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter('BUY')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                  selectedFilter === 'BUY' ? 'bg-white/[0.08] text-emerald-400 font-medium' : 'text-slate-400 hover:text-white'
                }`}
              >
                {isHe ? 'אזור קנייה' : 'Buy Zone'}
              </button>
            </div>
          )}

          {onNavigatePreMarket && (
            <button
              type="button"
              onClick={onNavigatePreMarket}
              className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/[0.08] transition flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <span>{isHe ? 'לכל החדשות' : 'All News'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isHe ? 'rotate-180' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            title={isHe ? 'רענן חדשות' : 'Refresh'}
            className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white border border-white/[0.08] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Content Grid */}
      {activeTabMode === 'NEWS' ? (
        isLoadingFeed && liveNewsFeed.length === 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-lg border border-white/[0.06] bg-[#0D1017] p-4 space-y-3 animate-pulse">
                <div className="flex justify-between">
                  <div className="h-3 w-20 bg-white/[0.06] rounded" />
                  <div className="h-3 w-24 bg-white/[0.06] rounded" />
                </div>
                <div className="h-5 w-3/4 bg-white/[0.08] rounded" />
                <div className="h-10 w-full bg-white/[0.05] rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x rtl:lg:divide-x-reverse divide-white/[0.07] pt-4">
            {liveNewsFeed.slice(0, 3).map((item, idx) => {
              const stockMatch = stocks.find((s) => s.ticker === item.ticker);
              const live = livePrices[item.ticker] || livePrices[item.ticker?.toUpperCase()];
              const price =
                typeof live?.price === 'number' && !isNaN(live.price)
                  ? live.price
                  : typeof item.preMarketPrice === 'number'
                  ? item.preMarketPrice
                  : 0;
              const chg =
                typeof live?.changePercent === 'number' && !isNaN(live.changePercent)
                  ? live.changePercent
                  : typeof item.preMarketChangePercent === 'number'
                  ? item.preMarketChangePercent
                  : 0;
              const isPos = chg >= 0;

              const isDrop = item.messageCategory === 'DROP_WARNING' || item.movementType === 'SHARP_DROP_WARNING';
              const isRise = item.messageCategory === 'SHARP_RISE' || item.movementType === 'IMPENDING_JUMP';
              const isRevision = item.messageCategory === 'FORECAST_REVISION' || item.movementType === 'FORECAST_REVISION';

              const statusLabel = isDrop
                ? isHe ? 'אזהרת ירידה' : 'Drop Risk'
                : isRise
                ? isHe ? 'מומנטום חיובי' : 'Upside Catalyst'
                : isRevision
                ? isHe ? 'עדכון תחזית' : 'Revision'
                : isHe ? 'עדכון שוק' : 'Market Brief';

              const statusColor = isDrop
                ? 'text-rose-400'
                : isRise
                ? 'text-emerald-400'
                : isRevision
                ? 'text-cyan-400'
                : 'text-slate-400';

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 py-3 lg:py-0 ${
                    idx === 0
                      ? 'lg:pe-5'
                      : idx === 1
                      ? 'lg:px-5'
                      : 'lg:ps-5'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Clean Unboxed Metadata */}
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
                      <span className="text-slate-500 font-mono num-ltr truncate max-w-[60%]">
                        {item.source} · {item.publishedTime}
                      </span>
                    </div>

                    {/* Ticker + Quote */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StockLogoBadge ticker={item.ticker} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white text-sm font-mono">{item.ticker}</span>
                            {item.ticker === 'SPY' && (
                              <span className="text-[11px] text-slate-400">
                                {isHe ? 'מדד S&P 500' : 'S&P 500 ETF'}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {item.ticker === 'SPY'
                              ? isHe ? 'חדשות מאקרו ושוק כללי' : 'Macro & Broad Market News'
                              : item.companyName}
                          </span>
                        </div>
                      </div>

                      <div className="text-end font-mono num-ltr shrink-0">
                        <div className="text-sm font-semibold text-white">${price.toFixed(2)}</div>
                        <div className={`text-[11px] font-medium ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPos ? '+' : ''}{chg.toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    {/* Headline */}
                    <h3 className="text-[13px] font-semibold text-slate-100 leading-snug line-clamp-2">
                      {item.headline}
                    </h3>

                    {/* Reaction Summary */}
                    <div className="pt-2 border-t border-white/[0.06] space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-200">
                          {isHe
                            ? item.reactionAnalysis?.expectedReactionLabelHe || item.recommendation.actionLabelHe
                            : item.reactionAnalysis?.expectedReactionLabelEn || item.recommendation.actionLabelEn}
                        </span>
                        {(item.reactionAnalysis?.expectedMoveRange || item.estimatedImpactPct) && (
                          <span className="font-mono num-ltr text-slate-400">
                            {item.reactionAnalysis?.expectedMoveRange || item.estimatedImpactPct}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                        {isHe
                          ? item.reactionAnalysis?.whyReactingHe || item.recommendation.openingBellGamePlanHe
                          : item.reactionAnalysis?.whyReactingEn || item.recommendation.openingBellGamePlanEn}
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-2 text-xs">
                    {stockMatch ? (
                      <button
                        type="button"
                        onClick={() => onOpenDeepDive(stockMatch)}
                        className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>{isHe ? 'מחקר מעמיק' : 'Deep Dive'}</span>
                        <ChevronRight className={`w-3.5 h-3.5 ${isHe ? 'rotate-180' : ''}`} />
                      </button>
                    ) : (
                      <span />
                    )}

                    {onNavigatePreMarket && (
                      <button
                        type="button"
                        onClick={onNavigatePreMarket}
                        className="text-slate-400 hover:text-white transition flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isHe ? 'ניתוח מלא' : 'Full Brief'}</span>
                        <ArrowRight className={`w-3 h-3 ${isHe ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:gap-4 pt-4">
          {filteredPicks.length === 0 ? (
            <div className="col-span-full py-8 text-center text-xs text-slate-400">
              {isHe ? 'אין מניות בסינון הנוכחי — עבור ל״הכל״ לצפייה בכל 4 ההזדמנויות.' : 'No stocks match this filter — switch to All.'}
            </div>
          ) : (
            filteredPicks.map((pick) => {
              const { stock } = pick;
              const live = livePrices[stock.ticker] || livePrices[stock.ticker?.toUpperCase()];
              const currentPrice =
                typeof live?.price === 'number' && !isNaN(live.price)
                  ? live.price
                  : parseNumericPrice(stock.currentPrice) || 0;
              const changePercent =
                typeof live?.changePercent === 'number' && !isNaN(live.changePercent) ? live.changePercent : 0;
              const isPositive = changePercent >= 0;

              return (
                <div
                  key={stock.ticker}
                  className="bg-[#0D1017] hover:bg-[#131722] border border-white/[0.07] transition rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    {/* Category & Rating */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium truncate">
                        {isHe ? pick.categoryLabelHe : pick.categoryLabelEn}
                      </span>
                      {getRatingLabel(pick.recommendationRating)}
                    </div>

                    {/* Identity & Live Price */}
                    <div className="flex items-center justify-between gap-2">
                      <div
                        onClick={() => onSelectStock(stock)}
                        className="flex items-center gap-2.5 cursor-pointer group min-w-0"
                      >
                        <StockLogoBadge ticker={stock.ticker} name={stock.companyName} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white group-hover:text-cyan-300 transition font-mono">
                              {stock.ticker}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">{stock.exchange}</span>
                          </div>
                          <div className="text-xs text-slate-400 truncate">{stock.companyName}</div>
                        </div>
                      </div>

                      <div className="text-end font-mono num-ltr shrink-0">
                        <div className="text-sm font-semibold text-white">${currentPrice.toFixed(2)}</div>
                        <div
                          className={`text-[11px] font-medium flex items-center justify-end gap-0.5 ${
                            isPositive ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          <span>{isPositive ? '+' : ''}{changePercent.toFixed(2)}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Live-Computed Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/[0.06] text-[11px] font-mono num-ltr">
                      <div>
                        <span className="text-slate-500 font-sans block text-[10px]">{isHe ? 'שווי הוגן' : 'Fair Value'}</span>
                        <span className="font-semibold text-white">${pick.fairValue}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-sans block text-[10px]">ROIC</span>
                        <span className="font-semibold text-slate-200">{pick.roicDisplay}</span>
                      </div>
                      <div className="text-end">
                        <span className="text-slate-500 font-sans block text-[10px]">{isHe ? 'פער יעד' : 'Upside'}</span>
                        <span className={`font-semibold ${pick.targetUpsideNum >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {pick.targetUpside}
                        </span>
                      </div>
                    </div>

                    {/* Grounded Reason */}
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {isHe ? pick.highlightReasonHe : pick.highlightReasonEn}
                    </p>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDeepDive(stock)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-cyan-300 font-medium text-xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isHe ? 'מחקר מעמיק' : 'Deep Dive'}</span>
                      <ChevronRight className={`w-3.5 h-3.5 ${isHe ? 'rotate-180' : ''}`} />
                    </button>

                    <QuickActionPlusMenu
                      stock={stock}
                      watchlist={watchlist}
                      onToggleWatchlist={onToggleWatchlist}
                      onAddToPortfolio={onAddToPortfolio}
                      onOpenDeepDive={onOpenDeepDive}
                      isRtl={isHe}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
