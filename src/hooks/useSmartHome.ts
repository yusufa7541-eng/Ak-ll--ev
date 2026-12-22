import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DashboardLayoutConfig,
  DeviceCategory,
  HomeState,
  LanConfig,
  Scenario,
  ZigbeeDevice,
} from '../types/smartHome';

const SNAPSHOT_KEY = 'kora_home_snapshot_v1';
const QUEUE_KEY = 'kora_home_offline_queue_v1';

interface OfflineQueueItem {
  id: string;
  url: string;
  method: string;
  body?: unknown;
}

function readSnapshot(): HomeState | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as HomeState) : null;
  } catch {
    return null;
  }
}

function writeSnapshot(state: HomeState) {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function useSmartHome() {
  const [state, setState] = useState<HomeState | null>(() => readSnapshot());
  const [loading, setLoading] = useState<boolean>(() => !readSnapshot());
  const [bridgeConnected, setBridgeConnected] = useState<boolean>(false);
  const [lastLatencyMs, setLastLatencyMs] = useState<number>(6);
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(0);
  const sliderTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const flushQueue = useCallback(async () => {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      const queue: OfflineQueueItem[] = raw ? JSON.parse(raw) : [];
      if (queue.length === 0) {
        setPendingQueueCount(0);
        return;
      }
      const remaining: OfflineQueueItem[] = [];
      for (const item of queue) {
        try {
          const res = await fetch(item.url, {
            method: item.method,
            headers: { 'Content-Type': 'application/json' },
            body: item.body ? JSON.stringify(item.body) : undefined,
          });
          if (!res.ok) remaining.push(item);
        } catch {
          remaining.push(item);
        }
      }
      localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
      setPendingQueueCount(remaining.length);
    } catch {
      // ignore
    }
  }, []);

  const enqueueOffline = useCallback((url: string, method: string, body?: unknown) => {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      const queue: OfflineQueueItem[] = raw ? JSON.parse(raw) : [];
      queue.push({ id: `${Date.now()}`, url, method, body });
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-30)));
      setPendingQueueCount(queue.length);
    } catch {
      // ignore
    }
  }, []);

  // Initial fetch + SSE live local stream
  useEffect(() => {
    let active = true;

    fetch('/api/zigbee/state')
      .then((res) => res.json())
      .then((data: HomeState) => {
        if (!active) return;
        setState(data);
        writeSnapshot(data);
        setLoading(false);
        setBridgeConnected(true);
        flushQueue();
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        setBridgeConnected(false);
      });

    const es = new EventSource('/api/zigbee/stream');
    es.onopen = () => {
      if (!active) return;
      setBridgeConnected(true);
      flushQueue();
    };
    es.onmessage = (event) => {
      if (!active) return;
      try {
        const next = JSON.parse(event.data) as HomeState;
        setState(next);
        writeSnapshot(next);
        setLoading(false);
      } catch {
        // ignore keepalive parse
      }
    };
    es.onerror = () => {
      if (!active) return;
      setBridgeConnected(false);
    };

    return () => {
      active = false;
      es.close();
    };
  }, [flushQueue]);

  // Optimistic instant device update (<16ms UI response)
  const updateDevice = useCallback(
    async (deviceId: string, patch: Partial<ZigbeeDevice>, debounceMs = 0) => {
      const start = performance.now();

      // Immediate optimistic UI update
      setState((prev) => {
        if (!prev) return prev;
        const nextDevices = prev.devices.map((d) =>
          d.id === deviceId ? { ...d, ...patch, lastUpdated: new Date().toISOString() } : d
        );
        const next = { ...prev, devices: nextDevices, activeScenarioId: null };
        writeSnapshot(next);
        return next;
      });

      const sendRequest = async () => {
        try {
          const res = await fetch(`/api/zigbee/device/${deviceId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          });
          if (res.ok) {
            const data = await res.json();
            setLastLatencyMs(Math.max(2, Math.round(performance.now() - start)));
            setBridgeConnected(true);
            if (data.state) {
              setState(data.state);
              writeSnapshot(data.state);
            }
          } else {
            enqueueOffline(`/api/zigbee/device/${deviceId}`, 'POST', patch);
          }
        } catch {
          setBridgeConnected(false);
          enqueueOffline(`/api/zigbee/device/${deviceId}`, 'POST', patch);
        }
      };

      if (debounceMs > 0) {
        if (sliderTimersRef.current[deviceId]) {
          clearTimeout(sliderTimersRef.current[deviceId]);
        }
        sliderTimersRef.current[deviceId] = setTimeout(sendRequest, debounceMs);
      } else {
        await sendRequest();
      }
    },
    [enqueueOffline]
  );

  const activateScenario = useCallback(
    async (scenarioId: string) => {
      const start = performance.now();
      setState((prev) => {
        if (!prev) return prev;
        const scn = prev.scenarios.find((s) => s.id === scenarioId);
        if (!scn) return prev;
        const map = new Map(scn.actions.map((a) => [a.deviceId, a.patch]));
        const nextDevices = prev.devices.map((d) =>
          map.has(d.id) ? { ...d, ...map.get(d.id), lastUpdated: new Date().toISOString() } : d
        );
        const next = { ...prev, devices: nextDevices, activeScenarioId: scenarioId };
        writeSnapshot(next);
        return next;
      });

      try {
        const res = await fetch(`/api/zigbee/scenario/${scenarioId}`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          setLastLatencyMs(Math.max(3, Math.round(performance.now() - start)));
          if (data.state) {
            setState(data.state);
            writeSnapshot(data.state);
          }
        }
      } catch {
        enqueueOffline(`/api/zigbee/scenario/${scenarioId}`, 'POST');
      }
    },
    [enqueueOffline]
  );

  const createScenario = useCallback(
    async (input: { name: string; description: string; iconName?: Scenario['iconName'] }) => {
      const res = await fetch('/api/zigbee/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.state) {
          setState(data.state);
          writeSnapshot(data.state);
        }
      }
    },
    []
  );

  const deleteScenario = useCallback(async (scenarioId: string) => {
    const res = await fetch(`/api/zigbee/scenarios/${scenarioId}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (data.state) {
        setState(data.state);
        writeSnapshot(data.state);
      }
    }
  }, []);

  const controlRoom = useCallback(
    async (roomId: string, action: 'lights_on' | 'lights_off' | 'eco') => {
      try {
        const res = await fetch(`/api/zigbee/room/${roomId}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.state) {
            setState(data.state);
            writeSnapshot(data.state);
          }
        }
      } catch {
        enqueueOffline(`/api/zigbee/room/${roomId}/action`, 'POST', { action });
      }
    },
    [enqueueOffline]
  );

  const controlCategory = useCallback(
    async (category: DeviceCategory, action: 'all_on' | 'all_off' | 'lock_all' | 'eco') => {
      try {
        const res = await fetch(`/api/zigbee/category/${category}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.state) {
            setState(data.state);
            writeSnapshot(data.state);
          }
        }
      } catch {
        enqueueOffline(`/api/zigbee/category/${category}/action`, 'POST', { action });
      }
    },
    [enqueueOffline]
  );

  const updateLayout = useCallback(
    async (layout: DashboardLayoutConfig) => {
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...prev, layout };
        writeSnapshot(next);
        return next;
      });
      try {
        await fetch('/api/zigbee/layout', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(layout),
        });
      } catch {
        enqueueOffline('/api/zigbee/layout', 'PATCH', layout);
      }
    },
    [enqueueOffline]
  );

  const updateLanConfig = useCallback(async (partial: Partial<LanConfig>) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, lanConfig: { ...prev.lanConfig, ...partial } };
      writeSnapshot(next);
      return next;
    });
    const res = await fetch('/api/zigbee/lan-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partial),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.state) {
        setState(data.state);
        writeSnapshot(data.state);
      }
    }
  }, []);

  const applyExternalState = useCallback((nextState: HomeState) => {
    setState(nextState);
    writeSnapshot(nextState);
  }, []);

  return {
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
  };
}
