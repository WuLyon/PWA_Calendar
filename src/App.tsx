import { useEffect, useMemo, useState } from 'react';
import { IOSInstallGuide } from './components/install/IOSInstallGuide';
import { TabBar } from './components/layout/TabBar';
import { VoiceButton } from './components/voice/VoiceButton';
import { VoicePanel } from './components/voice/VoicePanel';
import { CalendarPage } from './pages/CalendarPage';
import { NotesPage } from './pages/NotesPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { scheduleEventNotifications } from './services/notifications/scheduler';
import { useAppStore } from './stores/appStore';
import { expandEventInstances } from './utils/recurrence';

export function App() {
  const initialized = useAppStore((state) => state.initialized);
  const initialize = useAppStore((state) => state.initialize);
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const events = useAppStore((state) => state.events);
  const settings = useAppStore((state) => state.settings);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const notificationInstances = useMemo(() => {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60_000);
    return expandEventInstances(events, now, tomorrow);
  }, [events]);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!settings.notificationsEnabled) return;
    scheduleEventNotifications(notificationInstances);
  }, [notificationInstances, settings.notificationsEnabled]);

  useEffect(() => {
    function handleKeys(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === '/') {
        event.preventDefault();
        setActiveTab('search');
      }
      if (event.key.toLowerCase() === 'n') setActiveTab('notes');
      if (event.key.toLowerCase() === 't') setActiveTab('calendar');
      if (event.key.toLowerCase() === 'v' && settings.voiceEnabled) setVoiceOpen(true);
    }

    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [setActiveTab, settings.voiceEnabled]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'new-note') setActiveTab('notes');
    if (params.get('action') === 'new-event') setActiveTab('calendar');
  }, [setActiveTab]);

  if (!initialized) {
    return (
      <main className="boot-screen">
        <div className="app-mark" aria-hidden="true" />
        <p>正在加载本地数据</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <main className="app-main">
        {activeTab === 'calendar' && <CalendarPage />}
        {activeTab === 'notes' && <NotesPage />}
        {activeTab === 'search' && <SearchPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </main>
      <TabBar activeTab={activeTab} onChange={setActiveTab} />
      {settings.voiceEnabled && <VoiceButton onClick={() => setVoiceOpen(true)} />}
      <VoicePanel open={voiceOpen} onClose={() => setVoiceOpen(false)} />
      <IOSInstallGuide />
    </div>
  );
}
