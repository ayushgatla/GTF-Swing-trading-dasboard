import React, { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Search, Maximize2, Minimize2, AlertCircle } from 'lucide-react';

interface LiveChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  symbol: string; // e.g. "RELIANCE" or "TCS" or "BSE:RELIANCE"
}

const POPULAR_SYMBOLS = [
  'RELIANCE',
  'TCS',
  'HDFCBANK',
  'INFY',
  'ICICIBANK',
  'SBIN',
  'BHARTIARTL',
  'ITC',
  'LT',
  'BAJFINANCE'
];

export const LiveChartModal: React.FC<LiveChartModalProps> = ({
  isOpen,
  onClose,
  symbol: initialSymbol
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeSymbol, setActiveSymbol] = useState(initialSymbol || 'RELIANCE');
  const [exchange, setExchange] = useState<'BSE' | 'NSE'>('BSE');
  const [searchInput, setSearchInput] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Sync initial symbol when modal opens
  useEffect(() => {
    if (initialSymbol) {
      // Strip any existing prefix to get raw ticker
      const clean = initialSymbol.includes(':') ? initialSymbol.split(':')[1] : initialSymbol;
      setActiveSymbol(clean || 'RELIANCE');
    }
  }, [initialSymbol, isOpen]);

  // Clean raw ticker for Indian equities
  const rawTicker = activeSymbol
    ? activeSymbol.toUpperCase().includes(':')
      ? activeSymbol.toUpperCase().split(':')[1].replace(/[^A-Z0-9_]/g, '')
      : activeSymbol.toUpperCase().replace(/[^A-Z0-9_]/g, '')
    : 'RELIANCE';

  // Format symbol for TradingView embed (BSE is supported on free widgets without blocking notifications)
  const formattedSymbol = `${exchange}:${rawTicker || 'RELIANCE'}`;

  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    // Clear previous widget
    containerRef.current.innerHTML = '';

    const widgetContainer = document.createElement('div');
    widgetContainer.className = 'tradingview-widget-container__widget';
    widgetContainer.style.height = '100%';
    widgetContainer.style.width = '100%';
    containerRef.current.appendChild(widgetContainer);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: formattedSymbol,
      interval: 'D',
      timezone: 'Asia/Kolkata',
      theme: 'dark',
      style: '1',
      locale: 'en',
      enable_publishing: false,
      allow_symbol_change: true,
      backgroundColor: 'rgba(0, 0, 0, 1)',
      gridColor: 'rgba(26, 26, 26, 1)',
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: true,
      calendar: false,
      hide_volume: false,
      support_host: 'https://www.tradingview.com'
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [isOpen, formattedSymbol]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const clean = searchInput.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
    setActiveSymbol(clean);
    setSearchInput('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md font-mono animate-fadeIn">
      <div
        className={`relative w-full bg-black border border-neutral-800 flex flex-col shadow-2xl transition-all duration-200 ${
          isFullScreen ? 'h-full max-w-full rounded-none' : 'h-[90vh] max-w-7xl'
        }`}
      >
        {/* Top Header & Search Bar */}
        <div className="px-4 py-3 border-b border-neutral-800 bg-black flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Symbol Display & Search */}
          <div className="flex items-center space-x-3 flex-wrap gap-y-2">
            <span className="text-xs uppercase tracking-wider text-turbo font-bold">
              // LIVE CHART
            </span>

            {/* Exchange Toggle */}
            <div className="flex items-center border border-neutral-800 p-0.5 bg-neutral-950">
              <button
                type="button"
                onClick={() => setExchange('BSE')}
                className={`px-2 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                  exchange === 'BSE'
                    ? 'bg-turbo text-black shadow-[0_0_8px_rgba(0,229,255,0.3)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="BSE (Live feed enabled for embedded widget without popup)"
              >
                BSE
              </button>
              <button
                type="button"
                onClick={() => setExchange('NSE')}
                className={`px-2 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                  exchange === 'NSE'
                    ? 'bg-turbo text-black shadow-[0_0_8px_rgba(0,229,255,0.3)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="NSE (Official exchange data - may show TradingView widget restriction popup)"
              >
                NSE
              </button>
            </div>

            <span className="text-sm font-bold text-turbo bg-black border border-turbo/60 px-2.5 py-0.5 shadow-[0_0_8px_rgba(0,229,255,0.25)]">
              {formattedSymbol}
            </span>

            {/* Quick Search Form */}
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                placeholder="CHANGE TICKER (e.g. TCS)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-turbo px-2.5 py-1 text-xs text-white placeholder-neutral-600 outline-none w-44 sm:w-56 uppercase"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-turbo text-black text-xs font-bold hover:bg-turbo-neon ml-1 cursor-pointer shadow-[0_0_8px_rgba(0,229,255,0.3)]"
              >
                GO
              </button>
            </form>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-1 text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-600 transition-colors hidden sm:block cursor-pointer"
              title={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <a
              href={`https://in.tradingview.com/chart/?symbol=${encodeURIComponent(formattedSymbol)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 text-xs text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-600 transition-colors flex items-center gap-1"
              title="Open full chart in external TradingView tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">[POP-OUT]</span>
            </a>

            <button
              onClick={onClose}
              className="p-1 text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-600 transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Chip Ticker Bar */}
        <div className="px-4 py-1.5 border-b border-neutral-900 bg-neutral-950/60 flex items-center space-x-1.5 overflow-x-auto text-[11px] shrink-0">
          <span className="text-neutral-600 uppercase text-[10px] mr-1 shrink-0">FAVORITES:</span>
          {POPULAR_SYMBOLS.map((sym) => {
            const isCurrent = rawTicker === sym;
            return (
              <button
                key={sym}
                onClick={() => setActiveSymbol(sym)}
                className={`px-2 py-0.5 border text-[10px] transition cursor-pointer whitespace-nowrap ${
                  isCurrent
                    ? 'border-turbo bg-turbo text-black font-bold shadow-[0_0_8px_rgba(0,229,255,0.3)]'
                    : 'border-neutral-800 text-neutral-400 hover:text-turbo hover:border-turbo/40'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>

        {/* Notice for NSE if selected */}
        {exchange === 'NSE' && (
          <div className="px-4 py-1.5 bg-yellow-950/30 border-b border-yellow-800/40 text-[11px] text-yellow-400/90 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Note: NSE data distribution policies restrict external embedded iframes. Switch to <b>BSE</b> for uninterrupted live charts or use <b>[POP-OUT]</b> to view on TradingView.
            </span>
          </div>
        )}

        {/* Chart Viewport */}
        <div className="flex-1 w-full h-full min-h-0 bg-black relative">
          <div ref={containerRef} className="tradingview-widget-container h-full w-full" />
        </div>

        {/* Telemetry Bar */}
        <div className="px-4 py-2 border-t border-neutral-900 bg-black text-[11px] text-neutral-500 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <span>GTF Multi-Timeframe Zones</span>
            <span className="text-neutral-700">•</span>
            <span className="hidden sm:inline">Daily / Weekly / Monthly Candlestick Feed</span>
          </div>
          <span className="text-neutral-500 text-[10px]">
            [FEED: TRADINGVIEW REALTIME {exchange}]
          </span>
        </div>
      </div>
    </div>
  );
};
