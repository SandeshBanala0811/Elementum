import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { useFocusTrap } from '../hooks/usePerformanceHooks';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);
  const panelRef = useRef<HTMLDivElement>(null);

  useFocusTrap(open, panelRef);

  useEffect(() => {
    if (!open) return;
    const closeBtn = panelRef.current?.querySelector<HTMLButtonElement>('button');
    closeBtn?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shortcuts = [
    { keys: '1 – 6', desc: t.labels.shortcutModes },
    { keys: '⌘K / Ctrl+K', desc: t.labels.shortcutSearch },
    { keys: '← / →', desc: t.labels.shortcutArrows },
    { keys: 'Esc', desc: t.labels.shortcutEsc },
    { keys: '?', desc: t.labels.shortcutHelp },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.labels.aboutTitle}
    >
      <div
        ref={panelRef}
        className="w-full max-w-lg rounded-xl border border-white/12 bg-[#0A0E1A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              {t.labels.aboutTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          <p className="text-slate-300 leading-relaxed">
            {t.labels.aboutDescription}
          </p>

          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.labels.keyboardShortcutsTitle}
            </h3>
            <div className="rounded-lg border border-white/10 bg-white/[0.03] divide-y divide-white/[0.06]">
              {shortcuts.map((item) => (
                <div
                  key={item.keys}
                  className="px-3 py-2 flex items-center justify-between gap-4"
                >
                  <span className="text-slate-300">{item.desc}</span>
                  <kbd className="font-mono-tabular text-[11px] px-2 py-0.5 rounded bg-white/[0.06] border border-white/12 text-amber-200 shrink-0">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.labels.dataSourcesTitle}
            </div>
            <p className="text-slate-300 leading-relaxed">
              {t.labels.dataSourcesBody}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
