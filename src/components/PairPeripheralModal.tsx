import React, { useState, useEffect } from 'react';
import { X, Bluetooth, Plus, RefreshCw, Headphones, Smartphone, Mouse, Keyboard, Speaker } from 'lucide-react';
import { hudAudio } from '../utils/audioSynth';

interface BtDevice {
  id: string;
  name: string;
  address: string;
  status: string;
  type: string;
}

interface PairPeripheralModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPairItem: (item: { id: string; name: string; status: 'Paired' | 'Connected'; battery?: number }) => void;
}

const TYPE_ICON: Record<string, React.FC<any>> = {
  Audio: Headphones,
  Phone: Smartphone,
  Mouse: Mouse,
  Keyboard: Keyboard,
  Speaker: Speaker,
};

export const PairPeripheralModal: React.FC<PairPeripheralModalProps> = ({
  isOpen,
  onClose,
  onPairItem,
}) => {
  const [customName, setCustomName] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [osDevices, setOsDevices] = useState<BtDevice[]>([]);
  const [loadingOs, setLoadingOs] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Fetch OS-level Bluetooth devices from server when modal opens
  useEffect(() => {
    if (!isOpen) return;
    fetchOsDevices();
  }, [isOpen]);

  const fetchOsDevices = async () => {
    setLoadingOs(true);
    setScanError(null);
    try {
      const res = await fetch('/api/bluetooth-devices');
      if (res.ok) {
        const data = await res.json();
        setOsDevices(data.devices || []);
      } else {
        setScanError('Server unavailable');
      }
    } catch {
      setScanError('Could not reach E.D.I.T.H. server');
    } finally {
      setLoadingOs(false);
    }
  };

  const handleWebBluetoothScan = async () => {
    hudAudio.playBeep(980, 0.06);
    setIsScanning(true);
    setScanError(null);

    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      try {
        const device = await (navigator as any).bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: ['battery_service', 'device_information'],
        });

        if (device?.name) {
          hudAudio.playActivation();
          const newDev: BtDevice = {
            id: `web-${Date.now()}`,
            name: device.name,
            address: '',
            status: 'Connected',
            type: 'Peripheral',
          };
          setOsDevices(prev => [newDev, ...prev.filter(d => d.name !== device.name)]);
          onPairItem({ id: newDev.id, name: device.name, status: 'Connected', battery: 100 });
        }
      } catch (err: any) {
        if (err?.name !== 'NotFoundError') {
          setScanError('Web Bluetooth scan cancelled or denied.');
        }
      } finally {
        setIsScanning(false);
      }
    } else {
      setScanError('Web Bluetooth API not supported in this browser.');
      setIsScanning(false);
    }
  };

  const handlePair = (item: BtDevice) => {
    hudAudio.playActivation();
    onPairItem({ id: `p-${Date.now()}`, name: item.name, status: 'Paired' });
    // Mark as paired in list
    setOsDevices(prev => prev.map(d => d.id === item.id ? { ...d, status: 'Paired' } : d));
  };

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    hudAudio.playActivation();
    onPairItem({ id: `p-${Date.now()}`, name: customName.trim(), status: 'Connected', battery: 98 });
    setCustomName('');
    onClose();
  };

  if (!isOpen) return null;

  const connectedDevices = osDevices.filter(d => d.status === 'Connected');
  const pairedDevices = osDevices.filter(d => d.status !== 'Connected');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="hud-panel w-full max-w-lg p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/97 shadow-[0_0_60px_rgba(0,0,0,0.9)] font-mono text-xs">

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--theme-border)]/40 mb-5">
          <div className="flex items-center gap-2 text-white font-sans font-bold text-lg">
            <Bluetooth className="w-5 h-5 text-[var(--theme-primary)]" />
            <span>G.J.V Peripheral Discovery</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-[#7e96b8] hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">

          {/* OS-Detected Devices */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#7e96b8] uppercase tracking-wider text-[10px] font-bold">
                System Bluetooth Devices
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { hudAudio.playBeep(880, 0.04); fetchOsDevices(); }}
                  disabled={loadingOs}
                  className="px-2.5 py-1 rounded bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/40 text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/20 font-bold uppercase flex items-center gap-1 transition-all text-[10px]"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingOs ? 'animate-spin' : ''}`} />
                  <span>Rescan</span>
                </button>
                <button
                  onClick={handleWebBluetoothScan}
                  disabled={isScanning}
                  className="px-2.5 py-1 rounded bg-[var(--theme-primary)]/20 border border-[var(--theme-primary)] text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/30 font-bold uppercase flex items-center gap-1 transition-all text-[10px]"
                >
                  <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>{isScanning ? 'SCANNING...' : 'SCAN NEW'}</span>
                </button>
              </div>
            </div>

            {loadingOs ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 rounded-xl bg-[#0a1a2e] border border-[var(--theme-border)]/40 animate-pulse" />
                ))}
              </div>
            ) : scanError ? (
              <div className="py-3 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px]">
                {scanError}
              </div>
            ) : osDevices.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar">
                {/* Connected */}
                {connectedDevices.length > 0 && (
                  <>
                    <div className="text-[9px] text-[var(--theme-primary)] uppercase tracking-widest font-bold px-1 mt-1">● Connected</div>
                    {connectedDevices.map(item => {
                      const Icon = TYPE_ICON[item.type] || Bluetooth;
                      return (
                        <div key={item.id} className="p-3 rounded-xl bg-[var(--theme-primary)]/5 border border-[var(--theme-primary)]/30 flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-1.5 rounded-lg bg-[var(--theme-primary)]/15 text-[var(--theme-primary)] shrink-0">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-white font-bold block truncate text-[11px]">{item.name}</span>
                              {item.address && <span className="text-[9px] text-[#445870]">{item.address}</span>}
                            </div>
                          </div>
                          <span className="text-[var(--theme-primary)] font-bold text-[10px] shrink-0 ml-2">LIVE</span>
                        </div>
                      );
                    })}
                  </>
                )}

                {/* Paired / Available */}
                {pairedDevices.length > 0 && (
                  <>
                    <div className="text-[9px] text-[#5c7291] uppercase tracking-widest font-bold px-1 mt-2">○ Paired / Available</div>
                    {pairedDevices.map(item => {
                      const Icon = TYPE_ICON[item.type] || Bluetooth;
                      return (
                        <div key={item.id} className="p-3 rounded-xl bg-black/30 border border-[var(--theme-border)]/40 flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-1.5 rounded-lg bg-[#152336] text-[#7e96b8] shrink-0">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-white font-bold block truncate text-[11px]">{item.name}</span>
                              {item.address && <span className="text-[9px] text-[#445870]">{item.address}</span>}
                              {item.type && item.type !== 'Peripheral' && (
                                <span className="text-[9px] text-[#445870]"> · {item.type}</span>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => handlePair(item)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--theme-primary)]/15 border border-[var(--theme-primary)]/50 text-[var(--theme-primary)] font-bold uppercase hover:bg-[var(--theme-primary)] hover:text-[#05070a] transition-all text-[10px] shrink-0 ml-2"
                          >
                            Pair
                          </button>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            ) : (
              <div className="py-5 text-center text-[#445870] font-mono text-[10px] italic rounded-xl border border-[var(--theme-border)]/30 bg-black/20">
                No Bluetooth devices detected on this system.<br />
                Click <span className="text-[var(--theme-primary)]">SCAN NEW</span> to discover nearby devices.
              </div>
            )}
          </div>

          {/* Custom Manual Entry */}
          <form onSubmit={handleCustomAdd} className="pt-4 border-t border-[var(--theme-border)]/40">
            <label className="block text-[#7e96b8] uppercase mb-2 text-[10px] tracking-wider">
              Manual G.J.V Hardware Registration:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Veronica Hulkbuster Bay, Mark LXXXV Suit"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors placeholder-[#3a5068] text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--theme-primary)] text-[#05070a] font-bold uppercase hover:brightness-110 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="pt-4 mt-4 flex items-center justify-between border-t border-[var(--theme-border)]/40">
          <span className="text-[#3a5068] text-[9px] font-mono">E.D.I.T.H. PERIPHERAL LINK v2.0</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--theme-border)] text-[#9ab1d4] hover:text-white hover:border-[var(--theme-primary)]/50 uppercase text-[10px] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
