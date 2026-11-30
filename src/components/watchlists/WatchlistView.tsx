import React, { useState, useMemo } from 'react';
import { Watchlist, WatchlistStock, PriorityLevel } from '../../types/trading';
import { formatINR } from '../../lib/formatters';

interface WatchlistViewProps {
  watchlists: Watchlist[];
  onSaveWatchlist: (wl: Partial<Watchlist> & { name: string }) => Promise<Watchlist>;
  onDeleteWatchlist: (id: string) => Promise<void>;
  onAddStock: (watchlistId: string, stock: Omit<WatchlistStock, 'id' | 'watchlistId' | 'addedDate'>) => Promise<WatchlistStock>;
  onRemoveStock: (watchlistId: string, stockId: string) => Promise<void>;
  onMoveStock: (fromId: string, toId: string, stockId: string) => Promise<void>;
  onOpenChart?: (symbol: string) => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  watchlists,
  onSaveWatchlist,
  onDeleteWatchlist,
  onAddStock,
  onRemoveStock,
  onMoveStock,
  onOpenChart
}) => {
  const [selectedWlId, setSelectedWlId] = useState<string>(watchlists[0]?.id || '');
  const [isNewWlModalOpen, setIsNewWlModalOpen] = useState(false);
  const [newWlName, setNewWlName] = useState('');
  const [newWlDesc, setNewWlDesc] = useState('');

  // Stock Add Modal
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockSymbol, setStockSymbol] = useState('');
  const [stockName, setStockName] = useState('');
  const [stockSector, setStockSector] = useState('Banking & Financials');
  const [currentPrice, setCurrentPrice] = useState<number | ''>('');
  const [plannedEntry, setPlannedEntry] = useState<number | ''>('');
  const [target, setTarget] = useState<number | ''>('');
  const [stopLoss, setStopLoss] = useState<number | ''>('');
  const [priority, setPriority] = useState<PriorityLevel>('HIGH');
  const [notes, setNotes] = useState('');

  // Move stock modal
  const [movingStock, setMovingStock] = useState<WatchlistStock | null>(null);
  const [targetWlId, setTargetWlId] = useState<string>('');

  React.useEffect(() => {
    if (!selectedWlId && watchlists.length > 0) {
      setSelectedWlId(watchlists[0].id);
    }
  }, [watchlists, selectedWlId]);

  const activeWatchlist = useMemo(() => {
    return watchlists.find((w) => w.id === selectedWlId) || watchlists[0] || null;
  }, [watchlists, selectedWlId]);

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWlName.trim()) return;
    const created = await onSaveWatchlist({
      name: newWlName.trim(),
      description: newWlDesc.trim(),
      color: '#ffffff'
    });
    setSelectedWlId(created.id);
    setNewWlName('');
    setNewWlDesc('');
    setIsNewWlModalOpen(false);
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWatchlist || !stockSymbol.trim() || !stockName.trim() || !currentPrice) return;

    await onAddStock(activeWatchlist.id, {
      symbol: stockSymbol.trim().toUpperCase(),
      stockName: stockName.trim(),
      sector: stockSector,
      currentPrice: Number(currentPrice),
      plannedEntry: plannedEntry ? Number(plannedEntry) : undefined,
      target: target ? Number(target) : undefined,
      stopLoss: stopLoss ? Number(stopLoss) : undefined,
      priority,
      notes
    });

    setStockSymbol('');
    setStockName('');
    setCurrentPrice('');
    setPlannedEntry('');
    setTarget('');
    setStopLoss('');
    setNotes('');
    setIsStockModalOpen(false);
  };

  const handleExecuteMove = async () => {
    if (!activeWatchlist || !movingStock || !targetWlId) return;
    await onMoveStock(activeWatchlist.id, targetWlId, movingStock.id);
    setMovingStock(null);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Active Watchlists
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Monitor potential swing candidates approaching institutional demand zones
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsNewWlModalOpen(true)}
            className="px-3 py-1.5 bg-neutral-950 text-neutral-300 border border-neutral-700 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900 text-xs transition cursor-pointer"
          >
            + NEW WATCHLIST
          </button>
          {activeWatchlist && (
            <button
              onClick={() => setIsStockModalOpen(true)}
              className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
            >
              + ADD STOCK
            </button>
          )}
        </div>
      </div>

      {/* Watchlist Tabs Strip */}
      <div className="flex items-center space-x-1 border-b border-neutral-800 pb-1 text-xs overflow-x-auto">
        {watchlists.map((wl) => {
          const isSelected = activeWatchlist?.id === wl.id;
          return (
            <button
              key={wl.id}
              onClick={() => setSelectedWlId(wl.id)}
              className={`px-3 py-1.5 text-xs transition cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'text-turbo border-b-2 border-turbo font-bold'
                  : 'text-neutral-500 hover:text-turbo'
              }`}
            >
              <span>{wl.name}</span>
              <span className="ml-1.5 border border-neutral-800 px-1 py-0.2 text-[10px]">
                {wl.stocks?.length || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Watchlist Table */}
      {watchlists.length === 0 ? (
        <div className="bg-black border border-neutral-800 p-12 text-center text-xs font-mono">
          <p className="font-bold text-white uppercase tracking-wider">// NO WATCHLISTS CREATED YET</p>
          <p className="text-neutral-500 text-[11px] mt-1 mb-4">
            Create your first swing watchlist (e.g. &quot;GTF Priority&quot;, &quot;High Momentum&quot;) to start tracking stocks.
          </p>
          <button
            onClick={() => setIsNewWlModalOpen(true)}
            className="px-3 py-1.5 bg-white text-black hover:bg-neutral-200 font-bold uppercase text-xs cursor-pointer"
          >
            + CREATE FIRST WATCHLIST
          </button>
        </div>
      ) : activeWatchlist && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{activeWatchlist.description || 'Custom Watchlist'}</span>
            {watchlists.length > 1 && (
              <button
                onClick={() => {
                  if (window.confirm(`Delete watchlist "${activeWatchlist.name}"?`)) {
                    onDeleteWatchlist(activeWatchlist.id);
                  }
                }}
                className="text-neutral-500 hover:text-white cursor-pointer"
              >
                [DELETE WATCHLIST]
              </button>
            )}
          </div>

          <div className="bg-black border border-neutral-800">
            <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Tracked Stocks ({activeWatchlist.stocks?.length || 0})
              </h3>
            </div>

            {!activeWatchlist.stocks || activeWatchlist.stocks.length === 0 ? (
              <div className="py-16 text-center text-xs text-neutral-500">
                No stocks logged in this watchlist. Click "+ ADD STOCK" to begin tracking.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-950 text-neutral-500 text-[11px] border-b border-neutral-800">
                    <tr>
                      <th className="py-2.5 px-3">SYMBOL</th>
                      <th className="py-2.5 px-3">PRIORITY</th>
                      <th className="py-2.5 px-3 text-right">CURRENT ₹</th>
                      <th className="py-2.5 px-3 text-right">PLANNED ENTRY</th>
                      <th className="py-2.5 px-3 text-right">TARGET</th>
                      <th className="py-2.5 px-3 text-right">STOP LOSS</th>
                      <th className="py-2.5 px-3 text-right">PROXIMITY TO ZONE</th>
                      <th className="py-2.5 px-3">NOTES</th>
                      <th className="py-2.5 px-3 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900 text-neutral-300">
                    {activeWatchlist.stocks.map((stock) => {
                      let distanceToEntry = 0;
                      let isClose = false;
                      if (stock.plannedEntry && stock.plannedEntry > 0) {
                        distanceToEntry = Math.round(((stock.currentPrice - stock.plannedEntry) / stock.currentPrice) * 10000) / 100;
                        isClose = Math.abs(distanceToEntry) <= 1.5;
                      }

                      return (
                        <tr key={stock.id} className="hover:bg-neutral-950 transition-colors">
                          <td className="py-2.5 px-3 font-bold text-white">
                            {stock.symbol}
                            <span className="block text-[10px] text-neutral-500 font-normal truncate max-w-[150px]">
                              {stock.stockName}
                            </span>
                          </td>

                          <td className="py-2.5 px-3">
                            <span
                              className={`border px-1.5 py-0.5 text-[10px] font-bold ${
                                stock.priority === 'HIGH'
                                  ? 'border-white text-black bg-white'
                                  : stock.priority === 'MEDIUM'
                                  ? 'border-neutral-600 text-neutral-300'
                                  : 'border-neutral-800 text-neutral-500'
                              }`}
                            >
                              [{stock.priority}]
                            </span>
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono font-bold text-white">
                            ₹{stock.currentPrice}
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono text-neutral-300">
                            {stock.plannedEntry ? `₹${stock.plannedEntry}` : '-'}
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono text-neutral-300">
                            {stock.target ? `₹${stock.target}` : '-'}
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono text-neutral-400">
                            {stock.stopLoss ? `₹${stock.stopLoss}` : '-'}
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono">
                            {stock.plannedEntry ? (
                              <span
                                className={`border px-1.5 py-0.5 text-[10px] ${
                                  isClose
                                    ? 'border-white bg-white text-black font-bold'
                                    : 'border-neutral-800 text-neutral-400'
                                }`}
                              >
                                {distanceToEntry > 0 ? `+${distanceToEntry}% AWAY` : `${distanceToEntry}% AWAY`}
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>

                          <td className="py-2.5 px-3 text-neutral-400 text-[11px] truncate max-w-xs">
                            {stock.notes || '-'}
                          </td>

                          <td className="py-2.5 px-3 text-right space-x-2">
                            {onOpenChart && (
                              <button
                                onClick={() => onOpenChart(stock.symbol)}
                                className="text-turbo hover:underline cursor-pointer text-[11px]"
                                title="Open Live NSE Chart"
                              >
                                [CHART]
                              </button>
                            )}
                            {watchlists.length > 1 && (
                              <button
                                onClick={() => {
                                  setMovingStock(stock);
                                  setTargetWlId(watchlists.find((w) => w.id !== activeWatchlist.id)?.id || '');
                                }}
                                className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                              >
                                [MOVE]
                              </button>
                            )}
                            <button
                              onClick={() => onRemoveStock(activeWatchlist.id, stock.id)}
                              className="text-neutral-500 hover:text-white cursor-pointer text-[11px]"
                            >
                              [DEL]
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Watchlist Modal */}
      {isNewWlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm font-mono">
          <div className="w-full max-w-md bg-black border border-neutral-700 p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">CREATE WATCHLIST</span>
              <button onClick={() => setIsNewWlModalOpen(false)} className="text-neutral-500 hover:text-white text-xs">
                [CLOSE]
              </button>
            </div>
            <form onSubmit={handleCreateWatchlist} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">WATCHLIST NAME *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Demand Zone Stocks, IT Bluechips"
                  value={newWlName}
                  onChange={(e) => setNewWlName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">DESCRIPTION</label>
                <input
                  type="text"
                  placeholder="e.g. Stocks pulling back into daily GTF bases"
                  value={newWlDesc}
                  onChange={(e) => setNewWlDesc(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsNewWlModalOpen(false)}
                  className="px-3 py-1.5 bg-black text-white border border-neutral-700 text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-white text-black font-bold text-xs"
                >
                  CREATE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {isStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm font-mono">
          <div className="w-full max-w-lg bg-black border border-neutral-700 p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                ADD STOCK TO [{activeWatchlist?.name}]
              </span>
              <button onClick={() => setIsStockModalOpen(false)} className="text-neutral-500 hover:text-white text-xs">
                [CLOSE]
              </button>
            </div>
            <form onSubmit={handleAddStock} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">SYMBOL *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. INFY"
                    value={stockSymbol}
                    onChange={(e) => setStockSymbol(e.target.value.toUpperCase())}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white uppercase"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">STOCK NAME *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Infosys Ltd."
                    value={stockName}
                    onChange={(e) => setStockName(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">CURRENT ₹ *</label>
                  <input
                    type="number"
                    step="0.05"
                    required
                    value={currentPrice}
                    onChange={(e) => setCurrentPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">PLANNED ENTRY</label>
                  <input
                    type="number"
                    step="0.05"
                    value={plannedEntry}
                    onChange={(e) => setPlannedEntry(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">TARGET</label>
                  <input
                    type="number"
                    step="0.05"
                    value={target}
                    onChange={(e) => setTarget(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">STOP LOSS</label>
                  <input
                    type="number"
                    step="0.05"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">PRIORITY</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  >
                    <option value="HIGH">HIGH (CLOSE TO ZONE)</option>
                    <option value="MEDIUM">MEDIUM (DEVELOPING)</option>
                    <option value="LOW">LOW (WATCHING)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">SECTOR</label>
                  <input
                    type="text"
                    value={stockSector}
                    onChange={(e) => setStockSector(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">NOTES</label>
                <textarea
                  rows={2}
                  placeholder="Price alert level, structural observation..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsStockModalOpen(false)}
                  className="px-3 py-1.5 bg-black text-white border border-neutral-700 text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-white text-black font-bold text-xs"
                >
                  ADD TO LIST
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move Stock Modal */}
      {movingStock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm font-mono">
          <div className="w-full max-w-sm bg-black border border-neutral-700 p-5 shadow-2xl">
            <span className="text-xs font-bold text-white uppercase block mb-3">MOVE {movingStock.symbol}</span>
            <select
              value={targetWlId}
              onChange={(e) => setTargetWlId(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white mb-4"
            >
              {watchlists
                .filter((w) => w.id !== activeWatchlist?.id)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
            </select>
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setMovingStock(null)}
                className="px-3 py-1 bg-black text-white border border-neutral-800 text-xs"
              >
                CANCEL
              </button>
              <button
                onClick={handleExecuteMove}
                className="px-3 py-1 bg-white text-black font-bold text-xs"
              >
                TRANSFER
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
