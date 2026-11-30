import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Trade, Setup, Mistake } from '../../types/trading';
import { formatINR } from '../../lib/formatters';
import { StatCard } from '../common/StatCard';

interface AnalyticsViewProps {
  trades: Trade[];
  setups: Setup[];
  mistakes: Mistake[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  trades,
  setups,
  mistakes
}) => {
  const [selectedType, setSelectedType] = useState<'ALL' | 'LONG' | 'SHORT'>('ALL');

  const closedTrades = useMemo(() => {
    return trades.filter((t) => {
      if (t.status !== 'CLOSED') return false;
      if (selectedType !== 'ALL' && t.tradeType !== selectedType) return false;
      return true;
    });
  }, [trades, selectedType]);

  const total = closedTrades.length;
  const wins = closedTrades.filter((t) => t.netPl > 0);
  const losses = closedTrades.filter((t) => t.netPl < 0);
  const winRate = total > 0 ? Math.round((wins.length / total) * 100) : 0;

  const grossProfit = wins.reduce((sum, t) => sum + t.netPl, 0);
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.netPl, 0));
  const profitFactor = grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? 99.9 : 0;
  const avgWin = wins.length > 0 ? Math.round(grossProfit / wins.length) : 0;
  const avgLoss = losses.length > 0 ? Math.round(grossLoss / losses.length) : 0;
  const expectancy = total > 0 ? Math.round((wins.length / total) * avgWin - (losses.length / total) * avgLoss) : 0;

  // 1. Weekday Analytics
  const weekdayAnalytics = useMemo(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const counts: { [day: string]: { total: number; wins: number; netPl: number } } = {
      Monday: { total: 0, wins: 0, netPl: 0 },
      Tuesday: { total: 0, wins: 0, netPl: 0 },
      Wednesday: { total: 0, wins: 0, netPl: 0 },
      Thursday: { total: 0, wins: 0, netPl: 0 },
      Friday: { total: 0, wins: 0, netPl: 0 }
    };

    closedTrades.forEach((t) => {
      const d = new Date(t.entryDate);
      const dayName = days[d.getDay()];
      if (counts[dayName]) {
        counts[dayName].total += 1;
        if (t.netPl > 0) counts[dayName].wins += 1;
        counts[dayName].netPl += t.netPl;
      }
    });

    return validDays.map((day) => {
      const data = counts[day];
      return {
        day: day.toUpperCase(),
        total: data.total,
        winRate: data.total > 0 ? Math.round((data.wins / data.total) * 100) : 0,
        netPl: Math.round(data.netPl)
      };
    });
  }, [closedTrades]);

  // 2. Sector Analytics
  const sectorAnalytics = useMemo(() => {
    const map = new Map<string, { total: number; wins: number; netPl: number }>();
    closedTrades.forEach((t) => {
      const sec = t.sector || 'Unassigned';
      const curr = map.get(sec) || { total: 0, wins: 0, netPl: 0 };
      curr.total += 1;
      if (t.netPl > 0) curr.wins += 1;
      curr.netPl += t.netPl;
      map.set(sec, curr);
    });

    return Array.from(map.entries())
      .map(([sector, data]) => ({
        sector,
        total: data.total,
        winRate: data.total > 0 ? Math.round((data.wins / data.total) * 100) : 0,
        netPl: Math.round(data.netPl)
      }))
      .sort((a, b) => b.netPl - a.netPl);
  }, [closedTrades]);

  // 3. Setup Analytics
  const setupAnalytics = useMemo(() => {
    return setups.map((s) => {
      const linked = closedTrades.filter((t) => t.setupId === s.id);
      const linkedWins = linked.filter((t) => t.netPl > 0);
      const netPl = Math.round(linked.reduce((sum, t) => sum + t.netPl, 0));
      return {
        name: s.name,
        total: linked.length,
        winRate: linked.length > 0 ? Math.round((linkedWins.length / linked.length) * 100) : 0,
        netPl
      };
    }).sort((a, b) => b.netPl - a.netPl);
  }, [setups, closedTrades]);

  // 4. Mistake Analytics
  const mistakeAnalytics = useMemo(() => {
    return mistakes.map((m) => {
      const linkedTrades = closedTrades.filter(
        (t) => Array.isArray(t.mistakeIds) && t.mistakeIds.includes(m.id)
      );
      const count = linkedTrades.length;
      const totalLoss = Math.abs(
        linkedTrades.filter((t) => t.netPl < 0).reduce((sum, t) => sum + t.netPl, 0)
      );
      return {
        name: m.name,
        count,
        totalLoss: Math.round(totalLoss)
      };
    }).filter((m) => m.count > 0).sort((a, b) => b.totalLoss - a.totalLoss);
  }, [mistakes, closedTrades]);

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Performance Analytics &amp; Edge Audit
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Statistical breakdown across Indian equity sectors, days of the week, setups, and mistakes.
          </p>
        </div>

        <div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
          >
            <option value="ALL">ALL TYPES (LONG &amp; SHORT)</option>
            <option value="LONG">LONG TRADES ONLY</option>
            <option value="SHORT">SHORT TRADES ONLY</option>
          </select>
        </div>
      </div>

      {/* StatCards Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Profit Factor"
          value={profitFactor}
          subtitle={`Win Rate: ${winRate}% (${wins.length}W / ${losses.length}L)`}
          badge="EDGE FACTOR"
        />
        <StatCard
          title="Expectancy / Trade"
          value={formatINR(expectancy, true)}
          subtitle="Expected return per planned entry"
          badge="MATH EDGE"
        />
        <StatCard
          title="Avg Winning Trade"
          value={formatINR(avgWin)}
          subtitle={`${wins.length} profitable executions`}
          badge="WIN SIZE"
        />
        <StatCard
          title="Avg Losing Trade"
          value={formatINR(avgLoss)}
          subtitle={`${losses.length} stop-loss executions`}
          badge="LOSS SIZE"
        />
      </div>

      {/* Row 1: Sector & Setup Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sector Analytics */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Sector Performance &amp; Win Rate
              </h3>
              <p className="text-[10px] text-neutral-500">Breakdown by NSE sector</p>
            </div>
          </div>

          <div className="space-y-2">
            {sectorAnalytics.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-600">No sector records</div>
            ) : (
              sectorAnalytics.map((item) => (
                <div key={item.sector} className="p-2.5 border border-neutral-800 bg-neutral-950 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{item.sector}</span>
                    <span className="font-bold text-white">
                      {formatINR(item.netPl, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-500 mt-1">
                    <span>{item.total} TRADES</span>
                    <span>WIN RATE: <b className="text-turbo">{item.winRate}%</b></span>
                  </div>
                  <div className="w-full bg-neutral-900 h-1 mt-1.5">
                    <div className="bg-turbo h-full shadow-[0_0_6px_#00E5FF]" style={{ width: `${item.winRate}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Setup Analytics */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Strategy Playbook Performance
              </h3>
              <p className="text-[10px] text-neutral-500">Demand &amp; Supply setup results</p>
            </div>
          </div>

          <div className="space-y-2">
            {setupAnalytics.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-600">No setups configured</div>
            ) : (
              setupAnalytics.map((item) => (
                <div key={item.name} className="p-2.5 border border-neutral-800 bg-neutral-950 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white truncate max-w-xs">{item.name}</span>
                    <span className="font-bold text-white">
                      {formatINR(item.netPl, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-500 mt-1">
                    <span>{item.total} TRADES EXECUTED</span>
                    <span>WIN RATE: <b className="text-turbo">{item.winRate}%</b></span>
                  </div>
                  <div className="w-full bg-neutral-900 h-1 mt-1.5">
                    <div className="bg-turbo h-full shadow-[0_0_6px_#00E5FF]" style={{ width: `${item.winRate}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Weekday Analysis & Mistake Cost */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Weekday Bar Chart */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Win Rate by Weekday (NSE/BSE)
              </h3>
              <p className="text-[10px] text-neutral-500">Entry day statistical edge</p>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayAnalytics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#1a2230" strokeDasharray="2 2" />
                <XAxis dataKey="day" stroke="#556677" fontSize={10} tickLine={false} />
                <YAxis stroke="#556677" fontSize={10} unit="%" domain={[0, 100]} tickLine={false} />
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
                  formatter={(val: any) => [`${val}%`, 'Win Rate']}
                />
                <Bar dataKey="winRate" fill="#00E5FF" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mistake Cost Breakdown */}
        <div className="bg-black border border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-900 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Financial Cost of Trading Mistakes
              </h3>
              <p className="text-[10px] text-neutral-500">Capital lost from tagged discipline mistakes</p>
            </div>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {mistakeAnalytics.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-600">
                Disciplined trading: No mistakes currently linked to losing trades.
              </div>
            ) : (
              mistakeAnalytics.map((m) => (
                <div
                  key={m.name}
                  className="p-2 border border-neutral-800 bg-neutral-950 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-white">[{m.name}]</span>
                    <div className="text-[10px] text-neutral-500 mt-0.5">
                      Committed in {m.count} trade(s)
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-neutral-300 font-mono">
                      -{formatINR(m.totalLoss)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
