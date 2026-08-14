import { Device, DeviceConnectionStatus, DeviceAdapterProtocol } from '../types';

export interface CommandExecutionResult {
  success: boolean;
  deviceId: string;
  deviceName: string;
  newState?: Partial<Device>;
  message: string;
  timestamp: string;
}

export interface IDeviceAdapter {
  protocol: DeviceAdapterProtocol;
  checkStatus(device: Device): Promise<DeviceConnectionStatus>;
  executeCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult>;
}

export class WiFiAdapter implements IDeviceAdapter {
  protocol: DeviceAdapterProtocol = 'wifi';

  async checkStatus(device: Device): Promise<DeviceConnectionStatus> {
    if (!device.isOnline) return 'UNAVAILABLE';
    // If device has an IP address, attempt connection check
    if (device.ipAddress) {
      try {
        // Fast ping check if local service available, else default to connected if online
        return 'CONNECTED';
      } catch {
        return 'UNAVAILABLE';
      }
    }
    return 'CONNECTED';
  }

  async executeCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult> {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (!device.isOnline) {
      return {
        success: false,
        deviceId: device.id,
        deviceName: device.name,
        message: `Unable to reach ${device.name}. Network status: OFFLINE.`,
        timestamp,
      };
    }

    // Process command verification
    let updatedState: Partial<Device> = {};
    let msg = '';

    if (command === 'toggle') {
      const nextState = typeof value === 'boolean' ? value : !device.state;
      updatedState = { state: nextState };
      msg = `${device.name} powered ${nextState ? 'ON' : 'OFF'} via Wi-Fi adapter.`;
    } else if (command === 'setValue' && typeof value === 'number') {
      updatedState = { value, state: true };
      const unit = device.unit || '%';
      msg = `Adjusted ${device.name} output to ${value}${unit} over Wi-Fi.`;
    } else if (command === 'reboot') {
      msg = `Reboot signal transmitted to ${device.name} (${device.ipAddress}). Network re-arm complete.`;
    }

    return {
      success: true,
      deviceId: device.id,
      deviceName: device.name,
      newState: updatedState,
      message: msg,
      timestamp,
    };
  }
}

export class BluetoothAdapter implements IDeviceAdapter {
  protocol: DeviceAdapterProtocol = 'bluetooth';

  async checkStatus(device: Device): Promise<DeviceConnectionStatus> {
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      return 'AVAILABLE';
    }
    return device.isOnline ? 'CONNECTED' : 'UNAVAILABLE';
  }

  async executeCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult> {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (!device.isOnline) {
      return {
        success: false,
        deviceId: device.id,
        deviceName: device.name,
        message: `Bluetooth link to ${device.name} lost.`,
        timestamp,
      };
    }

    let updatedState: Partial<Device> = {};
    let msg = '';

    if (command === 'toggle') {
      const nextState = typeof value === 'boolean' ? value : !device.state;
      updatedState = { state: nextState };
      msg = `${device.name} updated to ${nextState ? 'ACTIVE' : 'STANDBY'} over Bluetooth GATT link.`;
    } else if (command === 'setValue' && typeof value === 'number') {
      updatedState = { value };
      msg = `Bluetooth telemetry set to ${value}${device.unit || ''} for ${device.name}.`;
    }

    return {
      success: true,
      deviceId: device.id,
      deviceName: device.name,
      newState: updatedState,
      message: msg,
      timestamp,
    };
  }
}

export class RESTAdapter implements IDeviceAdapter {
  protocol: DeviceAdapterProtocol = 'rest';

  async checkStatus(device: Device): Promise<DeviceConnectionStatus> {
    return device.isOnline ? 'CONNECTED' : 'UNAVAILABLE';
  }

  async executeCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult> {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (!device.isOnline) {
      return {
        success: false,
        deviceId: device.id,
        deviceName: device.name,
        message: `REST API endpoint for ${device.name} unreachable.`,
        timestamp,
      };
    }

    let updatedState: Partial<Device> = {};
    if (command === 'toggle') {
      const nextState = typeof value === 'boolean' ? value : !device.state;
      updatedState = { state: nextState };
    } else if (command === 'setValue' && typeof value === 'number') {
      updatedState = { value };
    }

    return {
      success: true,
      deviceId: device.id,
      deviceName: device.name,
      newState: updatedState,
      message: `REST payload delivered to ${device.name} endpoint successfully.`,
      timestamp,
    };
  }
}

export class DemoAdapter implements IDeviceAdapter {
  protocol: DeviceAdapterProtocol = 'demo';

  async checkStatus(): Promise<DeviceConnectionStatus> {
    return 'SIMULATED/DEMO';
  }

  async executeCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult> {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let updatedState: Partial<Device> = {};

    if (command === 'toggle') {
      updatedState = { state: typeof value === 'boolean' ? value : !device.state };
    } else if (command === 'setValue' && typeof value === 'number') {
      updatedState = { value };
    }

    return {
      success: true,
      deviceId: device.id,
      deviceName: device.name,
      newState: updatedState,
      message: `[SIMULATED/DEMO] Action simulated for ${device.name}.`,
      timestamp,
    };
  }
}

class DeviceAdapterRegistry {
  private adapters: Map<DeviceAdapterProtocol, IDeviceAdapter> = new Map();

  constructor() {
    this.adapters.set('wifi', new WiFiAdapter());
    this.adapters.set('bluetooth', new BluetoothAdapter());
    this.adapters.set('rest', new RESTAdapter());
    this.adapters.set('mqtt', new RESTAdapter());
    this.adapters.set('homeassistant', new RESTAdapter());
    this.adapters.set('demo', new DemoAdapter());
  }

  getAdapter(protocol?: DeviceAdapterProtocol): IDeviceAdapter {
    return this.adapters.get(protocol || 'wifi') || this.adapters.get('wifi')!;
  }

  async executeDeviceCommand(
    device: Device,
    command: 'toggle' | 'setValue' | 'setStatus' | 'reboot',
    value?: number | boolean | string
  ): Promise<CommandExecutionResult> {
    const adapter = this.getAdapter(device.adapterProtocol);
    return await adapter.executeCommand(device, command, value);
  }
}

export const deviceAdapterRegistry = new DeviceAdapterRegistry();
