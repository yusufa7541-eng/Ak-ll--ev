import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import type { HomeState, VoiceCommandResult } from '../types/smartHome';

interface VoiceAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  isOnline: boolean;
  localOfflineOnly: boolean;
  onStateUpdated: (nextState: HomeState) => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const QUICK_COMMANDS = [
  'Salondaki ışıkları %40 sıcak tona al',
  'Sinema modunu başlat',
  'Yatak odası sıcaklığını 21 derece yap',
  'Dış kapıyı kilitle ve alarmı kur',
  'Tüm ev ışıklarını kapat',
];

export const VoiceAssistantDrawer: React.FC<VoiceAssistantDrawerProps> = ({
  open,
  onClose,
  isOnline,
  localOfflineOnly,
  onStateUpdated,
}) => {
  const [inputText, setInputText] = useState('');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [history, setHistory] = useState<VoiceCommandResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  if (!open) return null;

  const speakReply = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'tr-TR';
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore tts errors
    }
  };

  const executeCommand = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setProcessing(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: trimmed,
          preferOffline: !isOnline || localOfflineOnly,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Komut işlenirken bir hata oluştu.');
      } else {
        const result = data as VoiceCommandResult;
        setHistory((prev) => [result, ...prev].slice(0, 12));
        onStateUpdated(result.updatedState);
        speakReply(result.replyText);
        setInputText('');
      }
    } catch {
      setErrorMsg('Yerel ağ köprüsüne bağlanılamadı.');
    } finally {
      setProcessing(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setErrorMsg('Bu tarayıcıda mikrofon tanıma desteklenmiyor; yazılı komut girebilirsiniz.');
      return;
    }

    setErrorMsg(null);
    const rec = new Rec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInputText(transcript);
        executeCommand(transcript);
      }
    };
    rec.onerror = (ev) => {
      setListening(false);
      if (ev.error === 'not-allowed') {
        setErrorMsg('Mikrofon izni reddedildi. Tarayıcı izinlerini kontrol edin.');
      } else {
        setErrorMsg('Ses algılanamadı, tekrar deneyebilir veya yazabilirsiniz.');
      }
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(inputText);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sesli Yapay Zeka Asistanı"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141820] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Drag handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              KORA Sesli Asistan
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {!isOnline || localOfflineOnly
                ? 'Yerel Ağ NLU Motoru aktif (İnternetsiz mod)'
                : 'Doğal Türkçe sesli komutlar · Düşük gecikmeli Zigbee kontrolü'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTtsEnabled((v) => !v)}
              title={ttsEnabled ? 'Sesli yanıt açık' : 'Sesli yanıt kapalı'}
              aria-label={ttsEnabled ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Asistanı kapat"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Tactile Microphone Trigger */}
          <div className="flex flex-col items-center text-center py-2">
            <button
              type="button"
              onClick={toggleMic}
              disabled={processing}
              className={`flex h-16 w-16 items-center justify-center rounded-full transition-transform active:scale-95 ${
                listening
                  ? 'bg-red-600 text-white ring-4 ring-red-600/20'
                  : 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
              }`}
              aria-label={listening ? 'Dinlemeyi durdur' : 'Sesli komut ver'}
            >
              {processing ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : listening ? (
                <MicOff className="w-7 h-7" />
              ) : (
                <Mic className="w-7 h-7" />
              )}
            </button>
            <p className="mt-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {processing
                ? 'Komut Zigbee ağına iletiliyor...'
                : listening
                  ? 'Dinleniyor... Türkçe konuşun'
                  : speechSupported
                    ? 'Konuşmak için mikrofona dokunun'
                    : 'Mikrofon desteklenmiyor · Aşağıdan komut yazın veya seçin'}
            </p>
          </div>

          {/* Quick Suggested Voice Prompts */}
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
              Örnek Komutlar
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => executeCommand(cmd)}
                  disabled={processing}
                  className="text-left rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  “{cmd}”
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Command Result Feed */}
          {history.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              {history.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-900/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                    <span>Siz: “{item.transcript}”</span>
                    <span>
                      {item.engine} · {item.latencyMs} ms
                    </span>
                  </div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {item.replyText}
                  </div>
                  {item.executedActions.length > 0 && (
                    <div className="text-xs text-teal-700 dark:text-teal-400">
                      Uygulanan: {item.executedActions.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Text Command Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-4 pb-safe border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2 bg-zinc-50/70 dark:bg-zinc-900/50"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Sesli veya yazılı komut yazın..."
            className="flex-1 h-11 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-[#141820] dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={processing || !inputText.trim()}
            aria-label="Komutu gönder"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
