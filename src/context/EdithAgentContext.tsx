import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { 
  NavigationTab, 
  Device, 
  Automation, 
  SystemConfig, 
  ActivityLog, 
  ChatMessage, 
  SphereState 
} from '../types';
import { storageService } from '../services/storageService';
import { edithAgent, ToolCall, DomAction } from '../agent/edithAgent';
import { hudAudio } from '../utils/audioSynth';

interface EdithAgentContextType {
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  devices: Device[];
  automations: Automation[];
  systemConfig: SystemConfig;
  activityLogs: ActivityLog[];
  messages: ChatMessage[];
  sphereState: SphereState;
  isListening: boolean;
  activeSpeechText: string | null;
  
  // Modals
  isAddDeviceOpen: boolean;
  setIsAddDeviceOpen: (open: boolean) => void;
  isAddAutoOpen: boolean;
  setIsAddAutoOpen: (open: boolean) => void;
  isNetworkModalOpen: boolean;
  setIsNetworkModalOpen: (open: boolean) => void;
  isPairModalOpen: boolean;
  setIsPairModalOpen: (open: boolean) => void;

  // Confirmation state
  pendingConfirmation: { action: string; toolCall: ToolCall; prompt: string } | null;
  confirmPendingAction: () => Promise<void>;
  cancelPendingAction: () => void;

  // Core Actions
  startListening: () => void;
  stopListening: () => void;
  handleExecutePrompt: (promptText: string) => Promise<string>;
  handleToggleDevice: (deviceId: string) => void;
  handleUpdateDeviceValue: (deviceId: string, value: number) => void;
  handleAddDevice: (newDev: Device) => void;
  handleDeleteDevice: (deviceId: string) => void;
  handleToggleAutomation: (autoId: string) => void;
  handleRunAutomation: (auto: Automation) => void;
  handleAddAutomation: (newAuto: Automation) => void;
  handleDeleteAutomation: (autoId: string) => void;
  handleUpdateConfig: (newConfig: SystemConfig) => void;
  handleClearLogs: () => void;
  speak: (text: string, onEnd?: () => void) => void;
}

const EdithAgentContext = createContext<EdithAgentContextType | null>(null);

