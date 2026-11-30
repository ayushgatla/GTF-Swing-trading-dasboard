import React, { useState, useEffect, useRef } from 'react';
import { Trade, PlannedTrade, ResearchEntry, Watchlist, Setup, Mistake } from '../../types/trading';
import { NavItem } from './Sidebar';
import { formatINR } from '../../lib/formatters';

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavItem, extra?: any) => void;
  trades: Trade[];
  plannedTrades: PlannedTrade[];
  research: ResearchEntry[];
  watchlists: Watchlist[];
  setups: Setup[];
  mistakes: Mistake[];
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  isOpen,
  onClose,
  onNavigate,
  trades,
  plannedTrades,
  research,
  watchlists,
  setups,
  mistakes
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const filteredTrades = q
    ? trades.filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.stockName.toLowerCase().includes(q) ||
          t.sector.toLowerCase().includes(q) ||
          (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)))
      ).slice(0, 5)
    : [];

  const filteredPlanned = q
    ? plannedTrades.filter(
        (p) =>
          p.symbol.toLowerCase().includes(q) ||
          p.stockName.toLowerCase().includes(q) ||
          p.sector.toLowerCase().includes(q)
      ).slice(0, 5)
    : [];

  const filteredResearch = q
    ? research.filter(
        (r) =>
          r.symbol.toLowerCase().includes(q) ||
          r.stockName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];

  const filteredWatchlists = q
    ? watchlists.filter((w) => w.name.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const filteredSetups = q
    ? setups.filter((s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const filteredMistakes = q
    ? mistakes.filter((m) => m.name.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const totalResults =
    filteredTrades.length +
    filteredPlanned.length +
    filteredResearch.length +
    filteredWatchlists.length +
    filteredSetups.length +
    filteredMistakes.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/90 backdrop-blur-sm font-mono">
      <div
        className="w-full max-w-2xl bg-black border border-neutral-700 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-neutral-800 bg-neutral-950">
          <span className="text-turbo mr-2 text-xs font-bold shadow-[0_0_8px_#00E5FF]">&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stocks, symbols, setups, research, trades... (e.g. TCS, GTF)"
            className="flex-1 bg-transparent text-xs text-white placeholder-neutral-600 focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-neutral-500 hover:text-white mr-2 text-xs">
              [CLEAR]
            </button>
          )}
          <button
            onClick={onClose}
            className="text-[11px] px-2 py-0.5 border border-neutral-800 text-neutral-400 hover:text-white"
          >
            ESC
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4 text-xs">
          {query && totalResults === 0 && (
            <div className="py-12 text-center text-neutral-500">
              No records found for "{query}".
            </div>
          )}

          {!query && (
            <div className="py-6 text-center">
              <span className="text-[11px] uppercase tracking-wider text-neutral-500 block mb-2">
                QUICK SEARCH KEYS
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                {['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'DEMAND ZONE', 'MISTAKES'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className="px-2.5 py-1 bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white text-xs cursor-pointer"
                  >
                    [{tag}]
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trades Section */}
          {filteredTrades.length > 0 && (
            <div>
              <div className="text-neutral-500 font-bold px-1 mb-1 text-[11px] uppercase tracking-wider">
                TRADE JOURNAL
              </div>
              <div className="space-y-1">
                {filteredTrades.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onNavigate('journal', { tradeId: t.id });
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2 border border-neutral-800 hover:bg-neutral-950 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white">{t.symbol}</span>
                      <span className="text-neutral-500 truncate max-w-[200px]">{t.stockName}</span>
                      <span className="border border-neutral-800 px-1 text-[10px] text-neutral-400">
                        [{t.status}]
                      </span>
                    </div>
                    {t.status === 'CLOSED' && (
                      <span className="font-bold text-white">
                        {formatINR(t.netPl, true)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Planned Setups */}
          {filteredPlanned.length > 0 && (
            <div>
              <div className="text-neutral-500 font-bold px-1 mb-1 text-[11px] uppercase tracking-wider">
                PLANNED SETUPS
              </div>
              <div className="space-y-1">
                {filteredPlanned.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      onNavigate('planner', { plannedId: p.id });
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2 border border-neutral-800 hover:bg-neutral-950 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white">{p.symbol}</span>
                      <span className="text-neutral-500 truncate max-w-[200px]">{p.stockName}</span>
                    </div>
                    <span className="border border-neutral-800 px-1 text-[10px] text-white">
                      [{p.status}]
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Research Library */}
          {filteredResearch.length > 0 && (
            <div>
              <div className="text-neutral-500 font-bold px-1 mb-1 text-[11px] uppercase tracking-wider">
                RESEARCH ARCHIVE
              </div>
              <div className="space-y-1">
                {filteredResearch.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onNavigate('research', { researchId: r.id });
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2 border border-neutral-800 hover:bg-neutral-950 text-left transition cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-white mr-2">{r.symbol}</span>
                      <span className="text-neutral-400">{r.title}</span>
                    </div>
                    <span className="text-neutral-600 text-[10px]">{r.researchDate}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
