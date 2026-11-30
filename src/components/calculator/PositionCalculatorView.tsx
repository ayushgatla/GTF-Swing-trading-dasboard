import React, { useState, useMemo } from 'react';
import { TradeType } from '../../types/trading';
import { calculatePositionSize } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface PositionCalculatorViewProps {
  defaultCapital: number;
  defaultRiskPercentage: number;
  onSendToPlanner?: (planned: {
    entry: number;
    stopLoss: number;
    target: number;
    quantity: number;
    tradeType: TradeType;
    riskPercentage: number;
  }) => void;
}

export const PositionCalculatorView: React.FC<PositionCalculatorViewProps> = ({
  defaultCapital,
  defaultRiskPercentage,
  onSendToPlanner
}) => {
  const [capital, setCapital] = useState<number>(defaultCapital);
  const [riskPercentage, setRiskPercentage] = useState<number>(defaultRiskPercentage);
  const [tradeType, setTradeType] = useState<TradeType>('LONG');
  const [entryPrice, setEntryPrice] = useState<number | ''>(2840);
  const [stopLoss, setStopLoss] = useState<number | ''>(2770);
  const [target, setTarget] = useState<number | ''>(3050);

  const calc = useMemo(() => {
    return calculatePositionSize({
      capital: Number(capital) || 0,
      riskPercentage: Number(riskPercentage) || 0,
      entryPrice: Number(entryPrice) || 0,
      stopLoss: Number(stopLoss) || 0,
      target: Number(target) || 0,
      tradeType
    });
  }, [capital, riskPercentage, entryPrice, stopLoss, target, tradeType]);

  const handleSendToPlanner = () => {
    if (!onSendToPlanner || !entryPrice || !stopLoss || !target) return;
    onSendToPlanner({
      entry: Number(entryPrice),
      stopLoss: Number(stopLoss),
      target: Number(target),
      quantity: calc.suggestedQuantity,
      tradeType,
      riskPercentage
    });
  };

  return (
    <div className="space-y-6 w-full font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Position Size &amp; Risk Calculator
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Strict risk-based sizing calculation to protect account capital
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setTradeType('LONG')}
            className={`px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
              tradeType === 'LONG'
                ? 'border-white bg-white text-black'
                : 'border-neutral-800 bg-neutral-950 text-neutral-400'
            }`}
          >
            LONG
          </button>
          <button
            onClick={() => setTradeType('SHORT')}
            className={`px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
              tradeType === 'SHORT'
                ? 'border-white bg-white text-black'
                : 'border-neutral-800 bg-neutral-950 text-neutral-400'
            }`}
          >
            SHORT
          </button>
        </div>
      </div>

      {/* Grid: Inputs vs Output */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left Inputs (5 cols) */}
        <div className="md:col-span-5 bg-black border border-neutral-800 p-4 space-y-3.5 text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 pb-2 border-b border-neutral-900">
            RISK &amp; EXECUTION PARAMETERS
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">TOTAL TRADING CAPITAL (₹)</label>
            <input
              type="number"
              step="1000"
              value={capital}
              onChange={(e) => setCapital(Number(e.target.value))}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-white"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-neutral-400">RISK PERCENTAGE</label>
              <span className="font-bold text-white">{riskPercentage}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.1"
              value={riskPercentage}
              onChange={(e) => setRiskPercentage(Number(e.target.value))}
              className="w-full accent-white"
            />
            <div className="flex justify-between text-[10px] text-neutral-600 mt-0.5">
              <span>0.5% (DEFENSIVE)</span>
              <span>1.5% (RECOMMENDED)</span>
              <span>5.0% (MAX)</span>
            </div>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">PLANNED ENTRY (₹)</label>
            <input
              type="number"
              step="0.05"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
            />
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">STOP LOSS (₹)</label>
            <input
              type="number"
              step="0.05"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-neutral-300"
            />
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">TARGET (₹)</label>
            <input
              type="number"
              step="0.05"
              value={target}
              onChange={(e) => setTarget(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
            />
          </div>
        </div>

        {/* Right Output (7 cols) */}
        <div className="md:col-span-7 bg-black border border-neutral-800 p-4 flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 pb-2 border-b border-neutral-900 mb-3">
              POSITION SIZING RECOMMENDATION
            </div>

            {/* Warning if Capital is Exceeded */}
            {calc.exceedsCapital && (
              <div className="border border-white bg-white text-black p-3 mb-3 text-xs">
                <span className="font-bold block uppercase">[CAPITAL CONSTRAINT WARNING]</span>
                <span>
                  Mathematical sizing exceeds available capital by {formatINR(calc.capitalExceededBy)}.
                  Order quantity has been capped at {calc.maxAllowedQuantity} whole shares.
                </span>
              </div>
            )}

            {/* Recommended Quantity Highlight */}
            <div className="border border-neutral-700 bg-neutral-950 p-4 text-center my-2">
              <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                RECOMMENDED ORDER SIZE
              </span>
              <div className="text-3xl font-bold text-white mt-1">
                {calc.suggestedQuantity}{' '}
                <span className="text-xs font-normal text-neutral-400">SHARES</span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                TOTAL CAPITAL REQUIRED: <b className="text-white">{formatINR(calc.positionValue)}</b>
              </p>
            </div>

            {/* Sizing Breakdown Table */}
            <div className="grid grid-cols-2 gap-2 text-xs mt-3">
              <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                <span className="text-neutral-500 text-[10px] uppercase block">MAX MONETARY RISK</span>
                <span className="font-bold text-white text-sm mt-0.5 block">
                  {formatINR(calc.maxRisk)}
                </span>
                <span className="text-[10px] text-neutral-500">₹{calc.riskPerShare} / share</span>
              </div>

              <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                <span className="text-neutral-500 text-[10px] uppercase block">R : R RATIO</span>
                <span className="font-bold text-white text-sm mt-0.5 block">
                  1 : {calc.rrRatio}
                </span>
                <span className="text-[10px] text-neutral-500">₹{calc.rewardPerShare} reward / share</span>
              </div>

              <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                <span className="text-neutral-500 text-[10px] uppercase block">EXPECTED PROFIT</span>
                <span className="font-bold text-white text-sm mt-0.5 block">
                  +{formatINR(calc.expectedProfit)}
                </span>
                <span className="text-[10px] text-neutral-500">Target: ₹{target}</span>
              </div>

              <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                <span className="text-neutral-500 text-[10px] uppercase block">ACCOUNT EXPOSURE</span>
                <span className="font-bold text-white text-sm mt-0.5 block">
                  {capital > 0 ? ((calc.positionValue / capital) * 100).toFixed(1) : 0}%
                </span>
                <span className="text-[10px] text-neutral-500">of account capital</span>
              </div>
            </div>
          </div>

          {onSendToPlanner && (
            <div className="pt-3 mt-3 border-t border-neutral-900 flex justify-end">
              <button
                onClick={handleSendToPlanner}
                className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon font-bold text-xs cursor-pointer transition shadow-[0_0_12px_rgba(0,229,255,0.3)]"
              >
                [TRANSFER TO PLANNER]
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
