import {
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Circle,
  Plus,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMad } from '../api';
import { ensureFreshJwtToken } from '../auth';
import type { Lang, TenderSummary, ViewKey } from '../types';

interface AssistantChatProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
}

interface ThinkingStep {
  id: string;
  status: 'pending' | 'in_progress' | 'done';
  title: string;
  detail?: string;
}

interface ChatItem {
  role: 'user' | 'assistant';
  content: string;
  tenders?: TenderSummary[];
  steps?: ThinkingStep[];
  elapsedMs?: number;
  modelUsed?: string;
  isStreaming?: boolean;
}

const INITIAL_STEPS: ThinkingStep[] = [
  { id: 'profile', status: 'pending', title: 'Lecture du profil & paramètres IA' },
  { id: 'intent', status: 'pending', title: 'Analyse de la question & domaines' },
  { id: 'search', status: 'pending', title: 'Recherche SQL & vérification des dossiers' },
  { id: 'synth', status: 'pending', title: 'Rédaction & contrôle des données' },
];

function renderRichText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-[#18181B]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function ThinkingTimeline({
  steps,
  isStreaming,
  elapsedMs,
  modelUsed,
}: {
  steps: ThinkingStep[];
  isStreaming?: boolean;
  elapsedMs?: number;
  modelUsed?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!isStreaming && steps.every((s) => s.status === 'done')) {
      const t = setTimeout(() => setCollapsed(true), 700);
      return () => clearTimeout(t);
    }
    setCollapsed(false);
  }, [isStreaming, steps]);

  const activeStep = steps.find((s) => s.status === 'in_progress') || steps[steps.length - 1];
  const secLabel = elapsedMs ? `${(elapsedMs / 1000).toFixed(1)}s` : '';

  return (
    <div className="rounded-xl bg-white border border-[#ECEEF2] shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-start hover:bg-[#FCFCFD] transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <span className="grid grid-cols-2 gap-0.5 shrink-0" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]/60 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]/60 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84] animate-pulse" />
            </span>
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
          )}
          <span className="text-[12.5px] font-medium text-[#18181B] truncate">
            {isStreaming
              ? activeStep?.title || 'Analyse en cours...'
              : `Raisonnement terminé · ${steps.length} étapes${secLabel ? ` · ${secLabel}` : ''}`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {modelUsed && !isStreaming && (
            <span className="hidden sm:inline rounded-full bg-[#EFF4FA] text-[#1A4B84] px-2 py-0.5 text-[11px] font-medium">
              {modelUsed}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#71717A] transition-transform ${collapsed ? '' : 'rotate-180'}`}
          />
        </div>
      </button>

      {!collapsed && (
        <div className="px-3.5 pb-3 pt-1 border-t border-[#F4F5F7] flex flex-col gap-2">
          {steps.map((st) => (
            <div key={st.id} className="flex items-start gap-2.5">
              {st.status === 'done' ? (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
              ) : st.status === 'in_progress' ? (
                <span className="grid grid-cols-2 gap-0.5 shrink-0 mt-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84] animate-ping" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]/50" />
                </span>
              ) : (
                <Circle className="w-4 h-4 text-[#D4D8E0] shrink-0 mt-0.5" />
              )}

              <div className="flex flex-col min-w-0">
                <span
                  className={`text-[13px] leading-snug ${
                    st.status === 'in_progress'
                      ? 'font-semibold text-[#18181B]'
                      : st.status === 'done'
                      ? 'text-[#52525B]'
                      : 'text-[#9CA3AF]'
                  }`}
                >
                  {st.title}
                </span>
                {st.detail && st.status !== 'pending' && (
                  <span className="text-[12px] text-[#71717A] leading-snug">{st.detail}</span>
                )}
              </div>
            </div>
          ))}

          {isStreaming && activeStep?.detail && (
            <div className="mt-1 pt-2 border-t border-[#F4F5F7] flex items-center justify-between text-[12px] text-[#71717A]">
              <span className="truncate">{activeStep.detail}</span>
              {secLabel && <span className="tabular-nums shrink-0">{secLabel} ›</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AssistantChat({ lang, onToggleLang, onNavigate }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      content:
        lang === 'ar'
          ? 'مرحباً! اسألني بالفرنسية أو العربية عن الصفقات المفتوحة حسب القطاع، الجهة أو البوابة (بما فيها المؤسسات الحصرية خارج البوابة الوطنية).'
          : "Bonjour ! Posez votre question en français : j'analyse votre profil, les 64 domaines d'activité, les 17 portails et les PV d'attribution en temps réel.",
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useProfile, setUseProfile] = useState(true);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const token = await ensureFreshJwtToken();
    if (!token) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Veuillez vous connecter depuis « Compte & Profil » pour interroger l'Assistant IA.",
        },
      ]);
      return;
    }

    const startedAt = Date.now();
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: trimmed },
      {
        role: 'assistant',
        content: '',
        steps: INITIAL_STEPS.map((s) => ({ ...s })),
        elapsedMs: 0,
        isStreaming: true,
      },
    ]);
    setInput('');
    setSending(true);

    const tick = setInterval(() => {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === 'assistant' && last.isStreaming) {
          next[next.length - 1] = { ...last, elapsedMs: Date.now() - startedAt };
        }
        return next;
      });
    }, 200);

    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      let resp = await fetch(`${apiBase}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          conversation_id: conversationId,
          message: trimmed,
          use_profile: useProfile,
          lang,
        }),
      });

      if (resp.status === 401) {
        localStorage.removeItem('marchia_token');
        const refreshed = await ensureFreshJwtToken(true);
        if (refreshed) {
          resp = await fetch(`${apiBase}/api/chat`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${refreshed}`,
            },
            body: JSON.stringify({
              conversation_id: conversationId,
              message: trimmed,
              use_profile: useProfile,
              lang,
            }),
          });
        }
      }

      if (resp.status === 401) {
        throw new Error('Session expirée ou non connectée — veuillez vous connecter depuis « Compte & Profil ».');
      }
      if (!resp.ok || !resp.body) {
        throw new Error(`Erreur API (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;
          try {
            const evt = JSON.parse(raw) as {
              type: string;
              conversation_id?: string;
              id?: string;
              status?: 'pending' | 'in_progress' | 'done';
              title?: string;
              detail?: string;
              text?: string;
              model?: string;
              items?: TenderSummary[];
            };

            if (evt.type === 'meta' && evt.conversation_id) {
              setConversationId(evt.conversation_id);
            } else if (evt.type === 'step' && evt.id) {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                const steps = (last.steps || []).map((st) =>
                  st.id === evt.id
                    ? {
                        ...st,
                        status: evt.status || st.status,
                        title: evt.title || st.title,
                        detail: evt.detail ?? st.detail,
                      }
                    : st
                );
                next[next.length - 1] = {
                  ...last,
                  steps,
                  elapsedMs: Date.now() - startedAt,
                };
                return next;
              });
            } else if (evt.type === 'token' && evt.text) {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                next[next.length - 1] = {
                  ...last,
                  content: last.content + evt.text,
                  elapsedMs: Date.now() - startedAt,
                };
                return next;
              });
            } else if (evt.type === 'tenders' && evt.items) {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                next[next.length - 1] = { ...last, tenders: evt.items };
                return next;
              });
            } else if (evt.type === 'done') {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                next[next.length - 1] = {
                  ...last,
                  isStreaming: false,
                  modelUsed: evt.model,
                  elapsedMs: Date.now() - startedAt,
                };
                return next;
              });
            }
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        const errMsg = err instanceof Error ? err.message : "Impossible de joindre l'Assistant IA.";
        if (last?.role === 'assistant' && last.isStreaming) {
          next[next.length - 1] = { ...last, content: errMsg, isStreaming: false };
          return next;
        }
        return [...prev, { role: 'assistant', content: errMsg }];
      });
    } finally {
      clearInterval(tick);
      setSending(false);
    }
  }

  return (
    <div className="flex-1 min-w-0 flex flex-col min-h-screen">
      <header className="px-4 py-4 lg:px-9 lg:pt-7 lg:pb-3 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[20px] font-semibold text-[#18181B]">
              {lang === 'ar' ? 'المساعد الذكي مرشيا' : 'Assistant IA'}
            </h1>
            <span className="rounded-full bg-[#EFF4FA] text-[#1A4B84] px-2.5 py-0.5 text-[12px] font-medium">
              SQL + Workers AI
            </span>
          </div>
          <p className="hidden sm:block text-[13px] text-[#71717A]">
            {lang === 'ar' ? 'نتائج موثقة مباشرة من قاعدة البيانات' : 'Analyse temps réel sur vos paramètres compte, 64 secteurs et 17 portails'}
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] p-1 gap-1">
          <button
            type="button"
            onClick={() => onToggleLang('fr')}
            className={`rounded px-2 py-1 text-[12px] font-medium ${
              lang === 'fr' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
            }`}
          >
            FR
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('ar')}
            className={`rounded px-2 py-1 text-[12px] font-medium ${
              lang === 'ar' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
            }`}
          >
            العربية
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-w-0 px-4 lg:px-9 pb-24 md:pb-8 gap-6">
        <aside className="hidden xl:flex w-64 shrink-0 rounded-[14px] bg-white border border-[#ECEEF2] p-4 flex-col gap-2.5 h-fit">
          <button
            type="button"
            onClick={() => {
              setConversationId(undefined);
              setMessages(messages.slice(0, 1));
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px] font-medium hover:bg-[#EFF4FA] hover:text-[#1A4B84]"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle recherche IA</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('normal')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A4B84] text-white px-3 py-2 text-[13px] font-medium hover:bg-[#143A66]"
          >
            <Zap className="w-4 h-4" />
            <span>Lancer Scan Normal</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai-settings')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white border border-[#ECEEF2] px-3 py-2 text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Paramètres IA</span>
          </button>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 pt-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                'Quels marchés ouverts pour mon profil ce mois-ci ?',
                'Appels d’offres ADM ou ONEE ?',
                'Combien de marchés BTP ouverts au Maroc ?',
                'Derniers BDC attribués et montants gagnants',
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => sendPrompt(starter)}
                  className="rounded-full bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[12px] text-[#52525B] hover:border-[#D4D8E0] whitespace-nowrap shrink-0"
                >
                  {starter}
                </button>
              ))}
            </div>

            {messages.map((m, idx) =>
              m.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-xl rounded-[14px] bg-[#F4F5F7] px-4 py-3 text-[14px] leading-relaxed">
                    {m.content}
                  </div>
                </div>
              ) : (
                <article key={idx} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF4FA] text-[#1A4B84] flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-3">
                    {m.steps && m.steps.length > 0 && (
                      <ThinkingTimeline
                        steps={m.steps}
                        isStreaming={m.isStreaming}
                        elapsedMs={m.elapsedMs}
                        modelUsed={m.modelUsed}
                      />
                    )}
                    {m.content && (
                      <p className="text-[15px] leading-relaxed whitespace-pre-line">{renderRichText(m.content)}</p>
                    )}
                    {m.tenders?.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 flex flex-col gap-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {t.reference && (
                              <span className="rounded bg-[#F4F5F7] px-2 py-0.5 text-[12px] font-medium" dir="ltr">
                                {t.reference}
                              </span>
                            )}
                            <span className="rounded-full bg-[#EEF2FF] text-[#3730A3] px-2.5 py-0.5 text-[12px] font-medium">
                              {t.primary_source_name}
                            </span>
                          </div>
                          <span className="text-[13px] font-semibold tabular-nums" dir="ltr">
                            {formatMad(t.estimation_mad ?? t.caution_mad, t.currency)}
                          </span>
                        </div>
                        <h3 className="text-[15px] font-semibold leading-snug" dir="auto">
                          {t.title}
                        </h3>
                        <div className="flex items-center justify-between text-[13px] text-[#71717A]">
                          <span>{t.buyer_name || t.primary_source_name}</span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onNavigate('ao')}
                              className="text-[#1A4B84] font-medium hover:underline"
                            >
                              Ouvrir dans le flux
                            </button>
                            <a
                              href={t.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#1A4B84] font-medium hover:underline"
                            >
                              Portail source ↗
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              )
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="w-full max-w-3xl mx-auto pt-6"
          >
            <div className="rounded-2xl bg-white border border-[#ECEEF2] p-3 lg:p-4 flex flex-col gap-3 focus-within:border-[#1A4B84]">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt(input);
                  }
                }}
                placeholder="Demandez un marché BTP, une caution, un PV ou vos priorités du mois..."
                className="w-full resize-none border-0 bg-transparent p-1 text-[14px] placeholder:text-[#9CA3AF] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#ECEEF2]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUseProfile((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium border transition-colors ${
                      useProfile
                        ? 'bg-[#EFF4FA] border-[#1A4B84]/40 text-[#1A4B84]'
                        : 'bg-[#F8F9FB] border-[#ECEEF2] text-[#71717A]'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{useProfile ? 'Profil IA actif' : 'Tout le catalogue'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-settings')}
                    className="text-[12px] text-[#71717A] hover:text-[#18181B]"
                  >
                    Paramètres IA
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  aria-label="Envoyer"
                  className="w-8 h-8 rounded-lg bg-[#1A4B84] text-white flex items-center justify-center hover:bg-[#143A66] disabled:opacity-50"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
