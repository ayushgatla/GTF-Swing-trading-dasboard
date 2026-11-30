import React, { useState, useEffect } from 'react';
import { Trade, TradeType, TradeStatus, Setup, Mistake } from '../../types/trading';
import { calculateTradeMetrics, calculateIndianCharges } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface TradeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trade: Partial<Trade> & { stockName: string; symbol: string }) => Promise<void>;
  initialTrade?: Trade | null;
  setups: Setup[];
  mistakes: Mistake[];
}

export const TradeFormModal: React.FC<TradeFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTrade,
  setups,
  mistakes
}) => {
  const [stockName, setStockName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [sector, setSector] = useState('Banking & Financials');
  const [tradeType, setTradeType] = useState<TradeType>('LONG');
  const [status, setStatus] = useState<TradeStatus>('OPEN');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [exitDate, setExitDate] = useState('');
  const [entryPrice, setEntryPrice] = useState<number | ''>('');
  const [exitPrice, setExitPrice] = useState<number | ''>('');
  const [stopLoss, setStopLoss] = useState<number | ''>('');
  const [target, setTarget] = useState<number | ''>('');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [setupId, setSetupId] = useState('');
  const [entryReason, setEntryReason] = useState('');
  const [exitReason, setExitReason] = useState('');
  const [emotionalState, setEmotionalState] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedMistakeIds, setSelectedMistakeIds] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Indian Charges fields (editable)
  const [showAdvancedCharges, setShowAdvancedCharges] = useState(false);
  const [brokerage, setBrokerage] = useState<number>(20);
  const [stt, setStt] = useState<number>(0);
  const [exchangeCharges, setExchangeCharges] = useState<number>(0);
  const [gst, setGst] = useState<number>(0);
  const [sebiCharges, setSebiCharges] = useState<number>(0);
  const [stampDuty, setStampDuty] = useState<number>(0);

  // Screenshots state
  const [beforeScreenshots, setBeforeScreenshots] = useState<string[]>([]);
  const [afterScreenshots, setAfterScreenshots] = useState<string[]>([]);
  const [newScreenshotUrl, setNewScreenshotUrl] = useState('');
  const [screenshotType, setScreenshotType] = useState<'before' | 'after'>('before');

  useEffect(() => {
    if (initialTrade) {
      setStockName(initialTrade.stockName);
      setSymbol(initialTrade.symbol);
      setSector(initialTrade.sector);
      setTradeType(initialTrade.tradeType);
      setStatus(initialTrade.status);
      setEntryDate(initialTrade.entryDate);
      setExitDate(initialTrade.exitDate || '');
      setEntryPrice(initialTrade.entryPrice);
      setExitPrice(initialTrade.exitPrice || '');
      setStopLoss(initialTrade.stopLoss);
      setTarget(initialTrade.target);
      setQuantity(initialTrade.quantity);
      setSetupId(initialTrade.setupId || '');
      setEntryReason(initialTrade.entryReason || '');
      setExitReason(initialTrade.exitReason || '');
      setEmotionalState(initialTrade.emotionalState || '');
      setNotes(initialTrade.notes || '');
      setSelectedMistakeIds(initialTrade.mistakeIds || []);
      setTagsInput(initialTrade.tags ? initialTrade.tags.join(', ') : '');
      setBeforeScreenshots(initialTrade.beforeScreenshots || []);
      setAfterScreenshots(initialTrade.afterScreenshots || []);

      if (initialTrade.charges) {
        setBrokerage(initialTrade.charges.brokerage);
        setStt(initialTrade.charges.stt);
        setExchangeCharges(initialTrade.charges.exchangeCharges);
        setGst(initialTrade.charges.gst);
        setSebiCharges(initialTrade.charges.sebiCharges);
        setStampDuty(initialTrade.charges.stampDuty);
      }
    } else {
      setStockName('');
      setSymbol('');
      setSector('Banking & Financials');
      setTradeType('LONG');
      setStatus('OPEN');
      setEntryDate(new Date().toISOString().split('T')[0]);
      setExitDate('');
      setEntryPrice('');
      setExitPrice('');
      setStopLoss('');
      setTarget('');
      setQuantity('');
      setSetupId(setups[0]?.id || '');
      setEntryReason('');
      setExitReason('');
      setEmotionalState('');
      setNotes('');
      setSelectedMistakeIds([]);
      setTagsInput('');
      setBeforeScreenshots([]);
      setAfterScreenshots([]);
      setBrokerage(20);
    }
  }, [initialTrade, setups, isOpen]);

  useEffect(() => {
    const numEntry = Number(entryPrice) || 0;
    const numExit = Number(exitPrice) || 0;
    const numQty = Number(quantity) || 0;

    if (numEntry > 0 && numQty > 0) {
      const computed = calculateIndianCharges(numEntry, numExit, numQty, 20);
      setStt(computed.stt);
      setExchangeCharges(computed.exchangeCharges);
      setGst(computed.gst);
      setSebiCharges(computed.sebiCharges);
      setStampDuty(computed.stampDuty);
    }
  }, [entryPrice, exitPrice, quantity]);

  useEffect(() => {
    if (exitPrice && Number(exitPrice) > 0 && status === 'OPEN') {
      setStatus('CLOSED');
      if (!exitDate) setExitDate(new Date().toISOString().split('T')[0]);
    }
  }, [exitPrice]);

  const liveMetrics = React.useMemo(() => {
    const numEntry = Number(entryPrice) || 0;
    const numExit = exitPrice ? Number(exitPrice) : undefined;
    const numSl = Number(stopLoss) || 0;
    const numTarget = Number(target) || 0;
    const numQty = Number(quantity) || 0;

    return calculateTradeMetrics({
      tradeType,
      entryPrice: numEntry,
      exitPrice: numExit,
      stopLoss: numSl,
      target: numTarget,
      quantity: numQty,
      entryDate,
      exitDate,
      charges: {
        brokerage,
        stt,
        exchangeCharges,
        gst,
        sebiCharges,
        stampDuty,
        otherCharges: 0,
        totalCharges: 0
      }
    });
  }, [tradeType, entryPrice, exitPrice, stopLoss, target, quantity, entryDate, exitDate, brokerage, stt, exchangeCharges, gst, sebiCharges, stampDuty]);

  if (!isOpen) return null;

  const handleAddScreenshot = () => {
    if (!newScreenshotUrl.trim()) return;
    if (screenshotType === 'before') {
      setBeforeScreenshots([...beforeScreenshots, newScreenshotUrl.trim()]);
    } else {
      setAfterScreenshots([...afterScreenshots, newScreenshotUrl.trim()]);
    }
    setNewScreenshotUrl('');
  };

  const handleToggleMistake = (id: string) => {
    setSelectedMistakeIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!stockName.trim() || !symbol.trim()) {
      setErrorMsg('Stock name and symbol are required.');
      return;
    }
    if (!entryPrice || Number(entryPrice) <= 0) {
      setErrorMsg('Valid entry price is required.');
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
    if (!quantity || Number(quantity) <= 0) {
      setErrorMsg('Valid quantity is required.');
      return;
    }

    if (tradeType === 'LONG' && Number(stopLoss) >= Number(entryPrice)) {
      setErrorMsg('For LONG trade, Stop Loss must be less than Entry Price.');
      return;
    }
    if (tradeType === 'SHORT' && Number(stopLoss) <= Number(entryPrice)) {
      setErrorMsg('For SHORT trade, Stop Loss must be greater than Entry Price.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedSetup = setups.find((s) => s.id === setupId);
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await onSave({
        id: initialTrade?.id,
        stockName: stockName.trim(),
        symbol: symbol.trim().toUpperCase(),
        sector,
        tradeType,
        status,
        entryDate,
        exitDate: exitDate || undefined,
        entryPrice: Number(entryPrice),
        exitPrice: exitPrice ? Number(exitPrice) : undefined,
        stopLoss: Number(stopLoss),
        target: Number(target),
        quantity: Number(quantity),
        setupId: setupId || undefined,
        setupName: selectedSetup?.name,
        entryReason,
        exitReason,
        emotionalState,
        notes,
        tags,
        mistakeIds: selectedMistakeIds,
        beforeScreenshots,
        afterScreenshots,
        charges: {
          brokerage,
          stt,
          exchangeCharges,
          gst,
          sebiCharges,
          stampDuty,
          otherCharges: 0,
          totalCharges: liveMetrics.charges.totalCharges
        }
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save trade.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm overflow-y-auto font-mono">
      <div className="w-full max-w-4xl bg-black border border-neutral-700 shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-white" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {initialTrade ? 'EDIT TRADE RECORD' : 'RECORD NEW SWING TRADE'}
            </span>
            <span className="border border-neutral-700 px-1.5 py-0.2 text-[10px]">
              [{tradeType}]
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

        {/* Live Calculation Bar */}
        <div className="bg-neutral-950 border-b border-neutral-800 px-6 py-2.5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">INVESTED</span>
            <div className="font-bold text-white">{formatINR(liveMetrics.capitalInvested)}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">R : R RATIO</span>
            <div className="font-bold text-white">1 : {liveMetrics.rrRatio}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">EST. CHARGES</span>
            <div className="text-neutral-400">₹{liveMetrics.charges.totalCharges}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">GROSS P/L</span>
            <div className="font-bold text-white">{formatINR(liveMetrics.grossPl, true)}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">NET P/L</span>
            <div className="font-bold text-white">{formatINR(liveMetrics.netPl, true)}</div>
          </div>
          <div>
            <span className="text-[10px] text-neutral-500 uppercase">RETURN %</span>
            <div className="font-bold text-white">
              {liveMetrics.returnPercentage > 0 ? `+${liveMetrics.returnPercentage}%` : `${liveMetrics.returnPercentage}%`}
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[72vh] overflow-y-auto text-xs">
          {/* Section 1: Stock Details */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 border-b border-neutral-900 pb-1">
              1. STOCK &amp; CLASSIFICATION
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-neutral-400 mb-1">STOCK NAME *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tata Consultancy Services"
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
                  placeholder="TCS"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white uppercase focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">SECTOR</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white"
                >
                  <option value="Banking & Financials">Banking & Financials</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Energy / Oil & Gas">Energy / Oil & Gas</option>
                  <option value="Metals & Mining">Metals & Mining</option>
                  <option value="Automobile">Automobile</option>
                  <option value="Pharmaceuticals">Pharmaceuticals</option>
                  <option value="Consumer FMCG">Consumer FMCG</option>
                  <option value="Consumer Discretionary">Consumer Discretionary</option>
                  <option value="Infrastructure / Realty">Infrastructure / Realty</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">TYPE</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTradeType('LONG')}
                    className={`py-1.5 text-xs font-bold border transition cursor-pointer ${
                      tradeType === 'LONG'
                        ? 'border-white bg-white text-black'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                    }`}
                  >
                    LONG
                  </button>
                  <button
                    type="button"
                    onClick={() => setTradeType('SHORT')}
                    className={`py-1.5 text-xs font-bold border transition cursor-pointer ${
                      tradeType === 'SHORT'
                        ? 'border-white bg-white text-black'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                    }`}
                  >
                    SHORT
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Execution Levels */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 border-b border-neutral-900 pb-1">
              2. EXECUTION LEVELS &amp; CHARGES
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div>
                <label className="block text-neutral-400 mb-1">ENTRY PRICE (₹) *</label>
                <input
                  type="number"
                  step="0.05"
                  required
                  placeholder="0.00"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">STOP LOSS (₹) *</label>
                <input
                  type="number"
                  step="0.05"
                  required
                  placeholder="0.00"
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
                  placeholder="0.00"
                  value={target}
                  onChange={(e) => setTarget(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">QUANTITY *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Qty"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">EXIT PRICE (₹)</label>
                <input
                  type="number"
                  step="0.05"
                  placeholder="Leave empty if open"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">STATUS</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TradeStatus)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="CLOSED">CLOSED</option>
                  <option value="PLANNED">PLANNED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-neutral-400 mb-1">ENTRY DATE *</label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">EXIT DATE (IF CLOSED)</label>
                <input
                  type="date"
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Charges Strip */}
          <div className="border border-neutral-800 p-3 bg-neutral-950">
            <div className="flex items-center justify-between">
              <span className="text-xs text-neutral-300">
                INDIAN DELIVERY CHARGES: <b className="text-white">₹{liveMetrics.charges.totalCharges}</b>
              </span>
              <button
                type="button"
                onClick={() => setShowAdvancedCharges(!showAdvancedCharges)}
                className="text-[11px] text-white hover:underline cursor-pointer"
              >
                {showAdvancedCharges ? '[HIDE BREAKDOWN]' : '[CUSTOMIZE CHARGES]'}
              </button>
            </div>

            {showAdvancedCharges && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mt-3 pt-3 border-t border-neutral-900">
                <div>
                  <label className="text-[10px] text-neutral-500">BROKERAGE (₹)</label>
                  <input
                    type="number"
                    value={brokerage}
                    onChange={(e) => setBrokerage(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-neutral-500">STT (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={stt}
                    onChange={(e) => setStt(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-neutral-500">EXCHANGE (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={exchangeCharges}
                    onChange={(e) => setExchangeCharges(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-neutral-500">GST 18% (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={gst}
                    onChange={(e) => setGst(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-neutral-500">SEBI (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={sebiCharges}
                    onChange={(e) => setSebiCharges(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-neutral-500">STAMP DUTY (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={stampDuty}
                    onChange={(e) => setStampDuty(Number(e.target.value))}
                    className="w-full bg-black border border-neutral-800 px-2 py-1 text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Setup & Reason */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 border-b border-neutral-900 pb-1">
              3. STRATEGY SETUP &amp; REVIEW
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-400 mb-1">STRATEGY SETUP</label>
                <select
                  value={setupId}
                  onChange={(e) => setSetupId(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                >
                  <option value="">-- No Setup Linked --</option>
                  {setups.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">EMOTIONAL STATE</label>
                <input
                  type="text"
                  placeholder="e.g. Disciplined, Calm, Slightly Hesitant"
                  value={emotionalState}
                  onChange={(e) => setEmotionalState(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-neutral-400 mb-1">ENTRY REASON (DEMAND ZONE CONTEXT)</label>
                <textarea
                  rows={2}
                  placeholder="Why did you enter this setup..."
                  value={entryReason}
                  onChange={(e) => setEntryReason(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">EXIT REASON / AUDIT</label>
                <textarea
                  rows={2}
                  placeholder="Target reached, trailing stop hit..."
                  value={exitReason}
                  onChange={(e) => setExitReason(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Mistake Tags */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 border-b border-neutral-900 pb-1">
              4. MISTAKE AUDIT
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {mistakes.map((m) => {
                const isSelected = selectedMistakeIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleToggleMistake(m.id)}
                    className={`border px-2 py-1 text-xs cursor-pointer transition ${
                      isSelected
                        ? 'border-white bg-white text-black font-bold'
                        : 'border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    [{m.name}]
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 5: Screenshots */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 border-b border-neutral-900 pb-1">
              5. CHART EVIDENCE (BEFORE &amp; AFTER)
            </h3>
            <div className="flex gap-2 mb-3">
              <select
                value={screenshotType}
                onChange={(e) => setScreenshotType(e.target.value as any)}
                className="bg-neutral-950 border border-neutral-800 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="before">BEFORE ENTRY CHART</option>
                <option value="after">AFTER EXIT CHART</option>
              </select>
              <input
                type="url"
                placeholder="Paste TradingView image URL"
                value={newScreenshotUrl}
                onChange={(e) => setNewScreenshotUrl(e.target.value)}
                className="flex-1 bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddScreenshot}
                className="px-3 py-1.5 bg-neutral-900 text-white border border-neutral-700 hover:bg-neutral-800 text-xs"
              >
                + ADD
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {beforeScreenshots.map((url, i) => (
                <div key={`b-${i}`} className="border border-neutral-800 bg-neutral-950 p-1">
                  <span className="text-[9px] text-neutral-500 uppercase block mb-1">BEFORE #{i + 1}</span>
                  <img src={url} alt="Before" className="h-16 w-full object-cover" />
                </div>
              ))}
              {afterScreenshots.map((url, i) => (
                <div key={`a-${i}`} className="border border-neutral-800 bg-neutral-950 p-1">
                  <span className="text-[9px] text-neutral-500 uppercase block mb-1">AFTER #{i + 1}</span>
                  <img src={url} alt="After" className="h-16 w-full object-cover" />
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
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
              {isSubmitting ? 'SAVING...' : initialTrade ? 'UPDATE TRADE' : 'COMMIT TRADE'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
