import React from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  details?: Record<string, any>;
  riskLevel?: 'Safe' | 'Consequential';
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  description,
  details,
  riskLevel = 'Consequential',
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl shadow-amber-500/10">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white">{title}</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                {riskLevel} Action
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">{description}</p>
          </div>
        </div>

        {/* Detailed Parameters / Review Preview */}
        {details && Object.keys(details).length > 0 && (
          <div className="mt-4 p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1.5 font-mono overflow-x-auto max-h-48">
            {Object.entries(details).map(([key, val]) => (
              <div key={key} className="flex gap-2">
                <span className="text-slate-400 font-semibold">{key}:</span>
                <span className="text-emerald-400 break-all">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Controls */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <XCircle className="w-4 h-4" />
            <span>Deny & Cancel</span>
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 transition-all duration-150"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isLoading ? 'Executing...' : 'Approve & Execute'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
