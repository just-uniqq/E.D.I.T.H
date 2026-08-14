import React, { useState } from 'react';
import { X, Sparkles, Clock, Mic, Compass, ShieldAlert } from 'lucide-react';
import { Automation } from '../types';
import { hudAudio } from '../utils/audioSynth';

interface AddAutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddAutomation: (auto: Automation) => void;
  nextIndex: string;
}

export const AddAutomationModal: React.FC<AddAutomationModalProps> = ({
  isOpen,
  onClose,
  onAddAutomation,
  nextIndex,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState<Automation['triggerType']>('time');
  const [triggerText, setTriggerText] = useState('Time: 06:30 AM');
  const [protocol1Target, setProtocol1Target] = useState('All Lights');
  const [protocol1Action, setProtocol1Action] = useState('ON 100%');
  const [protocol2Target, setProtocol2Target] = useState('Security Doors');
  const [protocol2Action, setProtocol2Action] = useState('SECURED');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    hudAudio.playActivation();
    const newAuto: Automation = {
      id: `auto-${Date.now()}`,
      index: nextIndex,
      title: title.trim(),
      description: description.trim() || 'Custom automated system routine protocol.',
      isEnabled: true,
      iconName: triggerType === 'time' ? 'Sun' : triggerType === 'voice' ? 'Music' : 'ShieldAlert',
      triggerType,
      triggerText: triggerText.trim() || 'Manual Trigger',
      executionProtocols: [
        { target: protocol1Target, action: protocol1Action, icon: 'Lightbulb' },
        { target: protocol2Target, action: protocol2Action, icon: 'Lock' },
      ],
      lastRunTime: 'Never',
    };

    onAddAutomation(newAuto);
    onClose();
    setTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="hud-panel w-full max-w-lg p-6 rounded-2xl border border-[var(--theme-border)] bg-[#071424]/95 shadow-[0_0_40px_rgba(0,0,0,0.8)]">
        
        <div className="flex items-center justify-between pb-4 border-b border-[var(--theme-border)]/40 mb-5">
          <div className="flex items-center gap-2 text-white font-sans font-bold text-lg">
            <Sparkles className="w-5 h-5 text-[var(--theme-primary)]" />
            <span>Create System Routine</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#7e96b8] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
          <div>
            <label className="block text-[#7e96b8] tracking-wider uppercase mb-1">
              Routine Designation
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Lab Standby Protocol"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#7e96b8] tracking-wider uppercase mb-1">
                Trigger Archetype
              </label>
              <select
                value={triggerType}
                onChange={(e) => {
                  const type = e.target.value as Automation['triggerType'];
                  setTriggerType(type);
                  if (type === 'time') setTriggerText('Time: 06:30 AM');
                  if (type === 'voice') setTriggerText('Voice: "Standby"');
                  if (type === 'geofence') setTriggerText('Geo-fence: Compound Entry');
                  if (type === 'threat') setTriggerText('Threat Level > Normal');
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-[#050b16] border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)]"
              >
                <option value="time">Temporal (Clock / Time)</option>
                <option value="voice">Vocal Command</option>
                <option value="geofence">Spatial / Geo-fence</option>
                <option value="threat">Threat / Sentry Sensor</option>
              </select>
            </div>

            <div>
              <label className="block text-[#7e96b8] tracking-wider uppercase mb-1">
                Trigger Condition String
              </label>
              <input
                type="text"
                value={triggerText}
                onChange={(e) => setTriggerText(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-black/40 border border-[var(--theme-border)] text-white focus:outline-none focus:border-[var(--theme-primary)]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-black/30 border border-[var(--theme-border)]/40 space-y-3">
            <span className="text-[11px] font-bold text-[var(--theme-primary)] uppercase tracking-wider block">
              Execution Protocol Steps
            </span>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-[#7e96b8] block mb-1">Step 1 Target</label>
                <input
                  type="text"
                  value={protocol1Target}
                  onChange={(e) => setProtocol1Target(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-black/50 border border-[var(--theme-border)] text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#7e96b8] block mb-1">Step 1 Action</label>
                <input
                  type="text"
                  value={protocol1Action}
                  onChange={(e) => setProtocol1Action(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-black/50 border border-[var(--theme-border)] text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-[#7e96b8] block mb-1">Step 2 Target</label>
                <input
                  type="text"
                  value={protocol2Target}
                  onChange={(e) => setProtocol2Target(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-black/50 border border-[var(--theme-border)] text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#7e96b8] block mb-1">Step 2 Action</label>
                <input
                  type="text"
                  value={protocol2Action}
                  onChange={(e) => setProtocol2Action(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-black/50 border border-[var(--theme-border)] text-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--theme-border)]/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--theme-border)] text-[#9ab1d4] hover:text-white uppercase"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[var(--theme-primary)] text-[#05070a] font-bold uppercase tracking-wider shadow-[0_0_15px_var(--theme-primary)] hover:scale-105 transition-transform"
            >
              Arm Routine
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
