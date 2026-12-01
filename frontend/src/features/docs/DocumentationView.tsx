import React from 'react';
import { HelpCircle, Shield, Terminal, Cpu, Layers } from 'lucide-react';

export const DocumentationView: React.FC = () => {
  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto max-w-4xl mx-auto space-y-8">
      <div>
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-emerald-400" />
          <span>NOVA AI Architecture & User Manual</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Complete engineering specification, security boundaries, and local setup guide.
        </p>
      </div>

      <div className="space-y-6 text-xs text-slate-300 leading-relaxed">
        {/* Section 1 */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>1. Architecture Blueprint</span>
          </h4>
          <p>
            NOVA AI is structured as a decoupled monorepo. The backend is powered by Python FastAPI with asynchronous
            SQLAlchemy ORM (SQLite for zero-config local dev, or PostgreSQL for high-concurrency production).
            The frontend is engineered with React 18, TypeScript, Vite, and Tailwind CSS.
          </p>
        </div>

        {/* Section 2 */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>2. Security & Sandbox Policies</span>
          </h4>
          <p>
            Operating-system command execution is strictly sandboxed. Commands can only run inside the designated
            project directory. System-level destructive actions or state-altering commands (like <code className="text-emerald-400">npm install</code>, <code className="text-emerald-400">git commit</code>, email sending, WhatsApp message dispatch) require an explicit confirmation token in an interactive modal.
          </p>
        </div>

        {/* Section 3 */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>3. Command Allowlist</span>
          </h4>
          <p>
            By default, the sandboxed tool runner approves prefixes:
            <code className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded ml-1">npm</code>,
            <code className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded ml-1">pytest</code>,
            <code className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded ml-1">python</code>,
            <code className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded ml-1">git</code>,
            <code className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded ml-1">flake8</code>.
            Prohibited strings like <code className="text-red-400 bg-slate-950 px-2 py-0.5 rounded">rm -rf /</code> are immediately intercepted and denied.
          </p>
        </div>

        {/* Section 4 */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>4. Local Offline Inference with Ollama</span>
          </h4>
          <p>
            To run completely disconnected from cloud AI APIs, install and start Ollama locally:
            <code className="block my-2 p-2.5 bg-slate-950 rounded-xl font-mono text-emerald-400">
              ollama run llama3.2
            </code>
            Enable "Privacy-First Local AI Mode" in Settings. All prompts and completions will remain 100% on-device.
          </p>
        </div>
      </div>
    </div>
  );
};
