-- ==============================================================================
-- GTF SWING OS - PERSONAL TRADING JOURNAL & MANAGEMENT SYSTEM
-- Target Database: PostgreSQL / Supabase
-- Single-User / Personal Database Setup
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    email TEXT,
    display_name TEXT DEFAULT 'Indian Equity Swing Trader',
    total_capital NUMERIC(15, 2) DEFAULT 1000000.00, -- Default ₹10,00,000 (10 Lakhs)
    default_risk_percentage NUMERIC(5, 2) DEFAULT 1.50, -- 1.5%
    brokerage_type TEXT DEFAULT 'FIXED', -- FIXED (₹20) or PERCENTAGE
    brokerage_value NUMERIC(10, 2) DEFAULT 20.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. SETUPS TABLE
CREATE TABLE IF NOT EXISTS public.setups (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT NOT NULL,
    description TEXT,
    entry_rules TEXT,
    exit_rules TEXT,
    sl_rules TEXT,
    risk_rules TEXT,
    personal_notes TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MISTAKES TABLE
CREATE TABLE IF NOT EXISTS public.mistakes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'Execution',
    description TEXT,
    is_predefined BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TRADES TABLE
CREATE TABLE IF NOT EXISTS public.trades (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    stock_name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    sector TEXT,
    trade_type TEXT DEFAULT 'LONG', -- LONG or SHORT
    status TEXT DEFAULT 'OPEN', -- OPEN or CLOSED
    entry_date DATE NOT NULL,
    exit_date DATE,
    entry_price NUMERIC(12, 2) NOT NULL,
    exit_price NUMERIC(12, 2),
    stop_loss NUMERIC(12, 2) NOT NULL,
    target NUMERIC(12, 2) NOT NULL,
    quantity INTEGER NOT NULL,
    capital_invested NUMERIC(15, 2),
    charges NUMERIC(10, 2) DEFAULT 0.00,
    gross_pl NUMERIC(12, 2) DEFAULT 0.00,
    net_pl NUMERIC(12, 2) DEFAULT 0.00,
    risk_percentage NUMERIC(6, 3),
    reward_percentage NUMERIC(6, 3),
    rr_ratio NUMERIC(6, 2),
    holding_days INTEGER DEFAULT 0,
    return_percentage NUMERIC(6, 2) DEFAULT 0.00,
    setup_id TEXT,
    setup_name TEXT,
    entry_reason TEXT,
    exit_reason TEXT,
    emotional_state TEXT,
    notes TEXT,
    tags TEXT[] DEFAULT '{}',
    mistake_ids TEXT[] DEFAULT '{}',
    before_screenshots TEXT[] DEFAULT '{}',
    after_screenshots TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TRADE MISTAKES JOIN TABLE
CREATE TABLE IF NOT EXISTS public.trade_mistakes (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    trade_id TEXT REFERENCES public.trades(id) ON DELETE CASCADE,
    mistake_id TEXT REFERENCES public.mistakes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. PLANNED TRADES TABLE
CREATE TABLE IF NOT EXISTS public.planned_trades (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    stock_name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    sector TEXT,
    trade_type TEXT DEFAULT 'LONG',
    status TEXT DEFAULT 'WATCHING', -- 'WATCHING', 'ACTIONABLE', 'EXECUTED', 'MISSED', 'CANCELLED'
    planned_entry NUMERIC(12, 2) NOT NULL,
    stop_loss NUMERIC(12, 2) NOT NULL,
    target NUMERIC(12, 2) NOT NULL,
    suggested_quantity INTEGER,
    capital_required NUMERIC(15, 2),
    rr_ratio NUMERIC(6, 2),
    confidence_score INTEGER DEFAULT 5, -- 1 to 10
    timeframe TEXT DEFAULT 'Daily',
    demand_zone TEXT,
    supply_zone TEXT,
    setup_id TEXT,
    setup_name TEXT,
    reason TEXT,
    alerts_triggered BOOLEAN DEFAULT FALSE,
    linked_trade_id TEXT,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. RESEARCH ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.research_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    stock_name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    sector TEXT,
    title TEXT NOT NULL,
    research_date DATE NOT NULL,
    timeframe TEXT DEFAULT 'Weekly',
    technical_notes TEXT,
    fundamental_notes TEXT,
    demand_zones TEXT,
    supply_zones TEXT,
    key_levels TEXT,
    tags TEXT[] DEFAULT '{}',
    screenshots TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. WATCHLISTS TABLE
CREATE TABLE IF NOT EXISTS public.watchlists (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#ffffff',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. WATCHLIST STOCKS TABLE
CREATE TABLE IF NOT EXISTS public.watchlist_stocks (
    id TEXT PRIMARY KEY,
    watchlist_id TEXT REFERENCES public.watchlists(id) ON DELETE CASCADE,
    stock_name TEXT NOT NULL,
    symbol TEXT NOT NULL,
    sector TEXT,
    priority TEXT DEFAULT 'MEDIUM', -- 'HIGH', 'MEDIUM', 'LOW'
    current_price NUMERIC(12, 2) DEFAULT 0.00,
    planned_entry NUMERIC(12, 2),
    target NUMERIC(12, 2),
    stop_loss NUMERIC(12, 2),
    notes TEXT,
    added_date TIMESTAMPTZ DEFAULT NOW()
);

-- 10. ATTACHMENTS TABLE
CREATE TABLE IF NOT EXISTS public.attachments (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    user_id TEXT,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- INDEXES FOR MAXIMUM QUERY EFFICIENCY
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON public.trades(symbol);
CREATE INDEX IF NOT EXISTS idx_trades_entry_date ON public.trades(entry_date);
CREATE INDEX IF NOT EXISTS idx_trades_status ON public.trades(status);
CREATE INDEX IF NOT EXISTS idx_planned_trades_symbol ON public.planned_trades(symbol);
CREATE INDEX IF NOT EXISTS idx_research_symbol ON public.research_entries(symbol);
CREATE INDEX IF NOT EXISTS idx_watchlist_stocks_watchlist ON public.watchlist_stocks(watchlist_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR PERSONAL JOURNAL
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.setups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_mistakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planned_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on setups" ON public.setups FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on mistakes" ON public.mistakes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on trades" ON public.trades FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on trade_mistakes" ON public.trade_mistakes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on planned_trades" ON public.planned_trades FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on research_entries" ON public.research_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on watchlists" ON public.watchlists FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on watchlist_stocks" ON public.watchlist_stocks FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on attachments" ON public.attachments FOR ALL USING (true) WITH CHECK (true);
