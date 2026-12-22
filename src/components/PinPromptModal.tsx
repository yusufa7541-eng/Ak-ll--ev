import React, { useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';

interface PinPromptModalProps {
  open: boolean;
  expectedPin: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const PinPromptModal: React.FC<PinPromptModalProps> = ({
  open,
  expectedPin,
  onSuccess,
  onCancel,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  if (!open) return null;

  const pushDigit = (digit: string) => {
    if (entered.length >= 4) return;
    const next = entered + digit;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        setEntered('');
        onSuccess();
      } else {
        setError(true);
        setTimeout(() => setEntered(''), 350);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Güvenlik PIN Doğrulaması"
    >
      <div className="w-full max-w-xs rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141820] shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <Lock className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Güvenlik PIN Kodu
          </div>
          <button
            type="button"
            onClick={() => {
              setEntered('');
              setError(false);
              onCancel();
            }}
            aria-label="İptal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          Kilit veya alarm işlemi için 4 haneli PIN kodunuzu girin.
        </p>

        <div className="my-5 flex justify-center gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                error
                  ? 'border-red-600 bg-red-600'
                  : idx < entered.length
                    ? 'border-teal-700 bg-teal-700 dark:border-teal-400 dark:bg-teal-400'
                    : 'border-zinc-300 dark:border-zinc-700'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="mb-3 text-center text-xs text-red-600 dark:text-red-400">
            Hatalı PIN kodu, tekrar deneyin.
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => pushDigit(d)}
              className="h-12 rounded-xl border border-zinc-200 bg-zinc-50 text-base font-mono font-medium text-zinc-900 hover:bg-zinc-100 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="h-12 rounded-xl border border-zinc-200 bg-zinc-50 text-base font-mono font-medium text-zinc-900 hover:bg-zinc-100 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setEntered((s) => s.slice(0, -1))}
            aria-label="Sil"
            className="flex h-12 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
