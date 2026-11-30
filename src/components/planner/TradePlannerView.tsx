import React, { useState, useMemo } from 'react';
import { PlannedTrade, Setup } from '../../types/trading';
import { PlannedTradeModal } from './PlannedTradeModal';
import { formatINR } from '../../lib/formatters';

interface TradePlannerViewProps {
  plannedTrades: PlannedTrade[];
  setups: Setup[];
  accountCapital: number;
  onSavePlannedTrade: (item: Partial<PlannedTrade> & { stockName: string; symbol: string }) => Promise<void>;
  onDeletePlannedTrade: (id: string) => Promise<void>;
  onConvertToJournal: (plannedId: string) => Promise<void>;
  initialSelectedPlannedId?: string | null;
  onOpenChart?: (symbol: string) => void;
}

export const TradePlannerView: React.FC<TradePlannerViewProps> = ({
  plannedTrades,
  setups,
  accountCapital,
  onSavePlannedTrade,
  onDeletePlannedTrade,
  onConvertToJournal,
  initialSelectedPlannedId,
  onOpenChart
}) => {
  const [activeTab, setActiveTab] = useState<'ACTIONABLE' | 'WATCHING' | 'EXECUTED' | 'ARCHIVED' | 'ALL'>('ACTIONABLE');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlannedTrade | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialSelectedPlannedId) {
      const found = plannedTrades.find((p) => p.id === initialSelectedPlannedId);
      if (found) {
        setEditingItem(found);
        setIsModalOpen(true);
      }
    }
  }, [initialSelectedPlannedId, plannedTrades]);

  const filteredList = useMemo(() => {
    return plannedTrades.filter((item) => {
      switch (activeTab) {
        case 'ACTIONABLE':
          return item.status === 'TRIGGERED' || item.status === 'WAITING_FOR_ENTRY';
        case 'WATCHING':
          return item.status === 'WATCHING';
        case 'EXECUTED':
          return item.status === 'EXECUTED';
        case 'ARCHIVED':
          return item.status === 'INVALIDATED' || item.status === 'EXPIRED';
        default:
          return true;
      }
    });
  }, [plannedTrades, activeTab]);

  const handleConvert = async (item: PlannedTrade) => {
    const confirm = window.confirm(
      `Convert ${item.symbol} planned trade into an OPEN position in your Trade Journal with entry price ₹${item.plannedEntry} and suggested quantity ${item.suggestedQuantity}?`
    );
    if (!confirm) return;

    setConvertingId(item.id);
    try {
      await onConvertToJournal(item.id);
      alert(`Success! ${item.symbol} has been transferred to your Trade Journal.`);
    } catch (err: any) {
      alert(`Failed to convert: ${err.message}`);
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Trade Planner &amp; Demand/Supply Setups
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Pre-Trade Planning Engine: Never miss verified setups ({filteredList.length} shown)
          </p>
        </div>

        <button
          onClick={() => {
            setEditingItem(null);
            setIsModalOpen(true);
          }}
          className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
        >
          + PLAN SETUP
        </button>
      </div>

      {/* Tabs matching grp2 */}
      <div className="flex items-center space-x-1 border-b border-neutral-800 pb-1 text-xs overflow-x-auto">
        {[
          { id: 'ACTIONABLE', label: 'ACTION REQUIRED / TRIGGERED' },
          { id: 'WATCHING', label: 'WATCHING' },
          { id: 'EXECUTED', label: 'EXECUTED' },
          { id: 'ARCHIVED', label: 'ARCHIVED / INVALIDATED' },
          { id: 'ALL', label: 'ALL SETUPS' }
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 text-xs transition cursor-pointer whitespace-nowrap ${
                active ? 'text-turbo border-b-2 border-turbo font-bold' : 'text-neutral-500 hover:text-turbo'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Setups Cards Grid */}
      {filteredList.length === 0 ? (
        <div className="p-16 text-center text-xs text-neutral-500 border border-neutral-800 bg-black">
          No planned setups in this section. Click "+ PLAN SETUP" to plan a new Demand/Supply level.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((item) => {
            const isTriggered = item.status === 'TRIGGERED';

            return (
              <div
                key={item.id}
                className="bg-black border border-neutral-800 p-4 flex flex-col justify-between hover:border-neutral-700 transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-base">{item.symbol}</span>
                      <span className="border border-neutral-700 px-1 py-0.2 text-[10px]">
                        [{item.tradeType}]
                      </span>
                    </div>

                    <span
                      className={`border px-1.5 py-0.5 text-[10px] font-bold ${
                        isTriggered
                          ? 'border-white bg-white text-black'
                          : item.status === 'WAITING_FOR_ENTRY'
                          ? 'border-neutral-600 text-neutral-300'
                          : item.status === 'EXECUTED'
                          ? 'border-neutral-800 text-neutral-500'
                          : 'border-neutral-800 text-neutral-600'
                      }`}
                    >
                      [{item.status}]
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-500 truncate mb-3">
                    {item.stockName} • {item.sector}
                  </p>

                  {/* Confidence Bar */}
                  <div className="border border-neutral-800 p-2 bg-neutral-950 mb-3">
                    <div className="flex justify-between text-[10px] text-neutral-400 mb-1">
                      <span>CONFIDENCE SCORE</span>
                      <span className="font-bold text-turbo">{item.confidenceScore} / 10</span>
                    </div>
                    <div className="w-full bg-neutral-900 h-1">
                      <div
                        className="bg-turbo h-full shadow-[0_0_6px_#00E5FF]"
                        style={{ width: `${(item.confidenceScore / 10) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Planned Execution Grid */}
                  <div className="grid grid-cols-3 gap-2 border border-neutral-800 p-2.5 bg-neutral-950 text-center text-xs mb-3">
                    <div>
                      <span className="text-[10px] text-neutral-500 block">ENTRY</span>
                      <span className="font-bold text-white">₹{item.plannedEntry}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-500 block">STOP LOSS</span>
                      <span className="font-bold text-neutral-300">₹{item.stopLoss}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-500 block">TARGET</span>
                      <span className="font-bold text-white">₹{item.target}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-400 mb-2">
                    <div>
                      R:R RATIO: <b className="text-white">1:{item.rrRatio}</b>
                    </div>
                    <div className="text-right">
                      QTY: <b className="text-white">{item.suggestedQuantity} SHARES</b>
                    </div>
                  </div>

                  {item.demandZone && (
                    <div className="text-[11px] text-neutral-400 mt-2">
                      <span className="text-neutral-500">DEMAND ZONE: </span>
                      <span className="text-neutral-200">{item.demandZone}</span>
                    </div>
                  )}

                  {item.reason && (
                    <div className="text-[11px] text-neutral-500 mt-1 line-clamp-2">
                      <span className="text-neutral-400">REASON: </span>
                      {item.reason}
                    </div>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between text-xs">
                  <div className="space-x-2">
                    {onOpenChart && (
                      <button
                        onClick={() => onOpenChart(item.symbol)}
                        className="text-turbo hover:underline cursor-pointer text-[11px]"
                        title="Open Live NSE Chart"
                      >
                        [CHART]
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsModalOpen(true);
                      }}
                      className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                    >
                      [EDIT]
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete setup for ${item.symbol}?`)) {
                          onDeletePlannedTrade(item.id);
                        }
                      }}
                      className="text-neutral-500 hover:text-white cursor-pointer text-[11px]"
                    >
                      [DEL]
                    </button>
                  </div>

                  {item.status !== 'EXECUTED' ? (
                    <button
                      onClick={() => handleConvert(item)}
                      disabled={convertingId === item.id}
                      className="px-2.5 py-1 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer disabled:opacity-50 shadow-[0_0_10px_rgba(0,229,255,0.25)]"
                    >
                      {convertingId === item.id ? 'TRANSFERRING...' : '[TRANSFER TO JOURNAL]'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-neutral-500 font-bold">
                      [IN JOURNAL]
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <PlannedTradeModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={onSavePlannedTrade}
        initialPlanned={editingItem}
        setups={setups}
        accountCapital={accountCapital}
      />
    </div>
  );
};
