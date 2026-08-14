import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Send, 
  Sparkles, 
  Terminal,
  Activity,
  Zap,
  Globe,
  CircleDot,
  Compass,
  AlertTriangle,
  Check,
  X,
  MessageSquare,
  Bot,
  User
} from 'lucide-react';
import { Device, SystemConfig, ChatMessage } from '../types';
import { hudAudio } from '../utils/audioSynth';
import { EdithDottedSphere } from './EdithDottedSphere';
import { useEdithAgent } from '../context/EdithAgentContext';

interface JarvisCoreHUDProps {
  devices: Device[];
  onToggleDevice: (deviceId: string) => void;
  systemConfig: SystemConfig;
  onExecutePrompt: (prompt: string) => Promise<string>;
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
}

export const JarvisCoreHUD: React.FC<JarvisCoreHUDProps> = ({
  devices,
  systemConfig,
  messages,
}) => {
  const { 
    sphereState, 
    isListening, 
    activeSpeechText, 
    startListening, 
    stopListening,
    handleExecutePrompt, 
    systemConfig: globalConfig,
    pendingConfirmation,
    confirmPendingAction,
    cancelPendingAction,
    messages: contextMessages,
  } = useEdithAgent();

  const allMessages = messages?.length ? messages : contextMessages;
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [visualCoreMode, setVisualCoreMode] = useState<'edith_sphere' | 'arc_reactor'>('edith_sphere');
  const [isChatExpanded, setIsChatExpanded] = useState(true);

  // Visualizer control states
  const [isMicActive, setIsMicActive] = useState(true);
  const [showConstellations, setShowConstellations] = useState(true);
  const [spikeMultiplier, setSpikeMultiplier] = useState(1.2);
  const [isSimulatingVoice, setIsSimulatingVoice] = useState(false);

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (isChatExpanded && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [allMessages, isChatExpanded]);

  // Network telemetry state
  const [networkBars, setNetworkBars] = useState([35, 60, 25, 85, 50, 95, 78]);
  const [upSpeed, setUpSpeed] = useState('1.2GB/s');
  const [dnSpeed, setDnSpeed] = useState('4.5GB/s');

  useEffect(() => {
    const interval = setInterval(() => {
      setNetworkBars([
        Math.floor(25 + Math.random() * 30),
        Math.floor(45 + Math.random() * 35),
        Math.floor(15 + Math.random() * 30),
        Math.floor(65 + Math.random() * 30),
        Math.floor(40 + Math.random() * 35),
        Math.floor(75 + Math.random() * 25),
        Math.floor(55 + Math.random() * 35),
      ]);
      setUpSpeed(`${(1.1 + Math.random() * 0.3).toFixed(1)}GB/s`);
      setDnSpeed(`${(4.2 + Math.random() * 0.7).toFixed(1)}GB/s`);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const handleSendQuery = async (queryText?: string) => {
    const textToSend = queryText || inputText;
    if (!textToSend.trim() || isProcessing) return;

    setIsProcessing(true);
    setInputText('');

    try {
      await handleExecutePrompt(textToSend);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div id="jarvis-hud-screen" className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden p-4 lg:p-6 gap-6 relative">
      
      {/* Center Left: Core Orb & Voice Interface */}
      <div className="flex-1 flex flex-col items-center justify-between relative min-h-[420px]">
        
        {/* Top Floating Speech / Dialogue & Confirmation HUD */}
        <div className="w-full max-w-xl z-10 transition-all duration-300">
          
          {/* Security Confirmation Alert (Requirement 27) */}
          {pendingConfirmation ? (
            <div className="hud-panel px-5 py-4 rounded-xl border border-amber-500/50 bg-[#160d05]/90 shadow-[0_0_30px_rgba(245,158,11,0.3)] flex items-center justify-between gap-4 backdrop-blur-xl animate-pulse">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-mono font-bold text-amber-400 uppercase block tracking-wider">
                    SECURITY CONFIRMATION REQUIRED
                  </span>
                  <p className="text-sm font-sans text-white font-medium">
                    {pendingConfirmation.prompt}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={cancelPendingAction}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 bg-black/40 text-slate-300 hover:text-white font-mono text-xs font-bold uppercase transition-colors flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>

                <button
                  onClick={confirmPendingAction}
                  className="px-3.5 py-1.5 rounded-lg border border-amber-500 bg-amber-500/20 text-white hover:bg-amber-500/30 font-mono text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(245,158,11,0.4)] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5 text-amber-400" />
                  <span>Confirm</span>
                </button>
              </div>
            </div>
          ) : activeSpeechText ? (
            <div className="hud-panel px-5 py-3.5 rounded-xl border border-[var(--theme-primary)]/30 bg-[#071424]/85 shadow-[0_0_20px_var(--theme-glow)] flex items-start gap-3 backdrop-blur-xl">
              <div className="p-1.5 rounded-lg bg-[var(--theme-primary)]/15 border border-[var(--theme-primary)]/40 text-[var(--theme-primary)] shrink-0 mt-0.5 animate-pulse">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--theme-primary)] tracking-wider mb-1">
                  <span>{globalConfig.assistantName} VOCAL SYNTHESIS</span>
                  <span className="text-[#6d8cb0]">99.8% FIDELITY</span>
                </div>
                <p className="text-sm font-sans text-white leading-relaxed tracking-wide">
                  {activeSpeechText}
                </p>
              </div>
            </div>
          ) : null}

        </div>

        {/* Mode Switcher & Integrated Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2 z-10 my-2 px-3 py-1.5 rounded-2xl bg-[#071424]/80 border border-[var(--theme-border)] backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.5)]">
          <button
            onClick={() => {
              hudAudio.playBeep(950, 0.05);
              setVisualCoreMode('edith_sphere');
            }}
            className={`px-3 py-1 rounded-full text-xs font-mono tracking-wider flex items-center gap-1.5 transition-all ${
              visualCoreMode === 'edith_sphere'
                ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_12px_var(--theme-primary)]'
                : 'bg-[#081527] text-[#8fa7c9] border border-[var(--theme-border)] hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>E.D.I.T.H. SPHERE</span>
          </button>

          <button
            onClick={() => {
              hudAudio.playBeep(850, 0.05);
              setVisualCoreMode('arc_reactor');
            }}
            className={`px-3 py-1 rounded-full text-xs font-mono tracking-wider flex items-center gap-1.5 transition-all ${
              visualCoreMode === 'arc_reactor'
                ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_12px_var(--theme-primary)]'
                : 'bg-[#081527] text-[#8fa7c9] border border-[var(--theme-border)] hover:text-white'
            }`}
          >
            <CircleDot className="w-3.5 h-3.5" />
            <span>ARC REACTOR</span>
          </button>

          <div className="h-4 w-[1px] bg-[var(--theme-border)]/60 mx-1 hidden sm:block" />

          {/* Live Mic Toggle */}
          <button
            onClick={() => {
              const next = !isMicActive;
              hudAudio.playBeep(next ? 980 : 600, 0.04);
              setIsMicActive(next);
            }}
            title={isMicActive ? "Live Mic Stream: ACTIVE" : "Live Mic Stream: OFF"}
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] transition-all flex items-center gap-1.5 border ${
              isMicActive
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.3)] animate-pulse'
                : 'bg-[#081527] border-[var(--theme-border)] text-[#7e96b8] hover:text-white'
            }`}
          >
            <Activity className="w-3 h-3" />
            <span>{isMicActive ? 'LIVE MIC' : 'MIC OFF'}</span>
          </button>

          {/* Mesh Constellation Toggle */}
          <button
            onClick={() => {
              hudAudio.playBeep(750, 0.04);
              setShowConstellations(!showConstellations);
            }}
            title="Toggle Mesh Constellations"
            className={`px-2.5 py-1 rounded-full border font-mono text-[10px] transition-all flex items-center gap-1 ${
              showConstellations
                ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)] text-[var(--theme-primary)]'
                : 'bg-[#081527] border-[var(--theme-border)] text-[#7e96b8] hover:text-white'
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>MESH</span>
          </button>

          {/* Spike Sensitivity Multiplier */}
          <button
            onClick={() => {
              hudAudio.playBeep(920, 0.05);
              setSpikeMultiplier(m => (m >= 2.0 ? 0.8 : +(m + 0.4).toFixed(1)));
            }}
            title={`Spike Sensitivity: ${spikeMultiplier.toFixed(1)}x`}
            className="px-2.5 py-1 rounded-full border border-[var(--theme-border)] bg-[#081527] text-[#9ab1d4] hover:text-white font-mono text-[10px] transition-all flex items-center gap-1"
          >
            <Zap className="w-3 h-3 text-[var(--theme-primary)]" />
            <span>{spikeMultiplier.toFixed(1)}x</span>
          </button>

          {/* Test Voice Pitch Simulation */}
          <button
            onClick={() => {
              hudAudio.playActivation();
              setIsSimulatingVoice(!isSimulatingVoice);
            }}
            title="Test Voice Pitch Simulation"
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] uppercase border transition-all ${
              isSimulatingVoice
                ? 'bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse'
                : 'bg-[#081527] border-[var(--theme-border)] text-[#7e96b8] hover:text-white'
            }`}
          >
            {isSimulatingVoice ? '⏹ STOP' : '▶ TEST'}
          </button>
        </div>

        {/* Core Visualizer */}
        <div className="relative my-auto flex flex-col items-center justify-center w-full">
          {visualCoreMode === 'edith_sphere' ? (
            <EdithDottedSphere
              sphereState={sphereState}
              onToggleListen={isListening ? stopListening : startListening}
              orbIntensity={globalConfig.orbIntensity}
              particleDensity={globalConfig.particleDensity}
              isMicActive={isMicActive}
              showConstellations={showConstellations}
              spikeMultiplier={spikeMultiplier}
              isSimulatingVoice={isSimulatingVoice}
            />
          ) : (
            <div className="relative flex flex-col items-center justify-center">
              <div 
                className="absolute w-[360px] h-[360px] md:w-[440px] md:h-[440px] rounded-full blur-3xl pointer-events-none transition-all duration-700"
                style={{
                  background: `radial-gradient(circle, var(--theme-glow) 0%, rgba(var(--theme-primary-rgb), 0.08) 50%, transparent 70%)`,
                  opacity: globalConfig.orbIntensity / 100,
                }}
              />
              <div className="relative w-[300px] h-[300px] md:w-[360px] md:h-[360px] flex items-center justify-center select-none">
                <div className="absolute inset-0 rounded-full border border-dashed border-[var(--theme-primary)]/20 animate-spin-slow" />
                <div 
                  className="absolute inset-4 rounded-full border-2 border-transparent border-t-[var(--theme-primary)]/60 border-b-[var(--theme-primary)]/40 animate-spin-reverse-slow"
                  style={{ filter: `drop-shadow(0 0 10px var(--theme-primary))` }}
                />
                <div className="w-[180px] h-[180px] md:w-[210px] md:h-[210px] rounded-full bg-[#050b16] border border-[var(--theme-primary)]/50 flex flex-col items-center justify-center relative shadow-[inset_0_0_40px_rgba(0,0,0,0.9),0_0_30px_var(--theme-glow)]">
                  <button
                    id="jarvis-tap-to-speak-btn"
                    onClick={isListening ? stopListening : startListening}
                    disabled={isProcessing}
                    className={`relative w-20 h-20 md:w-24 md:h-24 rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
                      isListening
                        ? 'bg-[var(--theme-primary)] text-[#050b16] scale-110 shadow-[0_0_40px_var(--theme-primary)]'
                        : 'bg-[#081527] text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/20 hover:scale-105 border border-[var(--theme-primary)]/60 shadow-[0_0_20px_var(--theme-glow)]'
                    }`}
                  >
                    <Mic className={`w-8 h-8 ${isListening ? 'animate-bounce' : ''}`} />
                  </button>
                  <span className="text-[11px] font-mono font-bold tracking-widest text-[var(--theme-primary)] uppercase mt-3 select-none">
                    {isListening ? 'LISTENING...' : 'TAP TO SPEAK'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Command Console Prompt */}
        <div className="w-full max-w-2xl z-10">
          <div className="flex items-center gap-2 mb-2.5 overflow-x-auto pb-1 text-xs font-mono no-scrollbar">
            <span className="text-[#5c7291] text-[10px] tracking-wider uppercase shrink-0">ROUTINES:</span>
            {[
              'Good Morning',
              'Perimeter Lockdown',
              'Dim Lights 50%',
              'Climate 22°C',
              'System Diagnostics'
            ].map((shortcut) => (
              <button
                key={shortcut}
                onClick={() => handleSendQuery(shortcut)}
                className="px-3 py-1 rounded-full bg-[#081426]/70 border border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-[#9ab1d4] hover:text-white transition-all duration-150 whitespace-nowrap text-xs hover:shadow-[0_0_10px_var(--theme-glow)]"
              >
                {shortcut}
              </button>
            ))}
          </div>

          <div className="relative flex items-center rounded-xl bg-[#060f1c]/90 border border-[var(--theme-border)] shadow-[0_0_25px_rgba(0,0,0,0.6)] focus-within:border-[var(--theme-primary)] focus-within:shadow-[0_0_20px_var(--theme-glow)] transition-all">
            <div className="pl-4 text-[var(--theme-primary)]/70">
              <Terminal className="w-4 h-4" />
            </div>

            <input
              id="jarvis-command-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendQuery();
              }}
              placeholder={`Ask ${globalConfig.assistantName} anything...`}
              disabled={isProcessing}
              className="w-full px-3 py-3.5 bg-transparent text-sm font-mono text-white placeholder-[#5c7291] focus:outline-none tracking-wide"
            />

            <div className="pr-3 flex items-center gap-2">
              <button
                onClick={() => handleSendQuery()}
                disabled={!inputText.trim() || isProcessing}
                className={`p-2 rounded-lg transition-all ${
                  inputText.trim() && !isProcessing
                    ? 'bg-[var(--theme-primary)] text-[#05070a] shadow-[0_0_12px_var(--theme-primary)] hover:scale-105'
                    : 'text-[#475b75] hover:text-[#7e96b8]'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Right Column: NETWORK TELEMETRY + CHAT HISTORY */}
      <div className="w-full lg:w-80 flex flex-col gap-4 shrink-0">
        
        {/* Network Bandwidth Card */}
        <div id="network-diagnostics-card" className="hud-panel p-5 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)]/40 mb-3">
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--theme-primary)] animate-pulse" />
                G.J.V NETWORK BANDWIDTH
              </span>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>

            <div className="h-32 pt-3 flex items-end justify-between gap-2 px-1 my-2">
              {networkBars.map((height, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div 
                    className="w-full rounded-t-md transition-all duration-700 relative overflow-hidden"
                    style={{
                      height: `${height}%`,
                      background: idx % 2 === 0 
                        ? `linear-gradient(to top, rgba(var(--theme-primary-rgb), 0.25), var(--theme-primary))` 
                        : `linear-gradient(to top, #1e3a8a, #60a5fa)`,
                      boxShadow: `0 0 12px rgba(var(--theme-primary-rgb), 0.4)`,
                    }}
                  >
                    <div className="w-full h-1.5 bg-white opacity-90 shadow-[0_0_8px_#fff]" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--theme-border)]/40 text-[11px] font-mono">
            <div className="flex items-center justify-between text-[#7e96b8]">
              <div>UP: <span className="text-white font-bold">{upSpeed}</span></div>
              <div>DN: <span className="text-white font-bold">{dnSpeed}</span></div>
            </div>
            <div className="p-2 rounded-xl bg-black/40 border border-[var(--theme-border)]/50 flex items-center justify-between shadow-inner">
              <span className="text-[#6d8cb0] text-[9px] uppercase tracking-wider font-bold">TOTAL DATA USED</span>
              <span className="text-[var(--theme-primary)] font-bold text-xs tracking-wide">148.6 GB</span>
            </div>
          </div>
        </div>

        {/* Live Chat History Panel */}
        <div id="chat-history-panel" className="hud-panel rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col flex-1 min-h-0">
          {/* Chat Panel Header */}
          <button
            onClick={() => {
              hudAudio.playBeep(820, 0.04);
              setIsChatExpanded(!isChatExpanded);
            }}
            className="flex items-center justify-between p-4 border-b border-[var(--theme-border)]/40 w-full text-left hover:bg-white/[0.02] transition-colors rounded-t-2xl"
          >
            <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[var(--theme-primary)]" />
              VOCAL TRANSCRIPT
            </span>
            <div className="flex items-center gap-2">
              {allMessages.length > 0 && (
                <span className="text-[10px] font-mono bg-[var(--theme-primary)]/20 text-[var(--theme-primary)] border border-[var(--theme-primary)]/40 rounded-full px-2 py-0.5">
                  {allMessages.length}
                </span>
              )}
              <div className={`w-4 h-4 text-[#7e96b8] transition-transform duration-300 ${isChatExpanded ? 'rotate-0' : 'rotate-180'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </div>
            </div>
          </button>

          {/* Chat Messages Feed */}
          {isChatExpanded && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[160px] max-h-[320px] no-scrollbar">
              {allMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <MessageSquare className="w-8 h-8 text-[var(--theme-primary)]/20 mb-2" />
                  <p className="text-[11px] font-mono text-[#445870] tracking-wider">
                    No conversations yet.<br />Ask E.D.I.T.H. anything.
                  </p>
                </div>
              ) : (
                allMessages.map((msg, idx) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 items-end animate-fade-in-up ${
                      msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                    style={{ animationDelay: `${Math.min(idx * 30, 150)}ms` }}
                  >
                    {/* Avatar */}
                    <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                      msg.sender === 'user'
                        ? 'bg-[#152336] border border-[var(--theme-border)]'
                        : 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)]/40'
                    }`}>
                      {msg.sender === 'user'
                        ? <User className="w-3 h-3 text-[#9ab1d4]" />
                        : <Bot className="w-3 h-3 text-[var(--theme-primary)]" />
                      }
                    </div>

                    {/* Bubble */}
                    <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs font-sans leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#0d2039] border border-[var(--theme-border)] text-[#d7e3fa] rounded-tr-sm'
                        : 'bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/30 text-white rounded-tl-sm'
                    }`}>
                      <p>{msg.text}</p>
                      <span className="block text-[9px] font-mono text-[#445870] mt-1">{msg.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
