import React, { useState, useEffect } from 'react';
import { PlannedTrade, PlannedTradeStatus, TradeType, Setup } from '../../types/trading';
import { calculatePositionSize } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface PlannedTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Partial<PlannedTrade> & { stockName: string; symbol: string }) => Promise<void>;
  initialPlanned?: PlannedTrade | null;
  setups: Setup[];
  accountCapital: number;
}

export const PlannedTradeModal: React.FC<PlannedTradeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPlanned,
  setups,
  accountCapital
}) => {
  const [stockName, setStockName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [sector, setSector] = useState('Banking & Financials');
  const [tradeType, setTradeType] = useState<TradeType>('LONG');
  const [plannedEntry, setPlannedEntry] = useState<number | ''>('');
  const [stopLoss, setStopLoss] = useState<number | ''>('');
  const [target, setTarget] = useState<number | ''>('');
  const [demandZone, setDemandZone] = useState('');
  const [supplyZone, setSupplyZone] = useState('');
  const [expectedEntryDate, setExpectedEntryDate] = useState('');
  const [setupId, setSetupId] = useState('');
  const [reason, setReason] = useState('');
  const [technicalObservations, setTechnicalObservations] = useState('');
  const [confidenceScore, setConfidenceScore] = useState<number>(8);
  const [riskPercentage, setRiskPercentage] = useState<number>(1.5);
  const [status, setStatus] = useState<PlannedTradeStatus>('WAITING_FOR_ENTRY');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialPlanned) {
      setStockName(initialPlanned.stockName);
      setSymbol(initialPlanned.symbol);
      setSector(initialPlanned.sector);
      setTradeType(initialPlanned.tradeType);
      setPlannedEntry(initialPlanned.plannedEntry);
      setStopLoss(initialPlanned.stopLoss);
      setTarget(initialPlanned.target);
      setDemandZone(initialPlanned.demandZone || '');
      setSupplyZone(initialPlanned.supplyZone || '');
      setExpectedEntryDate(initialPlanned.expectedEntryDate || '');
      setSetupId(initialPlanned.setupId || '');
      setReason(initialPlanned.reason || '');
      setTechnicalObservations(initialPlanned.technicalObservations || '');
      setConfidenceScore(initialPlanned.confidenceScore || 8);
      setRiskPercentage(initialPlanned.riskPercentage || 1.5);
      setStatus(initialPlanned.status);
      setNotes(initialPlanned.notes || '');
    } else {
      setStockName('');
      setSymbol('');
      setSector('Banking & Financials');
      setTradeType('LONG');
      setPlannedEntry('');
      setStopLoss('');
      setTarget('');
      setDemandZone('');
      setSupplyZone('');
      setExpectedEntryDate('');
      setSetupId(setups[0]?.id || '');
      setReason('');
      setTechnicalObservations('');
      setConfidenceScore(8);
      setRiskPercentage(1.5);
      setStatus('WAITING_FOR_ENTRY');
      setNotes('');
    }
  }, [initialPlanned, setups, isOpen]);

  const positionMetrics = React.useMemo(() => {
    const entry = Number(plannedEntry) || 0;
    const sl = Number(stopLoss) || 0;
    const tgt = Number(target) || 0;

    return calculatePositionSize({
      capital: accountCapital,
      riskPercentage,
      entryPrice: entry,
      stopLoss: sl,
      target: tgt,
      tradeType
    });
  }, [accountCapital, riskPercentage, plannedEntry, stopLoss, target, tradeType]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!stockName.trim() || !symbol.trim()) {
      setErrorMsg('Stock name and symbol are required.');
      return;
    }
    if (!plannedEntry || Number(plannedEntry) <= 0) {
      setErrorMsg('Valid planned entry price is required.');
      return;
    }
    if (!stopLoss || Number(stopLoss) <= 0) {
      setErrorMsg('Valid stop loss is required.');
      return;
    }
    if (!target || Number(target) <= 0) {
      setErrorMsg('Valid target is required.');
      return;
    }

    if (tradeType === 'LONG' && Number(stopLoss) >= Number(plannedEntry)) {
      setErrorMsg('For LONG setup, Stop Loss must be less than Planned Entry.');
      return;
    }
    if (tradeType === 'SHORT' && Number(stopLoss) <= Number(plannedEntry)) {
      setErrorMsg('For SHORT setup, Stop Loss must be greater than Planned Entry.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedSetup = setups.find((s) => s.id === setupId);
      await onSave({
        id: initialPlanned?.id,
        stockName: stockName.trim(),
        symbol: symbol.trim().toUpperCase(),
        sector,
        tradeType,
        plannedEntry: Number(plannedEntry),
        stopLoss: Number(stopLoss),
        target: Number(target),
        demandZone,
        supplyZone,
        expectedEntryDate,
        setupId: setupId || undefined,
        setupName: selectedSetup?.name,
        reason,
        technicalObservations,
        confidenceScore,
        riskPercentage,
        rrRatio: positionMetrics.rrRatio,
        suggestedQuantity: positionMetrics.suggestedQuantity,
        maxCapital: positionMetrics.positionValue,
        status,
        notes
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save setup.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm overflow-y-auto font-mono">
      <div className="w-full max-w-3xl bg-black border border-neutral-700 shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-3 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-white" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {initialPlanned ? 'EDIT PLANNED SETUP' : 'PLAN NEW SWING SETUP'}
            </span>
            <span className="border border-neutral-700 px-1.5 py-0.2 text-[10px]">
              CONFIDENCE: {confidenceScore}/10
            </span>
          </div>
          <button onClick={onClose} className="text-neutral-500 hover:text-white text-xs cursor-pointer">
            [CLOSE]
          </button>
        </div>

        {errorMsg && (
          <div className="border border-neutral-700 bg-neutral-950 p-2.5 mx-6 mt-4 text-xs text-white">
            ERROR: {errorMsg}
          </div>
        )}

        {/* Live Calculation Strip */}
        <div className="bg-neutral-950 border-b border-neutral-800 px-6 py-2.5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 text-xs">
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">R : R RATIO</span>
            <div className="font-bold text-white">1 : {positionMetrics.rrRatio}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">SUGGESTED QTY</span>
            <div className="font-bold text-white">{positionMetrics.suggestedQuantity} SHARES</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">MAX RISK</span>
            <div className="text-neutral-300">{formatINR(positionMetrics.maxRisk)}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">CAPITAL REQ.</span>
            <div className="text-neutral-300">{formatINR(positionMetrics.positionValue)}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">EST. PROFIT</span>
            <div className="font-bold text-white">{formatINR(positionMetrics.expectedProfit)}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">STOCK NAME *</label>
              <input
                type="text"
                required
                placeholder="e.g. Infosys Ltd."
                value={stockName}
                onChange={(e) => setStockName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">SYMBOL *</label>
              <input
                type="text"
                required
                placeholder="INFY"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white uppercase focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">SECTOR</label>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">STATUS</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PlannedTradeStatus)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              >
                <option value="WAITING_FOR_ENTRY">WAITING FOR ENTRY</option>
                <option value="TRIGGERED">TRIGGERED (IN ZONE)</option>
                <option value="WATCHING">WATCHING</option>
                <option value="EXECUTED">EXECUTED</option>
                <option value="INVALIDATED">INVALIDATED</option>
                <option value="EXPIRED">EXPIRED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">PLANNED ENTRY (₹) *</label>
              <input
                type="number"
                step="0.05"
                required
                value={plannedEntry}
                onChange={(e) => setPlannedEntry(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">STOP LOSS (₹) *</label>
              <input
                type="number"
                step="0.05"
                required
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-neutral-300"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">TARGET (₹) *</label>
              <input
                type="number"
                step="0.05"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">RISK PER TRADE (%)</label>
              <input
                type="number"
                step="0.1"
                value={riskPercentage}
                onChange={(e) => setRiskPercentage(Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">DEMAND ZONE RANGE</label>
              <input
                type="text"
                placeholder="₹1720 - ₹1745 (Daily DBR zone)"
                value={demandZone}
                onChange={(e) => setDemandZone(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">SUPPLY ZONE RANGE</label>
              <input
                type="text"
                placeholder="₹1900 - ₹1930 (Weekly Supply resistance)"
                value={supplyZone}
                onChange={(e) => setSupplyZone(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">SETUP TYPE</label>
              <select
                value={setupId}
                onChange={(e) => setSetupId(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              >
                <option value="">-- Select Setup --</option>
                {setups.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">EXPECTED ENTRY DATE</label>
              <input
                type="date"
                value={expectedEntryDate}
                onChange={(e) => setExpectedEntryDate(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">CONFIDENCE (1-10): {confidenceScore}</label>
              <input
                type="range"
                min="1"
                max="10"
                value={confidenceScore}
                onChange={(e) => setConfidenceScore(Number(e.target.value))}
                className="w-full accent-turbo mt-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">REASON &amp; TECHNICAL OBSERVATIONS</label>
            <textarea
              rows={2}
              placeholder="Institutional buying origin, RSI divergence, 20 EMA bounce..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-4 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-black text-white border border-neutral-700 hover:bg-neutral-900 text-xs transition cursor-pointer"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer disabled:opacity-50 shadow-[0_0_12px_rgba(0,229,255,0.3)]"
            >
              {isSubmitting ? 'SAVING...' : initialPlanned ? 'UPDATE SETUP' : 'COMMIT SETUP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
