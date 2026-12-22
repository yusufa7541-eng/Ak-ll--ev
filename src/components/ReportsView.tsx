import React, { useEffect, useState } from 'react';
import { Download, Loader2, Sparkles } from 'lucide-react';
import type { AnalyticsReport } from '../types/smartHome';

interface ReportsViewProps {
  localOfflineOnly: boolean;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ localOfflineOnly }) => {
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('7d');
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [eventFilter, setEventFilter] = useState<'all' | 'Kullanıcı' | 'Sesli AI' | 'Senaryo'>('all');

  const [aiAnalysis, setAiAnalysis] = useState<{
    summary: string;
    recommendations: Array<{ title: string; detail: string; estimatedSaving: string }>;
    engine: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/zigbee/analytics?range=${range}`)
      .then((res) => res.json())
      .then((data: AnalyticsReport) => {
        if (!active) return;
        setReport(data);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const handleRunAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze-usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ range }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Analiz alınamadı.');
      } else {
        setAiAnalysis(data);
      }
    } catch {
      setAiError('Yerel köprüye bağlanılamadı.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Zaman Dilimi', 'Tüketim (kWh)', 'Tahmini Tutar (TL)', 'Ort. Sıcaklık (°C)', 'Nem (%)'],
      ...report.series.map((p) => [
        p.label,
        String(p.kwh),
        String(p.costTry),
        String(p.avgTemp),
        String(p.avgHumidity),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kora-home-rapor-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredEvents =
    report?.events.filter((e) => (eventFilter === 'all' ? true : e.source === eventFilter)) ?? [];

  const maxKwh = report ? Math.max(...report.series.map((s) => s.kwh), 0.5) : 1;

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Raporlama & Geçmiş Analizi
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            Enerji tüketimi, iç ortam iklim trendleri ve Zigbee cihaz olay kayıtları
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80">
            {(
              [
                { id: '24h', label: '24 Saat' },
                { id: '7d', label: '7 Gün' },
                { id: '30d', label: '30 Gün' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  range === opt.id
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!report}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#141820] dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            CSV İndir
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Toplam Tüketim</div>
              <div className="mt-2 text-2xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                {report.totalKwh} kWh
              </div>
              <div className="mt-1 text-xs font-mono text-teal-700 dark:text-teal-400">
                Önceki döneme göre -%{report.savingsVsPreviousPct}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Tahmini Maliyet</div>
              <div className="mt-2 text-2xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                {report.estimatedCostTry.toLocaleString('tr-TR')} ₺
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                3,25 ₺/kWh birim tarife
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Zirve Anlık Yük</div>
              <div className="mt-2 text-2xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                {report.peakLoadWatts} W
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Akıllı priz ve iklimlendirme
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Ortalama İç İklim</div>
              <div className="mt-2 text-2xl font-semibold font-mono text-zinc-900 dark:text-zinc-100">
                {report.avgIndoorTemp} °C
              </div>
              <div className="mt-1 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                %{report.avgHumidity} bağıl nem
              </div>
            </div>
          </div>

          {/* Energy & Climate Chart + Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Enerji Tüketimi & Sıcaklık Trendi
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Çubuklar kWh tüketimini, üst çizgi ortalama iç sıcaklığı gösterir
                  </p>
                </div>
                {hoverIdx !== null && report.series[hoverIdx] && (
                  <div className="text-xs font-mono text-zinc-700 dark:text-zinc-200">
                    {report.series[hoverIdx].label} · {report.series[hoverIdx].kwh} kWh ·{' '}
                    {report.series[hoverIdx].costTry} ₺ · {report.series[hoverIdx].avgTemp} °C
                  </div>
                )}
              </div>

              <div className="relative h-60 w-full flex items-end gap-2 sm:gap-3 pt-6 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                {report.series.map((pt, idx) => {
                  const pct = Math.max(8, Math.round((pt.kwh / maxKwh) * 100));
                  const isHovered = hoverIdx === idx;
                  return (
                    <div
                      key={pt.label}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onMouseLeave={() => setHoverIdx(null)}
                      onClick={() => setHoverIdx(idx)}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer group"
                    >
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {pt.kwh}
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full max-w-[36px] rounded-t-lg transition-colors ${
                            isHovered
                              ? 'bg-teal-600 dark:bg-teal-400'
                              : 'bg-teal-700/80 dark:bg-teal-600/80'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 sm:gap-3">
                {report.series.map((pt) => (
                  <div
                    key={pt.label}
                    className="flex-1 text-center text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate"
                  >
                    {pt.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Room & Category Share */}
            <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820] space-y-6">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Oda Bazlı Dağılım
                </h2>
                <div className="space-y-3">
                  {report.byRoom.map((r) => (
                    <div key={r.roomId}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {r.roomName}
                        </span>
                        <span className="font-mono text-zinc-500 dark:text-zinc-400">
                          {r.kwh} kWh · %{r.percentage}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          style={{ width: `${r.percentage}%` }}
                          className="h-full rounded-full bg-teal-700 dark:bg-teal-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Kategori Payı
                </h3>
                <div className="space-y-2">
                  {report.byCategory.map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-zinc-600 dark:text-zinc-300">{c.label}</span>
                      <span className="font-mono text-zinc-900 dark:text-zinc-100">
                        {c.kwh} kWh (%{c.percentage})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* AI Consumption Analyzer */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Yapay Zeka Verimlilik & Tasarruf Analizi
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {localOfflineOnly
                    ? 'Yerel Ağ Analizörü (Çevrimdışı) ile geçmiş verilerden tasarruf önerileri üretir'
                    : 'Seçili dönem verilerini inceleyerek odaya özel enerji tasarruf planı çıkarır'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={aiLoading}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {aiLoading ? 'Analiz Ediliyor...' : 'Verileri Analiz Et'}
              </button>
            </div>

            {aiError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                {aiError}
              </div>
            )}

            {aiAnalysis && (
              <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    {aiAnalysis.summary}
                  </p>
                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    Motor: {aiAnalysis.engine}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {aiAnalysis.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/70"
                    >
                      <div className="text-xs font-mono font-medium text-teal-700 dark:text-teal-400">
                        {rec.estimatedSaving}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {rec.title}
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {rec.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Audit Event Log Table */}
          <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] overflow-hidden">
            <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Cihaz & Otomasyon Olay Kaydı
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 overflow-x-auto">
                {(['all', 'Kullanıcı', 'Sesli AI', 'Senaryo'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setEventFilter(src)}
                    className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      eventFilter === src
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {src === 'all' ? 'Tümü' : src}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-500 dark:bg-zinc-900/50 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                  <tr>
                    <th className="py-3 px-5 font-medium">Zaman</th>
                    <th className="py-3 px-4 font-medium">Cihaz / Senaryo</th>
                    <th className="py-3 px-4 font-medium">Oda</th>
                    <th className="py-3 px-4 font-medium">İşlem</th>
                    <th className="py-3 px-4 font-medium">Kaynak</th>
                    <th className="py-3 px-5 font-medium text-right">Gecikme</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {filteredEvents.map((evt) => (
                    <tr
                      key={evt.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {new Date(evt.timestamp).toLocaleString('tr-TR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {evt.deviceName}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                        {evt.roomName}
                      </td>
                      <td className="py-3 px-4 text-zinc-700 dark:text-zinc-300">
                        {evt.actionText}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {evt.source}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {evt.latencyMs ?? 6} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