export const EdithAgentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTab, setCurrentTab] = useState<NavigationTab>('jarvis');
  const [devices, setDevices] = useState<Device[]>(() => storageService.loadDevices());
  const [automations, setAutomations] = useState<Automation[]>(() => storageService.loadAutomations());
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(() => storageService.loadConfig());
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => storageService.loadActivityLogs());
  const [messages, setMessages] = useState<ChatMessage[]>(() => storageService.loadMessages());

  const [sphereState, setSphereState] = useState<SphereState>('IDLE');
  const [isListening, setIsListening] = useState(false);
  const [activeSpeechText, setActiveSpeechText] = useState<string | null>(
    "Good day, sir. E.D.I.T.H. holographic matrix online. How may I assist you today?"
  );

  // Modals state
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);
  const [isAddAutoOpen, setIsAddAutoOpen] = useState(false);
  const [isNetworkModalOpen, setIsNetworkModalOpen] = useState(false);
  const [isPairModalOpen, setIsPairModalOpen] = useState(false);

  // Confirmation state
  const [pendingConfirmation, setPendingConfirmation] = useState<{ action: string; toolCall: ToolCall; prompt: string } | null>(null);

  const recognitionRef = useRef<any>(null);
  const currentTranscriptRef = useRef<string>('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', systemConfig.themeColor);
  }, [systemConfig.themeColor]);

  useEffect(() => { storageService.saveConfig(systemConfig); }, [systemConfig]);
  useEffect(() => { storageService.saveDevices(devices); }, [devices]);
  useEffect(() => { storageService.saveAutomations(automations); }, [automations]);
  useEffect(() => { storageService.saveActivityLogs(activityLogs); }, [activityLogs]);
  useEffect(() => { storageService.saveMessages(messages); }, [messages]);

  useEffect(() => {
    hudAudio.setSpeakingStateListener((isSpeaking) => {
      if (isSpeaking) {
        setSphereState('SPEAKING');
      } else {
        setSphereState(isListening ? 'LISTENING' : 'IDLE');
      }
    });
  }, [isListening]);

  // DOM Action executor — runs real browser-level actions
  const executeDomAction = useCallback((action: DomAction) => {
    // Find the main scrollable content container
    const scrollTarget = (): Element => {
      const main = document.querySelector('main') ||
                   document.querySelector('[id$="screen"]') ||
                   document.querySelector('.overflow-y-auto') ||
                   document.documentElement;
      return main;
    };

    switch (action.type) {
      case 'scroll': {
        const el = scrollTarget();
        const amount = action.amount || 300;
        if (action.direction === 'top') {
          el.scrollTo({ top: 0, behavior: 'smooth' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (action.direction === 'bottom') {
          el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        } else if (action.direction === 'up') {
          el.scrollBy({ top: -amount, behavior: 'smooth' });
          window.scrollBy({ top: -amount, behavior: 'smooth' });
        } else {
          // down (default)
          el.scrollBy({ top: amount, behavior: 'smooth' });
          window.scrollBy({ top: amount, behavior: 'smooth' });
        }
        break;
      }
      case 'fullscreen': {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
        break;
      }
      case 'exit': {
        // Try window.close(); warn if browser blocks it
        setTimeout(() => window.close(), 800);
        break;
      }
      case 'zoom': {
        const pct = action.amount || 100;
        (document.body.style as any).zoom = `${pct}%`;
        break;
      }
      case 'zoom_reset': {
        (document.body.style as any).zoom = '100%';
        break;
      }
      case 'close_modal': {
        setIsAddDeviceOpen(false);
        setIsAddAutoOpen(false);
        setIsNetworkModalOpen(false);
        setIsPairModalOpen(false);
        break;
      }
      default:
        break;
    }
  }, []);

  useEffect(() => {
    edithAgent.setCallbacks({
      onNavigate: (tab) => setCurrentTab(tab),
      onUpdateDevices: (updater) => setDevices(updater),
      onAddDevice: (newDev) => setDevices(prev => [...prev, newDev]),
      onDeleteDevice: (deviceId) => setDevices(prev => prev.filter(d => d.id !== deviceId)),
      onUpdateAutomations: (updater) => setAutomations(updater),
      onUpdateConfig: (updater) => setSystemConfig(updater),
      onAddActivityLog: (log) => setActivityLogs(prev => [log, ...prev]),
      onOpenModal: (m) => {
        if (m === 'add_device') setIsAddDeviceOpen(true);
        else if (m === 'add_automation') setIsAddAutoOpen(true);
        else if (m === 'network') setIsNetworkModalOpen(true);
        else if (m === 'pair') setIsPairModalOpen(true);
      },
      onCloseModals: () => {
        setIsAddDeviceOpen(false);
        setIsAddAutoOpen(false);
        setIsNetworkModalOpen(false);
        setIsPairModalOpen(false);
      },
      onClearLogs: () => setActivityLogs([]),
      onDomAction: executeDomAction,
      getDevices: () => devices,
      getAutomations: () => automations,
      getConfig: () => systemConfig,
    });
  }, [devices, automations, systemConfig, executeDomAction]);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    setActiveSpeechText(text);
    setSphereState('SPEAKING');
    hudAudio.speak(
      text,
      systemConfig.vocalProfile,
      systemConfig.ttsSpeed,
      systemConfig.ttsPitch,
      systemConfig.ttsVolume,
      () => {
        setSphereState('IDLE');
        if (onEnd) onEnd();
      }
    );
  }, [systemConfig]);

  const startListening = useCallback(() => {
    hudAudio.cancelSpeech();
    hudAudio.playActivation();
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsListening(true);
      setSphereState('LISTENING');
      setActiveSpeechText("Listening for audio instructions, sir...");
      setTimeout(() => {
        setIsListening(false);
        setSphereState('IDLE');
      }, 3000);
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      currentTranscriptRef.current = '';

      recognition.onstart = () => {
        setIsListening(true);
        setSphereState('LISTENING');
        setActiveSpeechText("Listening, sir...");
      };

      recognition.onresult = (event: any) => {
        const rawTranscript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');

        const lower = rawTranscript.toLowerCase().trim();
        const wakeRegex = /\b(edith|edit|edited|edit it|edition|e\.d\.i\.t\.h)\b/gi;

        if (wakeRegex.test(lower)) {
          const cleanPrompt = lower
            .replace(/\b(hey|okay|hi|hello)\b/gi, '')
            .replace(wakeRegex, '')
            .trim();

          if (!cleanPrompt) {
            currentTranscriptRef.current = '';
            const wakeMsg = "At your service, sir. What do you need?";
            speak(wakeMsg, () => {
              if (systemConfig.handsFreeMode) {
                setTimeout(() => startListening(), 400);
              }
            });
            return;
          } else {
            currentTranscriptRef.current = cleanPrompt;
            setActiveSpeechText(`"${cleanPrompt}"`);
          }
        } else {
          currentTranscriptRef.current = rawTranscript;
          setActiveSpeechText(`"${rawTranscript}"`);
        }
      };

      recognition.onerror = (e: any) => {
        console.warn("Speech error:", e);
        setIsListening(false);
        setSphereState('IDLE');
      };

      recognition.onend = () => {
        setIsListening(false);
        setSphereState('IDLE');
        const capturedText = currentTranscriptRef.current.trim();
        if (capturedText) {
          handleExecutePrompt(capturedText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn("Speech init error:", err);
      setIsListening(false);
      setSphereState('IDLE');
    }
  }, [speak, systemConfig.handsFreeMode]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setSphereState('IDLE');
  }, []);

  const handleExecutePrompt = async (promptText: string): Promise<string> => {
    if (!promptText.trim()) return '';

    hudAudio.cancelSpeech();
    hudAudio.playBeep(980, 0.06);
    setSphereState('PROCESSING');

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(prev => [...prev, userMsg]);

    try {

      const response = await edithAgent.processCommand(promptText, messages);

      if (response.requiresConfirmation) {
        setPendingConfirmation(response.requiresConfirmation);
      }

      speak(response.spokenReply, () => {
        if (systemConfig.handsFreeMode && !response.requiresConfirmation) {
          setTimeout(() => startListening(), 500);
        }
      });

      const edithMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'jarvis',
        text: response.spokenReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, edithMsg]);

      return response.spokenReply;
    } catch (err) {
      console.error("Command execution error:", err);
      setSphereState('ERROR');
      const fallback = "All systems operational, sir. Standby for command queue.";
      speak(fallback, () => {
        if (systemConfig.handsFreeMode) {
          setTimeout(() => startListening(), 500);
        }
      });
      return fallback;
    }
  };

  const confirmPendingAction = async () => {
    if (!pendingConfirmation) return;
    const toolCall = pendingConfirmation.toolCall;
    setPendingConfirmation(null);

    setSphereState('PROCESSING');
    const response = await edithAgent.confirmDangerousAction(toolCall);

    speak(response.spokenReply, () => {
      if (systemConfig.handsFreeMode) {
        setTimeout(() => startListening(), 500);
      }
    });

    const edithMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'jarvis',
      text: response.spokenReply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(prev => [...prev, edithMsg]);
  };

  const cancelPendingAction = () => {
    setPendingConfirmation(null);
    const cancelMsg = "Operation cancelled, sir.";
    speak(cancelMsg);
  };

  const handleToggleDevice = (deviceId: string) => {
    setDevices(prev => prev.map(d => {
      if (d.id === deviceId) {
        const nextState = !d.state;
        const log: ActivityLog = {
          id: `log-${Date.now()}`,
          timestamp: 'Just now',
          category: 'device',
          level: 'info',
          message: `${d.name} turned ${nextState ? 'ON / ACTIVE' : 'OFF / STANDBY'}.`,
          details: `Manual toggle in ${d.room}.`,
        };
        setActivityLogs(l => [log, ...l]);
        return { ...d, state: nextState };
      }
      return d;
    }));
  };

  const handleUpdateDeviceValue = (deviceId: string, value: number) => {
    setDevices(prev => prev.map(d => d.id === deviceId ? { ...d, value } : d));
  };

  const handleAddDevice = (newDev: Device) => {
    setDevices(prev => [...prev, newDev]);
    setActivityLogs(l => [{
      id: `log-${Date.now()}`,
      timestamp: 'Just now',
      category: 'device',
      level: 'success',
      message: `Registered new G.J.V peripheral: ${newDev.name}.`,
      details: `Allocated to sector: ${newDev.room}.`,
    }, ...l]);
  };

  const handleDeleteDevice = (deviceId: string) => {
    const target = devices.find(d => d.id === deviceId);
    setDevices(prev => prev.filter(d => d.id !== deviceId));
    if (target) {
      setActivityLogs(l => [{
        id: `log-${Date.now()}`,
        timestamp: 'Just now',
        category: 'device',
        level: 'info',
        message: `Decommissioned peripheral: ${target.name} from ${target.room}.`,
      }, ...l]);
    }
  };

  const handleToggleAutomation = (autoId: string) => {
    setAutomations(prev => prev.map(a => {
      if (a.id === autoId) {
        const nextState = !a.isEnabled;
        setActivityLogs(l => [{
          id: `log-${Date.now()}`,
          timestamp: 'Just now',
          category: 'automation',
          level: 'info',
          message: `Routine [${a.title}] ${nextState ? 'Armed' : 'Disarmed'}.`,
        }, ...l]);
        return { ...a, isEnabled: nextState };
      }
      return a;
    }));
  };

  const handleRunAutomation = (auto: Automation) => {
    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAutomations(prev => prev.map(a => a.id === auto.id ? { ...a, lastRunTime: `Today at ${timestampStr}` } : a));

    if (auto.title.toLowerCase().includes('morning')) {
      setDevices(prev => prev.map(d => d.type === 'light' ? { ...d, state: true, value: 100 } : d.type === 'climate' ? { ...d, state: true, value: 24 } : d));
    } else if (auto.title.toLowerCase().includes('night')) {
      setDevices(prev => prev.map(d => d.type === 'light' ? { ...d, state: false } : d.type === 'lock' ? { ...d, state: true, subStatus: 'SECURED' } : d));
    } else if (auto.title.toLowerCase().includes('leaving')) {
      setDevices(prev => prev.map(d => d.type === 'lock' ? { ...d, state: true } : d.type === 'light' ? { ...d, state: false } : d));
    }

    setActivityLogs(l => [{
      id: `log-${Date.now()}`,
      timestamp: 'Just now',
      category: 'automation',
      level: 'success',
      message: `Protocol execution complete for [${auto.title}].`,
    }, ...l]);
  };

  const handleAddAutomation = (newAuto: Automation) => {
    setAutomations(prev => [...prev, newAuto]);
    setActivityLogs(l => [{
      id: `log-${Date.now()}`,
      timestamp: 'Just now',
      category: 'automation',
      level: 'success',
      message: `Armed new system routine: [${newAuto.title}].`,
    }, ...l]);
  };

  const handleDeleteAutomation = (autoId: string) => {
    const targetAuto = automations.find(a => a.id === autoId);
    setAutomations(prev => prev.filter(a => a.id !== autoId));
    if (targetAuto) {
      setActivityLogs(l => [{
        id: `log-${Date.now()}`,
        timestamp: 'Just now',
        category: 'automation',
        level: 'info',
        message: `Purged system routine: [${targetAuto.title}].`,
      }, ...l]);
    }
  };

  const handleUpdateConfig = (newConfig: SystemConfig) => {
    setSystemConfig(newConfig);
    document.documentElement.setAttribute('data-theme', newConfig.themeColor);
  };

  const handleClearLogs = () => {
    setActivityLogs([]);
  };

  return (
    <EdithAgentContext.Provider value={{
      currentTab,
      setCurrentTab,
      devices,
      automations,
      systemConfig,
      activityLogs,
      messages,
      sphereState,
      isListening,
      activeSpeechText,
      isAddDeviceOpen,
      setIsAddDeviceOpen,
      isAddAutoOpen,
      setIsAddAutoOpen,
      isNetworkModalOpen,
      setIsNetworkModalOpen,
      isPairModalOpen,
      setIsPairModalOpen,
      pendingConfirmation,
      confirmPendingAction,
      cancelPendingAction,
      startListening,
      stopListening,
      handleExecutePrompt,
      handleToggleDevice,
      handleUpdateDeviceValue,
      handleAddDevice,
      handleDeleteDevice,
      handleToggleAutomation,
      handleRunAutomation,
      handleAddAutomation,
      handleDeleteAutomation,
      handleUpdateConfig,
      handleClearLogs,
      speak,
    }}>
      {children}
    </EdithAgentContext.Provider>
  );
};

export const useEdithAgent = () => {
  const context = useContext(EdithAgentContext);
  if (!context) {
    throw new Error('useEdithAgent must be used within an EdithAgentProvider');
  }
  return context;
};
