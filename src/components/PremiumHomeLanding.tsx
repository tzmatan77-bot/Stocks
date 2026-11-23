import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Briefcase,
  Star,
  LayoutGrid,
  Table as TableIcon,
  HelpCircle,
} from 'lucide-react';
import { ResearchStock, WatchlistItem, PortfolioPosition } from '../types';
import { SupportedLanguage } from '../i18n';
import { StockLogoBadge } from './StockLogoBadge';
import { DailyMarketRecommendationsCard } from './DailyMarketRecommendationsCard';
import { MiniSparkline } from './MiniSparkline';
import { PriceRangeBar } from './PriceRangeBar';
import { RadialScoreRing } from './RadialScoreRing';
import { getOfficialTop30Stocks } from '../data/researchStockGenerator';
import { calculateMultiModelValuation } from '../data/valuationEngine';

interface PremiumHomeLandingProps {
  stocks: ResearchStock[];
  watchlist: WatchlistItem[];
  onToggleWatchlist: (stock: ResearchStock) => void;
  onAddToPortfolio: (stock: ResearchStock) => void;
  onSelectStock: (stock: ResearchStock) => void;
  onOpenDeepDive: (stock: ResearchStock) => void;
  onNavigateTab: (tabId: string) => void;
  onSearchTicker?: (ticker: string) => void;
  onSearchPrompt: (query: string) => void;
  currentLang: SupportedLanguage;
  livePrices: Record<string, { price: number; changePercent: number; changeAmount: number; previousClose?: number }>;
}

const MACRO_BENCHMARKS = [
  { ticker: 'SPY', labelHe: 'S&P 500', labelEn: 'S&P 500' },
  { ticker: 'QQQ', labelHe: 'Nasdaq 100', labelEn: 'Nasdaq 100' },
  { ticker: 'DIA', labelHe: 'Dow 30', labelEn: 'Dow 30' },
  { ticker: 'IWM', labelHe: 'Russell 2000', labelEn: 'Russell 2000' },
];

function getUsMarketSessionState(isHe: boolean): { label: string; tone: string } {
  try {
    const nyNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const day = nyNow.getDay();
    const minutes = nyNow.getHours() * 60 + nyNow.getMinutes();

    if (day === 0 || day === 6) {
      return { label: isHe ? 'שוק ארה״ב סגור (סופ״ש)' : 'US Market Closed (Weekend)', tone: 'text-slate-400' };
    }
    if (minutes >= 240 && minutes < 570) {
      return { label: isHe ? 'טרום-מסחר פעיל (ET)' : 'Pre-Market Active (ET)', tone: 'text-amber-400' };
    }
    if (minutes >= 570 && minutes < 960) {
      return { label: isHe ? 'מסחר רציף פתוח (ET)' : 'Regular Session Open', tone: 'text-emerald-400' };
    }
    if (minutes >= 960 && minutes < 1200) {
      return { label: isHe ? 'מסחר לאחר סגירה (ET)' : 'After-Hours Active', tone: 'text-cyan-400' };
    }
    return { label: isHe ? 'שוק ארה״ב סגור' : 'US Market Closed', tone: 'text-slate-400' };
  } catch {
    return { label: isHe ? 'שוק ארה״ב' : 'US Equities', tone: 'text-slate-400' };
  }
}

