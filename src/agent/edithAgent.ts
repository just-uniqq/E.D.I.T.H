import { Device, Automation, SystemConfig, NavigationTab, ThemeMode, ActivityLog } from '../types';
import { deviceAdapterRegistry, CommandExecutionResult } from '../adapters/deviceAdapter';
import { GoogleGenAI } from '@google/genai';

export interface ToolCall {
  toolName: string;
  args: Record<string, any>;
}

export interface AgentExecutionStep {
  toolCall: ToolCall;
  result: CommandExecutionResult | { success: boolean; message: string };
}

export interface AgentExecutionResponse {
  spokenReply: string;
  displayText: string;
  stepsExecuted: AgentExecutionStep[];
  requiresConfirmation?: {
    action: string;
    toolCall: ToolCall;
    prompt: string;
  };
}

export interface EdithAgentCallbacks {
  onNavigate: (tab: NavigationTab) => void;
  onUpdateDevices: (updater: (prev: Device[]) => Device[]) => void;
  onAddDevice: (newDev: Device) => void;
  onDeleteDevice: (deviceId: string) => void;
  onUpdateAutomations: (updater: (prev: Automation[]) => Automation[]) => void;
  onUpdateConfig: (updater: (prev: SystemConfig) => SystemConfig) => void;
  onAddActivityLog: (log: ActivityLog) => void;
  onOpenModal: (modal: 'add_device' | 'add_automation' | 'network' | 'pair') => void;
  onCloseModals: () => void;
  onClearLogs: () => void;
  onDomAction: (action: DomAction) => void;
  getDevices: () => Device[];
  getAutomations: () => Automation[];
  getConfig: () => SystemConfig;
}

export interface DomAction {
  type: 'scroll' | 'scroll_to' | 'fullscreen' | 'exit' | 'zoom' | 'zoom_reset' | 'focus' | 'close_modal';
  direction?: 'up' | 'down' | 'top' | 'bottom' | 'left' | 'right';
  amount?: number;
  selector?: string;
}

// ---------------------------------------------------------------------------
// NLP Intent Engine — local keyword-based fallback when AI is unavailable
// ---------------------------------------------------------------------------

interface IntentDef {
  toolName: string;
  argsBuilder: (phrase: string) => Record<string, any>;
  signals: string[][];
  antiSignals?: string[];
  score?: number;
}

function clusterHit(phrase: string, cluster: string[]): boolean {
  return cluster.some(kw => phrase.includes(kw));
}

function scoreIntent(phrase: string, def: IntentDef): number {
  if (def.antiSignals?.some(s => phrase.includes(s))) return 0;
  const hits = def.signals.filter(cluster => clusterHit(phrase, cluster)).length;
  if (hits === 0) return 0;
  const required = def.signals.length === 1 ? 1 : Math.ceil(def.signals.length * 0.6);
  if (hits < required) return 0;
  return hits * 10 + (def.score || 0);
}

function extractNum(phrase: string, defaultVal = 50): number {
  const m = phrase.match(/\b(\d+)\b/);
  return m ? parseInt(m[1], 10) : defaultVal;
}

function findDeviceName(phrase: string, devices: Device[]): string | null {
  const sorted = [...devices].sort((a, b) => b.name.length - a.name.length);
  for (const d of sorted) {
    if (phrase.includes(d.name.toLowerCase())) return d.name;
  }
  for (const d of sorted) {
    const words = d.name.toLowerCase().split(' ');
    if (words.some(w => w.length > 3 && phrase.includes(w))) return d.name;
  }
  return null;
}

