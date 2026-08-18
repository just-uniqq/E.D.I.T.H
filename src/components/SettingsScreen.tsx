import React, { useState, useEffect, useCallback } from 'react';
import { 
  Sliders, 
  Settings as SettingsIcon, 
  Eye, 
  Wifi, 
  Bluetooth, 
  Save, 
  RotateCcw, 
  Check, 
  Mic,
  Volume2,
  Play,
  Sparkles,
  Plus
} from 'lucide-react';
import { SystemConfig, ThemeMode, ResponseStyle } from '../types';
import { hudAudio, VOICE_PROFILES } from '../utils/audioSynth';
import { useEdithAgent } from '../context/EdithAgentContext';

interface SettingsScreenProps {
  config: SystemConfig;
  onUpdateConfig: (newConfig: SystemConfig) => void;
  onOpenNetworkModal: () => void;
  onPairPeripheralModal: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  config,
  onUpdateConfig,
  onOpenNetworkModal,
  onPairPeripheralModal,
}) => {
  const [formData, setFormData] = useState<SystemConfig>({ ...config });
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const { speak } = useEdithAgent();

  // Real network info state
  const [networkInfo, setNetworkInfo] = useState<{
    ssid: string;
    signal: string;
    signalPct: number;
    quality: string;
    bssid: string;
    radioType: string;
    authentication: string;
    channel: string;
    ipv4: string;
    hostname: string;
  } | null>(null);
  const [networkLoading, setNetworkLoading] = useState(true);

  // Real Bluetooth devices state
  const [btDevices, setBtDevices] = useState<{ id: string; name: string; address: string; status: string; type: string; battery?: number }[]>([]);
  const [btLoading, setBtLoading] = useState(true);
  const [btError, setBtError] = useState<string | null>(null);

  const fetchNetworkInfo = useCallback(async () => {
    try {
      setNetworkLoading(true);
      const res = await fetch('/api/network-info');
      if (res.ok) {
        const data = await res.json();
        setNetworkInfo(data);
        // Sync SSID into config if it changed
        if (data.ssid && data.ssid !== 'Unknown Network') {
          setFormData(prev => ({ ...prev, networkSsid: data.ssid }));
        }
      }
    } catch {
      /* server unavailable - keep static values */
    } finally {
      setNetworkLoading(false);
    }
  }, []);

  const fetchBluetoothDevices = useCallback(async () => {
    try {
      setBtLoading(true);
      setBtError(null);
      // Use server-side OS scan (PowerShell on Windows, system_profiler on Mac, bluetoothctl on Linux)
      const res = await fetch('/api/bluetooth-devices');
      if (res.ok) {
        const data = await res.json();
        setBtDevices(data.devices || []);
      } else {
        setBtError('Server scan unavailable');
      }
    } catch {
      // Fallback: try Web Bluetooth API for previously-granted devices
      try {
        const nav = navigator as any;
        if (nav.bluetooth) {
          const webDevices = await nav.bluetooth.getDevices();
          setBtDevices(webDevices.map((d: any) => ({
            id: d.id,
            name: d.name || 'Unknown Device',
            address: '',
            status: d.gatt?.connected ? 'Connected' : 'Paired',
            type: 'Peripheral',
          })));
        } else {
          setBtError('Bluetooth not accessible');
        }
      } catch {
        setBtError('Could not scan Bluetooth');
      }
    } finally {
      setBtLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNetworkInfo();
    fetchBluetoothDevices();
    // Refresh network info every 30 seconds
    const interval = setInterval(fetchNetworkInfo, 30000);
    return () => clearInterval(interval);
  }, [fetchNetworkInfo, fetchBluetoothDevices]);

  const handleThemeChange = (theme: ThemeMode) => {
    hudAudio.playBeep(1050, 0.06);
    const updated = { ...formData, themeColor: theme };
    setFormData(updated);
    document.documentElement.setAttribute('data-theme', theme);
  };

  const handleTestVoice = () => {
    hudAudio.playActivation();
    setIsTestingVoice(true);
    hudAudio.speakSampleSentence(
      formData.vocalProfile,
      formData.ttsSpeed,
      formData.ttsPitch,
      formData.ttsVolume,
      () => {
        setIsTestingVoice(false);
      }
    );
  };

  const handleApply = () => {
    hudAudio.playActivation();
    onUpdateConfig(formData);
    document.documentElement.setAttribute('data-theme', formData.themeColor);
    setSaveStatus('PROTOCOLS APPLIED & PERSISTED');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handleRevert = () => {
    hudAudio.playBeep(450, 0.08);
    setFormData({ ...config });
    document.documentElement.setAttribute('data-theme', config.themeColor);
  };

  return (
    <div id="settings-screen" className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
      
      {/* Top Header */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-[var(--theme-border)]/40">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] border border-[var(--theme-primary)]/30 shadow-[0_0_15px_var(--theme-glow)]">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-sans uppercase">
              System Configuration
            </h1>
            <p className="text-xs font-mono text-[#7e96b8] mt-0.5">Global EDITH Agent & HUD Parameters</p>
          </div>
        </div>

        {saveStatus && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] text-[var(--theme-primary)] font-mono text-xs font-bold tracking-widest uppercase animate-pulse shadow-[0_0_15px_var(--theme-glow)]">
            <Check className="w-4 h-4" />
            <span>{saveStatus}</span>
          </div>
        )}
      </div>

      {/* Grid Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        {/* Panel 1: 01 AI & Vocal Parameters */}
        <div className="hud-panel p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)]/40 mb-5">
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
                <Mic className="w-4 h-4 text-[var(--theme-primary)]" />
                01 Vocal & Agent Parameters
              </span>
              <SettingsIcon className="w-4 h-4 text-[var(--theme-primary)]/70" />
            </div>

            <div className="space-y-4 font-mono text-xs">
              {/* Field 1: Assistant Designation */}
              <div>
                <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5 text-[11px]">
                  Assistant Designation
                </label>
                <input
                  type="text"
                  value={formData.assistantName}
                  onChange={(e) => setFormData({ ...formData, assistantName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
                />
              </div>

              {/* Field: Gemini API Key */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[#7e96b8] tracking-wider uppercase text-[11px]">
                    Google Gemini API Key (For AI Reasoning)
                  </label>
                  <span className="text-[10px] text-[var(--theme-primary)] font-mono">OPTIONAL</span>
                </div>
                <input
                  type="password"
                  placeholder="AIzaSy... (Paste Gemini API key here if needed)"
                  value={formData.geminiApiKey || ''}
                  onChange={(e) => {
                    const k = e.target.value;
                    setFormData({ ...formData, geminiApiKey: k });
                    if (typeof window !== 'undefined') (window as any).__GEMINI_API_KEY__ = k;
                  }}
                  className="w-full px-3.5 py-2 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
                />
                <p className="text-[10px] text-[#5c7291] mt-1">
                  Enables live Gemini 2.0 AI model reasoning for custom natural language queries.
                </p>
              </div>

              {/* Field 2: Voice Profile Selector & Preview Button */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[#7e96b8] tracking-wider uppercase text-[11px]">
                    Vocal Synthesis Profile
                  </label>
                  <button
                    onClick={handleTestVoice}
                    disabled={isTestingVoice}
                    className="px-2.5 py-1 rounded-md bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/30 font-mono text-[10px] font-bold tracking-wider uppercase transition-all flex items-center gap-1 shadow-[0_0_10px_var(--theme-glow)]"
                  >
                    <Play className={`w-3 h-3 ${isTestingVoice ? 'animate-spin' : ''}`} />
                    <span>{isTestingVoice ? 'SPEAKING...' : 'TEST VOICE'}</span>
                  </button>
                </div>
                <select
                  value={formData.vocalProfile}
                  onChange={(e) => setFormData({ ...formData, vocalProfile: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#050b16] border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors cursor-pointer"
                >
                  {['Female', 'Male', 'Base / Standard', 'Deep / Cinematic', 'Character-Style'].map(cat => (
                    <optgroup key={cat} label={`--- ${cat.toUpperCase()} ---`}>
                      {VOICE_PROFILES.filter(p => p.category === cat).map(profile => (
                        <option key={profile.id} value={profile.name}>{profile.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Sliders: Speed, Pitch, Volume */}
              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#7e96b8] mb-1">
                    <span>SPEAKING SPEED</span>
                    <span className="text-white font-bold">{formData.ttsSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05"
                    value={formData.ttsSpeed}
                    onChange={(e) => setFormData({ ...formData, ttsSpeed: Number(e.target.value) })}
                    className="w-full h-1.5 bg-[#152336] rounded-lg appearance-none cursor-pointer accent-[var(--theme-primary)]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#7e96b8] mb-1">
                    <span>PITCH REGISTER</span>
                    <span className="text-white font-bold">{formData.ttsPitch.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.05"
                    value={formData.ttsPitch}
                    onChange={(e) => setFormData({ ...formData, ttsPitch: Number(e.target.value) })}
                    className="w-full h-1.5 bg-[#152336] rounded-lg appearance-none cursor-pointer accent-[var(--theme-primary)]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#7e96b8] mb-1">
                    <span>SYNTHESIS VOLUME</span>
                    <span className="text-white font-bold">{Math.round(formData.ttsVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.0"
                    step="0.05"
                    value={formData.ttsVolume}
                    onChange={(e) => setFormData({ ...formData, ttsVolume: Number(e.target.value) })}
                    className="w-full h-1.5 bg-[#152336] rounded-lg appearance-none cursor-pointer accent-[var(--theme-primary)]"
                  />
                </div>
              </div>

              {/* Response Style */}
              <div>
                <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5 text-[11px]">
                  Conversational Response Style
                </label>
                <select
                  value={formData.responseStyle}
                  onChange={(e) => setFormData({ ...formData, responseStyle: e.target.value as ResponseStyle })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#050b16] border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors cursor-pointer"
                >
                  <option value="Professional">Professional (Direct, polite, concise)</option>
                  <option value="Calm">Calm (Reassuring, slow cadence)</option>
                  <option value="Concise">Concise (Short, protocol-oriented)</option>
                  <option value="Friendly">Friendly (Warm, interactive)</option>
                  <option value="Cinematic">Cinematic (Commanding, JARVIS-style)</option>
                </select>
              </div>

              {/* Field: Hands-Free Continuous Mode */}
              <div className="pt-2">
                <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-[var(--theme-border)]">
                  <div>
                    <span className="text-white font-bold block">HANDS-FREE VOICE LOOP</span>
                    <span className="text-[10px] text-[#7e96b8] block">Continuous listening & automatic voice response loop</span>
                  </div>
                  <button
                    onClick={() => {
                      hudAudio.playToggle(!formData.handsFreeMode);
                      setFormData({ ...formData, handsFreeMode: !formData.handsFreeMode });
                    }}
                    className={`w-12 h-6 rounded-full p-0.5 transition-all flex items-center shrink-0 ${
                      formData.handsFreeMode
                        ? 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] justify-end shadow-[0_0_10px_var(--theme-glow)]'
                        : 'bg-[#152336] border border-transparent justify-start'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full ${
                      formData.handsFreeMode ? 'bg-[var(--theme-primary)]' : 'bg-[#5c7291]'
                    }`} />
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Panel 2: 02 Visual Output */}
        <div className="hud-panel p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)]/40 mb-5">
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
                <Eye className="w-4 h-4 text-[var(--theme-primary)]" />
                02 Visual Hologram Output
              </span>
              <Eye className="w-4 h-4 text-[var(--theme-primary)]/70" />
            </div>

            <div className="space-y-5 font-mono text-xs">
              {/* Slider 1: Core Orb Intensity */}
              <div>
                <div className="flex items-center justify-between mb-1.5 text-[11px] text-[#7e96b8] uppercase tracking-wider">
                  <span>Core Orb Intensity</span>
                  <span className="text-white font-bold">{formData.orbIntensity}%</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={formData.orbIntensity}
                  onChange={(e) => setFormData({ ...formData, orbIntensity: Number(e.target.value) })}
                  className="w-full h-1.5 bg-[#152336] rounded-lg appearance-none cursor-pointer accent-[var(--theme-primary)]"
                />
              </div>

              {/* Slider 2: Holographic Particle Density */}
              <div>
                <div className="flex items-center justify-between mb-1.5 text-[11px] text-[#7e96b8] uppercase tracking-wider">
                  <span>Holographic Particle Density</span>
                  <span className="text-white font-bold">{formData.particleDensity}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'High'] as const).map((density) => (
                    <button
                      key={density}
                      onClick={() => setFormData({ ...formData, particleDensity: density })}
                      className={`py-1.5 px-2 rounded-lg border text-center font-mono text-xs transition-all ${
                        formData.particleDensity === density
                          ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)] text-[var(--theme-primary)] font-bold shadow-[0_0_10px_var(--theme-glow)]'
                          : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:border-[var(--theme-primary)]/50'
                      }`}
                    >
                      {density}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Space Theme Selector */}
              <div>
                <span className="block text-[#7e96b8] tracking-wider uppercase mb-2 text-[11px]">
                  Color Space Theme
                </span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <button
                    onClick={() => handleThemeChange('orange')}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      formData.themeColor === 'orange'
                        ? 'bg-[#ff7700]/15 border-[#ff7700] shadow-[0_0_15px_rgba(255,119,0,0.45)] text-white'
                        : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:border-[#ff7700]/50'
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#ff7700] shadow-[0_0_8px_#ff7700]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider">G.J.V Amber</span>
                  </button>

                  <button
                    onClick={() => handleThemeChange('cyan')}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      formData.themeColor === 'cyan'
                        ? 'bg-[#00f0ff]/15 border-[#00f0ff] shadow-[0_0_15px_rgba(0,240,255,0.4)] text-white'
                        : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:border-[#00f0ff]/50'
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider">Cyan Neon</span>
                  </button>

                  <button
                    onClick={() => handleThemeChange('crimson')}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      formData.themeColor === 'crimson'
                        ? 'bg-[#ff2a5f]/15 border-[#ff2a5f] shadow-[0_0_15px_rgba(255,42,95,0.4)] text-white'
                        : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:border-[#ff2a5f]/50'
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#ff2a5f] shadow-[0_0_8px_#ff2a5f]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider">Crimson</span>
                  </button>

                  <button
                    onClick={() => handleThemeChange('stealth')}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      formData.themeColor === 'stealth'
                        ? 'bg-[#38bdf8]/15 border-[#38bdf8] shadow-[0_0_15px_rgba(56,189,248,0.4)] text-white'
                        : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:border-[#38bdf8]/50'
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#94a3b8] shadow-[0_0_8px_#94a3b8]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider">Stealth</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Panel 3: 03 Network Protocols */}
        <div className="hud-panel p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)]/40 mb-5">
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
                <Wifi className="w-4 h-4 text-[var(--theme-primary)]" />
                03 Network Protocols
              </span>
              <Wifi className="w-4 h-4 text-[var(--theme-primary)]/70" />
            </div>

            {/* Live WiFi Card */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-black/40 border border-[var(--theme-border)] gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2 rounded-lg text-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-glow)] shrink-0 ${
                  networkLoading ? 'bg-[#152336] animate-pulse' : 'bg-[var(--theme-primary)]/10'
                }`}>
                  <Wifi className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-sm font-bold text-white block tracking-wider truncate">
                    {networkLoading ? 'Scanning...' : (networkInfo?.ssid || formData.networkSsid)}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    <span className="font-mono text-[11px] text-[#7e96b8]">
                      {networkLoading ? 'Connecting...' : (
                        networkInfo ? (
                          <>
                            Connected&nbsp;•&nbsp;Signal:&nbsp;
                            <span className={`font-semibold ${
                              networkInfo.signalPct >= 80 ? 'text-[var(--theme-primary)]'
                              : networkInfo.signalPct >= 60 ? 'text-amber-400'
                              : 'text-red-400'
                            }`}>{networkInfo.quality}</span>
                            &nbsp;({networkInfo.signal})
                          </>
                        ) : 'No data'
                      )}
                    </span>
                    {networkInfo?.ipv4 && (
                      <span className="font-mono text-[10px] text-[#5c7291]">IP: {networkInfo.ipv4}</span>
                    )}
                    {networkInfo?.radioType && (
                      <span className="font-mono text-[10px] text-[#5c7291]">{networkInfo.radioType}</span>
                    )}
                    {networkInfo?.channel && (
                      <span className="font-mono text-[10px] text-[#5c7291]">Ch.{networkInfo.channel}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={fetchNetworkInfo}
                  title="Refresh network info"
                  className="p-1.5 rounded-lg border border-[var(--theme-border)] text-[#7e96b8] hover:text-white hover:border-[var(--theme-primary)] transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-3.5 h-3.5 ${networkLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </button>
                <button
                  onClick={() => {
                    hudAudio.playBeep(880, 0.05);
                    onOpenNetworkModal();
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-xs font-mono font-bold uppercase text-white hover:bg-[var(--theme-primary)]/10 transition-colors"
                >
                  Config
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Panel 4: 04 Peripheral Link */}
        <div className="hud-panel p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border)]/40 mb-5">
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
                <Bluetooth className="w-4 h-4 text-[var(--theme-primary)]" />
                04 Peripheral Link
              </span>
              <Bluetooth className="w-4 h-4 text-[var(--theme-primary)]/70" />
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)]/20">
                <span className="text-[#d7e3fa] font-medium">Discovery Mode</span>
                <button
                  onClick={() => {
                    hudAudio.playToggle(!formData.discoveryMode);
                    setFormData({ ...formData, discoveryMode: !formData.discoveryMode });
                  }}
                  className={`w-11 h-6 rounded-full p-0.5 transition-all flex items-center ${
                    formData.discoveryMode
                      ? 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] justify-end shadow-[0_0_10px_var(--theme-glow)]'
                      : 'bg-[#152336] border border-transparent justify-start'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full ${
                    formData.discoveryMode ? 'bg-[var(--theme-primary)]' : 'bg-[#5c7291]'
                  }`} />
                </button>
              </div>

              {/* Bluetooth Device List — from OS scan */}
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-[#7e96b8] uppercase tracking-widest">Paired / Connected Devices</span>
                <button
                  onClick={() => { hudAudio.playBeep(900, 0.04); fetchBluetoothDevices(); }}
                  title="Refresh Bluetooth devices"
                  className="p-1 rounded-md border border-[var(--theme-border)] text-[#7e96b8] hover:text-[var(--theme-primary)] hover:border-[var(--theme-primary)] transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-3 h-3 ${btLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </button>
              </div>

              {btLoading ? (
                <div className="space-y-2">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-9 rounded-lg bg-[#0a1a2e] border border-[var(--theme-border)]/40 animate-pulse" />
                  ))}
                </div>
              ) : btError ? (
                <div className="py-3 px-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono">
                  {btError}. Check that the server is running.
                </div>
              ) : btDevices.length > 0 ? (
                <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar pr-1">
                  {btDevices.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-black/30 border border-[var(--theme-border)]/40 hover:border-[var(--theme-primary)]/40 transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${
                          item.status === 'Connected'
                            ? 'bg-[var(--theme-primary)] animate-pulse shadow-[0_0_6px_var(--theme-primary)]'
                            : 'bg-[#5c7291]'
                        }`} />
                        <div className="min-w-0">
                          <span className="text-white font-bold block truncate text-[11px]">{item.name}</span>
                          {item.address && <span className="text-[9px] text-[#445870] font-mono">{item.address}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.type && item.type !== 'Peripheral' && (
                          <span className="text-[9px] font-mono text-[#5c7291] px-1.5 py-0.5 rounded bg-[#0d1f35] border border-[var(--theme-border)]/30">{item.type}</span>
                        )}
                        <span className={`text-[10px] font-bold ${
                          item.status === 'Connected' ? 'text-[var(--theme-primary)]' : 'text-[#5c7291]'
                        }`}>{item.status.toUpperCase()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center text-[#445870] font-mono text-[10px] italic rounded-lg border border-[var(--theme-border)]/30 bg-black/20">
                  No Bluetooth devices found on this system.
                </div>
              )}

              <button
                onClick={onPairPeripheralModal}
                className="w-full mt-2 py-2 px-3 rounded-lg border border-dashed border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-[11px] text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/10 font-mono tracking-wider uppercase transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Pair New G.J.V Tech</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Actions */}
      <div className="flex items-center justify-end gap-4 pt-4 border-t border-[var(--theme-border)]/40">
        <button
          id="revert-settings-btn"
          onClick={handleRevert}
          className="px-6 py-2.5 rounded-lg border border-[var(--theme-border)] text-xs font-mono font-bold tracking-widest text-[#9ab1d4] hover:text-white hover:bg-white/5 uppercase transition-colors flex items-center gap-2"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Revert</span>
        </button>

        <button
          id="apply-protocols-btn"
          onClick={handleApply}
          className="px-6 py-2.5 rounded-lg border border-[var(--theme-primary)] bg-[var(--theme-primary)]/15 hover:bg-[var(--theme-primary)]/25 text-white font-mono text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_20px_var(--theme-glow)] hover:scale-105 flex items-center gap-2"
        >
          <Save className="w-4 h-4 text-[var(--theme-primary)]" />
          <span>Apply Protocols</span>
        </button>
      </div>

    </div>
  );
};
