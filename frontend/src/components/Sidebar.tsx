import React from 'react';
import {
  MessageSquare,
  Image,
  Code,
  BookOpen,
  FileText,
  Mic,
  Zap,
  FolderGit2,
  Settings,
  HelpCircle,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Sparkles
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  onNewChat: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  isCollapsed,
  setIsCollapsed,
  isDark,
  setIsDark,
  onNewChat,
}) => {
  const menuItems = [
    { id: 'chat', label: 'AI Chat', icon: MessageSquare },
    { id: 'image', label: 'AI Image Studio', icon: Image },
    { id: 'coding', label: 'Coding Agent', icon: Code },
    { id: 'research', label: 'Research Assistant', icon: BookOpen },
    { id: 'documents', label: 'Document Assistant', icon: FileText },
    { id: 'voice', label: 'Voice Assistant', icon: Mic },
    { id: 'automation', label: 'Automation Platform', icon: Zap },
    { id: 'workspace', label: 'Project Workspace', icon: FolderGit2 },
  ];

  return (
    <aside
      className={`h-screen bg-slate-900 border-r border-slate-800 transition-all duration-200 flex flex-col justify-between select-none z-30 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div>
                <h1 className="font-bold text-base tracking-wide text-white flex items-center gap-1.5">
                  NOVA AI
                  <span className="text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    v1.0
                  </span>
                </h1>
                <p className="text-[11px] text-slate-400">Personal Intelligence</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-3">
          <button
            onClick={onNewChat}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-medium text-sm transition-all duration-150 ${
              isCollapsed
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/20'
            }`}
          >
            <Plus className="w-4 h-4" />
            {!isCollapsed && <span>New Chat</span>}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="px-2 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-slate-800 text-emerald-400 border border-slate-700/60 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & Utility */}
      <div className="p-3 border-t border-slate-800 space-y-1">
        <button
          onClick={() => setCurrentTab('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            currentTab === 'settings'
              ? 'bg-slate-800 text-emerald-400'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Model & Provider Settings"
        >
          <Settings className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Settings</span>}
        </button>

        <button
          onClick={() => setCurrentTab('docs')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            currentTab === 'docs'
              ? 'bg-slate-800 text-emerald-400'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Documentation"
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Documentation</span>}
        </button>

        <button
          onClick={() => setIsDark(!isDark)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="w-4 h-4 shrink-0 text-amber-400" /> : <Moon className="w-4 h-4 shrink-0" />}
          {!isCollapsed && <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>}
        </button>
      </div>
    </aside>
  );
};
