import React, { useState } from 'react';
import {
  Blinds,
  Leaf,
  Lightbulb,
  Lock,
  Plug,
  PowerOff,
  Radio,
  Shield,
  Thermometer,
} from 'lucide-react';
import type { DeviceCategory, HomeState, ZigbeeDevice } from '../types/smartHome';
import { DeviceCard } from './DeviceCard';

interface CategoriesViewProps {
  state: HomeState;
  onUpdateDevice: (deviceId: string, patch: Partial<ZigbeeDevice>, debounceMs?: number) => void;
  onControlCategory: (
    category: DeviceCategory,
    action: 'all_on' | 'all_off' | 'lock_all' | 'eco'
  ) => void;
  onRequirePin: (action: () => void) => void;
}

const CATEGORIES: Array<{
  id: DeviceCategory | 'all';
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'lighting', label: 'Aydınlatma', icon: Lightbulb },
  { id: 'climate', label: 'İklimlendirme', icon: Thermometer },
  { id: 'security', label: 'Güvenlik & Kilit', icon: Shield },
  { id: 'covers', label: 'Perde & Panjur', icon: Blinds },
  { id: 'power', label: 'Priz & Enerji', icon: Plug },
  { id: 'sensors', label: 'Sensörler', icon: Radio },
  { id: 'all', label: 'Tümü', icon: Lightbulb },
];

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  state,
  onUpdateDevice,
  onControlCategory,
  onRequirePin,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<DeviceCategory | 'all'>('lighting');

  const roomMap = new Map(state.rooms.map((r) => [r.id, r.name]));
  const filteredDevices =
    selectedCategory === 'all'
      ? state.devices
      : state.devices.filter((d) => d.category === selectedCategory);

  const activeInCat = filteredDevices.filter((d) => d.isOn && d.category !== 'sensors').length;
  const totalWattsInCat = filteredDevices.reduce((s, d) => s + d.powerWatts, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Kategorik Kontroller
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            İklimlendirme, güvenlik, aydınlatma ve diğer sistemleri kategori bazında topluca yönetin
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count =
            cat.id === 'all'
              ? state.devices.length
              : state.devices.filter((d) => d.category === cat.id).length;
          const active = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#141820] dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {cat.id !== 'all' && <Icon className="w-4 h-4" />}
              <span>{cat.label}</span>
              <span
                className={`font-mono text-[11px] ${
                  active ? 'text-teal-100' : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Summary & Master Controls */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {CATEGORIES.find((c) => c.id === selectedCategory)?.label}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
            {filteredDevices.length} cihaz · {activeInCat} aktif · {totalWattsInCat} W anlık yük
          </p>
        </div>

        {selectedCategory !== 'all' && selectedCategory !== 'sensors' && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedCategory === 'security' ? (
              <button
                type="button"
                onClick={() => onControlCategory('security', 'lock_all')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                Tüm Kapıları Kilitle ve Alarmı Kur
              </button>
            ) : selectedCategory === 'climate' ? (
              <button
                type="button"
                onClick={() => onControlCategory('climate', 'eco')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 transition-colors"
              >
                <Leaf className="w-3.5 h-3.5" />
                Tüm Termostatları 19.5°C Eko Yap
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onControlCategory(selectedCategory, 'all_on')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 whitespace-nowrap shrink-0 transition-colors"
                >
                  Tümünü Aç
                </button>
                <button
                  type="button"
                  onClick={() => onControlCategory(selectedCategory, 'all_off')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap shrink-0 transition-colors"
                >
                  <PowerOff className="w-3.5 h-3.5" />
                  Tümünü Kapat
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredDevices.map((device) => (
          <DeviceCard
            key={device.id}
            device={device}
            roomName={roomMap.get(device.roomId) ?? ''}
            onUpdate={onUpdateDevice}
            onRequirePin={onRequirePin}
          />
        ))}
      </div>
    </div>
  );
};
