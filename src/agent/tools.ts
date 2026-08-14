import { NavigationTab, ThemeMode, ResponseStyle } from '../types';

export interface ToolDefinition {
  name: string;
  description: string;
  category: 'navigation' | 'device' | 'automation' | 'system' | 'modal';
  parameters: {
    type: 'object';
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

export const EDITH_TOOLS: ToolDefinition[] = [
  // Navigation Tools
  {
    name: 'navigate_to',
    description: 'Navigate the application to a specific screen/tab.',
    category: 'navigation',
    parameters: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'The screen designation to view',
          enum: ['jarvis', 'smarthome', 'devices', 'automations', 'activity', 'settings'],
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'navigate_back',
    description: 'Navigate back to the main EDITH HUD screen.',
    category: 'navigation',
    parameters: {
      type: 'object',
      properties: {},
    },
  },

  // Device Tools
  {
    name: 'turn_device_on',
    description: 'Power on a specified smart home device or peripheral.',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        deviceName: { type: 'string', description: 'Name or designation of the device (e.g. Living Room Lights, Smart TV)' },
      },
      required: ['deviceName'],
    },
  },
  {
    name: 'turn_device_off',
    description: 'Power off or set to standby a specified smart home device.',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        deviceName: { type: 'string', description: 'Name or designation of the device' },
      },
      required: ['deviceName'],
    },
  },
  {
    name: 'set_device_value',
    description: 'Set numerical parameter (brightness %, temperature °C, power level) on a device.',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        deviceName: { type: 'string', description: 'Name or designation of the target device' },
        value: { type: 'number', description: 'Target numeric level (e.g., 50 for 50%, 22 for 22°C)' },
      },
      required: ['deviceName', 'value'],
    },
  },
  {
    name: 'lock_device',
    description: 'Lock and secure a entrance lock, vault, or perimeter door.',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        deviceName: { type: 'string', description: 'Name of the lock or entrance' },
      },
      required: ['deviceName'],
    },
  },
  {
    name: 'unlock_device',
    description: 'Unlock an entrance lock or perimeter door (requires user confirmation).',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        deviceName: { type: 'string', description: 'Name of the lock or entrance to unlock' },
      },
      required: ['deviceName'],
    },
  },
  {
    name: 'add_device',
    description: 'Register a new smart home peripheral or defense component.',
    category: 'device',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Designation of new device' },
        room: { type: 'string', description: 'Sector or room assignment' },
        type: { type: 'string', description: 'Device category (light, climate, lock, media, defense, reactor, vehicle, custom)' },
      },
      required: ['name'],
    },
  },

  // Automation Tools
  {
    name: 'run_automation',
    description: 'Execute a pre-configured automation routine (e.g. Good Morning, Good Night, Perimeter Lockdown).',
    category: 'automation',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title or phrase of the routine to execute' },
      },
      required: ['title'],
    },
  },
  {
    name: 'enable_automation',
    description: 'Arm or enable a routine.',
    category: 'automation',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the routine to enable' },
      },
      required: ['title'],
    },
  },
  {
    name: 'disable_automation',
    description: 'Disarm or disable a routine.',
    category: 'automation',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the routine to disable' },
      },
      required: ['title'],
    },
  },
  {
    name: 'create_automation',
    description: 'Build and arm a new automation routine.',
    category: 'automation',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of new routine' },
        triggerText: { type: 'string', description: 'Trigger condition description' },
        triggerType: { type: 'string', description: 'Trigger type (time, voice, geofence, sensor, threat)' },
      },
      required: ['title'],
    },
  },

  // System Tools
  {
    name: 'change_vocal_profile',
    description: 'Select a different text-to-speech voice profile.',
    category: 'system',
    parameters: {
      type: 'object',
      properties: {
        profileName: { type: 'string', description: 'Designation of the voice profile' },
      },
      required: ['profileName'],
    },
  },
  {
    name: 'change_theme',
    description: 'Change the platform aesthetic color theme.',
    category: 'system',
    parameters: {
      type: 'object',
      properties: {
        theme: { type: 'string', description: 'Theme color', enum: ['cyan', 'orange', 'crimson', 'stealth'] },
      },
      required: ['theme'],
    },
  },
  {
    name: 'change_orb_settings',
    description: 'Adjust holographic core orb intensity % and particle density.',
    category: 'system',
    parameters: {
      type: 'object',
      properties: {
        intensity: { type: 'number', description: 'Orb glow intensity (20-100%)' },
        density: { type: 'string', description: 'Particle density', enum: ['Low', 'Medium', 'High'] },
      },
    },
  },
  {
    name: 'set_hands_free_mode',
    description: 'Enable or disable hands-free continuous voice listening mode.',
    category: 'system',
    parameters: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', description: 'True to enable hands-free auto listening, false to disable' },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'clear_activity_logs',
    description: 'Purge all activity telemetry and event logs.',
    category: 'system',
    parameters: {
      type: 'object',
      properties: {},
    },
  },

  // Modal Tools
  {
    name: 'open_modal',
    description: 'Open a system modal dialog window.',
    category: 'modal',
    parameters: {
      type: 'object',
      properties: {
        modalType: { type: 'string', description: 'Modal identifier', enum: ['add_device', 'add_automation', 'network', 'pair'] },
      },
      required: ['modalType'],
    },
  },
  {
    name: 'close_modals',
    description: 'Dismiss any open modal overlay windows.',
    category: 'modal',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];
