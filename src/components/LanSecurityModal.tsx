import React, { useState } from 'react';
import { Download, Lock, Server, Smartphone, WifiOff, X } from 'lucide-react';
import type { LanConfig } from '../types/smartHome';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface LanSecurityModalProps {
  open: boolean;
  onClose: () => void;
  config: LanConfig;
  bridgeConnected: boolean;
  pendingQueueCount: number;
  onSave: (partial: Partial<LanConfig>) => Promise<void>;
}

export const LanSecurityModal: React.FC<LanSecurityModalProps> = ({
  open,
  onClose,
  config,
  bridgeConnected,
  pendingQueueCount,
  onSave,
}) => {
  const [gatewayIp, setGatewayIp] = useState(config.gatewayIp);
  const [haPort, setHaPort] = useState(String(config.haPort));
  const [zigbee2MqttPort, setZigbee2MqttPort] = useState(String(config.zigbee2MqttPort));
  const [zigbeeChannel, setZigbeeChannel] = useState(String(config.zigbeeChannel));
  const [localOfflineOnly, setLocalOfflineOnly] = useState(config.localOfflineOnly);
  const [pinEnabled, setPinEnabled] = useState(config.pinEnabled);
  const [pinCode, setPinCode] = useState(config.pinCode);
  const [savedToast, setSavedToast] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      gatewayIp: gatewayIp.trim() || '192.168.1.45',
      haPort: Number(haPort) || 8123,
      zigbee2MqttPort: Number(zigbee2MqttPort) || 8080,
      zigbeeChannel: Number(zigbeeChannel) || 25,
      localOfflineOnly,
      pinEnabled,
      pinCode: pinCode.replace(/\D/g, '').slice(0, 4).padEnd(4, '0'),
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Yerel Ağ ve Güvenlik Ayarları"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Yerel Ağ & Güvenlik Yapılandırması
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {bridgeConnected ? 'Yerel Home Assistant köprüsü bağlı' : 'Çevrimdışı önbellek aktif'}
              {pendingQueueCount > 0 ? ` · ${pendingQueueCount} bekleyen komut` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Local Bridge IP & Ports */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <Server className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              Home Assistant & Zigbee2MQTT Köprüsü
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  Yerel Gateway IP Adresi
                </label>
                <input
                  type="text"
                  value={gatewayIp}
                  onChange={(e) => setGatewayIp(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-mono text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  HA Port
                </label>
                <input
                  type="number"
                  value={haPort}
                  onChange={(e) => setHaPort(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-mono text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  Zigbee2MQTT Port
                </label>
                <input
                  type="number"
                  value={zigbee2MqttPort}
                  onChange={(e) => setZigbee2MqttPort(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-mono text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  Zigbee RF Kanalı
                </label>
                <select
                  value={zigbeeChannel}
                  onChange={(e) => setZigbeeChannel(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-mono text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {[11, 15, 20, 25, 26].map((ch) => (
                    <option key={ch} value={ch}>
                      Kanal {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Offline Local LAN Toggle */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <WifiOff className="w-4 h-4 mt-0.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Tamamen İnternetsiz Yerel Ağ Modu
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Sesli komutlar ve rapor analizleri dış buluta çıkmadan Yerel Ağ NLU motorunda işlenir.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={localOfflineOnly}
              onClick={() => setLocalOfflineOnly((v) => !v)}
              className={`min-h-[32px] min-w-[56px] rounded-full p-1 transition-colors shrink-0 ${
                localOfflineOnly ? 'bg-teal-700' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <div
                className={`h-6 w-6 rounded-full bg-white transition-transform ${
                  localOfflineOnly ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Security PIN Lock */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 mt-0.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Kapı Kilidi & Alarm İçin PIN Koruması
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Kilit açma veya alarmı devre dışı bırakma işlemlerinde 4 haneli PIN sorar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={pinEnabled}
                onClick={() => setPinEnabled((v) => !v)}
                className={`min-h-[32px] min-w-[56px] rounded-full p-1 transition-colors shrink-0 ${
                  pinEnabled ? 'bg-teal-700' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full bg-white transition-transform ${
                    pinEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {pinEnabled && (
              <div className="pl-7">
                <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  4 Haneli Güvenlik PIN Kodu
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-32 h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-center text-sm font-mono tracking-widest text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            )}
          </div>

          {/* Mobile App Install Section (iOS & Android PWA) */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              iOS & Android Mobil Uygulama Kurulumu
            </div>
            {isInstalled ? (
              <p className="text-xs text-teal-700 dark:text-teal-400">
                Uygulama şu anda cihazınızda tam ekran (Standalone) modda çalışıyor.
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-teal-700 bg-teal-50 px-4 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-500 dark:bg-teal-950/40 dark:text-teal-300"
              >
                <Download className="w-4 h-4" />
                Ana Ekrana Uygulama Olarak Kur
              </button>
            ) : isIOS ? (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                iPhone / iPad için Safari alt menüsünden <strong>Paylaş</strong> simgesine dokunun ve{' '}
                <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
              </p>
            ) : (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Android Chrome veya masaüstü tarayıcı menüsünden <strong>Ana Ekrana Ekle</strong>{' '}
                veya <strong>Uygulamayı Yükle</strong> seçeneği ile internetsiz yerel erişim için kurabilirsiniz.
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-teal-700 dark:text-teal-400">
              {savedToast ? 'Ayarlar yerel köprüye kaydedildi.' : ''}
            </span>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 text-xs font-medium text-white hover:bg-teal-800 transition-colors"
            >
              Yapılandırmayı Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
