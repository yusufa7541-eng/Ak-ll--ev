import fs from 'fs';
import path from 'path';
import type {
  ActivityEvent,
  AnalyticsReport,
  CategoryConsumption,
  DashboardLayoutConfig,
  DeviceCategory,
  EnergyPoint,
  HomeState,
  LanConfig,
  RoomConsumption,
  Scenario,
  ZigbeeDevice,
} from '../src/types/smartHome.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'zigbee-state.json');

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialState(): HomeState {
  const ts = nowIso();

  const rooms = [
    { id: 'salon', name: 'Salon', floor: 'Zemin Kat', areaSqm: 38, currentTemp: 22.4, targetTemp: 22.5, humidity: 45 },
    { id: 'mutfak', name: 'Mutfak', floor: 'Zemin Kat', areaSqm: 19, currentTemp: 23.1, targetTemp: 22.0, humidity: 51 },
    { id: 'yatak_odasi', name: 'Yatak Odası', floor: '1. Kat', areaSqm: 24, currentTemp: 20.8, targetTemp: 20.5, humidity: 44 },
    { id: 'calisma_odasi', name: 'Çalışma Odası', floor: '1. Kat', areaSqm: 16, currentTemp: 21.9, targetTemp: 22.0, humidity: 43 },
    { id: 'banyo', name: 'Banyo', floor: '1. Kat', areaSqm: 9, currentTemp: 24.0, targetTemp: 24.0, humidity: 62 },
    { id: 'antre', name: 'Antre & Giriş', floor: 'Zemin Kat', areaSqm: 11, currentTemp: 21.2, targetTemp: 21.0, humidity: 46 },
  ];

  const devices: ZigbeeDevice[] = [
    {
      id: 'dev_salon_tavan',
      name: 'Salon Ana Aydınlatma',
      roomId: 'salon',
      category: 'lighting',
      manufacturer: 'Philips Hue',
      model: 'LTA009 Zigbee 3.0',
      ieeeAddress: '0x0017880109a41b2c',
      lqi: 246,
      isOn: true,
      pinned: true,
      brightness: 78,
      colorTemp: 3200,
      powerWatts: 28,
      todayKwh: 0.42,
      lastUpdated: ts,
    },
    {
      id: 'dev_salon_ambi',
      name: 'TV Ünitesi LED Şerit',
      roomId: 'salon',
      category: 'lighting',
      manufacturer: 'Aqara',
      model: 'LED Strip T1',
      ieeeAddress: '0x54ef4410006b219a',
      lqi: 238,
      isOn: true,
      pinned: true,
      brightness: 45,
      colorTemp: 2700,
      powerWatts: 11,
      todayKwh: 0.19,
      lastUpdated: ts,
    },
    {
      id: 'dev_salon_termostat',
      name: 'Salon Termostatik Vana',
      roomId: 'salon',
      category: 'climate',
      manufacturer: 'Bosch Smart Home',
      model: 'BTH-RA Zigbee',
      ieeeAddress: '0x00158d0007c11820',
      lqi: 242,
      battery: 88,
      isOn: true,
      pinned: true,
      currentTemp: 22.4,
      targetTemp: 22.5,
      humidity: 45,
      hvacMode: 'heat',
      powerWatts: 185,
      todayKwh: 2.85,
      lastUpdated: ts,
    },
    {
      id: 'dev_salon_perde',
      name: 'Salon Motorlu Perde',
      roomId: 'salon',
      category: 'covers',
      manufacturer: 'Aqara',
      model: 'Curtain Driver E1',
      ieeeAddress: '0x54ef4410008d3011',
      lqi: 229,
      battery: 76,
      isOn: true,
      pinned: false,
      position: 85,
      powerWatts: 0,
      todayKwh: 0.04,
      lastUpdated: ts,
    },
    {
      id: 'dev_salon_tv_priz',
      name: 'Medya & TV Akıllı Priz',
      roomId: 'salon',
      category: 'power',
      manufacturer: 'Sonoff',
      model: 'S26R2ZB Enerji Ölçerli',
      ieeeAddress: '0x00124b0024c9e110',
      lqi: 251,
      isOn: true,
      pinned: false,
      powerWatts: 118,
      todayKwh: 1.45,
      lastUpdated: ts,
    },
    {
      id: 'dev_mutfak_spot',
      name: 'Mutfak Tezgah Spotları',
      roomId: 'mutfak',
      category: 'lighting',
      manufacturer: 'Philips Hue',
      model: 'Centura Spot ZB',
      ieeeAddress: '0x001788010b190441',
      lqi: 234,
      isOn: false,
      pinned: false,
      brightness: 90,
      colorTemp: 4000,
      powerWatts: 0,
      todayKwh: 0.31,
      lastUpdated: ts,
    },
    {
      id: 'dev_mutfak_priz',
      name: 'Kahve & Tezgah Prizi',
      roomId: 'mutfak',
      category: 'power',
      manufacturer: 'Aqara',
      model: 'Smart Plug EU',
      ieeeAddress: '0x54ef4410004a1102',
      lqi: 224,
      isOn: true,
      pinned: true,
      powerWatts: 42,
      todayKwh: 0.92,
      lastUpdated: ts,
    },
    {
      id: 'dev_mutfak_su_sensor',
      name: 'Lavabo Su Kaçak Sensörü',
      roomId: 'mutfak',
      category: 'sensors',
      manufacturer: 'Aqara',
      model: 'Water Leak SJCGQ11LM',
      ieeeAddress: '0x00158d000511a209',
      lqi: 212,
      battery: 94,
      isOn: true,
      pinned: false,
      leakDetected: false,
      powerWatts: 0,
      todayKwh: 0,
      lastUpdated: ts,
    },
    {
      id: 'dev_yatak_abajur',
      name: 'Yatak Odası Başucu Lambası',
      roomId: 'yatak_odasi',
      category: 'lighting',
      manufacturer: 'Philips Hue',
      model: 'White Ambiance E27',
      ieeeAddress: '0x0017880108f23412',
      lqi: 221,
      isOn: false,
      pinned: false,
      brightness: 35,
      colorTemp: 2700,
      powerWatts: 0,
      todayKwh: 0.14,
      lastUpdated: ts,
    },
    {
      id: 'dev_yatak_termostat',
      name: 'Yatak Odası Radyatör Vanası',
      roomId: 'yatak_odasi',
      category: 'climate',
      manufacturer: 'Danfoss',
      model: 'Ally Zigbee TRV',
      ieeeAddress: '0x14b457fffe8190c2',
      lqi: 218,
      battery: 82,
      isOn: true,
      pinned: false,
      currentTemp: 20.8,
      targetTemp: 20.5,
      humidity: 44,
      hvacMode: 'auto',
      powerWatts: 95,
      todayKwh: 1.68,
      lastUpdated: ts,
    },
    {
      id: 'dev_yatak_panjur',
      name: 'Yatak Odası Akıllı Panjur',
      roomId: 'yatak_odasi',
      category: 'covers',
      manufacturer: 'Zemismart',
      model: 'ZM25TQ Zigbee',
      ieeeAddress: '0xa4c1389012f04481',
      lqi: 208,
      isOn: true,
      pinned: false,
      position: 100,
      powerWatts: 0,
      todayKwh: 0.03,
      lastUpdated: ts,
    },
    {
      id: 'dev_calisma_lamba',
      name: 'Çalışma Masası Işığı',
      roomId: 'calisma_odasi',
      category: 'lighting',
      manufacturer: 'Philips Hue',
      model: 'Play Light Bar',
      ieeeAddress: '0x001788010992ab01',
      lqi: 240,
      isOn: true,
      pinned: false,
      brightness: 85,
      colorTemp: 4800,
      powerWatts: 14,
      todayKwh: 0.36,
      lastUpdated: ts,
    },
    {
      id: 'dev_calisma_priz',
      name: 'Çalışma İstasyonu Prizi',
      roomId: 'calisma_odasi',
      category: 'power',
      manufacturer: 'Sonoff',
      model: 'S26R2ZB Enerji Ölçerli',
      ieeeAddress: '0x00124b0024c9e771',
      lqi: 237,
      isOn: true,
      pinned: false,
      powerWatts: 68,
      todayKwh: 1.12,
      lastUpdated: ts,
    },
    {
      id: 'dev_calisma_hava',
      name: 'Çalışma Odası İklim Sensörü',
      roomId: 'calisma_odasi',
      category: 'sensors',
      manufacturer: 'Aqara',
      model: 'TVOC & Hava Kalitesi',
      ieeeAddress: '0x54ef44100021094e',
      lqi: 231,
      battery: 79,
      isOn: true,
      pinned: false,
      temperature: 21.9,
      humidity: 43,
      pm25: 12,
      illuminanceLux: 340,
      powerWatts: 0,
      todayKwh: 0,
      lastUpdated: ts,
    } as ZigbeeDevice & { temperature?: number },
    {
      id: 'dev_banyo_havlu',
      name: 'Banyo Havlupan Termostatı',
      roomId: 'banyo',
      category: 'climate',
      manufacturer: 'Bosch Smart Home',
      model: 'BTH-RA Zigbee',
      ieeeAddress: '0x00158d0007c12204',
      lqi: 204,
      battery: 91,
      isOn: true,
      pinned: false,
      currentTemp: 24.0,
      targetTemp: 24.0,
      humidity: 62,
      hvacMode: 'heat',
      powerWatts: 75,
      todayKwh: 0.89,
      lastUpdated: ts,
    },
    {
      id: 'dev_antre_kilit',
      name: 'Dış Kapı Akıllı Kilidi',
      roomId: 'antre',
      category: 'security',
      manufacturer: 'Aqara',
      model: 'Smart Lock U200 Zigbee',
      ieeeAddress: '0x54ef441000a87123',
      lqi: 249,
      battery: 84,
      isOn: true,
      pinned: true,
      locked: true,
      contactOpen: false,
      powerWatts: 0,
      todayKwh: 0.01,
      lastUpdated: ts,
    },
    {
      id: 'dev_antre_alarm',
      name: 'KORA Güvenlik Hub & Siren',
      roomId: 'antre',
      category: 'security',
      manufacturer: 'Sonoff',
      model: 'ZBBridge-P Güvenlik',
      ieeeAddress: '0x00124b0025a10099',
      lqi: 255,
      isOn: true,
      pinned: true,
      alarmState: 'disarmed',
      motionDetected: false,
      powerWatts: 3,
      todayKwh: 0.07,
      lastUpdated: ts,
    },
    {
      id: 'dev_antre_isik',
      name: 'Antre Koridor Aydınlatması',
      roomId: 'antre',
      category: 'lighting',
      manufacturer: 'Tuya Zigbee',
      model: 'TS0012 Çift Röle',
      ieeeAddress: '0xa4c1380119ef2240',
      lqi: 244,
      isOn: false,
      pinned: false,
      brightness: 70,
      colorTemp: 3500,
      powerWatts: 0,
      todayKwh: 0.12,
      lastUpdated: ts,
    },
  ];

  const scenarios: Scenario[] = [
    {
      id: 'scn_eve_gelis',
      name: 'Eve Geliş',
      description: 'Antre ve salon ışıklarını açar, alarmı kapatır, iklimi 22.5°C yapar.',
      iconName: 'home',
      lastRun: 'Dün 18:42',
      actions: [
        { deviceId: 'dev_antre_alarm', patch: { alarmState: 'disarmed', isOn: true } },
        { deviceId: 'dev_antre_isik', patch: { isOn: true, brightness: 80, colorTemp: 3500 } },
        { deviceId: 'dev_salon_tavan', patch: { isOn: true, brightness: 80, colorTemp: 3400 } },
        { deviceId: 'dev_salon_perde', patch: { position: 90, isOn: true } },
        { deviceId: 'dev_salon_termostat', patch: { isOn: true, hvacMode: 'heat', targetTemp: 22.5 } },
      ],
    },
    {
      id: 'scn_sinema',
      name: 'Sinema Modu',
      description: 'Tavanı kapatır, ambiyans LED’i %20 sıcak tona alır, perdeleri kapatır.',
      iconName: 'film',
      lastRun: '2 gün önce',
      actions: [
        { deviceId: 'dev_salon_tavan', patch: { isOn: false } },
        { deviceId: 'dev_salon_ambi', patch: { isOn: true, brightness: 20, colorTemp: 2700 } },
        { deviceId: 'dev_salon_perde', patch: { position: 0, isOn: false } },
        { deviceId: 'dev_salon_tv_priz', patch: { isOn: true } },
      ],
    },
    {
      id: 'scn_gece',
      name: 'Gece & Uyku',
      description: 'Tüm ışıkları kapatır, kapıyı kilitler, alarmı Evde moduna alır.',
      iconName: 'moon',
      lastRun: 'Dün 23:30',
      actions: [
        { deviceId: 'dev_salon_tavan', patch: { isOn: false } },
        { deviceId: 'dev_salon_ambi', patch: { isOn: false } },
        { deviceId: 'dev_mutfak_spot', patch: { isOn: false } },
        { deviceId: 'dev_calisma_lamba', patch: { isOn: false } },
        { deviceId: 'dev_antre_isik', patch: { isOn: false } },
        { deviceId: 'dev_yatak_abajur', patch: { isOn: true, brightness: 15, colorTemp: 2700 } },
        { deviceId: 'dev_yatak_panjur', patch: { position: 0 } },
        { deviceId: 'dev_yatak_termostat', patch: { targetTemp: 20.0, hvacMode: 'auto' } },
        { deviceId: 'dev_antre_kilit', patch: { locked: true } },
        { deviceId: 'dev_antre_alarm', patch: { alarmState: 'home' } },
      ],
    },
    {
      id: 'scn_cikis',
      name: 'Evden Çıkış',
      description: 'Tüm ışık ve prizleri kapatır, kapıyı kilitler, alarmı Dışarıda kurar.',
      iconName: 'shield',
      lastRun: 'Bugün 08:45',
      actions: [
        { deviceId: 'dev_salon_tavan', patch: { isOn: false } },
        { deviceId: 'dev_salon_ambi', patch: { isOn: false } },
        { deviceId: 'dev_mutfak_spot', patch: { isOn: false } },
        { deviceId: 'dev_mutfak_priz', patch: { isOn: false } },
        { deviceId: 'dev_salon_tv_priz', patch: { isOn: false } },
        { deviceId: 'dev_calisma_lamba', patch: { isOn: false } },
        { deviceId: 'dev_antre_isik', patch: { isOn: false } },
        { deviceId: 'dev_salon_termostat', patch: { targetTemp: 19.0, hvacMode: 'auto' } },
        { deviceId: 'dev_antre_kilit', patch: { locked: true } },
        { deviceId: 'dev_antre_alarm', patch: { alarmState: 'away' } },
      ],
    },
    {
      id: 'scn_tasarruf',
      name: 'Enerji Tasarrufu',
      description: 'Isıtmayı 19.5°C eko sınıra indirir, ışıkları %50 verimli seviyeye çeker.',
      iconName: 'leaf',
      lastRun: '3 gün önce',
      actions: [
        { deviceId: 'dev_salon_tavan', patch: { brightness: 50 } },
        { deviceId: 'dev_calisma_lamba', patch: { brightness: 55 } },
        { deviceId: 'dev_salon_termostat', patch: { targetTemp: 19.5, hvacMode: 'auto' } },
        { deviceId: 'dev_yatak_termostat', patch: { targetTemp: 19.0, hvacMode: 'auto' } },
        { deviceId: 'dev_mutfak_priz', patch: { isOn: false } },
      ],
    },
  ];

  const events: ActivityEvent[] = [
    {
      id: 'evt_1',
      timestamp: new Date(Date.now() - 8 * 60_000).toISOString(),
      deviceId: 'dev_salon_tavan',
      deviceName: 'Salon Ana Aydınlatma',
      roomName: 'Salon',
      actionText: 'Parlaklık %78 · 3200K olarak ayarlandı',
      source: 'Kullanıcı',
      latencyMs: 6,
    },
    {
      id: 'evt_2',
      timestamp: new Date(Date.now() - 26 * 60_000).toISOString(),
      deviceId: 'dev_antre_kilit',
      deviceName: 'Dış Kapı Akıllı Kilidi',
      roomName: 'Antre & Giriş',
      actionText: 'Güvenli kilit devreye alındı',
      source: 'Otomasyon',
      latencyMs: 9,
    },
    {
      id: 'evt_3',
      timestamp: new Date(Date.now() - 52 * 60_000).toISOString(),
      deviceId: 'dev_salon_termostat',
      deviceName: 'Salon Termostatik Vana',
      roomName: 'Salon',
      actionText: 'Hedef sıcaklık 22.5 °C olarak güncellendi',
      source: 'Sesli AI',
      latencyMs: 14,
    },
    {
      id: 'evt_4',
      timestamp: new Date(Date.now() - 140 * 60_000).toISOString(),
      deviceName: 'Evden Çıkış',
      roomName: 'Tüm Ev',
      actionText: 'Senaryo 10 Zigbee cihazına uygulandı',
      source: 'Senaryo',
      latencyMs: 18,
    },
  ];

  const layout: DashboardLayoutConfig = {
    widgetOrder: ['summary', 'scenarios', 'quick_access', 'activity'],
    hiddenWidgets: [],
    compactMode: false,
  };

  const lanConfig: LanConfig = {
    gatewayIp: '192.168.1.45',
    haPort: 8123,
    zigbee2MqttPort: 8080,
    zigbeeChannel: 25,
    panId: '0x1A62',
    localOfflineOnly: false,
    pinEnabled: false,
    pinCode: '1234',
    tlsLocalCert: true,
  };

  return {
    brandName: 'KORA Home',
    homeName: 'Merkez Konut · Yerel Ağ',
    rooms,
    devices,
    scenarios,
    events,
    layout,
    lanConfig,
    activeScenarioId: null,
  };
}

