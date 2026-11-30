import React, { useState, useEffect } from 'react';
import { ResearchEntry } from '../../types/trading';

interface ResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: Partial<ResearchEntry> & { stockName: string; symbol: string; title: string }) => Promise<void>;
  initialEntry?: ResearchEntry | null;
  defaultSymbol?: string;
  defaultStockName?: string;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialEntry,
  defaultSymbol,
  defaultStockName
}) => {
  const [stockName, setStockName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [researchDate, setResearchDate] = useState(new Date().toISOString().split('T')[0]);
  const [title, setTitle] = useState('');
  const [fundamentalNotes, setFundamentalNotes] = useState('');
  const [technicalNotes, setTechnicalNotes] = useState('');
  const [quarterlyResults, setQuarterlyResults] = useState('');
  const [managementCommentary, setManagementCommentary] = useState('');
  const [sectorOutlook, setSectorOutlook] = useState('');
  const [futureExpectations, setFutureExpectations] = useState('');
  const [demandZones, setDemandZones] = useState('');
  const [supplyZones, setSupplyZones] = useState('');
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialEntry) {
      setStockName(initialEntry.stockName);
      setSymbol(initialEntry.symbol);
      setResearchDate(initialEntry.researchDate);
      setTitle(initialEntry.title);
      setFundamentalNotes(initialEntry.fundamentalNotes || '');
      setTechnicalNotes(initialEntry.technicalNotes || '');
      setQuarterlyResults(initialEntry.quarterlyResults || '');
      setManagementCommentary(initialEntry.managementCommentary || '');
      setSectorOutlook(initialEntry.sectorOutlook || '');
      setFutureExpectations(initialEntry.futureExpectations || '');
      setDemandZones(initialEntry.demandZones || '');
      setSupplyZones(initialEntry.supplyZones || '');
      setAttachmentUrls(initialEntry.attachmentUrls || []);
    } else {
      setStockName(defaultStockName || '');
      setSymbol(defaultSymbol || '');
      setResearchDate(new Date().toISOString().split('T')[0]);
      setTitle('');
      setFundamentalNotes('');
      setTechnicalNotes('');
      setQuarterlyResults('');
      setManagementCommentary('');
      setSectorOutlook('');
      setFutureExpectations('');
      setDemandZones('');
      setSupplyZones('');
      setAttachmentUrls([]);
    }
  }, [initialEntry, defaultSymbol, defaultStockName, isOpen]);

  if (!isOpen) return null;

  const handleAddAttachment = () => {
    if (!newUrl.trim()) return;
    setAttachmentUrls([...attachmentUrls, newUrl.trim()]);
    setNewUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!stockName.trim() || !symbol.trim() || !title.trim()) {
      setErrorMsg('Stock name, symbol, and research title are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: initialEntry?.id,
        stockName: stockName.trim(),
        symbol: symbol.trim().toUpperCase(),
        researchDate,
        title: title.trim(),
        fundamentalNotes,
        technicalNotes,
        quarterlyResults,
        managementCommentary,
        sectorOutlook,
        futureExpectations,
        demandZones,
        supplyZones,
        attachmentUrls
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save research note.');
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
              {initialEntry ? 'EDIT RESEARCH NOTE' : 'RECORD COMPANY RESEARCH DOSSIER'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              <label className="block text-neutral-400 mb-1">RESEARCH DATE *</label>
              <input
                type="date"
                required
                value={researchDate}
                onChange={(e) => setResearchDate(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">NOTE TITLE *</label>
            <input
              type="text"
              required
              placeholder="e.g. March 2026 Earnings & Demand Zone Assessment"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">TECHNICAL ANALYSIS &amp; ZONES</label>
              <textarea
                rows={3}
                placeholder="Zone timeframes, multi-timeframe alignment..."
                value={technicalNotes}
                onChange={(e) => setTechnicalNotes(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">FUNDAMENTAL &amp; BUSINESS ANALYSIS</label>
              <textarea
                rows={3}
                placeholder="Business model, PE multiple, deal wins..."
                value={fundamentalNotes}
                onChange={(e) => setFundamentalNotes(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">QUARTERLY RESULTS (QoQ / YoY)</label>
              <textarea
                rows={2}
                placeholder="Revenue, EBITDA margin, PAT growth..."
                value={quarterlyResults}
                onChange={(e) => setQuarterlyResults(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">MANAGEMENT COMMENTARY</label>
              <textarea
                rows={2}
                placeholder="Guidance, order book, Capex commentary..."
                value={managementCommentary}
                onChange={(e) => setManagementCommentary(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">DEMAND ZONES (BUY ORIGIN)</label>
              <input
                type="text"
                placeholder="₹3800-₹3850 (Weekly), ₹4080-₹4120 (Daily)"
                value={demandZones}
                onChange={(e) => setDemandZones(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">SUPPLY ZONES (RESISTANCE)</label>
              <input
                type="text"
                placeholder="₹4450-₹4500 (All-time high)"
                value={supplyZones}
                onChange={(e) => setSupplyZones(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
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
              className="px-4 py-2 bg-white text-black hover:bg-neutral-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'SAVING...' : initialEntry ? 'UPDATE DOSSIER' : 'COMMIT DOSSIER'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
