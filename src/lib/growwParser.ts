import * as XLSX from 'xlsx';
import { Trade } from '../types/trading';
import { calculateIndianCharges, calculateTradeMetrics } from './calculations';

export interface ParsedGrowwTrade {
  stockName: string;
  symbol: string;
  quantity: number;
  entryDate: string; // YYYY-MM-DD
  entryPrice: number;
  exitDate: string; // YYYY-MM-DD
  exitPrice: number;
  netPl: number;
  realisedPlReported?: number;
  holdingDays: number;
  returnPercentage: number;
  tradeType: 'LONG' | 'SHORT';
  status: 'CLOSED' | 'OPEN';
  rawRow?: any;
}

/**
 * Normalizes different date formats (DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, Excel serial) to YYYY-MM-DD
 */
export function normalizeDate(raw: any): string {
  if (!raw) return new Date().toISOString().split('T')[0];

  // If already an Excel date number
  if (typeof raw === 'number') {
    const jsDate = new Date(Math.round((raw - 25569) * 86400 * 1000));
    if (!isNaN(jsDate.getTime())) {
      return jsDate.toISOString().split('T')[0];
    }
  }

  const str = String(raw).trim();

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Handle DD-MMM-YYYY (e.g. 15-Aug-2023 or 15 Aug 2023)
  const parsed = Date.parse(str);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    return d.toISOString().split('T')[0];
  }

  return new Date().toISOString().split('T')[0];
}

/**
 * Cleans monetary string into number
 */
export function cleanNumber(val: any): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  let str = String(val).trim();
  // Handle parentheses for negative numbers e.g. (123.45) -> -123.45
  let isNegative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1);
  }
  str = str.replace(/[₹,Rs\s]/gi, '');
  const n = parseFloat(str);
  if (isNaN(n)) return 0;
  return isNegative ? -Math.abs(n) : n;
}

/**
 * Extracts a clean symbol and clean stock name from Groww string
 */
export function extractSymbolAndName(rawName: string, rawSymbol?: string): { stockName: string; symbol: string } {
  const stockName = (rawName || rawSymbol || 'UNKNOWN STOCK').trim();
  let symbol = (rawSymbol || '').trim().toUpperCase();

  if (!symbol) {
    // If rawName looks like "RELIANCE - Equity" or "TCS (NSE)" or "Tata Motors Ltd"
    const cleaned = stockName.replace(/\(.*?\)/g, '').replace(/[-_].*$/, '').trim();
    const words = cleaned.split(/\s+/);
    if (words.length === 1) {
      symbol = words[0].toUpperCase();
    } else {
      symbol = words[0].toUpperCase();
    }
  }

  // Clean symbol to alphanumeric
  symbol = symbol.replace(/[^A-Z0-9_]/g, '');
  if (!symbol) symbol = 'STOCK';

  return { stockName, symbol };
}

/**
 * Parses raw 2D array of rows from a single worksheet
 */
