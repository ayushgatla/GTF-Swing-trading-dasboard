import React, { useState, useMemo } from 'react';
import { Trade, Setup, Mistake } from '../../types/trading';
import { TradeFormModal } from './TradeFormModal';
import { TradeDetailModal } from './TradeDetailModal';
import { formatINR, formatDate, formatPercentage } from '../../lib/formatters';
import { exportTradesToExcel, exportTradesToCSV } from '../../lib/export';

interface TradeJournalViewProps {
  trades: Trade[];
  setups: Setup[];
  mistakes: Mistake[];
  onSaveTrade: (trade: Partial<Trade> & { stockName: string; symbol: string }) => Promise<void>;
  onDeleteTrade: (id: string) => Promise<void>;
  initialSelectedTradeId?: string | null;
  onOpenChart?: (symbol: string) => void;
  onOpenGrowwImport?: () => void;
}

export const TradeJournalView: React.FC<TradeJournalViewProps> = ({
  trades,
  setups,
  mistakes,
  onSaveTrade,
  onDeleteTrade,
  initialSelectedTradeId,
  onOpenChart,
  onOpenGrowwImport
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED' | 'PLANNED'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'LONG' | 'SHORT'>('ALL');
  const [sectorFilter, setSectorFilter] = useState('ALL');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [detailTrade, setDetailTrade] = useState<Trade | null>(null);

  React.useEffect(() => {
    if (initialSelectedTradeId) {
      const found = trades.find((t) => t.id === initialSelectedTradeId);
      if (found) setDetailTrade(found);
    }
  }, [initialSelectedTradeId, trades]);

  const uniqueSectors = useMemo(() => {
    const set = new Set<string>();
    trades.forEach((t) => {
      if (t.sector) set.add(t.sector);
    });
    return Array.from(set);
  }, [trades]);

  const filteredTrades = useMemo(() => {
    return trades
      .filter((t) => {
        if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
        if (typeFilter !== 'ALL' && t.tradeType !== typeFilter) return false;
        if (sectorFilter !== 'ALL' && t.sector !== sectorFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const matchSymbol = t.symbol.toLowerCase().includes(q);
          const matchName = t.stockName.toLowerCase().includes(q);
          const matchTags = t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q));
          if (!matchSymbol && !matchName && !matchTags) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
  }, [trades, statusFilter, typeFilter, sectorFilter, search]);

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Trade Journal Ledger
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Audit, Execution Review &amp; Transaction Details ({filteredTrades.length} records)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenGrowwImport && (
            <button
              onClick={onOpenGrowwImport}
              className="px-3 py-1.5 bg-neutral-950 text-turbo border border-turbo/60 hover:bg-turbo/20 text-xs font-bold transition cursor-pointer shadow-[0_0_10px_rgba(0,229,255,0.2)]"
              title="Import Groww Stocks P&L or Order History Report"
            >
              [IMPORT GROWW REPORT]
            </button>
          )}

          <button
            onClick={() => exportTradesToExcel(filteredTrades)}
            className="px-3 py-1.5 bg-neutral-950 text-neutral-300 border border-neutral-700 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900 text-xs transition cursor-pointer"
          >
            [EXCEL EXPORT]
          </button>

          <button
            onClick={() => exportTradesToCSV(filteredTrades)}
            className="px-3 py-1.5 bg-neutral-950 text-neutral-300 border border-neutral-700 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900 text-xs transition cursor-pointer"
          >
            [CSV EXPORT]
          </button>

          <button
            onClick={() => {
              setEditingTrade(null);
              setIsFormOpen(true);
            }}
            className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
          >
            + RECORD TRADE
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-black border border-neutral-800 p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
        <div>
          <input
            type="text"
            placeholder="Search symbol, stock name, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-500"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full bg-neutral-950 border border-neutral-800 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500"
          >
            <option value="ALL">ALL STATUSES</option>
            <option value="OPEN">OPEN POSITIONS</option>
            <option value="CLOSED">CLOSED TRADES</option>
            <option value="PLANNED">PLANNED</option>
          </select>
        </div>

        <div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full bg-neutral-950 border border-neutral-800 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500"
          >
            <option value="ALL">ALL TYPES (LONG &amp; SHORT)</option>
            <option value="LONG">LONG ONLY</option>
            <option value="SHORT">SHORT ONLY</option>
          </select>
        </div>

        <div>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500"
          >
            <option value="ALL">ALL SECTORS</option>
            {uniqueSectors.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Trades Table */}
      <div className="bg-black border border-neutral-800">
        <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Journal Records ({filteredTrades.length})
          </h3>
          <span className="text-[11px] text-neutral-500">
            TOTAL CAPITAL INVESTED: {formatINR(filteredTrades.reduce((sum, t) => sum + t.capitalInvested, 0))}
          </span>
        </div>

        {filteredTrades.length === 0 ? (
          <div className="py-16 text-center text-xs text-neutral-500 font-mono">
            <p className="font-bold text-neutral-400">// NO TRADES IN JOURNAL</p>
            <p className="text-[11px] text-neutral-600 mt-1">
              Click &quot;+ RECORD TRADE&quot; or upload your Groww transaction report to sync your trade records.
            </p>
            {onOpenGrowwImport && (
              <div className="mt-4">
                <button
                  onClick={onOpenGrowwImport}
                  className="px-4 py-2 bg-turbo text-black hover:bg-turbo-neon font-bold text-xs transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
                >
                  [UPLOAD GROWW TRANSACTION REPORT]
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-950 text-neutral-500 text-[11px] border-b border-neutral-800">
                <tr>
                  <th className="py-2.5 px-3">SYMBOL</th>
                  <th className="py-2.5 px-3">TYPE</th>
                  <th className="py-2.5 px-3">STATUS</th>
                  <th className="py-2.5 px-3">ENTRY / EXIT</th>
                  <th className="py-2.5 px-3 text-right">ENTRY ₹</th>
                  <th className="py-2.5 px-3 text-right">EXIT ₹</th>
                  <th className="py-2.5 px-3 text-right">STOP LOSS</th>
                  <th className="py-2.5 px-3 text-right">TARGET</th>
                  <th className="py-2.5 px-3 text-right">INVESTED</th>
                  <th className="py-2.5 px-3 text-right">R:R</th>
                  <th className="py-2.5 px-3 text-right">HOLD</th>
                  <th className="py-2.5 px-3 text-right">NET P/L</th>
                  <th className="py-2.5 px-3 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900 text-neutral-300">
                {filteredTrades.map((t) => {
                  const isClosed = t.status === 'CLOSED';
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-neutral-950 transition-colors cursor-pointer"
                      onClick={() => setDetailTrade(t)}
                    >
                      <td className="py-2.5 px-3 font-bold text-white">
                        {t.symbol}
                        <span className="block text-[10px] text-neutral-500 font-normal truncate max-w-[140px]">
                          {t.stockName}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="border border-neutral-700 px-1.5 py-0.5 text-[10px]">
                          [{t.tradeType}]
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`border px-1.5 py-0.5 text-[10px] ${
                            isClosed
                              ? 'border-neutral-700 text-neutral-400'
                              : 'border-white text-black bg-white font-bold'
                          }`}
                        >
                          [{t.status}]
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-[11px] text-neutral-400">
                        <div>{formatDate(t.entryDate)}</div>
                        {t.exitDate && (
                          <div className="text-[10px] text-neutral-600">{formatDate(t.exitDate)}</div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono">₹{t.entryPrice}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{t.exitPrice ? `₹${t.exitPrice}` : '-'}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-neutral-400">₹{t.stopLoss}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-neutral-300">₹{t.target}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatINR(t.capitalInvested)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">1:{t.rrRatio}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-neutral-500">{t.holdingDays}d</td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold">
                        {isClosed ? (
                          <div>
                            <span className={t.netPl >= 0 ? 'text-white' : 'text-neutral-400'}>
                              {formatINR(t.netPl, true)}
                            </span>
                            <span className="block text-[10px] text-neutral-500 font-normal">
                              {formatPercentage(t.returnPercentage)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-neutral-600">[OPEN]</span>
                        )}
                      </td>

                      <td
                        className="py-2.5 px-3 text-right space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {onOpenChart && (
                          <button
                            onClick={() => onOpenChart(t.symbol)}
                            className="text-turbo hover:underline cursor-pointer text-[11px]"
                            title="Open Live NSE Chart"
                          >
                            [CHART]
                          </button>
                        )}
                        <button
                          onClick={() => setDetailTrade(t)}
                          className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                        >
                          [VIEW]
                        </button>
                        <button
                          onClick={() => {
                            setEditingTrade(t);
                            setIsFormOpen(true);
                          }}
                          className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                        >
                          [EDIT]
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete trade record ${t.symbol}?`)) {
                              onDeleteTrade(t.id);
                            }
                          }}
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

      {/* Form Modal */}
      <TradeFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTrade(null);
        }}
        onSave={onSaveTrade}
        initialTrade={editingTrade}
        setups={setups}
        mistakes={mistakes}
      />

      {/* Detail Modal */}
      <TradeDetailModal
        trade={detailTrade}
        onClose={() => setDetailTrade(null)}
        onEdit={(trade) => {
          setEditingTrade(trade);
          setIsFormOpen(true);
        }}
        onDelete={onDeleteTrade}
        mistakes={mistakes}
        onOpenChart={onOpenChart}
      />
    </div>
  );
};
