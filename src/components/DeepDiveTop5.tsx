import React, { useState, useEffect, useMemo } from 'react';
import { ResearchStock, WatchlistItem } from '../types';
import { StockLogoBadge } from './StockLogoBadge';
import { StockLiveChart } from './StockLiveChart';
import { QuickActionPlusMenu } from './QuickActionPlusMenu';
import { PriceRangeBar } from './PriceRangeBar';
import { RadialScoreRing } from './RadialScoreRing';
import { SupportedLanguage } from '../i18n';
import { localizeStock } from '../data/stockLocalization';
import { getResearchStock } from '../data/researchStockGenerator';
import { getStockCompetitiveProfile } from '../data/thesisAndCompetitiveData';
import { SeniorAnalystRankings } from './SeniorAnalystRankings';
import { ShareStockReportModal } from './ShareStockReportModal';
import { CompanyProfileSection } from './CompanyProfileSection';
import {
  Shield,
  TrendingUp,
  Activity,
  DollarSign,
  Users,
  AlertTriangle,
  Target,
  FileText,
  ArrowRight,
  Printer,
  Share2,
  BarChart3,
} from 'lucide-react';

interface DeepDiveTop5Props {
  top5Stocks: ResearchStock[];
  allStocks?: ResearchStock[];
  selectedStock?: ResearchStock;
  onSelectStock: (stock: ResearchStock) => void;
  watchlist?: WatchlistItem[];
  onToggleWatchlist?: (stock: ResearchStock) => void;
  onAddToPortfolio?: (stock: ResearchStock) => void;
  currentLang?: SupportedLanguage;
  livePrices?: Record<string, { price: number; changePercent: number; changeAmount: number }>;
}

type DeepDiveInnerTab = 'overview' | 'valuation' | 'financials' | 'moat' | 'analysts';

