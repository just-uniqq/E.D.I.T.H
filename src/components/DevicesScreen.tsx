import React, { useState } from 'react';
import { 
  Search, 
  RefreshCw,
  Plus
} from 'lucide-react';
import { Device } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface DevicesScreenProps {
  devices: Device[];
  onToggleDevice: (deviceId: string) => void;
  onOpenAddDeviceModal: () => void;
}

export const DevicesScreen: React.FC<DevicesScreenProps> = ({
  devices,
  onToggleDevice,
  onOpenAddDeviceModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [rebootingId, setRebootingId] = useState<string | null>(null);

  const filtered = devices.filter(d => {
    if (filterType !== 'all' && d.type !== filterType) return false;
    if (searchQuery && !d.name.toLowerCase().includes(searchQuery.toLowerCase()) && !d.room.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalWatts = devices.reduce((sum, d) => sum + (d.state ? (d.powerWatts || 0) : 0), 0);

  const handleReboot = (id: string) => {
    hudAudio.playActivation();
    setRebootingId(id);
    setTimeout(() => {
      setRebootingId(null);
    }, 1800);
  };

  return (
    <div id="devices-registry-screen" className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[var(--theme-primary)]/80 uppercase mb-1">
            <span className="w-6 h-[1px] bg-[var(--theme-primary)]" />
            <span>STARK TECH REGISTRY</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-sans uppercase">
            DEVICES MATRIX
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[#081527] border border-[var(--theme-border)] font-mono text-xs text-[#9ab1d4]">
            GRID LOAD: <span className="text-[var(--theme-primary)] font-bold">{totalWatts}W</span>
          </div>

          <button
            onClick={onOpenAddDeviceModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--theme-primary)] bg-[var(--theme-primary)]/15 hover:bg-[var(--theme-primary)]/25 text-white font-mono text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_15px_var(--theme-glow)]"
          >
            <Plus className="w-4 h-4 text-[var(--theme-primary)]" />
            <span>ADD DEVICE</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c7291]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search device name, room, protocol..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071424] border border-[var(--theme-border)] text-sm font-mono text-white placeholder-[#5c7291] focus:outline-none focus:border-[var(--theme-primary)]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {['all', 'light', 'climate', 'lock', 'reactor', 'defense', 'vehicle'].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono tracking-wider uppercase transition-all whitespace-nowrap ${
                filterType === type
                  ? 'bg-[var(--theme-primary)] text-[#05070a] font-bold shadow-[0_0_10px_var(--theme-primary)]'
                  : 'bg-[#081527] text-[#7e96b8] border border-[var(--theme-border)] hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Matrix Table */}
      <div className="hud-panel rounded-2xl border border-[var(--theme-border)] overflow-hidden bg-[#071424]/80 shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-black/40 border-b border-[var(--theme-border)] text-[#7e96b8] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-semibold">ID</th>
                <th className="py-3.5 px-4 font-semibold">Device Designation</th>
                <th className="py-3.5 px-4 font-semibold">Sector / Room</th>
                <th className="py-3.5 px-4 font-semibold">Protocol Link</th>
                <th className="py-3.5 px-4 font-semibold">State</th>
                <th className="py-3.5 px-4 font-semibold">IP Address</th>
                <th className="py-3.5 px-4 font-semibold">Power Draw</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-border)]/30">
              {filtered.map((device) => {
                const isRebooting = rebootingId === device.id;
                const isDemo = device.connectionStatus === 'SIMULATED/DEMO' || device.adapterProtocol === 'demo';

                return (
                  <tr key={device.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-4 font-bold text-[var(--theme-primary)]">{device.index}</td>
                    <td className="py-4 px-4 font-sans font-bold text-white text-sm">
                      <div className="flex items-center gap-2">
                        <span>{device.name}</span>
                        {device.subStatus && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] border border-[var(--theme-primary)]/30">
                            {device.subStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#9ab1d4]">{device.room}</td>
                    <td className="py-4 px-4">
                      {isDemo ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
                          DEMO
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] border border-[var(--theme-primary)]/30 uppercase">
                          {device.adapterProtocol || 'WIFI'}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        device.state
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${device.state ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                        {device.state ? 'ACTIVE' : 'STANDBY'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-[#7e96b8]">{device.ipAddress || '192.168.1.100'}</td>
                    <td className="py-4 px-4 text-white font-medium">
                      {device.state ? `${device.powerWatts || 40}W` : '0W'}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleReboot(device.id)}
                          title="Soft Reboot Firmware"
                          disabled={isRebooting}
                          className="p-1.5 rounded-lg border border-[var(--theme-border)] text-[#7e96b8] hover:text-[var(--theme-primary)] hover:border-[var(--theme-primary)] transition-colors"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isRebooting ? 'animate-spin text-[var(--theme-primary)]' : ''}`} />
                        </button>
                        <button
                          onClick={() => {
                            hudAudio.playToggle(!device.state);
                            onToggleDevice(device.id);
                          }}
                          className={`px-3 py-1 rounded-lg border font-bold uppercase text-[10px] tracking-wider transition-colors ${
                            device.state
                              ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)] text-[var(--theme-primary)]'
                              : 'bg-black/30 border-[var(--theme-border)] text-[#7e96b8] hover:text-white'
                          }`}
                        >
                          {device.state ? 'Power Off' : 'Engage'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
