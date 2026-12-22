import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { analyzeHistoricalUsage, processAiVoiceCommand } from './server/aiAssistant.ts';
import { zigbeeStore } from './server/zigbeeStore.ts';
import type { DeviceCategory } from './src/types/smartHome.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health & Local Network Discovery info
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      bridge: 'KORA Zigbee Local Bridge',
      uptimeSec: Math.round(process.uptime()),
      devicesCount: zigbeeStore.getState().devices.length,
    });
  });

  // Full Zigbee Home State
  app.get('/api/zigbee/state', (_req, res) => {
    res.json(zigbeeStore.getState());
  });

  // Low-latency Server-Sent Events stream for real-time LAN device sync
  app.get('/api/zigbee/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`data: ${JSON.stringify(zigbeeStore.getState())}\n\n`);

    const unsubscribe = zigbeeStore.subscribe((nextState) => {
      res.write(`data: ${JSON.stringify(nextState)}\n\n`);
    });

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  });

  // Control single Zigbee device
  app.post('/api/zigbee/device/:id', (req, res) => {
    const start = performance.now();
    const { id } = req.params;
    const patch = req.body ?? {};
    const latencyMs = Math.max(2, Math.round(performance.now() - start + 3));
    const updated = zigbeeStore.updateDevice(id, patch, 'Kullanıcı', latencyMs);

    if (!updated) {
      res.status(404).json({ error: 'Cihaz bulunamadı.' });
      return;
    }

    res.json({
      device: updated,
      latencyMs,
      state: zigbeeStore.getState(),
    });
  });

  // Trigger one-tap Scenario
  app.post('/api/zigbee/scenario/:id', (req, res) => {
    const start = performance.now();
    const { id } = req.params;
    const scenario = zigbeeStore.activateScenario(id, 'Senaryo');
    if (!scenario) {
      res.status(404).json({ error: 'Senaryo bulunamadı.' });
      return;
    }
    res.json({
      scenario,
      latencyMs: Math.max(4, Math.round(performance.now() - start + 5)),
      state: zigbeeStore.getState(),
    });
  });

  // Create custom scenario
  app.post('/api/zigbee/scenarios', (req, res) => {
    const { name, description, iconName } = req.body ?? {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Senaryo adı zorunludur.' });
      return;
    }
    const created = zigbeeStore.createScenario({ name, description: description || '', iconName });
    res.status(201).json({ scenario: created, state: zigbeeStore.getState() });
  });

  // Delete custom scenario
  app.delete('/api/zigbee/scenarios/:id', (req, res) => {
    const ok = zigbeeStore.deleteScenario(req.params.id);
    if (!ok) {
      res.status(400).json({ error: 'Yalnızca özel senaryolar silinebilir.' });
      return;
    }
    res.json({ state: zigbeeStore.getState() });
  });

  // Room-wide bulk action
  app.post('/api/zigbee/room/:id/action', (req, res) => {
    const { action } = req.body ?? {};
    if (!['lights_on', 'lights_off', 'eco'].includes(action)) {
      res.status(400).json({ error: 'Geçersiz oda eylemi.' });
      return;
    }
    const ok = zigbeeStore.controlRoom(req.params.id, action, 'Kullanıcı');
    if (!ok) {
      res.status(404).json({ error: 'Oda bulunamadı.' });
      return;
    }
    res.json({ state: zigbeeStore.getState() });
  });

  // Category-wide bulk action
  app.post('/api/zigbee/category/:category/action', (req, res) => {
    const { action } = req.body ?? {};
    if (!['all_on', 'all_off', 'lock_all', 'eco'].includes(action)) {
      res.status(400).json({ error: 'Geçersiz kategori eylemi.' });
      return;
    }
    zigbeeStore.controlCategory(req.params.category as DeviceCategory, action, 'Kullanıcı');
    res.json({ state: zigbeeStore.getState() });
  });

  // Save customizable dashboard layout
  app.patch('/api/zigbee/layout', (req, res) => {
    const layout = zigbeeStore.updateLayout(req.body);
    res.json({ layout, state: zigbeeStore.getState() });
  });

  // Save Local LAN & Security config
  app.post('/api/zigbee/lan-config', (req, res) => {
    const lanConfig = zigbeeStore.updateLanConfig(req.body ?? {});
    res.json({ lanConfig, state: zigbeeStore.getState() });
  });

  // Historical Usage & Comprehensive Analytics
  app.get('/api/zigbee/analytics', (req, res) => {
    const q = req.query.range;
    const range: '24h' | '7d' | '30d' = q === '24h' || q === '30d' ? q : '7d';
    res.json(zigbeeStore.getAnalytics(range));
  });

  // AI Voice / Natural Language Command
  app.post('/api/ai/command', async (req, res) => {
    const start = performance.now();
    const { transcript, preferOffline } = req.body ?? {};
    if (!transcript || typeof transcript !== 'string' || !transcript.trim()) {
      res.status(400).json({ error: 'Lütfen bir sesli veya yazılı komut girin.' });
      return;
    }

    try {
      const result = await processAiVoiceCommand(transcript.trim(), Boolean(preferOffline));
      const latencyMs = Math.max(8, Math.round(performance.now() - start));
      res.json({
        transcript: transcript.trim(),
        ...result,
        latencyMs,
        updatedState: zigbeeStore.getState(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      // If network is unreachable in isolated LAN, execute local NLU cleanly
      if (
        message.includes('fetch failed') ||
        message.includes('ENOTFOUND') ||
        message.includes('ECONNREFUSED')
      ) {
        const local = zigbeeStore.runLocalNluCommand(transcript.trim());
        res.json({
          transcript: transcript.trim(),
          ...local,
          engine: 'Yerel Ağ NLU',
          latencyMs: Math.max(5, Math.round(performance.now() - start)),
          updatedState: zigbeeStore.getState(),
        });
        return;
      }
      console.error('AI voice command error:', err);
      res.status(500).json({
        error: `Yapay zeka komutu işlenemedi: ${message}`,
      });
    }
  });

  // AI Historical Usage Analysis
  app.post('/api/ai/analyze-usage', async (req, res) => {
    const rangeParam = req.body?.range;
    const range: '24h' | '7d' | '30d' =
      rangeParam === '24h' || rangeParam === '30d' ? rangeParam : '7d';
    const report = zigbeeStore.getAnalytics(range);

    try {
      const analysis = await analyzeHistoricalUsage(report);
      res.json(analysis);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('AI analytics error:', err);
      res.status(500).json({
        error: `Yapay zeka analizi tamamlanamadı: ${message}`,
      });
    }
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KORA Home Zigbee Bridge listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
