import React, { useState } from 'react';
import { 
  Activity as ActivityIcon, 
  ShieldAlert, 
  Mic, 
  Sparkles, 
  Cpu, 
  CheckCircle2, 
  AlertTriangle,
  Clock,
  Terminal,
  Trash2
} from 'lucide-react';
import { ActivityLog, ChatMessage } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface ActivityScreenProps {
  logs: ActivityLog[];
  messages: ChatMessage[];
  onClearLogs: () => void;
}

export const ActivityScreen: React.FC<ActivityScreenProps> = ({
  logs,
  messages,
  onClearLogs,
}) => {
  const [activeTab, setActiveTab] = useState<'logs' | 'transcripts'>('logs');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredLogs = logs.filter(l => {
    if (selectedCategory !== 'all' && l.category !== selectedCategory) return false;
    return true;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'security': return ShieldAlert;
      case 'voice': return Mic;
      case 'automation': return Sparkles;
      case 'system': return Cpu;
      default: return ActivityIcon;
    }
  };

  return (
    <div id="activity-telemetry-screen" className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[var(--theme-primary)]/80 uppercase mb-1">
            <span className="w-6 h-[1px] bg-[var(--theme-primary)]" />
            <span>SECURITY & TELEMETRY STREAM</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-sans uppercase">
            ACTIVITY AUDIT
          </h1>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-xl bg-[#081527] border border-[var(--theme-border)] flex items-center">
            <button
              onClick={() => {
                hudAudio.playBeep(800, 0.04);
                setActiveTab('logs');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-mono tracking-wider uppercase transition-colors ${
                activeTab === 'logs'
                  ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_10px_var(--theme-primary)]'
                  : 'text-[#8fa7c9] hover:text-white'
              }`}
            >
              System Events ({logs.length})
            </button>
            <button
              onClick={() => {
                hudAudio.playBeep(900, 0.04);
                setActiveTab('transcripts');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-mono tracking-wider uppercase transition-colors ${
                activeTab === 'transcripts'
                  ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_10px_var(--theme-primary)]'
                  : 'text-[#8fa7c9] hover:text-white'
              }`}
            >
              Vocal Transcripts ({messages.length})
            </button>
          </div>

          <button
            onClick={() => {
              hudAudio.playBeep(450, 0.06);
              onClearLogs();
            }}
            title="Purge logs"
            className="p-2.5 rounded-xl border border-[var(--theme-border)] text-[#7e96b8] hover:text-red-400 hover:border-red-400/50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Pills (for logs view) */}
      {activeTab === 'logs' && (
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 no-scrollbar">
          {['all', 'security', 'voice', 'automation', 'system', 'device'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1 rounded-full text-xs font-mono tracking-wider uppercase transition-colors ${
                selectedCategory === cat
                  ? 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] text-[var(--theme-primary)] font-bold'
                  : 'bg-[#081527] text-[#7e96b8] border border-[var(--theme-border)]/60 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Log Feed */}
      {activeTab === 'logs' ? (
        <div className="space-y-3 font-mono">
          {filteredLogs.map((log) => {
            const Icon = getCategoryIcon(log.category);
            return (
              <div
                key={log.id}
                className="hud-panel p-4 rounded-xl border border-[var(--theme-border)] bg-[#071424]/85 hover:border-[var(--theme-primary)]/60 transition-all flex items-start gap-4"
              >
                <div className={`p-2 rounded-lg shrink-0 ${
                  log.level === 'critical' 
                    ? 'bg-red-500/20 text-red-400 border border-red-500/40' 
                    : log.level === 'warning' 
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' 
                    : 'bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] border border-[var(--theme-primary)]/30'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white uppercase tracking-wider">
                      [{log.category}] {log.message}
                    </span>
                    <span className="text-[#5c7291] text-[11px] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {log.timestamp}
                    </span>
                  </div>
                  {log.details && (
                    <p className="text-xs text-[#8ea4c4] mt-1 leading-relaxed">
                      {log.details}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Vocal Transcripts / Conversation History */
        <div className="space-y-4 font-mono">
          {messages.length === 0 ? (
            <div className="text-center py-12 text-[#5c7291]">
              No voice or text interactions logged in this session.
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`hud-panel p-4 rounded-xl border max-w-2xl ${
                  msg.sender === 'user'
                    ? 'ml-auto bg-[#09182b]/90 border-[var(--theme-border)] text-right'
                    : 'mr-auto bg-[#071424]/90 border-[var(--theme-primary)]/40 text-left'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-[#5c7291] mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[var(--theme-primary)]">
                    {msg.sender === 'user' ? 'USER AUTH: TONY STARK' : 'J.A.R.V.I.S. CORE'}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <p className="text-sm text-white leading-relaxed font-sans font-medium">
                  {msg.text}
                </p>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
};
