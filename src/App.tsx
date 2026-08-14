import React from 'react';
import { Sidebar } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { JarvisCoreHUD } from './components/JarvisCoreHUD';
import { SmartHomeScreen } from './components/SmartHomeScreen';
import { AutomationsScreen } from './components/AutomationsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { DevicesScreen } from './components/DevicesScreen';
import { ActivityScreen } from './components/ActivityScreen';
import { AddDeviceModal } from './components/AddDeviceModal';
import { AddAutomationModal } from './components/AddAutomationModal';
import { NetworkConfigModal } from './components/NetworkConfigModal';
import { PairPeripheralModal } from './components/PairPeripheralModal';
import { EdithAgentProvider, useEdithAgent } from './context/EdithAgentContext';
import { hudAudio } from './utils/audioSynth';

function AppContent() {
  const {
    currentTab,
    setCurrentTab,
    devices,
    automations,
    systemConfig,
    activityLogs,
    messages,
    isAddDeviceOpen,
    setIsAddDeviceOpen,
    isAddAutoOpen,
    setIsAddAutoOpen,
    isNetworkModalOpen,
    setIsNetworkModalOpen,
    isPairModalOpen,
    setIsPairModalOpen,
    handleToggleDevice,
    handleUpdateDeviceValue,
    handleAddDevice,
    handleToggleAutomation,
    handleRunAutomation,
    handleAddAutomation,
    handleUpdateConfig,
    handleClearLogs,
    handleExecutePrompt,
    speak,
  } = useEdithAgent();

  const handleToggleSound = () => {
    const next = !systemConfig.soundEffectsEnabled;
    handleUpdateConfig({ ...systemConfig, soundEffectsEnabled: next });
    hudAudio.setEnabled(next);
    if (next) hudAudio.playBeep(880, 0.05);
  };

  return (
    <div id="aetheris-hud-root" className="min-h-screen h-screen flex flex-col md:flex-row bg-[#05070a] text-[#d7e3fa] hud-scanlines hud-grid overflow-hidden relative select-none">
      
      {/* Atmospheric Radial Light */}
      <div className="absolute inset-0 hud-radial-glow pointer-events-none z-0" />

      {/* Left Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        soundEnabled={systemConfig.soundEffectsEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative z-10 overflow-hidden">
        
        {/* Header Bar */}
        <HeaderBar
          systemConfig={systemConfig}
          activeAutomationsCount={automations.filter(a => a.isEnabled).length}
          devicesOnlineCount={devices.filter(d => d.isOnline).length}
          onOpenSettings={() => setCurrentTab('settings')}
        />

        {/* Screen Switching Router */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
          {currentTab === 'jarvis' && (
            <JarvisCoreHUD
              devices={devices}
              onToggleDevice={handleToggleDevice}
              systemConfig={systemConfig}
              onExecutePrompt={handleExecutePrompt}
              messages={messages}
              onAddMessage={() => {}}
            />
          )}

          {currentTab === 'smarthome' && (
            <SmartHomeScreen
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onUpdateDeviceValue={handleUpdateDeviceValue}
              onOpenAddDeviceModal={() => setIsAddDeviceOpen(true)}
            />
          )}

          {currentTab === 'automations' && (
            <AutomationsScreen
              automations={automations}
              onToggleAutomation={handleToggleAutomation}
              onRunAutomation={handleRunAutomation}
              onOpenAddAutomationModal={() => setIsAddAutoOpen(true)}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsScreen
              config={systemConfig}
              onUpdateConfig={handleUpdateConfig}
              onOpenNetworkModal={() => setIsNetworkModalOpen(true)}
              onPairPeripheralModal={() => setIsPairModalOpen(true)}
            />
          )}

          {currentTab === 'devices' && (
            <DevicesScreen
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onOpenAddDeviceModal={() => setIsAddDeviceOpen(true)}
            />
          )}

          {currentTab === 'activity' && (
            <ActivityScreen
              logs={activityLogs}
              messages={messages}
              onClearLogs={handleClearLogs}
            />
          )}
        </main>

      </div>

      {/* Modals */}
      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        onAddDevice={handleAddDevice}
        nextIndex={String(devices.length + 1).padStart(2, '0')}
        onSpeak={speak}
      />

      <AddAutomationModal
        isOpen={isAddAutoOpen}
        onClose={() => setIsAddAutoOpen(false)}
        onAddAutomation={handleAddAutomation}
        nextIndex={String(automations.length + 1).padStart(2, '0')}
      />

      <NetworkConfigModal
        isOpen={isNetworkModalOpen}
        onClose={() => setIsNetworkModalOpen(false)}
        networkSsid={systemConfig.networkSsid}
        onSaveNetwork={(ssid) => handleUpdateConfig({ ...systemConfig, networkSsid: ssid })}
      />

      <PairPeripheralModal
        isOpen={isPairModalOpen}
        onClose={() => setIsPairModalOpen(false)}
        onPairItem={(item) => {
          handleUpdateConfig({
            ...systemConfig,
            pairedPeripherals: [...systemConfig.pairedPeripherals, item],
          });
        }}
      />

    </div>
  );
}

export default function App() {
  return (
    <EdithAgentProvider>
      <AppContent />
    </EdithAgentProvider>
  );
}
