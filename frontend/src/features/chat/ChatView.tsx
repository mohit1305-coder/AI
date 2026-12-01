import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  User as UserIcon,
  Copy,
  Check,
  RotateCw,
  Trash2,
  Edit2,
  Paperclip,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api';
import { Conversation, Message } from '../../types';

interface ChatViewProps {
  selectedModel: string;
}

export const ChatView: React.FC<ChatViewProps> = ({ selectedModel }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  useEffect(() => {
    loadConversations();
  }, []);

  // When active conversation changes, fetch its messages
  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    } else {
      setMessages([]);
    }
  }, [activeConvId]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const loadConversations = async () => {
    try {
      const list = await api.listConversations();
      setConversations(list);
      if (list.length > 0 && !activeConvId) {
        setActiveConvId(list[0].id);
      }
    } catch (e: any) {
      console.error('Failed to load conversations', e);
    }
  };

  const loadMessages = async (id: string) => {
    try {
      const conv = await api.getConversation(id);
      setMessages(conv.messages || []);
    } catch (e: any) {
      setErrorBanner(e.message);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanText = inputMessage.trim();
    if (!cleanText || isLoading) return;

    setErrorBanner(null);
    setInputMessage('');

    // Optimistically show user message
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: cleanText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const res = await api.sendChat({
        message: cleanText,
        conversation_id: activeConvId || undefined,
        model: selectedModel,
      });

      if (!activeConvId) {
        setActiveConvId(res.conversation_id);
        await loadConversations();
      }

      setMessages((prev) => [...prev, res.message]);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to send message.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
      }
    } catch (err: any) {
      setErrorBanner(err.message);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Conversation History Drawer */}
      <div className="w-64 border-r border-slate-800 bg-slate-900/40 p-3 hidden md:flex flex-col justify-between">
        <div className="space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 px-2 py-1">
            Recent Conversations
          </p>
          {conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveConvId(c.id)}
              className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                activeConvId === c.id
                  ? 'bg-slate-800 text-emerald-400 border border-slate-700/60'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <span className="truncate pr-2">{c.title}</span>
              <button
                onClick={(e) => handleDeleteConversation(c.id, e)}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-opacity"
                title="Delete Conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {conversations.length === 0 && (
            <p className="text-xs text-slate-500 px-2 py-4 italic">No previous chats</p>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-slate-950">
        {/* Error Notification Banner */}
        {errorBanner && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{errorBanner}</span>
            <button onClick={() => setErrorBanner(null)} className="text-slate-400 hover:text-white">✕</button>
          </div>
        )}

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && !isLoading && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto p-6 text-slate-400">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Welcome to NOVA AI</h3>
              <p className="text-sm leading-relaxed text-slate-400 mb-6">
                Your high-performance personal AI companion. Ask anything, draft research,
                inspect code, transform artwork, or automate complex desktop tasks.
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 w-full text-left">
                <button
                  onClick={() => setInputMessage('Explain how transformer attention works with code examples.')}
                  className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:border-emerald-500/40 transition-colors"
                >
                  💡 "Explain transformer attention with code"
                </button>
                <button
                  onClick={() => setInputMessage('Propose an optimal microservices architecture for a fintech app.')}
                  className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:border-emerald-500/40 transition-colors"
                >
                  🏗️ "Architecture for fintech app"
                </button>
              </div>
            </div>
          )}

          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`flex gap-4 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-slate-700 text-slate-200'
                      : 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  }`}
                >
                  {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`flex-1 rounded-2xl p-4 text-sm leading-relaxed relative group ${
                    isUser
                      ? 'bg-emerald-600/90 text-white shadow-md'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 shadow-sm'
                  }`}
                >
                  <div className="whitespace-pre-wrap font-sans">{m.content}</div>

                  {!isUser && (
                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{m.model || selectedModel}</span>
                      <button
                        onClick={() => copyToClipboard(m.content, m.id)}
                        className="flex items-center gap-1 hover:text-slate-300 transition-colors"
                        title="Copy Response"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-4 max-w-3xl mr-auto animate-pulse">
              <div className="w-8 h-8 rounded-xl bg-emerald-600/50 flex items-center justify-center text-white shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-sm text-slate-400 flex items-center gap-2">
                <RotateCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>NOVA is reasoning and formulating response...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 backdrop-blur-sm">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex items-end gap-3">
            <div className="flex-1 bg-slate-900 border border-slate-700/80 focus-within:border-emerald-500/80 rounded-2xl p-2.5 shadow-inner transition-colors flex items-center gap-2">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask NOVA anything... (Shift+Enter for newline)"
                rows={1}
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none resize-none px-2 py-1 max-h-32"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !inputMessage.trim()}
              className="p-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl shadow-md shadow-emerald-600/20 transition-all duration-150 shrink-0"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
