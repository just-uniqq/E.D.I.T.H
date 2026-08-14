import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Mic, MicOff, Sparkles } from 'lucide-react';
import { Device } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface AddDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDevice: (device: Device) => void;
  nextIndex: string;
  onSpeak?: (text: string, onEnd?: () => void) => void;
}

type VocalStep = 'idle' | 'awaiting_name' | 'awaiting_type' | 'awaiting_room' | 'done';

const DEVICE_TYPES: { value: Device['type']; label: string }[] = [
  { value: 'light', label: 'Light / Illumination' },
  { value: 'climate', label: 'Climate / AC / HVAC' },
  { value: 'lock', label: 'Security Lock' },
  { value: 'media', label: 'Media / Display' },
  { value: 'reactor', label: 'Arc Reactor Aux' },
  { value: 'defense', label: 'Defense Turret / Camera' },
  { value: 'vehicle', label: 'Stark Vehicle' },
];

const ROOMS = ['Living Room', 'Bedroom', 'Perimeter', 'My Lab', 'Workshop', 'Garage'];

function resolveTypeFromSpeech(text: string): Device['type'] | null {
  const t = text.toLowerCase();
  if (t.includes('light') || t.includes('lamp') || t.includes('illumin')) return 'light';
  if (t.includes('ac') || t.includes('climate') || t.includes('cool') || t.includes('hvac') || t.includes('temp')) return 'climate';
  if (t.includes('lock') || t.includes('door') || t.includes('secur')) return 'lock';
  if (t.includes('tv') || t.includes('media') || t.includes('display') || t.includes('screen')) return 'media';
  if (t.includes('reactor') || t.includes('arc') || t.includes('power')) return 'reactor';
  if (t.includes('defense') || t.includes('turret') || t.includes('camera') || t.includes('sentry')) return 'defense';
  if (t.includes('vehicle') || t.includes('car') || t.includes('suit') || t.includes('jet')) return 'vehicle';
  return null;
}

function resolveRoomFromSpeech(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes('living')) return 'Living Room';
  if (t.includes('bedroom') || t.includes('bed room')) return 'Bedroom';
  if (t.includes('perimeter') || t.includes('outside') || t.includes('exterior')) return 'Perimeter';
  if (t.includes('lab')) return 'My Lab';
  if (t.includes('workshop') || t.includes('work shop')) return 'Workshop';
  if (t.includes('garage')) return 'Garage';
  return null;
}

