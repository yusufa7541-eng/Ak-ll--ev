import React, { useState } from 'react';
import { Lightbulb, Leaf, PowerOff, Search } from 'lucide-react';
import type { HomeState, ZigbeeDevice } from '../types/smartHome';
import { DeviceCard } from './DeviceCard';

interface RoomsViewProps {
  state: HomeState;
  onUpdateDevice: (deviceId: string, patch: Partial<ZigbeeDevice>, debounceMs?: number) => void;
  onControlRoom: (roomId: string, action: 'lights_on' | 'lights_off' | 'eco') => void;
  onRequirePin: (action: () => void) => void;
}

export const RoomsView: React.FC<RoomsViewProps> = ({
  state,
  onUpdateDevice,
  onControlRoom,
  onRequirePin,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(state.rooms[0]?.id ?? 'salon');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedRoom = state.rooms.find((r) => r.id === selectedRoomId) ?? state.rooms[0];
  const roomDevices = state.devices.filter((d) => {
    if (d.roomId !== selectedRoom?.id) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return d.name.toLowerCase().includes(q) || d.manufacturer.toLowerCase().includes(q);
  });

  const roomWatts = roomDevices.reduce((s, d) => s + d.powerWatts, 0);
  const roomActive = roomDevices.filter((d) => d.isOn && d.category !== 'sensors').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Odalar
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Bir oda seçerek o odaya tanımlı Zigbee cihazlarını anında yönetin
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Oda içi cihaz ara..."
            className="w-full h-11 pl-9 pr-3.5 rounded-xl border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none dark:border-zinc-800 dark:bg-[#141820] dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Room Selector Sidebar (Desktop) / Horizontal Scroller (Mobile) */}
        <div className="lg:col-span-4 xl:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
          {state.rooms.map((room) => {
            const devs = state.devices.filter((d) => d.roomId === room.id);
            const active = devs.filter((d) => d.isOn && d.category !== 'sensors').length;
            const isSelected = room.id === selectedRoom?.id;

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => setSelectedRoomId(room.id)}
                className={`min-w-[168px] lg:min-w-0 lg:w-full text-left rounded-2xl border p-4 transition-colors shrink-0 ${
                  isSelected
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                    : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141820] dark:text-zinc-100 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{room.name}</span>
                  <span
                    className={`text-xs font-mono shrink-0 ${
                      isSelected ? 'text-teal-50' : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {room.currentTemp.toFixed(1)}°C
                  </span>
                </div>
                <div
                  className={`mt-1.5 text-xs ${
                    isSelected ? 'text-teal-50/90' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {active}/{devs.length} aktif · {room.floor}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Room Content */}
        {selectedRoom && (
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {selectedRoom.name}
                </h2>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  {selectedRoom.currentTemp.toFixed(1)} °C · %{selectedRoom.humidity} Nem ·{' '}
                  {roomWatts} W · {roomActive} aktif cihaz
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onControlRoom(selectedRoom.id, 'lights_on')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Işıkları Aç
                </button>
                <button
                  type="button"
                  onClick={() => onControlRoom(selectedRoom.id, 'lights_off')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  <PowerOff className="w-3.5 h-3.5" />
                  Işıkları Kapat
                </button>
                <button
                  type="button"
                  onClick={() => onControlRoom(selectedRoom.id, 'eco')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Leaf className="w-3.5 h-3.5" />
                  Odayı Eko Yap
                </button>
              </div>
            </div>

            {roomDevices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-[#141820] dark:text-zinc-400">
                Aramanızla eşleşen cihaz bulunamadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {roomDevices.map((dev) => (
                  <DeviceCard
                    key={dev.id}
                    device={dev}
                    roomName={selectedRoom.name}
                    onUpdate={onUpdateDevice}
                    onRequirePin={onRequirePin}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