function parseWorksheetRows(rawRows: any[][]): { trades: ParsedGrowwTrade[]; reportType: 'PL_REPORT' | 'ORDERS_LEDGER' | 'GENERIC_TRADES' } {
  if (!rawRows || rawRows.length < 2) {
    return { trades: [], reportType: 'GENERIC_TRADES' };
  }

  // Stock keywords to find header row
  const stockKeywords = ['stock', 'scrip', 'symbol', 'company', 'security', 'instrument', 'isin', 'particulars'];
  const priceKeywords = ['buy', 'sell', 'cost', 'sale', 'price', 'rate', 'qty', 'quantity', 'p&l', 'gain', 'profit', 'units', 'value', 'amount'];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(rawRows.length, 50); i++) {
    const rowStr = (rawRows[i] || []).map((c) => String(c || '').toLowerCase()).join(' ');
    const hasStock = stockKeywords.some((k) => rowStr.includes(k));
    const hasPrice = priceKeywords.some((k) => rowStr.includes(k));
    if (hasStock && hasPrice) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) {
    for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
      if (rawRows[i] && rawRows[i].filter((c) => typeof c === 'string' && c.trim().length > 0).length >= 3) {
        headerIndex = i;
        break;
      }
    }
  }

  if (headerIndex === -1) headerIndex = 0;

  const headers = (rawRows[headerIndex] || []).map((h) => String(h || '').trim().toLowerCase());

  const getCol = (variants: string[]): number => {
    return headers.findIndex((h) => variants.some((v) => h.includes(v.toLowerCase())));
  };

  const colStockName = getCol([
    'scrip name',
    'stock name',
    'company name',
    'security name',
    'instrument name',
    'scrip',
    'stock',
    'company',
    'security',
    'instrument',
    'particulars'
  ]);
  const colSymbol = getCol(['symbol', 'trading symbol', 'ticker', 'scrip code', 'isin']);
  const colQty = getCol(['quantity', 'qty', 'shares', 'units', 'no. of shares', 'volume']);

  // P&L Format columns
  const colBuyDate = getCol(['buy date', 'purchase date', 'opening date', 'entry date', 'date of purchase', 'buy dt', 'trade date', 'date']);
  const colBuyPrice = getCol(['buy price', 'cost price', 'buy rate', 'purchase price', 'avg buy price', 'buy avg', 'acquisition cost', 'buy cost', 'rate']);
  const colSellDate = getCol(['sell date', 'exit date', 'sale date', 'closing date', 'date of sale', 'sell dt']);
  const colSellPrice = getCol(['sell price', 'sale price', 'sell rate', 'avg sell price', 'sell avg', 'transfer price', 'redemption price', 'sale rate']);
  const colRealisedPl = getCol(['realised p&l', 'realized p&l', 'capital gain', 'gain', 'net p&l', 'gross p&l', 'p&l', 'profit/loss', 'profit / loss', 'realized profit', 'pnl']);

  // Order ledger format columns
  const colOrderType = getCol(['type', 'order type', 'action', 'buy/sell', 'transaction type', 'trans type']);
  const colOrderDate = getCol(['date', 'order date', 'execution date', 'trade date', 'order timestamp']);
  const colOrderPrice = getCol(['price', 'execution price', 'trade price', 'avg. price', 'rate', 'order price']);

  const parsedTrades: ParsedGrowwTrade[] = [];

  // Branch 1: Groww P&L Report format (each row has Buy + Sell details)
  if (colBuyPrice !== -1 && (colSellPrice !== -1 || colRealisedPl !== -1)) {
    for (let r = headerIndex + 1; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.length === 0) continue;

      const rawName = colStockName !== -1 ? String(row[colStockName] || '') : '';
      const rawSym = colSymbol !== -1 ? String(row[colSymbol] || '') : '';
      if (!rawName && !rawSym) continue;

      // Ignore summary totals rows like "Total", "Grand Total", "STCG Total", etc.
      if (/total|grand|subtotal|summary/i.test(rawName) || /total|grand|subtotal|summary/i.test(rawSym)) {
        continue;
      }

      const { stockName, symbol } = extractSymbolAndName(rawName, rawSym);
      const quantity = Math.abs(cleanNumber(colQty !== -1 ? row[colQty] : 1));
      const entryPrice = cleanNumber(row[colBuyPrice]);
      const exitPrice = colSellPrice !== -1 ? cleanNumber(row[colSellPrice]) : 0;
      const entryDate = colBuyDate !== -1 ? normalizeDate(row[colBuyDate]) : new Date().toISOString().split('T')[0];
      const exitDate = colSellDate !== -1 ? normalizeDate(row[colSellDate]) : entryDate;
      const reportedPl = colRealisedPl !== -1 ? cleanNumber(row[colRealisedPl]) : undefined;

      if (quantity <= 0 || entryPrice <= 0) continue;

      const calcs = calculateTradeMetrics({
        entryPrice,
        exitPrice: exitPrice || entryPrice,
        stopLoss: Math.round(entryPrice * 0.95 * 100) / 100,
        target: exitPrice || Math.round(entryPrice * 1.10 * 100) / 100,
        quantity,
        entryDate,
        exitDate,
        tradeType: 'LONG'
      });

      parsedTrades.push({
        stockName,
        symbol,
        quantity,
        entryDate,
        entryPrice,
        exitDate,
        exitPrice: exitPrice || entryPrice,
        netPl: reportedPl !== undefined ? reportedPl : calcs.netPl,
        realisedPlReported: reportedPl,
        holdingDays: calcs.holdingDays,
        returnPercentage: calcs.returnPercentage,
        tradeType: 'LONG',
        status: exitPrice > 0 ? 'CLOSED' : 'OPEN',
        rawRow: row
      });
    }

    if (parsedTrades.length > 0) {
      return { trades: parsedTrades, reportType: 'PL_REPORT' };
    }
  }

  // Branch 2: Groww Order History / Ledger format (FIFO matching of BUYS & SELLS)
  if (colOrderType !== -1 && colOrderPrice !== -1) {
    interface Execution {
      symbol: string;
      stockName: string;
      type: 'BUY' | 'SELL';
      quantity: number;
      price: number;
      date: string;
    }

    const executions: Execution[] = [];

    for (let r = headerIndex + 1; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.length === 0) continue;

      const rawName = colStockName !== -1 ? String(row[colStockName] || '') : '';
      const rawSym = colSymbol !== -1 ? String(row[colSymbol] || '') : '';
      if (!rawName && !rawSym) continue;

      if (/total|grand|subtotal/i.test(rawName) || /total|grand|subtotal/i.test(rawSym)) {
        continue;
      }

      const { stockName, symbol } = extractSymbolAndName(rawName, rawSym);
      const rawType = String(row[colOrderType] || '').toUpperCase();
      const type: 'BUY' | 'SELL' = rawType.includes('SELL') ? 'SELL' : 'BUY';
      const quantity = Math.abs(cleanNumber(colQty !== -1 ? row[colQty] : 1));
      const price = cleanNumber(row[colOrderPrice]);
      const date = colOrderDate !== -1 ? normalizeDate(row[colOrderDate]) : new Date().toISOString().split('T')[0];

      if (quantity > 0 && price > 0) {
        executions.push({ symbol, stockName, type, quantity, price, date });
      }
    }

    if (executions.length > 0) {
      executions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const stockMap = new Map<string, Execution[]>();
      executions.forEach((ex) => {
        const list = stockMap.get(ex.symbol) || [];
        list.push(ex);
        stockMap.set(ex.symbol, list);
      });

      stockMap.forEach((execList, sym) => {
        const buyQueue: { quantity: number; price: number; date: string; stockName: string }[] = [];

        execList.forEach((ex) => {
          if (ex.type === 'BUY') {
            buyQueue.push({ quantity: ex.quantity, price: ex.price, date: ex.date, stockName: ex.stockName });
          } else if (ex.type === 'SELL') {
            let sellQtyRemaining = ex.quantity;

            while (sellQtyRemaining > 0 && buyQueue.length > 0) {
              const firstBuy = buyQueue[0];
              const matchedQty = Math.min(firstBuy.quantity, sellQtyRemaining);

              const calcs = calculateTradeMetrics({
                entryPrice: firstBuy.price,
                exitPrice: ex.price,
                stopLoss: Math.round(firstBuy.price * 0.95 * 100) / 100,
                target: ex.price || Math.round(firstBuy.price * 1.10 * 100) / 100,
                quantity: matchedQty,
                entryDate: firstBuy.date,
                exitDate: ex.date,
                tradeType: 'LONG'
              });

              parsedTrades.push({
                stockName: ex.stockName || firstBuy.stockName,
                symbol: sym,
                quantity: matchedQty,
                entryDate: firstBuy.date,
                entryPrice: firstBuy.price,
                exitDate: ex.date,
                exitPrice: ex.price,
                netPl: calcs.netPl,
                holdingDays: calcs.holdingDays,
                returnPercentage: calcs.returnPercentage,
                tradeType: 'LONG',
                status: 'CLOSED'
              });

              firstBuy.quantity -= matchedQty;
              sellQtyRemaining -= matchedQty;

              if (firstBuy.quantity <= 0) {
                buyQueue.shift();
              }
            }
          }
        });

        // Remaining open positions in buyQueue
        buyQueue.forEach((openBuy) => {
          if (openBuy.quantity > 0) {
            const calcs = calculateTradeMetrics({
              entryPrice: openBuy.price,
              exitPrice: openBuy.price,
              stopLoss: Math.round(openBuy.price * 0.95 * 100) / 100,
              target: Math.round(openBuy.price * 1.10 * 100) / 100,
              quantity: openBuy.quantity,
              entryDate: openBuy.date,
              tradeType: 'LONG'
            });

            parsedTrades.push({
              stockName: openBuy.stockName,
              symbol: sym,
              quantity: openBuy.quantity,
              entryDate: openBuy.date,
              entryPrice: openBuy.price,
              exitDate: '',
              exitPrice: 0,
              netPl: 0,
              holdingDays: 0,
              returnPercentage: 0,
              tradeType: 'LONG',
              status: 'OPEN'
            });
          }
        });
      });

      return { trades: parsedTrades, reportType: 'ORDERS_LEDGER' };
    }
  }

  return { trades: [], reportType: 'GENERIC_TRADES' };
}

