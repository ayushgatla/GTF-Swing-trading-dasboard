import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Library,
  Eye,
  BarChart3,
  AlertTriangle,
  Layers,
  Calculator,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  X
} from 'lucide-react';

export type NavItem =
  | 'dashboard'
  | 'journal'
  | 'planner'
  | 'research'
  | 'watchlists'
  | 'analytics'
  | 'mistakes'
  | 'setups'
  | 'calculator'
  | 'reports'
  | 'settings';

interface SidebarProps {
  currentTab: NavItem;
  onSelectTab: (tab: NavItem) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  openTradesCount?: number;
  plannedTriggeredCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  openTradesCount = 0,
  plannedTriggeredCount = 0
}) => {
  const navItems: { id: NavItem; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> },
    {
      id: 'journal',
      label: 'Trade Journal',
      icon: <BookOpen size={19} />,
      badge: openTradesCount > 0 ? openTradesCount : undefined,
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
    },
    {
      id: 'planner',
      label: 'Trade Planner',
      icon: <Compass size={19} />,
      badge: plannedTriggeredCount > 0 ? plannedTriggeredCount : undefined,
      badgeColor: 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
    },
    { id: 'research', label: 'Research Library', icon: <Library size={19} /> },
    { id: 'watchlists', label: 'Watchlists', icon: <Eye size={19} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={19} /> },
    { id: 'mistakes', label: 'Mistake Tracker', icon: <AlertTriangle size={19} /> },
    { id: 'setups', label: 'Setup Library', icon: <Layers size={19} /> },
    { id: 'calculator', label: 'Position Calculator', icon: <Calculator size={19} /> },
    { id: 'reports', label: 'Reports', icon: <FileText size={19} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={19} /> }
  ];

  const handleNavClick = (id: NavItem) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F1420] border-r border-[#1E283D] text-slate-300 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#1E283D]">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 shrink-0">
            <TrendingUp size={20} className="stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-wide text-white uppercase truncate">
                GTF Swing OS
              </span>
              <span className="text-[10px] text-slate-400 truncate tracking-tight">
                Indian Equity Journal
              </span>
            </div>
          )}
        </div>
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-md hover:bg-[#1A2234] text-slate-400 hover:text-white transition"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
        <button
          onClick={onCloseMobile}
          className="md:hidden p-1.5 rounded-md hover:bg-[#1A2234] text-slate-400 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center ${
                collapsed ? 'justify-center px-0' : 'justify-between px-3'
              } py-2.5 rounded-lg text-sm font-medium transition-colors group relative ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#151D2C]'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <div className="flex items-center space-x-3">
                <span className={`${isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-200'}`}>
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </div>

              {!collapsed && item.badge !== undefined && (
                <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}

              {collapsed && item.badge !== undefined && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Profile Preview */}
      <div className="p-3 border-t border-[#1E283D] bg-[#0C101A]">
        {!collapsed ? (
          <div className="flex items-center justify-between text-xs">
            <div className="flex flex-col">
              <span className="text-slate-200 font-medium">Swing Strategy</span>
              <span className="text-emerald-400 text-[11px] font-mono">Demand & Supply (GTF)</span>
            </div>
            <span className="px-2 py-1 bg-slate-800 text-slate-300 rounded text-[10px] font-semibold border border-slate-700">
              NSE / BSE
            </span>
          </div>
        ) : (
          <div className="flex justify-center text-[10px] font-bold text-emerald-400">GTF</div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 z-30 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className={`fixed top-0 bottom-0 left-0 transition-all duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative w-72 max-w-[80vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