class ZigbeeStore {
  private state: HomeState;
  private listeners: Set<(state: HomeState) => void> = new Set();

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): HomeState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as HomeState;
        if (parsed && Array.isArray(parsed.devices) && Array.isArray(parsed.rooms)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read zigbee-state.json, initializing default:', err);
    }
    const fresh = createInitialState();
    this.persist(fresh);
    return fresh;
  }

  private persist(nextState: HomeState) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist zigbee-state.json:', err);
    }
  }

  private emit() {
    this.persist(this.state);
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  subscribe(listener: (state: HomeState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): HomeState {
    return this.state;
  }

  private recalculateDeviceWatts(dev: ZigbeeDevice): number {
    if (dev.category === 'lighting') {
      if (!dev.isOn) return 0;
      const pct = (dev.brightness ?? 100) / 100;
      const base = dev.id.includes('tavan') ? 36 : dev.id.includes('ambi') ? 24 : 18;
      return Math.max(2, Math.round(base * pct));
    }
    if (dev.category === 'climate') {
      if (!dev.isOn || dev.hvacMode === 'off') return 0;
      const diff = Math.max(0, (dev.targetTemp ?? 21) - (dev.currentTemp ?? 21));
      return dev.hvacMode === 'heat' ? Math.round(90 + diff * 120) : 65;
    }
    if (dev.category === 'power') {
      if (!dev.isOn) return 0;
      if (dev.id.includes('tv')) return 118;
      if (dev.id.includes('mutfak')) return 42;
      return 68;
    }
    if (dev.category === 'security') {
      return dev.id.includes('alarm') ? 3 : 0;
    }
    return 0;
  }

  private appendEvent(evt: Omit<ActivityEvent, 'id' | 'timestamp'>) {
    const entry: ActivityEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowIso(),
      ...evt,
    };
    this.state.events = [entry, ...this.state.events].slice(0, 120);
  }

  private syncRoomTemps() {
    this.state.rooms = this.state.rooms.map((room) => {
      const climateDev = this.state.devices.find(
        (d) => d.roomId === room.id && d.category === 'climate'
      );
      if (climateDev) {
        return {
          ...room,
          targetTemp: climateDev.targetTemp ?? room.targetTemp,
          currentTemp: climateDev.currentTemp ?? room.currentTemp,
          humidity: climateDev.humidity ?? room.humidity,
        };
      }
      return room;
    });
  }

  updateDevice(
    deviceId: string,
    patch: Partial<ZigbeeDevice>,
    source: ActivityEvent['source'] = 'Kullanıcı',
    latencyMs = 5
  ): ZigbeeDevice | null {
    const idx = this.state.devices.findIndex((d) => d.id === deviceId);
    if (idx === -1) return null;

    const prev = this.state.devices[idx];
    const updated: ZigbeeDevice = {
      ...prev,
      ...patch,
      lastUpdated: nowIso(),
    };
    updated.powerWatts = this.recalculateDeviceWatts(updated);

    const nextDevices = [...this.state.devices];
    nextDevices[idx] = updated;
    this.state = {
      ...this.state,
      devices: nextDevices,
      activeScenarioId: null,
    };
    this.syncRoomTemps();

    const room = this.state.rooms.find((r) => r.id === updated.roomId);
    const descriptions: string[] = [];
    if (patch.isOn !== undefined && patch.isOn !== prev.isOn) {
      descriptions.push(patch.isOn ? 'Açıldı' : 'Kapatıldı');
    }
    if (patch.brightness !== undefined && patch.brightness !== prev.brightness) {
      descriptions.push(`Parlaklık %${patch.brightness}`);
    }
    if (patch.colorTemp !== undefined && patch.colorTemp !== prev.colorTemp) {
      descriptions.push(`${patch.colorTemp}K renk sıcaklığı`);
    }
    if (patch.targetTemp !== undefined && patch.targetTemp !== prev.targetTemp) {
      descriptions.push(`Hedef ${patch.targetTemp.toFixed(1)} °C`);
    }
    if (patch.hvacMode !== undefined && patch.hvacMode !== prev.hvacMode) {
      descriptions.push(`İklim modu: ${patch.hvacMode}`);
    }
    if (patch.locked !== undefined && patch.locked !== prev.locked) {
      descriptions.push(patch.locked ? 'Kilitlendi' : 'Kilit açıldı');
    }
    if (patch.alarmState !== undefined && patch.alarmState !== prev.alarmState) {
      const label =
        patch.alarmState === 'away'
          ? 'Dışarıda Modu'
          : patch.alarmState === 'home'
            ? 'Evde Modu'
            : 'Devre Dışı';
      descriptions.push(`Alarm: ${label}`);
    }
    if (patch.position !== undefined && patch.position !== prev.position) {
      descriptions.push(`Açıklık %${patch.position}`);
    }
    if (patch.pinned !== undefined && patch.pinned !== prev.pinned && descriptions.length === 0) {
      descriptions.push(patch.pinned ? 'Hızlı erişime sabitlendi' : 'Hızlı erişimden çıkarıldı');
    }

    if (descriptions.length > 0) {
      this.appendEvent({
        deviceId: updated.id,
        deviceName: updated.name,
        roomName: room?.name ?? 'Ev',
        actionText: descriptions.join(' · '),
        source,
        latencyMs,
      });
    }

    this.emit();
    return updated;
  }

  activateScenario(
    scenarioId: string,
    source: ActivityEvent['source'] = 'Senaryo'
  ): Scenario | null {
    const scenario = this.state.scenarios.find((s) => s.id === scenarioId);
    if (!scenario) return null;

    const ts = nowIso();
    const actionMap = new Map(scenario.actions.map((a) => [a.deviceId, a.patch]));

    this.state.devices = this.state.devices.map((dev) => {
      const patch = actionMap.get(dev.id);
      if (!patch) return dev;
      const merged: ZigbeeDevice = { ...dev, ...patch, lastUpdated: ts };
      merged.powerWatts = this.recalculateDeviceWatts(merged);
      return merged;
    });

    this.state.scenarios = this.state.scenarios.map((s) =>
      s.id === scenarioId
        ? { ...s, lastRun: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }
        : s
    );
    this.state.activeScenarioId = scenarioId;
    this.syncRoomTemps();

    this.appendEvent({
      deviceName: scenario.name,
      roomName: 'Tüm Ev',
      actionText: `${scenario.actions.length} Zigbee cihazına tek dokunuşla uygulandı`,
      source,
      latencyMs: 11,
    });

    this.emit();
    return scenario;
  }

  controlRoom(roomId: string, action: 'lights_on' | 'lights_off' | 'eco', source: ActivityEvent['source'] = 'Kullanıcı'): boolean {
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (!room) return false;
    const ts = nowIso();
    let count = 0;

    this.state.devices = this.state.devices.map((dev) => {
      if (dev.roomId !== roomId) return dev;
      let patch: Partial<ZigbeeDevice> | null = null;
      if (action === 'lights_on' && dev.category === 'lighting') {
        patch = { isOn: true, brightness: dev.brightness ?? 80 };
      } else if (action === 'lights_off' && dev.category === 'lighting') {
        patch = { isOn: false };
      } else if (action === 'eco') {
        if (dev.category === 'lighting' || dev.category === 'power') {
          patch = { isOn: false };
        } else if (dev.category === 'climate') {
          patch = { targetTemp: 19.5, hvacMode: 'auto' };
        }
      }
      if (!patch) return dev;
      count++;
      const merged = { ...dev, ...patch, lastUpdated: ts };
      merged.powerWatts = this.recalculateDeviceWatts(merged);
      return merged;
    });

    this.syncRoomTemps();
    this.appendEvent({
      deviceName: `${room.name} Toplu Kontrol`,
      roomName: room.name,
      actionText:
        action === 'lights_on'
          ? `${count} aydınlatma açıldı`
          : action === 'lights_off'
            ? `${count} aydınlatma kapatıldı`
            : `${count} cihaz Eko moda geçirildi`,
      source,
      latencyMs: 9,
    });
    this.emit();
    return true;
  }

  controlCategory(
    category: DeviceCategory,
    action: 'all_on' | 'all_off' | 'lock_all' | 'eco',
    source: ActivityEvent['source'] = 'Kullanıcı'
  ): boolean {
    const ts = nowIso();
    let count = 0;

    this.state.devices = this.state.devices.map((dev) => {
      if (dev.category !== category) return dev;
      let patch: Partial<ZigbeeDevice> | null = null;
      if (action === 'all_on') patch = { isOn: true };
      else if (action === 'all_off') patch = { isOn: false };
      else if (action === 'lock_all' && category === 'security') {
        if (dev.locked !== undefined) patch = { locked: true };
        if (dev.alarmState !== undefined) patch = { alarmState: 'away' };
      } else if (action === 'eco' && category === 'climate') {
        patch = { targetTemp: 19.5, hvacMode: 'auto' };
      }
      if (!patch) return dev;
      count++;
      const merged = { ...dev, ...patch, lastUpdated: ts };
      merged.powerWatts = this.recalculateDeviceWatts(merged);
      return merged;
    });

    this.syncRoomTemps();
    const catLabels: Record<DeviceCategory, string> = {
      lighting: 'Aydınlatma',
      climate: 'İklimlendirme',
      security: 'Güvenlik',
      covers: 'Perde & Panjur',
      power: 'Priz & Enerji',
      sensors: 'Sensörler',
    };
    this.appendEvent({
      deviceName: `${catLabels[category]} Grubu`,
      roomName: 'Tüm Ev',
      actionText:
        action === 'all_on'
          ? `${count} cihaz açıldı`
          : action === 'all_off'
            ? `${count} cihaz kapatıldı`
            : action === 'lock_all'
              ? 'Tüm kilitler ve alarm devreye alındı'
              : 'Tüm termostatlar 19.5°C Eko moda alındı',
      source,
      latencyMs: 10,
    });
    this.emit();
    return true;
  }

  createScenario(input: { name: string; description: string; iconName?: Scenario['iconName'] }): Scenario {
    const currentActions = this.state.devices
      .filter((d) => d.category !== 'sensors')
      .map((d) => ({
        deviceId: d.id,
        patch: {
          isOn: d.isOn,
          ...(d.brightness !== undefined ? { brightness: d.brightness } : {}),
          ...(d.targetTemp !== undefined ? { targetTemp: d.targetTemp } : {}),
          ...(d.locked !== undefined ? { locked: d.locked } : {}),
          ...(d.position !== undefined ? { position: d.position } : {}),
        },
      }));

    const scenario: Scenario = {
      id: `scn_custom_${Date.now()}`,
      name: input.name.trim(),
      description: input.description.trim() || 'Mevcut ev durumundan oluşturulan özel senaryo.',
      iconName: input.iconName || 'sparkles',
      isCustom: true,
      actions: currentActions,
    };

    this.state = {
      ...this.state,
      scenarios: [...this.state.scenarios, scenario],
    };
    this.appendEvent({
      deviceName: scenario.name,
      roomName: 'Tüm Ev',
      actionText: 'Yeni özel senaryo kaydedildi',
      source: 'Kullanıcı',
      latencyMs: 4,
    });
    this.emit();
    return scenario;
  }

  deleteScenario(id: string): boolean {
    const target = this.state.scenarios.find((s) => s.id === id);
    if (!target || !target.isCustom) return false;
    this.state = {
      ...this.state,
      scenarios: this.state.scenarios.filter((s) => s.id !== id),
    };
    this.emit();
    return true;
  }

  updateLayout(layout: DashboardLayoutConfig): DashboardLayoutConfig {
    this.state = { ...this.state, layout };
    this.emit();
    return this.state.layout;
  }

  updateLanConfig(partial: Partial<LanConfig>): LanConfig {
    this.state = {
      ...this.state,
      lanConfig: { ...this.state.lanConfig, ...partial },
    };
    this.appendEvent({
      deviceName: 'Yerel Ağ Köprüsü',
      roomName: 'Sistem',
      actionText: 'LAN / Zigbee güvenlik ayarları güncellendi',
      source: 'Kullanıcı',
      latencyMs: 3,
    });
    this.emit();
    return this.state.lanConfig;
  }

  getAnalytics(range: '24h' | '7d' | '30d'): AnalyticsReport {
    const liveWatts = this.state.devices.reduce((sum, d) => sum + (d.powerWatts || 0), 0);
    const liveFactor = Math.max(0.75, Math.min(1.35, liveWatts / 520));
    const unitPriceTry = 3.25;

    let series: EnergyPoint[] = [];
    if (range === '24h') {
      const hours = [
        '00:00', '02:00', '04:00', '06:00', '08:00', '10:00',
        '12:00', '14:00', '16:00', '18:00', '20:00', '22:00',
      ];
      const baseCurve = [0.22, 0.18, 0.17, 0.34, 0.68, 0.54, 0.61, 0.58, 0.72, 1.18, 1.36, 0.94];
      series = hours.map((label, i) => {
        const kwh = Number((baseCurve[i] * liveFactor).toFixed(2));
        return {
          label,
          kwh,
          costTry: Number((kwh * unitPriceTry).toFixed(2)),
          avgTemp: Number((20.4 + Math.sin(i * 0.45) * 1.6).toFixed(1)),
          avgHumidity: Math.round(47 - Math.sin(i * 0.45) * 4),
        };
      });
    } else if (range === '7d') {
      const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
      const baseDays = [9.4, 8.8, 10.1, 9.2, 10.6, 12.4, 11.8];
      series = days.map((label, i) => {
        const kwh = Number((baseDays[i] * liveFactor).toFixed(2));
        return {
          label,
          kwh,
          costTry: Number((kwh * unitPriceTry).toFixed(2)),
          avgTemp: Number((21.6 + (i % 3) * 0.4).toFixed(1)),
          avgHumidity: 44 + (i % 4) * 2,
        };
      });
    } else {
      const weeks = ['1. Hafta', '2. Hafta', '3. Hafta', '4. Hafta'];
      const baseWeeks = [68.4, 64.2, 71.5, 62.9];
      series = weeks.map((label, i) => {
        const kwh = Number((baseWeeks[i] * liveFactor).toFixed(2));
        return {
          label,
          kwh,
          costTry: Number((kwh * unitPriceTry).toFixed(2)),
          avgTemp: Number((21.4 + i * 0.25).toFixed(1)),
          avgHumidity: 45 + i,
        };
      });
    }

    const totalKwh = Number(series.reduce((s, p) => s + p.kwh, 0).toFixed(2));
    const scaleMultiplier = range === '24h' ? 1 : range === '7d' ? 7 : 28;

    const rawByRoom = this.state.rooms.map((r) => {
      const roomDevices = this.state.devices.filter((d) => d.roomId === r.id);
      const baseDaily = roomDevices.reduce((s, d) => s + Math.max(0.08, d.todayKwh), 0);
      const kwh = Number((baseDaily * scaleMultiplier * liveFactor).toFixed(2));
      const avgWatts = Math.round(
        roomDevices.reduce((s, d) => s + (d.powerWatts || 8), 0)
      );
      return {
        roomId: r.id,
        roomName: r.name,
        kwh,
        avgWatts,
      };
    });
    const sumRoomKwh = rawByRoom.reduce((s, r) => s + r.kwh, 0) || 1;
    const byRoom: RoomConsumption[] = rawByRoom
      .map((r) => ({
        ...r,
        percentage: Math.round((r.kwh / sumRoomKwh) * 100),
      }))
      .sort((a, b) => b.kwh - a.kwh);

    const catLabels: Record<DeviceCategory, string> = {
      climate: 'İklimlendirme',
      power: 'Priz & Cihazlar',
      lighting: 'Aydınlatma',
      covers: 'Perde & Panjur',
      security: 'Güvenlik',
      sensors: 'Sensörler',
    };
    const cats: DeviceCategory[] = ['climate', 'power', 'lighting', 'security', 'covers', 'sensors'];
    const rawCats = cats.map((cat) => {
      const catDevs = this.state.devices.filter((d) => d.category === cat);
      const base = catDevs.reduce((s, d) => s + d.todayKwh, 0);
      const kwh = Number((base * scaleMultiplier * liveFactor).toFixed(2));
      return { category: cat, label: catLabels[cat], kwh };
    });
    const sumCatKwh = rawCats.reduce((s, c) => s + c.kwh, 0) || 1;
    const byCategory: CategoryConsumption[] = rawCats
      .map((c) => ({ ...c, percentage: Math.round((c.kwh / sumCatKwh) * 100) }))
      .filter((c) => c.kwh > 0)
      .sort((a, b) => b.kwh - a.kwh);

    const avgIndoorTemp = Number(
      (
        this.state.rooms.reduce((s, r) => s + r.currentTemp, 0) /
        Math.max(1, this.state.rooms.length)
      ).toFixed(1)
    );
    const avgHumidity = Math.round(
      this.state.rooms.reduce((s, r) => s + r.humidity, 0) /
        Math.max(1, this.state.rooms.length)
    );

    return {
      range,
      totalKwh,
      estimatedCostTry: Number((totalKwh * unitPriceTry).toFixed(2)),
      peakLoadWatts: Math.max(liveWatts + 240, 840),
      savingsVsPreviousPct: range === '24h' ? 8.4 : range === '7d' ? 11.2 : 14.6,
      avgIndoorTemp,
      avgHumidity,
      series,
      byRoom,
      byCategory,
      events: this.state.events.slice(0, 30),
    };
  }

  /**
   * Deterministic offline Turkish NLU engine for zero-internet local LAN voice control.
   */
  runLocalNluCommand(transcript: string): { replyText: string; executedActions: string[] } {
    const normalized = transcript
      .toLowerCase()
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c');

    const executedActions: string[] = [];

    // 1. Check Scenarios first
    for (const scn of this.state.scenarios) {
      const scnNorm = scn.name
        .toLowerCase()
        .replace(/ı/g, 'i')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
      const keyword = scnNorm.split(' ')[0];
      if (normalized.includes(scnNorm) || (keyword.length > 3 && normalized.includes(keyword))) {
        this.activateScenario(scn.id, 'Sesli AI');
        executedActions.push(`Senaryo başlatıldı: ${scn.name}`);
        return {
          replyText: `${scn.name} senaryosu yerel ağ üzerinden ${scn.actions.length} cihaza uygulandı.`,
          executedActions,
        };
      }
    }

    // 2. Global Security / Lock commands
    if (normalized.includes('kilitle') || normalized.includes('guvenlik')) {
      const unlock = normalized.includes('ac') || normalized.includes('kaldir');
      this.updateDevice('dev_antre_kilit', { locked: !unlock }, 'Sesli AI', 8);
      executedActions.push(unlock ? 'Dış kapı kilidi açıldı' : 'Dış kapı kilitlendi');
      if (!unlock && normalized.includes('alarm')) {
        this.updateDevice('dev_antre_alarm', { alarmState: 'away' }, 'Sesli AI', 8);
        executedActions.push('Alarm Dışarıda moduna alındı');
      }
      return {
        replyText: unlock
          ? 'Dış kapı kilidi yerel ağ üzerinden açıldı.'
          : 'Dış kapı güvenli bir şekilde kilitlendi.',
        executedActions,
      };
    }

    // 3. Extract percentage / temperature numbers
    const pctMatch = normalized.match(/%(\d{1,3})|(\d{1,3})\s*%/);
    const numMatch = normalized.match(/(\d+(?:[.,]\d+)?)/);
    const pctValue = pctMatch ? Math.min(100, Math.max(0, Number(pctMatch[1] || pctMatch[2]))) : undefined;
    const numValue = numMatch ? Number(numMatch[1].replace(',', '.')) : undefined;

    // 4. Identify target room
    const roomAliases: Array<{ id: string; keys: string[] }> = [
      { id: 'salon', keys: ['salon', 'oturma'] },
      { id: 'mutfak', keys: ['mutfak'] },
      { id: 'yatak_odasi', keys: ['yatak'] },
      { id: 'calisma_odasi', keys: ['calisma', 'ofis', 'masa'] },
      { id: 'banyo', keys: ['banyo'] },
      { id: 'antre', keys: ['antre', 'giris', 'koridor'] },
    ];
    const matchedRoom = roomAliases.find((r) => r.keys.some((k) => normalized.includes(k)));

    // 5. Climate / Temperature commands
    if (
      normalized.includes('derece') ||
      normalized.includes('sicaklik') ||
      normalized.includes('isit') ||
      normalized.includes('kombi') ||
      normalized.includes('termostat')
    ) {
      const targetTemp = numValue && numValue >= 15 && numValue <= 30 ? numValue : 22;
      const targets = this.state.devices.filter(
        (d) => d.category === 'climate' && (!matchedRoom || d.roomId === matchedRoom.id)
      );
      targets.forEach((d) => {
        this.updateDevice(d.id, { isOn: true, targetTemp, hvacMode: 'heat' }, 'Sesli AI', 9);
        executedActions.push(`${d.name} → ${targetTemp}°C`);
      });
      if (targets.length > 0) {
        return {
          replyText: `${matchedRoom ? this.state.rooms.find((r) => r.id === matchedRoom.id)?.name : 'Tüm ev'} iklimlendirmesi ${targetTemp} dereceye ayarlandı.`,
          executedActions,
        };
      }
    }

    // 6. Curtains / Blinds
    if (normalized.includes('perde') || normalized.includes('panjur')) {
      const wantClose = normalized.includes('kapat') || normalized.includes('indir');
      const pos = pctValue !== undefined ? pctValue : wantClose ? 0 : 100;
      const targets = this.state.devices.filter(
        (d) => d.category === 'covers' && (!matchedRoom || d.roomId === matchedRoom.id)
      );
      targets.forEach((d) => {
        this.updateDevice(d.id, { position: pos, isOn: pos > 0 }, 'Sesli AI', 8);
        executedActions.push(`${d.name} → %${pos}`);
      });
      if (targets.length > 0) {
        return {
          replyText: `Perde ve panjurlar %${pos} açıklık seviyesine getirildi.`,
          executedActions,
        };
      }
    }

    // 7. Lighting commands
    const turnOff = normalized.includes('kapat') || normalized.includes('sondur');
    const turnOn = normalized.includes('ac') || normalized.includes('yak') || pctValue !== undefined;
    const warmTone = normalized.includes('sicak') || normalized.includes('sari');
    const coolTone = normalized.includes('beyaz') || normalized.includes('gunisigi') || normalized.includes('soguk');

    if (
      normalized.includes('isik') ||
      normalized.includes('lamba') ||
      normalized.includes('aydinlatma') ||
      normalized.includes('spot') ||
      matchedRoom
    ) {
      const targets = this.state.devices.filter(
        (d) =>
          (matchedRoom ? d.roomId === matchedRoom.id : true) &&
          (normalized.includes('priz') ? d.category === 'power' : d.category === 'lighting')
      );
      if (targets.length > 0 && (turnOff || turnOn)) {
        const nextOn = turnOff ? false : true;
        targets.forEach((d) => {
          const patch: Partial<ZigbeeDevice> = { isOn: nextOn };
          if (pctValue !== undefined) patch.brightness = Math.max(1, pctValue);
          if (warmTone) patch.colorTemp = 2700;
          if (coolTone) patch.colorTemp = 5200;
          this.updateDevice(d.id, patch, 'Sesli AI', 6);
          executedActions.push(
            `${d.name} → ${nextOn ? 'Açık' : 'Kapalı'}${pctValue !== undefined ? ` %${pctValue}` : ''}`
          );
        });
        const roomLabel = matchedRoom
          ? this.state.rooms.find((r) => r.id === matchedRoom.id)?.name
          : 'Tüm ev';
        return {
          replyText: `${roomLabel} cihazları güncellendi (${executedActions.length} işlem).`,
          executedActions,
        };
      }
    }

    // 8. Global All Off
    if (normalized.includes('her seyi kapat') || normalized.includes('tum isiklari kapat')) {
      this.controlCategory('lighting', 'all_off', 'Sesli AI');
      executedActions.push('Tüm ev aydınlatmaları kapatıldı');
      return {
        replyText: 'Tüm ev aydınlatmaları yerel ağ üzerinden kapatıldı.',
        executedActions,
      };
    }

    // 9. Status Query
    const activeLights = this.state.devices.filter((d) => d.category === 'lighting' && d.isOn).length;
    const totalWatts = this.state.devices.reduce((s, d) => s + d.powerWatts, 0);
    return {
      replyText: `Şu anda ${activeLights} aydınlatma açık, toplam anlık tüketim ${totalWatts} Watt. Örneğin "Salondaki ışıkları %50 yap" veya "Sinema modunu başlat" diyebilirsiniz.`,
      executedActions: [],
    };
  }
}

export const zigbeeStore = new ZigbeeStore();
