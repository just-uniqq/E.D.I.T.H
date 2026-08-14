import { SystemConfig, Device, Automation, ActivityLog, ChatMessage } from '../types';
import { INITIAL_CONFIG, INITIAL_DEVICES, INITIAL_AUTOMATIONS, INITIAL_ACTIVITY_LOGS } from '../data/initialData';

const STORAGE_KEYS = {
  CONFIG: 'edith_system_config_v2',
  DEVICES: 'edith_devices_v2',
  AUTOMATIONS: 'edith_automations_v2',
  ACTIVITY_LOGS: 'edith_activity_logs_v2',
  CHAT_MESSAGES: 'edith_chat_messages_v2',
};

export const storageService = {
  loadConfig(): SystemConfig {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
      if (saved) {
        return { ...INITIAL_CONFIG, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load system config from storage:', e);
    }
    return INITIAL_CONFIG;
  },

  saveConfig(config: SystemConfig): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    } catch (e) {
      console.warn('Failed to save system config to storage:', e);
    }
  },

  loadDevices(): Device[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DEVICES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load devices from storage:', e);
    }
    return INITIAL_DEVICES;
  },

  saveDevices(devices: Device[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices));
    } catch (e) {
      console.warn('Failed to save devices to storage:', e);
    }
  },

  loadAutomations(): Automation[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUTOMATIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load automations from storage:', e);
    }
    return INITIAL_AUTOMATIONS;
  },

  saveAutomations(automations: Automation[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.AUTOMATIONS, JSON.stringify(automations));
    } catch (e) {
      console.warn('Failed to save automations to storage:', e);
    }
  },

  loadActivityLogs(): ActivityLog[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load activity logs from storage:', e);
    }
    return INITIAL_ACTIVITY_LOGS;
  },

  saveActivityLogs(logs: ActivityLog[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(logs.slice(0, 100))); // Keep last 100 logs
    } catch (e) {
      console.warn('Failed to save activity logs to storage:', e);
    }
  },

  loadMessages(): ChatMessage[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHAT_MESSAGES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load messages from storage:', e);
    }
    return [
      {
        id: 'msg-init-1',
        sender: 'jarvis',
        text: 'Good day, sir. All compound systems are running at 98.4% efficiency. How may I assist you today?',
        timestamp: '08:00 AM',
      },
    ];
  },

  saveMessages(messages: ChatMessage[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(messages.slice(-50))); // Keep last 50 messages
    } catch (e) {
      console.warn('Failed to save messages to storage:', e);
    }
  },

  clearAllData(): void {
    try {
      Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    } catch (e) {
      console.warn('Failed to clear storage:', e);
    }
  }
};
