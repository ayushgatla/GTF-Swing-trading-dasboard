import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Trade, DashboardMetrics } from '../types/trading';
import { formatINR, formatDate, formatPercentage } from './formatters';

/**
 * Export trade data to Microsoft Excel (.xlsx)
 */
export function exportTradesToExcel(trades: Trade[], filename = 'Trading_Journal.xlsx'): void {
  const rows = trades.map((t) => ({
    'Symbol': t.symbol,
    'Stock Name': t.stockName,
    'Sector': t.sector,
    'Type': t.tradeType,
    'Status': t.status,
    'Entry Date': formatDate(t.entryDate),
    'Exit Date': formatDate(t.exitDate),
    'Entry Price (INR)': t.entryPrice,
    'Exit Price (INR)': t.exitPrice || '',
    'Stop Loss (INR)': t.stopLoss,
    'Target (INR)': t.target,
    'Quantity': t.quantity,
    'Capital Invested (INR)': t.capitalInvested,
    'Total Charges (INR)': t.charges.totalCharges,
    'Gross P/L (INR)': t.grossPl,
    'Net P/L (INR)': t.netPl,
    'Return %': t.returnPercentage,
    'R:R Ratio': t.rrRatio,
    'Holding Days': t.holdingDays,
    'Setup': t.setupName || '',
    'Entry Reason': t.entryReason || '',
    'Exit Reason': t.exitReason || '',
    'Notes': t.notes || ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Trades');
  XLSX.writeFile(workbook, filename);
}

/**
 * Export trade data to CSV format
 */
export function exportTradesToCSV(trades: Trade[], filename = 'trades.csv'): void {
  const rows = trades.map((t) => ({
    'Symbol': t.symbol,
    'Stock Name': t.stockName,
    'Sector': t.sector,
    'Type': t.tradeType,
    'Status': t.status,
    'Entry Date': t.entryDate,
    'Exit Date': t.exitDate || '',
    'Entry Price': t.entryPrice,
    'Exit Price': t.exitPrice || '',
    'Stop Loss': t.stopLoss,
    'Target': t.target,
    'Quantity': t.quantity,
    'Capital Invested': t.capitalInvested,
    'Total Charges': t.charges.totalCharges,
    'Gross P/L': t.grossPl,
    'Net P/L': t.netPl,
    'Return Pct': t.returnPercentage,
    'R:R': t.rrRatio,
    'Holding Days': t.holdingDays,
    'Notes': (t.notes || '').replace(/"/g, '""')
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csvOutput = XLSX.utils.sheet_to_csv(worksheet);

  const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generate PDF Performance Report
 */
export function generatePerformancePDF(
  trades: Trade[],
  metrics: DashboardMetrics,
  reportTitle = 'Trading Performance Report'
): void {
  const doc = new jsPDF();

  // Header Title
  doc.setFontSize(20);
  doc.setTextColor(30, 41, 59);
  doc.text(reportTitle, 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated on: ${formatDate(new Date().toISOString())} | Indian Equity Swing Trading OS`, 14, 28);

  // Performance Summary Cards Table
  autoTable(doc, {
    startY: 34,
    theme: 'grid',
    headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Total Trades', `${metrics.totalTrades}`, 'Win Rate', `${metrics.winRate}%`],
      ['Net Profit/Loss', formatINR(metrics.netPl, true), 'Profit Factor', `${metrics.profitFactor}`],
      ['Winning Trades', `${metrics.winningTrades}`, 'Losing Trades', `${metrics.losingTrades}`],
      ['Avg Risk:Reward', `1 : ${metrics.avgRr}`, 'Avg Holding Days', `${metrics.avgHoldingDays} Days`],
      ['Max Drawdown', formatINR(metrics.maxDrawdown), 'Expectancy / Trade', formatINR(metrics.expectancy, true)],
      ['Best Trade', metrics.bestTrade ? `${metrics.bestTrade.stock} (${formatINR(metrics.bestTrade.netPl)})` : '-', 'Worst Trade', metrics.worstTrade ? `${metrics.worstTrade.stock} (${formatINR(metrics.worstTrade.netPl)})` : '-']
    ]
  });

  // Closed Trades Table
  const lastY = (doc as any).lastAutoTable?.finalY || 100;
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text('Closed Trades Breakdown', 14, lastY + 12);

  const tradeRows = trades
    .filter((t) => t.status === 'CLOSED')
    .map((t) => [
      t.symbol,
      t.tradeType,
      formatDate(t.entryDate),
      formatDate(t.exitDate),
      `${t.entryPrice}`,
      `${t.exitPrice}`,
      `${t.quantity}`,
      formatINR(t.netPl, true),
      formatPercentage(t.returnPercentage),
      `1:${t.rrRatio}`
    ]);

  autoTable(doc, {
    startY: lastY + 16,
    head: [['Symbol', 'Type', 'Entry', 'Exit', 'Entry ₹', 'Exit ₹', 'Qty', 'Net P/L', 'Return %', 'R:R']],
    body: tradeRows,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    styles: { fontSize: 8 }
  });

  doc.save(`${reportTitle.replace(/\s+/g, '_')}.pdf`);
}

