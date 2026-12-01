import React from 'react';
import { Cpu, ShieldCheck, Activity } from 'lucide-react';
import { ModelInfo } from '../types';

interface TopNavProps {
  currentTab: string;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  models: ModelInfo[];
  providerStatusText: string;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentTab,
  selectedModel,
  setSelectedModel,
  models,
  providerStatusText,
}) => {
  const getTabTitle = (tab: string) => {
    switch (tab) {
      case 'chat': return 'Conversational AI Assistant';
      case 'image': return 'AI Image Studio & Artistic Transformations';
      case 'coding': return 'Autonomous Coding Agent & Sandboxed Tools';
      case 'research': return 'Scholarly Research & Literature Review Engine';
      case 'documents': return 'Document Intelligence & Vector Q&A';
      case 'voice': return 'Interactive Voice Assistant';
      case 'automation': return 'Controlled Desktop Automation Platform';
      case 'workspace': return 'Multi-Project Workspace & Task Orchestrator';
      case 'settings': return 'Model Configuration & System Diagnostics';
      case 'docs': return 'Architecture & Developer Documentation';
      default: return 'NOVA AI Workspace';
    }
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md px-6 flex items-center justify-between z-20">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-semibold text-white tracking-tight">
          {getTabTitle(currentTab)}
        </h2>
      </div>

      <div className="flex items-center gap-4">
        {/* Live Connectivity Badge */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700/60 text-[12px] text-slate-300">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          <span>{providerStatusText}</span>
        </div>

        {/* Global Model Selector */}
        <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-1.5 shadow-sm">
          <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-200 outline-none cursor-pointer pr-1"
          >
            {models.length > 0 ? (
              models.map((m) => (
                <option key={m.id} value={m.id} className="bg-slate-900 text-slate-100">
                  {m.name} ({m.provider.toUpperCase()})
                </option>
              ))
            ) : (
              <option value="gpt-4o-mini" className="bg-slate-900 text-slate-100">
                GPT-4o Mini (Default)
              </option>
            )}
          </select>
        </div>

        {/* Security / Safety Mode */}
        <div className="hidden md:flex items-center gap-1.5 text-xs text-emerald-400/90 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Sandbox Active</span>
        </div>
      </div>
    </header>
  );
};
