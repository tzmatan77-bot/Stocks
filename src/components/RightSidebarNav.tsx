import React, { useState, useMemo } from 'react';
import {
  Search,
  Award,
  Briefcase,
  Star,
  ChevronDown,
  Globe,
  Home,
  SlidersHorizontal,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Calendar,
  BellRing,
  X,
  Play,
  Pause,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { SupportedLanguage, SUPPORTED_LANGUAGES } from '../i18n';
import { StockLogoBadge } from './StockLogoBadge';
import { WatchlistItem } from '../types';

interface RightSidebarNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSearchTicker: (ticker: string) => void;
  onOpenCommandPalette?: () => void;
  isSearching: boolean;
  onSelectStock: (ticker: string) => void;
  onLaunchStockTool?: (ticker: string, toolTab: string) => void;
  portfolioCount: number;
  watchlistCount: number;
  watchlist?: WatchlistItem[];
  isLiveStreaming: boolean;
  onToggleLiveStream: () => void;
  onManualRefreshPrices: () => void;
  livePrices: Record<string, { price: number; changePercent: number; changeAmount: number }>;
  currentLang: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const RightSidebarNav: React.FC<RightSidebarNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenCommandPalette,
  onSelectStock,
  portfolioCount,
  watchlistCount,
  watchlist,
  isLiveStreaming,
  onToggleLiveStream,
  livePrices,
  currentLang,
  onLanguageChange,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [showLangMenu, setShowLangMenu] = useState(false);

  const isHe = currentLang === 'he';
  const currentLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) || SUPPORTED_LANGUAGES[0];

  const handleSelectNav = (tabId: string) => {
    setActiveTab(tabId);
    onCloseMobile?.();
  };

  const mainNavItems = [
    { id: 'home', label: isHe ? 'סקירה ראשית' : 'Overview', icon: Home },
    { id: 'portfolio', label: isHe ? 'תיק אישי' : 'Portfolio', icon: Briefcase, count: portfolioCount },
    { id: 'watchlist', label: isHe ? 'רשימת מעקב' : 'Watchlist', icon: Star, count: watchlistCount },
    { id: 'top10', label: isHe ? 'גלאי מניות' : 'Screener', icon: Award },
    { id: 'top5', label: isHe ? 'מחקר מעמיק' : 'Deep Dive', icon: ShieldCheck },
    { id: 'premarket', label: isHe ? 'חדשות יומיות' : 'Daily News', icon: BellRing },
  ];

  const marketNavItems = [
    { id: 'earnings', label: isHe ? 'יומן דוחות' : 'Earnings', icon: Calendar },
    { id: 'premarket_session', label: isHe ? 'טרום-מסחר' : 'Pre-Market', icon: Sunrise },
    { id: 'afterhours_session', label: isHe ? 'לאחר סגירה' : 'After-Hours', icon: Sunset },
    { id: 'toolshub', label: isHe ? 'כל הכלים' : 'All Tools', icon: SlidersHorizontal },
  ];

  const institutionalToolIds = new Set([
    'toolshub', 'dcf', 'reversedcf', 'simulator', 'yield',
    'compmap', 'thesismonitor', 'quarterly', 'macro', 'stress',
    'compare', 'comparison', 'builder', 'print', 'memo', 'rules', 'methodology', 'terminal', 'top20', 'analyzer',
  ]);

  const quickWatchTickers = useMemo(() => {
    if (watchlist && watchlist.length > 0) {
      return watchlist.slice(0, 5).map((w) => w.ticker);
    }
    return ['UNH', 'MSFT', 'GOOGL', 'V', 'COST'];
  }, [watchlist]);

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 rtl:right-0 ltr:left-0 z-50 h-screen bg-[#090C12]/96 backdrop-blur-xl rtl:border-l ltr:border-r border-sky-400/[0.1] flex flex-col transition-all duration-200 ${
          isCollapsed ? 'md:w-16' : 'md:w-60'
        } w-64 ${
          isMobileOpen
            ? 'translate-x-0'
            : 'rtl:translate-x-full ltr:-translate-x-full md:rtl:translate-x-0 md:ltr:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 border-b border-white/[0.07] flex items-center justify-between gap-2 shrink-0">
          {!isCollapsed ? (
            <button
              type="button"
              onClick={() => handleSelectNav('home')}
              className="flex items-center gap-2.5 text-start cursor-pointer min-w-0 group"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#00D8FF]/20 to-[#2563EB]/25 border border-[#00D8FF]/40 shadow-[0_0_16px_-4px_rgba(0,216,255,0.55)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#00D8FF]" />
              </div>
              <span className="text-[15px] font-bold text-white tracking-tight whitespace-nowrap truncate">
                MoatGuard
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectNav('home')}
              className="mx-auto w-8 h-8 rounded-lg bg-gradient-to-br from-[#00D8FF]/20 to-[#2563EB]/25 border border-[#00D8FF]/40 shadow-[0_0_16px_-4px_rgba(0,216,255,0.55)] flex items-center justify-center cursor-pointer"
              title="MoatGuard"
            >
              <ShieldCheck className="w-4 h-4 text-[#00D8FF]" />
            </button>
          )}

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden md:flex p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition cursor-pointer shrink-0"
            title={isCollapsed ? (isHe ? 'הרחב תפריט' : 'Expand sidebar') : (isHe ? 'כווץ תפריט' : 'Collapse sidebar')}
          >
            {isCollapsed ? (
              <ChevronLeft className="w-4 h-4 ltr:rotate-180" />
            ) : (
              <ChevronRight className="w-4 h-4 ltr:rotate-180" />
            )}
          </button>

          {/* Mobile Close */}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition cursor-pointer"
              aria-label={isHe ? 'סגור תפריט' : 'Close navigation'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Unified Command Search Trigger */}
        {!isCollapsed && onOpenCommandPalette && (
          <div className="px-3 pt-3 pb-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenCommandPalette();
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#141821] hover:bg-[#191E2A] border border-white/[0.08] flex items-center justify-between gap-2 text-xs text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{isHe ? 'חיפוש מניה או כלי...' : 'Search ticker or tool...'}</span>
              </span>
              <kbd className="font-mono text-[10px] text-slate-500 bg-white/[0.04] border border-white/[0.08] px-1.5 py-0.5 rounded shrink-0 num-ltr">
                ⌘K
              </kbd>
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5 no-scrollbar">
          {/* Primary Workspace Group */}
          <div className="space-y-0.5">
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
                {isHe ? 'מרחב עבודה' : 'Workspace'}
              </div>
            )}
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`relative w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'tab-electric-active font-semibold'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100 font-medium border border-transparent'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#00D8FF]' : 'text-slate-500'}`} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && typeof item.count === 'number' && (
                    <span className={`text-[11px] font-mono num-ltr ${isActive ? 'text-sky-200' : 'text-slate-500'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Markets & Tools Group */}
          <div className="space-y-0.5 pt-3 border-t border-white/[0.06]">
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
                {isHe ? 'שווקים וכלים' : 'Markets & Tools'}
              </div>
            )}
            {marketNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === 'toolshub' && activeTab !== 'home' && institutionalToolIds.has(activeTab));

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'tab-electric-active font-semibold'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100 font-medium border border-transparent'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#00D8FF]' : 'text-slate-500'}`} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Quick Watchlist */}
          {!isCollapsed && (
            <div className="pt-3 border-t border-white/[0.06] space-y-0.5">
              <div className="px-2.5 pb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{isHe ? 'מעקב מהיר' : 'Watchlist'}</span>
                <button
                  type="button"
                  onClick={() => handleSelectNav('watchlist')}
                  className="text-slate-400 hover:text-cyan-400 transition cursor-pointer text-[11px]"
                >
                  {isHe ? 'ניהול' : 'Manage'}
                </button>
              </div>
              {quickWatchTickers.map((ticker) => {
                const data = livePrices[ticker] || livePrices[ticker?.toUpperCase()];
                const chg = typeof data?.changePercent === 'number' && !isNaN(data.changePercent) ? data.changePercent : 0;
                const isPos = chg >= 0;
                const hasValidPrice = typeof data?.price === 'number' && !isNaN(data.price);

                return (
                  <button
                    key={ticker}
                    type="button"
                    onClick={() => {
                      onSelectStock(ticker);
                      onCloseMobile?.();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white/[0.04] flex items-center justify-between text-xs transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-mono font-semibold text-slate-200">
                      <StockLogoBadge ticker={ticker} size="xs" />
                      <span>{ticker}</span>
                    </span>
                    <span className="flex items-center gap-2 font-mono num-ltr text-[11px]">
                      {hasValidPrice && <span className="text-slate-400">${data.price.toFixed(2)}</span>}
                      <span className={isPos ? 'text-emerald-400' : 'text-rose-400'}>
                        {isPos ? '+' : ''}{chg.toFixed(2)}%
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Minimal Sidebar Footer: Live Toggle & Language */}
        {!isCollapsed && (
          <div className="p-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLiveStream}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-300 transition cursor-pointer"
              title={isLiveStreaming ? (isHe ? 'השהה עדכון אוטומטי' : 'Pause auto sync') : (isHe ? 'הפעל עדכון אוטומטי' : 'Resume auto sync')}
            >
              {isLiveStreaming ? (
                <Pause className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Play className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>{isLiveStreaming ? (isHe ? 'עדכון חי' : 'Live Sync') : (isHe ? 'מושהה' : 'Paused')}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLangMenu((prev) => !prev)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-xs transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>{currentLangObj.flag}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showLangMenu && (
                <div
                  className="absolute rtl:left-0 ltr:right-0 bottom-10 w-36 bg-[#141821] border border-white/10 rounded-xl p-1 shadow-xl z-50 space-y-0.5"
                  onMouseLeave={() => setShowLangMenu(false)}
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        onLanguageChange(lang.code);
                        setShowLangMenu(false);
                      }}
                      className={`w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                        currentLang === lang.code
                          ? 'bg-white/[0.08] text-cyan-300 font-semibold'
                          : 'text-slate-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      <span>{lang.flag}</span>
                      <span>{lang.nativeName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