/**
 * Parses file ArrayBuffer / string and returns list of candidate trades across all worksheets
 */
export async function parseGrowwFile(file: File): Promise<{
  trades: ParsedGrowwTrade[];
  reportType: 'PL_REPORT' | 'ORDERS_LEDGER' | 'GENERIC_TRADES';
  errors: string[];
}> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const errors: string[] = [];

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    return { trades: [], reportType: 'GENERIC_TRADES', errors: ['No readable worksheets found in file.'] };
  }

  // Sort worksheets: priority to equity/stocks/delivery/trades, push summary/disclaimer to end
  const priorityRegex = /equity|stock|delivery|scrip|trade|order|transaction/i;
  const deprioritizeRegex = /summary|disclaimer|overview|instruction|tax summary/i;

  const sortedSheetNames = [...workbook.SheetNames].sort((a, b) => {
    const aPrio = priorityRegex.test(a) ? -1 : deprioritizeRegex.test(a) ? 1 : 0;
    const bPrio = priorityRegex.test(b) ? -1 : deprioritizeRegex.test(b) ? 1 : 0;
    return aPrio - bPrio;
  });

  const allTrades: ParsedGrowwTrade[] = [];
  let detectedType: 'PL_REPORT' | 'ORDERS_LEDGER' | 'GENERIC_TRADES' = 'GENERIC_TRADES';

  for (const sheetName of sortedSheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    if (!rawRows || rawRows.length < 2) continue;

    const parsed = parseWorksheetRows(rawRows);
    if (parsed.trades.length > 0) {
      allTrades.push(...parsed.trades);
      detectedType = parsed.reportType;
    }
  }

  if (allTrades.length > 0) {
    return {
      trades: allTrades,
      reportType: detectedType,
      errors
    };
  }

  return {
    trades: [],
    reportType: 'GENERIC_TRADES',
    errors: [
      `Could not detect stock trades across worksheets (${workbook.SheetNames.join(', ')}).\nPlease ensure you upload the official Groww Stocks P&L or All Transactions Excel (.xlsx) / CSV file.`
    ]
  };
}

