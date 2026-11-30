import { Trade, TradeCharges, TradeType, DashboardMetrics, Setup, Mistake } from '../types/trading';

/**
 * Calculates Indian delivery charges for equity swing trading.
 */
export function calculateIndianCharges(
  entryPrice: number,
  exitPrice: number,
  quantity: number,
  brokeragePerOrder = 20
): TradeCharges {
  if (quantity <= 0 || entryPrice <= 0) {
    return {
      brokerage: 0,
      stt: 0,
      exchangeCharges: 0,
      gst: 0,
      sebiCharges: 0,
      stampDuty: 0,
      otherCharges: 0,
      totalCharges: 0
    };
  }

  const buyTurnover = entryPrice * quantity;
  const effectiveExit = exitPrice > 0 ? exitPrice : entryPrice;
  const sellTurnover = effectiveExit * quantity;
  const totalTurnover = buyTurnover + sellTurnover;

  // Brokerage: ₹20 on buy, and ₹20 on sell if exit price provided
  const brokerage = exitPrice > 0 ? brokeragePerOrder * 2 : brokeragePerOrder;

  // STT: 0.1% on delivery buy and sell turnover
  const stt = (buyTurnover + sellTurnover) * 0.001;

  // Exchange txn charge: NSE approx 0.00345%
  const exchangeCharges = totalTurnover * 0.0000345;

  // SEBI turnover charge: ₹10 per crore (0.0001%)
  const sebiCharges = totalTurnover * 0.000001;

  // Stamp duty: 0.015% on buy side only
  const stampDuty = buyTurnover * 0.00015;

  // GST: 18% on (Brokerage + Exchange Charges + SEBI charges)
  const gst = (brokerage + exchangeCharges + sebiCharges) * 0.18;

  const totalCharges = Math.round((brokerage + stt + exchangeCharges + sebiCharges + stampDuty + gst) * 100) / 100;

  return {
    brokerage: Math.round(brokerage * 100) / 100,
    stt: Math.round(stt * 100) / 100,
    exchangeCharges: Math.round(exchangeCharges * 100) / 100,
    gst: Math.round(gst * 100) / 100,
    sebiCharges: Math.round(sebiCharges * 100) / 100,
    stampDuty: Math.round(stampDuty * 100) / 100,
    otherCharges: 0,
    totalCharges
  };
}

/**
 * Calculates complete trade metrics including R:R, gross/net P&L, holding period, and return %.
 */
