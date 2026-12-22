import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Film,
  Home,
  Leaf,
  Moon,
  Plus,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  DashboardLayoutConfig,
  DashboardWidgetId,
  HomeState,
  Scenario,
  ZigbeeDevice,
} from '../types/smartHome';
import { DeviceCard } from './DeviceCard';

interface OverviewDashboardProps {
  state: HomeState;
  lastLatencyMs: number;
  bridgeConnected: boolean;
  onUpdateDevice: (deviceId: string, patch: Partial<ZigbeeDevice>, debounceMs?: number) => void;
  onActivateScenario: (scenarioId: string) => void;
  onCreateScenario: (input: { name: string; description: string; iconName?: Scenario['iconName'] }) => Promise<void>;
  onDeleteScenario: (scenarioId: string) => Promise<void>;
  onUpdateLayout: (layout: DashboardLayoutConfig) => void;
  onNavigateTab: (tab: 'rooms' | 'categories' | 'reports') => void;
  onRequirePin: (action: () => void) => void;
}

const WIDGET_LABELS: Record<DashboardWidgetId, string> = {
  summary: 'Canlı Ev Özeti Widgetları',
  scenarios: 'Hazır Senaryolar (Tek Dokunuş)',
  quick_access: 'Hızlı Erişim Tuşları',
  activity: 'Son Hareketler',
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  state,
  lastLatencyMs,
  bridgeConnected,
  onUpdateDevice,
  onActivateScenario,
  onCreateScenario,
  onDeleteScenario,
  onUpdateLayout,
  onNavigateTab,
  onRequirePin,
}) => {
  const [customizeMode, setCustomizeMode] = useState(false);
  const [showNewScenario, setShowNewScenario] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [justTriggeredId, setJustTriggeredId] = useState<string | null>(null);

  const avgTemp = (
    state.rooms.reduce((s, r) => s + r.currentTemp, 0) / Math.max(1, state.rooms.length)
  ).toFixed(1);
  const avgHumidity = Math.round(
    state.rooms.reduce((s, r) => s + r.humidity, 0) / Math.max(1, state.rooms.length)
  );
  const liveWatts = state.devices.reduce((s, d) => s + d.powerWatts, 0);
  const todayKwh = state.devices.reduce((s, d) => s + d.todayKwh, 0).toFixed(1);
  const activeCount = state.devices.filter((d) => d.isOn && d.category !== 'sensors').length;
  const avgLqi = Math.round(
    state.devices.reduce((s, d) => s + d.lqi, 0) / Math.max(1, state.devices.length)
  );
  const frontLock = state.devices.find((d) => d.id === 'dev_antre_kilit');
  const alarmHub = state.devices.find((d) => d.id === 'dev_antre_alarm');

  const pinnedDevices = state.devices.filter((d) => d.pinned);
  const roomMap = new Map(state.rooms.map((r) => [r.id, r.name]));

  const moveWidget = (id: DashboardWidgetId, dir: -1 | 1) => {
    const order = [...state.layout.widgetOrder];
    const idx = order.indexOf(id);
    if (idx === -1) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
    onUpdateLayout({ ...state.layout, widgetOrder: order });
  };

  const toggleWidgetVisibility = (id: DashboardWidgetId) => {
    const hidden = state.layout.hiddenWidgets.includes(id)
      ? state.layout.hiddenWidgets.filter((x) => x !== id)
      : [...state.layout.hiddenWidgets, id];
    onUpdateLayout({ ...state.layout, hiddenWidgets: hidden });
  };

  const handleRunScenario = (id: string) => {
    onActivateScenario(id);
    setJustTriggeredId(id);
    setTimeout(() => setJustTriggeredId((curr) => (curr === id ? null : curr)), 1800);
  };

  const handleCreateScenarioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateScenario({ name: newName, description: newDesc, iconName: 'sparkles' });
    setNewName('');
    setNewDesc('');
    setShowNewScenario(false);
  };

  const renderScenarioIcon = (name: Scenario['iconName']) => {
    switch (name) {
      case 'home':
        return <Home className="w-5 h-5" />;
      case 'film':
        return <Film className="w-5 h-5" />;
      case 'moon':
        return <Moon className="w-5 h-5" />;
      case 'shield':
        return <Shield className="w-5 h-5" />;
      case 'leaf':
        return <Leaf className="w-5 h-5" />;
      default:
        return <Sparkles className="w-5 h-5" />;
    }
  };

  const renderWidget = (widgetId: DashboardWidgetId) => {
    const isHidden = state.layout.hiddenWidgets.includes(widgetId);
    if (isHidden && !customizeMode) return null;

    const wrapperOpacity = isHidden ? 'opacity-45' : 'opacity-100';

    const customizeHeader = customizeMode ? (
      <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900/60">
        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {WIDGET_LABELS[widgetId]}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => moveWidget(widgetId, -1)}
            aria-label="Yukarı taşı"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => moveWidget(widgetId, 1)}
            aria-label="Aşağı taşı"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleWidgetVisibility(widgetId)}
            aria-label={isHidden ? 'Göster' : 'Gizle'}
            className="flex h-8 px-2.5 items-center gap-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200"
          >
            {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {isHidden ? 'Göster' : 'Gizle'}
          </button>
        </div>
      </div>
    ) : null;

    if (widgetId === 'summary') {
      return (
        <section key={widgetId} className={wrapperOpacity}>
          {customizeHeader}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('rooms')}
              className="text-left rounded-2xl border border-zinc-200 bg-white p-5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141820] dark:hover:border-zinc-700 transition-colors"
            >
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                İç Ortam İklimi
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                  {avgTemp} °C
                </span>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  %{avgHumidity} nem
                </span>
              </div>
              <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {state.rooms.length} oda dengeli konfor
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-left rounded-2xl border border-zinc-200 bg-white p-5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141820] dark:hover:border-zinc-700 transition-colors"
            >
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Anlık Güç & Tüketim
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                  {liveWatts} W
                </span>
                <span className="text-xs font-mono text-teal-700 dark:text-teal-400">
                  {todayKwh} kWh
                </span>
              </div>
              <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Raporları görüntüle
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('categories')}
              className="text-left rounded-2xl border border-zinc-200 bg-white p-5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141820] dark:hover:border-zinc-700 transition-colors"
            >
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Güvenlik & Erişim
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {frontLock?.locked ? 'Kapılar Kilitli' : 'Kilit Açık'}
              </div>
              <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Alarm:{' '}
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {alarmHub?.alarmState === 'away'
                    ? 'Dışarıda'
                    : alarmHub?.alarmState === 'home'
                      ? 'Evde'
                      : 'Devre Dışı'}
                </span>
              </div>
            </button>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Zigbee Yerel Ağı
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                  {activeCount}/{state.devices.length}
                </span>
                <span className="text-xs font-mono text-teal-700 dark:text-teal-400">
                  {lastLatencyMs} ms
                </span>
              </div>
              <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {bridgeConnected ? 'Yerel köprü aktif' : 'Önbellek modu'} · {avgLqi} LQI
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (widgetId === 'scenarios') {
      return (
        <section key={widgetId} className={wrapperOpacity}>
          {customizeHeader}
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Hazır Senaryolar
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tek dokunuşla birden fazla Zigbee cihazını senkronize edin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewScenario((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni Senaryo
            </button>
          </div>

          {showNewScenario && (
            <form
              onSubmit={handleCreateScenarioSubmit}
              className="mb-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#141820] flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
            >
              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  Senaryo Adı (Mevcut ev durumunu kaydeder)
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Örn. Pazar Kahvaltısı"
                  required
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  Açıklama
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Kısa not..."
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-teal-700 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewScenario(false)}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  İptal
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {state.scenarios.map((scn) => {
              const isActive = state.activeScenarioId === scn.id || justTriggeredId === scn.id;
              return (
                <div
                  key={scn.id}
                  className={`group relative rounded-2xl border p-4 transition-colors ${
                    isActive
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141820] dark:hover:border-zinc-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleRunScenario(scn.id)}
                    className="w-full text-left focus-visible:outline-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {isActive ? <Check className="w-5 h-5" /> : renderScenarioIcon(scn.iconName)}
                      </div>
                      <span
                        className={`text-xs font-mono ${
                          isActive ? 'text-teal-50' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {scn.actions.length} cihaz
                      </span>
                    </div>
                    <div className="mt-3 text-sm font-semibold truncate">{scn.name}</div>
                    <p
                      className={`mt-1 text-xs line-clamp-2 ${
                        isActive ? 'text-teal-50/90' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {scn.description}
                    </p>
                  </button>
                  {scn.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(scn.id)}
                      aria-label={`${scn.name} senaryosunu sil`}
                      className={`absolute top-3 right-3 p-1.5 rounded-lg opacity-70 hover:opacity-100 ${
                        isActive ? 'text-white hover:bg-white/20' : 'text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (widgetId === 'quick_access') {
      return (
        <section key={widgetId} className={wrapperOpacity}>
          {customizeHeader}
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Hızlı Erişim Tuşları
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Odalar veya Kategoriler ekranından yıldız simgesiyle cihaz sabitleyebilirsiniz
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('rooms')}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400 whitespace-nowrap shrink-0"
            >
              Tüm Cihazlar
            </button>
          </div>

          {pinnedDevices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-[#141820]">
              <p className="text-sm text-zinc-600 dark:text-zinc-300">
                Henüz hızlı erişime sabitlenmiş cihaz yok.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('rooms')}
                className="mt-3 px-4 py-2 rounded-xl bg-teal-700 text-xs font-medium text-white hover:bg-teal-800"
              >
                Odalardan Cihaz Sabitle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {pinnedDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  roomName={roomMap.get(device.roomId) ?? ''}
                  compact={state.layout.compactMode}
                  onUpdate={onUpdateDevice}
                  onRequirePin={onRequirePin}
                />
              ))}
            </div>
          )}
        </section>
      );
    }

    return (
      <section key={widgetId} className={wrapperOpacity}>
        {customizeHeader}
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Son Hareketler
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400 whitespace-nowrap shrink-0"
          >
            Tam Geçmiş
          </button>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {state.events.slice(0, 5).map((evt) => (
            <div
              key={evt.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-5 py-3.5 text-sm"
            >
              <div className="min-w-0">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {evt.deviceName}
                </span>
                <span className="mx-2 text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-600 dark:text-zinc-300">{evt.actionText}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 shrink-0 font-mono">
                <span>{evt.roomName}</span>
                <span aria-hidden="true">·</span>
                <span>{evt.source}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {new Date(evt.timestamp).toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-8">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {state.homeName}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Zigbee Koordinatör Kanal {state.lanConfig.zigbeeChannel} · Gateway{' '}
            <span className="font-mono">{state.lanConfig.gatewayIp}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {customizeMode && (
            <button
              type="button"
              onClick={() =>
                onUpdateLayout({ ...state.layout, compactMode: !state.layout.compactMode })
              }
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                state.layout.compactMode
                  ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                  : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              }`}
            >
              {state.layout.compactMode ? 'Sıkı Görünüm: Açık' : 'Sıkı Görünüm'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCustomizeMode((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              customizeMode
                ? 'bg-teal-700 text-white hover:bg-teal-800'
                : 'border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {customizeMode ? 'Düzeni Kaydet' : 'Paneli Özelleştir'}
          </button>
        </div>
      </div>

      {state.layout.widgetOrder.map((wId) => renderWidget(wId))}
    </div>
  );
};
