import React, { useEffect, useState } from 'react';
import { Mic, Wifi, Settings, ShieldCheck, Cpu, HardDrive } from 'lucide-react';
import { SystemConfig } from '../types';

interface HeaderBarProps {
  systemConfig: SystemConfig;
  activeAutomationsCount: number;
  devicesOnlineCount: number;
  onOpenSettings: () => void;
  isListening?: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  systemConfig,
  onOpenSettings,
  isListening = false,
}) => {
  const [cpuUsage, setCpuUsage] = useState(12);
  const [memUsage, setMemUsage] = useState(44);
  const [currentTime, setCurrentTime] = useState('');

  // Subtle real-time fluctuation to give living HUD feel
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuUsage(prev => Math.min(35, Math.max(8, prev + Math.floor(Math.random() * 5 - 2))));
      setMemUsage(prev => Math.min(52, Math.max(40, prev + Math.floor(Math.random() * 3 - 1))));
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 2000);
    setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    return () => clearInterval(interval);
  }, []);

  return (
    <header 
      id="hud-top-header"
      className="h-14 px-6 border-b border-[var(--theme-border)] bg-[#040811]/70 backdrop-blur-md flex items-center justify-between z-20 shrink-0"
    >
      {/* Left: System HUD Status */}
      <div className="flex items-center gap-3">
        <span className="flex h-2.5 w-2.5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--theme-primary)] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--theme-primary)] shadow-[0_0_8px_var(--theme-primary)]"></span>
        </span>
        <span className="text-xs font-mono font-bold tracking-widest text-[var(--theme-primary)] uppercase flex items-center gap-2">
          {systemConfig.assistantName} HUD <span className="text-[#5c7291] font-normal">//</span> <span className="text-white">ONLINE</span>
        </span>
      </div>

      {/* Center/Right: Live Telemetry */}
      <div className="flex items-center gap-6 text-xs font-mono text-[#9ab1d4]">
        {/* Real-time Clock */}
        <div className="hidden sm:flex items-center gap-2 text-[#7e96b8]">
          <span className="text-white tracking-wider">{currentTime}</span>
        </div>

        {/* CPU Metric */}
        <div className="hidden md:flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
          <span>CPU:</span>
          <span className="text-white font-semibold">{cpuUsage}%</span>
          <div className="w-14 h-1.5 bg-black/60 rounded-full overflow-hidden border border-[var(--theme-border)]/50">
            <div 
              className="h-full bg-[var(--theme-primary)] transition-all duration-700" 
              style={{ width: `${cpuUsage}%` }}
            />
          </div>
        </div>

        {/* Memory Metric */}
        <div className="hidden md:flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
          <span>MEM:</span>
          <span className="text-white font-semibold">{memUsage}%</span>
          <div className="w-14 h-1.5 bg-black/60 rounded-full overflow-hidden border border-[var(--theme-border)]/50">
            <div 
              className="h-full bg-[var(--theme-primary)] transition-all duration-700" 
              style={{ width: `${memUsage}%` }}
            />
          </div>
        </div>

        {/* Icons status cluster */}
        <div className="flex items-center gap-3.5 pl-2 border-l border-[var(--theme-border)]/40">
          {/* Microphone Status */}
          <div 
            title={isListening ? "Listening to voice input" : "Voice module standby"}
            className={`p-1 rounded transition-colors ${
              isListening ? 'text-[var(--theme-primary)] bg-[var(--theme-primary)]/20 animate-pulse' : 'text-[#7e96b8]'
            }`}
          >
            <Mic className="w-4 h-4" />
          </div>

          {/* Network Wifi */}
          <div title="GJV_NETWORK_5G Connected" className="text-[var(--theme-primary)]">
            <Wifi className="w-4 h-4" />
          </div>

          {/* Settings cog */}
          <button 
            onClick={onOpenSettings}
            title="System Settings"
            className="p-1 rounded text-[#7e96b8] hover:text-[var(--theme-primary)] hover:bg-white/5 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* G.J.V Shield Avatar */}
          <div className="w-6 h-6 rounded-full bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] flex items-center justify-center shadow-[0_0_10px_var(--theme-glow)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
          </div>
        </div>
      </div>
    </header>
  );
};
