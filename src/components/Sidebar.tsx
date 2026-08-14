import React from 'react';
import { 
  Bot, 
  Home, 
  LayoutGrid, 
  Sparkles, 
  Activity, 
  Settings,
  Volume2,
  VolumeX,
  Radio
} from 'lucide-react';
import { NavigationTab } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
}) => {
  const navItems = [
    { id: 'jarvis' as NavigationTab, label: 'E.D.I.T.H.', icon: Bot },
    { id: 'smarthome' as NavigationTab, label: 'Smart Home', icon: Home },
    { id: 'devices' as NavigationTab, label: 'Devices', icon: LayoutGrid },
    { id: 'automations' as NavigationTab, label: 'Automations', icon: Sparkles },
    { id: 'activity' as NavigationTab, label: 'Activity', icon: Activity },
    { id: 'settings' as NavigationTab, label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (tab: NavigationTab) => {
    hudAudio.playBeep(920, 0.05);
    onSelectTab(tab);
  };

  return (
    <aside 
      id="sidebar-container" 
      className="w-64 md:w-68 bg-[#040811]/90 backdrop-blur-xl border-r border-[var(--theme-border)] flex flex-col justify-between select-none z-30 shrink-0 relative"
    >
      {/* Top Section: Brand & EDITH Banner */}
      <div>
        <div id="edith-brand-header" className="p-6 pb-5 flex flex-col items-center text-center relative border-b border-[var(--theme-border)]/40">
          <div className="relative mb-3 flex items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/40 flex items-center justify-center shadow-[0_0_20px_var(--theme-glow)] group">
              <Bot className="w-7 h-7 text-[var(--theme-primary)] group-hover:scale-110 transition-transform" />
            </div>
            {/* Live Indicator Pip */}
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--theme-primary)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[var(--theme-primary)]"></span>
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-widest text-white font-sans flex items-center gap-1.5">
            E.D.I.T.H.
          </h1>
          <p className="text-xs text-[var(--theme-primary)]/70 font-mono tracking-wider mt-1 uppercase">
            Even Dead, I'm The Hero
          </p>
        </div>

        {/* Navigation Items */}
        <nav id="sidebar-navigation" className="p-3 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                  isActive
                    ? 'bg-[var(--theme-primary)]/15 text-white shadow-[0_0_15px_var(--theme-glow)] border border-[var(--theme-primary)]/50'
                    : 'text-[#9ab1d4] hover:text-white hover:bg-[var(--theme-primary)]/5 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <Icon 
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-[var(--theme-primary)]' : 'text-[#7e96b8] group-hover:text-[var(--theme-primary)]'
                    }`} 
                  />
                  <span className="tracking-wide">{item.label}</span>
                </div>

                {/* Right Edge Glow Active Indicator */}
                {isActive && (
                  <div className="w-1.5 h-5 rounded-full bg-[var(--theme-primary)] shadow-[0_0_8px_var(--theme-primary)] animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer Details */}
      <div className="p-4 border-t border-[var(--theme-border)]/40 bg-[#03060c]/60">
        <div className="flex items-center justify-between text-xs text-[#7e96b8] mb-2 font-mono">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-[var(--theme-primary)] animate-pulse" />
            <span className="tracking-wider">G.J.V PROTOCOL</span>
          </div>
          <button
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute HUD Audio' : 'Unmute HUD Audio'}
            className="p-1.5 rounded hover:bg-white/10 text-[var(--theme-primary)] transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-50" />}
          </button>
        </div>
        <p className="text-[10px] tracking-widest text-[#5c7291] font-mono uppercase text-center pt-1 border-t border-[var(--theme-border)]/20">
          E.D.I.T.H. CORE INTERFACE
        </p>
      </div>
    </aside>
  );
};
