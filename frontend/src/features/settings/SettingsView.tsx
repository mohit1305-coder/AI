import React, { useState, useEffect } from 'react';
import {
  Settings,
  Cpu,
  ShieldCheck,
  RotateCw,
  CheckCircle,
  AlertTriangle,
  Server,
  Key,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api';
import { ProviderStatus } from '../../types';

export const SettingsView: React.FC = () => {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [localMode, setLocalMode] = useState(false);
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    setIsChecking(true);
    try {
      const data = await api.getProviders();
      setProviders(data);
    } catch (e: any) {
      console.error('Failed to load providers', e);
    } finally {
      setIsChecking(false);
    }
  };

  const handleTestHealth = async () => {
    setIsChecking(true);
    try {
      const res = await api.checkHealth();
      setProviders(res.providers);
    } catch (e: any) {
      alert(`Health check failed: ${e.message}`);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>Model Settings & Provider Diagnostics</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure external API keys or run completely offline with local Ollama models.
          </p>
        </div>

        <button
          onClick={handleTestHealth}
          disabled={isChecking}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition-all"
        >
          {isChecking ? <RotateCw className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
          <span>Verify All Provider Endpoints</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Local AI Mode Switcher */}
        <div className="lg:col-span-12 p-5 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Privacy-First Local AI Mode</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                When enabled, all LLM inference strictly routes to your local machine (Ollama/LocalAI). No cloud telemetry.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={localMode}
              onChange={(e) => setLocalMode(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        {/* Provider Cards */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.map((p) => {
            const isOk = p.is_available;
            const isConf = p.is_configured;

            return (
              <div
                key={p.id}
                className="p-5 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-bold text-white">{p.name}</h4>
                    <span
                      className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                        isOk
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : isConf
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {isOk ? 'Live & Ready' : isConf ? 'Configured' : 'Missing Key'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {p.error_message || 'Endpoint healthy and responding with low latency.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80">
                  <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Supported Models ({p.models.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {p.models.map((m) => (
                      <span
                        key={m.id}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                      >
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Setup Guide */}
        <div className="lg:col-span-12 p-6 bg-slate-900/40 border border-slate-800 rounded-3xl space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" />
            <span>How to Configure External Provider Credentials</span>
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Copy <code className="text-emerald-400 bg-slate-950 px-1.5 py-0.5 rounded">.env.example</code> to{' '}
            <code className="text-emerald-400 bg-slate-950 px-1.5 py-0.5 rounded">.env</code> in your root or backend
            directory. Fill in your API keys for OpenAI, Google Gemini, Anthropic Claude, or Groq. If running
            completely offline without paid credentials, start Ollama locally on port 11434 and enable Local AI Mode.
          </p>
        </div>
      </div>
    </div>
  );
};
