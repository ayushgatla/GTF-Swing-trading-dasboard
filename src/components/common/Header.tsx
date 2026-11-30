import React from 'react';
import { NavItem } from './Sidebar';
import { formatCompactINR } from '../../lib/formatters';
import { Profile } from '../../types/trading';

interface HeaderProps {
  currentTab: NavItem;
  setCurrentTab: (tab: NavItem) => void;
  openTradesCount?: number;
  plannedTriggeredCount?: number;
  profile: Profile;
  userEmail?: string;
  onLogout?: () => void;
  onOpenSearch: () => void;
  onOpenChart?: () => void;
  onNewTrade: () => void;
  onNewPlan: () => void;
  isSupabaseActive?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  openTradesCount = 0,
  plannedTriggeredCount = 0,
  profile,
  userEmail,
  onLogout,
  onOpenSearch,
  onOpenChart,
  onNewTrade,
  onNewPlan,
  isSupabaseActive = false
}) => {
  const navItems: { id: NavItem; label: string; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'journal', label: 'Trade Journal', badge: openTradesCount },
    { id: 'planner', label: 'Trade Planner', badge: plannedTriggeredCount },
    { id: 'research', label: 'Research Library' },
    { id: 'watchlists', label: 'Watchlists' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'mistakes', label: 'Mistakes' },
    { id: 'setups', label: 'Setups' },
    { id: 'calculator', label: 'Calculator' },
    { id: 'reports', label: 'Reports' },
    { id: 'settings', label: 'Settings' }
  ];

  return (
    <header className="border-b border-neutral-800 bg-black sticky top-0 z-50 font-mono w-full">
      {/* Top Telemetry & Brand Bar */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 flex items-center justify-between min-h-[56px] py-2 border-b border-neutral-900 gap-2">
        {/* Brand Title */}
        <div
          className="cursor-pointer shrink-0"
          onClick={() => setCurrentTab('dashboard')}
        >
          <div className="font-bold text-white text-sm tracking-wider uppercase flex items-center space-x-2">
            <span className="inline-block w-2 h-2 bg-turbo shadow-[0_0_8px_#00E5FF]" />
            <span className="hover:text-turbo transition-colors">GTF SWING OS</span>
          </div>
          <div className="text-[10px] text-neutral-500 uppercase tracking-widest hidden sm:block">
            Indian Equity Swing Operating System
          </div>
        </div>

        {/* Telemetry & Quick Action Controls */}
        <div className="flex items-center space-x-2 text-xs shrink-0 flex-nowrap">
          {onOpenChart && (
            <button
              onClick={onOpenChart}
              className="text-turbo hover:text-white border border-turbo/50 hover:border-turbo hover:bg-turbo/10 px-2 py-1 text-[11px] cursor-pointer flex items-center space-x-1 transition shadow-[0_0_8px_rgba(0,229,255,0.15)] whitespace-nowrap shrink-0"
              title="Open Live Indian Equity Chart"
            >
              <span>[CHART]</span>
            </button>
          )}

          <button
            onClick={onOpenSearch}
            className="text-neutral-300 hover:text-white border border-neutral-700 hover:border-turbo/50 px-2 py-1 text-[11px] cursor-pointer whitespace-nowrap shrink-0 transition"
            title="Search Everywhere (Ctrl+K)"
          >
            [SEARCH]
          </button>

          <button
            onClick={onNewTrade}
            className="px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon text-xs font-bold transition cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.35)] whitespace-nowrap shrink-0"
          >
            + TRADE
          </button>

          <button
            onClick={onNewPlan}
            className="px-3 py-1.5 bg-black text-turbo border border-turbo/60 hover:bg-turbo/20 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            + PLAN
          </button>

          <div className="hidden xl:flex items-center space-x-2 text-[11px] text-neutral-400 border border-neutral-800 px-2.5 py-1 whitespace-nowrap shrink-0">
            <span>NSE/BSE</span>
            <span className="text-neutral-700">/</span>
            <span>CAPITAL: <span className="text-neutral-200">{profile.totalCapital > 0 ? formatCompactINR(profile.totalCapital) : '₹0.00'}</span></span>
            <span className="text-neutral-700">/</span>
            <span className={isSupabaseActive ? 'text-turbo' : 'text-neutral-300'}>
              {isSupabaseActive ? 'SUPABASE SYNC' : 'LOCAL STORE'}
            </span>
          </div>

          {userEmail && (
            <div className="hidden md:flex items-center space-x-1.5 border border-neutral-800 px-2 py-1 text-[11px] text-neutral-300 max-w-[150px] truncate whitespace-nowrap shrink-0" title={userEmail}>
              <span className="w-1.5 h-1.5 bg-turbo rounded-full inline-block shadow-[0_0_6px_#00E5FF] shrink-0" />
              <span className="truncate">{userEmail}</span>
            </div>
          )}

          {onLogout && (
            <button
              onClick={onLogout}
              className="border border-neutral-800 hover:border-neutral-500 px-2 py-1 text-[11px] text-neutral-400 hover:text-white cursor-pointer transition whitespace-nowrap shrink-0"
              title="Sign out of current account"
            >
              [LOGOUT]
            </button>
          )}

          <div className="border border-turbo/40 bg-turbo/5 px-2 py-1 text-[11px] text-turbo shadow-[0_0_6px_rgba(0,229,255,0.2)] whitespace-nowrap shrink-0">
            [ONLINE]
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6">
        <nav className="flex items-center space-x-1 overflow-x-auto py-1">
          {navItems.map((item) => {
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`px-3 py-2 text-xs transition-colors cursor-pointer whitespace-nowrap flex items-center ${
                  active
                    ? 'text-turbo border-b-2 border-turbo font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-1.5 px-1 py-0.2 text-[10px] bg-turbo text-black font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