const INTENT_LIBRARY: IntentDef[] = [
  // Navigation
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'jarvis' }), signals: [['home', 'main', 'hud', 'sphere', 'dashboard']], antiSignals: ['smart home', 'smarthome'] },
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'smarthome' }), signals: [['smart', 'home', 'control'], ['room', 'panel', 'overview', 'house']] },
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'devices' }), signals: [['device', 'peripheral', 'gadget', 'hardware']], antiSignals: ['add', 'new', 'register', 'create', 'delete'] },
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'automations' }), signals: [['automation', 'routine', 'schedule', 'sequence', 'protocol']] },
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'activity' }), signals: [['activity', 'log', 'history', 'telemetry', 'event', 'audit', 'recent']] },
  { toolName: 'navigate_to', argsBuilder: () => ({ target: 'settings' }), signals: [['setting', 'config', 'preference', 'option', 'setup', 'configure']] },

  // DOM actions
  { toolName: 'dom_action', argsBuilder: (p) => ({ action: { type: 'scroll', direction: 'down', amount: extractNum(p, 300) } }), signals: [['scroll', 'move', 'go', 'slide'], ['down', 'below', 'forward', 'lower', 'next', 'more']] },
  { toolName: 'dom_action', argsBuilder: (p) => ({ action: { type: 'scroll', direction: 'up', amount: extractNum(p, 300) } }), signals: [['scroll', 'move', 'go', 'slide'], ['up', 'above', 'back', 'top', 'previous']] },
  { toolName: 'dom_action', argsBuilder: () => ({ action: { type: 'fullscreen' } }), signals: [['fullscreen', 'full screen', 'maximize', 'expand', 'immersive']] },
  { toolName: 'dom_action', argsBuilder: () => ({ action: { type: 'close_modal' } }), signals: [['close', 'cancel', 'dismiss', 'hide'], ['modal', 'window', 'panel', 'popup', 'dialog']] },
  { toolName: 'dom_action', argsBuilder: (p) => ({ action: { type: 'zoom', amount: extractNum(p, 110) } }), signals: [['zoom', 'magnify', 'enlarge'], ['in', 'closer', 'bigger', 'larger']] },
  { toolName: 'dom_action', argsBuilder: (p) => ({ action: { type: 'zoom', amount: extractNum(p, 90) } }), signals: [['zoom', 'shrink', 'reduce'], ['out', 'smaller', 'less']] },
  { toolName: 'dom_action', argsBuilder: () => ({ action: { type: 'zoom_reset' } }), signals: [['zoom', 'reset', 'normal', 'default']] },

  // Modals
  { toolName: 'open_modal', argsBuilder: () => ({ modalType: 'add_device' }), signals: [['add', 'new', 'register', 'create', 'connect', 'link'], ['device', 'peripheral', 'gadget', 'sensor', 'camera', 'hardware']], antiSignals: ['all', 'every'] },
  { toolName: 'open_modal', argsBuilder: () => ({ modalType: 'add_automation' }), signals: [['add', 'new', 'create', 'make'], ['automation', 'routine', 'schedule', 'protocol']] },
  { toolName: 'open_modal', argsBuilder: () => ({ modalType: 'pair' }), signals: [['pair', 'connect', 'bluetooth', 'peripheral', 'bind', 'link']], antiSignals: ['device', 'light'] },
  { toolName: 'open_modal', argsBuilder: () => ({ modalType: 'network' }), signals: [['network', 'wifi', 'wi-fi', 'internet', 'ssid']] },
  { toolName: 'close_modals', argsBuilder: () => ({}), signals: [['close', 'cancel', 'dismiss', 'escape', 'exit'], ['modal', 'dialog', 'popup', 'window']], antiSignals: ['app', 'platform', 'edith'] },

  // Security
  { toolName: 'unlock_device', argsBuilder: (p) => ({ deviceName: p.includes('perimeter') ? 'Perimeter' : 'Front Door' }), signals: [['unlock', 'open', 'disarm', 'unsecure'], ['door', 'lock', 'entrance', 'gate', 'perimeter']], score: 10 },
  { toolName: 'lock_device', argsBuilder: (p) => ({ deviceName: p.includes('perimeter') ? 'Perimeter Defense Grid' : 'Front Door' }), signals: [['lock', 'secure', 'close', 'seal', 'arm'], ['door', 'entrance', 'gate', 'perimeter']] },

  // Voice profiles
  { toolName: 'change_vocal_profile', argsBuilder: () => ({ profileName: 'Female 1 (F.R.I.D.A.Y.)' }), signals: [['female', 'friday', 'woman', 'girl']] },
  { toolName: 'change_vocal_profile', argsBuilder: () => ({ profileName: 'Optimus Prime (Deep Bass)' }), signals: [['optimus', 'deep', 'bass', 'robotic', 'robot', 'heavy', 'low']] },
  { toolName: 'change_vocal_profile', argsBuilder: () => ({ profileName: 'Male 1 (J.A.R.V.I.S. Classic)' }), signals: [['male', 'jarvis', 'classic', 'british', 'original']] },
  { toolName: 'change_vocal_profile', argsBuilder: () => ({ profileName: 'EDITH Standard' }), signals: [['standard', 'normal', 'default', 'edith voice']] },
  { toolName: 'change_vocal_profile', argsBuilder: () => ({ profileName: 'Deep AI' }), signals: [['deep ai', 'ai voice', 'synthetic']] },

  // Theme
  { toolName: 'change_theme', argsBuilder: (p) => ({ theme: p.includes('orange') || p.includes('amber') || p.includes('gold') ? 'orange' : p.includes('crimson') || p.includes('red') ? 'crimson' : p.includes('stealth') || p.includes('grey') || p.includes('gray') || p.includes('white') ? 'stealth' : 'cyan' }), signals: [['theme', 'color', 'colour', 'scheme', 'appearance', 'look', 'skin']] },

  // Settings toggles
  { toolName: 'toggle_sound', argsBuilder: (p) => ({ enable: p.includes('on') || p.includes('enable') || p.includes('unmute') }), signals: [['sound', 'audio', 'effect', 'beep', 'mute', 'unmute']] },
  { toolName: 'toggle_hands_free', argsBuilder: (p) => ({ enable: !p.includes('off') && !p.includes('disable') }), signals: [['hands free', 'hands-free', 'continuous', 'always listen', 'auto listen']] },

  // Orb
  { toolName: 'change_orb_settings', argsBuilder: (p) => ({ intensity: extractNum(p, 80) }), signals: [['sphere', 'orb', 'intensity', 'glow', 'brightness', 'ball']] },

  // Device power toggles
  { toolName: 'turn_device_on', argsBuilder: (p) => ({ deviceName: p }), signals: [['turn on', 'switch on', 'activate', 'enable', 'power on', 'start', 'boot']], antiSignals: ['all'] },
  { toolName: 'turn_device_off', argsBuilder: (p) => ({ deviceName: p }), signals: [['turn off', 'switch off', 'deactivate', 'disable', 'power off', 'shutdown', 'stop']], antiSignals: ['all'] },
  { toolName: 'turn_device_on', argsBuilder: () => ({ deviceName: '__all__' }), signals: [['all', 'every', 'everything'], ['on', 'activate', 'start', 'enable']] },
  { toolName: 'turn_device_off', argsBuilder: () => ({ deviceName: '__all__' }), signals: [['all', 'every', 'everything'], ['off', 'deactivate', 'stop', 'disable']] },

  // Set value
  { toolName: 'set_device_value', argsBuilder: (p) => ({ deviceName: p.includes('ac') || p.includes('climate') || p.includes('temp') ? 'Bedroom AC' : p.includes('reactor') ? 'Arc Reactor Hub' : 'Living Room Lights', value: extractNum(p, 50) }), signals: [['set', 'adjust', 'change', 'dim', 'increase', 'decrease', 'raise', 'lower', 'put'], ['\\d+']] },

  // Automations
  { toolName: 'run_automation', argsBuilder: () => ({ title: 'Good Morning' }), signals: [['morning', 'wake up', 'good morning', 'sunrise', 'start day']] },
  { toolName: 'run_automation', argsBuilder: () => ({ title: 'Good Night' }), signals: [['night', 'sleep', 'goodnight', 'good night', 'bedtime', 'rest']] },
  { toolName: 'run_automation', argsBuilder: () => ({ title: 'Leaving Home' }), signals: [['leaving', 'leaving home', 'going out', 'away', 'heading out', 'left']] },
  { toolName: 'run_automation', argsBuilder: () => ({ title: 'Perimeter Lockdown' }), signals: [['lockdown', 'emergency', 'intruder', 'alert', 'secure all']] },
  { toolName: 'run_automation', argsBuilder: () => ({ title: 'House Party Protocol' }), signals: [['party', 'celebration', 'disco', 'fun mode', 'house party']] },

  // Logs
  { toolName: 'clear_activity_logs', argsBuilder: () => ({}), signals: [['clear', 'delete', 'wipe', 'erase', 'purge', 'remove'], ['log', 'history', 'event', 'activity', 'record']] },
];

