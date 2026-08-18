export type ThemeMode = 'orange' | 'cyan' | 'crimson' | 'stealth';

export type NavigationTab = 'jarvis' | 'smarthome' | 'devices' | 'automations' | 'activity' | 'settings';

export type DeviceConnectionStatus = 'CONNECTED' | 'AVAILABLE' | 'UNAVAILABLE' | 'SIMULATED/DEMO';
export type DeviceAdapterProtocol = 'wifi' | 'bluetooth' | 'mqtt' | 'rest' | 'homeassistant' | 'demo';

export interface Device {
  id: string;
  index: string;
  name: string;
  room: string;
  type: 'light' | 'climate' | 'lock' | 'media' | 'defense' | 'reactor' | 'vehicle' | 'custom';
  state: boolean;
  value?: number; // e.g. 78% for brightness, 22 for temp
  unit?: string; // e.g. '%', '°C'
  subStatus?: string; // e.g. 'COOLING', 'SECURED', 'STANDBY', 'OPTIMAL'
  isOnline: boolean;
  powerWatts?: number;
  ipAddress?: string;
  connectionStatus?: DeviceConnectionStatus;
  adapterProtocol?: DeviceAdapterProtocol;
}

export interface Automation {
  id: string;
  index: string;
  title: string;
  description?: string;
  isEnabled: boolean;
  iconName: string;
  triggerType: 'time' | 'voice' | 'geofence' | 'sensor' | 'threat';
  triggerText: string;
  executionProtocols: Array<{
    target: string;
    action: string;
    icon?: string;
  }>;
  lastRunTime?: string;
}

export type ResponseStyle = 'Professional' | 'Calm' | 'Concise' | 'Friendly' | 'Cinematic';

export interface SystemConfig {
  assistantName: string;
  vocalProfile: string;
  wakeWord: string;
  wakeWordEnabled: boolean;
  handsFreeMode: boolean;
  ttsSpeed: number; // 0.5 to 1.5
  ttsPitch: number; // 0.1 to 2.0
  ttsVolume: number; // 0.0 to 1.0
  responseStyle: ResponseStyle;
  orbIntensity: number;
  particleDensity: 'Low' | 'Medium' | 'High';
  themeColor: ThemeMode;
  networkSsid: string;
  ipAddress: string;
  discoveryMode: boolean;
  pairedPeripherals: Array<{
    id: string;
    name: string;
    status: 'Paired' | 'Connected' | 'Standby';
    battery?: number;
  }>;
  soundEffectsEnabled: boolean;
  demoMode: boolean;
  geminiApiKey?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  category: 'security' | 'voice' | 'automation' | 'system' | 'device';
  level: 'info' | 'warning' | 'critical' | 'success';
  message: string;
  details?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'jarvis' | 'system';
  text: string;
  timestamp: string;
  actionExecuted?: string;
}

export type SphereState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'ERROR';
