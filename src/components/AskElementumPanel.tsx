import { useMemo, useState } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import { ELEMENTS, ELEMENT_BY_NUMBER } from '../data/elements';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export function AskElementumPanel() {
  const language = useElementumStore((s) => s.language);
  const askElementNumber = useElementumStore((s) => s.askElementNumber);
  const setAskElementNumber = useElementumStore((s) => s.setAskElementNumber);
  const t = useTranslations(language);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const selectedContext =
    askElementNumber > 0 ? ELEMENT_BY_NUMBER[askElementNumber] ?? null : null;

  const suggestedQuestions = useMemo(() => {
    if (!selectedContext) {
      return [
        'Why is gold yellow?',
        "Why don't noble gases react?",
        'Why is mercury liquid at room temperature?',
        'How are elements heavier than iron formed?',
      ];
    }
    const name = selectedContext.name;
    const list: string[] = [];
    if (selectedContext.atomicNumber === 79) {
      list.push('Why is gold yellow?');
    } else if (selectedContext.atomicNumber === 80) {
      list.push('Why is mercury liquid at room temperature?');
    } else {
      list.push(`What makes ${name} (${selectedContext.symbol}) chemically distinctive?`);
    }
    list.push(`How did the universe create ${name}?`);
    list.push(`Where do we encounter ${name} in everyday life?`);
    list.push("Why don't noble gases react?");
    return list;
  }, [selectedContext]);

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const askQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    setError(null);
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: q }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: q,
          language,
          elementContext: selectedContext
            ? {
                atomicNumber: selectedContext.atomicNumber,
                symbol: selectedContext.symbol,
                name: selectedContext.name,
                category: selectedContext.category,
                atomicMass: selectedContext.atomicMass,
                electronConfiguration: selectedContext.electronConfiguration,
                phaseSTP: selectedContext.phaseSTP,
                meltingPointK: selectedContext.meltingPointK,
                boilingPointK: selectedContext.boilingPointK,
                densityGcm3: selectedContext.densityGcm3,
                electronegativity: selectedContext.electronegativity,
                ionizationEnergyEv: selectedContext.ionizationEnergyEv,
                atomicRadiusPm: selectedContext.atomicRadiusPm,
                cosmicOrigin: selectedContext.cosmicOrigin,
                discoverer: selectedContext.discoverer,
                discoveryYearLabel: selectedContext.discoveryYearLabel,
              }
            : null,
          history: nextMessages.slice(-6),
        }),
      });

      const rawText = await res.text();
      let data: { answer?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { answer?: string; error?: string };
      } catch {
        data = {};
      }

      if (!res.ok || !data.answer) {
        setError(data.error ?? 'Unable to retrieve a response right now.');
        return;
      }

      setMessages((prev) => [...prev, { role: 'model', text: data.answer! }]);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Please try a shorter question.');
      } else {
        setError('Network error while contacting the science guide.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  return (
    <section
      className="max-w-[880px] mx-auto px-4 sm:px-6 py-6"
      aria-label={t.labels.askTitle}
    >
      <div className="rounded-xl border border-white/12 bg-[#0A0E1A]/95 overflow-hidden flex flex-col min-h-[540px]">
        {/* Header with Element Context Selector */}
        <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg font-semibold text-white">
              {t.labels.askTitle}
            </h1>
            <p className="text-xs text-slate-400">{t.labels.askSubtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="ask-context-select"
              className="text-xs text-slate-400"
            >
              {t.labels.askFocusElement}:
            </label>
            <select
              id="ask-context-select"
              value={askElementNumber}
              onChange={(e) => setAskElementNumber(Number(e.target.value))}
              className="bg-[#111728] border border-white/15 rounded-md px-2.5 py-1.5 text-xs text-white cursor-pointer"
            >
              <option value={0}>{t.labels.askWholeTable}</option>
              {ELEMENTS.map((el) => (
                <option key={el.atomicNumber} value={el.atomicNumber}>
                  {el.atomicNumber} · {el.symbol} —{' '}
                  {t.elementNames[el.atomicNumber] ?? el.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {messages.length === 0 && (
            <div className="py-6 space-y-4">
              <p className="text-sm text-slate-300">{t.labels.askEmptyIntro}</p>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="px-3 py-2 rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] text-xs text-slate-200 transition-colors cursor-pointer text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed break-words ${
                  msg.role === 'user'
                    ? 'bg-amber-400/15 border border-amber-300/30 text-amber-50'
                    : 'bg-white/[0.05] border border-white/10 text-slate-200'
                }`}
              >
                <p>{msg.text}</p>
                {msg.role === 'model' && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.text, idx)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer transition-colors"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" />
                          <span>{t.labels.askCopied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t.labels.askCopy}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 text-xs text-slate-300 bg-white/[0.04] border border-white/10 animate-pulse">
                {t.labels.askThinking}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#070A13]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.labels.askPlaceholder}
            aria-label={t.labels.askPlaceholder}
            className="flex-1 bg-white/[0.04] border border-white/12 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-10 px-4 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 disabled:opacity-40 border border-amber-300/40 text-xs font-medium text-amber-100 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>{t.labels.askSend}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </section>
  );
}
