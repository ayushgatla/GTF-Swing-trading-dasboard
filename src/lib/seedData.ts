import { Setup, Mistake, Trade, PlannedTrade, ResearchEntry, Watchlist, Profile } from '../types/trading';

export const INITIAL_PROFILE: Profile = {
  id: '',
  displayName: 'Trader',
  email: '',
  totalCapital: 1000000, // ₹10,00,000 default
  defaultRiskPercentage: 1.5,
  brokerageType: 'FIXED',
  brokerageValue: 20
};

export const INITIAL_SETUPS: Setup[] = [];

export const INITIAL_MISTAKES: Mistake[] = [];

export const INITIAL_TRADES: Trade[] = [];

export const INITIAL_PLANNED_TRADES: PlannedTrade[] = [];

export const INITIAL_RESEARCH: ResearchEntry[] = [];

export const INITIAL_WATCHLISTS: Watchlist[] = [];
