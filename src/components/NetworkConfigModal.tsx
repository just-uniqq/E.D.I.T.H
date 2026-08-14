import React, { useState } from 'react';
import { X, Wifi, Shield, Lock, Activity, Check, RefreshCw } from 'lucide-react';
import { hudAudio } from '../utils/audioSynth';

interface NetworkConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  networkSsid: string;
  onSaveNetwork: (ssid: string) => void;
}

export const NetworkConfigModal: React.FC<NetworkConfigModalProps> = ({
  isOpen,
  onClose,
  networkSsid,
  onSaveNetwork,
}) => {
  const [ssid, setSsid] = useState(networkSsid);
  const [dnsServer, setDnsServer] = useState('10.0.0.254 (Quantum DNS)');
  const [isScanning, setIsScanning] = useState(false);

  if (!isOpen) return null;

  const handleScan = () => {
    hudAudio.playActivation();
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
    }, 1500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    hudAudio.playBeep(980, 0.06);
    onSaveNetwork(ssid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="hud-panel w-full max-w-md p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/95 shadow-[0_0_40px_rgba(0,0,0,0.8)] font-mono text-xs">
        
        <div className="flex items-center justify-between pb-4 border-b border-[var(--theme-border)]/40 mb-5">
          <div className="flex items-center gap-2 text-white font-sans font-bold text-lg">
            <Wifi className="w-5 h-5 text-[var(--theme-primary)]" />
            <span>Network Protocols & Security</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-[#7e96b8] hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[#7e96b8] uppercase mb-1">Active Network SSID</label>
            <input
              type="text"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#7e96b8] uppercase mb-1">Subnet Gateway</label>
              <input
                type="text"
                disabled
                value="10.0.0.1"
                className="w-full px-3.5 py-2 rounded bg-black/50 border border-[var(--theme-border)]/40 text-[#9ab1d4]"
              />
            </div>
            <div>
              <label className="block text-[#7e96b8] uppercase mb-1">Latency</label>
              <input
                type="text"
                disabled
                value="2.4 ms (Fiber-Direct)"
                className="w-full px-3.5 py-2 rounded bg-black/50 border border-[var(--theme-border)]/40 text-emerald-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#7e96b8] uppercase mb-1">Encryption Cypher</label>
            <div className="p-3 rounded-lg bg-black/40 border border-[var(--theme-border)] flex items-center justify-between text-[#9ab1d4]">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[var(--theme-primary)]" />
                <span>AES-256-GCM (Quantum Shielded)</span>
              </div>
              <span className="text-emerald-400 font-bold">ACTIVE</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleScan}
              disabled={isScanning}
              className="flex items-center gap-1.5 text-[#9ab1d4] hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-[var(--theme-primary)]' : ''}`} />
              <span>{isScanning ? 'Scanning Spectrum...' : 'Scan Nearby Beacons'}</span>
            </button>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--theme-border)]/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--theme-border)] text-[#9ab1d4] hover:text-white uppercase"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[var(--theme-primary)] text-[#05070a] font-bold uppercase tracking-wider shadow-[0_0_15px_var(--theme-primary)] hover:scale-105 transition-transform"
            >
              Apply Config
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
