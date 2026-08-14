import React, { useState } from 'react';
import { 
  Sun, 
  Moon, 
  Navigation, 
  Music, 
  ShieldAlert, 
  Clock, 
  Mic, 
  Compass, 
  Plus, 
  Play, 
  Check, 
  Sparkles,
  Zap,
  Lightbulb,
  Thermometer,
  FileText,
  Lock,
  Radio,
  Cpu,
  Volume2,
  Trash2
} from 'lucide-react';
import { Automation } from '../types';
import { hudAudio } from '../utils/audioSynth';
import { useEdithAgent } from '../context/EdithAgentContext';

interface AutomationsScreenProps {
  automations: Automation[];
  onToggleAutomation: (automationId: string) => void;
  onRunAutomation: (automation: Automation) => void;
  onOpenAddAutomationModal: () => void;
}

export const AutomationsScreen: React.FC<AutomationsScreenProps> = ({
  automations,
  onToggleAutomation,
  onRunAutomation,
  onOpenAddAutomationModal,
}) => {
  const [runningId, setRunningId] = useState<string | null>(null);
  const { handleDeleteAutomation } = useEdithAgent();

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sun': return Sun;
      case 'Moon': return Moon;
      case 'Navigation': return Navigation;
      case 'Music': return Music;
      case 'ShieldAlert': return ShieldAlert;
      case 'Zap': return Zap;
      default: return Sparkles;
    }
  };

  const getProtocolIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Lightbulb': return Lightbulb;
      case 'Thermometer': return Thermometer;
      case 'FileText': return FileText;
      case 'Lock': return Lock;
      case 'Radio': return Radio;
      case 'Cpu': return Cpu;
      case 'Volume2': return Volume2;
      default: return Zap;
    }
  };

  const handleRun = (auto: Automation) => {
    hudAudio.playActivation();
    setRunningId(auto.id);
    onRunAutomation(auto);
    setTimeout(() => {
      setRunningId(null);
    }, 2000);
  };

  return (
    <div id="automations-screen" className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
      
      {/* Top Section */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[var(--theme-primary)]/80 uppercase mb-1">
            <span className="w-6 h-[1px] bg-[var(--theme-primary)]" />
            <span>SYSTEM ROUTINES</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-sans uppercase">
            AUTOMATIONS
          </h1>
        </div>

        <button
          id="add-automation-btn"
          onClick={() => {
            hudAudio.playBeep(1150, 0.07);
            onOpenAddAutomationModal();
          }}
          className="px-4 py-2 rounded-xl border border-[var(--theme-primary)]/60 bg-[#071424]/80 hover:bg-[var(--theme-primary)]/20 text-white font-mono text-xs font-bold tracking-widest uppercase flex items-center gap-2 transition-all shadow-[0_0_15px_var(--theme-glow)] hover:scale-105"
        >
          <Plus className="w-4 h-4 text-[var(--theme-primary)]" />
          <span>ARM NEW ROUTINE</span>
        </button>
      </div>

      {/* Routine Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {automations.map((auto) => {
          const Icon = getIcon(auto.iconName);
          const isCurrentlyRunning = runningId === auto.id;

          return (
            <div
              key={auto.id}
              id={`automation-card-${auto.id}`}
              className={`hud-panel p-6 rounded-2xl border bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between min-h-[310px] relative overflow-hidden transition-all group ${
                auto.isEnabled 
                  ? 'border-[var(--theme-border)] hover:border-[var(--theme-primary)]/80' 
                  : 'border-[var(--theme-border)]/40 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/30 text-[var(--theme-primary)] shadow-[0_0_12px_var(--theme-glow)]">
                      <Icon className="w-6 h-6 drop-shadow-[0_0_8px_var(--theme-primary)]" />
                    </div>
                    <span className="text-lg font-bold font-sans text-white tracking-wide">
                      {auto.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteAutomation(auto.id)}
                      title="Purge Routine"
                      className="p-1 rounded text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        hudAudio.playToggle(!auto.isEnabled);
                        onToggleAutomation(auto.id);
                      }}
                      className={`w-12 h-6 rounded-full p-0.5 transition-all flex items-center ${
                        auto.isEnabled
                          ? 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] justify-end shadow-[0_0_12px_var(--theme-glow)]'
                          : 'bg-[#152336] border border-transparent justify-start'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                        auto.isEnabled ? 'bg-[var(--theme-primary)] text-[#05070a]' : 'bg-[#5c7291]'
                      }`}>
                        {auto.isEnabled && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="text-[10px] font-mono font-bold tracking-widest text-[#6d8cb0] uppercase block mb-1.5">
                    TRIGGER CONDITION
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono text-white bg-black/30 px-3 py-2 rounded-lg border border-[var(--theme-border)]/30">
                    {auto.triggerType === 'time' && <Clock className="w-3.5 h-3.5 text-[var(--theme-primary)]" />}
                    {auto.triggerType === 'voice' && <Mic className="w-3.5 h-3.5 text-[var(--theme-primary)]" />}
                    {auto.triggerType === 'geofence' && <Compass className="w-3.5 h-3.5 text-[var(--theme-primary)]" />}
                    {auto.triggerType === 'threat' && <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />}
                    <span className="font-medium tracking-wide">{auto.triggerText}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-mono font-bold tracking-widest text-[#6d8cb0] uppercase block mb-1.5">
                    EXECUTION PROTOCOL
                  </span>
                  <div className="space-y-1.5 font-mono text-xs">
                    {auto.executionProtocols.map((protocol, idx) => {
                      const ProtoIcon = getProtocolIcon(protocol.icon);
                      return (
                        <div key={idx} className="flex items-center justify-between text-[#d7e3fa] py-0.5">
                          <div className="flex items-center gap-2 text-[#9ab1d4]">
                            <ProtoIcon className="w-3.5 h-3.5 text-[var(--theme-primary)]/80" />
                            <span>{protocol.target}</span>
                          </div>
                          <span className="text-[var(--theme-primary)] font-bold tracking-wider">
                            {protocol.action}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[var(--theme-border)]/40 flex items-center justify-between">
                <span className="text-[10px] font-mono text-[#5c7291]">
                  {auto.lastRunTime ? `Last: ${auto.lastRunTime}` : 'Standby'}
                </span>
                
                <button
                  onClick={() => handleRun(auto)}
                  disabled={isCurrentlyRunning}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 transition-all ${
                    isCurrentlyRunning
                      ? 'bg-[var(--theme-primary)] text-[#05070a] shadow-[0_0_15px_var(--theme-primary)] scale-105'
                      : 'bg-[#0a1626] border-[var(--theme-border)] text-[#9ab1d4] hover:text-white hover:border-[var(--theme-primary)]'
                  }`}
                >
                  <Play className={`w-3 h-3 ${isCurrentlyRunning ? 'animate-spin' : ''}`} />
                  <span>{isCurrentlyRunning ? 'EXECUTING...' : 'RUN NOW'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
