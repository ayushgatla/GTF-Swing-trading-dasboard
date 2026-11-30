export type TradeType = 'LONG' | 'SHORT';
export type TradeStatus = 'PLANNED' | 'OPEN' | 'CLOSED' | 'CANCELLED';
export type PlannedTradeStatus = 'WATCHING' | 'WAITING_FOR_ENTRY' | 'TRIGGERED' | 'EXECUTED' | 'INVALIDATED' | 'EXPIRED';
export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface Profile {
  id: string;
  email?: string;
  displayName: string;
  totalCapital: number;
  defaultRiskPercentage: number;
  brokerageType: 'FIXED' | 'PERCENTAGE';
  brokerageValue: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Setup {
  id: string;
  userId?: string;
  name: string;
  description: string;
  entryRules: string;
  exitRules: string;
  slRules: string;
  riskRules: string;
  personalNotes?: string;
  imageUrl?: string;
  createdAt: string;
  // Calculated stats dynamically
  tradesCount?: number;
  winRate?: number;
  netPl?: number;
  avgRr?: number;
}

export interface Mistake {
  id: string;
  userId?: string;
  name: string;
  category: string;
  description: string;
  isPredefined: boolean;
  createdAt: string;
  // Calculated dynamically
  count?: number;
  totalLoss?: number;
}

export interface TradeCharges {
  brokerage: number;
  stt: number;
  exchangeCharges: number;
  gst: number;
  sebiCharges: number;
  stampDuty: number;
  otherCharges: number;
  totalCharges: number;
}

export interface Trade {
  id: string;
  userId?: string;
  stockName: string;
  symbol: string;
  sector: string;
  tradeType: TradeType;
  status: TradeStatus;
  entryDate: string; // YYYY-MM-DD
  exitDate?: string; // YYYY-MM-DD
  entryPrice: number;
  exitPrice?: number;
  stopLoss: number;
  target: number;
  quantity: number;
  capitalInvested: number;
  
  charges: TradeCharges;
  
  grossPl: number;
  netPl: number;
  riskPercentage: number;
  rewardPercentage: number;
  rrRatio: number;
  holdingDays: number;
  returnPercentage: number;
  
  setupId?: string;
  setupName?: string;
  entryReason?: string;
  exitReason?: string;
  emotionalState?: string;
  notes?: string;
  tags: string[];
  mistakeIds: string[];
  mistakeNames?: string[];
  beforeScreenshots: string[];
  afterScreenshots: string[];
  
  createdAt: string;
  updatedAt: string;
}

export interface PlannedTrade {
  id: string;
  userId?: string;
  stockName: string;
  symbol: string;
  sector: string;
  tradeType: TradeType;
  plannedEntry: number;
  stopLoss: number;
  target: number;
  demandZone?: string;
  supplyZone?: string;
  expectedEntryDate?: string;
  setupId?: string;
  setupName?: string;
  reason?: string;
  technicalObservations?: string;
  confidenceScore: number; // 1-10
  riskPercentage: number;
  rrRatio: number;
  suggestedQuantity: number;
  maxCapital: number;
  status: PlannedTradeStatus;
  notes?: string;
  convertedTradeId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchEntry {
  id: string;
  userId?: string;
  stockName: string;
  symbol: string;
  researchDate: string;
  title: string;
  fundamentalNotes?: string;
  technicalNotes?: string;
  quarterlyResults?: string;
  managementCommentary?: string;
  sectorOutlook?: string;
  futureExpectations?: string;
  demandZones?: string;
  supplyZones?: string;
  attachmentUrls?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WatchlistStock {
  id: string;
  watchlistId: string;
  stockName: string;
  symbol: string;
  sector: string;
  currentPrice: number;
  plannedEntry?: number;
  target?: number;
  stopLoss?: number;
  priority: PriorityLevel;
  notes?: string;
  addedDate: string;
}

export interface Watchlist {
  id: string;
  userId?: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
  stocks?: WatchlistStock[];
}

export interface Attachment {
  id: string;
  userId?: string;
  entityType: 'trade_before' | 'trade_after' | 'research' | 'setup';
  entityId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
  createdAt: string;
}

export interface DashboardMetrics {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakEvenTrades: number;
  winRate: number;
  grossProfit: number;
  grossLoss: number;
  netPl: number;
  avgRr: number;
  avgHoldingDays: number;
  maxDrawdown: number;
  maxDrawdownPercentage: number;
  openTradesCount: number;
  closedTradesCount: number;
  bestTrade: { stock: string; netPl: number; returnPercentage: number } | null;
  worstTrade: { stock: string; netPl: number; returnPercentage: number } | null;
  profitFactor: number;
  expectancy: number;
  equityCurve: { date: string; equity: number; netPl: number; tradeSymbol: string }[];
  monthlyReturns: { month: string; netPl: number; tradesCount: number; winRate: number }[];
  sectorDistribution: { sector: string; count: number; netPl: number; winRate: number }[];
  winLossDistribution: { name: string; value: number; color: string }[];
}

export type DateFilterType = 'all' | 'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'custom';

