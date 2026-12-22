import { FunctionDeclaration, GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AnalyticsReport, DeviceCategory, HomeState } from '../src/types/smartHome.ts';
import { zigbeeStore } from './zigbeeStore.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const controlDeviceTool: FunctionDeclaration = {
  name: 'controlDevice',
  description:
    'Belirli bir Zigbee cihazını açıp kapatır, parlaklık, renk sıcaklığı, hedef sıcaklık, perde açıklığı veya kilit durumunu ayarlar.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      deviceId: {
        type: Type.STRING,
        description: 'Kontrol edilecek cihazın ID değeri (ör. dev_salon_tavan)',
      },
      isOn: {
        type: Type.BOOLEAN,
        description: 'Cihazı aç (true) veya kapat (false)',
      },
      brightness: {
        type: Type.NUMBER,
        description: 'Aydınlatma parlaklığı 1 ile 100 arası',
      },
      colorTemp: {
        type: Type.NUMBER,
        description: 'Kelvin cinsinden renk sıcaklığı (2700 sıcak sarı, 4000 nötr, 6000 soğuk beyaz)',
      },
      targetTemp: {
        type: Type.NUMBER,
        description: 'Termostat hedef sıcaklığı (16 - 30 °C)',
      },
      hvacMode: {
        type: Type.STRING,
        description: 'İklim modu: heat, cool, auto veya off',
      },
      position: {
        type: Type.NUMBER,
        description: 'Perde veya panjur açıklık yüzdesi (0 kapalı, 100 tam açık)',
      },
      locked: {
        type: Type.BOOLEAN,
        description: 'Akıllı kapı kilidi durumu (true kilitli, false açık)',
      },
      alarmState: {
        type: Type.STRING,
        description: 'Alarm durumu: disarmed, home veya away',
      },
    },
    required: ['deviceId'],
  },
};

const activateScenarioTool: FunctionDeclaration = {
  name: 'activateScenario',
  description: 'Hazır bir akıllı ev senaryosunu tek seferde başlatır.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      scenarioId: {
        type: Type.STRING,
        description: 'Senaryo ID değeri (ör. scn_sinema, scn_gece, scn_eve_gelis, scn_cikis, scn_tasarruf)',
      },
    },
    required: ['scenarioId'],
  },
};

const controlRoomTool: FunctionDeclaration = {
  name: 'controlRoom',
  description: 'Bir odadaki tüm ışıkları açar, kapatır veya odayı Eko moda alır.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      roomId: {
        type: Type.STRING,
        description: 'Oda ID değeri (salon, mutfak, yatak_odasi, calisma_odasi, banyo, antre)',
      },
      action: {
        type: Type.STRING,
        description: 'lights_on, lights_off veya eco',
      },
    },
    required: ['roomId', 'action'],
  },
};

const controlCategoryTool: FunctionDeclaration = {
  name: 'controlCategory',
  description: 'Belirli bir kategorideki tüm cihazlara toplu komut gönderir.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      category: {
        type: Type.STRING,
        description: 'lighting, climate, security, covers veya power',
      },
      action: {
        type: Type.STRING,
        description: 'all_on, all_off, lock_all veya eco',
      },
    },
    required: ['category', 'action'],
  },
};

function buildCompactStateContext(state: HomeState): string {
  const roomsText = state.rooms
    .map((r) => `${r.id}(${r.name}, ${r.currentTemp}°C, %${r.humidity})`)
    .join('; ');
  const devicesText = state.devices
    .map(
      (d) =>
        `${d.id}[${d.name}|oda:${d.roomId}|kat:${d.category}|acik:${d.isOn}${
          d.brightness !== undefined ? `|parlaklik:${d.brightness}%` : ''
        }${d.targetTemp !== undefined ? `|hedef:${d.targetTemp}°C` : ''}${
          d.position !== undefined ? `|aciklik:${d.position}%` : ''
        }${d.locked !== undefined ? `|kilit:${d.locked}` : ''}${
          d.alarmState !== undefined ? `|alarm:${d.alarmState}` : ''
        }]`
    )
    .join('\n');
  const scenariosText = state.scenarios.map((s) => `${s.id}(${s.name})`).join(', ');
  return `Odalar: ${roomsText}\nSenaryolar: ${scenariosText}\nCihazlar:\n${devicesText}`;
}

