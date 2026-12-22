import { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  Grid2x2,
  Home,
  LayoutGrid,
  Mic,
  Moon,
  ShieldCheck,
  Sun,
  WifiOff,
} from 'lucide-react';
import { CategoriesView } from './components/CategoriesView';
import { LanSecurityModal } from './components/LanSecurityModal';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PinPromptModal } from './components/PinPromptModal';
import { ReportsView } from './components/ReportsView';
import { RoomsView } from './components/RoomsView';
import { VoiceAssistantDrawer } from './components/VoiceAssistantDrawer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useSmartHome } from './hooks/useSmartHome';

type ActiveTab = 'overview' | 'rooms' | 'categories' | 'reports';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kora_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [lanModalOpen, setLanModalOpen] = useState(false);
  const [pendingPinAction, setPendingPinAction] = useState<(() => void) | null>(null);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const {
    state,
    loading,
    bridgeConnected,
    lastLatencyMs,
    pendingQueueCount,
    updateDevice,
    activateScenario,
    createScenario,
    deleteScenario,
    controlRoom,
    controlCategory,
    updateLayout,
    updateLanConfig,
    applyExternalState,
  } = useSmartHome();

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('kora_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('kora_theme', 'light');
    }
  }, [darkMode]);

  const handleRequirePin = (action: () => void) => {
    if (state?.lanConfig.pinEnabled) {
      setPendingPinAction(() => action);
    } else {
      action();
    }
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
    { id: 'overview', label: 'Ana Panel', icon: Home },
    { id: 'rooms', label: 'Odalar', icon: LayoutGrid },
    { id: 'categories', label: 'Kategoriler', icon: Grid2x2 },
    { id: 'reports', label: 'Raporlar', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-zinc-900 dark:bg-[#0B0D11] dark:text-zinc-100 pb-24 md:pb-12">
      {/* Desktop Top Bar (Strict 3-Zone Contract: Brand | 4 Single-line Nav Links | 1 Primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#F7F7F5]/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#0B0D11]/90">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            KORA Home
          </button>

          {/* Zone 2: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Ana menü">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-teal-700 text-zinc-900 dark:border-teal-400 dark:text-zinc-100'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0 transition-colors"
            >
              <Mic className="w-3.5 h-3.5" />
              Sesli Asistan
            </button>
          </div>
        </div>
      </header>

      {/* Sub-header Utility Strip (Theme, Local LAN & Security, PWA Install) */}
      <div className="border-b border-zinc-200/60 bg-white/60 dark:border-zinc-800/60 dark:bg-[#10131A]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
            {(!isOnline || state?.lanConfig.localOfflineOnly) && (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                <WifiOff className="w-3.5 h-3.5" />
                Yerel Ağ Modu
                <span aria-hidden="true">·</span>
              </span>
            )}
            <span>
              {bridgeConnected ? 'Home Assistant Köprüsü Bağlı' : 'Önbellek Senkronu'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{lastLatencyMs} ms</span>
          </div>

          <div className="flex items-center gap-2">
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={install}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Uygulamayı Kur
              </button>
            )}

            <button
              type="button"
              onClick={() => setLanModalOpen(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap shrink-0 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              Yerel Ağ & Güvenlik
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label={darkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 whitespace-nowrap shrink-0 transition-colors"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Açık Mod' : 'Koyu Mod'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {loading || !state ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewDashboard
                state={state}
                lastLatencyMs={lastLatencyMs}
                bridgeConnected={bridgeConnected}
                onUpdateDevice={updateDevice}
                onActivateScenario={activateScenario}
                onCreateScenario={createScenario}
                onDeleteScenario={deleteScenario}
                onUpdateLayout={updateLayout}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onRequirePin={handleRequirePin}
              />
            )}

            {activeTab === 'rooms' && (
              <RoomsView
                state={state}
                onUpdateDevice={updateDevice}
                onControlRoom={controlRoom}
                onRequirePin={handleRequirePin}
              />
            )}

            {activeTab === 'categories' && (
              <CategoriesView
                state={state}
                onUpdateDevice={updateDevice}
                onControlCategory={controlCategory}
                onRequirePin={handleRequirePin}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView localOfflineOnly={state.lanConfig.localOfflineOnly || !isOnline} />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Thumb Zone Ergonomics, <15% viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-[#10131A]/95 pb-safe"
        aria-label="Mobil alt menü"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Drawers & Modals */}
      <VoiceAssistantDrawer
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        isOnline={isOnline}
        localOfflineOnly={state?.lanConfig.localOfflineOnly ?? false}
        onStateUpdated={applyExternalState}
      />

      {state && (
        <LanSecurityModal
          open={lanModalOpen}
          onClose={() => setLanModalOpen(false)}
          config={state.lanConfig}
          bridgeConnected={bridgeConnected}
          pendingQueueCount={pendingQueueCount}
          onSave={updateLanConfig}
        />
      )}

      <PinPromptModal
        open={Boolean(pendingPinAction)}
        expectedPin={state?.lanConfig.pinCode ?? '1234'}
        onSuccess={() => {
          const act = pendingPinAction;
          setPendingPinAction(null);
          act?.();
        }}
        onCancel={() => setPendingPinAction(null)}
      />
    </div>
  );
}
