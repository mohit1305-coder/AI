import React, { useState } from 'react';
import {
  Code,
  Terminal,
  Bug,
  GitPullRequest,
  FolderTree,
  Play,
  RotateCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileCode,
  Copy,
  Check
} from 'lucide-react';
import { api } from '../../services/api';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { BugItem, RepoAnalysis, CommandResult } from '../../types';

export const CodingAgentView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'explain' | 'repo' | 'bugs' | 'diff' | 'terminal'>('explain');

  // Explain State
  const [codeSnippet, setCodeSnippet] = useState(
    `# Sample Python Service\ndef calculate_discount(price, customer_tier, items=[]):\n    # Mutable default argument hazard\n    if customer_tier == 'VIP':\n        return price * 0.8\n    return price * 0.95`
  );
  const [language, setLanguage] = useState('python');
  const [explainResult, setExplainResult] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);

  // Repo State
  const [repoPath, setRepoPath] = useState('.');
  const [repoAnalysis, setRepoAnalysis] = useState<RepoAnalysis | null>(null);
  const [isAnalyzingRepo, setIsAnalyzingRepo] = useState(false);

  // Bug Detect State
  const [bugIssues, setBugIssues] = useState<BugItem[]>([]);
  const [isDetectingBugs, setIsDetectingBugs] = useState(false);

  // Diff State
  const [originalCode, setOriginalCode] = useState(
    `def process_data(data=[]):\n    # Bug: mutable default\n    data.append(1)\n    return data`
  );
  const [modifiedCode, setModifiedCode] = useState(
    `def process_data(data=None):\n    # Fixed: safe default initialization\n    if data is None:\n        data = []\n    data.append(1)\n    return data`
  );
  const [diffResult, setDiffResult] = useState<any | null>(null);

  // Command Runner State
  const [commandStr, setCommandStr] = useState('python --version');
  const [commandCwd, setCommandCwd] = useState('.');
  const [commandOutput, setCommandOutput] = useState<CommandResult | null>(null);
  const [isExecutingCmd, setIsExecutingCmd] = useState(false);

  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingCommand, setPendingCommand] = useState<string | null>(null);

  // Explain Handler
  const handleExplain = async () => {
    if (!codeSnippet.trim() || isExplaining) return;
    setIsExplaining(true);
    try {
      const res = await api.explainCode(codeSnippet, language);
      setExplainResult(res.explanation);
    } catch (e: any) {
      setExplainResult(`Error: ${e.message}`);
    } finally {
      setIsExplaining(false);
    }
  };

  // Repo Analysis Handler
  const handleAnalyzeRepo = async () => {
    setIsAnalyzingRepo(true);
    try {
      const res = await api.analyzeRepo(repoPath);
      setRepoAnalysis(res);
    } catch (e: any) {
      alert(`Analysis failed: ${e.message}`);
    } finally {
      setIsAnalyzingRepo(false);
    }
  };

  // Bug Detect Handler
  const handleDetectBugs = async () => {
    setIsDetectingBugs(true);
    try {
      const res = await api.detectBugs(codeSnippet, language);
      setBugIssues(res.issues);
    } catch (e: any) {
      alert(`Bug detection failed: ${e.message}`);
    } finally {
      setIsDetectingBugs(false);
    }
  };

  // Diff Handler
  const handleGenerateDiff = async () => {
    try {
      const res = await api.generateDiff(originalCode, modifiedCode, 'service.py');
      setDiffResult(res);
    } catch (e: any) {
      alert(`Diff generation failed: ${e.message}`);
    }
  };

  // Command Execution Handler
  const handleExecuteCommand = async (confirmed: boolean = false) => {
    if (!commandStr.trim() || isExecutingCmd) return;
    setIsExecutingCmd(true);
    try {
      const res = await api.executeCommand(commandStr, commandCwd, confirmed);
      setCommandOutput(res);
      if (res.requires_confirmation) {
        setPendingCommand(commandStr);
        setShowConfirmModal(true);
      }
    } catch (e: any) {
      setCommandOutput({
        command: commandStr,
        status: 'Failed',
        stdout: '',
        stderr: e.message,
        execution_time_ms: 0,
        requires_confirmation: false,
      });
    } finally {
      setIsExecutingCmd(false);
    }
  };

  const handleConfirmAction = async () => {
    setShowConfirmModal(false);
    if (pendingCommand) {
      await handleExecuteCommand(true);
      setPendingCommand(null);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-4 mb-6">
        {[
          { id: 'explain', label: 'Code Intelligence', icon: Code },
          { id: 'repo', label: 'Repository Analysis', icon: FolderTree },
          { id: 'bugs', label: 'Bug Detection', icon: Bug },
          { id: 'diff', label: 'Patch Review', icon: GitPullRequest },
          { id: 'terminal', label: 'Sandboxed Runner', icon: Terminal },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Code Explanation */}
      {activeTab === 'explain' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
          <div className="flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Source Code</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs rounded-lg px-2.5 py-1 text-slate-200 outline-none"
              >
                <option value="python">Python</option>
                <option value="typescript">TypeScript</option>
                <option value="javascript">JavaScript</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
                <option value="sql">SQL</option>
              </select>
            </div>
            <textarea
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              rows={14}
              className="w-full flex-1 bg-slate-900 border border-slate-800 font-mono text-xs rounded-2xl p-4 text-emerald-300 outline-none focus:border-emerald-500/80 resize-none shadow-inner"
            />
            <button
              onClick={handleExplain}
              disabled={isExplaining}
              className="py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2"
            >
              {isExplaining ? <RotateCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Explain Architecture & Complexity</span>
            </button>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 overflow-y-auto max-h-[550px]">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Architectural Analysis
            </h4>
            {explainResult ? (
              <div className="text-xs leading-relaxed text-slate-200 whitespace-pre-wrap font-sans">
                {explainResult}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">Click Explain to review algorithmic logic.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Repo Analysis */}
      {activeTab === 'repo' && (
        <div className="space-y-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={repoPath}
              onChange={(e) => setRepoPath(e.target.value)}
              placeholder="Repository directory path (e.g. . or ./backend)"
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
            />
            <button
              onClick={handleAnalyzeRepo}
              disabled={isAnalyzingRepo}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2"
            >
              {isAnalyzingRepo ? <RotateCw className="w-4 h-4 animate-spin" /> : <FolderTree className="w-4 h-4" />}
              <span>Scan Repository</span>
            </button>
          </div>

          {repoAnalysis && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Total Files</p>
                  <p className="text-xl font-bold text-white mt-1">{repoAnalysis.total_files}</p>
                </div>
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Frameworks</p>
                  <p className="text-sm font-semibold text-emerald-400 mt-1">
                    {repoAnalysis.frameworks.join(', ') || 'Standard'}
                  </p>
                </div>
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Manifests</p>
                  <p className="text-xs font-semibold text-slate-300 mt-1">
                    {repoAnalysis.manifests.join(', ') || 'None'}
                  </p>
                </div>
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Entry Points</p>
                  <p className="text-xs font-semibold text-slate-300 mt-1">
                    {repoAnalysis.entry_points.join(', ') || 'Auto'}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
                <p className="text-xs text-slate-300 font-medium">{repoAnalysis.architecture_summary}</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Project File Tree (First 100 Files)
                </h4>
                <div className="max-h-72 overflow-y-auto space-y-1 font-mono text-xs text-slate-300">
                  {repoAnalysis.files.map((f, i) => (
                    <div key={i} className="flex justify-between hover:bg-slate-800/60 px-2 py-1 rounded">
                      <span>{f.path}</span>
                      <span className="text-slate-500">{f.language}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Bug Detector */}
      {activeTab === 'bugs' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-400">
              Run AST syntax checking, resource leak analysis, and security vulnerability heuristics.
            </p>
            <button
              onClick={handleDetectBugs}
              disabled={isDetectingBugs}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2"
            >
              {isDetectingBugs ? <RotateCw className="w-4 h-4 animate-spin" /> : <Bug className="w-4 h-4" />}
              <span>Inspect Code for Bugs</span>
            </button>
          </div>

          <div className="space-y-3">
            {bugIssues.map((issue, idx) => {
              const badgeColors: Record<string, string> = {
                Confirmed: 'bg-red-500/20 text-red-400 border-red-500/40',
                Likely: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
                Potential: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
                'Verification Needed': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
              };

              return (
                <div key={idx} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                        badgeColors[issue.type] || 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {issue.type}
                    </span>
                    {issue.line_number && (
                      <span className="text-xs font-mono text-slate-500">Line {issue.line_number}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 font-semibold">{issue.message}</p>
                  {issue.suggested_fix && (
                    <div className="p-2.5 bg-slate-950/80 rounded-xl text-xs text-emerald-400 font-mono">
                      💡 Fix: {issue.suggested_fix}
                    </div>
                  )}
                </div>
              );
            })}
            {bugIssues.length === 0 && !isDetectingBugs && (
              <p className="text-xs text-slate-500 italic text-center py-10">No bugs detected in code snippet.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Patch Review */}
      {activeTab === 'diff' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-400">
              Interactive unified diff viewer with addition/deletion highlighting.
            </p>
            <button
              onClick={handleGenerateDiff}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2"
            >
              <GitPullRequest className="w-4 h-4" />
              <span>Generate Unified Diff</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Original Code</label>
              <textarea
                value={originalCode}
                onChange={(e) => setOriginalCode(e.target.value)}
                rows={6}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-300 mt-1 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Proposed Patch</label>
              <textarea
                value={modifiedCode}
                onChange={(e) => setModifiedCode(e.target.value)}
                rows={6}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-300 mt-1 outline-none"
              />
            </div>
          </div>

          {diffResult && (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                <span className="text-slate-400 font-bold">{diffResult.file_path}</span>
                <div className="flex gap-3 text-[11px]">
                  <span className="text-emerald-400">+{diffResult.additions} lines</span>
                  <span className="text-red-400">-{diffResult.deletions} lines</span>
                </div>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {diffResult.diff.split('\n').map((line: string, i: number) => {
                  let color = 'text-slate-400';
                  if (line.startsWith('+') && !line.startsWith('+++')) color = 'text-emerald-400 bg-emerald-950/20';
                  if (line.startsWith('-') && !line.startsWith('---')) color = 'text-red-400 bg-red-950/20';
                  return <div key={i} className={`${color} px-1 rounded`}>{line}</div>;
                })}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Sandboxed Command Runner */}
      {activeTab === 'terminal' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Terminal className="w-4 h-4" />
              <span>Allowlisted Execution Terminal</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Execute approved developer tools (npm, pytest, python, git, flake8). Commands with system-altering
              side effects require explicit approval before execution.
            </p>
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={commandStr}
              onChange={(e) => setCommandStr(e.target.value)}
              placeholder="Command (e.g. pytest tests/ or python --version)"
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 font-mono text-xs text-slate-100 outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => handleExecuteCommand(false)}
              disabled={isExecutingCmd}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2"
            >
              {isExecutingCmd ? <RotateCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Run in Sandbox</span>
            </button>
          </div>

          {commandOutput && (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-800 pb-2">
                <span>Status: <strong className="text-slate-200">{commandOutput.status}</strong></span>
                <span>Duration: {commandOutput.execution_time_ms} ms</span>
              </div>
              {commandOutput.stdout && (
                <div className="text-emerald-400 whitespace-pre-wrap">{commandOutput.stdout}</div>
              )}
              {commandOutput.stderr && (
                <div className="text-amber-400 whitespace-pre-wrap">{commandOutput.stderr}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Consequential Action Approval Modal */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        title="Approve State-Altering Command"
        description="This command alters files, builds packages, or executes state changes within your workspace."
        details={{ command: pendingCommand, directory: commandCwd }}
        riskLevel="Consequential"
        onConfirm={handleConfirmAction}
        onCancel={() => setShowConfirmModal(false)}
      />
    </div>
  );
};
