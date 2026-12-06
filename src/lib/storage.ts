import {
  Trade,
  PlannedTrade,
  ResearchEntry,
  Watchlist,
  WatchlistStock,
  Setup,
  Mistake,
  Profile
} from '../types/trading';
import {
  INITIAL_PROFILE,
  INITIAL_SETUPS,
  INITIAL_MISTAKES,
  INITIAL_TRADES,
  INITIAL_PLANNED_TRADES,
  INITIAL_RESEARCH,
  INITIAL_WATCHLISTS
} from './seedData';
import { supabase, isSupabaseConfigured } from './supabase';
import { calculateTradeMetrics } from './calculations';

const STORAGE_KEYS = {
  PROFILE: 'trading_os_profile_v2',
  TRADES: 'trading_os_trades_v2',
  PLANNED_TRADES: 'trading_os_planned_trades_v2',
  RESEARCH: 'trading_os_research_v2',
  WATCHLISTS: 'trading_os_watchlists_v2',
  SETUPS: 'trading_os_setups_v2',
  MISTAKES: 'trading_os_mistakes_v2'
};

function getLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to store local item ${key}:`, err);
  }
}

export const dataService = {
  // ----------------------------------------------------
  // PROFILE
  // ----------------------------------------------------
  async getProfile(): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (data && !error) {
          return {
            id: data.id,
            email: data.email || user.email,
            displayName: data.display_name || 'Trader',
            totalCapital: data.total_capital !== null && data.total_capital !== undefined ? Number(data.total_capital) : 0,
            defaultRiskPercentage: Number(data.default_risk_percentage) || 1.5,
            brokerageType: data.brokerage_type || 'FIXED',
            brokerageValue: Number(data.brokerage_value) || 20
          };
        }

        // Auto-create blank profile for OAuth (e.g. Google) or newly confirmed email users
        if (!data && !error) {
          const metaName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.user_metadata?.display_name ||
            user.email?.split('@')[0] ||
            'Trader';

          const newProfile: Profile = {
            id: user.id,
            email: user.email,
            displayName: metaName,
            totalCapital: 0,
            defaultRiskPercentage: 1.5,
            brokerageType: 'FIXED',
            brokerageValue: 20
          };

          await supabase.from('profiles').upsert({
            id: user.id,
            email: user.email,
            display_name: newProfile.displayName,
            total_capital: newProfile.totalCapital,
            default_risk_percentage: newProfile.defaultRiskPercentage,
            brokerage_type: newProfile.brokerageType,
            brokerage_value: newProfile.brokerageValue
          });

          return newProfile;
        }
      }
    }
    return getLocal<Profile>(STORAGE_KEYS.PROFILE, INITIAL_PROFILE);
  },

  async updateProfile(profile: Partial<Profile>): Promise<Profile> {
    const current = await this.getProfile();
    const updated = { ...current, ...profile, updatedAt: new Date().toISOString() };
    setLocal(STORAGE_KEYS.PROFILE, updated);

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email,
          display_name: updated.displayName,
          total_capital: updated.totalCapital,
          default_risk_percentage: updated.defaultRiskPercentage,
          brokerage_type: updated.brokerageType,
          brokerage_value: updated.brokerageValue,
          updated_at: new Date().toISOString()
        });
      }
    }
    return updated;
  },

  // ----------------------------------------------------
  // SETUPS
  // ----------------------------------------------------
  async getSetups(): Promise<Setup[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('setups')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data.map((d) => ({
            id: d.id,
            userId: d.user_id,
            name: d.name,
            description: d.description || '',
            entryRules: d.entry_rules || '',
            exitRules: d.exit_rules || '',
            slRules: d.sl_rules || '',
            riskRules: d.risk_rules || '',
            personalNotes: d.personal_notes || '',
            imageUrl: d.image_url || '',
            createdAt: d.created_at
          }));
        }
      }
    }
    return getLocal<Setup[]>(STORAGE_KEYS.SETUPS, INITIAL_SETUPS);
  },

  async saveSetup(setup: Omit<Setup, 'id' | 'createdAt'> & { id?: string }): Promise<Setup> {
    const id = setup.id || `setup_${Date.now()}`;
    const createdAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('setups').upsert({
          id,
          user_id: user.id,
          name: setup.name,
          description: setup.description,
          entry_rules: setup.entryRules,
          exit_rules: setup.exitRules,
          sl_rules: setup.slRules,
          risk_rules: setup.riskRules,
          personal_notes: setup.personalNotes,
          image_url: setup.imageUrl,
          created_at: createdAt,
          updated_at: new Date().toISOString()
        });
      }
    }

    const setups = await this.getSetups();
    const newSetup: Setup = {
      ...setup,
      id,
      createdAt
    };
    const idx = setups.findIndex((s) => s.id === id);
    if (idx !== -1) {
      setups[idx] = newSetup;
    } else {
      setups.unshift(newSetup);
    }
    setLocal(STORAGE_KEYS.SETUPS, setups);
    return newSetup;
  },

  async deleteSetup(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('setups').delete().eq('id', id);
    }
    const setups = (await this.getSetups()).filter((s) => s.id !== id);
    setLocal(STORAGE_KEYS.SETUPS, setups);
  },

  // ----------------------------------------------------
  // MISTAKES
  // ----------------------------------------------------
  async getMistakes(): Promise<Mistake[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('mistakes')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data.map((m) => ({
            id: m.id,
            userId: m.user_id,
            name: m.name,
            category: m.category || 'Execution',
            description: m.description || '',
            isPredefined: m.is_predefined || false,
            createdAt: m.created_at
          }));
        }
      }
    }
    return getLocal<Mistake[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  },

  async saveMistake(mistake: Omit<Mistake, 'id' | 'createdAt'> & { id?: string }): Promise<Mistake> {
    const id = mistake.id || `mistake_${Date.now()}`;
    const createdAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('mistakes').upsert({
          id,
          user_id: user.id,
          name: mistake.name,
          category: mistake.category,
          description: mistake.description,
          is_predefined: mistake.isPredefined ?? false,
          created_at: createdAt
        });
      }
    }

    const mistakes = await this.getMistakes();
    const newMistake: Mistake = {
      ...mistake,
      id,
      isPredefined: mistake.isPredefined ?? false,
      createdAt
    };
    const idx = mistakes.findIndex((m) => m.id === id);
    if (idx !== -1) {
      mistakes[idx] = newMistake;
    } else {
      mistakes.unshift(newMistake);
    }
    setLocal(STORAGE_KEYS.MISTAKES, mistakes);
    return newMistake;
  },

  async deleteMistake(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('mistakes').delete().eq('id', id);
    }
    const mistakes = (await this.getMistakes()).filter((m) => m.id !== id);
    setLocal(STORAGE_KEYS.MISTAKES, mistakes);
  },

  // ----------------------------------------------------
  // TRADES
  // ----------------------------------------------------
  async getTrades(): Promise<Trade[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('trades')
          .select('*')
          .eq('user_id', user.id)
          .order('entry_date', { ascending: false });

        if (!error && data) {
          return data.map((t) => ({
            id: t.id,
            userId: t.user_id,
            stockName: t.stock_name,
            symbol: t.symbol,
            sector: t.sector || 'Unassigned',
            tradeType: t.trade_type || 'LONG',
            status: t.status || 'OPEN',
            entryDate: t.entry_date,
            exitDate: t.exit_date || undefined,
            entryPrice: Number(t.entry_price) || 0,
            exitPrice: t.exit_price ? Number(t.exit_price) : undefined,
            stopLoss: Number(t.stop_loss) || 0,
            target: Number(t.target) || 0,
            quantity: Number(t.quantity) || 1,
            capitalInvested: Number(t.capital_invested) || 0,
            charges: {
              brokerage: 40,
              stt: 0,
              exchangeCharges: 0,
              gst: 0,
              sebiCharges: 0,
              stampDuty: 0,
              otherCharges: 0,
              totalCharges: Number(t.charges) || 0
            },
            grossPl: Number(t.gross_pl) || 0,
            netPl: Number(t.net_pl) || 0,
            riskPercentage: Number(t.risk_percentage) || 0,
            rewardPercentage: Number(t.reward_percentage) || 0,
            rrRatio: Number(t.rr_ratio) || 0,
            holdingDays: Number(t.holding_days) || 0,
            returnPercentage: Number(t.return_percentage) || 0,
            setupId: t.setup_id || undefined,
            setupName: t.setup_name || undefined,
            entryReason: t.entry_reason || '',
            exitReason: t.exit_reason || '',
            emotionalState: t.emotional_state || '',
            notes: t.notes || '',
            tags: t.tags || [],
            mistakeIds: t.mistake_ids || [],
            beforeScreenshots: t.before_screenshots || [],
            afterScreenshots: t.after_screenshots || [],
            createdAt: t.created_at,
            updatedAt: t.updated_at
          }));
        }
      }
    }
    return getLocal<Trade[]>(STORAGE_KEYS.TRADES, INITIAL_TRADES);
  },

  async saveTrade(trade: Partial<Trade> & { stockName: string; symbol: string }): Promise<Trade> {
    const metrics = calculateTradeMetrics({
      tradeType: trade.tradeType || 'LONG',
      entryPrice: Number(trade.entryPrice) || 0,
      exitPrice: trade.exitPrice ? Number(trade.exitPrice) : undefined,
      stopLoss: Number(trade.stopLoss) || 0,
      target: Number(trade.target) || 0,
      quantity: Number(trade.quantity) || 1,
      entryDate: trade.entryDate || new Date().toISOString().split('T')[0],
      exitDate: trade.exitDate,
      charges: trade.charges
    });

    const id = trade.id || `trade_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const createdAt = trade.createdAt || new Date().toISOString();
    const updatedAt = new Date().toISOString();

    const fullTrade: Trade = {
      id,
      stockName: trade.stockName,
      symbol: trade.symbol.toUpperCase(),
      sector: trade.sector || 'Unassigned',
      tradeType: trade.tradeType || 'LONG',
      status: trade.status || (trade.exitPrice ? 'CLOSED' : 'OPEN'),
      entryDate: trade.entryDate || new Date().toISOString().split('T')[0],
      exitDate: trade.exitDate,
      entryPrice: Number(trade.entryPrice),
      exitPrice: trade.exitPrice ? Number(trade.exitPrice) : undefined,
      stopLoss: Number(trade.stopLoss),
      target: Number(trade.target),
      quantity: Number(trade.quantity),
      capitalInvested: metrics.capitalInvested,
      charges: metrics.charges,
      grossPl: metrics.grossPl,
      netPl: metrics.netPl,
      riskPercentage: metrics.riskPercentage,
      rewardPercentage: metrics.rewardPercentage,
      rrRatio: metrics.rrRatio,
      holdingDays: metrics.holdingDays,
      returnPercentage: metrics.returnPercentage,
      setupId: trade.setupId,
      setupName: trade.setupName,
      entryReason: trade.entryReason,
      exitReason: trade.exitReason,
      emotionalState: trade.emotionalState,
      notes: trade.notes,
      tags: trade.tags || [],
      mistakeIds: trade.mistakeIds || [],
      beforeScreenshots: trade.beforeScreenshots || [],
      afterScreenshots: trade.afterScreenshots || [],
      createdAt,
      updatedAt
    };

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('trades').upsert({
          id: fullTrade.id,
          user_id: user.id,
          stock_name: fullTrade.stockName,
          symbol: fullTrade.symbol,
          sector: fullTrade.sector,
          trade_type: fullTrade.tradeType,
          status: fullTrade.status,
          entry_date: fullTrade.entryDate,
          exit_date: fullTrade.exitDate || null,
          entry_price: fullTrade.entryPrice,
          exit_price: fullTrade.exitPrice || null,
          stop_loss: fullTrade.stopLoss,
          target: fullTrade.target,
          quantity: fullTrade.quantity,
          capital_invested: fullTrade.capitalInvested,
          charges: fullTrade.charges.totalCharges,
          gross_pl: fullTrade.grossPl,
          net_pl: fullTrade.netPl,
          risk_percentage: fullTrade.riskPercentage,
          reward_percentage: fullTrade.rewardPercentage,
          rr_ratio: fullTrade.rrRatio,
          holding_days: fullTrade.holdingDays,
          return_percentage: fullTrade.returnPercentage,
          setup_id: fullTrade.setupId || null,
          setup_name: fullTrade.setupName || null,
          entry_reason: fullTrade.entryReason || null,
          exit_reason: fullTrade.exitReason || null,
          emotional_state: fullTrade.emotionalState || null,
          notes: fullTrade.notes || null,
          tags: fullTrade.tags,
          mistake_ids: fullTrade.mistakeIds,
          before_screenshots: fullTrade.beforeScreenshots,
          after_screenshots: fullTrade.afterScreenshots,
          created_at: fullTrade.createdAt,
          updated_at: fullTrade.updatedAt
        });
      }
    }

    const trades = await this.getTrades();
    const idx = trades.findIndex((t) => t.id === id);
    if (idx !== -1) {
      trades[idx] = fullTrade;
    } else {
      trades.unshift(fullTrade);
    }
    setLocal(STORAGE_KEYS.TRADES, trades);
    return fullTrade;
  },

  async saveTradesBatch(tradesList: (Partial<Trade> & { stockName: string; symbol: string })[]): Promise<Trade[]> {
    if (tradesList.length === 0) return [];

    const fullTrades: Trade[] = tradesList.map((trade, idx) => {
      const metrics = calculateTradeMetrics({
        tradeType: trade.tradeType || 'LONG',
        entryPrice: Number(trade.entryPrice) || 0,
        exitPrice: trade.exitPrice ? Number(trade.exitPrice) : undefined,
        stopLoss: Number(trade.stopLoss) || 0,
        target: Number(trade.target) || 0,
        quantity: Number(trade.quantity) || 1,
        entryDate: trade.entryDate || new Date().toISOString().split('T')[0],
        exitDate: trade.exitDate,
        charges: trade.charges
      });

      const id = trade.id || `trade_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 8)}`;
      const createdAt = trade.createdAt || new Date().toISOString();
      const updatedAt = new Date().toISOString();

      return {
        id,
        stockName: trade.stockName,
        symbol: trade.symbol.toUpperCase(),
        sector: trade.sector || 'EQUITY',
        tradeType: trade.tradeType || 'LONG',
        status: trade.status || (trade.exitPrice ? 'CLOSED' : 'OPEN'),
        entryDate: trade.entryDate || new Date().toISOString().split('T')[0],
        exitDate: trade.exitDate,
        entryPrice: Number(trade.entryPrice),
        exitPrice: trade.exitPrice ? Number(trade.exitPrice) : undefined,
        stopLoss: Number(trade.stopLoss),
        target: Number(trade.target),
        quantity: Number(trade.quantity),
        capitalInvested: metrics.capitalInvested,
        charges: metrics.charges,
        grossPl: metrics.grossPl,
        netPl: metrics.netPl,
        riskPercentage: metrics.riskPercentage,
        rewardPercentage: metrics.rewardPercentage,
        rrRatio: metrics.rrRatio,
        holdingDays: metrics.holdingDays,
        returnPercentage: metrics.returnPercentage,
        setupId: trade.setupId,
        setupName: trade.setupName,
        entryReason: trade.entryReason,
        exitReason: trade.exitReason,
        emotionalState: trade.emotionalState,
        notes: trade.notes,
        tags: trade.tags || [],
        mistakeIds: trade.mistakeIds || [],
        beforeScreenshots: trade.beforeScreenshots || [],
        afterScreenshots: trade.afterScreenshots || [],
        createdAt,
        updatedAt
      };
    });

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const payload = fullTrades.map((t) => ({
          id: t.id,
          user_id: user.id,
          stock_name: t.stockName,
          symbol: t.symbol,
          sector: t.sector,
          trade_type: t.tradeType,
          status: t.status,
          entry_date: t.entryDate,
          exit_date: t.exitDate || null,
          entry_price: t.entryPrice,
          exit_price: t.exitPrice || null,
          stop_loss: t.stopLoss,
          target: t.target,
          quantity: t.quantity,
          capital_invested: t.capitalInvested,
          charges: t.charges.totalCharges,
          gross_pl: t.grossPl,
          net_pl: t.netPl,
          risk_percentage: t.riskPercentage,
          reward_percentage: t.rewardPercentage,
          rr_ratio: t.rrRatio,
          holding_days: t.holdingDays,
          return_percentage: t.returnPercentage,
          setup_id: t.setupId || null,
          setup_name: t.setupName || null,
          entry_reason: t.entryReason || null,
          exit_reason: t.exitReason || null,
          emotional_state: t.emotionalState || null,
          notes: t.notes || null,
          tags: t.tags,
          mistake_ids: t.mistakeIds,
          before_screenshots: t.beforeScreenshots,
          after_screenshots: t.afterScreenshots,
          created_at: t.createdAt,
          updated_at: t.updatedAt
        }));

        const { error } = await supabase.from('trades').upsert(payload);
        if (error) {
          console.error('Supabase batch upsert error:', error);
        }
      }
    }

    const currentTrades = await this.getTrades();
    const idSet = new Set(fullTrades.map((t) => t.id));
    const merged = [...fullTrades, ...currentTrades.filter((t) => !idSet.has(t.id))];
    setLocal(STORAGE_KEYS.TRADES, merged);

    return fullTrades;
  },

  async deleteTrade(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('trades').delete().eq('id', id);
    }
    const trades = (await this.getTrades()).filter((t) => t.id !== id);
    setLocal(STORAGE_KEYS.TRADES, trades);
  },

  // ----------------------------------------------------
  // PLANNED TRADES
  // ----------------------------------------------------
  async getPlannedTrades(): Promise<PlannedTrade[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('planned_trades')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data.map((p) => ({
            id: p.id,
            userId: p.user_id,
            stockName: p.stock_name,
            symbol: p.symbol,
            sector: p.sector || 'Unassigned',
            tradeType: p.trade_type || 'LONG',
            plannedEntry: Number(p.planned_entry) || 0,
            stopLoss: Number(p.stop_loss) || 0,
            target: Number(p.target) || 0,
            demandZone: p.demand_zone || undefined,
            supplyZone: p.supply_zone || undefined,
            setupId: p.setup_id || undefined,
            setupName: p.setup_name || undefined,
            reason: p.reason || '',
            confidenceScore: Number(p.confidence_score) || 5,
            riskPercentage: 1.5,
            rrRatio: Number(p.rr_ratio) || 0,
            suggestedQuantity: Number(p.suggested_quantity) || 1,
            maxCapital: Number(p.capital_required) || 0,
            status: p.status || 'WATCHING',
            convertedTradeId: p.linked_trade_id || undefined,
            createdAt: p.created_at,
            updatedAt: p.updated_at
          }));
        }
      }
    }
    return getLocal<PlannedTrade[]>(STORAGE_KEYS.PLANNED_TRADES, INITIAL_PLANNED_TRADES);
  },

  async savePlannedTrade(item: Partial<PlannedTrade> & { stockName: string; symbol: string }): Promise<PlannedTrade> {
    const id = item.id || `plan_${Date.now()}`;
    const createdAt = item.createdAt || new Date().toISOString();
    const updatedAt = new Date().toISOString();

    const fullPlan: PlannedTrade = {
      id,
      stockName: item.stockName,
      symbol: item.symbol.toUpperCase(),
      sector: item.sector || 'Unassigned',
      tradeType: item.tradeType || 'LONG',
      plannedEntry: Number(item.plannedEntry) || 0,
      stopLoss: Number(item.stopLoss) || 0,
      target: Number(item.target) || 0,
      demandZone: item.demandZone,
      supplyZone: item.supplyZone,
      setupId: item.setupId,
      setupName: item.setupName,
      reason: item.reason,
      confidenceScore: Number(item.confidenceScore) || 5,
      riskPercentage: Number(item.riskPercentage) || 1.5,
      rrRatio: Number(item.rrRatio) || 2.0,
      suggestedQuantity: Number(item.suggestedQuantity) || 1,
      maxCapital: Number(item.maxCapital) || 0,
      status: item.status || 'WATCHING',
      convertedTradeId: item.convertedTradeId,
      createdAt,
      updatedAt
    };

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('planned_trades').upsert({
          id: fullPlan.id,
          user_id: user.id,
          stock_name: fullPlan.stockName,
          symbol: fullPlan.symbol,
          sector: fullPlan.sector,
          trade_type: fullPlan.tradeType,
          status: fullPlan.status,
          planned_entry: fullPlan.plannedEntry,
          stop_loss: fullPlan.stopLoss,
          target: fullPlan.target,
          suggested_quantity: fullPlan.suggestedQuantity,
          capital_required: fullPlan.maxCapital,
          rr_ratio: fullPlan.rrRatio,
          confidence_score: fullPlan.confidenceScore,
          demand_zone: fullPlan.demandZone || null,
          supply_zone: fullPlan.supplyZone || null,
          setup_id: fullPlan.setupId || null,
          setup_name: fullPlan.setupName || null,
          reason: fullPlan.reason || null,
          linked_trade_id: fullPlan.convertedTradeId || null,
          created_at: fullPlan.createdAt,
          updated_at: fullPlan.updatedAt
        });
      }
    }

    const plans = await this.getPlannedTrades();
    const idx = plans.findIndex((p) => p.id === id);
    if (idx !== -1) {
      plans[idx] = fullPlan;
    } else {
      plans.unshift(fullPlan);
    }
    setLocal(STORAGE_KEYS.PLANNED_TRADES, plans);
    return fullPlan;
  },

  async deletePlannedTrade(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('planned_trades').delete().eq('id', id);
    }
    const plans = (await this.getPlannedTrades()).filter((p) => p.id !== id);
    setLocal(STORAGE_KEYS.PLANNED_TRADES, plans);
  },

  // ----------------------------------------------------
  // RESEARCH LIBRARY
  // ----------------------------------------------------
  async getResearch(): Promise<ResearchEntry[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('research_entries')
          .select('*')
          .eq('user_id', user.id)
          .order('research_date', { ascending: false });

        if (!error && data) {
          return data.map((r) => ({
            id: r.id,
            userId: r.user_id,
            stockName: r.stock_name,
            symbol: r.symbol,
            researchDate: r.research_date,
            title: r.title,
            fundamentalNotes: r.fundamental_notes || '',
            technicalNotes: r.technical_notes || '',
            demandZones: r.demand_zones || '',
            supplyZones: r.supply_zones || '',
            attachmentUrls: r.screenshots || [],
            createdAt: r.created_at,
            updatedAt: r.updated_at
          }));
        }
      }
    }
    return getLocal<ResearchEntry[]>(STORAGE_KEYS.RESEARCH, INITIAL_RESEARCH);
  },

  async saveResearch(entry: Partial<ResearchEntry> & { stockName: string; symbol: string; title: string }): Promise<ResearchEntry> {
    const id = entry.id || `research_${Date.now()}`;
    const createdAt = entry.createdAt || new Date().toISOString();
    const updatedAt = new Date().toISOString();

    const fullEntry: ResearchEntry = {
      id,
      stockName: entry.stockName,
      symbol: entry.symbol.toUpperCase(),
      researchDate: entry.researchDate || new Date().toISOString().split('T')[0],
      title: entry.title,
      fundamentalNotes: entry.fundamentalNotes,
      technicalNotes: entry.technicalNotes,
      demandZones: entry.demandZones,
      supplyZones: entry.supplyZones,
      attachmentUrls: entry.attachmentUrls || [],
      createdAt,
      updatedAt
    };

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('research_entries').upsert({
          id: fullEntry.id,
          user_id: user.id,
          stock_name: fullEntry.stockName,
          symbol: fullEntry.symbol,
          research_date: fullEntry.researchDate,
          title: fullEntry.title,
          fundamental_notes: fullEntry.fundamentalNotes || null,
          technical_notes: fullEntry.technicalNotes || null,
          demand_zones: fullEntry.demandZones || null,
          supply_zones: fullEntry.supplyZones || null,
          screenshots: fullEntry.attachmentUrls,
          created_at: fullEntry.createdAt,
          updated_at: fullEntry.updatedAt
        });
      }
    }

    const research = await this.getResearch();
    const idx = research.findIndex((r) => r.id === id);
    if (idx !== -1) {
      research[idx] = fullEntry;
    } else {
      research.unshift(fullEntry);
    }
    setLocal(STORAGE_KEYS.RESEARCH, research);
    return fullEntry;
  },

  async deleteResearch(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('research_entries').delete().eq('id', id);
    }
    const research = (await this.getResearch()).filter((r) => r.id !== id);
    setLocal(STORAGE_KEYS.RESEARCH, research);
  },

  // ----------------------------------------------------
  // WATCHLISTS
  // ----------------------------------------------------
  async getWatchlists(): Promise<Watchlist[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: wlData, error: wlError } = await supabase
          .from('watchlists')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (!wlError && wlData) {
          const watchlists: Watchlist[] = [];
          for (const wl of wlData) {
            const { data: stocksData } = await supabase
              .from('watchlist_stocks')
              .select('*')
              .eq('watchlist_id', wl.id)
              .order('added_date', { ascending: false });

            watchlists.push({
              id: wl.id,
              userId: wl.user_id,
              name: wl.name,
              description: wl.description || '',
              color: wl.color || '#ffffff',
              createdAt: wl.created_at,
              stocks: (stocksData || []).map((s) => ({
                id: s.id,
                watchlistId: s.watchlist_id,
                stockName: s.stock_name,
                symbol: s.symbol,
                sector: s.sector || 'Unassigned',
                priority: s.priority || 'MEDIUM',
                currentPrice: Number(s.current_price) || 0,
                plannedEntry: s.planned_entry ? Number(s.planned_entry) : undefined,
                target: s.target ? Number(s.target) : undefined,
                stopLoss: s.stop_loss ? Number(s.stop_loss) : undefined,
                notes: s.notes || '',
                addedDate: s.added_date
              }))
            });
          }
          return watchlists;
        }
      }
    }
    return getLocal<Watchlist[]>(STORAGE_KEYS.WATCHLISTS, INITIAL_WATCHLISTS);
  },

  async saveWatchlist(watchlist: Partial<Watchlist> & { name: string }): Promise<Watchlist> {
    const id = watchlist.id || `wl_${Date.now()}`;
    const createdAt = watchlist.createdAt || new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('watchlists').upsert({
          id,
          user_id: user.id,
          name: watchlist.name,
          description: watchlist.description || null,
          color: watchlist.color || '#ffffff',
          created_at: createdAt,
          updated_at: new Date().toISOString()
        });
      }
    }

    const watchlists = await this.getWatchlists();
    const newWl: Watchlist = {
      id,
      name: watchlist.name,
      description: watchlist.description,
      color: watchlist.color || '#ffffff',
      createdAt,
      stocks: watchlist.stocks || []
    };
    const idx = watchlists.findIndex((w) => w.id === id);
    if (idx !== -1) {
      watchlists[idx] = { ...watchlists[idx], ...newWl };
    } else {
      watchlists.push(newWl);
    }
    setLocal(STORAGE_KEYS.WATCHLISTS, watchlists);
    return newWl;
  },

  async deleteWatchlist(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('watchlists').delete().eq('id', id);
    }
    const watchlists = (await this.getWatchlists()).filter((w) => w.id !== id);
    setLocal(STORAGE_KEYS.WATCHLISTS, watchlists);
  },

  async addStockToWatchlist(watchlistId: string, stock: Omit<WatchlistStock, 'id' | 'watchlistId' | 'addedDate'>): Promise<WatchlistStock> {
    const stockId = `wls_${Date.now()}`;
    const addedDate = new Date().toISOString();

    const fullStock: WatchlistStock = {
      ...stock,
      id: stockId,
      watchlistId,
      symbol: stock.symbol.toUpperCase(),
      addedDate
    };

    if (isSupabaseConfigured && supabase) {
      await supabase.from('watchlist_stocks').insert({
        id: fullStock.id,
        watchlist_id: watchlistId,
        stock_name: fullStock.stockName,
        symbol: fullStock.symbol,
        sector: fullStock.sector,
        priority: fullStock.priority,
        current_price: fullStock.currentPrice,
        planned_entry: fullStock.plannedEntry || null,
        target: fullStock.target || null,
        stop_loss: fullStock.stopLoss || null,
        notes: fullStock.notes || null,
        added_date: fullStock.addedDate
      });
    }

    const watchlists = await this.getWatchlists();
    const wl = watchlists.find((w) => w.id === watchlistId);
    if (wl) {
      wl.stocks = wl.stocks || [];
      wl.stocks.unshift(fullStock);
      setLocal(STORAGE_KEYS.WATCHLISTS, watchlists);
    }
    return fullStock;
  },

  async removeStockFromWatchlist(watchlistId: string, stockId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('watchlist_stocks').delete().eq('id', stockId);
    }
    const watchlists = await this.getWatchlists();
    const wl = watchlists.find((w) => w.id === watchlistId);
    if (wl && wl.stocks) {
      wl.stocks = wl.stocks.filter((s) => s.id !== stockId);
      setLocal(STORAGE_KEYS.WATCHLISTS, watchlists);
    }
  },

  async moveStock(fromWatchlistId: string, toWatchlistId: string, stockId: string): Promise<void> {
    const watchlists = await this.getWatchlists();
    const fromWl = watchlists.find((w) => w.id === fromWatchlistId);
    const toWl = watchlists.find((w) => w.id === toWatchlistId);
    if (!fromWl || !toWl || !fromWl.stocks) return;

    const stock = fromWl.stocks.find((s) => s.id === stockId);
    if (!stock) return;

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('watchlist_stocks')
        .update({ watchlist_id: toWatchlistId })
        .eq('id', stockId);
    }

    fromWl.stocks = fromWl.stocks.filter((s) => s.id !== stockId);
    stock.watchlistId = toWatchlistId;
    toWl.stocks = toWl.stocks || [];
    toWl.stocks.unshift(stock);
    setLocal(STORAGE_KEYS.WATCHLISTS, watchlists);
  },

  async moveStockBetweenWatchlists(fromWatchlistId: string, toWatchlistId: string, stockId: string): Promise<void> {
    return this.moveStock(fromWatchlistId, toWatchlistId, stockId);
  },

  async convertPlannedToJournal(plannedId: string): Promise<Trade | null> {
    const plans = await this.getPlannedTrades();
    const plan = plans.find((p) => p.id === plannedId);
    if (!plan) return null;

    const newTrade = await this.saveTrade({
      stockName: plan.stockName,
      symbol: plan.symbol,
      sector: plan.sector,
      tradeType: plan.tradeType,
      status: 'OPEN',
      entryDate: new Date().toISOString().split('T')[0],
      entryPrice: plan.plannedEntry,
      stopLoss: plan.stopLoss,
      target: plan.target,
      quantity: plan.suggestedQuantity || 1,
      setupId: plan.setupId,
      setupName: plan.setupName,
      entryReason: plan.reason,
      notes: `Converted from planned setup (Confidence: ${plan.confidenceScore}/10). Demand Zone: ${plan.demandZone || 'N/A'}`
    });

    await this.savePlannedTrade({
      ...plan,
      status: 'EXECUTED',
      convertedTradeId: newTrade.id
    });

    return newTrade;
  },

  // ----------------------------------------------------
  // BACKUP & RESTORE
  // ----------------------------------------------------
  getLastBackupTimestamp(): string | null {
    try {
      return localStorage.getItem('trading_os_last_backup_v2');
    } catch {
      return null;
    }
  },

  async exportFullBackupJSON(): Promise<string> {
    const data = await this.exportAllData();
    const str = JSON.stringify(data, null, 2);
    try {
      localStorage.setItem('trading_os_last_backup_v2', new Date().toISOString());
    } catch {}
    return str;
  },

  async importFullBackupJSON(content: string): Promise<{ success: boolean; message: string }> {
    try {
      const parsed = JSON.parse(content);
      if (!parsed || typeof parsed !== 'object') {
        return { success: false, message: 'Invalid JSON file structure.' };
      }
      await this.importAllData(parsed);
      return { success: true, message: 'Database successfully restored from backup file.' };
    } catch (err: any) {
      return { success: false, message: `Failed to import JSON: ${err.message}` };
    }
  },

  async exportAllData() {
    return {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      profile: await this.getProfile(),
      trades: await this.getTrades(),
      plannedTrades: await this.getPlannedTrades(),
      research: await this.getResearch(),
      watchlists: await this.getWatchlists(),
      setups: await this.getSetups(),
      mistakes: await this.getMistakes()
    };
  },

  async importAllData(payload: any) {
    if (payload.profile) await this.updateProfile(payload.profile);
    if (Array.isArray(payload.trades)) setLocal(STORAGE_KEYS.TRADES, payload.trades);
    if (Array.isArray(payload.plannedTrades)) setLocal(STORAGE_KEYS.PLANNED_TRADES, payload.plannedTrades);
    if (Array.isArray(payload.research)) setLocal(STORAGE_KEYS.RESEARCH, payload.research);
    if (Array.isArray(payload.watchlists)) setLocal(STORAGE_KEYS.WATCHLISTS, payload.watchlists);
    if (Array.isArray(payload.setups)) setLocal(STORAGE_KEYS.SETUPS, payload.setups);
    if (Array.isArray(payload.mistakes)) setLocal(STORAGE_KEYS.MISTAKES, payload.mistakes);
  }
};
