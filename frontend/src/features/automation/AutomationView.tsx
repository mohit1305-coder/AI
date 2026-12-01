import React, { useState, useEffect } from 'react';
import {
  Zap,
  ShieldAlert,
  ShieldCheck,
  Play,
  RotateCw,
  Mail,
  MessageCircle,
  Folder,
  Globe,
  Search,
  ExternalLink,
  History
} from 'lucide-react';
import { api } from '../../services/api';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { AutomationAction } from '../../types';

export const AutomationView: React.FC = () => {
  const [actions, setActions] = useState<AutomationAction[]>([]);
  const [selectedAction, setSelectedAction] = useState<string>('open_website');
  const [params, setParams] = useState<Record<string, string>>({
    url: 'https://github.com',
  });
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingActionRecord, setPendingActionRecord] = useState<any | null>(null);

  useEffect(() => {
    loadActions();
    loadAudit();
  }, []);

  const loadActions = async () => {
    try {
      const list = await api.listAutomationActions();
      setActions(list);
    } catch (e: any) {
      console.error('Failed to load actions', e);
    }
  };

  const loadAudit = async () => {
    try {
      const logs = await api.getAutomationAudit();
      setAuditLogs(logs);
    } catch (e: any) {
      console.error('Failed to load audit logs', e);
    }
  };

  const handleSelectAction = (name: string) => {
    setSelectedAction(name);
    setExecutionResult(null);
    if (name === 'open_website') {
      setParams({ url: 'https://arxiv.org' });
    } else if (name === 'launch_approved_app') {
      setParams({ app_name: 'notepad' });
    } else if (name === 'open_project_folder') {
      setParams({ folder_path: '.' });
    } else if (name === 'search_local_files') {
      setParams({ keyword: 'config' });
    } else if (name === 'prepare_draft_email') {
      setParams({
        recipient: 'team@example.com',
        subject: 'NOVA AI Sprint Review',
        body: 'Hello Team,\n\nPlease review the latest autonomous coding deployment.',
      });
    } else if (name === 'prepare_whatsapp_message') {
      setParams({
        phone: '1234567890',
        message: 'Hello from NOVA AI! Your research paper draft is completed.',
      });
    }
  };

  const handleExecute = async (confirmed: boolean = false) => {
    setIsExecuting(true);
    try {
      const res = await api.executeAutomation(selectedAction, params, confirmed);
      setExecutionResult(res);

      if (res.status === 'Waiting for Approval') {
        setPendingActionRecord(res);
        setShowConfirmModal(true);
      } else {
        await loadAudit();
      }
    } catch (err: any) {
      alert(`Action execution failed: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleConfirmAction = async () => {
    setShowConfirmModal(false);
    if (pendingActionRecord) {
      try {
        const res = await api.confirmAutomation(pendingActionRecord.action_id, true);
        setExecutionResult(res);
        await loadAudit();
      } catch (err: any) {
        alert(`Approval confirmation failed: ${err.message}`);
      }
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            <span>Controlled Computer Automation</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Safe desktop orchestration with strict allowlist boundaries and mandatory 2-step approval for consequential actions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Action Catalog */}
        <div className="lg:col-span-5 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Approved Action Registry
          </h4>
          <div className="space-y-2">
            {actions.map((act) => {
              const isSelected = selectedAction === act.action_name;
              const isConsequential = act.risk_level === 'Consequential';

              return (
                <div
                  key={act.action_name}
                  onClick={() => handleSelectAction(act.action_name)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-emerald-500/80 shadow-md'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-200">{act.action_name}</span>
                    <span
                      className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                        isConsequential
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      }`}
                    >
                      {act.risk_level}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{act.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Parameters & Runner */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Configure & Dispatch: <span className="text-emerald-400">{selectedAction}</span>
            </h4>

            {/* Dynamic Parameter Inputs */}
            <div className="space-y-3">
              {Object.keys(params).map((key) => (
                <div key={key}>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">{key}</label>
                  {key === 'body' || key === 'message' ? (
                    <textarea
                      value={params[key]}
                      onChange={(e) => setParams({ ...params, [key]: e.target.value })}
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 outline-none focus:border-emerald-500"
                    />
                  ) : (
                    <input
                      type="text"
                      value={params[key]}
                      onChange={(e) => setParams({ ...params, [key]: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                    />
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => handleExecute(false)}
              disabled={isExecuting}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2"
            >
              {isExecuting ? <RotateCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Execute Action</span>
            </button>
          </div>

          {/* Execution Result */}
          {executionResult && (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                <span>Status: <strong className="text-emerald-400">{executionResult.status}</strong></span>
              </div>
              <pre className="text-slate-300 whitespace-pre-wrap">
                {JSON.stringify(executionResult.result || executionResult, null, 2)}
              </pre>
            </div>
          )}

          {/* Security Audit Log */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              <span>Automation Safety Audit Trail</span>
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto font-mono text-[11px]">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-2 bg-slate-950/60 rounded-lg flex items-center justify-between">
                  <span className="text-emerald-400">{log.action_type}</span>
                  <span className="text-slate-500">{new Date(log.created_at).toLocaleTimeString()}</span>
                </div>
              ))}
              {auditLogs.length === 0 && (
                <p className="text-slate-500 italic text-center py-2">No actions recorded in audit log.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        title="Approve Consequential Automation Action"
        description="This action communicates outside your computer or prepares external messaging."
        details={pendingActionRecord?.parameters}
        riskLevel="Consequential"
        onConfirm={handleConfirmAction}
        onCancel={() => setShowConfirmModal(false)}
      />
    </div>
  );
};