export const AddDeviceModal: React.FC<AddDeviceModalProps> = ({
  isOpen,
  onClose,
  onAddDevice,
  nextIndex,
  onSpeak,
}) => {
  const [name, setName] = useState('');
  const [room, setRoom] = useState('Living Room');
  const [type, setType] = useState<Device['type']>('light');
  const [powerWatts, setPowerWatts] = useState('60');

  const [vocalStep, setVocalStep] = useState<VocalStep>('idle');
  const [isListeningVocal, setIsListeningVocal] = useState(false);
  const [vocalPrompt, setVocalPrompt] = useState('');
  const [interimText, setInterimText] = useState('');

  // Refs to avoid stale closures in async vocal chain
  const recognitionRef = useRef<any>(null);
  const nameRef = useRef('');
  const typeRef = useRef<Device['type']>('light');
  const roomRef = useRef('Living Room');

  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (onSpeak) {
      onSpeak(text, onEnd);
    } else {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.85;
      utter.pitch = 0.8;
      window.speechSynthesis.speak(utter);
      if (onEnd) {
        const approxDuration = Math.max(1500, text.split(' ').length * 400);
        utter.onend = onEnd;
        setTimeout(() => { if (onEnd) onEnd(); }, approxDuration + 200);
      }
    }
  }, [onSpeak]);

  const stopVocalListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    setIsListeningVocal(false);
    setInterimText('');
  }, []);

  const startVocalListening = useCallback((onResult: (transcript: string) => void) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      // Fallback: just proceed with empty/default
      setTimeout(() => onResult(''), 300);
      return;
    }
    stopVocalListening();
    hudAudio.playBeep(980, 0.04);

    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => setIsListeningVocal(true);
    recognition.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      const text = last[0].transcript;
      if (last.isFinal) {
        setInterimText('');
        recognition.onend = null; // prevent double-fire
        onResult(text.trim());
      } else {
        setInterimText(text);
      }
    };
    recognition.onerror = () => {
      setIsListeningVocal(false);
      setInterimText('');
    };
    recognition.onend = () => {
      setIsListeningVocal(false);
      setInterimText('');
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [stopVocalListening]);

  // ----- vocal guided chain functions (use refs to avoid stale state) -----

  const doConfirmAndAdd = useCallback((devName: string, devType: Device['type'], devRoom: string) => {
    const defaultWatts = devType === 'defense' ? 120 : devType === 'climate' ? 450 : 60;
    const newDevice: Device = {
      id: `dev-${Date.now()}`,
      index: nextIndex,
      name: devName.trim() || 'New Stark Peripheral',
      room: devRoom,
      type: devType,
      state: true,
      value: devType === 'light' ? 80 : devType === 'climate' ? 22 : undefined,
      unit: devType === 'light' ? '%' : devType === 'climate' ? '°C' : undefined,
      subStatus: devType === 'climate' ? 'COOLING' : devType === 'lock' ? 'SECURED' : 'ONLINE',
      isOnline: true,
      powerWatts: defaultWatts,
      ipAddress: `192.168.1.${Math.floor(110 + Math.random() * 80)}`,
    };

    hudAudio.playActivation();
    setVocalStep('done');

    const confirmMsg = `${devName} has been registered in ${devRoom}, sir. Device is now online.`;
    setVocalPrompt(confirmMsg);
    speak(confirmMsg);

    onAddDevice(newDevice);
    setTimeout(() => onClose(), 1400);
  }, [nextIndex, onAddDevice, onClose, speak]);

  const doAskForRoom = useCallback((devType: Device['type']) => {
    typeRef.current = devType;
    setType(devType);
    setVocalStep('awaiting_room');
    const prompt = "Which room or sector? Say living room, bedroom, garage, my lab, workshop, or perimeter.";
    setVocalPrompt(prompt);
    speak(prompt, () => {
      startVocalListening((text) => {
        const resolved = resolveRoomFromSpeech(text) || 'Living Room';
        roomRef.current = resolved;
        setRoom(resolved);
        doConfirmAndAdd(nameRef.current, typeRef.current, resolved);
      });
    });
  }, [speak, startVocalListening, doConfirmAndAdd]);

  const doAskForType = useCallback(() => {
    setVocalStep('awaiting_type');
    const prompt = "What type of device is it? Say light, climate, lock, media, defense, reactor, or vehicle.";
    setVocalPrompt(prompt);
    speak(prompt, () => {
      startVocalListening((text) => {
        const resolved = resolveTypeFromSpeech(text);
        if (resolved) {
          doAskForRoom(resolved);
        } else {
          // Retry once
          const retry = "I didn't catch that. Please say light, climate, lock, media, defense, reactor, or vehicle.";
          setVocalPrompt(retry);
          speak(retry, () => startVocalListening((t2) => {
            doAskForRoom(resolveTypeFromSpeech(t2) || 'light');
          }));
        }
      });
    });
  }, [speak, startVocalListening, doAskForRoom]);

  const doAskForName = useCallback(() => {
    setVocalStep('awaiting_name');
    const prompt = "What is the name of the new device, sir?";
    setVocalPrompt(prompt);
    speak(prompt, () => {
      startVocalListening((text) => {
        // Clean noise words from spoken name
        const cleaned = text
          .replace(/\b(call it|name it|it's called|its|the|device|add|new|register|it)\b/gi, '')
          .trim();
        const formatted = cleaned
          .split(' ')
          .filter(Boolean)
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ') || 'New Stark Peripheral';
        nameRef.current = formatted;
        setName(formatted);
        hudAudio.playActivation();
        doAskForType();
      });
    });
  }, [speak, startVocalListening, doAskForType]);

  // Start vocal flow when modal opens
  useEffect(() => {
    if (isOpen) {
      nameRef.current = '';
      typeRef.current = 'light';
      roomRef.current = 'Living Room';
      setName('');
      setRoom('Living Room');
      setType('light');
      setPowerWatts('60');
      setVocalStep('idle');
      setVocalPrompt('');
      setInterimText('');

      const timer = setTimeout(() => doAskForName(), 450);
      return () => clearTimeout(timer);
    } else {
      stopVocalListening();
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    stopVocalListening();
    doConfirmAndAdd(name, type, room);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      style={{ animation: 'fadeIn 0.2s ease' }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--theme-border)] bg-[#071424]/97 shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--theme-border)]/40">
          <div className="flex items-center gap-2 text-white font-sans font-bold text-lg">
            <Sparkles className="w-5 h-5 text-[var(--theme-primary)]" />
            <span>Register New Stark Peripheral</span>
          </div>
          <button
            onClick={() => { stopVocalListening(); onClose(); }}
            className="p-1 rounded-lg text-[#7e96b8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Vocal Listening Banner */}
        {vocalStep !== 'idle' && vocalStep !== 'done' && (
          <div className={`mx-6 mt-4 px-4 py-3 rounded-xl border flex items-start gap-3 transition-all duration-300 ${
            isListeningVocal
              ? 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_18px_rgba(16,185,129,0.25)]'
              : 'border-[var(--theme-primary)]/40 bg-[var(--theme-primary)]/5'
          }`}>
            <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${
              isListeningVocal
                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 animate-pulse'
                : 'bg-[var(--theme-primary)]/10 border-[var(--theme-primary)]/40 text-[var(--theme-primary)]'
            }`}>
              {isListeningVocal ? <Mic className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-mono text-[var(--theme-primary)] uppercase tracking-widest mb-0.5 font-bold">
                {isListeningVocal ? '● LISTENING — SPEAK NOW' : 'E.D.I.T.H. VOCAL GUIDE'}
              </div>
              <p className="text-sm text-white font-sans leading-relaxed">
                {isListeningVocal && interimText
                  ? <em className="text-[var(--theme-primary)] not-italic">"{interimText}"</em>
                  : vocalPrompt}
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleManualSubmit} className="p-6 space-y-4 font-mono text-xs">
          {/* Device Name */}
          <div>
            <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5">
              Device Name
              {isListeningVocal && vocalStep === 'awaiting_name' && (
                <span className="ml-2 text-emerald-400 animate-pulse font-bold">● LISTENING</span>
              )}
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder={isListeningVocal && vocalStep === 'awaiting_name'
                  ? 'Listening for name...'
                  : 'e.g. Lab Arc Reactor Alpha'}
                value={name}
                onChange={(e) => { setName(e.target.value); nameRef.current = e.target.value; }}
                className={`w-full px-3.5 py-2.5 rounded-lg bg-black/40 border text-white focus:outline-none transition-colors placeholder:text-[#455970] ${
                  isListeningVocal && vocalStep === 'awaiting_name'
                    ? 'border-emerald-400/60 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                    : 'border-[var(--theme-border)] focus:border-[var(--theme-primary)]'
                }`}
              />
              {isListeningVocal && vocalStep === 'awaiting_name' && (
                <Mic className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400 animate-pulse" />
              )}
            </div>
          </div>

          {/* Type & Room */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5">
                Device Type
                {isListeningVocal && vocalStep === 'awaiting_type' && (
                  <span className="ml-1 text-emerald-400 animate-pulse">●</span>
                )}
              </label>
              <select
                value={type}
                onChange={(e) => { const t = e.target.value as Device['type']; setType(t); typeRef.current = t; }}
                className={`w-full px-3 py-2.5 rounded-lg bg-[#050b16] border text-white focus:outline-none transition-colors ${
                  isListeningVocal && vocalStep === 'awaiting_type'
                    ? 'border-emerald-400/60'
                    : 'border-[var(--theme-border)] focus:border-[var(--theme-primary)]'
                }`}
              >
                {DEVICE_TYPES.map(dt => (
                  <option key={dt.value} value={dt.value}>{dt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5">
                Sector / Room
                {isListeningVocal && vocalStep === 'awaiting_room' && (
                  <span className="ml-1 text-emerald-400 animate-pulse">●</span>
                )}
              </label>
              <select
                value={room}
                onChange={(e) => { setRoom(e.target.value); roomRef.current = e.target.value; }}
                className={`w-full px-3 py-2.5 rounded-lg bg-[#050b16] border text-white focus:outline-none transition-colors ${
                  isListeningVocal && vocalStep === 'awaiting_room'
                    ? 'border-emerald-400/60'
                    : 'border-[var(--theme-border)] focus:border-[var(--theme-primary)]'
                }`}
              >
                {ROOMS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Power */}
          <div>
            <label className="block text-[#7e96b8] tracking-wider uppercase mb-1.5">Power Rating (Watts)</label>
            <input
              type="number"
              value={powerWatts}
              onChange={(e) => setPowerWatts(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 flex items-center justify-between gap-3 border-t border-[var(--theme-border)]/40">
            <button
              type="button"
              onClick={() => { stopVocalListening(); doAskForName(); }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-mono font-bold uppercase tracking-wider transition-all ${
                isListeningVocal
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                  : 'bg-[#0a1626] border-[var(--theme-border)] text-[#9ab1d4] hover:border-[var(--theme-primary)] hover:text-white'
              }`}
            >
              {isListeningVocal ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isListeningVocal ? 'LISTENING...' : 'VOCAL GUIDE'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { stopVocalListening(); onClose(); }}
                className="px-4 py-2 rounded-lg border border-[var(--theme-border)] text-[#9ab1d4] hover:text-white uppercase text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[var(--theme-primary)] text-[#05070a] font-bold uppercase tracking-wider shadow-[0_0_15px_var(--theme-primary)] hover:scale-105 transition-transform text-xs"
              >
                Link Device
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