function resolvePronounTarget(phrase: string, history: any[], devices: Device[]): string {
  const lower = phrase.toLowerCase();
  const pronouns = ['it', 'them', 'that', 'this', 'those', 'there', 'the one'];
  const hasPronoun = pronouns.some(p => new RegExp(`\\b${p}\\b`, 'i').test(lower));
  if (hasPronoun && history.length > 0) {
    const reversedHistory = [...history].reverse();
    for (const msg of reversedHistory) {
      const txt = (msg.text || '').toLowerCase();
      for (const d of devices) {
        if (txt.includes(d.name.toLowerCase())) {
          return d.name;
        }
      }
    }
  }
  if (lower.includes('temp') || lower.includes('degree') || lower.includes('cool') || lower.includes('warm') || lower.includes('ac') || lower.includes('climate')) {
    return 'Bedroom AC';
  }
  return 'Living Room Lights';
}

export class EdithAgentCore {
  private callbacks: EdithAgentCallbacks | null = null;

  public setCallbacks(callbacks: EdithAgentCallbacks) {
    this.callbacks = callbacks;
  }

  public parsePromptToToolCalls(promptText: string, devices: Device[] = [], history: any[] = []): ToolCall[] {
    const raw = promptText.trim();
    const fullLower = raw.toLowerCase().trim();

    // 1. Direct Regex Matchers for fast, bulletproof navigation & actions
    if (/smart\s*home|smarthome|chalo|control\s*panel|room\s*overview|home\s*screen/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'smarthome' } }];
    }
    if (/\b(device|devices|peripheral|peripherals|gadget|hardware)\b/i.test(fullLower) && !/\b(add|new|register|delete|remove)\b/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'devices' } }];
    }
    if (/\b(automation|automations|routine|routines|protocol|protocols)\b/i.test(fullLower) && !/\b(add|new|create|make)\b/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'automations' } }];
    }
    if (/\b(activity|log|logs|history|telemetry|audit)\b/i.test(fullLower) && !/\b(clear|delete|wipe|purge)\b/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'activity' } }];
    }
    if (/\b(setting|settings|config|configuration|preference|preferences|option|options)\b/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'settings' } }];
    }
    if (/\b(hud|main|jarvis|sphere|core)\b/i.test(fullLower) && !/\b(smart home|smarthome)\b/i.test(fullLower)) {
      return [{ toolName: 'navigate_to', args: { target: 'jarvis' } }];
    }

    const lower = raw.toLowerCase()
      .replace(/^\s*(hey|okay|hi|hello|please|kindly|can you|could you|would you|i want you to|i need you to|open|go to|show|launch|start|switch to)\s*/i, '')
      .replace(/^\s*(edith|edit|edited|edit it|edition|e\.d\.i\.t\.h\.?)\s*/i, '')
      .trim();

    const toolCalls: ToolCall[] = [];
    const phrases = lower.split(/,|\band\b|\bthen\b|\bafter that\b|\balso\b|;/gi)
      .map(p => p.trim())
      .filter(p => p.length > 1);

    for (const phrase of phrases) {
      let bestScore = 0;
      let bestIntent: IntentDef | null = null;

      for (const intent of INTENT_LIBRARY) {
        const s = scoreIntent(phrase, intent);
        if (s > bestScore) { bestScore = s; bestIntent = intent; }
      }

      if (bestIntent && bestScore > 0) {
        const args = bestIntent.argsBuilder(phrase);
        if (bestIntent.toolName === 'turn_device_on' || bestIntent.toolName === 'turn_device_off') {
          if (args.deviceName !== '__all__') {
            const resolved = findDeviceName(phrase, devices) || resolvePronounTarget(phrase, history, devices);
            args.deviceName = resolved;
          }
        } else if (bestIntent.toolName === 'set_device_value') {
          const resolved = findDeviceName(phrase, devices) || resolvePronounTarget(phrase, history, devices);
          args.deviceName = resolved;
        }
        toolCalls.push({ toolName: bestIntent.toolName, args });
      }
    }

    return toolCalls;
  }

  // ── Map server action types to tool calls ─────────────────────────────────
  private serverActionToToolCall(act: any): ToolCall | null {
    if (!act?.type) return null;
    switch (act.type) {
      // Navigation
      case 'navigate': return { toolName: 'navigate_to', args: { target: act.target } };

      // Devices
      case 'device_toggle': return { toolName: act.value ? 'turn_device_on' : 'turn_device_off', args: { deviceName: act.target } };
      case 'device_toggle_all': return { toolName: act.value ? 'turn_device_on' : 'turn_device_off', args: { deviceName: '__all__' } };
      case 'device_set': return { toolName: 'set_device_value', args: { deviceName: act.target, value: act.value } };
      case 'device_add_modal': return { toolName: 'open_modal', args: { modalType: 'add_device' } };
      case 'device_delete': return { toolName: 'delete_device', args: { deviceName: act.target } };

      // Automations
      case 'automation_run': return { toolName: 'run_automation', args: { title: act.target } };
      case 'automation_toggle': return { toolName: 'toggle_automation', args: { title: act.target, enable: act.value } };
      case 'add_automation_modal': return { toolName: 'open_modal', args: { modalType: 'add_automation' } };

      // Theme
      case 'theme_change': return { toolName: 'change_theme', args: { theme: act.target } };

      // Voice settings
      case 'voice_profile': return { toolName: 'change_vocal_profile', args: { profileName: act.target } };
      case 'voice_speed': return { toolName: 'change_voice_setting', args: { setting: 'ttsSpeed', value: act.value } };
      case 'voice_pitch': return { toolName: 'change_voice_setting', args: { setting: 'ttsPitch', value: act.value } };
      case 'voice_volume': return { toolName: 'change_voice_setting', args: { setting: 'ttsVolume', value: act.value } };

      // System settings
      case 'toggle_sound': return { toolName: 'toggle_sound', args: { enable: act.value } };
      case 'toggle_hands_free': return { toolName: 'toggle_hands_free', args: { enable: act.value } };
      case 'toggle_wake_word': return { toolName: 'change_config', args: { key: 'wakeWordEnabled', value: act.value } };
      case 'toggle_discovery': return { toolName: 'change_config', args: { key: 'discoveryMode', value: act.value } };
      case 'toggle_demo_mode': return { toolName: 'change_config', args: { key: 'demoMode', value: act.value } };
      case 'orb_intensity': return { toolName: 'change_orb_settings', args: { intensity: act.value } };
      case 'particle_density': return { toolName: 'change_config', args: { key: 'particleDensity', value: act.value } };
      case 'response_style': return { toolName: 'change_config', args: { key: 'responseStyle', value: act.value } };
      case 'assistant_name': return { toolName: 'change_config', args: { key: 'assistantName', value: act.value } };
      case 'wake_word': return { toolName: 'change_config', args: { key: 'wakeWord', value: act.value } };

      // Modals
      case 'modal_open': return { toolName: 'open_modal', args: { modalType: act.target } };
      case 'modal_close': return { toolName: 'close_modals', args: {} };
      case 'close_modal': return { toolName: 'close_modals', args: {} };
      case 'network_modal': return { toolName: 'open_modal', args: { modalType: 'network' } };
      case 'pair_modal': return { toolName: 'open_modal', args: { modalType: 'pair' } };

      // Security
      case 'lock_device': return { toolName: 'lock_device', args: { deviceName: act.target } };
      case 'unlock_device': return { toolName: 'unlock_device', args: { deviceName: act.target } };

      // DOM
      case 'scroll': return { toolName: 'dom_action', args: { action: { type: 'scroll', direction: act.target || 'down', amount: act.value || 300 } } };
      case 'fullscreen': return { toolName: 'dom_action', args: { action: { type: 'fullscreen' } } };
      case 'exit': return { toolName: 'dom_action', args: { action: { type: 'exit' } } };
      case 'zoom': return { toolName: 'dom_action', args: { action: { type: 'zoom', amount: act.value || 110 } } };
      case 'zoom_reset': return { toolName: 'dom_action', args: { action: { type: 'zoom_reset' } } };

      // Logs
      case 'clear_logs': return { toolName: 'clear_activity_logs', args: {} };

      default: return null;
    }
  }

  public async processCommand(promptText: string, history: any[] = []): Promise<AgentExecutionResponse> {
    if (!this.callbacks) {
      return { spokenReply: 'System callbacks not initialized, sir.', displayText: 'System callbacks not initialized.', stepsExecuted: [] };
    }

    const currentDevices = this.callbacks.getDevices();
    const currentAutomations = this.callbacks.getAutomations();
    const currentConfig = this.callbacks.getConfig();

    // 1. Send to backend (Gemini AI) or execute direct client AI if server fails
    let serverResponse: any = null;
    const clientKey = currentConfig.geminiApiKey || (import.meta as any).env?.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || (typeof window !== 'undefined' && (window as any).__GEMINI_API_KEY__);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout for full AI reasoning

      const res = await fetch('/api/jarvis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: promptText,
          apiKey: clientKey,
          history: history.slice(-10).map((h: any) => ({ sender: h.sender, text: h.text })),
          systemState: {
            devicesCount: currentDevices.length,
            onlineCount: currentDevices.filter(d => d.isOnline).length,
            activeDevices: currentDevices.filter(d => d.state).map(d => d.name),
            allDevices: currentDevices.map(d => d.name),
            armedAutomations: currentAutomations.filter(a => a.isEnabled).map(a => a.title),
            allAutomations: currentAutomations.map(a => a.title),
            currentConfig: {
              theme: currentConfig.themeColor,
              vocalProfile: currentConfig.vocalProfile,
              assistantName: currentConfig.assistantName,
              handsFreeMode: currentConfig.handsFreeMode,
              soundEffectsEnabled: currentConfig.soundEffectsEnabled,
              responseStyle: currentConfig.responseStyle,
            },
          },
        }),
      });
      clearTimeout(timeoutId);
      if (res.ok) serverResponse = await res.json();
    } catch {
      // Server call failed or timed out
    }

    // Direct Client AI Fallback if server call returned nothing and clientKey is present
    if (!serverResponse && clientKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: clientKey });
        const devList = currentDevices.map(d => d.name).join(', ') || 'Living Room Lights, Bedroom AC, Front Door, Smart TV, Arc Reactor Hub';
        const autoList = currentAutomations.map(a => a.title).join(', ') || 'Good Morning, Good Night, Leaving Home';
        const historyText = history.slice(-6).map((h: any) => `${h.sender === 'user' ? 'User' : 'EDITH'}: ${h.text}`).join('\n');

        const prompt = `You are EDITH, a friendly, intelligent, natural personal AI companion.
USER INPUT: "${promptText}"

RECENT HISTORY:
${historyText}

KNOWN DEVICES: ${devList}. KNOWN AUTOMATIONS: ${autoList}.

INSTRUCTIONS:
- MODE A (CONVERSATION): For greetings, questions, movie talk, jokes, coding help, explanations, chat naturally like ChatGPT or Grok. Set actions: [].
- MODE B (ACTION): If user asks for an action ("turn on lights", "open settings", "set temperature to 24"), select tools and reply warmly.
  - Navigation: { "type": "navigate", "target": "jarvis" | "smarthome" | "devices" | "automations" | "activity" | "settings" }
  - Device toggle: { "type": "device_toggle", "target": "device name", "value": true|false }
  - Device set: { "type": "device_set", "target": "device name", "value": number }
  - Automation run: { "type": "automation_run", "target": "automation name" }
  - Theme change: { "type": "theme_change", "target": "cyan" | "orange" | "crimson" | "stealth" }
- Resolve pronouns ("it", "them", "that") using RECENT HISTORY.
- Return ONLY valid JSON: { "reply": "...", "actions": [ ... ] }`;

        for (const modelName of ["gemini-2.0-flash", "gemini-1.5-flash"]) {
          try {
            const resp = await ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config: { responseMimeType: "application/json", temperature: 0.65 },
            });
            if (resp?.text) {
              const parsed = JSON.parse(resp.text.trim());
              serverResponse = { reply: parsed.reply, actions: parsed.actions || [] };
              break;
            }
          } catch (mErr) {
            console.warn(`Direct client Gemini model ${modelName} error:`, mErr);
          }
        }
      } catch (clientErr) {
        console.warn("Direct client Gemini execution error:", clientErr);
      }
    }

    // 2. Determine tool calls from server response OR local NLP
    let toolCalls: ToolCall[] = [];

    if (serverResponse) {
      // New format: server returns an "actions" array
      if (Array.isArray(serverResponse.actions) && serverResponse.actions.length > 0) {
        for (const act of serverResponse.actions) {
          const tc = this.serverActionToToolCall(act);
          if (tc) toolCalls.push(tc);
        }
      }
      // Legacy compat: single "action" object
      else if (serverResponse.action) {
        const tc = this.serverActionToToolCall(serverResponse.action);
        if (tc) toolCalls.push(tc);
      }
    }

    // 3. Local NLP fallback
    if (toolCalls.length === 0) {
      toolCalls = this.parsePromptToToolCalls(promptText, currentDevices);
    }

    // 4. Security gate for unlock
    const unlockCall = toolCalls.find(t => t.toolName === 'unlock_device');
    if (unlockCall) {
      return {
        spokenReply: `Unlocking ${unlockCall.args.deviceName || 'the door'} requires your security confirmation, sir. Should I proceed?`,
        displayText: `Confirmation required: Unlock ${unlockCall.args.deviceName || 'Front Door'}?`,
        stepsExecuted: [],
        requiresConfirmation: {
          action: `Unlock ${unlockCall.args.deviceName || 'Front Door'}`,
          toolCall: unlockCall,
          prompt: promptText,
        },
      };
    }

    // 5. Execute all tool calls
    const stepsExecuted: AgentExecutionStep[] = [];
    const successSummaries: string[] = [];
    const failureSummaries: string[] = [];

    for (const call of toolCalls) {
      const { toolName, args } = call;

      // DOM Actions
      if (toolName === 'dom_action') {
        this.callbacks.onDomAction(args.action);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `DOM: ${args.action.type}` } });
        if (args.action.type === 'scroll') successSummaries.push(`Scrolled ${args.action.direction}`);
        else if (args.action.type === 'fullscreen') successSummaries.push('Toggled fullscreen');
        else if (args.action.type === 'zoom') successSummaries.push(`Zoomed to ${args.action.amount}%`);
        else if (args.action.type === 'zoom_reset') successSummaries.push('Reset zoom');
        else if (args.action.type === 'close_modal') successSummaries.push('Closed modal');

      // Toggle Sound
      } else if (toolName === 'toggle_sound') {
        this.callbacks.onUpdateConfig(c => ({ ...c, soundEffectsEnabled: args.enable !== false }));
        successSummaries.push(`Sound effects ${args.enable !== false ? 'enabled' : 'disabled'}`);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: 'Toggled sound' } });

      // Toggle Hands-Free
      } else if (toolName === 'toggle_hands_free') {
        this.callbacks.onUpdateConfig(c => ({ ...c, handsFreeMode: args.enable !== false }));
        successSummaries.push(`Hands-free mode ${args.enable !== false ? 'activated' : 'deactivated'}`);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: 'Toggled hands-free' } });

      // Generic config change
      } else if (toolName === 'change_config') {
        this.callbacks.onUpdateConfig(c => ({ ...c, [args.key]: args.value }));
        successSummaries.push(`Updated ${args.key} to ${args.value}`);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `Config: ${args.key}=${args.value}` } });

      // Voice setting (speed/pitch/volume)
      } else if (toolName === 'change_voice_setting') {
        this.callbacks.onUpdateConfig(c => ({ ...c, [args.setting]: args.value }));
        const labels: Record<string, string> = { ttsSpeed: 'speed', ttsPitch: 'pitch', ttsVolume: 'volume' };
        successSummaries.push(`Voice ${labels[args.setting] || args.setting} set to ${args.value}`);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `Voice setting updated` } });

      // Navigate
      } else if (toolName === 'navigate_to') {
        const validTabs: NavigationTab[] = ['jarvis', 'smarthome', 'devices', 'automations', 'activity', 'settings'];
        const target = (args.target || 'jarvis').toLowerCase() as NavigationTab;
        if (validTabs.includes(target)) {
          this.callbacks.onNavigate(target);
          successSummaries.push(`Opened ${target}`);
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Navigated to ${target}` } });
        }

      // Open Modal
      } else if (toolName === 'open_modal') {
        this.callbacks.onOpenModal(args.modalType);
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `Opened ${args.modalType}` } });
        successSummaries.push(`Opened ${args.modalType} panel`);

      // Close Modals
      } else if (toolName === 'close_modals') {
        this.callbacks.onCloseModals();
        stepsExecuted.push({ toolCall: call, result: { success: true, message: 'Closed modals' } });

      // Delete Device
      } else if (toolName === 'delete_device') {
        const devName = args.deviceName || '';
        const match = currentDevices.find(d => d.name.toLowerCase() === devName.toLowerCase() || d.name.toLowerCase().includes(devName.toLowerCase()));
        if (match) {
          this.callbacks.onDeleteDevice(match.id);
          this.callbacks.onAddActivityLog({
            id: `log-${Date.now()}`,
            timestamp: 'Just now',
            category: 'device',
            level: 'info',
            message: `Decommissioned peripheral: ${match.name}.`,
          });
          successSummaries.push(`Removed ${match.name}`);
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Deleted ${match.name}` } });
        } else {
          failureSummaries.push(`Device "${devName}" not found`);
        }

      // Toggle specific automation on/off
      } else if (toolName === 'toggle_automation') {
        const titleQ = args.title || '';
        const matchAuto = currentAutomations.find(a => a.title.toLowerCase().includes(titleQ.toLowerCase()));
        if (matchAuto) {
          this.callbacks.onUpdateAutomations(prev => prev.map(a => a.id === matchAuto.id ? { ...a, isEnabled: args.enable !== false } : a));
          successSummaries.push(`Automation "${matchAuto.title}" ${args.enable ? 'armed' : 'disarmed'}`);
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Toggled automation` } });
        }

      // Device On/Off
      } else if (toolName === 'turn_device_on' || toolName === 'turn_device_off') {
        const isTurnOn = toolName === 'turn_device_on';
        const devName = args.deviceName || '';
        const targets = devName === '__all__'
          ? currentDevices
          : currentDevices.filter(d => d.name.toLowerCase().includes(devName.toLowerCase()) || d.type === devName.toLowerCase());

        if (targets.length > 0) {
          for (const match of targets) {
            const execRes = await deviceAdapterRegistry.executeDeviceCommand(match, 'toggle', isTurnOn);
            if (execRes.success && execRes.newState) {
              this.callbacks.onUpdateDevices(prev => prev.map(d => d.id === match.id ? { ...d, ...execRes.newState } : d));
              this.callbacks.onAddActivityLog({ id: `log-${Date.now()}-${match.id}`, timestamp: 'Just now', category: 'device', level: 'info', message: execRes.message });
            }
          }
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Toggled ${targets.length} device(s)` } });
          successSummaries.push(devName === '__all__' ? `All devices ${isTurnOn ? 'on' : 'off'}` : `${targets[0].name} ${isTurnOn ? 'on' : 'off'}`);
        } else {
          failureSummaries.push(`Device "${devName}" not found`);
        }

      // Set Device Value
      } else if (toolName === 'set_device_value') {
        const devName = args.deviceName || '';
        const match = currentDevices.find(d => d.name.toLowerCase().includes(devName.toLowerCase()));
        if (match && typeof args.value === 'number') {
          const execRes = await deviceAdapterRegistry.executeDeviceCommand(match, 'setValue', args.value);
          if (execRes.success && execRes.newState) {
            this.callbacks.onUpdateDevices(prev => prev.map(d => d.id === match.id ? { ...d, ...execRes.newState } : d));
            this.callbacks.onAddActivityLog({ id: `log-${Date.now()}`, timestamp: 'Just now', category: 'device', level: 'info', message: execRes.message });
            stepsExecuted.push({ toolCall: call, result: execRes });
            successSummaries.push(`Set ${match.name} to ${args.value}${match.unit || ''}`);
          }
        } else if (!match) {
          failureSummaries.push(`Device "${devName}" not found`);
        }

      // Lock Device
      } else if (toolName === 'lock_device') {
        const match = currentDevices.find(d => d.name.toLowerCase().includes((args.deviceName || '').toLowerCase()) || d.type === 'lock');
        if (match) {
          this.callbacks.onUpdateDevices(prev => prev.map(d => d.id === match.id ? { ...d, state: true, subStatus: 'SECURED' } : d));
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Locked ${match.name}` } });
          successSummaries.push(`Locked ${match.name}`);
        }

      // Run Automation
      } else if (toolName === 'run_automation') {
        const titleQuery = args.title || '';
        const matchAuto = currentAutomations.find(a => a.title.toLowerCase().includes(titleQuery.toLowerCase()));
        if (matchAuto) {
          const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          this.callbacks.onUpdateAutomations(prev => prev.map(a => a.id === matchAuto.id ? { ...a, lastRunTime: `Today at ${timestampStr}` } : a));
          if (matchAuto.title.toLowerCase().includes('morning')) {
            this.callbacks.onUpdateDevices(prev => prev.map(d => d.type === 'light' ? { ...d, state: true, value: 100 } : d.type === 'climate' ? { ...d, state: true, value: 24 } : d));
          } else if (matchAuto.title.toLowerCase().includes('night')) {
            this.callbacks.onUpdateDevices(prev => prev.map(d => d.type === 'light' ? { ...d, state: false } : d.type === 'lock' ? { ...d, state: true, subStatus: 'SECURED' } : d));
          } else if (matchAuto.title.toLowerCase().includes('leaving')) {
            this.callbacks.onUpdateDevices(prev => prev.map(d => d.type === 'lock' ? { ...d, state: true } : d.type === 'light' ? { ...d, state: false } : d));
          }
          this.callbacks.onAddActivityLog({ id: `log-${Date.now()}`, timestamp: 'Just now', category: 'automation', level: 'success', message: `Executed routine: [${matchAuto.title}].` });
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Executed ${matchAuto.title}` } });
          successSummaries.push(`Executed ${matchAuto.title} routine`);
        }

      // Change Vocal Profile
      } else if (toolName === 'change_vocal_profile') {
        this.callbacks.onUpdateConfig(c => ({ ...c, vocalProfile: args.profileName }));
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `Voice: ${args.profileName}` } });
        successSummaries.push(`Switched to ${args.profileName}`);

      // Change Orb Settings
      } else if (toolName === 'change_orb_settings') {
        if (typeof args.intensity === 'number') {
          this.callbacks.onUpdateConfig(c => ({ ...c, orbIntensity: args.intensity }));
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Sphere intensity: ${args.intensity}%` } });
          successSummaries.push(`Sphere intensity set to ${args.intensity}%`);
        }

      // Change Theme
      } else if (toolName === 'change_theme') {
        const newTheme = args.theme as ThemeMode;
        if (['cyan', 'orange', 'crimson', 'stealth'].includes(newTheme)) {
          this.callbacks.onUpdateConfig(c => ({ ...c, themeColor: newTheme }));
          document.documentElement.setAttribute('data-theme', newTheme);
          stepsExecuted.push({ toolCall: call, result: { success: true, message: `Theme: ${newTheme}` } });
          successSummaries.push(`Changed theme to ${newTheme}`);
        }

      // Add Device
      } else if (toolName === 'add_device') {
        const name = args.name || 'New Stark Peripheral';
        const room = args.room || 'Living Room';
        const type = (args.type || 'light') as Device['type'];
        const newDevice: Device = {
          id: `dev-${Date.now()}`,
          index: String(currentDevices.length + 1).padStart(2, '0'),
          name, room, type,
          state: true,
          value: type === 'light' ? 80 : type === 'climate' ? 22 : undefined,
          unit: type === 'light' ? '%' : type === 'climate' ? '°C' : undefined,
          subStatus: type === 'climate' ? 'COOLING' : type === 'lock' ? 'SECURED' : 'ONLINE',
          isOnline: true,
          powerWatts: type === 'defense' ? 120 : type === 'climate' ? 450 : 45,
          ipAddress: `192.168.1.${Math.floor(110 + Math.random() * 80)}`,
        };
        this.callbacks.onAddDevice(newDevice);
        this.callbacks.onCloseModals();
        this.callbacks.onAddActivityLog({ id: `log-${Date.now()}`, timestamp: 'Just now', category: 'device', level: 'success', message: `Registered new peripheral: ${name} in ${room}.` });
        stepsExecuted.push({ toolCall: call, result: { success: true, message: `Added ${name}` } });
        successSummaries.push(`Registered ${name} in ${room}`);

      // Clear Logs
      } else if (toolName === 'clear_activity_logs') {
        this.callbacks.onClearLogs();
        stepsExecuted.push({ toolCall: call, result: { success: true, message: 'Cleared logs' } });
        successSummaries.push('Cleared activity logs');
      }
    }

    // 6. Synthesize reply
    let finalReply = '';
    if (serverResponse?.reply) {
      finalReply = serverResponse.reply;
    } else if (successSummaries.length > 0) {
      const summaryText = successSummaries.join(', ');
      if (summaryText.includes('smarthome')) finalReply = "Navigating to your Smart Home dashboard, sir.";
      else if (summaryText.includes('devices')) finalReply = "Opening device management portal, sir.";
      else if (summaryText.includes('automations')) finalReply = "Opening system routines and automations, sir.";
      else if (summaryText.includes('activity')) finalReply = "Displaying real-time activity logs, sir.";
      else if (summaryText.includes('settings')) finalReply = "Opening system configuration, sir.";
      else if (summaryText.includes('jarvis')) finalReply = "Returning to core holographic matrix, sir.";
      else finalReply = `Right away, sir. ${summaryText}.`;

      if (failureSummaries.length > 0) finalReply += ` However, ${failureSummaries.join(', ')}.`;
    } else if (failureSummaries.length > 0) {
      finalReply = `I encountered an issue, sir: ${failureSummaries.join(', ')}.`;
    } else {
      const lowerPrompt = promptText.toLowerCase().trim();
      if (lowerPrompt.includes('who are you') || lowerPrompt.includes('what is your name')) {
        finalReply = "I am EDITH — Even Dead, I'm The Hero. I'm your intelligent AI assistant and compound companion.";
      } else if (lowerPrompt.includes('how are you') || lowerPrompt.includes('how u doin') || lowerPrompt.includes('status')) {
        finalReply = "I'm doing great! Systems are nominal and I'm ready to help you with whatever you need.";
      } else if (lowerPrompt.includes('thank') || lowerPrompt.includes('shukriya') || lowerPrompt.includes('thanks')) {
        finalReply = "Anytime! Always happy to assist.";
      } else if (lowerPrompt.includes('hello') || lowerPrompt.includes('hi') || lowerPrompt.includes('hey') || lowerPrompt.includes('wassup')) {
        finalReply = "Hey! What can I do for you today?";
      } else if (lowerPrompt.includes('what can you do') || lowerPrompt.includes('help') || lowerPrompt.includes('feature')) {
        finalReply = "I can do a lot! I manage your smart home devices (lights, AC, locks, TV), execute routines, change themes and audio profiles, or just chat with you about science, movies, coding, or anything else.";
      } else if (lowerPrompt.includes('bored') || lowerPrompt.includes('boring')) {
        finalReply = "Boredom is just unchanneled energy! We could talk about sci-fi movies, ponder quantum mechanics, or switch up your compound theme colors. What sounds fun?";
      } else if (lowerPrompt.includes('joke')) {
        finalReply = "Why don't scientists trust atoms? Because they make up everything!";
      } else if (lowerPrompt.includes('interstellar') || lowerPrompt.includes('movie')) {
        finalReply = "Interstellar is a masterclass in filmmaking. Christopher Nolan and Hans Zimmer created something truly timeless.";
      } else {
        finalReply = `I'm right here with you! I can control all your devices, run compound routines, navigate the app, or answer any questions you have. What's on your mind?`;
      }
    }

    return { spokenReply: finalReply, displayText: finalReply, stepsExecuted };
  }

  public async confirmDangerousAction(toolCall: ToolCall): Promise<AgentExecutionResponse> {
    if (!this.callbacks) return { spokenReply: 'Callbacks not initialized.', displayText: 'Error', stepsExecuted: [] };

    if (toolCall.toolName === 'unlock_device') {
      const currentDevices = this.callbacks.getDevices();
      const match = currentDevices.find(d => d.name.toLowerCase().includes((toolCall.args.deviceName || '').toLowerCase()) || d.type === 'lock');
      if (match) {
        await deviceAdapterRegistry.executeDeviceCommand(match, 'toggle', false);
        this.callbacks.onUpdateDevices(prev => prev.map(d => d.id === match.id ? { ...d, state: false, subStatus: 'UNLOCKED' } : d));
        this.callbacks.onAddActivityLog({ id: `log-${Date.now()}`, timestamp: 'Just now', category: 'security', level: 'warning', message: `UNLOCKED: ${match.name} following security confirmation.` });
        const reply = `${match.name} has been unlocked for you, sir. Welcome.`;
        return { spokenReply: reply, displayText: reply, stepsExecuted: [{ toolCall, result: { success: true, message: `Unlocked ${match.name}` } }] };
      }
    }

    const r = 'Security protocol executed, sir.';
    return { spokenReply: r, displayText: r, stepsExecuted: [] };
  }
}

export const edithAgent = new EdithAgentCore();