export const DeepDiveTop5: React.FC<DeepDiveTop5Props> = ({
  top5Stocks,
  allStocks = [],
  selectedStock,
  onSelectStock,
  watchlist = [],
  onToggleWatchlist,
  onAddToPortfolio,
  currentLang = 'he',
  livePrices = {},
}) => {
  const [activeStockTicker, setActiveStockTicker] = useState<string>(
    selectedStock?.ticker || top5Stocks[0]?.ticker || 'UNH'
  );
  const [innerTab, setInnerTab] = useState<DeepDiveInnerTab>('overview');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  useEffect(() => {
    if (selectedStock?.ticker && selectedStock.ticker !== activeStockTicker) {
      setActiveStockTicker(selectedStock.ticker);
    }
  }, [selectedStock?.ticker, activeStockTicker]);

  const rawStock =
    (selectedStock && selectedStock.ticker === activeStockTicker ? selectedStock : undefined) ||
    allStocks.find((s) => s.ticker === activeStockTicker) ||
    top5Stocks.find((s) => s.ticker === activeStockTicker) ||
    getResearchStock(activeStockTicker) ||
    top5Stocks[0] ||
    selectedStock;

  const availableStocks = useMemo(() => {
    const list: ResearchStock[] = [...top5Stocks];
    if (selectedStock && !list.some((s) => s.ticker === selectedStock.ticker)) {
      list.unshift(selectedStock);
    }
    allStocks.forEach((s) => {
      if (!list.some((existing) => existing.ticker === s.ticker)) {
        list.push(s);
      }
    });
    return list;
  }, [top5Stocks, selectedStock, allStocks]);

  if (!rawStock) return null;

  const currentStock = localizeStock(rawStock, currentLang);
  const isHe = currentLang === 'he';
  const livePriceInfo = livePrices[currentStock.ticker] || livePrices[currentStock.ticker.toUpperCase()];

  const parsedStockPrice = parseFloat(currentStock.currentPrice.replace(/[^0-9.]/g, ''));
  const currentPriceNum =
    typeof livePriceInfo?.price === 'number' && livePriceInfo.price > 0
      ? livePriceInfo.price
      : !isNaN(parsedStockPrice) && parsedStockPrice > 0
      ? parsedStockPrice
      : 100;
  const changePct = typeof livePriceInfo?.changePercent === 'number' ? livePriceInfo.changePercent : 0;
  const isPos = changePct >= 0;

  const profile = getStockCompetitiveProfile(rawStock, currentPriceNum);
  const valResult = profile?.valuationBreakdown;
  const fairValue = valResult?.blendedFairValue || profile?.fairValueMidpoint || Math.round(currentPriceNum * 1.15);
  const buyZone = profile?.buyZoneThreshold || Math.round(fairValue * 0.85);
  const marginOfSafety = fairValue > 0 ? Math.round(((fairValue - currentPriceNum) / fairValue) * 100) : 0;
  const perShareData = currentStock.perShare || currentStock.perShareValueCreation;

  const innerTabs: Array<{ id: DeepDiveInnerTab; labelHe: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', labelHe: 'סקירה וגרף', labelEn: 'Overview & Chart', icon: BarChart3 },
    { id: 'valuation', labelHe: 'שווי הוגן ותרחישים', labelEn: 'Valuation & Scenarios', icon: Target },
    { id: 'financials', labelHe: 'דוחות SEC ואיכות', labelEn: 'SEC Financials', icon: Activity },
    { id: 'moat', labelHe: 'חפיר וסיכונים', labelEn: 'Moat & Risks', icon: Shield },
    { id: 'analysts', labelHe: 'אנליסטים', labelEn: 'Analysts', icon: Users },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Stock Switcher Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {availableStocks.slice(0, 6).map((stock) => {
            const isSelected = stock.ticker === activeStockTicker;
            return (
              <button
                key={stock.ticker}
                type="button"
                id={`btn-select-deepdive-${stock.ticker}`}
                onClick={() => {
                  setActiveStockTicker(stock.ticker);
                  onSelectStock(stock);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
                  isSelected
                    ? 'tab-electric-active'
                    : 'bg-[#0D1118] text-slate-400 border-white/[0.08] hover:text-white hover:border-sky-400/35'
                }`}
              >
                <StockLogoBadge ticker={stock.ticker} size="xs" />
                <span>{stock.ticker}</span>
              </button>
            );
          })}
        </div>

        <select
          value={activeStockTicker}
          onChange={(e) => {
            const targetTicker = e.target.value;
            setActiveStockTicker(targetTicker);
            const found = availableStocks.find((s) => s.ticker === targetTicker) || getResearchStock(targetTicker);
            if (found) onSelectStock(found);
          }}
          className="bg-[#11141B] text-slate-200 text-xs border border-white/[0.1] rounded-lg px-3 py-1.5 outline-none hover:border-cyan-500/60 cursor-pointer shrink-0"
          aria-label={isHe ? 'בחר מניה לניתוח' : 'Select stock'}
        >
          {availableStocks.map((s) => (
            <option key={s.ticker} value={s.ticker} className="bg-[#11141B] text-slate-100">
              {s.ticker} — {s.companyName} ({s.investmentScore}/100)
            </option>
          ))}
        </select>
      </div>

      {/* Sticky Electric Obsidian Stock Header */}
      <div className="sticky top-14 z-10 luxury-surface backdrop-blur-xl rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Identity + Live Price */}
          <div className="flex items-center gap-3.5 min-w-0">
            <StockLogoBadge ticker={currentStock.ticker} name={currentStock.companyName} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight">
                  {currentStock.ticker}
                </h1>
                <span className="text-sm text-slate-300 font-medium truncate">{currentStock.companyName}</span>
                <span className="text-xs font-mono text-slate-500">{currentStock.exchange}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
                <span>{currentStock.sector}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono num-ltr text-slate-300">{currentStock.marketCap}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-medium">{currentStock.finalVerdict}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono num-ltr text-slate-500">{currentStock.analysisDate}</span>
              </div>
            </div>
          </div>

          {/* Right Key Figures + Radial Score Gauge + Unified Actions */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4">
            <div className="flex items-center gap-5 font-mono num-ltr">
              <div>
                <div className="text-[11px] font-sans text-slate-500">{isHe ? 'מחיר לייב' : 'Live Price'}</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-white">${currentPriceNum.toFixed(2)}</span>
                  <span className={`text-xs font-semibold ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isPos ? '+' : ''}{changePct.toFixed(2)}%
                  </span>
                </div>
              </div>

              <div className="h-8 w-px bg-white/[0.08]" aria-hidden="true" />

              <div>
                <div className="text-[11px] font-sans text-slate-500">{isHe ? 'שווי הוגן' : 'Fair Value'}</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-bold text-electric-glow">${fairValue}</span>
                  <span className={`text-xs font-semibold ${marginOfSafety >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {marginOfSafety >= 0 ? `+${marginOfSafety}%` : `${marginOfSafety}%`}
                  </span>
                </div>
              </div>

              <div className="hidden sm:block h-8 w-px bg-white/[0.08]" aria-hidden="true" />

              <div className="hidden sm:flex items-center">
                <RadialScoreRing
                  score={currentStock.investmentScore}
                  size="md"
                  label={isHe ? 'ציון איכות' : 'Quality'}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onToggleWatchlist && onAddToPortfolio && (
                <QuickActionPlusMenu
                  stock={rawStock}
                  watchlist={watchlist}
                  onToggleWatchlist={onToggleWatchlist}
                  onAddToPortfolio={onAddToPortfolio}
                  currentLang={currentLang}
                  size="md"
                />
              )}
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] hover:border-sky-400/35 text-slate-200 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={isHe ? 'שתף דוח מניה' : 'Share report'}
              >
                <Share2 className="w-3.5 h-3.5 text-[#00D8FF]" />
                <span>{isHe ? 'שתף' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                id="print-memo-btn"
                className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-300 hover:text-white transition cursor-pointer"
                title={isHe ? 'הדפס / שמור PDF' : 'Print / Save PDF'}
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Inner Navigation Tabs */}
        <div className="flex items-center gap-1.5 pt-3 border-t border-white/[0.07] overflow-x-auto no-scrollbar">
          {innerTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = innerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInnerTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'tab-electric-active font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#00D8FF]' : ''}`} />
                <span>{isHe ? tab.labelHe : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW & CHART */}
      {innerTab === 'overview' && (
        <div className="space-y-5 animate-fadeIn">
          {/* 6-Category Weighted Score Strip (Flat Hairline Grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-white/[0.07] bg-[#11141B] border border-white/[0.08] rounded-xl overflow-hidden">
            {[
              { labelHe: 'חפיר כלכלי (30%)', labelEn: 'Moat (30%)', val: currentStock.moatScore },
              { labelHe: 'איכות פיננסית (20%)', labelEn: 'Financial (20%)', val: currentStock.financialQualityScore },
              { labelHe: 'צמיחה (20%)', labelEn: 'Growth (20%)', val: currentStock.growthScore },
              { labelHe: 'שווי ותמחור (15%)', labelEn: 'Valuation (15%)', val: currentStock.valuationScore },
              { labelHe: 'ערך למניה (10%)', labelEn: 'Per-Share (10%)', val: currentStock.perShareScore },
              { labelHe: 'אנליסטים (5%)', labelEn: 'Analyst (5%)', val: currentStock.analystScore },
            ].map((item, idx) => (
              <div key={idx} className="p-3.5 text-center">
                <div className="text-[11px] text-slate-400">{isHe ? item.labelHe : item.labelEn}</div>
                <div className="text-base font-bold text-white font-mono num-ltr mt-1">
                  {item.val}<span className="text-xs text-slate-500">/100</span>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Live Price Chart */}
          <StockLiveChart
            ticker={currentStock.ticker}
            companyName={currentStock.companyName}
            currentPrice={currentStock.currentPrice}
            expected5YCAGR={currentStock.expected5YCAGRRange}
            liveTickPrice={livePriceInfo?.price}
            liveChangePercent={livePriceInfo?.changePercent}
            currentLang={currentLang}
          />

          {/* Investment Thesis + Core Inclusion */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>{isHe ? 'תזת השקעה מרכזית' : 'Core Investment Thesis'}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {currentStock.investmentThesisSummary}
            </p>
            <div className="pt-3 border-t border-white/[0.07] text-xs">
              <span className="text-slate-500 font-medium block mb-1">
                {isHe ? 'גורם מרכזי לבחירה במאגר האיכות' : 'Primary Universe Inclusion Driver'}
              </span>
              <p className="text-slate-200 leading-relaxed">{currentStock.whyInTopUniverse}</p>
            </div>
          </div>

          {/* Company Profile */}
          <CompanyProfileSection stock={currentStock} currentLang={currentLang} />
        </div>
      )}

      {/* TAB 2: VALUATION & SCENARIOS */}
      {innerTab === 'valuation' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Fair Value & Buy Zone Panel */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div>
                <h2 className="text-base font-bold text-white">
                  {isHe ? 'הערכת שווי משוקללת (DCF + מכפילים + ROIC)' : 'Blended Intrinsic Valuation (3-Model Consensus)'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isHe ? 'השוואת מחיר השוק הנוכחי מול השווי ההוגן ואזור הקנייה המומלץ' : 'Current market price vs blended fair value and target buy zone'}
                </p>
              </div>
              <span className="text-xs font-mono num-ltr text-slate-400">
                {isHe ? 'ציון תמחור:' : 'Valuation Score:'} <strong className="text-white">{currentStock.valuation.score}/100</strong>
              </span>
            </div>

            {/* 4 Key Valuation KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono num-ltr">
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'שווי הוגן משוקלל' : 'Blended Fair Value'}</span>
                <div className="text-2xl font-bold text-cyan-300 mt-1">${fairValue}</div>
                <span className="text-[11px] font-sans text-slate-500">{isHe ? 'שווי פנימי מוסדי' : 'Intrinsic target'}</span>
              </div>
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'מרווח ביטחון' : 'Margin of Safety'}</span>
                <div className={`text-2xl font-bold mt-1 ${marginOfSafety >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {marginOfSafety >= 0 ? `+${marginOfSafety}%` : `${marginOfSafety}%`}
                </div>
                <span className="text-[11px] font-sans text-slate-500">
                  {marginOfSafety >= 0 ? (isHe ? 'הנחה מהשווי ההוגן' : 'Discount to fair value') : (isHe ? 'פרמיה מעל השווי' : 'Premium to fair value')}
                </span>
              </div>
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'אזור קנייה מומלץ' : 'Target Buy Zone'}</span>
                <div className="text-2xl font-bold text-emerald-400 mt-1">&lt; ${buyZone}</div>
                <span className="text-[11px] font-sans text-slate-500">{isHe ? 'כניסה עם מרווח ביטחון' : 'Asymmetric entry'}</span>
              </div>
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'מזומן נטו למניה' : 'Net Cash / Share'}</span>
                <div className={`text-2xl font-bold mt-1 ${valResult && valResult.evBridge.netCashPerShare >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {valResult ? `${valResult.evBridge.netCashPerShare >= 0 ? '+' : ''}$${valResult.evBridge.netCashPerShare}` : '$0.00'}
                </div>
                <span className="text-[11px] font-sans text-slate-500">{isHe ? 'גשר EV לשווי מניות' : 'EV to Equity bridge'}</span>
              </div>
            </div>

            {/* Visual Price vs Bear / Base / Bull Range Bar */}
            {valResult && (
              <div className="pt-4 border-t border-white/[0.07]">
                <PriceRangeBar
                  currentPrice={currentPriceNum}
                  lowValue={valResult.bearScenario.fairValue}
                  highValue={valResult.bullScenario.fairValue}
                  fairValue={valResult.blendedFairValue}
                  buyZoneThreshold={buyZone}
                  showLabels
                  lowLabel="Bear"
                  highLabel="Bull"
                />
              </div>
            )}

            {/* Multiples Strip */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/[0.07] font-mono num-ltr">
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'מכפיל רווח (TTM P/E)' : 'Trailing P/E'}</span>
                <div className="text-base font-bold text-white mt-0.5">{currentStock.valuation.peTTM.value}</div>
              </div>
              <div>
                <span className="text-xs font-sans text-slate-400 block">{isHe ? 'מכפיל עתידי (Fwd P/E)' : 'Forward P/E'}</span>
                <div className="text-base font-bold text-cyan-300 mt-0.5">{currentStock.valuation.forwardPE.value}</div>
              </div>
              <div>
                <span className="text-xs font-sans text-slate-400 block">EV / FCF</span>
                <div className="text-base font-bold text-white mt-0.5">{currentStock.valuation.evToFCF.value}</div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.07] text-xs space-y-1">
              <div className="text-slate-400">
                {isHe ? 'הקשר היסטורי:' : 'Historical Context:'}{' '}
                <strong className="text-slate-200 font-medium">{currentStock.valuation.historicalPercentile5Y}</strong>
              </div>
              <p className="text-slate-400 leading-relaxed">{currentStock.valuation.peerComparisonNotes}</p>
            </div>
          </div>

          {/* 3-Scenario 2-Year Return Matrix */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
              <h3 className="text-base font-bold text-white">
                {isHe ? 'תרחישי תשואה צפויה לשנתיים (שלילי · בסיס · אופטימי)' : '2-Year Return Scenarios (Bear · Base · Bull)'}
              </h3>
              <span className="font-mono num-ltr text-sm font-semibold text-emerald-400">
                {currentStock.scenarios.expected5YCAGRRange}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-white/[0.07]">
              {[
                {
                  key: 'bear',
                  title: isHe ? 'תרחיש שמרני (Bear)' : 'Bear Case',
                  tone: 'text-rose-400',
                  data: currentStock.scenarios.bearCase,
                  fv: valResult?.bearScenario.fairValue,
                },
                {
                  key: 'base',
                  title: isHe ? 'תרחיש בסיס (Base)' : 'Base Case',
                  tone: 'text-cyan-300',
                  data: currentStock.scenarios.baseCase,
                  fv: valResult?.baseScenario.fairValue,
                },
                {
                  key: 'bull',
                  title: isHe ? 'תרחיש אופטימי (Bull)' : 'Bull Case',
                  tone: 'text-emerald-400',
                  data: currentStock.scenarios.bullCase,
                  fv: valResult?.bullScenario.fairValue,
                },
              ].map((sc, idx) => (
                <div
                  key={sc.key}
                  className={`py-4 md:py-1 space-y-3 ${idx === 0 ? 'md:pe-5' : idx === 1 ? 'md:px-5' : 'md:ps-5'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${sc.tone}`}>{sc.title}</span>
                    <span className={`text-sm font-bold font-mono num-ltr ${sc.tone}`}>
                      {sc.data.expectedCAGR} CAGR
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    {sc.fv && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">{isHe ? 'שווי הוגן בתרחיש' : 'Scenario FV'}</span>
                        <span className="font-mono num-ltr font-semibold text-white">${sc.fv}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">{isHe ? 'צמיחת הכנסות' : 'Rev Growth'}</span>
                      <span className="font-mono num-ltr text-slate-200">{sc.data.revenueGrowthCAGR}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{isHe ? 'מרווח תפעולי ביציאה' : 'Exit Op Margin'}</span>
                      <span className="font-mono num-ltr text-slate-200">{sc.data.operatingMarginExit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{isHe ? 'מכפיל יציאה' : 'Exit Multiple'}</span>
                      <span className="font-mono num-ltr text-slate-200">{sc.data.exitMultiplePE} P/E</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-white/[0.06]">
                    {sc.data.assumptions}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SEC FINANCIALS & PER-SHARE VALUE */}
      {innerTab === 'financials' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-fadeIn">
          {/* Financial Quality */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2 text-white font-semibold text-sm">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>{isHe ? 'איכות פיננסית ודוחות SEC' : 'Financial Quality & SEC Filings'}</span>
              </div>
              <span className="text-xs font-mono num-ltr text-slate-400">
                {currentStock.financialQuality.score}/100
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-slate-400 block">{isHe ? 'תשואת הון (ROIC מול WACC)' : 'ROIC vs WACC'}</span>
                <div className="text-base font-bold font-mono num-ltr text-emerald-400">
                  {currentStock.financialQuality.roicCurrent.value}
                </div>
                <div className="text-[11px] text-slate-500 font-mono num-ltr">
                  WACC {currentStock.financialQuality.wacc} · {currentStock.financialQuality.roicCurrent.period}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-slate-400 block">{isHe ? 'תזרים מזומנים חופשי (FCF)' : 'Free Cash Flow'}</span>
                <div className="text-base font-bold font-mono num-ltr text-white">
                  {currentStock.financialQuality.fcfTTM.value}
                </div>
                <div className="text-[11px] text-slate-500 font-mono num-ltr">
                  Margin {currentStock.financialQuality.fcfMargin.value} · Conv {currentStock.financialQuality.fcfConversionRate}
                </div>
              </div>

              <div className="space-y-1 pt-3 border-t border-white/[0.06]">
                <span className="text-xs text-slate-400 block">{isHe ? 'מזומנים מול חוב (מאזן)' : 'Cash vs. Debt (Balance Sheet)'}</span>
                <div className="text-sm font-semibold font-mono num-ltr text-cyan-300">
                  {isHe ? 'קופה:' : 'Cash:'} {currentStock.financialQuality.cashAndEquivalents?.value || 'N/A'} | {isHe ? 'חוב נקי:' : 'Net Debt:'} {currentStock.financialQuality.netDebt.value}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isHe ? 'מינוף Net Debt/EBITDA:' : 'Leverage:'} {currentStock.financialQuality.netDebtToEBITDA.value} ({currentStock.financialQuality.balanceSheetHealth})
                </div>
              </div>
              <div className="space-y-1 pt-3 border-t border-white/[0.06]">
                <span className="text-xs text-slate-400 block">{isHe ? 'שיעורי רווחיות ומגמה' : 'Profitability Margins & Trend'}</span>
                <div className="text-sm font-semibold font-mono num-ltr text-slate-200">
                  Gross {currentStock.financialQuality.grossMargin.value} | Op {currentStock.financialQuality.operatingMargin.value}
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                  <span>📈 {isHe ? 'מגמת שוליים: התרחבות סלקטיבית (Expansion)' : 'Margin Trend: Selective Expansion'}</span>
                </div>
              </div>
              <div className="space-y-1 pt-3 border-t border-white/[0.06]">
                <span className="text-xs text-slate-400 block">{isHe ? 'הכנסות קדימה ותחזית NTM' : 'Forward Revenue & NTM Outlook'}</span>
                <div className="text-sm font-semibold font-mono num-ltr text-cyan-400">
                  5Y CAGR {currentStock.growth.revenueCAGR5Y.value}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isHe ? 'עקביות צמיחה:' : 'Consistency:'} {currentStock.growth.consistencyYearsGrowth}
                </div>
              </div>
            </div>
          </div>

          {/* Per-Share Value Creation */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2 text-white font-semibold text-sm">
                <DollarSign className="w-4 h-4 text-cyan-400" />
                <span>{isHe ? 'יצירת ערך למניה ודילול' : 'Per-Share Value Creation'}</span>
              </div>
              <span className="text-xs font-mono num-ltr text-slate-400">
                {perShareData?.score ?? currentStock.perShareScore ?? 90}/100
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-400 block">{isHe ? 'צמיחת EPS ל-5 שנים' : '5Y EPS CAGR'}</span>
                <div className="text-base font-bold font-mono num-ltr text-emerald-400 mt-0.5">
                  {perShareData?.epsCAGR5Y?.value || '—'}
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">{isHe ? 'צמיחת FCF למניה' : '5Y FCF/Share CAGR'}</span>
                <div className="text-base font-bold font-mono num-ltr text-emerald-400 mt-0.5">
                  {perShareData?.fcfPerShareCAGR5Y?.value || '—'}
                </div>
              </div>
              <div className="pt-3 border-t border-white/[0.06]">
                <span className="text-xs text-slate-400 block">{isHe ? 'שינוי במספר מניות (5Y)' : '5Y Share Count Change'}</span>
                <div className="text-sm font-semibold font-mono num-ltr text-cyan-300 mt-0.5">
                  {perShareData?.sharesOutstandingChange5Y || '—'}
                </div>
              </div>
              <div className="pt-3 border-t border-white/[0.06]">
                <span className="text-xs text-slate-400 block">{isHe ? 'תגמול במניות (SBC)' : 'SBC / Revenue'}</span>
                <div className="text-sm font-semibold font-mono num-ltr text-slate-200 mt-0.5">
                  {perShareData?.sbcAsPercentRevenue || '—'}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed pt-3 border-t border-white/[0.06]">
              {perShareData?.truePerShareCreationVerdict || (isHe ? 'צמיחה עקבית בערך למניה.' : 'Consistent per-share compounding.')}
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: MOAT, GROWTH CATALYSTS & RISKS */}
      {innerTab === 'moat' && (
        <div className="space-y-5 animate-fadeIn">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Moat Breakdown */}
            <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
                <div className="flex items-center gap-2 text-white font-semibold text-sm">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <span>{isHe ? 'חפיר כלכלי ועוצמת שוק' : 'Economic Moat & Market Power'}</span>
                </div>
                <span className="text-xs font-mono num-ltr text-emerald-400">
                  {currentStock.moat.score}/100 · {currentStock.moat.trend}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-cyan-300 font-semibold block mb-1">
                    {isHe ? 'מדוע החפיר קיים ומוגן?' : 'Why does this moat endure?'}
                  </span>
                  <p className="text-slate-300 leading-relaxed">{currentStock.moat.whyExists}</p>
                </div>

                <div className="pt-3 border-t border-white/[0.06]">
                  <span className="text-rose-400 font-semibold block mb-1">
                    {isHe ? 'מה עלול לפגוע בחפיר?' : 'Key Moat Threats'}
                  </span>
                  <p className="text-slate-300 leading-relaxed">{currentStock.moat.whatCouldDestroyIt}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/[0.06]">
                  <div>
                    <span className="text-slate-500 block mb-0.5">{isHe ? 'עלויות מעבר' : 'Switching Costs'}</span>
                    <p className="text-slate-200 leading-relaxed">{currentStock.moat.switchingCosts.details}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">{isHe ? 'כוח תמחור' : 'Pricing Power'}</span>
                    <p className="text-slate-200 leading-relaxed">{currentStock.moat.pricingPower.evidence}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Growth Runway */}
            <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
                <div className="flex items-center gap-2 text-white font-semibold text-sm">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>{isHe ? 'מנועי צמיחה ושוק יעד (TAM)' : 'Growth Runway & TAM'}</span>
                </div>
                <span className="text-xs font-mono num-ltr text-slate-300">
                  {currentStock.growth.growthRunwayScore}/100
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">{isHe ? 'שוק יעד כולל (TAM)' : 'Addressable Market'}</span>
                  <p className="text-slate-200 leading-relaxed">{currentStock.growth.tamAndMarketPenetration}</p>
                </div>

                <div className="pt-3 border-t border-white/[0.06]">
                  <span className="text-slate-500 block mb-0.5">{isHe ? 'עקביות צמיחת הכנסות' : 'Revenue Consistency'}</span>
                  <div className="text-emerald-400 font-semibold font-mono num-ltr">
                    {currentStock.growth.consistencyYearsGrowth} · 5Y CAGR {currentStock.growth.revenueCAGR5Y.value}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] space-y-1.5">
                  <span className="text-slate-500 block">{isHe ? 'זרזי צמיחה עיקריים' : 'Key Growth Catalysts'}</span>
                  {currentStock.fiveYearGrowthDrivers.map((drv, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-slate-300">
                      <ArrowRight className={`w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0 ${isHe ? 'rotate-180' : ''}`} />
                      <span className="leading-relaxed">{drv}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Red Flags & Value Trap */}
          <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2 text-white font-semibold text-sm">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>{isHe ? 'דגלים אדומים ומנוע סינון מלכודות ערך' : 'Red Flags & Value Trap Check'}</span>
              </div>
              <span className="text-xs font-mono num-ltr text-emerald-400">
                {isHe ? 'ציון סיכון:' : 'Trap Score:'} {currentStock.valueTrap.trapScore}/100
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {currentStock.redFlags.map((flag, idx) => (
                <div key={idx} className="space-y-1.5 pb-3 border-b border-white/[0.06] last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">{flag.title}</span>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {flag.category} · {flag.severity}
                    </span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">{flag.description}</p>
                  <div className="text-slate-300 text-[11px]">
                    <span className="text-slate-500">{isHe ? 'השפעה: ' : 'Impact: '}</span>
                    {flag.impact}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ANALYSTS & CONSENSUS */}
      {innerTab === 'analysts' && (
        <div className="bg-[#11141B] border border-white/[0.08] rounded-xl p-5 space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
            <div className="flex items-center gap-2 text-white font-semibold text-base">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>{isHe ? 'קונצנזוס אנליסטים ופער ציפיות' : 'Wall Street Consensus & Expectations Gap'}</span>
            </div>
            <span className="text-xs font-mono num-ltr text-cyan-300">
              {currentStock.analysts.consensus} · {currentStock.analysts.analystCoverageCount} {isHe ? 'אנליסטים' : 'analysts'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs pb-4 border-b border-white/[0.07]">
            <div>
              <span className="text-slate-500 block">{isHe ? 'מחיר יעד קונצנזוס (12 חודשים)' : '12M Consensus Target'}</span>
              <div className="text-lg font-bold font-mono num-ltr text-emerald-400 mt-1">
                {currentStock.analysts.averagePriceTarget.value}{' '}
                <span className="text-xs font-medium text-slate-400">({currentStock.analysts.impliedAnalystUpside})</span>
              </div>
            </div>
            <div>
              <span className="text-slate-500 block">{isHe ? 'עדכוני תחזית (30/90 יום)' : '30D / 90D EPS Revisions'}</span>
              <div className="text-sm font-semibold text-white mt-1">
                {currentStock.analysts.epsRevisions30D}
              </div>
            </div>
            <div>
              <span className="text-slate-500 block">{isHe ? 'פער ציפיות מול השוק' : 'Expectations Gap'}</span>
              <p className="text-slate-300 mt-1 leading-relaxed">{currentStock.analysts.expectationsGap.explanation}</p>
            </div>
          </div>

          <SeniorAnalystRankings
            stock={rawStock}
            livePrice={currentPriceNum}
            currentLang={currentLang}
            intrinsicFairValue={fairValue}
          />
        </div>
      )}

      {/* Share Stock Report Modal */}
      {rawStock && (
        <ShareStockReportModal
          stock={rawStock}
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          currentLang={currentLang}
          livePrice={currentPriceNum}
        />
      )}
    </div>
  );
};
