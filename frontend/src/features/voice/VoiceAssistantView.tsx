import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Square,
  Send,
  RotateCw,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api';

export const VoiceAssistantView: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize Web Speech Recognition if available
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let currentText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript;
        }
        setTranscript(currentText);
      };

      recognition.onerror = (event: any) => {
        setErrorMsg(`Speech recognition error: ${event.error}`);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleRecording = () => {
    setErrorMsg(null);
    if (!recognitionRef.current) {
      setErrorMsg('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      setTranscript('');
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (e: any) {
        setErrorMsg(`Microphone error: ${e.message}`);
      }
    }
  };

  const handleSendPrompt = async () => {
    if (!transcript.trim() || isProcessing) return;

    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const res = await api.sendChat({ message: transcript });
      const reply = res.message.content;
      setAiResponse(reply);
      speakText(reply);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-slate-950 p-6 overflow-y-auto">
      <div className="max-w-xl w-full flex flex-col items-center text-center space-y-6">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center justify-center gap-2">
            <Mic className="w-6 h-6 text-emerald-400" />
            <span>NOVA Voice Assistant</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Speak naturally to your assistant. Review and edit the recognized transcription before processing.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 w-full rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{errorMsg}</span>
          </div>
        )}

        {/* Animated Microphone Sphere */}
        <div className="relative my-4">
          {isRecording && (
            <div className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping" />
          )}
          <button
            onClick={toggleRecording}
            className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
              isRecording
                ? 'bg-red-500 text-white shadow-red-500/30 scale-105'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/30'
            }`}
          >
            {isRecording ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
          </button>
        </div>

        <p className="text-xs font-semibold text-slate-400">
          {isRecording ? 'Listening... Tap to finish' : 'Tap to start speaking'}
        </p>

        {/* Live Editable Transcript */}
        <div className="w-full text-left space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Recognized Speech (Editable)
          </label>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your recognized words will appear here. You can also edit them directly..."
            rows={3}
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs text-slate-100 outline-none focus:border-emerald-500 shadow-inner resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={handleSendPrompt}
              disabled={isProcessing || !transcript.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
            >
              {isProcessing ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Ask NOVA</span>
            </button>
          </div>
        </div>

        {/* Spoken Response Player */}
        {aiResponse && (
          <div className="w-full p-5 bg-slate-900/60 border border-slate-800 rounded-3xl text-left space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Voice Output
              </span>
              <div className="flex gap-2">
                {isSpeaking ? (
                  <button
                    onClick={stopSpeaking}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-red-400 rounded-lg text-xs flex items-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    onClick={() => speakText(aiResponse)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-xs flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed max-h-48 overflow-y-auto">
              {aiResponse}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
