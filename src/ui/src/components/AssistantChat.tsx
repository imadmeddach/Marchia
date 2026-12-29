import {
  AlertCircle,
  ArrowUp,
  Building2,
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  FileCheck2,
  HardHat,
  Plus,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { API_BASE, formatMad, formatShortDate } from '../api';
import { ensureFreshJwtToken } from '../auth';
import type { TenderSummary, ViewKey } from '../types';

interface AssistantChatProps {
  initialPrompt?: string;
  seedVersion?: number;
  onNavigate: (view: ViewKey) => void;
  onOpenInFeed: (opts: { kind: 'ao' | 'bdc'; q?: string; sources?: string[] }) => void;
}

interface ThinkingStep {
  id: string;
  status: 'pending' | 'in_progress' | 'done';
  title: string;
  detail?: string;
}

interface ScoredTender extends TenderSummary {
  priority_score?: number;
  days_left?: number | null;
}

interface VigilancePoint {
  label: string;
  detail: string;
}

interface ChatItem {
  role: 'user' | 'assistant';
  content: string;
  tenders?: ScoredTender[];
  vigilance?: VigilancePoint[];
  followups?: string[];
  steps?: ThinkingStep[];
  elapsedMs?: number;
  modelUsed?: string;
  isStreaming?: boolean;
}

const INITIAL_STEPS: ThinkingStep[] = [
  { id: 'profile', status: 'pending', title: 'Lecture du profil & critères' },
  { id: 'intent', status: 'pending', title: 'Analyse des domaines & portails' },
  { id: 'search', status: 'pending', title: 'Recherche approfondie des marchés' },
  { id: 'synth', status: 'pending', title: 'Synthèse & contrôle des montants' },
];

function renderInlineRich(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#18181B]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-[#F4F5F7] px-1.5 py-0.5 text-[13px] font-medium text-[#1A4B84]" dir="ltr">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderRichText(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/^\s*[-*•]\s+/, '').trim())
    .filter(Boolean);
  if (lines.length <= 1) {
    return <span>{renderInlineRich(lines[0] ?? text)}</span>;
  }
  return (
    <div className="flex flex-col gap-1.5">
      {lines.map((line, i) => (
        <div key={i} className="flex items-start gap-2 leading-relaxed">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84] shrink-0 mt-2" aria-hidden="true" />
          <span className="min-w-0">{renderInlineRich(line)}</span>
        </div>
      ))}
    </div>
  );
}

function PriorityDot({ score }: { score: number }) {
  const color =
    score >= 75 ? 'bg-emerald-500' : score >= 55 ? 'bg-amber-400' : 'bg-rose-500';
  return (
    <span className="inline-flex items-center justify-end gap-1.5 tabular-nums font-semibold text-[#18181B]" dir="ltr">
      <span className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
      <span>{score}</span>
    </span>
  );
}

