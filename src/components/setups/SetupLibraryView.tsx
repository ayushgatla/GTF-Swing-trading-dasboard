import React, { useState, useMemo } from 'react';
import { Setup, Trade } from '../../types/trading';
import { computeSetupStats } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';

interface SetupLibraryViewProps {
  setups: Setup[];
  trades: Trade[];
  onSaveSetup: (setup: Omit<Setup, 'id' | 'createdAt'> & { id?: string }) => Promise<Setup>;
  onDeleteSetup: (id: string) => Promise<void>;
}

export const SetupLibraryView: React.FC<SetupLibraryViewProps> = ({
  setups,
  trades,
  onSaveSetup,
  onDeleteSetup
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSetup, setEditingSetup] = useState<Setup | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [entryRules, setEntryRules] = useState('');
  const [exitRules, setExitRules] = useState('');
  const [slRules, setSlRules] = useState('');
  const [riskRules, setRiskRules] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');

  const computedSetups = useMemo(() => {
    return computeSetupStats(setups, trades);
  }, [setups, trades]);

  const handleOpenModal = (setup?: Setup) => {
    if (setup) {
      setEditingSetup(setup);
      setName(setup.name);
      setDescription(setup.description);
      setEntryRules(setup.entryRules);
      setExitRules(setup.exitRules);
      setSlRules(setup.slRules);
      setRiskRules(setup.riskRules);
      setPersonalNotes(setup.personalNotes || '');
    } else {
      setEditingSetup(null);
      setName('');
      setDescription('');
      setEntryRules('');
      setExitRules('');
      setSlRules('');
      setRiskRules('Max 1.5% account capital.');
      setPersonalNotes('');
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await onSaveSetup({
      id: editingSetup?.id,
      name: name.trim(),
      description: description.trim(),
      entryRules: entryRules.trim(),
      exitRules: exitRules.trim(),
      slRules: slRules.trim(),
      riskRules: riskRules.trim(),
      personalNotes: personalNotes.trim()
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Top Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            Strategy Playbook &amp; Setup Database
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Institutional Demand &amp; Supply rules, entry criteria, and real profitability statistics
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon shadow-[0_0_12px_rgba(0,229,255,0.35)] text-xs font-bold transition cursor-pointer"
        >
          + ADD SETUP STRATEGY
        </button>
      </div>

      {/* Cards Grid */}
      {computedSetups.length === 0 ? (
        <div className="bg-black border border-neutral-800 p-12 text-center text-xs font-mono">
          <p className="font-bold text-white uppercase tracking-wider">// NO STRATEGY SETUPS RECORDED</p>
          <p className="text-neutral-500 text-[11px] mt-1 mb-4">
            Document your GTF Demand &amp; Supply setups (e.g. &quot;Daily Drop-Base-Rally&quot;, &quot;Weekly Retest&quot;) to calculate strategy performance automatically.
          </p>
          <button
            onClick={() => handleOpenModal()}
            className="px-3 py-1.5 bg-white text-black hover:bg-neutral-200 font-bold uppercase text-xs cursor-pointer"
          >
            + ADD FIRST SETUP STRATEGY
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {computedSetups.map((setup) => {
          const tradesCount = setup.tradesCount || 0;
          const winRate = setup.winRate || 0;
          const netPl = setup.netPl || 0;

          return (
            <div
              key={setup.id}
              className="bg-black border border-neutral-800 p-4 flex flex-col justify-between hover:border-neutral-700 transition"
            >
              <div>
                <div className="flex items-start justify-between pb-2 border-b border-neutral-900">
                  <div>
                    <h3 className="text-sm font-bold text-white">[{setup.name}]</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">{setup.description}</p>
                  </div>

                  <div className="space-x-2 shrink-0 ml-2">
                    <button
                      onClick={() => handleOpenModal(setup)}
                      className="text-neutral-400 hover:text-white cursor-pointer text-[11px]"
                    >
                      [EDIT]
                    </button>
                    {setups.length > 1 && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete setup "${setup.name}"?`)) {
                            onDeleteSetup(setup.id);
                          }
                        }}
                        className="text-neutral-500 hover:text-white cursor-pointer text-[11px]"
                      >
                        [DEL]
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Stats Ribbon */}
                <div className="grid grid-cols-3 gap-2 my-3 p-2.5 bg-neutral-950 border border-neutral-800 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-neutral-500 uppercase block">TRADES</span>
                    <span className="font-bold text-white">{tradesCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-500 uppercase block">WIN RATE</span>
                    <span className="font-bold text-white">{winRate}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-500 uppercase block">NET P/L</span>
                    <span className="font-bold text-white font-mono">
                      {formatINR(netPl, true)}
                    </span>
                  </div>
                </div>

                {/* Rules */}
                <div className="space-y-2 text-xs">
                  {setup.entryRules && (
                    <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                        ENTRY TRIGGER &amp; RULES:
                      </span>
                      <p className="text-neutral-300 leading-relaxed">{setup.entryRules}</p>
                    </div>
                  )}

                  {setup.exitRules && (
                    <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                        EXIT &amp; TARGET RULES:
                      </span>
                      <p className="text-neutral-300 leading-relaxed">{setup.exitRules}</p>
                    </div>
                  )}

                  {setup.slRules && (
                    <div className="p-2.5 border border-neutral-800 bg-neutral-950">
                      <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                        STOP LOSS PLACEMENT:
                      </span>
                      <p className="text-neutral-300 leading-relaxed">{setup.slRules}</p>
                    </div>
                  )}

                  {setup.riskRules && (
                    <div className="p-2 border border-neutral-800">
                      <span className="text-[10px] uppercase text-neutral-500 block">RISK RULES:</span>
                      <span className="text-neutral-300">{setup.riskRules}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm font-mono">
          <div className="w-full max-w-2xl bg-black border border-neutral-700 p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                {editingSetup ? 'EDIT SETUP STRATEGY' : 'ADD NEW SETUP STRATEGY'}
              </span>
              <button onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-white text-xs">
                [CLOSE]
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-neutral-400 mb-1">SETUP NAME *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GTF Daily Demand Zone (Drop-Base-Rally)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">DESCRIPTION</label>
                <input
                  type="text"
                  placeholder="e.g. Institutional demand origin with high volume impulse"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">ENTRY RULES &amp; TRIGGERS</label>
                <textarea
                  rows={2}
                  placeholder="Confirmation candle, lower timeframe structure..."
                  value={entryRules}
                  onChange={(e) => setEntryRules(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">EXIT &amp; TARGET RULES</label>
                <textarea
                  rows={2}
                  placeholder="Opposing supply zone, 1:3 R:R, 20 EMA trail..."
                  value={exitRules}
                  onChange={(e) => setExitRules(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">STOP LOSS RULES</label>
                  <textarea
                    rows={2}
                    placeholder="Distal line buffer..."
                    value={slRules}
                    onChange={(e) => setSlRules(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">RISK MANAGEMENT RULES</label>
                  <textarea
                    rows={2}
                    placeholder="Max 1.5% capital..."
                    value={riskRules}
                    onChange={(e) => setRiskRules(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-black text-white border border-neutral-700 text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-white text-black font-bold text-xs"
                >
                  SAVE SETUP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
