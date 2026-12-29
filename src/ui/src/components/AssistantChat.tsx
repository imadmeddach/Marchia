import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  Plus,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { formatMad, formatShortDate } from '../api';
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
  { id: 'profile', status: 'pending', title: 'Lecture du profil & paramètres IA' },
  { id: 'intent', status: 'pending', title: 'Analyse de la question & domaines' },
  { id: 'search', status: 'pending', title: 'Recherche SQL & vérification des dossiers' },
  { id: 'synth', status: 'pending', title: 'Rédaction & contrôle des données' },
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

/** Custom Marchia Animated Thinking Bar (Claude / Antigravity style morphing status + collapsible steps) */
function ThinkingBar({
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
        <span className={isStreaming ? 'font-medium animate-shimmer-text' : 'font-medium text-[#52525B]'}>
          {isStreaming
            ? `${activeStep?.title || 'Enquête en cours'}${secs > 0 ? ` ${secs}s` : ''}`
            : `Analyse terminée · ${steps.length} étapes · ${((elapsedMs || 800) / 1000).toFixed(1)}s`}
        </span>
        {modelUsed && !isStreaming && (
          <span className="rounded-full bg-[#EFF4FA] text-[#1A4B84] px-2 py-0.5 text-[11px] font-medium">
            {modelUsed}
          </span>
        )}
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
          Ouvrir dans le flux →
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

export function AssistantChat({ lang, onToggleLang, onNavigate }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      content:
        lang === 'ar'
          ? 'مرحباً! اسألني بالفرنسية أو العربية عن الصفقات المفتوحة حسب القطاع، الجهة أو البوابة.'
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
    }, 250);

    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      const callApi = (authTok: string) =>
        fetch(`${apiBase}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authTok}`,
          },
          body: JSON.stringify({
            conversation_id: conversationId,
            message: trimmed,
            use_profile: useProfile,
            lang,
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
            {lang === 'ar' ? 'نتائج موثقة مباشرة من قاعدة البيانات' : 'Analyse structurée temps réel sur vos paramètres, 64 secteurs et 17 portails'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConversationId(undefined);
              setMessages(messages.slice(0, 1));
            }}
            className="hidden sm:inline-flex 2xl:hidden items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-2.5 py-1.5 text-[12px] font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('normal')}
            className="hidden sm:inline-flex 2xl:hidden items-center gap-1.5 rounded-lg bg-[#EFF4FA] text-[#1A4B84] px-2.5 py-1.5 text-[12px] font-medium"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Normal</span>
          </button>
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
        </div>
      </header>

      <div className="flex-1 flex min-w-0 px-4 lg:px-9 pb-24 md:pb-8 gap-6">
        <aside className="hidden 2xl:flex w-56 shrink-0 rounded-[14px] bg-white border border-[#ECEEF2] p-4 flex-col gap-2.5 h-fit">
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
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 pt-2">
            <div className="flex items-center sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible no-scrollbar pb-1">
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
                  <div className="max-w-2xl rounded-2xl bg-[#F4F5F7] px-4 py-3 text-[14px] leading-relaxed text-[#18181B]">
                    {m.content}
                  </div>
                </div>
              ) : (
                <article key={idx} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF4FA] text-[#1A4B84] flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-4">
                    {m.steps && m.steps.length > 0 && (
                      <ThinkingBar
                        steps={m.steps}
                        isStreaming={m.isStreaming}
                        elapsedMs={m.elapsedMs}
                        modelUsed={m.modelUsed}
                      />
                    )}

                    {/* Executive Summary */}
                    {m.content && (
                      <div className="flex flex-col gap-1.5 animate-fade-slide-up">
                        {m.steps && (
                          <div className="border-s-2 border-[#1A4B84]/40 ps-3 py-0.5 text-[12px] text-[#71717A]">
                            Données réelles extraites en direct du catalogue Marchia — vérifiez systématiquement les DCE officiels.
                          </div>
                        )}
                        <div className="text-[14.5px] leading-relaxed text-[#18181B]">
                          {renderRichText(m.content)}
                        </div>
                      </div>
                    )}

                    {/* Structured Comparative Table (Claude style) */}
                    {m.tenders && m.tenders.length > 0 && (
                      <ComparativeTenderTable
                        tenders={m.tenders}
                        onOpenFeed={() => onNavigate('ao')}
                      />
                    )}

                    {/* Bold Lead-in Vigilance Points */}
                    {m.vigilance && m.vigilance.length > 0 && (
                      <section className="rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] p-4 flex flex-col gap-2 animate-fade-slide-up">
                        <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#18181B]">
                          <AlertCircle className="w-4 h-4 text-[#1A4B84]" />
                          <span>Points de vigilance</span>
                        </div>
                        <ul className="flex flex-col gap-1.5 text-[13.5px] text-[#52525B] ps-1">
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
                      <div className="flex flex-col gap-2 animate-fade-slide-up">
                        <span className="text-[12.5px] font-medium text-[#71717A]">
                          Questions de suivi possibles :
                        </span>
                        <div className="flex flex-col gap-1.5 items-start">
                          {m.followups.map((fq, fIdx) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => sendPrompt(fq)}
                              className="text-start rounded-lg bg-white border border-[#ECEEF2] px-3 py-1.5 text-[13px] text-[#1A4B84] hover:bg-[#EFF4FA] hover:border-[#1A4B84]/40 transition-colors"
                            >
                              {fIdx + 1}. {fq}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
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
            className="w-full max-w-4xl mx-auto pt-6"
          >
            <div className="rounded-2xl bg-white border border-[#ECEEF2] p-3 lg:p-4 flex flex-col gap-3 focus-within:border-[#1A4B84] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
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
