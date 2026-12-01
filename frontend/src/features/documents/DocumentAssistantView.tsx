import React, { useState, useEffect } from 'react';
import {
  FileText,
  UploadCloud,
  Trash2,
  HelpCircle,
  RotateCw,
  Send,
  CheckCircle,
  FileCode,
  BookOpen
} from 'lucide-react';
import { api } from '../../services/api';
import { UploadedDocument } from '../../types';

export const DocumentAssistantView: React.FC = () => {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [qaResult, setQaResult] = useState<{ answer: string; sources: any[] } | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const docs = await api.listDocuments();
      setDocuments(docs);
      if (docs.length > 0 && selectedDocIds.length === 0) {
        setSelectedDocIds([docs[0].id]);
      }
    } catch (e: any) {
      console.error('Failed to load documents', e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const doc = await api.uploadDocument(file);
      setDocuments((prev) => [doc, ...prev]);
      setSelectedDocIds((prev) => [...prev, doc.id]);
    } catch (err: any) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setSelectedDocIds((prev) => prev.filter((docId) => docId !== id));
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const toggleDocSelection = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || selectedDocIds.length === 0 || isAsking) return;

    setIsAsking(true);
    try {
      const res = await api.askDocument(selectedDocIds, question);
      setQaResult(res);
    } catch (err: any) {
      alert(`Query failed: ${err.message}`);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <span>Document Intelligence & Grounded Q&A</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ingest PDFs, Word documents, text, code, or datasets. Ask grounded questions with exact source citations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Document Ingestion & Library */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upload Dropzone */}
          <div className="p-6 bg-slate-900 border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-3xl text-center transition-colors">
            <UploadCloud className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-200">Upload PDF, DOCX, TXT, MD, CSV, JSON</p>
            <p className="text-[11px] text-slate-500 mt-1 mb-3">Maximum file size: 50 MB</p>
            <label className="inline-block py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-md transition-all">
              {isUploading ? 'Chunking Document...' : 'Browse Local Files'}
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,.json,.csv,.py,.ts,.js,.html"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>
          </div>

          {/* Uploaded Documents List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Document Library ({documents.length})
              </h4>
              <span className="text-[10px] text-slate-500">
                {selectedDocIds.length} selected for Q&A
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {documents.map((doc) => {
                const isSelected = selectedDocIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    onClick={() => toggleDocSelection(doc.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/80 text-white shadow-sm'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <FileCode className={`w-5 h-5 ${isSelected ? 'text-emerald-400' : 'text-slate-500'}`} />
                      <div className="truncate">
                        <p className="text-xs font-semibold text-slate-200 truncate">{doc.file_name}</p>
                        <p className="text-[10px] text-slate-500">
                          {doc.chunk_count} chunk(s) • {Math.round(doc.file_size / 1024)} KB • {doc.file_type.toUpperCase()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(doc.id);
                      }}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                      title="Delete Document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
              {documents.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-6">No documents uploaded yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Grounded Q&A Interface */}
        <div className="lg:col-span-7 flex flex-col bg-slate-900/40 border border-slate-800 rounded-3xl p-6 min-h-[500px]">
          <form onSubmit={handleAskQuestion} className="flex gap-2 mb-6">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question grounded in the selected documents..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 shadow-inner"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim() || selectedDocIds.length === 0}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 shrink-0"
            >
              {isAsking ? <RotateCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Query</span>
            </button>
          </form>

          {/* Results Area */}
          <div className="flex-1 overflow-y-auto space-y-6">
            {qaResult ? (
              <div className="space-y-6 animate-fade-in">
                <div className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                    Grounded Answer
                  </h4>
                  <div className="text-xs leading-relaxed text-slate-200 whitespace-pre-wrap font-sans">
                    {qaResult.answer}
                  </div>
                </div>

                {/* Grounding Snippets */}
                {qaResult.sources && qaResult.sources.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                      Retrieved Evidence Passages
                    </h4>
                    <div className="space-y-2">
                      {qaResult.sources.map((src, idx) => (
                        <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs">
                          <span className="font-bold text-emerald-400">
                            Source {src.source_index} (Page {src.page_number}):
                          </span>
                          <p className="text-slate-300 mt-1 italic font-mono text-[11px]">{src.snippet}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-16">
                <HelpCircle className="w-16 h-16 stroke-1 text-slate-700 mb-3" />
                <p className="text-sm font-semibold text-slate-400">Document Question Desk</p>
                <p className="text-xs text-slate-600 max-w-xs mt-1">
                  Select one or more documents from your library and ask any specific query.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
