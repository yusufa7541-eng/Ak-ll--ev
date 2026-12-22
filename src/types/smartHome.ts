export type DeviceCategory =
  | 'lighting'
  | 'climate'
  | 'security'
  | 'covers'
  | 'power'
  | 'sensors';

export type HvacMode = 'heat' | 'cool' | 'auto' | 'off';
export type AlarmMode = 'disarmed' | 'home' | 'away';

export interface Room {
  id: string;
  name: string;
  floor: string;
  areaSqm: number;
  targetTemp?: number;
  currentTemp: number;
  humidity: number;
}

export interface ZigbeeDevice {
  id: string;
  name: string;
  roomId: string;
  category: DeviceCategory;
  manufacturer: string;
  model: string;
  ieeeAddress: string;
  lqi: number; // 0 - 255 Zigbee link quality
  battery?: number; // percentage
  isOn: boolean;
  pinned: boolean;
  powerWatts: number;
  todayKwh: number;
  lastUpdated: string;
  // Lighting
  brightness?: number; // 1 - 100
  colorTemp?: number; // 2700 - 6500 Kelvin
  // Climate
  currentTemp?: number;
  targetTemp?: number;
  humidity?: number;
  hvacMode?: HvacMode;
  // Security
  locked?: boolean;
  alarmState?: AlarmMode;
  contactOpen?: boolean;
  motionDetected?: boolean;
  // Covers (Perde / Panjur)
  position?: number; // 0 (closed) - 100 (open)
  // Sensors
  illuminanceLux?: number;
  pm25?: number;
  leakDetected?: boolean;
}

export interface ScenarioAction {
  deviceId: string;
  patch: Partial<
    Pick<
      ZigbeeDevice,
      'isOn' | 'brightness' | 'colorTemp' | 'targetTemp' | 'hvacMode' | 'locked' | 'alarmState' | 'position'
    >
  >;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  iconName: 'home' | 'film' | 'moon' | 'shield' | 'leaf' | 'sparkles';
  isCustom?: boolean;
  lastRun?: string;
  actions: ScenarioAction[];
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  deviceId?: string;
  deviceName: string;
  roomName: string;
  actionText: string;
  source: 'Kullanıcı' | 'Sesli AI' | 'Senaryo' | 'Otomasyon';
  latencyMs?: number;
}

export type DashboardWidgetId = 'summary' | 'scenarios' | 'quick_access' | 'activity';

export interface DashboardLayoutConfig {
  widgetOrder: DashboardWidgetId[];
  hiddenWidgets: DashboardWidgetId[];
  compactMode: boolean;
}

export interface LanConfig {
  gatewayIp: string;
  haPort: number;
  zigbee2MqttPort: number;
  zigbeeChannel: number;
  panId: string;
  localOfflineOnly: boolean;
  pinEnabled: boolean;
  pinCode: string;
  tlsLocalCert: boolean;
}

export interface HomeState {
  brandName: string;
  homeName: string;
  rooms: Room[];
  devices: ZigbeeDevice[];
  scenarios: Scenario[];
  events: ActivityEvent[];
  layout: DashboardLayoutConfig;
  lanConfig: LanConfig;
  activeScenarioId: string | null;
}

export interface EnergyPoint {
  label: string;
  kwh: number;
  costTry: number;
  avgTemp: number;
  avgHumidity: number;
}

export interface RoomConsumption {
  roomId: string;
  roomName: string;
  kwh: number;
  percentage: number;
  avgWatts: number;
}

export interface CategoryConsumption {
  category: DeviceCategory;
  label: string;
  kwh: number;
  percentage: number;
}

export interface AnalyticsReport {
  range: '24h' | '7d' | '30d';
  totalKwh: number;
  estimatedCostTry: number;
  peakLoadWatts: number;
  savingsVsPreviousPct: number;
  avgIndoorTemp: number;
  avgHumidity: number;
  series: EnergyPoint[];
  byRoom: RoomConsumption[];
  byCategory: CategoryConsumption[];
  events: ActivityEvent[];
}

export interface VoiceCommandResult {
  transcript: string;
  replyText: string;
  engine: 'Gemini AI' | 'Yerel Ağ NLU';
  executedActions: string[];
  latencyMs: number;
  updatedState: HomeState;
}
