import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';
import { Trade, PlannedTrade, DateFilterType } from '../../types/trading';
import { computeDashboardMetrics } from '../../lib/calculations';
import { formatINR, formatCompactINR, formatPercentage, formatDate } from '../../lib/formatters';
import { StatCard } from '../common/StatCard';

interface DashboardViewProps {
  trades: Trade[];
  plannedTrades: PlannedTrade[];
  accountCapital: number;
  setCurrentTab: (tab: any) => void;
  onSelectTrade?: (trade: Trade) => void;
  onNewTrade: () => void;
  onNewPlan: () => void;
  onOpenChart?: (symbol: string) => void;
  onOpenGrowwImport?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  trades,
  plannedTrades,
  accountCapital,
  setCurrentTab,
  onSelectTrade,
  onNewTrade,
  onNewPlan,
  onOpenChart,
  onOpenGrowwImport
}) => {
  const [dateFilter, setDateFilter] = useState<DateFilterType>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Filter trades based on date selection
  const filteredTrades = useMemo(() => {
    if (dateFilter === 'all') return trades;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return trades.filter((t) => {
      const tradeDate = new Date(t.exitDate || t.entryDate);
      if (isNaN(tradeDate.getTime())) return true;

      switch (dateFilter) {
        case 'this_month':
          return tradeDate.getFullYear() === currentYear && tradeDate.getMonth() === currentMonth;
        case 'last_month': {
          const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
          const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
          return tradeDate.getFullYear() === prevYear && tradeDate.getMonth() === prevMonth;
        }
        case 'last_3_months': {
          const threeMonthsAgo = new Date();
          threeMonthsAgo.setMonth(now.getMonth() - 3);
          return tradeDate >= threeMonthsAgo;
        }
        case 'last_6_months': {
          const sixMonthsAgo = new Date();
          sixMonthsAgo.setMonth(now.getMonth() - 6);
          return tradeDate >= sixMonthsAgo;
        }
        case 'this_year':
          return tradeDate.getFullYear() === currentYear;
        case 'custom': {
          if (!customStart || !customEnd) return true;
          const start = new Date(customStart);
          const end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
          return tradeDate >= start && tradeDate <= end;
        }
        default:
          return true;
      }
    });
  }, [trades, dateFilter, customStart, customEnd]);

  const metrics = useMemo(() => {
    return computeDashboardMetrics(filteredTrades, accountCapital);
  }, [filteredTrades, accountCapital]);

  const triggeredPlannedTrades = useMemo(() => {
    return plannedTrades.filter((p) => p.status === 'TRIGGERED' || p.status === 'WAITING_FOR_ENTRY');
  }, [plannedTrades]);

  const openTrades = useMemo(() => {
    return trades.filter((t) => t.status === 'OPEN');
  }, [trades]);

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Trading System Dashboard
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Indian Equity Swing Trading Performance &amp; Real-Time Telemetry
          </p>
        </div>
        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          {onOpenGrowwImport && (
            <button
              onClick={onOpenGrowwImport}
              className="px-3 py-1.5 bg-neutral-950 text-turbo border border-turbo/60 hover:bg-turbo/20 text-xs font-bold transition cursor-pointer whitespace-nowrap shadow-[0_0_8px_rgba(0,229,255,0.2)]"
              title="Import Groww Stocks P&L or Order History Report"
            >
              [IMPORT GROWW]
            </button>
          )}
          <button
            onClick={onNewTrade}
            className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.35)] whitespace-nowrap"
          >
            + RECORD TRADE
          </button>
          <button
            onClick={onNewPlan}
            className="px-3 py-1.5 bg-neutral-950 text-turbo border border-turbo/60 hover:bg-turbo/20 text-xs font-bold transition cursor-pointer whitespace-nowrap"
          >
            + PLAN SETUP
          </button>
        </div>
      </div>

      {/* Action Required Alert Banner (Addressing Key Problem: Forgetting to Track/Execute) */}
      {triggeredPlannedTrades.length > 0 && (
        <div className="p-4 bg-black border border-neutral-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="border border-white bg-white text-black px-1.5 py-0.2 text-[10px] font-bold">
                [ACTION REQUIRED]
              </span>
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                {triggeredPlannedTrades.length} Setup(s) In Or Approaching Demand Zone
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">
              Do not miss these verified setups. Confirm lower timeframe trigger and execute.
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              {triggeredPlannedTrades.map((p) => (
                <span
                  key={p.id}
                  className="border border-neutral-800 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-300"
                >
                  <b className="text-white">{p.symbol}</b> [{p.status}] • Planned: ₹{p.plannedEntry}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => setCurrentTab('planner')}
            className="px-3 py-1.5 bg-white text-black hover:bg-neutral-200 text-xs font-bold transition cursor-pointer shrink-0"
          >
            REVIEW SETUPS &gt;&gt;
          </button>
        </div>
      )}

      {/* Date Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-800 p-2.5 bg-black text-xs">
        <div className="flex items-center space-x-2 text-neutral-400 text-[11px] uppercase tracking-wider">
          <span>PERIOD FILTER:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'ALL TIME' },
            { id: 'this_month', label: 'THIS MONTH' },
            { id: 'last_month', label: 'LAST MONTH' },
            { id: 'last_3_months', label: 'LAST 3M' },
            { id: 'last_6_months', label: 'LAST 6M' },
            { id: 'this_year', label: 'THIS YEAR' },
            { id: 'custom', label: 'CUSTOM' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setDateFilter(item.id as DateFilterType)}
              className={`px-2.5 py-1 text-[11px] transition cursor-pointer whitespace-nowrap ${
                dateFilter === item.id
                  ? 'bg-turbo text-black font-bold shadow-[0_0_10px_rgba(0,229,255,0.35)]'
                  : 'bg-neutral-950 text-neutral-300 border border-neutral-800 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="flex items-center space-x-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-black border border-neutral-800 px-2 py-0.5 text-xs text-white"
            />
            <span className="text-neutral-600">TO</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-black border border-neutral-800 px-2 py-0.5 text-xs text-white"
            />
          </div>
        )}
      </div>

      {/* KPI StatCards Grid (Matching grp2 StatCard layout) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Net Profit / Loss"
          value={
            <span className={metrics.netPl >= 0 ? 'text-white' : 'text-neutral-300'}>
              {formatINR(metrics.netPl, true)}
            </span>
          }
          subtitle={`Gross: ${formatINR(metrics.grossProfit - metrics.grossLoss, true)}`}
          badge={metrics.netPl >= 0 ? '[PROFIT]' : '[DRAWDOWN]'}
          badgeColor={metrics.netPl >= 0 ? 'border-neutral-500 text-white' : 'border-neutral-600 text-neutral-400'}
        />

        <StatCard
          title="Win Rate"
          value={`${metrics.winRate}%`}
          subtitle={`${metrics.winningTrades} Wins / ${metrics.losingTrades} Losses`}
          badge="TARGET &gt; 50%"
        />

        <StatCard
          title="Profit Factor"
          value={metrics.profitFactor}
          subtitle={`Expectancy: ${formatINR(metrics.expectancy, true)}`}
          badge="PAYOFF RATIO"
        />

        <StatCard
          title="Avg Risk : Reward"
          value={`1 : ${metrics.avgRr}`}
          subtitle={`Avg Holding: ${metrics.avgHoldingDays} Days`}
          badge="SWING STYLE"
        />
      </div>

      {/* Charts Section: Equity Curve & Trade Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Equity Curve (2 cols) */}
        <div className="lg:col-span-2 bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Account Equity Curve
              </h3>
              <p className="text-[10px] text-neutral-500">Cumulative portfolio growth from executed swing trades</p>
            </div>
            <span className="text-[11px] text-neutral-400 border border-neutral-800 px-2 py-0.5">
              CURRENT: {metrics.totalTrades > 0 ? formatINR(accountCapital + metrics.netPl) : '₹0.00'}
            </span>
          </div>

          <div className="h-56 w-full">
            {metrics.equityCurve.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.equityCurve} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.35} />
                      <stop offset="50%" stopColor="#00B4D8" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="#0077B6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1a2230" strokeDasharray="2 2" />
                  <XAxis dataKey="date" stroke="#556677" fontSize={10} tickLine={false} />
                  <YAxis
                    stroke="#556677"
                    fontSize={10}
                    tickLine={false}
                    tickFormatter={(val) => formatCompactINR(val)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#000000',
                      borderColor: '#00E5FF',
                      borderRadius: '0px',
                      fontSize: '11px',
                      color: '#00E5FF',
                      fontFamily: 'monospace',
                      boxShadow: '0 0 10px rgba(0,229,255,0.2)'
                    }}
                    formatter={(val: any) => [formatINR(Number(val)), 'Account Equity']}
                  />
                  <Area
                    type="monotone"
                    dataKey="equity"
                    stroke="#00E5FF"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#equityGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center text-center p-4">
                <span className="text-xs text-neutral-500 uppercase tracking-wider font-mono">No closed trades logged</span>
                <p className="text-[10px] text-neutral-600 mt-1 max-w-sm">
                  Record executed swing trades or import your Groww transaction report to plot your cumulative equity curve.
                </p>
                {onOpenGrowwImport && (
                  <button
                    onClick={onOpenGrowwImport}
                    className="mt-3 px-3 py-1 bg-neutral-950 text-turbo border border-turbo/60 hover:bg-turbo/20 text-[11px] font-bold transition cursor-pointer"
                  >
                    [IMPORT GROWW REPORT]
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Trade Outcome Breakdown (1 col) */}
        <div className="bg-black border border-neutral-800 p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-1 border-b border-neutral-900 pb-2">
              Outcome Breakdown
            </h3>
            <p className="text-[10px] text-neutral-500 mb-2 mt-1">Closed trades outcome ratio</p>

            <div className="h-44 w-full flex items-center justify-center">
              {metrics.totalTrades === 0 ? (
                <span className="text-xs text-neutral-600">No closed trades logged</span>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.winLossDistribution}
                      innerRadius={45}
                      outerRadius={68}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      <Cell fill="#00E5FF" />
                      <Cell fill="#0077B6" />
                      <Cell fill="#1e293b" />
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#000000',
                        borderColor: '#00E5FF',
                        borderRadius: '0px',
                        fontSize: '11px',
                        color: '#ffffff',
                        fontFamily: 'monospace'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-neutral-900">
            <div className="border border-neutral-800 p-2 bg-neutral-950">
              <span className="text-[10px] text-neutral-500 uppercase block">Winners</span>
              <span className="font-bold text-turbo text-base">{metrics.winningTrades}</span>
            </div>
            <div className="border border-neutral-800 p-2 bg-neutral-950">
              <span className="text-[10px] text-neutral-500 uppercase block">Losses</span>
              <span className="font-bold text-neutral-400 text-base">{metrics.losingTrades}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Monthly Returns & Sector Contribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Net P/L Bar Chart */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Monthly Net Return (₹ P/L)
              </h3>
              <p className="text-[10px] text-neutral-500">Period financial distribution</p>
            </div>
            <span className="text-[11px] text-neutral-400 border border-neutral-800 px-2 py-0.5">
              CLOSED: {metrics.closedTradesCount}
            </span>
          </div>

          <div className="h-48 w-full">
            {metrics.monthlyReturns.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-600 text-xs border border-dashed border-neutral-900">
                <span>// NO CLOSED TRADES RECORDED</span>
                <span className="text-[10px] text-neutral-700 mt-1">Monthly performance bars will appear after first closed trade</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlyReturns} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="#1a2230" strokeDasharray="2 2" />
                  <XAxis dataKey="month" stroke="#556677" fontSize={10} tickLine={false} />
                  <YAxis stroke="#556677" fontSize={10} tickLine={false} tickFormatter={(val) => formatCompactINR(val)} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#000000',
                      borderColor: '#00E5FF',
                      borderRadius: '0px',
                      fontSize: '11px',
                      color: '#00E5FF',
                      fontFamily: 'monospace',
                      boxShadow: '0 0 10px rgba(0,229,255,0.2)'
                    }}
                    formatter={(val: any) => [formatINR(Number(val)), 'Net P/L']}
                  />
                  <Bar dataKey="netPl" fill="#00E5FF" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Sector Performance Breakdown */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Sector-Wise Contribution
              </h3>
              <p className="text-[10px] text-neutral-500">Profit contribution across Indian equities</p>
            </div>
            <span className="text-[11px] text-neutral-400 border border-neutral-800 px-2 py-0.5">
              SECTORS: {metrics.sectorDistribution.length}
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {metrics.sectorDistribution.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-600">No sector records</div>
            ) : (
              metrics.sectorDistribution.map((sec) => (
                <div
                  key={sec.sector}
                  className="p-2 border border-neutral-800 flex items-center justify-between text-xs hover:bg-neutral-950 transition"
                >
                  <div>
                    <span className="font-bold text-white">{sec.sector}</span>
                    <div className="text-[10px] text-neutral-500 mt-0.5">
                      {sec.count} Trades • Win Rate: {sec.winRate}%
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-white font-mono">
                      {formatINR(sec.netPl, true)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* History Table directly embedded on Dashboard (Matching grp2 style) */}
      <div className="bg-black border border-neutral-800">
        <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Recent Swing Trade Records ({trades.length})
            </h3>
            <p className="text-[10px] text-neutral-500 mt-0.5">Latest positions in journal</p>
          </div>
          <button
            onClick={() => setCurrentTab('journal')}
            className="text-xs text-white hover:underline cursor-pointer"
          >
            [VIEW ALL IN JOURNAL]
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-500 text-[11px] border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-3">SYMBOL</th>
                <th className="py-2.5 px-3">TYPE</th>
                <th className="py-2.5 px-3">STATUS</th>
                <th className="py-2.5 px-3">ENTRY DATE</th>
                <th className="py-2.5 px-3 text-right">ENTRY ₹</th>
                <th className="py-2.5 px-3 text-right">EXIT ₹</th>
                <th className="py-2.5 px-3 text-right">QTY</th>
                <th className="py-2.5 px-3 text-right">R:R</th>
                <th className="py-2.5 px-3 text-right">NET P/L</th>
                <th className="py-2.5 px-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900 text-neutral-300">
              {trades.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs text-neutral-500 font-mono">
                    <p className="font-bold text-neutral-400">// NO SWING TRADES LOGGED YET</p>
                    <p className="text-[10px] text-neutral-600 mt-1">
                      Click the [+ TRADE] button above or in the navigation bar to log your first position.
                    </p>
                  </td>
                </tr>
              ) : (
                trades.slice(0, 5).map((t) => (
                  <tr key={t.id} className="hover:bg-neutral-950 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-white">
                      {t.symbol}
                      <span className="block text-[10px] text-neutral-500 font-normal">{t.stockName}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="border border-neutral-700 px-1.5 py-0.5 text-[10px]">
                        [{t.tradeType}]
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`border px-1.5 py-0.5 text-[10px] ${
                        t.status === 'CLOSED'
                          ? 'border-neutral-700 text-neutral-400'
                          : 'border-white text-black bg-white font-bold'
                      }`}>
                        [{t.status}]
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-neutral-400 text-[11px]">{formatDate(t.entryDate)}</td>
                    <td className="py-2.5 px-3 text-right font-mono">₹{t.entryPrice}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{t.exitPrice ? `₹${t.exitPrice}` : '-'}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{t.quantity}</td>
                    <td className="py-2.5 px-3 text-right font-mono">1:{t.rrRatio}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                      {t.status === 'CLOSED' ? (
                        <span className={t.netPl >= 0 ? 'text-white' : 'text-neutral-400'}>
                          {formatINR(t.netPl, true)}
                        </span>
                      ) : (
                        <span className="text-neutral-600">[OPEN]</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {onOpenChart && (
                        <button
                          onClick={() => onOpenChart(t.symbol)}
                          className="text-white hover:underline cursor-pointer text-[11px]"
                        >
                          [CHART]
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
