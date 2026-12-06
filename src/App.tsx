import React, { useState, useEffect } from 'react';
import { Header } from './components/common/Header';
import { NavItem } from './components/common/Sidebar';
import { GlobalSearch } from './components/common/GlobalSearch';
import { DashboardView } from './components/dashboard/DashboardView';
import { TradeJournalView } from './components/journal/TradeJournalView';
import { TradePlannerView } from './components/planner/TradePlannerView';
import { ResearchLibraryView } from './components/research/ResearchLibraryView';
import { WatchlistView } from './components/watchlists/WatchlistView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { MistakeTrackerView } from './components/mistakes/MistakeTrackerView';
import { SetupLibraryView } from './components/setups/SetupLibraryView';
import { PositionCalculatorView } from './components/calculator/PositionCalculatorView';
import { ReportsView } from './components/reports/ReportsView';
import { SettingsView } from './components/settings/SettingsView';
import { TradeFormModal } from './components/journal/TradeFormModal';
import { PlannedTradeModal } from './components/planner/PlannedTradeModal';
import { LiveChartModal } from './components/common/LiveChartModal';
import { GrowwImportModal } from './components/journal/GrowwImportModal';
import { AuthView } from './components/auth/AuthView';

import {
  Trade,
  PlannedTrade,
  ResearchEntry,
  Watchlist,
  Setup,
  Mistake,
  Profile
} from './types/trading';
import { dataService } from './lib/storage';
import { supabase, isSupabaseConfigured } from './lib/supabase';

