import React, { useState, useMemo } from 'react';
import { Mistake, Trade } from '../../types/trading';
import { computeMistakeStats } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';
import { StatCard } from '../common/StatCard';

interface MistakeTrackerViewProps {
  mistakes: Mistake[];
  trades: Trade[];
  onSaveMistake: (mistake: Omit<Mistake, 'id' | 'createdAt'> & { id?: string }) => Promise<Mistake>;
  onDeleteMistake: (id: string) => Promise<void>;
}

export const MistakeTrackerView: React.FC<MistakeTrackerViewProps> = ({
  mistakes,
  trades,
  onSaveMistake,
  onDeleteMistake
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Execution');
  const [description, setDescription] = useState('');

  const computedMistakes = useMemo(() => {
    return computeMistakeStats(mistakes, trades).sort((a, b) => (b.count || 0) - (a.count || 0));
  }, [mistakes, trades]);

  const totalMistakesLogged = useMemo(() => {
    return computedMistakes.reduce((sum, m) => sum + (m.count || 0), 0);
  }, [computedMistakes]);

  const totalCostOfMistakes = useMemo(() => {
    return computedMistakes.reduce((sum, m) => sum + (m.totalLoss || 0), 0);
  }, [computedMistakes]);

  const mostFrequentMistake = computedMistakes.find((m) => (m.count || 0) > 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSaveMistake({
      name: name.trim(),
      category,
      description: description.trim(),
      isPredefined: false
    });
    setName('');
    setDescription('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Discipline &amp; Mistake Audit Ledger
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Identify recurring execution flaws and eliminate the biggest leaks in your capital.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon shadow-[0_0_12px_rgba(0,229,255,0.35)] text-xs font-bold transition cursor-pointer"
        >
          + ADD CUSTOM MISTAKE
        </button>
      </div>

      {/* StatCards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          title="Total Cost of Mistakes"
          value={`-${formatINR(totalCostOfMistakes)}`}
          subtitle="Capital lost across tagged trades"
          badge="FINANCIAL DRAIN"
        />

        <StatCard
          title="Most Frequent Violation"
          value={mostFrequentMistake ? `[${mostFrequentMistake.name}]` : 'None Logged'}
          subtitle={mostFrequentMistake ? `Committed in ${mostFrequentMistake.count} trades` : 'Disciplined execution'}
          badge="PRIMARY FLAW"
        />

        <StatCard
          title="Total Infractions Tagged"
          value={totalMistakesLogged}
          subtitle="Across all swing trades"
          badge="DISCIPLINE COUNT"
        />
      </div>

      {/* Table matching grp2 */}
      <div className="bg-black border border-neutral-800">
        <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Mistakes Ledger ({computedMistakes.length})
          </h3>
          <span className="text-[11px] text-neutral-500">
            DISCIPLINE FRAMEWORK
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-500 text-[11px] border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-3">MISTAKE NAME</th>
                <th className="py-2.5 px-3">CATEGORY</th>
                <th className="py-2.5 px-3">DESCRIPTION</th>
                <th className="py-2.5 px-3 text-right">FREQUENCY</th>
                <th className="py-2.5 px-3 text-right">FINANCIAL LOSS</th>
                <th className="py-2.5 px-3 text-right">TYPE / ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900 text-neutral-300">
              {computedMistakes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-neutral-500 font-mono">
                    <p className="font-bold text-neutral-400">// NO MISTAKE PATTERNS LOGGED</p>
                    <p className="text-[10px] text-neutral-600 mt-1">
                      Click &quot;+ DEFINE MISTAKE&quot; to categorize execution and psychological errors.
                    </p>
                  </td>
                </tr>
              ) : (
                computedMistakes.map((m) => {
                const count = m.count || 0;
                const loss = m.totalLoss || 0;

                return (
                  <tr key={m.id} className="hover:bg-neutral-950 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-white">
                      [{m.name}]
                    </td>

                    <td className="py-2.5 px-3">
                      <span className="border border-neutral-700 px-1.5 py-0.5 text-[10px]">
                        {m.category.toUpperCase()}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-neutral-400 max-w-sm">
                      {m.description || '-'}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                      <span className={count > 0 ? 'text-white' : 'text-neutral-600'}>
                        {count} TIME{count !== 1 ? 'S' : ''}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                      {loss > 0 ? (
                        <span className="text-neutral-300">-{formatINR(loss)}</span>
                      ) : (
                        <span className="text-neutral-600">₹0.00</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      {m.isPredefined ? (
                        <span className="text-[10px] text-neutral-600 font-mono">[STANDARD]</span>
                      ) : (
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete custom mistake "${m.name}"?`)) {
                              onDeleteMistake(m.id);
                            }
                          }}
                          className="text-neutral-500 hover:text-white cursor-pointer text-[11px]"
                        >
                          [DELETE]
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm font-mono">
          <div className="w-full max-w-md bg-black border border-neutral-700 p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                ADD CUSTOM MISTAKE CATEGORY
              </span>
              <button onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-white text-xs">
                [CLOSE]
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">MISTAKE NAME *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Moved Stop Loss prematurely"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">CATEGORY</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                >
                  <option value="Execution">Execution</option>
                  <option value="Psychology">Psychology</option>
                  <option value="Risk Management">Risk Management</option>
                  <option value="Discipline">Discipline</option>
                  <option value="Strategy">Strategy</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">DESCRIPTION</label>
                <textarea
                  rows={2}
                  placeholder="Detail the failure mode..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 bg-black text-white border border-neutral-700 text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-white text-black font-bold text-xs"
                >
                  ADD MISTAKE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
