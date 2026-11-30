import React, { useState, useMemo } from 'react';
import { Trade, DashboardMetrics } from '../../types/trading';
import { computeDashboardMetrics } from '../../lib/calculations';
import { formatINR, formatDate, formatPercentage } from '../../lib/formatters';
import { exportTradesToExcel, exportTradesToCSV, generatePerformancePDF } from '../../lib/export';
import { StatCard } from '../common/StatCard';

interface ReportsViewProps {
  trades: Trade[];
  accountCapital: number;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  trades,
  accountCapital
}) => {
  const [reportPeriod, setReportPeriod] = useState<'month' | 'quarter' | 'year' | 'all' | 'custom'>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const filteredTrades = useMemo(() => {
    if (reportPeriod === 'all') return trades;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return trades.filter((t) => {
      const d = new Date(t.exitDate || t.entryDate);
      if (isNaN(d.getTime())) return true;

      switch (reportPeriod) {
        case 'month':
          return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
        case 'quarter': {
          const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
          const qStart = new Date(currentYear, quarterStartMonth, 1);
          return d >= qStart;
        }
        case 'year':
          return d.getFullYear() === currentYear;
        case 'custom': {
          if (!customStart || !customEnd) return true;
          const start = new Date(customStart);
          const end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
          return d >= start && d <= end;
        }
        default:
          return true;
      }
    });
  }, [trades, reportPeriod, customStart, customEnd]);

  const metrics: DashboardMetrics = useMemo(() => {
    return computeDashboardMetrics(filteredTrades, accountCapital);
  }, [filteredTrades, accountCapital]);

  const periodTitle = useMemo(() => {
    switch (reportPeriod) {
      case 'month':
        return 'Monthly Performance Statement';
      case 'quarter':
        return 'Quarterly Performance Statement';
      case 'year':
        return 'Yearly Annual Trading Statement';
      case 'custom':
        return `Custom Statement (${formatDate(customStart)} - ${formatDate(customEnd)})`;
      default:
        return 'All-Time Comprehensive Trading Statement';
    }
  }, [reportPeriod, customStart, customEnd]);

  const handleExportPDF = () => {
    generatePerformancePDF(filteredTrades, metrics, periodTitle);
  };

  const handleExportExcel = () => {
    exportTradesToExcel(filteredTrades, `${periodTitle.replace(/\s+/g, '_')}.xlsx`);
  };

  const handleExportCSV = () => {
    exportTradesToCSV(filteredTrades, `${periodTitle.replace(/\s+/g, '_')}.csv`);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Performance Reports &amp; Statements
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Export verifiable financial records to PDF or Excel spreadsheet
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportPDF}
            className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
          >
            [EXPORT PDF]
          </button>

          <button
            onClick={handleExportExcel}
            className="px-3 py-1.5 bg-neutral-950 text-neutral-300 border border-neutral-700 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900 text-xs transition cursor-pointer"
          >
            [EXPORT EXCEL]
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-neutral-950 text-neutral-300 border border-neutral-700 hover:text-turbo hover:border-turbo/50 hover:bg-neutral-900 text-xs transition cursor-pointer"
          >
            [CSV]
          </button>
        </div>
      </div>

      {/* Period Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-neutral-800 p-2.5 bg-black text-xs">
        <div className="flex items-center space-x-2 text-neutral-400 text-[11px] uppercase tracking-wider">
          <span>STATEMENT PERIOD:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'ALL TIME' },
            { id: 'month', label: 'CURRENT MONTH' },
            { id: 'quarter', label: 'CURRENT QUARTER' },
            { id: 'year', label: 'CURRENT YEAR' },
            { id: 'custom', label: 'CUSTOM RANGE' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setReportPeriod(item.id as any)}
              className={`px-2.5 py-1 text-[11px] transition cursor-pointer ${
                reportPeriod === item.id
                  ? 'bg-turbo text-black font-bold shadow-[0_0_8px_rgba(0,229,255,0.25)]'
                  : 'text-neutral-400 hover:text-turbo border border-neutral-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {reportPeriod === 'custom' && (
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

      {/* Statement Document Container */}
      <div className="bg-black border border-neutral-800 p-6 space-y-6">
        {/* Title Header */}
        <div className="border-b border-neutral-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
              GTF SWING OPERATING SYSTEM
            </span>
            <h2 className="text-base font-bold text-white uppercase">{periodTitle}</h2>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              AUDITED ON: {formatDate(new Date().toISOString())} • INDIAN EQUITIES
            </p>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-neutral-500 uppercase block">STATEMENT NET P/L:</span>
            <span className="text-2xl font-bold text-white font-mono">
              {formatINR(metrics.netPl, true)}
            </span>
          </div>
        </div>

        {/* Executive Summary StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            title="Total Trades Executed"
            value={metrics.totalTrades}
            subtitle={`${metrics.winningTrades} Wins / ${metrics.losingTrades} Losses`}
            badge="STATEMENT COUNT"
          />
          <StatCard
            title="Win Rate"
            value={`${metrics.winRate}%`}
            subtitle="Strategy threshold: &gt; 50%"
            badge="WIN FREQUENCY"
          />
          <StatCard
            title="Profit Factor"
            value={metrics.profitFactor}
            subtitle="Gross Gain / Gross Loss"
            badge="EDGE"
          />
          <StatCard
            title="Avg Risk : Reward"
            value={`1 : ${metrics.avgRr}`}
            subtitle={`Avg Hold: ${metrics.avgHoldingDays} Days`}
            badge="DISCIPLINE"
          />
        </div>

        {/* Closed Trades Audit Table */}
        <div className="border border-neutral-800">
          <div className="px-4 py-2.5 bg-neutral-950 border-b border-neutral-800 text-xs font-bold text-white uppercase tracking-wider">
            TRADES AUDIT TRAIL ({filteredTrades.filter((t) => t.status === 'CLOSED').length} CLOSED)
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-950 text-neutral-500 text-[11px] border-b border-neutral-800">
                <tr>
                  <th className="py-2.5 px-3">SYMBOL</th>
                  <th className="py-2.5 px-2">TYPE</th>
                  <th className="py-2.5 px-2">ENTRY DATE</th>
                  <th className="py-2.5 px-2">EXIT DATE</th>
                  <th className="py-2.5 px-2 text-right">ENTRY ₹</th>
                  <th className="py-2.5 px-2 text-right">EXIT ₹</th>
                  <th className="py-2.5 px-2 text-right">QTY</th>
                  <th className="py-2.5 px-2 text-right">R:R</th>
                  <th className="py-2.5 px-3 text-right">NET P/L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900 text-neutral-300">
                {filteredTrades
                  .filter((t) => t.status === 'CLOSED')
                  .map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-950">
                      <td className="py-2.5 px-3 font-bold text-white">{t.symbol}</td>
                      <td className="py-2.5 px-2 text-neutral-400">[{t.tradeType}]</td>
                      <td className="py-2.5 px-2 text-neutral-400 text-[11px]">{formatDate(t.entryDate)}</td>
                      <td className="py-2.5 px-2 text-neutral-400 text-[11px]">{formatDate(t.exitDate)}</td>
                      <td className="py-2.5 px-2 text-right font-mono">₹{t.entryPrice}</td>
                      <td className="py-2.5 px-2 text-right font-mono">₹{t.exitPrice}</td>
                      <td className="py-2.5 px-2 text-right font-mono">{t.quantity}</td>
                      <td className="py-2.5 px-2 text-right font-mono">1:{t.rrRatio}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-white">
                        {formatINR(t.netPl, true)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