export function calculateTradeMetrics(params: {
  tradeType: TradeType;
  entryPrice: number;
  exitPrice?: number;
  stopLoss: number;
  target: number;
  quantity: number;
  entryDate: string;
  exitDate?: string;
  charges?: Partial<TradeCharges>;
}) {
  const { tradeType, entryPrice, exitPrice, stopLoss, target, quantity, entryDate, exitDate } = params;

  const capitalInvested = Math.round(entryPrice * quantity * 100) / 100;

  // Risk and Reward per share
  let riskPerShare = 0;
  let rewardPerShare = 0;

  if (tradeType === 'LONG') {
    riskPerShare = Math.max(0.01, entryPrice - stopLoss);
    rewardPerShare = Math.max(0, target - entryPrice);
  } else {
    // SHORT
    riskPerShare = Math.max(0.01, stopLoss - entryPrice);
    rewardPerShare = Math.max(0, entryPrice - target);
  }

  const rrRatio = riskPerShare > 0 ? Math.round((rewardPerShare / riskPerShare) * 100) / 100 : 0;
  const riskPercentage = entryPrice > 0 ? Math.round((riskPerShare / entryPrice) * 10000) / 100 : 0;
  const rewardPercentage = entryPrice > 0 ? Math.round((rewardPerShare / entryPrice) * 10000) / 100 : 0;

  // Auto calculate default Indian charges if not fully provided
  const computedCharges = calculateIndianCharges(entryPrice, exitPrice || 0, quantity);
  const actualCharges: TradeCharges = {
    brokerage: params.charges?.brokerage ?? computedCharges.brokerage,
    stt: params.charges?.stt ?? computedCharges.stt,
    exchangeCharges: params.charges?.exchangeCharges ?? computedCharges.exchangeCharges,
    gst: params.charges?.gst ?? computedCharges.gst,
    sebiCharges: params.charges?.sebiCharges ?? computedCharges.sebiCharges,
    stampDuty: params.charges?.stampDuty ?? computedCharges.stampDuty,
    otherCharges: params.charges?.otherCharges ?? 0,
    totalCharges: 0
  };
  actualCharges.totalCharges = Math.round(
    (actualCharges.brokerage +
      actualCharges.stt +
      actualCharges.exchangeCharges +
      actualCharges.gst +
      actualCharges.sebiCharges +
      actualCharges.stampDuty +
      actualCharges.otherCharges) * 100
  ) / 100;

  let grossPl = 0;
  let netPl = 0;
  let returnPercentage = 0;

  if (exitPrice && exitPrice > 0) {
    if (tradeType === 'LONG') {
      grossPl = (exitPrice - entryPrice) * quantity;
    } else {
      grossPl = (entryPrice - exitPrice) * quantity;
    }
    grossPl = Math.round(grossPl * 100) / 100;
    netPl = Math.round((grossPl - actualCharges.totalCharges) * 100) / 100;
    if (capitalInvested > 0) {
      returnPercentage = Math.round((netPl / capitalInvested) * 10000) / 100;
    }
  }

  // Holding days
  let holdingDays = 0;
  if (entryDate) {
    const start = new Date(entryDate).getTime();
    const end = exitDate ? new Date(exitDate).getTime() : new Date().getTime();
    const diffTime = Math.max(0, end - start);
    holdingDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  }

  return {
    capitalInvested,
    charges: actualCharges,
    grossPl,
    netPl,
    riskPercentage,
    rewardPercentage,
    rrRatio,
    holdingDays,
    returnPercentage
  };
}

/**
 * Calculates Position Sizing
 */
export function calculatePositionSize(params: {
  capital: number;
  riskPercentage: number;
  entryPrice: number;
  stopLoss: number;
  target?: number;
  tradeType?: TradeType;
}) {
  const { capital, riskPercentage, entryPrice, stopLoss, target = 0, tradeType = 'LONG' } = params;

  if (capital <= 0 || riskPercentage <= 0 || entryPrice <= 0 || stopLoss <= 0) {
    return {
      maxRisk: 0,
      riskPerShare: 0,
      rewardPerShare: 0,
      suggestedQuantity: 0,
      positionValue: 0,
      expectedProfit: 0,
      rrRatio: 0,
      exceedsCapital: false,
      capitalExceededBy: 0,
      maxAllowedQuantity: 0
    };
  }

  const maxRisk = Math.round((capital * (riskPercentage / 100)) * 100) / 100;
  const riskPerShare =
    tradeType === 'LONG'
      ? Math.max(0.01, entryPrice - stopLoss)
      : Math.max(0.01, stopLoss - entryPrice);

  const rewardPerShare =
    target > 0
      ? tradeType === 'LONG'
        ? Math.max(0, target - entryPrice)
        : Math.max(0, entryPrice - target)
      : 0;

  const rawQuantity = Math.floor(maxRisk / riskPerShare);
  const positionValue = Math.round(rawQuantity * entryPrice * 100) / 100;

  const maxAllowedQuantity = Math.floor(capital / entryPrice);
  const exceedsCapital = positionValue > capital;
  const suggestedQuantity = exceedsCapital ? maxAllowedQuantity : rawQuantity;
  const actualPositionValue = Math.round(suggestedQuantity * entryPrice * 100) / 100;
  const expectedProfit = Math.round(suggestedQuantity * rewardPerShare * 100) / 100;
  const rrRatio = riskPerShare > 0 && rewardPerShare > 0 ? Math.round((rewardPerShare / riskPerShare) * 100) / 100 : 0;

  return {
    maxRisk,
    riskPerShare: Math.round(riskPerShare * 100) / 100,
    rewardPerShare: Math.round(rewardPerShare * 100) / 100,
    suggestedQuantity,
    positionValue: actualPositionValue,
    expectedProfit,
    rrRatio,
    exceedsCapital,
    capitalExceededBy: exceedsCapital ? Math.round((positionValue - capital) * 100) / 100 : 0,
    maxAllowedQuantity
  };
}

