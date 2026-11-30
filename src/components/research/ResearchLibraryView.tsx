import React, { useState, useMemo } from 'react';
import { ResearchEntry } from '../../types/trading';
import { ResearchModal } from './ResearchModal';
import { formatDate } from '../../lib/formatters';

interface ResearchLibraryViewProps {
  research: ResearchEntry[];
  onSaveResearch: (entry: Partial<ResearchEntry> & { stockName: string; symbol: string; title: string }) => Promise<void>;
  onDeleteResearch: (id: string) => Promise<void>;
  initialSelectedResearchId?: string | null;
  onOpenChart?: (symbol: string) => void;
}

export const ResearchLibraryView: React.FC<ResearchLibraryViewProps> = ({
  research,
  onSaveResearch,
  onDeleteResearch,
  initialSelectedResearchId,
  onOpenChart
}) => {
  const [search, setSearch] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ResearchEntry | null>(null);
  const [activeEntry, setActiveEntry] = useState<ResearchEntry | null>(null);

  const groupedStocks = useMemo(() => {
    const map = new Map<string, { stockName: string; entries: ResearchEntry[] }>();
    research.forEach((r) => {
      const sym = r.symbol.toUpperCase();
      const existing = map.get(sym);
      if (existing) {
        existing.entries.push(r);
      } else {
        map.set(sym, { stockName: r.stockName, entries: [r] });
      }
    });

    map.forEach((item) => {
      item.entries.sort((a, b) => new Date(b.researchDate).getTime() - new Date(a.researchDate).getTime());
    });

    return map;
  }, [research]);

  React.useEffect(() => {
    if (initialSelectedResearchId) {
      const found = research.find((r) => r.id === initialSelectedResearchId);
      if (found) {
        setSelectedSymbol(found.symbol);
        setActiveEntry(found);
        return;
      }
    }
    if (!selectedSymbol && groupedStocks.size > 0) {
      setSelectedSymbol(Array.from(groupedStocks.keys())[0]);
    }
  }, [initialSelectedResearchId, research, groupedStocks, selectedSymbol]);

  const currentStockData = useMemo(() => {
    if (!selectedSymbol) return null;
    return groupedStocks.get(selectedSymbol) || null;
  }, [selectedSymbol, groupedStocks]);

  React.useEffect(() => {
    if (currentStockData && currentStockData.entries.length > 0) {
      if (!activeEntry || activeEntry.symbol !== selectedSymbol) {
        setActiveEntry(currentStockData.entries[0]);
      }
    } else {
      setActiveEntry(null);
    }
  }, [currentStockData, selectedSymbol]);

  const filteredSymbols = useMemo(() => {
    const list = Array.from(groupedStocks.entries());
    if (!search) return list;
    const q = search.toLowerCase();
    return list.filter(
      ([sym, data]) =>
        sym.toLowerCase().includes(q) ||
        data.stockName.toLowerCase().includes(q) ||
        data.entries.some((e) => e.title.toLowerCase().includes(q))
    );
  }, [groupedStocks, search]);

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Stock Research Dossier Library
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Sequential Historical Research Archive (Never overwrites historical notes)
          </p>
        </div>

        <button
          onClick={() => {
            setEditingEntry(null);
            setIsModalOpen(true);
          }}
          className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
        >
          + ADD STOCK RESEARCH
        </button>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Stocks Directory (4 cols) */}
        <div className="lg:col-span-4 bg-black border border-neutral-800 flex flex-col">
          <div className="p-3 border-b border-neutral-800 bg-neutral-950">
            <input
              type="text"
              placeholder="Search stocks or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black border border-neutral-800 px-3 py-1.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-white"
            />
          </div>

          <div className="divide-y divide-neutral-900 overflow-y-auto max-h-[550px]">
            {filteredSymbols.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-600">No research records found</div>
            ) : (
              filteredSymbols.map(([sym, data]) => {
                const isSelected = selectedSymbol === sym;
                return (
                  <button
                    key={sym}
                    onClick={() => setSelectedSymbol(sym)}
                    className={`w-full text-left p-3 transition flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-neutral-900 border-l-2 border-white text-white'
                        : 'hover:bg-neutral-950 text-neutral-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white text-sm">{sym}</span>
                        <span className="border border-neutral-700 px-1 py-0.2 text-[10px]">
                          {data.entries.length} NOTE{data.entries.length > 1 ? 'S' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 truncate max-w-[200px] mt-0.5">
                        {data.stockName}
                      </p>
                      <span className="text-[10px] text-neutral-600 mt-1 block">
                        LATEST: {formatDate(data.entries[0]?.researchDate)}
                      </span>
                    </div>
                    <span className="text-neutral-600 text-xs">&gt;</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Historical Research Archive & Timeline (8 cols) */}
        <div className="lg:col-span-8 bg-black border border-neutral-800 flex flex-col">
          {currentStockData ? (
            <div>
              {/* Stock Title Bar */}
              <div className="p-4 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base font-bold text-white">{selectedSymbol}</span>
                    <span className="text-xs text-neutral-400">• {currentStockData.stockName}</span>
                  </div>
                  <p className="text-[10px] text-neutral-500 mt-0.5">
                    Historical Research Archive ({currentStockData.entries.length} sequential entries)
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  {onOpenChart && selectedSymbol && (
                    <button
                      onClick={() => onOpenChart(selectedSymbol)}
                      className="px-2.5 py-1 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_10px_rgba(0,229,255,0.3)]"
                      title="Open Live NSE Candlestick Chart"
                    >
                      [VIEW LIVE CHART]
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingEntry(null);
                      setIsModalOpen(true);
                    }}
                    className="px-2.5 py-1 bg-black text-turbo border border-turbo/50 hover:bg-turbo/10 text-xs transition cursor-pointer"
                  >
                    + NEW MONTH NOTE
                  </button>
                </div>
              </div>

              {/* Timeline Chips: Jan, March, June */}
              <div className="px-4 py-2 bg-neutral-950 border-b border-neutral-800 flex items-center space-x-2 overflow-x-auto">
                <span className="text-[10px] font-bold text-neutral-500 uppercase shrink-0 mr-1">
                  TIMELINE:
                </span>
                {currentStockData.entries.map((entry) => {
                  const isActive = activeEntry?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => setActiveEntry(entry)}
                      className={`px-2.5 py-1 text-xs shrink-0 transition cursor-pointer ${
                        isActive
                          ? 'border border-turbo bg-turbo text-black font-bold shadow-[0_0_8px_rgba(0,229,255,0.3)]'
                          : 'border border-neutral-800 text-neutral-400 hover:text-turbo hover:border-turbo/40'
                      }`}
                    >
                      [{formatDate(entry.researchDate)}]
                    </button>
                  );
                })}
              </div>

              {/* Active Document Body */}
              {activeEntry && (
                <div className="p-6 space-y-4 text-xs">
                  <div className="flex items-start justify-between pb-3 border-b border-neutral-800">
                    <div>
                      <h3 className="text-sm font-bold text-white">{activeEntry.title}</h3>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        RESEARCH DATE: {formatDate(activeEntry.researchDate)}
                      </p>
                    </div>

                    <div className="space-x-2">
                      <button
                        onClick={() => {
                          setEditingEntry(activeEntry);
                          setIsModalOpen(true);
                        }}
                        className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                      >
                        [EDIT]
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Delete this historical note?')) {
                            onDeleteResearch(activeEntry.id);
                          }
                        }}
                        className="text-neutral-500 hover:text-white cursor-pointer text-[11px]"
                      >
                        [DELETE]
                      </button>
                    </div>
                  </div>

                  {/* Demand & Supply Zones */}
                  {(activeEntry.demandZones || activeEntry.supplyZones) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-neutral-800 p-3 bg-neutral-950">
                      {activeEntry.demandZones && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                            DEMAND ZONES IDENTIFIED:
                          </span>
                          <span className="font-bold text-white">{activeEntry.demandZones}</span>
                        </div>
                      )}
                      {activeEntry.supplyZones && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                            SUPPLY ZONES RESISTANCE:
                          </span>
                          <span className="font-bold text-neutral-300">{activeEntry.supplyZones}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Technical & Fundamental Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeEntry.technicalNotes && (
                      <div className="border border-neutral-800 p-3 bg-neutral-950">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                          TECHNICAL ANALYSIS &amp; ZONE TIME-FRAMES
                        </span>
                        <p className="text-neutral-300 whitespace-pre-line leading-relaxed">
                          {activeEntry.technicalNotes}
                        </p>
                      </div>
                    )}

                    {activeEntry.fundamentalNotes && (
                      <div className="border border-neutral-800 p-3 bg-neutral-950">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                          FUNDAMENTAL &amp; BUSINESS ANALYSIS
                        </span>
                        <p className="text-neutral-300 whitespace-pre-line leading-relaxed">
                          {activeEntry.fundamentalNotes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Financial Results & Management Commentary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeEntry.quarterlyResults && (
                      <div className="border border-neutral-800 p-3 bg-neutral-950">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                          QUARTERLY RESULTS REVIEW
                        </span>
                        <p className="text-neutral-300 whitespace-pre-line leading-relaxed">
                          {activeEntry.quarterlyResults}
                        </p>
                      </div>
                    )}

                    {activeEntry.managementCommentary && (
                      <div className="border border-neutral-800 p-3 bg-neutral-950">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                          MANAGEMENT COMMENTARY
                        </span>
                        <p className="text-neutral-300 whitespace-pre-line leading-relaxed">
                          {activeEntry.managementCommentary}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Outlook */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeEntry.sectorOutlook && (
                      <div className="border border-neutral-800 p-3">
                        <span className="text-[10px] uppercase text-neutral-500 block">SECTOR OUTLOOK:</span>
                        <span className="text-neutral-300">{activeEntry.sectorOutlook}</span>
                      </div>
                    )}
                    {activeEntry.futureExpectations && (
                      <div className="border border-neutral-800 p-3">
                        <span className="text-[10px] uppercase text-neutral-500 block">FUTURE EXPECTATIONS:</span>
                        <span className="text-neutral-300">{activeEntry.futureExpectations}</span>
                      </div>
                    )}
                  </div>

                  {/* Attachments */}
                  {activeEntry.attachmentUrls && activeEntry.attachmentUrls.length > 0 && (
                    <div className="pt-2 border-t border-neutral-900">
                      <span className="text-[10px] uppercase font-bold text-neutral-500 block mb-2">
                        ATTACHMENTS:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {activeEntry.attachmentUrls.map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-white hover:border-white"
                          >
                            [ATTACHMENT #{i + 1}]
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="p-16 text-center text-xs text-neutral-500 font-mono">
              <p className="font-bold text-neutral-400">// NO STOCK SELECTED</p>
              <p className="text-[11px] text-neutral-600 mt-1">
                {research.length === 0
                  ? 'Click "+ NEW DOSSIER" to document your first stock analysis notes.'
                  : 'Select a stock from directory to review historical research dossiers.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <ResearchModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={onSaveResearch}
        initialEntry={editingEntry}
        defaultSymbol={selectedSymbol || ''}
        defaultStockName={currentStockData?.stockName || ''}
      />
    </div>
  );
};
