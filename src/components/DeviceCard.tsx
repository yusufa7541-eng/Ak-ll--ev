import React from 'react';
import {
  Blinds,
  Droplets,
  Lightbulb,
  Lock,
  LockOpen,
  Minus,
  Plug,
  Plus,
  Shield,
  Star,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { AlarmMode, HvacMode, ZigbeeDevice } from '../types/smartHome';

interface DeviceCardProps {
  device: ZigbeeDevice;
  roomName: string;
  compact?: boolean;
  onUpdate: (deviceId: string, patch: Partial<ZigbeeDevice>, debounceMs?: number) => void;
  onRequirePin?: (action: () => void) => void;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device,
  roomName,
  compact = false,
  onUpdate,
  onRequirePin,
}) => {
  const isSensor = device.category === 'sensors';
  const isSecurity = device.category === 'security';

  const handleTogglePower = () => {
    if (isSecurity && device.locked !== undefined) {
      const exec = () => onUpdate(device.id, { locked: !device.locked });
      if (device.locked && onRequirePin) {
        onRequirePin(exec);
      } else {
        exec();
      }
      return;
    }
    onUpdate(device.id, { isOn: !device.isOn });
  };

  const renderCategoryIcon = () => {
    const active = device.category === 'security' ? device.locked || device.alarmState !== 'disarmed' : device.isOn;
    const baseCls = `w-5 h-5 transition-colors ${
      active
        ? device.category === 'lighting'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-teal-700 dark:text-teal-400'
        : 'text-zinc-400 dark:text-zinc-500'
    }`;

    switch (device.category) {
      case 'lighting':
        return <Lightbulb className={baseCls} />;
      case 'climate':
        return <Thermometer className={baseCls} />;
      case 'security':
        return device.locked !== undefined ? (
          device.locked ? (
            <Lock className={baseCls} />
          ) : (
            <LockOpen className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          )
        ) : (
          <Shield className={baseCls} />
        );
      case 'covers':
        return <Blinds className={baseCls} />;
      case 'power':
        return <Plug className={baseCls} />;
      case 'sensors':
        return device.leakDetected !== undefined ? (
          <Droplets className={baseCls} />
        ) : (
          <Wind className={baseCls} />
        );
    }
  };

  const sensorData = device as ZigbeeDevice & { temperature?: number };

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        compact ? 'p-4' : 'p-5'
      } ${
        device.isOn || device.locked
          ? 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820]'
          : 'border-zinc-200/80 bg-zinc-50/70 dark:border-zinc-800/70 dark:bg-[#10131A]'
      }`}
    >
      {/* Top row: Icon + Title + Pin + Primary Switch */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              device.isOn || device.locked
                ? 'border-zinc-200 bg-zinc-50 dark:border-zinc-700/80 dark:bg-zinc-800/60'
                : 'border-zinc-200/70 bg-white dark:border-zinc-800 dark:bg-zinc-900'
            }`}
          >
            {renderCategoryIcon()}
          </div>
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {device.name}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{roomName}</span>
              <span aria-hidden="true">·</span>
              <span>{device.manufacturer}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{device.lqi} LQI</span>
              {device.powerWatts > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    {device.powerWatts} W
                  </span>
                </>
              )}
              {device.battery !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">%{device.battery} pil</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onUpdate(device.id, { pinned: !device.pinned })}
            title={device.pinned ? 'Hızlı erişimden çıkar' : 'Ana panele sabitle'}
            aria-label={device.pinned ? 'Hızlı erişimden çıkar' : 'Ana panele sabitle'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Star
              className={`w-4 h-4 ${
                device.pinned ? 'fill-amber-500 text-amber-500' : ''
              }`}
            />
          </button>

          {!isSensor && device.alarmState === undefined && (
            <button
              type="button"
              onClick={handleTogglePower}
              aria-pressed={device.locked !== undefined ? device.locked : device.isOn}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                (device.locked !== undefined ? device.locked : device.isOn)
                  ? 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
                  : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {device.locked !== undefined
                ? device.locked
                  ? 'Kilitli'
                  : 'Açık'
                : device.isOn
                  ? 'Açık'
                  : 'Kapalı'}
            </button>
          )}
        </div>
      </div>

      {/* Category-Specific Controls */}
      {device.category === 'lighting' && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Parlaklık</span>
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {device.isOn ? `%${device.brightness ?? 100}` : 'Kapalı'}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            value={device.brightness ?? 80}
            aria-label={`${device.name} parlaklık`}
            onChange={(e) =>
              onUpdate(device.id, { isOn: true, brightness: Number(e.target.value) }, 90)
            }
            className="kora-slider w-full bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Ton</span>
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-lg">
              {[
                { label: 'Sıcak', k: 2700 },
                { label: 'Nötr', k: 3800 },
                { label: 'Gün', k: 5600 },
              ].map((preset) => {
                const active = Math.abs((device.colorTemp ?? 3500) - preset.k) < 550;
                return (
                  <button
                    key={preset.k}
                    type="button"
                    onClick={() => onUpdate(device.id, { isOn: true, colorTemp: preset.k })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {device.category === 'climate' && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Ortam <span className="font-mono text-zinc-800 dark:text-zinc-200">{device.currentTemp?.toFixed(1)} °C</span>
                {device.humidity !== undefined && (
                  <>
                    {' · '}
                    <span className="font-mono">%{device.humidity} nem</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                {(device.targetTemp ?? 22).toFixed(1)} °C
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Sıcaklığı düşür"
                onClick={() =>
                  onUpdate(device.id, {
                    isOn: true,
                    targetTemp: Math.max(16, Number(((device.targetTemp ?? 22) - 0.5).toFixed(1))),
                  })
                }
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Sıcaklığı artır"
                onClick={() =>
                  onUpdate(device.id, {
                    isOn: true,
                    targetTemp: Math.min(30, Number(((device.targetTemp ?? 22) + 0.5).toFixed(1))),
                  })
                }
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80">
            {(
              [
                { id: 'heat', label: 'Isıtma' },
                { id: 'cool', label: 'Soğutma' },
                { id: 'auto', label: 'Oto' },
                { id: 'off', label: 'Kapalı' },
              ] as Array<{ id: HvacMode; label: string }>
            ).map((m) => {
              const active = (device.hvacMode ?? 'auto') === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdate(device.id, { hvacMode: m.id, isOn: m.id !== 'off' })
                  }
                  className={`py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {device.category === 'covers' && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Açıklık Seviyesi</span>
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              %{device.position ?? 0}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={device.position ?? 0}
            aria-label={`${device.name} açıklık`}
            onChange={(e) => {
              const pos = Number(e.target.value);
              onUpdate(device.id, { position: pos, isOn: pos > 0 }, 90);
            }}
            className="kora-slider w-full bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Kapat', pos: 0 },
              { label: '%50 Yarı', pos: 50 },
              { label: 'Tam Aç', pos: 100 },
            ].map((btn) => (
              <button
                key={btn.pos}
                type="button"
                onClick={() => onUpdate(device.id, { position: btn.pos, isOn: btn.pos > 0 })}
                className={`min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  device.position === btn.pos
                    ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {device.category === 'security' && device.alarmState !== undefined && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Güvenlik Durumu</span>
            <span
              className={`font-medium ${
                device.alarmState === 'disarmed'
                  ? 'text-zinc-600 dark:text-zinc-300'
                  : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              {device.alarmState === 'away'
                ? 'Dışarıda Aktif'
                : device.alarmState === 'home'
                  ? 'Evde Aktif'
                  : 'Devre Dışı'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80">
            {(
              [
                { id: 'disarmed', label: 'Kapalı' },
                { id: 'home', label: 'Evde' },
                { id: 'away', label: 'Dışarıda' },
              ] as Array<{ id: AlarmMode; label: string }>
            ).map((mode) => {
              const active = device.alarmState === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    const exec = () => onUpdate(device.id, { alarmState: mode.id });
                    if (mode.id === 'disarmed' && device.alarmState !== 'disarmed' && onRequirePin) {
                      onRequirePin(exec);
                    } else {
                      exec();
                    }
                  }}
                  className={`min-h-[38px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {device.category === 'security' && device.locked !== undefined && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Manyetik Sensör</span>
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            {device.contactOpen ? 'Kapı Açık' : 'Kapı Kapalı · Güvende'}
          </span>
        </div>
      )}

      {device.category === 'power' && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">Bugünkü Tüketim</span>
          <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
            {device.todayKwh.toFixed(2)} kWh · 230 V
          </span>
        </div>
      )}

      {device.category === 'sensors' && (
        <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 grid grid-cols-2 gap-3 text-xs">
          {device.leakDetected !== undefined ? (
            <>
              <div>
                <div className="text-zinc-500 dark:text-zinc-400">Su Kaçak Durumu</div>
                <div
                  className={`mt-0.5 font-medium ${
                    device.leakDetected
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  {device.leakDetected ? 'Kaçak Algılandı' : 'Kuru · Normal'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-zinc-500 dark:text-zinc-400">Bağlantı</div>
                <div className="mt-0.5 font-mono text-zinc-900 dark:text-zinc-100">Aktif</div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-zinc-500 dark:text-zinc-400">Sıcaklık / Nem</div>
                <div className="mt-0.5 font-mono font-medium text-zinc-900 dark:text-zinc-100">
                  {sensorData.temperature?.toFixed(1)} °C · %{device.humidity}
                </div>
              </div>
              <div className="text-right">
                <div className="text-zinc-500 dark:text-zinc-400">Hava Kalitesi (PM2.5)</div>
                <div className="mt-0.5 font-mono font-medium text-teal-700 dark:text-teal-400">
                  {device.pm25} µg/m³ · Temiz
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