/**
 * Converts a ParsedGrowwTrade into a full Trade record ready to save to database
 */
export function convertToTradeRecord(p: ParsedGrowwTrade, userId?: string): Omit<Trade, 'id'> {
  const charges = calculateIndianCharges(p.entryPrice, p.exitPrice, p.quantity);
  const calcs = calculateTradeMetrics({
    entryPrice: p.entryPrice,
    exitPrice: p.exitPrice,
    stopLoss: Math.round(p.entryPrice * 0.95 * 100) / 100,
    target: p.exitPrice > 0 ? p.exitPrice : Math.round(p.entryPrice * 1.10 * 100) / 100,
    quantity: p.quantity,
    entryDate: p.entryDate,
    exitDate: p.exitDate,
    tradeType: p.tradeType,
    charges
  });

  const now = new Date().toISOString();

  return {
    userId,
    stockName: p.stockName,
    symbol: p.symbol,
    sector: 'EQUITY',
    tradeType: p.tradeType,
    status: p.status,
    entryDate: p.entryDate,
    exitDate: p.exitDate || undefined,
    entryPrice: p.entryPrice,
    exitPrice: p.exitPrice > 0 ? p.exitPrice : undefined,
    stopLoss: Math.round(p.entryPrice * 0.95 * 100) / 100,
    target: p.exitPrice > 0 ? p.exitPrice : Math.round(p.entryPrice * 1.10 * 100) / 100,
    quantity: p.quantity,
    capitalInvested: calcs.capitalInvested,
    charges,
    grossPl: calcs.grossPl,
    netPl: p.realisedPlReported !== undefined ? p.realisedPlReported : calcs.netPl,
    riskPercentage: calcs.riskPercentage,
    rewardPercentage: calcs.rewardPercentage,
    rrRatio: calcs.rrRatio,
    holdingDays: p.holdingDays,
    returnPercentage: calcs.returnPercentage,
    notes: `Imported from Groww Transaction Report on ${new Date().toLocaleDateString('en-IN')}`,
    tags: ['GROWW_IMPORT', 'SWING'],
    mistakeIds: [],
    beforeScreenshots: [],
    afterScreenshots: [],
    createdAt: now,
    updatedAt: now
  };
}
