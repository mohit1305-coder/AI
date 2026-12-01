import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  RotateCw,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  ListOrdered,
  FileText
} from 'lucide-react';
import { api } from '../../services/api';
import { ResearchReport } from '../../types';

export const ResearchView: React.FC = () => {
  const [topic, setTopic] = useState('Predictive Maintenance using Machine Learning in Industrial IoT');
  const [style, setStyle] = useState('APA');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    '1. Understand Topic & Objectives',
    '2. Formulate Research Questions',
    '3. Scholarly Web Retrieval',
    '4. Evidence Extraction & Verification',
    '5. Summarize Literature Findings',
    '6. Gap Analysis & Methodology',
    '7. Synthesize Section Outlines',
    '8. Draft Grounded Arguments',
    '9. Format Citations (APA/IEEE)',
    '10. Cross-Check References',
    '11. Final Academic Polish',
    '12. Publication-Ready Output',
  ];

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || isSynthesizing) return;

    setIsSynthesizing(true);
    setCurrentStep(1);

    // Simulate animated step progression
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev < 11 ? prev + 1 : prev));
    }, 900);

    try {
      const res = await api.createResearch(topic, style);
      setReport(res);
      setCurrentStep(12);
    } catch (err: any) {
      alert(`Research synthesis failed: ${err.message}`);
    } finally {
      clearInterval(interval);
      setIsSynthesizing(false);
    }
  };

  const handleExport = async (format: string) => {
    if (!report) return;
    try {
      const data = await api.exportResearch(report.id, format);
      const blob = new Blob([data.content], { type: data.mime_type });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
    } catch (err: any) {
      alert(`Export failed: ${err.message}`);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <span>Academic Research Assistant</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            12-step scholarly literature review generator with verified citations and anti-hallucination guarantees.
          </p>
        </div>

        {report && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('markdown')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Markdown</span>
            </button>
            <button
              onClick={() => handleExport('bibtex')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>BibTeX</span>
            </button>
            <button
              onClick={() => handleExport('html')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Research Setup Form */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleRunResearch} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Research Topic or Hypothesis
              </label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                rows={3}
                placeholder="Enter scientific or technical research inquiry..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Citation Formatting Standard
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['APA', 'IEEE', 'Harvard'].map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStyle(st)}
                    className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                      style === st
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {st} Style
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSynthesizing || !topic.trim()}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              {isSynthesizing ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Execute 12-Step Literature Review</span>
            </button>
          </form>

          {/* 12-Step Visual Pipeline */}
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Academic Pipeline Execution
            </h4>
            <div className="space-y-1.5">
              {steps.map((st, idx) => {
                const isDone = currentStep > idx;
                const isCurrent = currentStep === idx + 1;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2.5 text-xs py-1 px-2 rounded-lg transition-colors ${
                      isCurrent
                        ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                        : isDone
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : isCurrent ? (
                      <RotateCw className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-700 shrink-0" />
                    )}
                    <span className="truncate">{st}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Paper Viewer */}
        <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 rounded-3xl p-6 overflow-y-auto max-h-[700px]">
          {report ? (
            <div className="space-y-6 animate-fade-in">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {report.status} • {style} Standard
                </span>
                <h2 className="text-xl font-bold text-white mt-2">{report.title}</h2>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                {report.content_markdown}
              </div>

              {/* Verified Bibliography Links */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Verified Evidence Sources ({report.references_json.length})
                </h4>
                <div className="space-y-2">
                  {report.references_json.map((ref, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-200">[{idx + 1}] {ref.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{ref.authors} ({ref.publication_year})</p>
                      </div>
                      {ref.url && (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 p-1 shrink-0"
                          title="Open Verified Source"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-16">
              <FileText className="w-16 h-16 stroke-1 text-slate-700 mb-3" />
              <p className="text-sm font-semibold text-slate-400">Literature Review Desk</p>
              <p className="text-xs text-slate-600 max-w-xs mt-1">
                Enter your research question on the left to initiate scholarly web retrieval and evidence-backed drafting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