export async function processAiVoiceCommand(
  transcript: string,
  preferOffline: boolean
): Promise<{
  replyText: string;
  engine: 'Gemini AI' | 'Yerel Ağ NLU';
  executedActions: string[];
}> {
  const state = zigbeeStore.getState();

  if (preferOffline || state.lanConfig.localOfflineOnly || !process.env.GEMINI_API_KEY) {
    const localResult = zigbeeStore.runLocalNluCommand(transcript);
    return {
      ...localResult,
      engine: 'Yerel Ağ NLU',
    };
  }

  const contextSummary = buildCompactStateContext(state);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Kullanıcı komutu: "${transcript}"\n\nMevcut Ev Durumu:\n${contextSummary}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'Sen KORA Home Zigbee akıllı ev asistanısın. Kullanıcının Türkçe sesli veya yazılı komutlarını doğrudan sağlanan araçları (controlDevice, activateScenario, controlRoom, controlCategory) çağırarak uygula. Kısa, net ve doğal Türkçe yanıt ver.',
      tools: [
        {
          functionDeclarations: [
            controlDeviceTool,
            activateScenarioTool,
            controlRoomTool,
            controlCategoryTool,
          ],
        },
      ],
    },
  });

  const executedActions: string[] = [];
  const calls = response.functionCalls ?? [];

  for (const call of calls) {
    const args = (call.args ?? {}) as Record<string, unknown>;
    if (call.name === 'controlDevice' && typeof args.deviceId === 'string') {
      const patch: Record<string, unknown> = {};
      if (typeof args.isOn === 'boolean') patch.isOn = args.isOn;
      if (typeof args.brightness === 'number') patch.brightness = Math.min(100, Math.max(1, args.brightness));
      if (typeof args.colorTemp === 'number') patch.colorTemp = Math.min(6500, Math.max(2700, args.colorTemp));
      if (typeof args.targetTemp === 'number') patch.targetTemp = Math.min(30, Math.max(16, args.targetTemp));
      if (typeof args.hvacMode === 'string') patch.hvacMode = args.hvacMode;
      if (typeof args.position === 'number') patch.position = Math.min(100, Math.max(0, args.position));
      if (typeof args.locked === 'boolean') patch.locked = args.locked;
      if (typeof args.alarmState === 'string') patch.alarmState = args.alarmState;

      const updated = zigbeeStore.updateDevice(args.deviceId, patch, 'Sesli AI', 12);
      if (updated) {
        executedActions.push(`${updated.name} güncellendi`);
      }
    } else if (call.name === 'activateScenario' && typeof args.scenarioId === 'string') {
      const scn = zigbeeStore.activateScenario(args.scenarioId, 'Sesli AI');
      if (scn) {
        executedActions.push(`Senaryo başlatıldı: ${scn.name}`);
      }
    } else if (
      call.name === 'controlRoom' &&
      typeof args.roomId === 'string' &&
      typeof args.action === 'string'
    ) {
      const ok = zigbeeStore.controlRoom(
        args.roomId,
        args.action as 'lights_on' | 'lights_off' | 'eco',
        'Sesli AI'
      );
      if (ok) {
        executedActions.push(`Oda kontrolü: ${args.roomId} (${args.action})`);
      }
    } else if (
      call.name === 'controlCategory' &&
      typeof args.category === 'string' &&
      typeof args.action === 'string'
    ) {
      const ok = zigbeeStore.controlCategory(
        args.category as DeviceCategory,
        args.action as 'all_on' | 'all_off' | 'lock_all' | 'eco',
        'Sesli AI'
      );
      if (ok) {
        executedActions.push(`Kategori kontrolü: ${args.category} (${args.action})`);
      }
    }
  }

  let replyText = (response.text ?? '').trim();
  if (!replyText && executedActions.length > 0) {
    replyText = `Tamamlandı: ${executedActions.join(', ')}.`;
  } else if (!replyText) {
    replyText = 'Komutunuz işlendi.';
  }

  return {
    replyText,
    engine: 'Gemini AI',
    executedActions,
  };
}

export async function analyzeHistoricalUsage(report: AnalyticsReport): Promise<{
  summary: string;
  recommendations: Array<{ title: string; detail: string; estimatedSaving: string }>;
  engine: 'Gemini AI' | 'Yerel Ağ Analizörü';
}> {
  const state = zigbeeStore.getState();

  if (state.lanConfig.localOfflineOnly || !process.env.GEMINI_API_KEY) {
    return {
      summary: `Son ${report.range === '24h' ? '24 saatte' : report.range === '7d' ? '7 günde' : '30 günde'} toplam ${report.totalKwh} kWh tüketim gerçekleşti. En yüksek tüketim ${report.byRoom[0]?.roomName ?? 'Salon'} ve ${report.byCategory[0]?.label ?? 'İklimlendirme'} kategorisinde ölçüldü.`,
      recommendations: [
        {
          title: 'Gece İklimlendirme Optimizasyonu',
          detail: `${report.byRoom[0]?.roomName ?? 'Salon'} termostatını 23:00–07:00 arası 19.5°C eko sınıra çekerek ısıtma yükünü azaltabilirsiniz.`,
          estimatedSaving: '%12 – %15 kWh tasarruf',
        },
        {
          title: 'Bekleme Modu Priz Kesintisi',
          detail: 'Evden Çıkış senaryosu ile Medya ve Çalışma İstasyonu prizlerinin otomatik kapatılması hayalet tüketimi önler.',
          estimatedSaving: 'Aylık ~14 kWh',
        },
        {
          title: 'Doğal Aydınlatma Senkronu',
          detail: 'Gündüz saatlerinde salon perdelerini %85 açık tutarak tavan aydınlatma parlaklığını %50 ile sınırlandırın.',
          estimatedSaving: 'Aylık ~6.5 kWh',
        },
      ],
      engine: 'Yerel Ağ Analizörü',
    };
  }

  const prompt = `Aşağıdaki Zigbee akıllı ev geçmiş tüketim verilerini analiz et ve Türkçe olarak kısa bir özet + 3 somut enerji/konfor optimizasyon önerisi üret:
Dönem: ${report.range}
Toplam Tüketim: ${report.totalKwh} kWh (${report.estimatedCostTry} TL)
Ortalama Sıcaklık: ${report.avgIndoorTemp} °C, Nem: %${report.avgHumidity}
En Çok Tüketen Odalar: ${report.byRoom.map((r) => `${r.roomName}: ${r.kwh} kWh (%${r.percentage})`).join(', ')}
Kategoriler: ${report.byCategory.map((c) => `${c.label}: ${c.kwh} kWh (%${c.percentage})`).join(', ')}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
                estimatedSaving: { type: Type.STRING },
              },
              required: ['title', 'detail', 'estimatedSaving'],
            },
          },
        },
        required: ['summary', 'recommendations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    summary: string;
    recommendations: Array<{ title: string; detail: string; estimatedSaving: string }>;
  };

  return {
    summary: parsed.summary || 'Analiz tamamlandı.',
    recommendations: parsed.recommendations || [],
    engine: 'Gemini AI',
  };
}
