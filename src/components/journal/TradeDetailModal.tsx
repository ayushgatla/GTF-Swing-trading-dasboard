import React from 'react';
import { Trade, Mistake } from '../../types/trading';
import { formatINR, formatDate, formatPercentage } from '../../lib/formatters';

interface TradeDetailModalProps {
  trade: Trade | null;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onDelete: (id: string) => void;
  mistakes: Mistake[];
  onOpenChart?: (symbol: string) => void;
}

export const TradeDetailModal: React.FC<TradeDetailModalProps> = ({
  trade,
  onClose,
  onEdit,
  onDelete,
  mistakes,
  onOpenChart
}) => {
  if (!trade) return null;

  const tradeMistakes = mistakes.filter((m) => (trade.mistakeIds || []).includes(m.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm overflow-y-auto font-mono">
      <div className="w-full max-w-3xl bg-black border border-neutral-700 shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-white" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {trade.symbol} — {trade.stockName}
            </span>
            <span className="border border-neutral-700 px-1.5 py-0.2 text-[10px]">
              [{trade.tradeType}]
            </span>
            <span className={`border px-1.5 py-0.2 text-[10px] ${
              trade.status === 'CLOSED'
                ? 'border-neutral-700 text-neutral-400'
                : 'border-white text-black bg-white font-bold'
            }`}>
              [{trade.status}]
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {onOpenChart && (
              <button
                onClick={() => onOpenChart(trade.symbol)}
                className="px-2.5 py-1 bg-white text-black hover:bg-neutral-200 text-[11px] font-bold cursor-pointer"
              >
                [VIEW CHART]
              </button>
            )}
            <button
              onClick={() => {
                onEdit(trade);
                onClose();
              }}
              className="px-2.5 py-1 bg-black text-white border border-neutral-700 hover:bg-neutral-900 text-[11px] cursor-pointer"
            >
              [EDIT]
            </button>
            <button
              onClick={() => {
                if (window.confirm(`Delete ${trade.symbol} record?`)) {
                  onDelete(trade.id);
                  onClose();
                }
              }}
              className="px-2.5 py-1 bg-black text-neutral-400 border border-neutral-800 hover:text-white text-[11px] cursor-pointer"
            >
              [DELETE]
            </button>
            <button onClick={onClose} className="text-neutral-500 hover:text-white text-xs cursor-pointer ml-1">
              [CLOSE]
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          {/* Key Summary StatCards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-neutral-950 border border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">NET P/L</span>
              <div className="text-lg font-bold text-white mt-1">
                {formatINR(trade.netPl, true)}
              </div>
              <span className="text-[10px] text-neutral-500">
                RETURN: {formatPercentage(trade.returnPercentage)}
              </span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">CAPITAL INVESTED</span>
              <div className="text-lg font-bold text-white mt-1">
                {formatINR(trade.capitalInvested)}
              </div>
              <span className="text-[10px] text-neutral-500">QTY: {trade.quantity} SHARES</span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">R : R RATIO</span>
              <div className="text-lg font-bold text-white mt-1">
                1 : {trade.rrRatio}
              </div>
              <span className="text-[10px] text-neutral-500">RISK: {trade.riskPercentage}%</span>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">HOLDING TIME</span>
              <div className="text-lg font-bold text-white mt-1">
                {trade.holdingDays} DAYS
              </div>
              <span className="text-[10px] text-neutral-500">
                {formatDate(trade.entryDate)} &gt; {formatDate(trade.exitDate)}
              </span>
            </div>
          </div>

          {/* Execution Details Table */}
          <div className="border border-neutral-800">
            <div className="px-3 py-2 bg-neutral-950 border-b border-neutral-800 text-[11px] font-bold text-white uppercase tracking-wider">
              EXECUTION PARAMETERS
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3">
              <div>
                <span className="text-neutral-500 text-[10px] uppercase block">ENTRY PRICE</span>
                <span className="text-white font-bold text-sm">₹{trade.entryPrice}</span>
              </div>
              <div>
                <span className="text-neutral-500 text-[10px] uppercase block">EXIT PRICE</span>
                <span className="text-white font-bold text-sm">{trade.exitPrice ? `₹${trade.exitPrice}` : 'OPEN'}</span>
              </div>
              <div>
                <span className="text-neutral-500 text-[10px] uppercase block">STOP LOSS</span>
                <span className="text-neutral-300 font-bold text-sm">₹{trade.stopLoss}</span>
              </div>
              <div>
                <span className="text-neutral-500 text-[10px] uppercase block">TARGET</span>
                <span className="text-white font-bold text-sm">₹{trade.target}</span>
              </div>
            </div>
          </div>

          {/* Charges Breakdown */}
          {trade.charges && (
            <div className="border border-neutral-800">
              <div className="px-3 py-2 bg-neutral-950 border-b border-neutral-800 flex justify-between text-[11px] font-bold text-white uppercase tracking-wider">
                <span>INDIAN STATUTORY &amp; BROKERAGE CHARGES</span>
                <span>TOTAL: ₹{trade.charges.totalCharges}</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-3 text-[11px]">
                <div>
                  <span className="text-neutral-500 block">BROKERAGE</span>
                  <span className="text-white">₹{trade.charges.brokerage}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">STT</span>
                  <span className="text-white">₹{trade.charges.stt}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">EXCHANGE</span>
                  <span className="text-white">₹{trade.charges.exchangeCharges}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">GST 18%</span>
                  <span className="text-white">₹{trade.charges.gst}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">SEBI</span>
                  <span className="text-white">₹{trade.charges.sebiCharges}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">STAMP DUTY</span>
                  <span className="text-white">₹{trade.charges.stampDuty}</span>
                </div>
              </div>
            </div>
          )}

          {/* Strategy Setup & Reason */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 border border-neutral-800 bg-neutral-950">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                STRATEGY SETUP
              </span>
              <p className="text-white font-bold">{trade.setupName || 'None'}</p>
              {trade.entryReason && (
                <div className="mt-2 text-neutral-300">
                  <span className="text-neutral-500 text-[10px] block">ENTRY REASON:</span>
                  <p>{trade.entryReason}</p>
                </div>
              )}
            </div>

            <div className="p-3 border border-neutral-800 bg-neutral-950">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-1">
                PSYCHOLOGY &amp; EXIT AUDIT
              </span>
              <p className="text-neutral-300">
                <span className="text-neutral-500 text-[10px]">STATE: </span>
                {trade.emotionalState || 'Not recorded'}
              </p>
              {trade.exitReason && (
                <div className="mt-2 text-neutral-300">
                  <span className="text-neutral-500 text-[10px] block">EXIT REASON:</span>
                  <p>{trade.exitReason}</p>
                </div>
              )}
            </div>
          </div>

          {/* Mistakes Tagged */}
          {tradeMistakes.length > 0 && (
            <div className="p-3 border border-neutral-800 bg-neutral-950">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-2">
                MISTAKES LOGGED
              </span>
              <div className="flex flex-wrap gap-2">
                {tradeMistakes.map((m) => (
                  <span key={m.id} className="border border-neutral-700 bg-black px-2 py-1 text-[11px] text-white">
                    [{m.name}] — {m.category}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Evidence Screenshots */}
          {((trade.beforeScreenshots && trade.beforeScreenshots.length > 0) ||
            (trade.afterScreenshots && trade.afterScreenshots.length > 0)) && (
            <div className="border border-neutral-800 p-3">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-3">
                CHART EVIDENCE
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {trade.beforeScreenshots?.map((url, i) => (
                  <div key={`b-${i}`} className="border border-neutral-800 bg-neutral-950 p-1">
                    <span className="text-[9px] text-neutral-500 uppercase block mb-1">BEFORE ENTRY #{i + 1}</span>
                    <img src={url} alt="Before" className="h-44 w-full object-cover" />
                  </div>
                ))}
                {trade.afterScreenshots?.map((url, i) => (
                  <div key={`a-${i}`} className="border border-neutral-800 bg-neutral-950 p-1">
                    <span className="text-[9px] text-neutral-500 uppercase block mb-1">AFTER EXIT #{i + 1}</span>
                    <img src={url} alt="After" className="h-44 w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