/** Minimalist animated thinking bar (no noisy technical/model badges) */
function ThinkingBar({
  steps,
  isStreaming,
  elapsedMs,
}: {
  steps: ThinkingStep[];
  isStreaming?: boolean;
  elapsedMs?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const activeStep = steps.find((s) => s.status === 'in_progress') || steps[steps.length - 1];
  const secs = elapsedMs ? Math.max(1, Math.round(elapsedMs / 1000)) : 0;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="self-start inline-flex items-center gap-2 rounded-lg py-1 text-[13px] text-[#52525B] hover:text-[#18181B] transition-colors"
      >
        <Sparkles
          className={`w-4 h-4 shrink-0 ${
            isStreaming ? 'text-[#1A4B84] animate-sparkle-spin' : 'text-[#059669]'
          }`}
        />
        <span className={isStreaming ? 'font-medium animate-shimmer-text' : 'font-medium text-[#71717A]'}>
          {isStreaming
            ? `${activeStep?.title || 'Recherche approfondie'}${secs > 0 ? ` · ${secs}s` : ''}`
            : `Analyse terminée · ${((elapsedMs || 2800) / 1000).toFixed(1)}s`}
        </span>
        <ChevronRight
          className={`w-3.5 h-3.5 text-[#9CA3AF] transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
      </button>

      {expanded && (
        <div className="rounded-xl bg-white border border-[#ECEEF2] p-3.5 flex flex-col gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] animate-fade-slide-up">
          {steps.map((st) => (
            <div key={st.id} className="flex items-start gap-2.5">
              {st.status === 'done' ? (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
              ) : st.status === 'in_progress' ? (
                <span className="grid grid-cols-2 gap-0.5 shrink-0 mt-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84] animate-ping" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]/40" />
                </span>
              ) : (
                <Circle className="w-4 h-4 text-[#D4D8E0] shrink-0 mt-0.5" />
              )}
              <div className="flex flex-col min-w-0">
                <span
                  className={`text-[13px] ${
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
                  <span className="text-[12px] text-[#71717A]">{st.detail}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Crisp Comparative Table inspired by Claude Sonnet output (responsive card fallback on < md) */
function ComparativeTenderTable({
  tenders,
  onOpenFeed,
}: {
  tenders: ScoredTender[];
  onOpenFeed: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 animate-fade-slide-up">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-[#18181B]">Tableau comparatif</h3>
        <button
          type="button"
          onClick={onOpenFeed}
          className="text-[12.5px] font-medium text-[#1A4B84] hover:underline"
        >
          Consulter les avis →
        </button>
      </div>

      {/* Desktop clean hairline table (fits cleanly without horizontal clipping) */}
      <div className="hidden md:block rounded-xl bg-white border border-[#ECEEF2] overflow-x-auto shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <table className="w-full text-left border-collapse text-[12.5px] table-fixed">
          <thead>
            <tr className="border-b border-[#ECEEF2] bg-[#F8F9FB] text-[#52525B] font-semibold">
              <th className="py-2.5 px-2.5 w-[108px]">Référence</th>
              <th className="py-2.5 px-2.5 w-[138px]">Portail / Entité</th>
              <th className="py-2.5 px-2.5">Objet</th>
              <th className="py-2.5 px-2.5 w-[98px]">Échéance</th>
              <th className="py-2.5 px-2.5 text-right w-[112px]">Est. TTC</th>
              <th className="py-2.5 px-2.5 text-right w-[102px]">Caution</th>
              <th className="py-2.5 px-2.5 text-right w-[74px]">Priorité</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEEF2]">
            {tenders.map((t, i) => (
              <tr
                key={t.id}
                style={{ animationDelay: `${i * 45}ms` }}
                className="hover:bg-[#F8F9FB]/80 transition-colors animate-fade-slide-up"
              >
                <td className="py-2.5 px-2.5 font-medium truncate" dir="ltr">
                  <a
                    href={t.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#1A4B84] hover:underline tabular-nums truncate max-w-full"
                  >
                    <span className="truncate">{t.reference || t.tender_kind.toUpperCase()}</span>
                    <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                  </a>
                </td>
                <td className="py-2.5 px-2.5 text-[#52525B]">
                  <div className="font-medium text-[#18181B] truncate">{t.primary_source_name}</div>
                  {t.buyer_name && t.buyer_name !== t.primary_source_name && (
                    <div className="text-[11px] text-[#71717A] truncate">{t.buyer_name}</div>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-[#18181B]" dir="auto">
                  <span className="line-clamp-2 leading-snug">{t.title}</span>
                </td>
                <td className="py-2.5 px-2.5 whitespace-nowrap tabular-nums text-[#52525B]" dir="ltr">
                  <div>{formatShortDate(t.deadline_at)}</div>
                  {typeof t.days_left === 'number' && t.days_left >= 0 && (
                    <span className="text-[11px] font-medium text-[#1A4B84]">J-{t.days_left}</span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right whitespace-nowrap tabular-nums font-medium text-[#18181B]" dir="ltr">
                  {t.estimation_mad ? (
                    formatMad(t.estimation_mad, t.currency)
                  ) : (
                    <span className="text-[11.5px] font-normal text-[#9CA3AF]" title="Non publiée par le portail source">
                      Non pub.
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right whitespace-nowrap tabular-nums text-[#52525B]" dir="ltr">
                  {t.caution_mad ? (
                    formatMad(t.caution_mad, t.currency)
                  ) : (
                    <span className="text-[11.5px] font-normal text-[#9CA3AF]" title="Caution non publiée sur la fiche">
                      Non pub.
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                  <PriorityDot score={t.priority_score ?? 70} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile clean stacked cards */}
      <div className="md:hidden flex flex-col gap-2.5">
        {tenders.map((t) => (
          <div
            key={t.id}
            className="rounded-xl bg-white border border-[#ECEEF2] p-3.5 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded bg-[#F4F5F7] px-2 py-0.5 text-[12px] font-medium tabular-nums" dir="ltr">
                  {t.reference || t.tender_kind.toUpperCase()}
                </span>
                <span className="rounded-full bg-[#EEF2FF] text-[#3730A3] px-2 py-0.5 text-[11px] font-medium truncate">
                  {t.primary_source_name}
                </span>
              </div>
              <PriorityDot score={t.priority_score ?? 70} />
            </div>
            <h4 className="text-[14px] font-semibold text-[#18181B] leading-snug" dir="auto">
              {t.title}
            </h4>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#52525B] tabular-nums" dir="ltr">
              <span>{formatShortDate(t.deadline_at)}</span>
              <span>Est: {t.estimation_mad ? formatMad(t.estimation_mad, t.currency) : 'Non pub.'}</span>
              <span>Caut: {t.caution_mad ? formatMad(t.caution_mad, t.currency) : 'Non pub.'}</span>
            </div>
            <a
              href={t.source_url}
              target="_blank"
              rel="noreferrer"
              className="self-start inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1A4B84] hover:underline"
            >
              <span>Portail source</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AssistantChat({ initialPrompt = '', seedVersion = 0, onNavigate, onOpenInFeed }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useProfile, setUseProfile] = useState(true);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const lastSeedRef = useRef<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const trimmedSeed = initialPrompt.trim();
    if (trimmedSeed && seedVersion > 0 && seedVersion !== lastSeedRef.current) {
      lastSeedRef.current = seedVersion;
      setInput(trimmedSeed);
      void sendPrompt(trimmedSeed);
    }
  }, [initialPrompt, seedVersion]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  useEffect(() => {
    if (messages.length > 0) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, sending]);

  const starterActions = [
    {
      icon: Sparkles,
      text: 'Quels marchés ouverts pour mon profil ce mois-ci ?',
    },
    {
      icon: Building2,
      text: 'Appels d’offres ADM ou ONEE en cours',
    },
    {
      icon: HardHat,
      text: 'Combien de marchés BTP ouverts au Maroc ?',
    },
    {
      icon: FileCheck2,
      text: 'Derniers BDC attribués et montants gagnants',
    },
  ];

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
    }, 250);

    try {
      const callApi = (authTok: string) =>
        fetch(`${API_BASE}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authTok}`,
          },
          body: JSON.stringify({
            conversation_id: conversationId,
            message: trimmed,
            use_profile: useProfile,
            lang: 'fr',
          }),
        });

      let resp = await callApi(token);
      if (resp.status === 401) {
        localStorage.removeItem('marchia_token');
        const refreshed = await ensureFreshJwtToken(true);
        if (refreshed) resp = await callApi(refreshed);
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
              items?: ScoredTender[];
              tenders?: ScoredTender[];
              vigilance?: VigilancePoint[];
              followups?: string[];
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
                    ? { ...st, status: evt.status || st.status, title: evt.title || st.title, detail: evt.detail ?? st.detail }
                    : st
                );
                next[next.length - 1] = { ...last, steps, elapsedMs: Date.now() - startedAt };
                return next;
              });
            } else if (evt.type === 'token' && evt.text) {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                next[next.length - 1] = { ...last, content: last.content + evt.text, elapsedMs: Date.now() - startedAt };
                return next;
              });
            } else if (evt.type === 'structured') {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (!last || last.role !== 'assistant') return prev;
                next[next.length - 1] = {
                  ...last,
                  tenders: evt.tenders ?? last.tenders,
                  vigilance: evt.vigilance ?? last.vigilance,
                  followups: evt.followups ?? last.followups,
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
            // ignore partial SSE fragment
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

  const isEmpty = messages.length === 0;

  const pillComposer = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sendPrompt(input);
      }}
      className="w-full"
    >
      <div className="rounded-[24px] bg-white border border-[#E2E4E9] px-3.5 pt-3 pb-2.5 flex flex-col gap-2 focus-within:border-[#111111]/40 shadow-[0_6px_28px_rgba(15,23,42,0.06)] transition-all">
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt(input);
            }
          }}
          placeholder="Demandez un appel d'offres, BDC, caution ou acheteur…"
          className="w-full resize-none border-0 bg-transparent px-1 py-0.5 text-[15px] sm:text-[14.5px] leading-relaxed text-[#18181B] placeholder:text-[#9CA3AF] focus:outline-none max-h-32"
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setUseProfile((v) => !v)}
              title={useProfile ? 'Profil entreprise actif' : 'Tout le catalogue'}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                useProfile
                  ? 'bg-[#EFF4FA] text-[#1A4B84] border border-[#1A4B84]/20'
                  : 'bg-[#F4F5F7] text-[#52525B] border border-transparent hover:text-[#18181B]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{useProfile ? 'Mon profil' : 'Catalogue'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ai-settings')}
              title="Réglages IA"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F8F9FB] border border-[#ECEEF2] px-2.5 py-1.5 text-[12px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Réglages IA</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isEmpty && (
              <button
                type="button"
                onClick={() => {
                  setConversationId(undefined);
                  setMessages([]);
                }}
                title="Nouvelle discussion"
                className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#ECEEF2] bg-white text-[#52525B] hover:text-[#18181B]"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Envoyer"
              className="w-9 h-9 rounded-full bg-[#111111] text-white flex items-center justify-center hover:bg-slate-800 disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] shrink-0 transition-colors"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </form>
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col min-h-[calc(100dvh-52px)] md:min-h-screen bg-[#FAF9F7]/60">
      {/* Desktop ultra-minimal top bar (Mobile uses NavRail unified sticky bar + drawer) */}
      <header className="hidden md:flex px-4 py-3.5 lg:px-8 items-center justify-end gap-2">
        {!isEmpty && (
          <button
            type="button"
            onClick={() => {
              setConversationId(undefined);
              setMessages([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#ECEEF2] px-3 py-1.5 text-[12px] font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('normal')}
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#ECEEF2] px-3 py-1.5 text-[12px] font-medium text-[#52525B] hover:text-[#18181B]"
        >
          <Zap className="w-3.5 h-3.5 text-[#1A4B84]" />
          <span>Normal</span>
        </button>
      </header>

      {isEmpty ? (
        <main className="flex-1 flex flex-col items-center justify-center px-3.5 sm:px-6 py-6 sm:pb-14">
          <div className="w-full max-w-[680px] flex flex-col items-center gap-5 sm:gap-6">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-9 h-9 rounded-xl bg-[#16171A] text-[#FACC15] flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <h1 className="text-[22px] sm:text-[28px] font-semibold tracking-tight text-[#18181B] leading-tight">
                Quel marché voulez-vous analyser ?
              </h1>
              <p className="text-[13px] sm:text-[14px] text-[#71717A]">
                PMMP, établissements publics &amp; bailleurs · recherche en temps réel
              </p>
            </div>

            {pillComposer}

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {starterActions.map(({ icon: Icon, text }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => sendPrompt(text)}
                  className="flex items-start gap-2.5 rounded-2xl bg-white border border-[#ECEEF2] px-3.5 py-2.5 text-start text-[13px] leading-snug text-[#3F3F46] hover:border-[#111111]/25 hover:text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.02)] active:scale-[0.99] transition-all"
                >
                  <Icon className="w-4 h-4 text-[#1A4B84] shrink-0 mt-0.5" />
                  <span>{text}</span>
                </button>
              ))}
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col justify-between px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-0 pb-2 min-w-0">
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-5 sm:gap-6 pt-1">
            {messages.map((m, idx) =>
              m.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-2xl rounded-2xl bg-[#16171A] text-white px-4 py-2.5 text-[14.5px] leading-relaxed shadow-sm">
                    {m.content}
                  </div>
                </div>
              ) : (
                <article key={idx} className="flex items-start gap-2.5 sm:gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#16171A] text-[#FACC15] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-4">
                    {m.steps && m.steps.length > 0 && (
                      <ThinkingBar
                        steps={m.steps}
                        isStreaming={m.isStreaming}
                        elapsedMs={m.elapsedMs}
                      />
                    )}

                    {/* Clean Executive Summary */}
                    {m.content && (
                      <div className="text-[14.5px] leading-relaxed text-[#18181B] animate-fade-slide-up">
                        {renderRichText(m.content)}
                      </div>
                    )}

                    {/* Structured Comparative Table */}
                    {m.tenders && m.tenders.length > 0 && (
                      <ComparativeTenderTable
                        tenders={m.tenders}
                        onOpenFeed={() => {
                          const allBdc = m.tenders!.every((t) => t.tender_kind === 'bdc');
                          const targetKind: 'ao' | 'bdc' = allBdc ? 'bdc' : 'ao';
                          if (m.tenders!.length === 1) {
                            const only = m.tenders![0];
                            onOpenInFeed({
                              kind: only.tender_kind === 'bdc' ? 'bdc' : 'ao',
                              q: only.reference || only.title.slice(0, 42),
                            });
                          } else {
                            const uniqSources = [...new Set(m.tenders!.map((t) => t.primary_source_code).filter(Boolean))];
                            onOpenInFeed({
                              kind: targetKind,
                              q: '',
                              sources: uniqSources.length > 0 && uniqSources.length <= 3 ? uniqSources : undefined,
                            });
                          }
                        }}
                      />
                    )}

                    {/* Vigilance Points */}
                    {m.vigilance && m.vigilance.length > 0 && (
                      <section className="rounded-xl bg-white border border-[#ECEEF2] p-4 flex flex-col gap-2 animate-fade-slide-up">
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#18181B]">
                          <AlertCircle className="w-4 h-4 text-[#1A4B84]" />
                          <span>Points de vigilance</span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-[13px] text-[#52525B] ps-1">
                          {m.vigilance.map((vp) => (
                            <li key={vp.label} className="leading-snug">
                              • <strong className="font-semibold text-[#18181B]">{vp.label} :</strong> {vp.detail}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Interactive Follow-up Suggestions */}
                    {m.followups && m.followups.length > 0 && !m.isStreaming && (
                      <div className="flex flex-col gap-1.5 items-start animate-fade-slide-up">
                        {m.followups.map((fq, fIdx) => (
                          <button
                            key={fq}
                            type="button"
                            onClick={() => sendPrompt(fq)}
                            className="text-start rounded-xl bg-white border border-[#ECEEF2] px-3.5 py-2 text-[13px] text-[#1A4B84] hover:bg-[#EFF4FA] hover:border-[#1A4B84]/40 transition-colors"
                          >
                            {fIdx + 1}. {fq}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              )
            )}
            <div ref={bottomAnchorRef} />
          </div>

          <div className="w-full max-w-4xl mx-auto pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sticky bottom-0 bg-gradient-to-t from-[#FAF9F7] via-[#FAF9F7]/95 to-transparent">
            {pillComposer}
          </div>
        </main>
      )}
    </div>
  );
}