export function App() {
  const [session, setSession] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentTab, setCurrentTab] = useState<NavItem>('dashboard');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Quick Action Modals
  const [isQuickTradeOpen, setIsQuickTradeOpen] = useState(false);
  const [isQuickPlanOpen, setIsQuickPlanOpen] = useState(false);
  const [isGrowwImportOpen, setIsGrowwImportOpen] = useState(false);
  const [liveChartSymbol, setLiveChartSymbol] = useState<string | null>(null);

  // Jump navigation targets
  const [targetTradeId, setTargetTradeId] = useState<string | null>(null);
  const [targetPlannedId, setTargetPlannedId] = useState<string | null>(null);
  const [targetResearchId, setTargetResearchId] = useState<string | null>(null);

  // Data State
  const [profile, setProfile] = useState<Profile>({
    id: 'user_1',
    displayName: 'Trader',
    totalCapital: 0,
    defaultRiskPercentage: 1.5,
    brokerageType: 'FIXED',
    brokerageValue: 20
  });

  const [trades, setTrades] = useState<Trade[]>([]);
  const [plannedTrades, setPlannedTrades] = useState<PlannedTrade[]>([]);
  const [research, setResearch] = useState<ResearchEntry[]>([]);
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [setups, setSetups] = useState<Setup[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAllData = async () => {
    try {
      setIsLoading(true);
      const [p, t, pt, r, w, s, m] = await Promise.all([
        dataService.getProfile(),
        dataService.getTrades(),
        dataService.getPlannedTrades(),
        dataService.getResearch(),
        dataService.getWatchlists(),
        dataService.getSetups(),
        dataService.getMistakes()
      ]);

      setProfile(p);
      setTrades(t);
      setPlannedTrades(pt);
      setResearch(r);
      setWatchlists(w);
      setSetups(s);
      setMistakes(m);
    } catch (err) {
      console.error('Failed to load trading data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
        setSession(initialSession);
        setAuthChecked(true);
        if (initialSession) {
          if (
            window.location.search.includes('code=') ||
            window.location.hash.includes('access_token=')
          ) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          loadAllData();
        } else {
          setIsLoading(false);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
        setSession(currentSession);
        if (currentSession) {
          if (
            window.location.search.includes('code=') ||
            window.location.hash.includes('access_token=')
          ) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          loadAllData();
        } else {
          setTrades([]);
          setPlannedTrades([]);
          setResearch([]);
          setWatchlists([]);
          setSetups([]);
          setMistakes([]);
          setIsLoading(false);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      setAuthChecked(true);
      loadAllData();
    }
  }, []);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setTrades([]);
    setPlannedTrades([]);
    setResearch([]);
    setWatchlists([]);
    setSetups([]);
    setMistakes([]);
  };

  // Handlers for Trades
  const handleSaveTrade = async (trade: Partial<Trade> & { stockName: string; symbol: string }) => {
    await dataService.saveTrade(trade);
    const updated = await dataService.getTrades();
    setTrades(updated);
  };

  const handleDeleteTrade = async (id: string) => {
    await dataService.deleteTrade(id);
    const updated = await dataService.getTrades();
    setTrades(updated);
  };

  // Handlers for Planned Trades
  const handleSavePlannedTrade = async (item: Partial<PlannedTrade> & { stockName: string; symbol: string }) => {
    await dataService.savePlannedTrade(item);
    const updated = await dataService.getPlannedTrades();
    setPlannedTrades(updated);
  };

  const handleDeletePlannedTrade = async (id: string) => {
    await dataService.deletePlannedTrade(id);
    const updated = await dataService.getPlannedTrades();
    setPlannedTrades(updated);
  };

  const handleConvertToJournal = async (plannedId: string) => {
    await dataService.convertPlannedToJournal(plannedId);
    const [updatedTrades, updatedPlanned] = await Promise.all([
      dataService.getTrades(),
      dataService.getPlannedTrades()
    ]);
    setTrades(updatedTrades);
    setPlannedTrades(updatedPlanned);
    setCurrentTab('journal');
  };

  // Handlers for Research
  const handleSaveResearch = async (entry: Partial<ResearchEntry> & { stockName: string; symbol: string; title: string }) => {
    await dataService.saveResearch(entry);
    const updated = await dataService.getResearch();
    setResearch(updated);
  };

  const handleDeleteResearch = async (id: string) => {
    await dataService.deleteResearch(id);
    const updated = await dataService.getResearch();
    setResearch(updated);
  };

  // Handlers for Watchlists
  const handleSaveWatchlist = async (wl: Partial<Watchlist> & { name: string }) => {
    const saved = await dataService.saveWatchlist(wl);
    const updated = await dataService.getWatchlists();
    setWatchlists(updated);
    return saved;
  };

  const handleDeleteWatchlist = async (id: string) => {
    await dataService.deleteWatchlist(id);
    const updated = await dataService.getWatchlists();
    setWatchlists(updated);
  };

  const handleAddStockToWatchlist = async (watchlistId: string, stock: any) => {
    const res = await dataService.addStockToWatchlist(watchlistId, stock);
    const updated = await dataService.getWatchlists();
    setWatchlists(updated);
    return res;
  };

  const handleRemoveStockFromWatchlist = async (watchlistId: string, stockId: string) => {
    await dataService.removeStockFromWatchlist(watchlistId, stockId);
    const updated = await dataService.getWatchlists();
    setWatchlists(updated);
  };

  const handleMoveStock = async (fromId: string, toId: string, stockId: string) => {
    await dataService.moveStockBetweenWatchlists(fromId, toId, stockId);
    const updated = await dataService.getWatchlists();
    setWatchlists(updated);
  };

  // Handlers for Setups
  const handleSaveSetup = async (setup: any) => {
    const res = await dataService.saveSetup(setup);
    const updated = await dataService.getSetups();
    setSetups(updated);
    return res;
  };

  const handleDeleteSetup = async (id: string) => {
    await dataService.deleteSetup(id);
    const updated = await dataService.getSetups();
    setSetups(updated);
  };

  // Handlers for Mistakes
  const handleSaveMistake = async (mistake: any) => {
    const res = await dataService.saveMistake(mistake);
    const updated = await dataService.getMistakes();
    setMistakes(updated);
    return res;
  };

  const handleDeleteMistake = async (id: string) => {
    await dataService.deleteMistake(id);
    const updated = await dataService.getMistakes();
    setMistakes(updated);
  };

  // Profile
  const handleUpdateProfile = async (p: Partial<Profile>) => {
    const updated = await dataService.updateProfile(p);
    setProfile(updated);
    return updated;
  };

  const handleGlobalNavigate = (tab: NavItem, extra?: any) => {
    setCurrentTab(tab);
    if (extra?.tradeId) setTargetTradeId(extra.tradeId);
    if (extra?.plannedId) setTargetPlannedId(extra.plannedId);
    if (extra?.researchId) setTargetResearchId(extra.researchId);
  };

  const openTradesCount = trades.filter((t) => t.status === 'OPEN').length;
  const plannedTriggeredCount = plannedTrades.filter((p) => p.status === 'TRIGGERED' || p.status === 'WAITING_FOR_ENTRY').length;

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-6 h-6 border-2 border-white border-t-transparent animate-spin" />
          <span className="text-xs uppercase tracking-widest mt-2">[CONNECTING TO CLOUD TERMINAL...]</span>
        </div>
      </div>
    );
  }

  // If user is not authenticated and Supabase is configured, require login
  if (isSupabaseConfigured && !session) {
    return <AuthView onAuthSuccess={loadAllData} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-6 h-6 border-2 border-white border-t-transparent animate-spin" />
          <span className="text-xs uppercase tracking-widest mt-2">[SYNCING TRADER ACCOUNT DATA...]</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-mono selection:bg-white selection:text-black w-full overflow-x-hidden">
      {/* Top Header matching grp2 */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openTradesCount={openTradesCount}
        plannedTriggeredCount={plannedTriggeredCount}
        profile={profile}
        userEmail={session?.user?.email || profile.email}
        onLogout={handleLogout}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenChart={() => setLiveChartSymbol('RELIANCE')}
        onNewTrade={() => setIsQuickTradeOpen(true)}
        onNewPlan={() => setIsQuickPlanOpen(true)}
        isSupabaseActive={isSupabaseConfigured}
      />

      {/* Main Content Area matching grp2 layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {currentTab === 'dashboard' && (
          <DashboardView
            trades={trades}
            plannedTrades={plannedTrades}
            accountCapital={profile.totalCapital}
            setCurrentTab={setCurrentTab}
            onNewTrade={() => setIsQuickTradeOpen(true)}
            onNewPlan={() => setIsQuickPlanOpen(true)}
            onOpenChart={(sym) => setLiveChartSymbol(sym)}
            onOpenGrowwImport={() => setIsGrowwImportOpen(true)}
          />
        )}

        {currentTab === 'journal' && (
          <TradeJournalView
            trades={trades}
            setups={setups}
            mistakes={mistakes}
            onSaveTrade={handleSaveTrade}
            onDeleteTrade={handleDeleteTrade}
            initialSelectedTradeId={targetTradeId}
            onOpenChart={(sym) => setLiveChartSymbol(sym)}
            onOpenGrowwImport={() => setIsGrowwImportOpen(true)}
          />
        )}

        {currentTab === 'planner' && (
          <TradePlannerView
            plannedTrades={plannedTrades}
            setups={setups}
            accountCapital={profile.totalCapital}
            onSavePlannedTrade={handleSavePlannedTrade}
            onDeletePlannedTrade={handleDeletePlannedTrade}
            onConvertToJournal={handleConvertToJournal}
            initialSelectedPlannedId={targetPlannedId}
            onOpenChart={(sym) => setLiveChartSymbol(sym)}
          />
        )}

        {currentTab === 'research' && (
          <ResearchLibraryView
            research={research}
            onSaveResearch={handleSaveResearch}
            onDeleteResearch={handleDeleteResearch}
            initialSelectedResearchId={targetResearchId}
            onOpenChart={(sym) => setLiveChartSymbol(sym)}
          />
        )}

        {currentTab === 'watchlists' && (
          <WatchlistView
            watchlists={watchlists}
            onSaveWatchlist={handleSaveWatchlist}
            onDeleteWatchlist={handleDeleteWatchlist}
            onAddStock={handleAddStockToWatchlist}
            onRemoveStock={handleRemoveStockFromWatchlist}
            onMoveStock={handleMoveStock}
            onOpenChart={(sym) => setLiveChartSymbol(sym)}
          />
        )}

        {currentTab === 'analytics' && (
          <AnalyticsView
            trades={trades}
            setups={setups}
            mistakes={mistakes}
          />
        )}

        {currentTab === 'mistakes' && (
          <MistakeTrackerView
            mistakes={mistakes}
            trades={trades}
            onSaveMistake={handleSaveMistake}
            onDeleteMistake={handleDeleteMistake}
          />
        )}

        {currentTab === 'setups' && (
          <SetupLibraryView
            setups={setups}
            trades={trades}
            onSaveSetup={handleSaveSetup}
            onDeleteSetup={handleDeleteSetup}
          />
        )}

        {currentTab === 'calculator' && (
          <PositionCalculatorView
            defaultCapital={profile.totalCapital}
            defaultRiskPercentage={profile.defaultRiskPercentage}
            onSendToPlanner={() => {
              setIsQuickPlanOpen(true);
            }}
          />
        )}

        {currentTab === 'reports' && (
          <ReportsView
            trades={trades}
            accountCapital={profile.totalCapital}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsView
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onRefreshData={loadAllData}
            onOpenGrowwImport={() => setIsGrowwImportOpen(true)}
          />
        )}
      </main>

      {/* Footer matching grp2 */}
      <footer className="border-t border-neutral-900 bg-black py-4 px-6 text-center text-xs text-neutral-600 font-mono">
        <p>GTF Swing OS — Professional Indian Equity Journal &amp; Trading Operating System</p>
      </footer>

      {/* Global Search Modal (Ctrl + K) */}
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleGlobalNavigate}
        trades={trades}
        plannedTrades={plannedTrades}
        research={research}
        watchlists={watchlists}
        setups={setups}
        mistakes={mistakes}
      />

      {/* Groww Transaction Report Importer Modal */}
      <GrowwImportModal
        isOpen={isGrowwImportOpen}
        onClose={() => setIsGrowwImportOpen(false)}
        existingTrades={trades}
        onImportComplete={loadAllData}
      />

      {/* Global Quick Action: Record Trade */}
      <TradeFormModal
        isOpen={isQuickTradeOpen}
        onClose={() => setIsQuickTradeOpen(false)}
        onSave={handleSaveTrade}
        setups={setups}
        mistakes={mistakes}
      />

      {/* Global Quick Action: Plan Setup */}
      <PlannedTradeModal
        isOpen={isQuickPlanOpen}
        onClose={() => setIsQuickPlanOpen(false)}
        onSave={handleSavePlannedTrade}
        setups={setups}
        accountCapital={profile.totalCapital}
      />

      {/* Global Live Indian Equity Chart Modal */}
      <LiveChartModal
        isOpen={!!liveChartSymbol}
        symbol={liveChartSymbol || 'RELIANCE'}
        onClose={() => setLiveChartSymbol(null)}
      />
    </div>
  );
}

export default App;