export const PremiumHomeLanding: React.FC<PremiumHomeLandingProps> = ({
  stocks,
  watchlist,
  onToggleWatchlist,
  onAddToPortfolio,
  onSelectStock,
  onOpenDeepDive,
  onNavigateTab,
  onSearchTicker,
  onSearchPrompt,
  currentLang,
  livePrices,
}) => {
  const isHe = currentLang === 'he';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'buy-zone' | 'nasdaq' | 'sp500' | 'tech' | 'non-tech'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [showAll30, setShowAll30] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const marketSession = useMemo(() => getUsMarketSessionState(isHe), [isHe]);

  // Real live portfolio summary computed from localStorage holdings + livePrices
  const portfolioSummary = useMemo(() => {
    try {
      const saved =
        localStorage.getItem('MY_PERSONAL_HOLDINGS_V1') ||
        localStorage.getItem('INSTITUTIONAL_PORTFOLIO_DATA_V1');
      if (!saved) return null;
      const parsed: PortfolioPosition[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return null;

      let totalValue = 0;
      let totalCost = 0;
      let todayPnL = 0;

      for (const pos of parsed) {
        const ticker = String(pos.ticker || '').toUpperCase().trim();
        const shares = Number(pos.shares) || 0;
        const buyPrice = Number(pos.buyPrice) || 0;
        if (!ticker || shares <= 0) continue;

        const live = livePrices[ticker];
        const price = typeof live?.price === 'number' && live.price > 0 ? live.price : buyPrice;
        const prevClose =
          typeof live?.previousClose === 'number' && live.previousClose > 0
            ? live.previousClose
            : price / (1 + (live?.changePercent || 0) / 100);

        totalValue += shares * price;
        totalCost += shares * buyPrice;
        todayPnL += shares * (price - prevClose);
      }

      if (totalValue <= 0) return null;

      const totalPnL = totalValue - totalCost;
      const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;
      const todayPnLPct = totalValue - todayPnL > 0 ? (todayPnL / (totalValue - todayPnL)) * 100 : 0;

      return {
        positionsCount: parsed.length,
        totalValue,
        totalPnL,
        totalPnLPct,
        todayPnL,
        todayPnLPct,
      };
    } catch {
      return null;
    }
  }, [livePrices]);

  const top30List = useMemo(() => {
    // Prefer live-grounded stocks from state first, then fill up to 30 from official list
    const map = new Map<string, ResearchStock>();
    stocks.forEach((s) => {
      if (s?.ticker) map.set(s.ticker.toUpperCase(), s);
    });
    const official = getOfficialTop30Stocks();
    official.forEach((s) => {
      if (s?.ticker && !map.has(s.ticker.toUpperCase())) {
        map.set(s.ticker.toUpperCase(), s);
      }
    });
    return Array.from(map.values()).slice(0, 30);
  }, [stocks]);

  const buyZoneStats = useMemo(() => {
    let inBuyZone = 0;
    let belowFair = 0;
    top30List.forEach((stock) => {
      const liveData = livePrices[stock.ticker] || livePrices[stock.ticker?.toUpperCase()];
      const p =
        liveData && typeof liveData.price === 'number' && !isNaN(liveData.price)
          ? liveData.price
          : parseFloat(String(stock.currentPrice || '').replace(/[^0-9.]/g, '')) || 100;
      const val = calculateMultiModelValuation(stock, p);
      if (p <= val.buyZoneThreshold) inBuyZone += 1;
      if (p <= val.blendedFairValue) belowFair += 1;
    });
    return {
      inBuyZone,
      belowFair,
      total: top30List.length || 1,
      pct: Math.round((belowFair / (top30List.length || 1)) * 100),
    };
  }, [top30List, livePrices]);

  const filteredStocks = useMemo(() => {
    return top30List.filter((stock) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          stock.ticker.toLowerCase().includes(q) ||
          stock.companyName.toLowerCase().includes(q) ||
          stock.sector.toLowerCase().includes(q) ||
          (stock.hebrewSummary && stock.hebrewSummary.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      if (selectedFilter === 'buy-zone') {
        const liveData = livePrices[stock.ticker] || livePrices[stock.ticker?.toUpperCase()];
        const p =
          liveData && typeof liveData.price === 'number' && !isNaN(liveData.price)
            ? liveData.price
            : parseFloat(String(stock.currentPrice || '').replace(/[^0-9.]/g, '')) || 100;
        const val = calculateMultiModelValuation(stock, p);
        return p <= val.blendedFairValue;
      }
      if (selectedFilter === 'nasdaq') {
        return stock.exchange.toUpperCase().includes('NASDAQ');
      }
      if (selectedFilter === 'sp500') {
        return stock.exchange.toUpperCase().includes('NYSE') || stock.sector !== 'Semiconductors';
      }
      if (selectedFilter === 'tech') {
        const sec = stock.sector.toLowerCase();
        return sec.includes('tech') || sec.includes('software') || sec.includes('semiconductor') || sec.includes('internet');
      }
      if (selectedFilter === 'non-tech') {
        const sec = stock.sector.toLowerCase();
        return !(sec.includes('tech') || sec.includes('software') || sec.includes('semiconductor') || sec.includes('internet'));
      }
      return true;
    });
  }, [top30List, searchQuery, selectedFilter, livePrices]);

  const visibleStocks = useMemo(() => {
    if (searchQuery.trim() || showAll30) return filteredStocks;
    return filteredStocks.slice(0, 10);
  }, [filteredStocks, searchQuery, showAll30]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (!clean) return;
    const upper = clean.toUpperCase();
    // If user entered a direct ticker symbol, analyze & open Deep Dive immediately
    if (/^[A-Z][A-Z0-9.-]{0,6}$/.test(upper) && onSearchTicker) {
      onSearchTicker(upper);
      setSearchQuery('');
      return;
    }
    onSearchPrompt(clean);
    onNavigateTab('top10');
  };

  const isStockInWatchlist = (ticker: string) => watchlist.some((w) => w.ticker === ticker);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 text-slate-100">
      {/* 1. COMPACT LIVE MACRO PULSE STRIP */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-4 rounded-xl luxury-surface text-xs">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar">
          {MACRO_BENCHMARKS.map((idx) => {
            const q = livePrices[idx.ticker];
            const hasPrice = typeof q?.price === 'number' && q.price > 0;
            const chg = typeof q?.changePercent === 'number' ? q.changePercent : 0;
            const isPos = chg >= 0;
            return (
              <div key={idx.ticker} className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <span className="text-slate-400 font-medium">{isHe ? idx.labelHe : idx.labelEn}</span>
                {hasPrice ? (
                  <span className="font-mono num-ltr flex items-center gap-1.5">
                    <span className="text-slate-100 font-semibold">${q.price.toFixed(2)}</span>
                    <span className={isPos ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
                      {isPos ? '+' : ''}{chg.toFixed(2)}%
                    </span>
                  </span>
                ) : (
                  <span className="font-mono text-slate-500">—</span>
                )}
              </div>
            );
          })}
        </div>

        <span className={`text-[11px] font-medium whitespace-nowrap ${marketSession.tone}`}>
          {marketSession.label}
        </span>
      </div>

      {/* 2. INVESTOR COMMAND CENTER HEADER (Focal Search + Live Portfolio Summary) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Left/Start 2 Columns: Editorial Headline & Direct Ticker Search */}
        <div className="lg:col-span-2 luxury-surface rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
              {isHe
                ? 'מרכז מחקר ודירוג מניות איכות — S&P 500 ו-NASDAQ'
                : 'US Quality Moat Equity Research & Screener'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
              {isHe
                ? 'ניתוח מניות מבוסס דוחות SEC רשמיים, מחירים חיים, תשואת הון (ROIC) ושווי הוגן משוקלל.'
                : 'Grounded in official SEC filings, live market pricing, ROIC discipline, and blended intrinsic fair value.'}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full">
            <div className="relative flex items-center bg-[#07090E]/90 border border-slate-400/[0.15] focus-within:border-[#00D8FF]/70 focus-within:shadow-[0_0_24px_-8px_rgba(0,216,255,0.45)] rounded-lg p-1 transition">
              <Search className="w-4 h-4 text-sky-400/80 mx-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isHe
                    ? 'הקלד כל סימול מניה לניתוח חי (UNH, NVDA, WDC, DUK) או סנן רשימה...'
                    : 'Enter any US ticker for live SEC audit (UNH, NVDA, WDC, DUK) or filter...'
                }
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 px-1 py-2 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 px-4 py-2 rounded-md btn-electric text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>{isHe ? 'נתח מניה' : 'Analyze'}</span>
                <ArrowRight className={`w-3.5 h-3.5 ${isHe ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </form>
        </div>

        {/* Right/End 1 Column: Live Personal Portfolio Today Card */}
        <button
          type="button"
          onClick={() => onNavigateTab('portfolio')}
          className="text-start luxury-surface luxury-interactive rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Briefcase className="w-4 h-4 text-[#00D8FF]" />
              <span>{isHe ? 'התיק האישי שלי' : 'My Portfolio'}</span>
            </div>
            <span className="text-xs text-slate-400 group-hover:text-[#00D8FF] transition flex items-center gap-1">
              <span>{isHe ? 'פתח תיק' : 'Open'}</span>
              <ChevronRight className={`w-3.5 h-3.5 ${isHe ? 'rotate-180' : ''}`} />
            </span>
          </div>

          {portfolioSummary ? (
            <div className="space-y-3 w-full">
              <div>
                <div className="text-2xl font-bold text-white font-mono num-ltr">
                  ${portfolioSummary.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {isHe
                    ? `${portfolioSummary.positionsCount} פוזיציות פעילות`
                    : `${portfolioSummary.positionsCount} active positions`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.07] text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">{isHe ? 'שינוי יומי' : 'Today'}</span>
                  <span
                    className={`font-mono num-ltr font-semibold ${
                      portfolioSummary.todayPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {portfolioSummary.todayPnL >= 0 ? '+' : ''}
                    {portfolioSummary.todayPnLPct.toFixed(2)}%
                  </span>
                </div>
                <div className="text-end">
                  <span className="text-[11px] text-slate-500 block">{isHe ? 'רווח/הפסד כולל' : 'Total Return'}</span>
                  <span
                    className={`font-mono num-ltr font-semibold ${
                      portfolioSummary.totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {portfolioSummary.totalPnL >= 0 ? '+' : ''}
                    {portfolioSummary.totalPnLPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-white">
                {isHe ? 'עקוב אחר ההחזקות שלך בזמן אמת' : 'Track your holdings live'}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isHe
                  ? 'הוסף את המניות שלך למעקב שווי תיק, רווח יומי והתראות דוחות.'
                  : 'Add positions for real-time portfolio value, daily P&L, and earnings alerts.'}
              </p>
            </div>
          )}
        </button>
      </section>

      {/* 3. DAILY NEWS & GROUNDED OPPORTUNITIES */}
      <section>
        <DailyMarketRecommendationsCard
          stocks={top30List}
          watchlist={watchlist}
          onToggleWatchlist={onToggleWatchlist}
          onAddToPortfolio={onAddToPortfolio}
          onSelectStock={onSelectStock}
          onOpenDeepDive={onOpenDeepDive}
          onNavigatePreMarket={() => onNavigateTab('premarket')}
          livePrices={livePrices}
          currentLang={currentLang}
        />
      </section>

      {/* 4. TOP RANKED COMPOUNDERS (High-Density Institutional Table + Responsive Mobile Cards) */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-white">
              {isHe ? 'דירוג מניות האיכות המובילות' : 'Top Ranked Quality Compounders'}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
              <span>
                {isHe
                  ? `מציג ${visibleStocks.length} מתוך ${filteredStocks.length} מניות`
                  : `Showing ${visibleStocks.length} of ${filteredStocks.length} stocks`}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <button
                type="button"
                onClick={() => setSelectedFilter(selectedFilter === 'buy-zone' ? 'all' : 'buy-zone')}
                className="inline-flex items-center gap-2 text-sky-300 hover:text-[#00D8FF] transition cursor-pointer"
              >
                <span>
                  {isHe
                    ? `${buyZoneStats.belowFair} מתחת לשווי הוגן (${buyZoneStats.inBuyZone} באזור קנייה)`
                    : `${buyZoneStats.belowFair} below fair value (${buyZoneStats.inBuyZone} in Buy Zone)`}
                </span>
                <span className="hidden sm:inline-block w-16 h-1.5 rounded-full bg-white/[0.08] overflow-hidden" dir="ltr">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-[#00D8FF] to-[#2563EB]"
                    style={{ width: `${buyZoneStats.pct}%` }}
                  />
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Filter */}
            <div className="flex items-center bg-[#0B0F17] p-1 rounded-lg border border-white/[0.08] text-xs overflow-x-auto no-scrollbar">
              {[
                { id: 'all', labelHe: 'הכל', labelEn: 'All' },
                { id: 'buy-zone', labelHe: 'מתחת לשווי הוגן', labelEn: 'Undervalued' },
                { id: 'nasdaq', labelHe: 'NASDAQ', labelEn: 'NASDAQ' },
                { id: 'sp500', labelHe: 'S&P 500', labelEn: 'S&P 500' },
                { id: 'tech', labelHe: 'טכנולוגיה', labelEn: 'Tech' },
                { id: 'non-tech', labelHe: 'בריאות ופיננסים', labelEn: 'Non-Tech' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedFilter(tab.id as any)}
                  className={`px-3 py-1 rounded-md font-medium transition cursor-pointer whitespace-nowrap ${
                    selectedFilter === tab.id
                      ? 'tab-electric-active font-semibold'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {isHe ? tab.labelHe : tab.labelEn}
                </button>
              ))}
            </div>

            {/* Desktop Table / Grid Toggle */}
            <div className="hidden md:flex items-center bg-[#0B0F17] p-1 rounded-lg border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  viewMode === 'table' ? 'bg-sky-500/15 text-[#00D8FF]' : 'text-slate-400 hover:text-white'
                }`}
                title={isHe ? 'תצוגת טבלה' : 'Table View'}
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  viewMode === 'grid' ? 'bg-sky-500/15 text-[#00D8FF]' : 'text-slate-400 hover:text-white'
                }`}
                title={isHe ? 'תצוגת כרטיסים' : 'Card View'}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        {viewMode === 'table' && (
          <div className="hidden md:block luxury-surface rounded-xl overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#080B11]/80 text-slate-400 font-medium">
                  <th className="py-3 px-3.5 text-center w-10">#</th>
                  <th className="py-3 px-3.5 text-start">{isHe ? 'מניה' : 'Company'}</th>
                  <th className="py-3 px-3.5 text-end">{isHe ? 'מחיר לייב' : 'Live Price'}</th>
                  <th className="py-3 px-3.5 text-center">{isHe ? 'מגמה' : 'Trend'}</th>
                  <th className="py-3 px-3.5 text-start min-w-[165px]">{isHe ? 'מחיר מול שווי הוגן' : 'Price vs Fair Value'}</th>
                  <th className="py-3 px-3.5 text-center">{isHe ? 'ציון' : 'Score'}</th>
                  <th className="py-3 px-3.5 text-center">ROIC</th>
                  <th className="py-3 px-3.5 text-center">{isHe ? 'פעולות' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {visibleStocks.map((stock) => {
                  const liveData = livePrices[stock.ticker] || livePrices[stock.ticker?.toUpperCase()];
                  const currentP =
                    liveData && typeof liveData.price === 'number' && !isNaN(liveData.price)
                      ? liveData.price
                      : parseFloat(String(stock.currentPrice || '').replace(/[^0-9.]/g, '')) || 100;
                  const changePct =
                    liveData && typeof liveData.changePercent === 'number' && !isNaN(liveData.changePercent)
                      ? liveData.changePercent
                      : 0;
                  const isPositive = changePct >= 0;
                  const rank = top30List.findIndex((s) => s.ticker === stock.ticker) + 1;
                  const inWatch = isStockInWatchlist(stock.ticker);
                  const val = calculateMultiModelValuation(stock, currentP);
                  const mosPct = val.blendedFairValue > 0 ? Math.round(((val.blendedFairValue - currentP) / val.blendedFairValue) * 100) : 0;

                  return (
                    <tr
                      key={stock.ticker}
                      onClick={() => onOpenDeepDive(stock)}
                      className="hover:bg-white/[0.03] cursor-pointer transition"
                    >
                      <td className="py-3 px-3.5 text-center font-mono num-ltr text-slate-500">
                        {rank}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <StockLogoBadge ticker={stock.ticker} name={stock.companyName} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white font-mono text-[13px]">{stock.ticker}</span>
                              <span className="text-[10px] text-slate-500 font-mono">{stock.exchange}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[160px]">
                              {stock.companyName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-end font-mono num-ltr">
                        <div className="font-semibold text-white text-[13px]">${currentP.toFixed(2)}</div>
                        <div className={`text-[11px] font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPositive ? '+' : ''}{changePct.toFixed(2)}%
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex justify-center">
                          <MiniSparkline seed={stock.ticker} changePercent={changePct} width={64} height={22} />
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="space-y-1 max-w-[190px]">
                          <div className="flex items-center justify-between text-[10px] font-mono num-ltr">
                            <span className="text-slate-400">FV ${val.blendedFairValue}</span>
                            <span className={mosPct >= 0 ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                              {mosPct >= 0 ? `-${mosPct}%` : `+${Math.abs(mosPct)}%`}
                            </span>
                          </div>
                          <PriceRangeBar
                            currentPrice={currentP}
                            lowValue={val.bearScenario.fairValue}
                            highValue={val.bullScenario.fairValue}
                            fairValue={val.blendedFairValue}
                            buyZoneThreshold={val.buyZoneThreshold}
                            compact
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <div className="flex justify-center">
                          <RadialScoreRing score={stock.investmentScore} size="sm" />
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-center font-mono num-ltr text-slate-200 font-medium">
                        {stock.financialQuality?.roicCurrent?.value || '—'}
                      </td>
                      <td className="py-3 px-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleWatchlist(stock);
                            }}
                            className={`p-1.5 rounded-md transition cursor-pointer ${
                              inWatch ? 'text-amber-400' : 'text-slate-500 hover:text-amber-300'
                            }`}
                            title={inWatch ? (isHe ? 'הסר ממעקב' : 'Remove from watchlist') : (isHe ? 'הוסף למעקב' : 'Add to watchlist')}
                          >
                            <Star className={`w-3.5 h-3.5 ${inWatch ? 'fill-amber-400' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectStock(stock)}
                            className="px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-[11px] font-medium transition cursor-pointer whitespace-nowrap"
                          >
                            {isHe ? 'תקציר' : 'Quick'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDeepDive(stock)}
                            className="px-2.5 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-200 font-semibold text-[11px] transition cursor-pointer whitespace-nowrap"
                          >
                            {isHe ? 'מחקר' : 'Deep Dive'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Mobile Automatic Card List (always shown on < md) OR Desktop Grid View */}
        <div className={`${viewMode === 'grid' ? 'grid' : 'grid md:hidden'} grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5`}>
          {visibleStocks.map((stock) => {
            const liveData = livePrices[stock.ticker] || livePrices[stock.ticker?.toUpperCase()];
            const currentP =
              liveData && typeof liveData.price === 'number' && !isNaN(liveData.price)
                ? liveData.price
                : parseFloat(String(stock.currentPrice || '').replace(/[^0-9.]/g, '')) || 100;
            const changePct =
              liveData && typeof liveData.changePercent === 'number' && !isNaN(liveData.changePercent)
                ? liveData.changePercent
                : 0;
            const isPositive = changePct >= 0;
            const inWatch = isStockInWatchlist(stock.ticker);
            const rank = top30List.findIndex((s) => s.ticker === stock.ticker) + 1;
            const val = calculateMultiModelValuation(stock, currentP);

            return (
              <div
                key={stock.ticker}
                onClick={() => onOpenDeepDive(stock)}
                className="luxury-surface luxury-interactive rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono num-ltr">
                    #{rank} · {stock.exchange} · {stock.sector}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(stock);
                    }}
                    className={`p-1 rounded-md transition cursor-pointer ${
                      inWatch ? 'text-amber-400' : 'text-slate-500 hover:text-amber-300'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${inWatch ? 'fill-amber-400' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StockLogoBadge ticker={stock.ticker} name={stock.companyName} size="md" />
                    <div className="min-w-0">
                      <div className="font-bold text-white text-sm font-mono">{stock.ticker}</div>
                      <div className="text-xs text-slate-400 truncate">{stock.companyName}</div>
                    </div>
                  </div>

                  <div className="text-end font-mono num-ltr shrink-0">
                    <div className="text-sm font-bold text-white">${currentP.toFixed(2)}</div>
                    <div className={`text-xs font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isPositive ? '+' : ''}{changePct.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <PriceRangeBar
                  currentPrice={currentP}
                  lowValue={val.bearScenario.fairValue}
                  highValue={val.bullScenario.fairValue}
                  fairValue={val.blendedFairValue}
                  buyZoneThreshold={val.buyZoneThreshold}
                  compact
                  showLabels
                />

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-xs font-mono num-ltr">
                  <div>
                    <span className="text-slate-500 font-sans block text-[10px]">{isHe ? 'ציון' : 'Score'}</span>
                    <span className="text-white font-semibold">{stock.investmentScore}/100</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans block text-[10px]">ROIC</span>
                    <span className="text-slate-200 font-semibold">{stock.financialQuality?.roicCurrent?.value || '—'}</span>
                  </div>
                  <div className="text-end">
                    <span className="text-slate-500 font-sans block text-[10px]">{isHe ? 'אזור קנייה' : 'Buy Zone'}</span>
                    <span className="text-emerald-400 font-semibold">&lt; ${val.buyZoneThreshold}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Show Top 10 vs Show All 30 Toggle */}
        {!searchQuery.trim() && filteredStocks.length > 10 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAll30(!showAll30)}
              className="px-4 py-2 rounded-lg bg-[#11141B] hover:bg-[#161B24] border border-white/[0.08] text-xs font-medium text-cyan-300 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                {showAll30
                  ? isHe ? 'הצג 10 מובילות בלבד' : 'Show Top 10 Only'
                  : isHe ? `הצג את כל ${filteredStocks.length} המניות` : `Show All ${filteredStocks.length} Stocks`}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAll30 ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )}
      </section>

      {/* 5. COLLAPSIBLE INVESTOR METHODOLOGY GUIDE */}
      <section className="border-t border-white/[0.07] pt-4">
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="w-full flex items-center justify-between text-start py-2 text-xs sm:text-sm font-medium text-slate-400 hover:text-white transition cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <span>{isHe ? 'איך נקבע הדירוג ומהם מדדי האיכות?' : 'How quality scoring and fair value metrics work'}</span>
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showGuide ? 'rotate-180' : ''}`} />
        </button>

        {showGuide && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
            {[
              {
                titleHe: 'חפיר כלכלי (Moat)',
                titleEn: 'Economic Moat',
                descHe: 'יתרון תחרותי מבני המגן על הרווחיות לאורך שנים — עלויות מעבר, מותג או יתרון רשת.',
                descEn: 'Structural competitive advantage protecting long-term returns on capital.',
              },
              {
                titleHe: 'תשואת הון (ROIC)',
                titleEn: 'Return on Capital (ROIC)',
                descHe: 'הרווח התפעולי המיוצר על כל דולר מושקע בעסק. מעל 15% מעיד על יעילות יוצאת דופן.',
                descEn: 'Operating profit generated per dollar invested in the business.',
              },
              {
                titleHe: 'שווי הוגן ואזור קנייה',
                titleEn: 'Fair Value & Buy Zone',
                descHe: 'מודל משוקלל של DCF, מכפילי שוק ו-ROIC המגדיר מרווח ביטחון לפני כניסה לפוזיציה.',
                descEn: 'Blended DCF, multiples, and ROIC fair value defining an asymmetric entry zone.',
              },
              {
                titleHe: 'ציון משוקלל (100)',
                titleEn: 'Composite Score (100)',
                descHe: 'שקלול חפיר (30%), איכות פיננסית (20%), צמיחה (20%), תמחור (15%), למניה (10%) ואנליסטים (5%).',
                descEn: 'Weighted across Moat (30%), Financial (20%), Growth (20%), Valuation (15%), Per-Share (10%), and Analysts (5%).',
              },
            ].map((item, idx) => (
              <div key={idx} className="bg-[#11141B] border border-white/[0.07] rounded-xl p-4 space-y-1">
                <h3 className="text-xs font-semibold text-white">{isHe ? item.titleHe : item.titleEn}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{isHe ? item.descHe : item.descEn}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
