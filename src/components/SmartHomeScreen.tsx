import React, { useState } from 'react';
import { 
  Lightbulb, 
  Snowflake, 
  Lock, 
  Unlock, 
  Tv, 
  Plus, 
  Minus, 
  Check, 
  Power, 
  Wifi,
  Bluetooth,
  Radio
} from 'lucide-react';
import { Device } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface SmartHomeScreenProps {
  devices: Device[];
  onToggleDevice: (deviceId: string) => void;
  onUpdateDeviceValue: (deviceId: string, value: number) => void;
  onOpenAddDeviceModal: () => void;
}

export const SmartHomeScreen: React.FC<SmartHomeScreenProps> = ({
  devices,
  onToggleDevice,
  onUpdateDeviceValue,
  onOpenAddDeviceModal,
}) => {
  const [selectedRoom, setSelectedRoom] = useState<string>('All');

  // Derive rooms dynamically from device list
  const rooms = ['All', ...Array.from(new Set(devices.map(d => d.room))).sort()];

  const filteredDevices = devices.filter(d => {
    if (selectedRoom !== 'All' && d.room !== selectedRoom) return false;
    return true;
  });

  const onlineCount = devices.filter(d => d.isOnline).length;
  const activeCount = devices.filter(d => d.state).length;
  const totalWatts = devices.reduce((sum, d) => sum + (d.state ? (d.powerWatts || 0) : 0), 0);
  const offlineCount = devices.filter(d => !d.isOnline).length;

  const renderConnectionBadge = (status?: string, protocol?: string) => {
    const isDemo = status === 'SIMULATED/DEMO' || protocol === 'demo';
    const isOffline = status === 'UNAVAILABLE';

    if (isDemo) {
      return (
        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 tracking-wider">
          SIMULATED / DEMO
        </span>
      );
    }
    if (isOffline) {
      return (
        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 tracking-wider">
          OFFLINE
        </span>
      );
    }
    return (
      <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 tracking-wider flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        CONNECTED
      </span>
    );
  };

  return (
    <div id="smart-home-screen" className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-sans uppercase">
            SMART HOME
          </h1>
          <div className="flex items-center gap-2 mt-1.5 font-mono text-xs text-[var(--theme-primary)]">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--theme-primary)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--theme-primary)]"></span>
            </span>
            <span className="tracking-widest font-semibold">{onlineCount} DEVICES ONLINE &amp; VERIFIED</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="add-device-btn"
            onClick={() => {
              hudAudio.playBeep(1100, 0.08);
              onOpenAddDeviceModal();
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--theme-primary)]/70 bg-[#071424]/80 hover:bg-[var(--theme-primary)]/20 text-white font-mono text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_15px_var(--theme-glow)] hover:scale-105"
          >
            <Plus className="w-4 h-4 text-[var(--theme-primary)]" />
            <span>ADD DEVICE</span>
          </button>
        </div>
      </div>

      {/* Power & Status Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="hud-panel p-3.5 rounded-xl border border-[var(--theme-border)] bg-[#071424]/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono text-[#5c7291] tracking-widest uppercase">GRID LOAD</span>
          <span className="text-xl font-extrabold text-white font-sans">{totalWatts.toLocaleString()}<span className="text-sm font-mono text-[var(--theme-primary)] ml-1">W</span></span>
        </div>
        <div className="hud-panel p-3.5 rounded-xl border border-[var(--theme-border)] bg-[#071424]/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono text-[#5c7291] tracking-widest uppercase">ACTIVE</span>
          <span className="text-xl font-extrabold text-white font-sans">{activeCount}<span className="text-sm font-mono text-emerald-400 ml-1">/ {devices.length}</span></span>
        </div>
        <div className="hud-panel p-3.5 rounded-xl border border-[var(--theme-border)] bg-[#071424]/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono text-[#5c7291] tracking-widest uppercase">SECTORS</span>
          <span className="text-xl font-extrabold text-white font-sans">{rooms.length - 1}<span className="text-sm font-mono text-[var(--theme-primary)] ml-1">ROOMS</span></span>
        </div>
        <div className="hud-panel p-3.5 rounded-xl border border-[var(--theme-border)] bg-[#071424]/85 flex flex-col gap-1">
          <span className="text-[10px] font-mono text-[#5c7291] tracking-widest uppercase">OFFLINE</span>
          <span className={`text-xl font-extrabold font-sans ${offlineCount > 0 ? 'text-amber-400' : 'text-white'}`}>{offlineCount}<span className="text-sm font-mono text-[#5c7291] ml-1">NODES</span></span>
        </div>
      </div>

      {/* Room Category Pills */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
        {rooms.map(room => (
          <button
            key={room}
            onClick={() => {
              hudAudio.playBeep(780, 0.04);
              setSelectedRoom(room);
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-mono tracking-wider transition-all uppercase whitespace-nowrap ${
              selectedRoom === room
                ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_12px_var(--theme-primary)]'
                : 'bg-[#081527] text-[#8fa7c9] border border-[var(--theme-border)]/60 hover:border-[var(--theme-primary)] hover:text-white'
            }`}
          >
            {room}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filteredDevices.map((device) => {
          
          if (device.type === 'light') {
            return (
              <div
                key={device.id}
                id={`device-card-${device.id}`}
                className="hud-panel p-5 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between min-h-[200px] relative overflow-hidden group hover:border-[var(--theme-primary)]/70 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#5c7291] font-bold border-r border-[#5c7291]/40 pr-2">
                        {device.index}
                      </span>
                      <span className="text-sm font-sans font-bold text-white tracking-wide">
                        {device.name}
                      </span>
                    </div>
                    <div className="mt-1">
                      {renderConnectionBadge(device.connectionStatus, device.adapterProtocol)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-glow)]">
                    <Lightbulb className="w-5 h-5 drop-shadow-[0_0_8px_var(--theme-primary)]" />
                  </div>
                </div>

                <div className="my-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-extrabold text-white tracking-tight font-sans">
                      {device.state ? `${device.value || 78}%` : 'OFF'}
                    </span>
                    <button
                      onClick={() => {
                        hudAudio.playToggle(!device.state);
                        onToggleDevice(device.id);
                      }}
                      className={`px-3 py-1 rounded text-[11px] font-mono font-bold tracking-wider uppercase transition-colors ${
                        device.state
                          ? 'bg-[var(--theme-primary)] text-[#05070a] shadow-[0_0_8px_var(--theme-primary)]'
                          : 'bg-[#152336] text-[#7e96b8]'
                      }`}
                    >
                      {device.state ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={device.value || 78}
                    onChange={(e) => onUpdateDeviceValue(device.id, Number(e.target.value))}
                    disabled={!device.state}
                    className="w-full h-1.5 bg-[#152336] rounded-lg appearance-none cursor-pointer accent-[var(--theme-primary)] disabled:opacity-30"
                  />
                </div>
              </div>
            );
          }

          if (device.type === 'climate') {
            return (
              <div
                key={device.id}
                id={`device-card-${device.id}`}
                className="hud-panel p-5 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between min-h-[200px] relative group hover:border-[var(--theme-primary)]/70 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#5c7291] font-bold border-r border-[#5c7291]/40 pr-2">
                        {device.index}
                      </span>
                      <span className="text-sm font-sans font-bold text-white tracking-wide">
                        {device.name}
                      </span>
                    </div>
                    <div className="mt-1">
                      {renderConnectionBadge(device.connectionStatus, device.adapterProtocol)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-glow)]">
                    <Snowflake className="w-5 h-5 drop-shadow-[0_0_8px_var(--theme-primary)]" />
                  </div>
                </div>

                <div className="my-2 flex items-center justify-between">
                  <span className="text-3xl font-extrabold text-white tracking-tight font-sans">
                    {device.value || 22}°C
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#0d2238] border border-[var(--theme-primary)]/30 text-[10px] font-mono font-bold text-[var(--theme-primary)] tracking-wider uppercase">
                    {device.subStatus || 'COOLING'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    onClick={() => {
                      hudAudio.playBeep(650, 0.04);
                      onUpdateDeviceValue(device.id, Math.max(16, (device.value || 22) - 1));
                    }}
                    className="w-8 h-8 rounded-full bg-[#101f33] border border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-white flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex-1 flex items-center justify-center gap-1">
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1.5 flex-1 rounded-full ${
                          bar <= 3 ? 'bg-[var(--theme-primary)] shadow-[0_0_6px_var(--theme-primary)]' : 'bg-[#1b2b40]'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      hudAudio.playBeep(850, 0.04);
                      onUpdateDeviceValue(device.id, Math.min(30, (device.value || 22) + 1));
                    }}
                    className="w-8 h-8 rounded-full bg-[#101f33] border border-[var(--theme-border)] hover:border-[var(--theme-primary)] text-white flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          if (device.type === 'lock') {
            return (
              <div
                key={device.id}
                id={`device-card-${device.id}`}
                className="hud-panel p-5 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between min-h-[200px] relative group hover:border-[var(--theme-primary)]/70 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#5c7291] font-bold border-r border-[#5c7291]/40 pr-2">
                        {device.index}
                      </span>
                      <span className="text-sm font-sans font-bold text-white tracking-wide">
                        {device.name}
                      </span>
                    </div>
                    <div className="mt-1">
                      {renderConnectionBadge(device.connectionStatus, device.adapterProtocol)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-glow)]">
                    {device.state ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5 text-amber-400" />}
                  </div>
                </div>

                <div className="my-auto flex flex-col items-center justify-center py-2">
                  <button
                    onClick={() => {
                      hudAudio.playActivation();
                      onToggleDevice(device.id);
                    }}
                    className={`w-16 h-8 rounded-full p-1 transition-all flex items-center ${
                      device.state 
                        ? 'bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] justify-end shadow-[0_0_15px_var(--theme-glow)]' 
                        : 'bg-[#152336] border border-transparent justify-start'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      device.state ? 'bg-[var(--theme-primary)] text-[#05070a]' : 'bg-[#5c7291] text-white'
                    }`}>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </button>
                </div>

                <div className="text-center font-mono text-xs font-bold tracking-widest uppercase text-[var(--theme-primary)]">
                  {device.state ? 'SECURED' : 'UNLOCKED'}
                </div>
              </div>
            );
          }

          return (
            <div
              key={device.id}
              id={`device-card-${device.id}`}
              className="hud-panel p-5 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/85 shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between min-h-[200px] relative group hover:border-[var(--theme-primary)]/70 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#5c7291] font-bold border-r border-[#5c7291]/40 pr-2">
                      {device.index}
                    </span>
                    <span className="text-sm font-sans font-bold text-white tracking-wide">
                      {device.name}
                    </span>
                  </div>
                  <div className="mt-1">
                    {renderConnectionBadge(device.connectionStatus, device.adapterProtocol)}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-glow)]">
                  <Tv className="w-5 h-5" />
                </div>
              </div>

              <div className="my-2 flex items-center gap-2 text-xs font-mono text-[#7e96b8]">
                <span className={`w-2 h-2 rounded-full ${device.state ? 'bg-emerald-400 animate-pulse' : 'bg-[#5c7291]'}`} />
                <span className="tracking-wider">{device.state ? 'ONLINE / ACTIVE' : 'OFFLINE / STANDBY'}</span>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    hudAudio.playToggle(!device.state);
                    onToggleDevice(device.id);
                  }}
                  className={`w-full py-2 px-3 rounded-lg border font-mono text-xs font-bold tracking-widest uppercase flex items-center justify-center gap-2 transition-all ${
                    device.state
                      ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)] text-[var(--theme-primary)] shadow-[0_0_12px_var(--theme-glow)]'
                      : 'bg-black/30 border-[var(--theme-border)] text-[#9ab1d4] hover:border-[var(--theme-primary)] hover:text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{device.state ? 'STANDBY' : 'WAKE'}</span>
                </button>
              </div>
            </div>
          );

        })}
      </div>

    </div>
  );
};
