import { ArrowUp, Plus, SlidersHorizontal, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import { formatMad } from '../api';
import { ensureFreshJwtToken } from '../auth';
import type { Lang, TenderSummary, ViewKey } from '../types';

interface AssistantChatProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
}

interface ChatItem {
  role: 'user' | 'assistant';
  content: string;
  tenders?: TenderSummary[];
}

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

export function AssistantChat({ lang, onToggleLang, onNavigate }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      content:
        lang === 'ar'
          ? 'مرحباً! اسألني بالفرنسية أو العربية عن الصفقات المفتوحة حسب القطاع، الجهة أو البوابة (بما فيها المؤسسات الحصرية خارج البوابة الوطنية).'
          : "Bonjour ! Posez votre question en français ou en arabe pour rechercher des marchés dans tous les portails (PMMP, Marsa Maroc, BKAM, IAM, ONEE, Bailleurs).",
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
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

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setSending(true);

    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      const resp = await fetch(`${apiBase}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversation_id: conversationId, message: trimmed, lang }),
      });

      if (!resp.ok || !resp.body) {
        throw new Error(`Erreur API (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let replyText = '';
      let replyTenders: TenderSummary[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;
          try {
            const evt = JSON.parse(raw) as {
              type: string;
              conversation_id?: string;
              text?: string;
              items?: TenderSummary[];
            };
            if (evt.type === 'meta' && evt.conversation_id) setConversationId(evt.conversation_id);
            if (evt.type === 'token' && evt.text) replyText += evt.text;
            if (evt.type === 'tenders' && evt.items) replyTenders = evt.items;
          } catch {
            // ignore partial SSE line
          }
        }
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: replyText, tenders: replyTenders }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : "Impossible de joindre l'Assistant IA.",
        },
      ]);
    } finally {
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
              SQL Grounded
            </span>
          </div>
          <p className="hidden sm:block text-[13px] text-[#71717A]">
            {lang === 'ar' ? 'نتائج موثقة مباشرة من قاعدة البيانات' : 'Réponses sourcées directement sur votre catalogue Neon'}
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
                'Marchés BTP ouverts au Maroc',
                'Appels d’offres ADM ou ONEE',
                'Combien de marchés ouverts ce mois-ci ?',
                'Derniers résultats & PV attribués',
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
                    <p className="text-[15px] leading-relaxed whitespace-pre-line">{renderRichText(m.content)}</p>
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
                placeholder="Demandez un marché BTP, un secteur d'activité, une région ou une source..."
                className="w-full resize-none border-0 bg-transparent p-1 text-[14px] placeholder:text-[#9CA3AF] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ECEEF2]">
                <span className="text-[12px] text-[#71717A]">Réponses sourcées sur l'index Marchia</span>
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
