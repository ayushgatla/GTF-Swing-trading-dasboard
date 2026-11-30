import React, { useState, useRef } from 'react';
import { X, Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';
import { formatINR, formatPercentage } from '../../lib/formatters';
import { Trade } from '../../types/trading';
import { parseGrowwFile, convertToTradeRecord, ParsedGrowwTrade } from '../../lib/growwParser';
import { dataService } from '../../lib/storage';

interface GrowwImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTrades: Trade[];
  onImportComplete: () => Promise<void>;
}

export const GrowwImportModal: React.FC<GrowwImportModalProps> = ({
  isOpen,
  onClose,
  existingTrades,
  onImportComplete
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [reportType, setReportType] = useState<string | null>(null);

  const [candidateTrades, setCandidateTrades] = useState<ParsedGrowwTrade[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsParsing(true);
    setParseError(null);
    setCandidateTrades([]);
    setSelectedIndices(new Set());
    setSuccessCount(null);

    try {
      const result = await parseGrowwFile(selectedFile);

      if (result.errors.length > 0 && result.trades.length === 0) {
        setParseError(result.errors.join('\n'));
        setIsParsing(false);
        return;
      }

      if (result.trades.length === 0) {
        setParseError('No completed or open swing trades could be found in the uploaded file.');
        setIsParsing(false);
        return;
      }

      setCandidateTrades(result.trades);
      setReportType(result.reportType);

      // Auto-select non-duplicate trades by default
      const autoSelected = new Set<number>();
      result.trades.forEach((trade, idx) => {
        const isDuplicate = existingTrades.some(
          (t) =>
            t.symbol.toUpperCase() === trade.symbol.toUpperCase() &&
            t.entryDate === trade.entryDate &&
            t.quantity === trade.quantity
        );
        if (!isDuplicate) {
          autoSelected.add(idx);
        }
      });

      setSelectedIndices(autoSelected);
    } catch (err: any) {
      setParseError(err.message || 'Failed to parse file. Please verify it is a valid Groww report.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIndices.size === candidateTrades.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(candidateTrades.map((_, i) => i)));
    }
  };

  const toggleIndex = (index: number) => {
    const next = new Set(selectedIndices);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    setSelectedIndices(next);
  };

  const handleCommitImport = async () => {
    if (selectedIndices.size === 0) return;

    setIsImporting(true);
    const indices = Array.from(selectedIndices);

    try {
      const records = indices.map((idx) => convertToTradeRecord(candidateTrades[idx]));
      await dataService.saveTradesBatch(records);
      await onImportComplete();
      setSuccessCount(records.length);
    } catch (err: any) {
      setParseError(`Error importing trades: ${err.message || 'Unknown error'}`);
    } finally {
      setIsImporting(false);
    }
  };

  // Aggregated preview stats
  const selectedTrades = candidateTrades.filter((_, i) => selectedIndices.has(i));
  const totalNetPl = selectedTrades.reduce((acc, t) => acc + t.netPl, 0);
  const winCount = selectedTrades.filter((t) => t.netPl > 0).length;
  const lossCount = selectedTrades.filter((t) => t.netPl < 0).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md font-mono animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-black border border-neutral-800 flex flex-col max-h-[92vh] shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between bg-black shrink-0">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-turbo shadow-[0_0_8px_#00E5FF]" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              IMPORT GROWW TRANSACTION REPORT
            </h2>
            <span className="text-[10px] text-neutral-500 hidden sm:inline">
              // STOCKS P&L &amp; ORDER HISTORY AUTO-PARSER
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-600 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {successCount !== null ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-14 h-14 rounded-full border border-turbo/60 bg-turbo/10 flex items-center justify-center text-turbo shadow-[0_0_16px_rgba(0,229,255,0.3)]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="text-sm font-bold text-white uppercase tracking-wider">
                ✓ {successCount} TRADES IMPORTED SUCCESSFULLY!
              </div>
              <p className="text-xs text-neutral-400 max-w-md font-mono">
                Your trade journal records, account equity curve, win-rate telemetry, and P&L metrics have been updated.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-turbo text-black font-bold text-xs hover:bg-turbo-neon transition cursor-pointer shadow-[0_0_14px_rgba(0,229,255,0.4)]"
                >
                  [VIEW IN TRADE JOURNAL]
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Instructions Banner */}
              <div className="p-3 bg-neutral-950 border border-neutral-800 text-xs text-neutral-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <span className="text-turbo font-bold uppercase tracking-wider block sm:inline mr-2">
                    [HOW TO GET REPORT FROM GROWW]:
                  </span>
                  <span>
                    In Groww web or app, go to <b>Profile → Reports → Tax / P&amp;L</b> or <b>All Transactions</b> and download the <b>Excel (.xlsx)</b> or <b>CSV</b> file.
                  </span>
                </div>
                <span className="text-[10px] text-neutral-500 border border-neutral-800 px-2 py-0.5 shrink-0 uppercase">
                  DELIVERY SWING
                </span>
              </div>

              {/* Upload Area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed p-6 text-center cursor-pointer transition ${
                  file
                    ? 'border-turbo/70 bg-turbo/5'
                    : 'border-neutral-800 hover:border-neutral-600 bg-neutral-950/40 hover:bg-neutral-950'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center space-y-2">
                  {isParsing ? (
                    <>
                      <Loader2 className="w-8 h-8 text-turbo animate-spin" />
                      <span className="text-xs text-turbo font-bold">ANALYZING GROWW REPORT ACROSS ALL SHEETS...</span>
                      <span className="text-[10px] text-neutral-500">Scanning Equity Delivery, Stocks P&amp;L, and order executions...</span>
                    </>
                  ) : file ? (
                    <>
                      <FileSpreadsheet className="w-8 h-8 text-turbo" />
                      <div className="text-xs font-bold text-white">{file.name}</div>
                      <div className="text-[10px] text-neutral-400">
                        {(file.size / 1024).toFixed(1)} KB • Click or drop another file to change
                      </div>
                    </>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-neutral-500" />
                      <div className="text-xs text-neutral-300">
                        <span className="text-turbo font-bold">CLICK TO SELECT</span> OR DRAG &amp; DROP GROWW FILE HERE
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        Supports Groww Stocks Tax P&amp;L (.xlsx / .xls) and Order History (.csv)
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Parsing Error Message */}
              {parseError && (
                <div className="p-3 bg-red-950/40 border border-red-800/80 text-xs text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="whitespace-pre-wrap">{parseError}</div>
                </div>
              )}

              {/* Parsed Trades Preview Table */}
              {candidateTrades.length > 0 && (
                <div className="space-y-3">
                  {/* Action Reminder Banner */}
                  <div className="p-2.5 bg-turbo/10 border border-turbo/40 text-xs text-turbo flex items-center justify-between">
                    <span>
                      ✓ Found <b>{candidateTrades.length}</b> trades. <b>{selectedIndices.size}</b> selected. Review below and click <b>[IMPORT {selectedIndices.size} TRADES]</b> to save.
                    </span>
                  </div>

                  {/* Telemetry Summary Bar */}
                  <div className="p-3 bg-neutral-950 border border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center space-x-3 flex-wrap gap-y-1">
                      <span className="text-neutral-400">
                        TOTAL PARSED: <b className="text-white">{candidateTrades.length}</b>
                      </span>
                      <span className="text-neutral-700">•</span>
                      <span className="text-neutral-400">
                        SELECTED: <b className="text-turbo">{selectedIndices.size}</b>
                      </span>
                      <span className="text-neutral-700">•</span>
                      <span className="text-neutral-400">
                        WIN / LOSS: <b className="text-white">{winCount}</b> / <b className="text-neutral-400">{lossCount}</b>
                      </span>
                      <span className="text-neutral-700">•</span>
                      <span className="text-neutral-400">
                        NET P/L: <b className={totalNetPl >= 0 ? 'text-turbo' : 'text-neutral-400'}>{formatINR(totalNetPl, true)}</b>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="px-2.5 py-1 text-[11px] border border-neutral-700 hover:border-neutral-500 hover:text-white transition cursor-pointer"
                    >
                      {selectedIndices.size === candidateTrades.length ? '[DESELECT ALL]' : '[SELECT ALL]'}
                    </button>
                  </div>

                  {/* Trades Scrollable Table */}
                  <div className="border border-neutral-800 overflow-x-auto max-h-72">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-neutral-950 text-neutral-400 uppercase text-[10px] sticky top-0 border-b border-neutral-800">
                        <tr>
                          <th className="py-2 px-3 w-8 text-center">
                            <input
                              type="checkbox"
                              checked={selectedIndices.size === candidateTrades.length && candidateTrades.length > 0}
                              onChange={toggleSelectAll}
                              className="accent-turbo cursor-pointer"
                            />
                          </th>
                          <th className="py-2 px-3">STOCK / SYMBOL</th>
                          <th className="py-2 px-3">STATUS</th>
                          <th className="py-2 px-3">ENTRY DATE</th>
                          <th className="py-2 px-3">EXIT DATE</th>
                          <th className="py-2 px-3 text-right">QTY</th>
                          <th className="py-2 px-3 text-right">ENTRY ₹</th>
                          <th className="py-2 px-3 text-right">EXIT ₹</th>
                          <th className="py-2 px-3 text-right">NET P/L</th>
                          <th className="py-2 px-3 text-right">RETURN %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-900 bg-black">
                        {candidateTrades.map((t, idx) => {
                          const isSelected = selectedIndices.has(idx);
                          const isDuplicate = existingTrades.some(
                            (ex) =>
                              ex.symbol.toUpperCase() === t.symbol.toUpperCase() &&
                              ex.entryDate === t.entryDate &&
                              ex.quantity === t.quantity
                          );

                          return (
                            <tr
                              key={idx}
                              onClick={() => toggleIndex(idx)}
                              className={`hover:bg-neutral-950/80 cursor-pointer transition ${
                                isSelected ? 'bg-turbo/5' : ''
                              }`}
                            >
                              <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleIndex(idx)}
                                  className="accent-turbo cursor-pointer"
                                />
                              </td>
                              <td className="py-2 px-3 font-bold text-white">
                                <div className="flex items-center space-x-1.5">
                                  <span>{t.symbol}</span>
                                  {isDuplicate && (
                                    <span className="text-[9px] bg-neutral-900 text-neutral-400 border border-neutral-700 px-1 py-0.2">
                                      EXISTS
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-neutral-500 font-normal truncate max-w-xs">
                                  {t.stockName}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-[10px]">
                                <span
                                  className={`px-1.5 py-0.5 border ${
                                    t.status === 'CLOSED'
                                      ? 'border-neutral-700 text-neutral-300'
                                      : 'border-turbo text-turbo'
                                  }`}
                                >
                                  [{t.status}]
                                </span>
                              </td>
                              <td className="py-2 px-3 text-neutral-400 font-mono text-[11px] whitespace-nowrap">
                                {t.entryDate}
                              </td>
                              <td className="py-2 px-3 text-neutral-400 font-mono text-[11px] whitespace-nowrap">
                                {t.exitDate || '-'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-neutral-200">
                                {t.quantity}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-neutral-200">
                                {formatINR(t.entryPrice)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-neutral-200">
                                {t.exitPrice > 0 ? formatINR(t.exitPrice) : '-'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold">
                                <span className={t.netPl >= 0 ? 'text-turbo' : 'text-neutral-400'}>
                                  {formatINR(t.netPl, true)}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-[11px]">
                                <span className={t.returnPercentage >= 0 ? 'text-turbo' : 'text-neutral-400'}>
                                  {formatPercentage(t.returnPercentage, 2)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {successCount === null && (
          <div className="px-5 py-3 border-t border-neutral-800 bg-black flex items-center justify-between shrink-0">
            <div className="text-xs text-neutral-500">
              {candidateTrades.length > 0 && (
                <span>
                  {selectedIndices.size} of {candidateTrades.length} trades marked for import
                </span>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isImporting}
                className="px-3.5 py-1.5 text-xs text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-600 transition cursor-pointer"
              >
                [CANCEL]
              </button>

              <button
                type="button"
                onClick={handleCommitImport}
                disabled={selectedIndices.size === 0 || isImporting}
                className={`px-5 py-2 text-xs font-bold transition flex items-center space-x-2 ${
                  selectedIndices.size > 0 && !isImporting
                    ? 'bg-turbo text-black hover:bg-turbo-neon cursor-pointer shadow-[0_0_14px_rgba(0,229,255,0.4)] border border-turbo'
                    : 'bg-neutral-900 text-neutral-600 cursor-not-allowed border border-neutral-800'
                }`}
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>SAVING TRADES TO DATABASE...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>IMPORT {selectedIndices.size} TRADES</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
