import { Orb, type OrbLook } from '@yogesharc/thinking-orbs';
import {
  AlertCircle,
  ArrowUp,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  FileCheck2,
  HardHat,
  History,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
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

interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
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
        <strong key={i} className="font-semibold text-[#F4F4F2]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-white/[0.06] border border-white/[0.09] px-1.5 py-0.5 text-[13px] font-medium text-[#FACC15]"
          dir="ltr"
        >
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
          <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0 mt-2" aria-hidden="true" />
          <span className="min-w-0">{renderInlineRich(line)}</span>
        </div>
      ))}
    </div>
  );
}

function PriorityDot({ score }: { score: number }) {
  const color =
    score >= 75 ? 'bg-emerald-400' : score >= 55 ? 'bg-[#FACC15]' : 'bg-rose-400';
  return (
    <span className="inline-flex items-center justify-end gap-1.5 tabular-nums font-semibold text-[#F4F4F2]" dir="ltr">
      <span className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
      <span>{score}</span>
    </span>
  );
}

/** Map current thinking step to the 3D ThinkingOrbs state & variant */
function getOrbLookForStep(stepId?: string): OrbLook {
  if (!stepId) return { state: 'working', variant: 'gyro' };
  const id = stepId.toLowerCase();
  if (id.includes('search') || id.includes('fetch') || id.includes('query') || id.includes('db')) {
    return { state: 'searching', variant: 'lighthouse' };
  }
  if (id.includes('intent') || id.includes('plan') || id.includes('reason') || id.includes('analy')) {
    return { state: 'reasoning', variant: 'twins' };
  }
  return { state: 'working', variant: 'gyro' };
}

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
        className="self-start inline-flex items-center gap-2 rounded-lg px-2 py-1 -ms-2 text-[13px] text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.04] transition-colors"
      >
        {!isStreaming && (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
        )}
        <span className={isStreaming ? 'font-medium text-[#F4F4F2]' : 'font-medium text-[#8F9490]'}>
          {isStreaming
            ? `${activeStep?.title || 'Recherche approfondie'}${secs > 0 ? ` · ${secs}s` : ''}`
            : `Analyse terminée · ${((elapsedMs || 2800) / 1000).toFixed(1)}s`}
        </span>
        <ChevronRight
          className={`w-3.5 h-3.5 text-[#8F9490] transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
      </button>

      {expanded && (
        <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-3.5 flex flex-col gap-2 backdrop-blur-sm animate-fade-slide-up">
          {steps.map((st) => (
            <div
              key={st.id}
              className={`flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${
                st.status === 'in_progress'
                  ? 'bg-[#1B3028] border border-white/[0.10]'
                  : 'border border-transparent'
              }`}
            >
              {st.status === 'done' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : st.status === 'in_progress' ? (
                <Orb {...getOrbLookForStep(st.id)} size={16} className="text-[#FACC15] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-white/20 shrink-0 mt-0.5" />
              )}
              <div className="flex flex-col min-w-0">
                <span
                  className={`text-[13px] ${
                    st.status === 'in_progress'
                      ? 'font-semibold text-[#F4F4F2]'
                      : st.status === 'done'
                      ? 'text-[#F4F4F2]/85'
                      : 'text-[#8F9490]/70'
                  }`}
                >
                  {st.title}
                </span>
                {st.detail && st.status !== 'pending' && (
                  <span className="text-[12px] text-[#8F9490]">{st.detail}</span>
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
        <h3 className="text-[15px] font-semibold text-[#F4F4F2]">Tableau comparatif</h3>
        <button
          type="button"
          onClick={onOpenFeed}
          className="text-[12.5px] font-medium text-[#FACC15] hover:text-[#FDE047] hover:underline transition-colors"
        >
          Ouvrir dans le flux →
        </button>
      </div>

      {/* Desktop clean hairline table (fits cleanly without horizontal clipping) */}
      <div className="hidden md:block rounded-xl bg-white/[0.04] border border-white/[0.09] overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12.5px] table-fixed">
          <thead>
            <tr className="border-b border-white/[0.09] bg-white/[0.03] text-[#8F9490] font-semibold">
              <th className="py-2.5 px-2.5 w-[108px]">Référence</th>
              <th className="py-2.5 px-2.5 w-[138px]">Portail / Entité</th>
              <th className="py-2.5 px-2.5">Objet</th>
              <th className="py-2.5 px-2.5 w-[98px]">Échéance</th>
              <th className="py-2.5 px-2.5 text-right w-[112px]">Est. TTC</th>
              <th className="py-2.5 px-2.5 text-right w-[102px]">Caution</th>
              <th className="py-2.5 px-2.5 text-right w-[74px]">Priorité</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.07]">
            {tenders.map((t, i) => (
              <tr
                key={t.id}
                style={{ animationDelay: `${i * 45}ms` }}
                className="hover:bg-white/[0.07] transition-colors animate-fade-slide-up"
              >
                <td className="py-2.5 px-2.5 font-medium truncate" dir="ltr">
                  {/^https?:\/\//i.test(t.source_url || '') ? (
                    <a
                      href={t.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#FACC15] hover:text-[#FDE047] hover:underline tabular-nums truncate max-w-full"
                    >
                      <span className="truncate">{t.reference || t.tender_kind.toUpperCase()}</span>
                      <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
                    </a>
                  ) : (
                    <span className="tabular-nums text-[#F4F4F2] truncate">{t.reference || t.tender_kind.toUpperCase()}</span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-[#8F9490]">
                  <div className="font-medium text-[#F4F4F2] truncate">{t.primary_source_name}</div>
                  {t.buyer_name && t.buyer_name !== t.primary_source_name && (
                    <div className="text-[11px] text-[#8F9490] truncate">{t.buyer_name}</div>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-[#F4F4F2]" dir="auto">
                  <span className="line-clamp-2 leading-snug">{t.title}</span>
                </td>
                <td className="py-2.5 px-2.5 whitespace-nowrap tabular-nums text-[#8F9490]" dir="ltr">
                  <div>{formatShortDate(t.deadline_at)}</div>
                  {typeof t.days_left === 'number' && t.days_left >= 0 && (
                    <span className="text-[11px] font-medium text-[#FACC15]">J-{t.days_left}</span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right whitespace-nowrap tabular-nums font-medium text-[#F4F4F2]" dir="ltr">
                  {t.estimation_mad ? (
                    formatMad(t.estimation_mad, t.currency)
                  ) : (
                    <span className="text-[11.5px] font-normal text-[#8F9490]/75" title="Non publiée par le portail source">
                      Non pub.
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right whitespace-nowrap tabular-nums text-[#8F9490]" dir="ltr">
                  {t.caution_mad ? (
                    formatMad(t.caution_mad, t.currency)
                  ) : (
                    <span className="text-[11.5px] font-normal text-[#8F9490]/75" title="Caution non publiée sur la fiche">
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
            className="rounded-xl bg-white/[0.04] border border-white/[0.09] hover:bg-white/[0.07] p-3.5 flex flex-col gap-2 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded bg-white/[0.06] border border-white/[0.09] px-2 py-0.5 text-[12px] font-medium text-[#F4F4F2] tabular-nums" dir="ltr">
                  {t.reference || t.tender_kind.toUpperCase()}
                </span>
                <span className="rounded-full bg-[#1B3028] border border-white/[0.10] text-[#F4F4F2] px-2 py-0.5 text-[11px] font-medium truncate">
                  {t.primary_source_name}
                </span>
              </div>
              <PriorityDot score={t.priority_score ?? 70} />
            </div>
            <h4 className="text-[14px] font-semibold text-[#F4F4F2] leading-snug" dir="auto">
              {t.title}
            </h4>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#8F9490] tabular-nums" dir="ltr">
              <span>{formatShortDate(t.deadline_at)}</span>
              <span>Est: {t.estimation_mad ? formatMad(t.estimation_mad, t.currency) : 'Non pub.'}</span>
              <span>Caut: {t.caution_mad ? formatMad(t.caution_mad, t.currency) : 'Non pub.'}</span>
            </div>
            {/^https?:\/\//i.test(t.source_url || '') && (
              <a
                href={t.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start inline-flex items-center gap-1 text-[12.5px] font-medium text-[#FACC15] hover:underline"
              >
                <span>Portail source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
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
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const lastSeedRef = useRef<number>(0);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  async function chatAuthedFetch(path: string, init: RequestInit = {}) {
    let token = await ensureFreshJwtToken();
    if (!token) throw new Error('Session requise');
    const doReq = (tok: string) =>
      fetch(`${API_BASE}${path}`, {
        ...init,
        headers: {
          ...(init.headers || {}),
          Authorization: `Bearer ${tok}`,
        },
      });
    let resp = await doReq(token);
    if (resp.status === 401) {
      localStorage.removeItem('marchia_token');
      token = await ensureFreshJwtToken(true);
      if (token) resp = await doReq(token);
    }
    return resp;
  }

  async function refreshConversations() {
    setHistoryLoading(true);
    try {
      const resp = await chatAuthedFetch('/api/chat/conversations');
      if (resp.ok) {
        const data = (await resp.json()) as { items?: ConversationSummary[] };
        setConversations(data.items ?? []);
      }
    } catch {
      // ignore if unauthenticated
    } finally {
      setHistoryLoading(false);
    }
  }

  async function loadConversation(id: string) {
    if (sending) return;
    try {
      const resp = await chatAuthedFetch(`/api/chat/conversations/${id}`);
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        conversation: { id: string; title: string };
        messages: Array<{ role: 'user' | 'assistant'; content: string; tenders?: ScoredTender[] }>;
      };
      setConversationId(data.conversation.id);
      setMessages(
        (data.messages || []).map((m) => ({
          role: m.role,
          content: m.content,
          tenders: Array.isArray(m.tenders) && m.tenders.length ? m.tenders : undefined,
        }))
      );
      setHistoryOpen(false);
    } catch {
      // ignore
    }
  }

  async function renameConversation(id: string) {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setEditingConvId(null);
      return;
    }
    try {
      const resp = await chatAuthedFetch(`/api/chat/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      });
      if (resp.ok) {
        setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title: trimmed } : c)));
      }
    } finally {
      setEditingConvId(null);
    }
  }

  async function deleteConversation(id: string) {
    try {
      const resp = await chatAuthedFetch(`/api/chat/conversations/${id}`, { method: 'DELETE' });
      if (resp.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (conversationId === id) {
          setConversationId(undefined);
          setMessages([]);
        }
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void refreshConversations();
  }, []);

  useEffect(() => {
    const trimmedSeed = initialPrompt.trim();
    if (trimmedSeed && seedVersion > 0 && seedVersion !== lastSeedRef.current) {
      lastSeedRef.current = seedVersion;
      setInput(trimmedSeed);
      void sendPrompt(trimmedSeed);
    }
  }, [initialPrompt, seedVersion]);

  useEffect(() => {
    if (messages.length > 0) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, sending]);

  const starterActions = [
    {
      icon: null,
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
        const errBody = (await resp.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errBody?.error || `Erreur API (${resp.status})`);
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
              void refreshConversations();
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
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === 'assistant' && last.isStreaming) {
          next[next.length - 1] = {
            ...last,
            isStreaming: false,
            elapsedMs: last.elapsedMs || Date.now() - startedAt,
          };
          return next;
        }
        return prev;
      });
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
      <div className={sending ? 'marchia-composer-beam w-full' : 'w-full'}>
        <div
          className={`relative z-[1] rounded-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 backdrop-blur-md transition-all ${
            sending
              ? 'bg-white/[0.07] border border-transparent shadow-[0_8px_28px_rgba(0,0,0,0.22)]'
              : 'bg-white/[0.04] border border-white/[0.10] focus-within:border-[#FACC15]/60 focus-within:bg-[#1B3028]/25 shadow-[0_4px_18px_rgba(0,0,0,0.18)]'
          }`}
        >
          <button
            type="button"
            onClick={() => setUseProfile((v) => !v)}
            title={useProfile ? 'Profil IA actif' : 'Catalogue complet'}
            aria-label={useProfile ? 'Mon profil actif' : 'Catalogue complet'}
            className={`inline-flex items-center gap-1.5 rounded-full border p-2 sm:px-2.5 sm:py-1.5 text-[12px] font-medium shrink-0 transition-colors ${
              useProfile
                ? 'bg-[#1B3028] border-[#1B3028]/90 text-[#F4F4F2] hover:border-white/[0.16]'
                : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490] hover:bg-white/[0.07] hover:text-[#F4F4F2]'
            }`}
          >
            <UserCheck className={`w-3.5 h-3.5 shrink-0 ${useProfile ? 'text-[#FACC15]' : ''}`} />
            <span className="hidden sm:inline">{useProfile ? 'Mon profil' : 'Catalogue'}</span>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={sending ? 'Analyse des marchés en cours...' : 'Posez votre question...'}
            className="flex-1 min-w-0 border-0 bg-transparent px-1.5 py-1.5 text-[13.5px] sm:text-[14px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => onNavigate('ai-settings')}
            title="Réglages IA"
            aria-label="Réglages IA"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#8F9490] hover:bg-white/[0.07] hover:text-[#F4F4F2] shrink-0 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label={sending ? 'Analyse en cours' : 'Envoyer'}
            className="w-8 h-8 rounded-full bg-[#FACC15] text-[#0D0E0D] flex items-center justify-center hover:bg-[#FDE047] disabled:opacity-75 shrink-0 transition-colors"
          >
            {sending ? (
              <Orb state="working" size={18} className="text-[#0D0E0D]" />
            ) : (
              <ArrowUp className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </form>
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col min-h-[calc(100dvh-52px)] md:min-h-screen bg-[#0D0E0D] text-[#F4F4F2]">
      {/* Top bar (History + Nouveau + Normal) */}
      <header className="flex px-4 py-2.5 lg:px-8 items-center justify-end gap-2 relative">
        <button
          type="button"
          onClick={() => {
            const next = !historyOpen;
            setHistoryOpen(next);
            if (next) void refreshConversations();
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[12px] font-medium text-[#8F9490] hover:bg-white/[0.07] hover:text-[#F4F4F2] transition-colors"
        >
          <History className="w-3.5 h-3.5" />
          <span>Historique</span>
        </button>
        {!isEmpty && (
          <button
            type="button"
            onClick={() => {
              setConversationId(undefined);
              setMessages([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[12px] font-medium text-[#8F9490] hover:bg-white/[0.07] hover:text-[#F4F4F2] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('normal')}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[12px] font-medium text-[#F4F4F2] hover:bg-white/[0.07] hover:border-white/[0.16] transition-colors"
        >
          <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Normal</span>
        </button>

        {historyOpen && (
          <div className="absolute right-4 lg:right-8 top-12 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-[#141615] border border-white/[0.12] shadow-2xl p-2 flex flex-col gap-1 max-h-80 overflow-y-auto">
            <div className="flex items-center justify-between px-2 py-1 border-b border-white/[0.08]">
              <span className="text-[12px] font-semibold text-[#F4F4F2]">Conversations récentes</span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-[#8F9490] hover:text-[#F4F4F2] p-0.5"
                aria-label="Fermer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {historyLoading && conversations.length === 0 ? (
              <div className="px-2 py-4 text-center text-[12.5px] text-[#8F9490]">Chargement...</div>
            ) : conversations.length === 0 ? (
              <div className="px-2 py-4 text-center text-[12.5px] text-[#8F9490]">Aucune conversation</div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] transition-colors ${
                    conv.id === conversationId
                      ? 'bg-[#1B3028] text-[#F4F4F2]'
                      : 'text-[#8F9490] hover:bg-white/[0.05] hover:text-[#F4F4F2]'
                  }`}
                >
                  {editingConvId === conv.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void renameConversation(conv.id);
                      }}
                      className="flex-1 flex items-center gap-1 min-w-0"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        autoFocus
                        className="flex-1 min-w-0 rounded bg-black/40 border border-white/20 px-1.5 py-0.5 text-[12px] text-[#F4F4F2] focus:outline-none"
                      />
                      <button type="submit" className="text-emerald-400 hover:text-emerald-300 p-0.5" aria-label="Valider">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingConvId(null)}
                        className="text-[#8F9490] hover:text-[#F4F4F2] p-0.5"
                        aria-label="Annuler"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void loadConversation(conv.id)}
                        className="flex-1 text-start truncate"
                        title={conv.title}
                      >
                        {conv.title || 'Sans titre'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingConvId(conv.id);
                          setEditingTitle(conv.title || '');
                        }}
                        className="opacity-70 hover:opacity-100 text-[#8F9490] hover:text-[#FACC15] p-0.5 shrink-0"
                        aria-label="Renommer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteConversation(conv.id)}
                        className="opacity-70 hover:opacity-100 text-[#8F9490] hover:text-rose-400 p-0.5 shrink-0"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </header>

      {isEmpty ? (
        <main className="flex-1 flex flex-col items-center justify-center px-4 pb-10 sm:pb-14">
          <div className="w-full max-w-[660px] flex flex-col items-center gap-6">
            <div
              className={`flex items-center justify-center transition-transform duration-500 ${
                input.trim().length > 0 ? 'scale-105' : 'scale-100'
              }`}
            >
              <Orb
                {...(input.trim().length > 0
                  ? { state: 'working' as const, variant: 'gyro' as const }
                  : { state: 'idle' as const })}
                size={104}
                speed={input.trim().length > 0 ? 2.2 : 0.35}
                className="text-[#F4F4F2]"
              />
            </div>

            <h1 className="text-[24px] sm:text-[28px] font-medium tracking-tight text-[#F4F4F2] text-center">
              Quel marché voulez-vous analyser aujourd’hui ?
            </h1>

            {pillComposer}

            <div className="w-full max-w-[540px] flex flex-col gap-1.5 pt-1">
              {starterActions.map(({ icon: Icon, text }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => sendPrompt(text)}
                  className="flex items-start sm:items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-2.5 text-start text-[13.5px] text-[#8F9490] hover:bg-white/[0.07] hover:border-white/[0.14] hover:text-[#F4F4F2] transition-colors"
                >
                  {Icon ? (
                    <Icon className="w-4 h-4 text-[#FACC15]/85 shrink-0 mt-0.5 sm:mt-0" />
                  ) : (
                    <Orb state="idle" size={16} paused className="text-[#FACC15]/85 shrink-0 mt-0.5 sm:mt-0" />
                  )}
                  <span className="leading-snug">{text}</span>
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
                  <div className="max-w-[85%] sm:max-w-2xl rounded-2xl bg-[#1B3028] border border-white/[0.10] text-[#F4F4F2] px-4 py-2.5 text-[14.5px] leading-relaxed shadow-sm">
                    {m.content}
                  </div>
                </div>
              ) : (
                <article key={idx} className="flex items-start gap-2.5 sm:gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg bg-[#1B3028] border text-[#FACC15] flex items-center justify-center shrink-0 mt-0.5 shadow-sm transition-all ${
                      m.isStreaming
                        ? 'border-[#FACC15]/60 shadow-[0_0_16px_rgba(250,204,21,0.28)]'
                        : 'border-white/[0.10]'
                    }`}
                  >
                    {m.isStreaming ? (
                      <Orb state="working" variant="gyro" size={20} speed={1.5} className="text-[#FACC15]" />
                    ) : (
                      <Orb state="idle" size={20} paused className="text-[#FACC15]" />
                    )}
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
                      <div className="text-[14.5px] leading-relaxed text-[#F4F4F2] animate-fade-slide-up">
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
                      <section className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-4 flex flex-col gap-2 animate-fade-slide-up">
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#F4F4F2]">
                          <AlertCircle className="w-4 h-4 text-[#FACC15]" />
                          <span>Points de vigilance</span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-[13px] text-[#8F9490] ps-1">
                          {m.vigilance.map((vp) => (
                            <li key={vp.label} className="leading-snug">
                              • <strong className="font-semibold text-[#F4F4F2]">{vp.label} :</strong> {vp.detail}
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
                            className="text-start rounded-xl bg-white/[0.04] border border-white/[0.09] px-3.5 py-2 text-[13px] text-[#F4F4F2] hover:bg-[#1B3028] hover:border-white/[0.14] transition-colors"
                          >
                            <span className="text-[#FACC15] font-semibold me-1">{fIdx + 1}.</span>
                            {fq}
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

          <div className="w-full max-w-4xl mx-auto pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sticky bottom-0 bg-[#0D0E0D]/90 backdrop-blur-md">
            {pillComposer}
          </div>
        </main>
      )}
    </div>
  );
}
