import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { ChatView } from './features/chat/ChatView';
import { ImageStudioView } from './features/image/ImageStudioView';
import { CodingAgentView } from './features/coding/CodingAgentView';
import { ResearchView } from './features/research/ResearchView';
import { DocumentAssistantView } from './features/documents/DocumentAssistantView';
import { VoiceAssistantView } from './features/voice/VoiceAssistantView';
import { AutomationView } from './features/automation/AutomationView';
import { WorkspaceView } from './features/workspace/WorkspaceView';
import { SettingsView } from './features/settings/SettingsView';
import { DocumentationView } from './features/docs/DocumentationView';
import { api } from './services/api';
import { ModelInfo } from './types';

export function App() {
  const [currentTab, setCurrentTab] = useState('chat');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [providerStatusText, setProviderStatusText] = useState('Checking AI...');

  useEffect(() => {
    // Sync Dark Theme class
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    loadModelsAndHealth();
  }, []);

  const loadModelsAndHealth = async () => {
    try {
      const modelList = await api.getModels();
      setModels(modelList);
      if (modelList.length > 0) {
        setSelectedModel(modelList[0].id);
      }
      const health = await api.checkHealth();
      setProviderStatusText(`${health.healthy_count}/${health.total_providers} Providers Online`);
    } catch (e: any) {
      setProviderStatusText('Offline / Standby');
    }
  };

  const handleNewChat = () => {
    setCurrentTab('chat');
    // Triggers chat view reset
  };

  const renderActiveView = () => {
    switch (currentTab) {
      case 'chat':
        return <ChatView selectedModel={selectedModel} />;
      case 'image':
        return <ImageStudioView />;
      case 'coding':
        return <CodingAgentView />;
      case 'research':
        return <ResearchView />;
      case 'documents':
        return <DocumentAssistantView />;
      case 'voice':
        return <VoiceAssistantView />;
      case 'automation':
        return <AutomationView />;
      case 'workspace':
        return <WorkspaceView />;
      case 'settings':
        return <SettingsView />;
      case 'docs':
        return <DocumentationView />;
      default:
        return <ChatView selectedModel={selectedModel} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isDark={isDark}
        setIsDark={setIsDark}
        onNewChat={handleNewChat}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <TopNav
          currentTab={currentTab}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          models={models}
          providerStatusText={providerStatusText}
        />
        <main className="flex-1 overflow-hidden relative">
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}

export default App;
