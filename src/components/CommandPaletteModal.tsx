import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  ArrowUpRight,
  Home,
  Briefcase,
  Star,
  Award,
  ShieldCheck,
  Calendar,
  BellRing,
  Sunrise,
  Sunset,
  SlidersHorizontal,
  Calculator,
  FileText,
  Loader2,
} from 'lucide-react';
import { ResearchStock } from '../types';
import { MARKET_UNIVERSE_CATALOG } from '../data/marketUniverseData';
import { StockLogoBadge } from './StockLogoBadge';
import { SupportedLanguage } from '../i18n';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  stocks: ResearchStock[];
  livePrices: Record<string, { price: number; changePercent: number; changeAmount: number }>;
  onSelectTicker: (ticker: string) => void;
  onNavigateTab: (tabId: string) => void;
  isSearching: boolean;
  currentLang: SupportedLanguage;
}

interface WorkspaceShortcut {
  id: string;
  labelHe: string;
  labelEn: string;
  descHe: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

const WORKSPACE_SHORTCUTS: WorkspaceShortcut[] = [
  { id: 'home', labelHe: 'סקירה ראשית', labelEn: 'Home Command Center', descHe: 'מדדים, חדשות ודירוג מוביל', descEn: 'Macro pulse, news & top stocks', icon: Home },
  { id: 'portfolio', labelHe: 'תיק השקעות אישי', labelEn: 'Personal Portfolio', descHe: 'מעקב רווח/הפסד, החזקות ותשואה', descEn: 'Live P&L, holdings & allocation', icon: Briefcase },
  { id: 'watchlist', labelHe: 'רשימת מעקב', labelEn: 'Watchlist', descHe: 'מחירי יעד והתראות קנייה', descEn: 'Target buy prices & alerts', icon: Star },
  { id: 'top10', labelHe: 'גלאי מניות השוק', labelEn: 'Market Screener', descHe: 'סריקת S&P 500 ו-NASDAQ', descEn: 'Screen S&P 500 & NASDAQ', icon: Award },
  { id: 'top5', labelHe: 'מחקר מעמיק', labelEn: 'Deep Dive Research', descHe: 'תזכיר SEC, שווי הוגן וחפיר', descEn: 'SEC filings, fair value & moat', icon: ShieldCheck },
  { id: 'earnings', labelHe: 'יומן דוחות כספיים', labelEn: 'Earnings Calendar', descHe: 'דוחות BMO/AMC וניתוח SEC', descEn: 'BMO/AMC schedule & teardowns', icon: Calendar },
  { id: 'premarket', labelHe: 'חדשות יומיות ותגובה', labelEn: 'Daily News & Reactions', descHe: 'עדכוני שוק והערכת השפעה', descEn: 'Breaking news & reaction impact', icon: BellRing },
  { id: 'premarket_session', labelHe: 'טרום-מסחר', labelEn: 'Pre-Market Session', descHe: 'תנועות מחיר לפני הפתיחה', descEn: 'Live pre-market price moves', icon: Sunrise },
  { id: 'afterhours_session', labelHe: 'לאחר סגירה', labelEn: 'After-Hours Session', descHe: 'מסחר מאוחר לאחר דוחות', descEn: 'Live after-hours moves', icon: Sunset },
  { id: 'dcf', labelHe: 'מחשבון שווי הוגן (DCF)', labelEn: 'DCF Fair Value Model', descHe: 'הערכת שווי והנחות תזרים', descEn: 'Interactive cash flow valuation', icon: Calculator },
  { id: 'quarterly', labelHe: 'דוחות רבעוניים SEC', labelEn: 'SEC Quarterly Monitor', descHe: 'מגמות הכנסות ורווחיות', descEn: 'Quarterly SEC trend analysis', icon: FileText },
  { id: 'toolshub', labelHe: 'כל הכלים המוסדיים', labelEn: 'All Institutional Tools', descHe: '14 כלי ניתוח והערכת שווי', descEn: '14 research & valuation tools', icon: SlidersHorizontal },
];

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  stocks,
  livePrices,
  onSelectTicker,
  onNavigateTab,
  isSearching,
  currentLang,
}) => {
  const isHe = currentLang === 'he';
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      const timer = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const cleanQuery = query.trim();
  const upperQuery = cleanQuery.toUpperCase();

  const matchingStocks = useMemo(() => {
    const q = cleanQuery.toLowerCase();
    const seen = new Set<string>();
    const results: Array<{ ticker: string; name: string; sector: string; score?: number }> = [];

    const addIfMatch = (ticker: string, name: string, sector: string, score?: number) => {
      if (seen.has(ticker)) return;
      seen.add(ticker);
      results.push({ ticker, name, sector, score });
    };

    if (!q) {
      stocks.slice(0, 8).forEach((s) => addIfMatch(s.ticker, s.companyName, s.sector, s.investmentScore));
      return results;
    }

    // 1. Exact ticker matches first
    stocks.forEach((s) => {
      if (s.ticker.toLowerCase() === q) addIfMatch(s.ticker, s.companyName, s.sector, s.investmentScore);
    });
    MARKET_UNIVERSE_CATALOG.forEach((c) => {
      if (c.ticker.toLowerCase() === q) addIfMatch(c.ticker, isHe && c.nameHe ? c.nameHe : c.name, c.sector);
    });

    // 2. Partial ticker / company matches
    stocks.forEach((s) => {
      if (
        s.ticker.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
      ) {
        addIfMatch(s.ticker, s.companyName, s.sector, s.investmentScore);
      }
    });
    MARKET_UNIVERSE_CATALOG.forEach((c) => {
      if (
        c.ticker.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.nameHe && c.nameHe.toLowerCase().includes(q)) ||
        c.sector.toLowerCase().includes(q)
      ) {
        addIfMatch(c.ticker, isHe && c.nameHe ? c.nameHe : c.name, c.sector);
      }
    });

    return results.slice(0, 8);
  }, [cleanQuery, stocks, isHe]);

  const matchingWorkspaces = useMemo(() => {
    const q = cleanQuery.toLowerCase();
    if (!q) return WORKSPACE_SHORTCUTS.slice(0, 6);
    return WORKSPACE_SHORTCUTS.filter(
      (w) =>
        w.labelHe.toLowerCase().includes(q) ||
        w.labelEn.toLowerCase().includes(q) ||
        w.descHe.toLowerCase().includes(q) ||
        w.descEn.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [cleanQuery]);

  if (!isOpen) return null;

  const isDirectTickerValid = /^[A-Z][A-Z0-9.-]{0,6}$/.test(upperQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanQuery) return;
    if (matchingStocks.length > 0 && matchingStocks[0].ticker === upperQuery) {
      onSelectTicker(matchingStocks[0].ticker);
      onClose();
      return;
    }
    if (isDirectTickerValid) {
      onSelectTicker(upperQuery);
      onClose();
      return;
    }
    if (matchingStocks.length > 0) {
      onSelectTicker(matchingStocks[0].ticker);
      onClose();
      return;
    }
    if (matchingWorkspaces.length > 0) {
      onNavigateTab(matchingWorkspaces[0].id);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isHe ? 'חיפוש מהיר' : 'Quick Command Search'}
    >
      <div
        className="w-full max-w-2xl bg-[#11141B] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          {isSearching ? (
            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isHe
                ? 'חפש כל סימול מניה בארה״ב (NVDA, UNH, WDC, DUK) או עבור למסך...'
                : 'Search any US ticker (NVDA, UNH, WDC, DUK) or jump to workspace...'
            }
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
              aria-label={isHe ? 'נקה' : 'Clear'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-slate-400 bg-white/[0.05] border border-white/10 rounded">
            ESC
          </kbd>
        </form>

        {/* Results Container */}
        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3 no-scrollbar">
          {/* Direct Live SEC Analysis Action when user types any ticker */}
          {isDirectTickerValid && !matchingStocks.some((s) => s.ticker === upperQuery) && (
            <button
              type="button"
              onClick={() => {
                onSelectTicker(upperQuery);
                onClose();
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-between text-start transition cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center font-mono text-xs font-bold text-cyan-300 shrink-0">
                  {upperQuery.slice(0, 4)}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">
                    {isHe ? `נתח מניה חיה מהבורסה ו-SEC: ${upperQuery}` : `Run live SEC & market analysis: ${upperQuery}`}
                  </div>
                  <div className="text-xs text-slate-400">
                    {isHe ? 'שליפת מחיר לייב, דוחות SEC ומחיר יעד אנליסטים' : 'Fetch live quote, SEC filings & analyst target'}
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-cyan-400 shrink-0" />
            </button>
          )}

          {/* Stocks Section */}
          {matchingStocks.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">
                {cleanQuery ? (isHe ? 'מניות תואמות' : 'Matching Equities') : (isHe ? 'מניות מובילות' : 'Top Equities')}
              </div>
              {matchingStocks.map((item) => {
                const live = livePrices[item.ticker];
                const hasPrice = typeof live?.price === 'number' && !isNaN(live.price);
                const chg = typeof live?.changePercent === 'number' ? live.changePercent : 0;
                const isPos = chg >= 0;

                return (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => {
                      onSelectTicker(item.ticker);
                      onClose();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-white/[0.05] flex items-center justify-between gap-3 text-start transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StockLogoBadge ticker={item.ticker} name={item.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-white">{item.ticker}</span>
                          <span className="text-xs text-slate-400 truncate">{item.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {item.sector}
                          {typeof item.score === 'number' && (
                            <>
                              {' · '}
                              <span className="font-mono text-slate-400">{item.score}/100</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {hasPrice && (
                      <div className="text-end font-mono num-ltr shrink-0">
                        <div className="text-xs font-semibold text-white">${live.price.toFixed(2)}</div>
                        <div className={`text-[11px] font-medium ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPos ? '+' : ''}{chg.toFixed(2)}%
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Workspaces Section */}
          {matchingWorkspaces.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-white/[0.06]">
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">
                {isHe ? 'מסכים וכלים' : 'Workspaces & Tools'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {matchingWorkspaces.map((ws) => {
                  const Icon = ws.icon;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        onNavigateTab(ws.id);
                        onClose();
                      }}
                      className="px-3 py-2 rounded-xl hover:bg-white/[0.05] flex items-center gap-2.5 text-start transition cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-200 truncate">
                          {isHe ? ws.labelHe : ws.labelEn}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {isHe ? ws.descHe : ws.descEn}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Minimal Footer Hint */}
        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#0D1017] flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {isHe ? 'הקלד כל סימול מניה בארה״ב ולחץ Enter לניתוח מיידי' : 'Type any US stock ticker and press Enter to analyze'}
          </span>
          <span className="font-mono num-ltr hidden sm:inline">Enter ↵</span>
        </div>
      </div>
    </div>
  );
};