/**
 * Computes Dashboard & Analytical aggregate statistics from real trade records.
 */
export function computeDashboardMetrics(trades: Trade[], startingCapital = 0): DashboardMetrics {
  const closedTrades = trades
    .filter((t) => t.status === 'CLOSED')
    .sort((a, b) => new Date(a.exitDate || a.entryDate).getTime() - new Date(b.exitDate || b.entryDate).getTime());

  const openTrades = trades.filter((t) => t.status === 'OPEN');

  const totalTrades = closedTrades.length;
  const winningTrades = closedTrades.filter((t) => t.netPl > 0);
  const losingTrades = closedTrades.filter((t) => t.netPl < 0);
  const breakEvenTrades = closedTrades.filter((t) => t.netPl === 0);

  const winRate = totalTrades > 0 ? Math.round((winningTrades.length / totalTrades) * 10000) / 100 : 0;

  const grossProfit = winningTrades.reduce((sum, t) => sum + t.netPl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.netPl, 0));
  const netPl = Math.round((grossProfit - grossLoss) * 100) / 100;

  const profitFactor = grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? 99.99 : 0;

  // Average R:R
  const totalRr = closedTrades.reduce((sum, t) => sum + (t.rrRatio || 0), 0);
  const avgRr = totalTrades > 0 ? Math.round((totalRr / totalTrades) * 100) / 100 : 0;

  // Average holding period
  const totalHolding = closedTrades.reduce((sum, t) => sum + (t.holdingDays || 0), 0);
  const avgHoldingDays = totalTrades > 0 ? Math.round(totalHolding / totalTrades) : 0;

  // Best & worst trades
  let bestTrade: { stock: string; netPl: number; returnPercentage: number } | null = null;
  let worstTrade: { stock: string; netPl: number; returnPercentage: number } | null = null;

  if (closedTrades.length > 0) {
    const sortedByPl = [...closedTrades].sort((a, b) => b.netPl - a.netPl);
    const best = sortedByPl[0];
    const worst = sortedByPl[sortedByPl.length - 1];

    if (best && best.netPl > 0) {
      bestTrade = { stock: best.symbol || best.stockName, netPl: best.netPl, returnPercentage: best.returnPercentage };
    }
    if (worst && worst.netPl < 0) {
      worstTrade = { stock: worst.symbol || worst.stockName, netPl: worst.netPl, returnPercentage: worst.returnPercentage };
    }
  }

  // Expectancy
  const avgWin = winningTrades.length > 0 ? grossProfit / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
  const winProb = totalTrades > 0 ? winningTrades.length / totalTrades : 0;
  const lossProb = totalTrades > 0 ? losingTrades.length / totalTrades : 0;
  const expectancy = Math.round((winProb * avgWin - lossProb * avgLoss) * 100) / 100;

  // Equity Curve and Drawdown
  let runningEquity = startingCapital;
  let peakEquity = startingCapital;
  let maxDrawdown = 0;
  let maxDrawdownPercentage = 0;

  const equityCurve: { date: string; equity: number; netPl: number; tradeSymbol: string }[] = [];

  if (closedTrades.length > 0) {
    equityCurve.push({
      date: 'Initial',
      equity: startingCapital,
      netPl: 0,
      tradeSymbol: 'Starting Capital'
    });

    closedTrades.forEach((trade) => {
      runningEquity += trade.netPl;
      if (runningEquity > peakEquity) {
        peakEquity = runningEquity;
      }
      const currentDrawdown = peakEquity - runningEquity;
      const currentDrawdownPct = peakEquity > 0 ? (currentDrawdown / peakEquity) * 100 : 0;

      if (currentDrawdown > maxDrawdown) {
        maxDrawdown = currentDrawdown;
        maxDrawdownPercentage = Math.round(currentDrawdownPct * 100) / 100;
      }

      equityCurve.push({
        date: trade.exitDate || trade.entryDate,
        equity: Math.round(runningEquity * 100) / 100,
        netPl: trade.netPl,
        tradeSymbol: trade.symbol
      });
    });
  }

  // Monthly Returns
  const monthlyMap = new Map<string, { netPl: number; tradesCount: number; wins: number }>();
  closedTrades.forEach((trade) => {
    const d = new Date(trade.exitDate || trade.entryDate);
    const monthKey = `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
    const curr = monthlyMap.get(monthKey) || { netPl: 0, tradesCount: 0, wins: 0 };
    curr.netPl += trade.netPl;
    curr.tradesCount += 1;
    if (trade.netPl > 0) curr.wins += 1;
    monthlyMap.set(monthKey, curr);
  });

  const monthlyReturns = Array.from(monthlyMap.entries()).map(([month, data]) => ({
    month,
    netPl: Math.round(data.netPl * 100) / 100,
    tradesCount: data.tradesCount,
    winRate: data.tradesCount > 0 ? Math.round((data.wins / data.tradesCount) * 100) : 0
  }));

  // Sector Distribution
  const sectorMap = new Map<string, { count: number; netPl: number; wins: number }>();
  closedTrades.forEach((trade) => {
    const sec = trade.sector || 'Unassigned';
    const curr = sectorMap.get(sec) || { count: 0, netPl: 0, wins: 0 };
    curr.count += 1;
    curr.netPl += trade.netPl;
    if (trade.netPl > 0) curr.wins += 1;
    sectorMap.set(sec, curr);
  });

  const sectorDistribution = Array.from(sectorMap.entries()).map(([sector, data]) => ({
    sector,
    count: data.count,
    netPl: Math.round(data.netPl * 100) / 100,
    winRate: data.count > 0 ? Math.round((data.wins / data.count) * 100) : 0
  }));

  const winLossDistribution = [
    { name: 'Winning Trades', value: winningTrades.length, color: '#10B981' },
    { name: 'Losing Trades', value: losingTrades.length, color: '#EF4444' },
    { name: 'Break Even', value: breakEvenTrades.length, color: '#64748B' }
  ];

  return {
    totalTrades,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    breakEvenTrades: breakEvenTrades.length,
    winRate,
    grossProfit: Math.round(grossProfit * 100) / 100,
    grossLoss: Math.round(grossLoss * 100) / 100,
    netPl,
    avgRr,
    avgHoldingDays,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    maxDrawdownPercentage,
    openTradesCount: openTrades.length,
    closedTradesCount: closedTrades.length,
    bestTrade,
    worstTrade,
    profitFactor,
    expectancy,
    equityCurve,
    monthlyReturns,
    sectorDistribution,
    winLossDistribution
  };
}

/**
 * Computes dynamic setup stats
 */
export function computeSetupStats(setups: Setup[], trades: Trade[]): Setup[] {
  const closedTrades = trades.filter((t) => t.status === 'CLOSED');

  return setups.map((setup) => {
    const linked = closedTrades.filter((t) => t.setupId === setup.id);
    const tradesCount = linked.length;
    const wins = linked.filter((t) => t.netPl > 0).length;
    const winRate = tradesCount > 0 ? Math.round((wins / tradesCount) * 100) : 0;
    const netPl = Math.round(linked.reduce((sum, t) => sum + t.netPl, 0) * 100) / 100;
    const avgRr =
      tradesCount > 0
        ? Math.round((linked.reduce((sum, t) => sum + (t.rrRatio || 0), 0) / tradesCount) * 100) / 100
        : 0;

    return {
      ...setup,
      tradesCount,
      winRate,
      netPl,
      avgRr
    };
  });
}

/**
 * Computes mistake statistics
 */
export function computeMistakeStats(mistakes: Mistake[], trades: Trade[]): Mistake[] {
  const closedTrades = trades.filter((t) => t.status === 'CLOSED');

  return mistakes.map((mistake) => {
    const linked = closedTrades.filter(
      (t) => Array.isArray(t.mistakeIds) && t.mistakeIds.includes(mistake.id)
    );
    const count = linked.length;
    // Loss impact: sum of losses where this mistake was present
    const totalLoss = Math.abs(
      linked.filter((t) => t.netPl < 0).reduce((sum, t) => sum + t.netPl, 0)
    );

    return {
      ...mistake,
      count,
      totalLoss: Math.round(totalLoss * 100) / 100
    };
  });
}

