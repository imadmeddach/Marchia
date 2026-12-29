import {
  ArrowRight,
  BellRing,
  ChevronDown,
  FileSearch,
  Globe2,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FacetSource, Lang, ViewKey } from '../types';

interface HomeLandingProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
  onSearch: (query: string, sectorCode?: string) => void;
  sources: FacetSource[];
}

const MOROCCO_HUBS = [
  { id: 'tanger', name: 'Tanger Med · TMSA', x: 190, y: 42, count: 'TTA' },
  { id: 'rabat', name: 'Rabat · PMMP / BKAM', x: 145, y: 95, count: 'RSK' },
  { id: 'casa', name: 'Casablanca · Marsa / ADM / ONEE', x: 120, y: 125, count: 'CSK' },
  { id: 'oujda', name: 'Oujda · Oriental', x: 285, y: 82, count: 'ORI' },
  { id: 'marrakech', name: 'Marrakech-Safi', x: 112, y: 198, count: 'MSF' },
  { id: 'agadir', name: 'Agadir · SRM Souss-Massa', x: 86, y: 245, count: 'SMA' },
];

const INSTITUTION_LOGOS: Array<{
  code: string;
  abbr: string;
  name: string;
  color: string;
}> = [
  { code: 'pmmp_ao', abbr: 'PMMP', name: 'Marchés Publics (TGR)', color: '#1A4B84' },
  { code: 'onee', abbr: 'ONEE', name: 'ONEE Électricité & Eau', color: '#0284C7' },
  { code: 'marsa_maroc', abbr: 'MARSA', name: 'Marsa Maroc', color: '#0369A1' },
  { code: 'bkam', abbr: 'BKAM', name: 'Bank Al-Maghrib', color: '#7C2D12' },
  { code: 'adm', abbr: 'ADM', name: 'Autoroutes du Maroc', color: '#1D4ED8' },
  { code: 'tangermed', abbr: 'TMSA', name: 'Tanger Med', color: '#0F766E' },
  { code: 'iam', abbr: 'IAM', name: 'Maroc Telecom', color: '#EA580C' },
  { code: 'ram', abbr: 'RAM', name: 'Royal Air Maroc', color: '#B91C1C' },
  { code: 'srm_sm', abbr: 'SRM', name: 'SRM Régionales', color: '#047857' },
  { code: 'redal', abbr: 'REDAL', name: 'Redal · Amendis', color: '#BE123C' },
  { code: 'worldbank', abbr: 'WB', name: 'World Bank', color: '#1E3A8A' },
  { code: 'ebrd', abbr: 'EBRD', name: 'EBRD · BERD', color: '#1E40AF' },
  { code: 'afdb', abbr: 'AfDB', name: 'BAD · AfDB', color: '#166534' },
  { code: 'ungm', abbr: 'UNGM', name: 'Nations Unies', color: '#0369A1' },
];

export function HomeLanding({ lang, onToggleLang, onNavigate, onSearch, sources }: HomeLandingProps) {
  const [query, setQuery] = useState('');
  const [scrolledDark, setScrolledDark] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => {
      setScrolledDark(window.scrollY > 680);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const totalIndexed = sources.reduce((acc, s) => acc + (s.tender_count || 0), 0);

  const features = [
    {
      icon: Globe2,
      title: lang === 'ar' ? 'اكتشاف موحد عبر البوابات' : 'Découverte Multi-Portails',
      desc:
        lang === 'ar'
          ? 'تجميع PMMP والمؤسسات العمومية المستقلة والمانحين الدوليين مع إزالة التكرار تلقائياً.'
          : 'Agrégez marchespublics.gov.ma, les EEPs hors PMMP (ONEE, Marsa Maroc, BKAM, ADM, IAM) et les bailleurs sans doublons.',
      linkLabel: lang === 'ar' ? 'تصفح طلبات العروض ←' : "Explorer les appels d'offres →",
      view: 'ao' as ViewKey,
    },
    {
      icon: Zap,
      title: lang === 'ar' ? 'مسح Normal الشهري بالذكاء الاصطناعي' : 'Scan Normal Mensuel par Priorité',
      desc:
        lang === 'ar'
          ? 'بنقرة واحدة يبحث الذكاء الاصطناعي في صفقات وسندات الطلب للشهر ويرتبها حسب قطاعك وميزانيتك.'
          : 'En un clic, votre IA analyse tous les AO et BDC du mois et les classe selon vos secteurs, budgets et délais.',
      linkLabel: lang === 'ar' ? 'تشغيل مسح Normal ←' : 'Lancer mon scan Normal →',
      view: 'normal' as ViewKey,
    },
    {
      icon: TrendingUp,
      title: lang === 'ar' ? 'ذكاء السوق والمؤشر P25–P75' : 'Intelligence Marché & Repères P25–P75',
      desc:
        lang === 'ar'
          ? 'تحليل محاضر الإسناد التاريخية وحساب السعر المرجعي وفق مرسوم الصفقات العمومية.'
          : 'Exploitez les PV d’attribution et les fourchettes P25–P75 par secteur pour calibrer vos offres (Décret 2-22-431).',
      linkLabel: lang === 'ar' ? 'عرض النتائج والمحاضر ←' : 'Consulter les résultats & PV →',
      view: 'results' as ViewKey,
    },
    {
      icon: BellRing,
      title: lang === 'ar' ? 'مراقبة ذكية وتنبيهات فورية' : 'Veille Automatisée & Alertes',
      desc:
        lang === 'ar'
          ? 'تتبع التعديلات وتأجيلات المواعيد وتوصل بتنبيهات فورية فور نشر أي صفقة جديدة.'
          : 'Détectez automatiquement les rectificatifs, reports et nouvelles parutions sans surveiller 17 portails à la main.',
      linkLabel: lang === 'ar' ? 'تفعيل التنبيهات ←' : 'Configurer mes alertes →',
      view: 'alerts' as ViewKey,
    },
    {
      icon: Sparkles,
      title: lang === 'ar' ? 'مساعد الذكاء الاصطناعي المحادثي' : 'Assistant IA Marchia',
      desc:
        lang === 'ar'
          ? 'اطرح أي سؤال بالعربية أو الفرنسية واحصل على إجابات موثقة مباشرة من قاعدة البيانات.'
          : 'Interrogez le catalogue en français naturel : cautions, acheteurs, estimations, BDC et statistiques temps réel.',
      linkLabel: lang === 'ar' ? 'تحدث مع المساعد ←' : "Interroger l'Assistant IA →",
      view: 'assistant' as ViewKey,
    },
    {
      icon: FileSearch,
      title: lang === 'ar' ? 'الوصول السريع إلى DCE و BDC' : 'Accès Direct DCE & Bons de Commande',
      desc:
        lang === 'ar'
          ? 'تصفح ملفات الاستشارة وسندات الطلب المصنفة حسب طبيعة الخدمة.'
          : 'Accédez aux dossiers de consultation, avis et ~340 natures de prestation BDC depuis une seule interface.',
      linkLabel: lang === 'ar' ? 'استكشاف سندات الطلب ←' : 'Voir les bons de commande →',
      view: 'bdc' as ViewKey,
    },
  ];

  const steps = [
    {
      num: 'ÉTAPE 01',
      title: 'Configurez votre entreprise & vos secteurs',
      desc: "Sélectionnez vos domaines d'activité, régions du Maroc (12 régions / 75 provinces), fourchettes budgétaires et portails favoris lors de l'onboarding.",
      footer: 'Synchronisation profil instantanée · Loi n° 09-08',
    },
    {
      num: 'ÉTAPE 02',
      title: 'Lancez le Scan « Normal » du mois',
      desc: 'Votre espace IA balaie automatiquement les appels d’offres et bons de commande actifs du mois, élimine vos mots-clés exclus et classe les dossiers par priorité.',
      footer: 'Scoring multi-critères AO + BDC en < 2 secondes',
    },
    {
      num: 'ÉTAPE 03',
      title: 'Interrogez & qualifiez avec l’Assistant IA',
      desc: 'Demandez en français les cautions, estimations, repères sectoriels P25–P75 ou historiques d’attribution avant de mobiliser vos équipes.',
      footer: 'Réponses sourcées directement sur Neon PostgreSQL',
    },
    {
      num: 'ÉTAPE 04',
      title: 'Suivez le pipeline & déposez sans surprise',
      desc: 'Enregistrez vos marchés à étudier, surveillez les rectificatifs et téléchargez les DCE directement sur le portail officiel.',
      footer: 'Veille continue toutes les heures sur 17 sources',
    },
  ];

  const faqs = [
    {
      q: "Que regroupe exactement la plateforme Marchia ?",
      a: "Marchia centralise en une seule base unifiée les appels d'offres et bons de commande de marchespublics.gov.ma (PMMP), des grands établissements publics marocains qui publient sur leurs propres portails (ONEE, Marsa Maroc, BKAM, ADM, Tanger Med, IAM, RAM, SRM) et des bailleurs internationaux actifs au Maroc.",
    },
    {
      q: "Comment fonctionne le bouton « Normal » dans l'Assistant IA ?",
      a: "Une fois votre compte et votre page « Paramètres IA » configurés (secteurs, horizon mensuel, budget, délai minimum, mots-clés inclus/exclus), un clic sur Normal analyse tous les AO et BDC du mois en cours et vous les restitue classés par score de priorité.",
    },
    {
      q: "Les appels d'offres publiés sur deux portails créent-ils des doublons ?",
      a: "Non. Notre moteur de déduplication relie automatiquement les avis identiques publiés à la fois sur le site d'un établissement public et sur le PMMP en une fiche unique affichant toutes ses sources officielles.",
    },
    {
      q: "Est-ce que l'Assistant IA invente des marchés ou des montants ?",
      a: "Jamais. Chaque réponse de l'Assistant IA Marchia est ancrée sur des requêtes SQL exécutées en temps réel sur notre base PostgreSQL : références, acheteurs, dates limites, cautions et estimations proviennent exclusivement des avis indexés.",
    },
    {
      q: "Comment sont calculées les fourchettes P25–P75 et le seuil du décret ?",
      a: "Les repères sectoriels P25–P75 sont calculés à partir des estimations et résultats historiques par secteur d'activité, et le calculateur de prix de référence suit la formule officielle du Décret n° 2-22-431.",
    },
    {
      q: "Mes données d'entreprise sont-elles protégées ?",
      a: "Oui. Conformément à la Loi marocaine n° 09-08, vous gardez un contrôle total avec consentement explicite, page dédiée de confidentialité (/confidentialite) et suppression intégrale en libre-service (/suppression-compte).",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* 1. Sticky Adaptive Navbar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 border-b ${
          scrolledDark
            ? 'bg-slate-900/95 backdrop-blur-xl border-slate-800 text-white'
            : 'bg-white/90 backdrop-blur-md border-slate-200/80 text-slate-900'
        }`}
      >
        <div className="max-w-7xl mx-auto h-16 lg:h-20 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-[#1A4B84] flex items-center justify-center text-white font-semibold text-sm">
              M
            </div>
            <span className="font-semibold text-[18px] tracking-tight">marchia</span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium">
            <button type="button" onClick={() => onNavigate('ao')} className="hover:opacity-75 transition-opacity">
              {lang === 'ar' ? 'طلبات العروض' : "Appels d'offres"}
            </button>
            <button type="button" onClick={() => onNavigate('bdc')} className="hover:opacity-75 transition-opacity">
              {lang === 'ar' ? 'سندات الطلب' : 'Bons de commande'}
            </button>
            <button type="button" onClick={() => onNavigate('normal')} className="inline-flex items-center gap-1 hover:opacity-75">
              <Zap className="w-3.5 h-3.5 text-sky-500" />
              <span>Normal</span>
            </button>
            <button type="button" onClick={() => onNavigate('assistant')} className="hover:opacity-75 transition-opacity">
              {lang === 'ar' ? 'المساعد الذكي' : 'Assistant IA'}
            </button>
            <button type="button" onClick={() => onNavigate('sources')} className="hover:opacity-75 transition-opacity">
              {lang === 'ar' ? 'البوابات' : 'Portails'}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div
              className={`inline-flex items-center rounded-lg border p-0.5 gap-0.5 ${
                scrolledDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleLang('fr')}
                className={`rounded px-1.5 sm:px-2 py-1 text-[11px] sm:text-[12px] font-medium ${
                  lang === 'fr'
                    ? scrolledDark
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-slate-900 shadow-sm'
                    : scrolledDark
                    ? 'text-slate-400'
                    : 'text-slate-500'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('ar')}
                className={`rounded px-1.5 sm:px-2 py-1 text-[11px] sm:text-[12px] font-medium ${
                  lang === 'ar'
                    ? scrolledDark
                      ? 'bg-slate-700 text-white'
                      : 'bg-white text-slate-900 shadow-sm'
                    : scrolledDark
                    ? 'text-slate-400'
                    : 'text-slate-500'
                }`}
              >
                العربية
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="hidden sm:inline-flex px-3 py-2 text-[14px] font-medium hover:opacity-75"
            >
              {lang === 'ar' ? 'دخول' : 'Connexion'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ao')}
              className="inline-flex items-center rounded-lg bg-gradient-to-br from-[#1A4B84] to-[#2563EB] text-white px-3 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[14px] font-semibold shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'ابدأ الآن' : 'Accéder au flux'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile quick-nav ribbon below sticky header */}
      <div className="md:hidden pt-16 bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar text-[13px]">
        <button type="button" onClick={() => onNavigate('ao')} className="rounded-full bg-slate-50 border border-slate-200 px-3 py-1 font-medium whitespace-nowrap shrink-0">
          Appels d&apos;offres
        </button>
        <button type="button" onClick={() => onNavigate('normal')} className="rounded-full bg-blue-50 border border-blue-200 text-[#1A4B84] px-3 py-1 font-medium whitespace-nowrap shrink-0">
          Scan Normal
        </button>
        <button type="button" onClick={() => onNavigate('assistant')} className="rounded-full bg-slate-50 border border-slate-200 px-3 py-1 font-medium whitespace-nowrap shrink-0">
          Assistant IA
        </button>
        <button type="button" onClick={() => onNavigate('bdc')} className="rounded-full bg-slate-50 border border-slate-200 px-3 py-1 font-medium whitespace-nowrap shrink-0">
          BDC
        </button>
      </div>

      {/* 2. Hero Section (Sweetspot structure + subtle radial gradient wash) */}
      <section className="relative pt-10 md:pt-32 pb-16 lg:pb-24 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.09),_transparent_55%),radial-gradient(ellipse_at_top_left,_rgba(26,75,132,0.05),_transparent_50%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { icon: Globe2, text: 'PMMP + 16 Portails' },
                  { icon: Scale, text: 'Décret n° 2-22-431' },
                  { icon: ShieldCheck, text: 'Conformité Loi 09-08' },
                ].map((b) => (
                  <span
                    key={b.text}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-medium text-slate-700"
                  >
                    <b.icon className="w-3.5 h-3.5 text-[#1A4B84]" />
                    <span>{b.text}</span>
                  </span>
                ))}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-slate-900">
                {lang === 'ar'
                  ? 'الذكاء الاصطناعي للصفقات العمومية بالمغرب'
                  : "L'IA pour les Marchés Publics au Maroc"}
              </h1>

              <p className="text-[17px] leading-relaxed text-slate-600 max-w-xl">
                {lang === 'ar'
                  ? 'مرشيا يجمع طلبات العروض وسندات الطلب من كل البوابات الوطنية والمؤسسات المستقلة والمانحين في منصة واحدة مع مسح شهري ذكي.'
                  : "Marchia centralise la détection des appels d'offres, la veille multi-portails, les bons de commande et l'analyse IA des dossiers sur une plateforme unifiée."}
              </p>

              {/* Inline Search Bar + CTAs */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSearch(query);
                }}
                className="w-full max-w-xl flex flex-col sm:flex-row gap-2 rounded-xl bg-slate-50 border border-slate-200 p-1.5"
              >
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher BTP, cybersécurité IAM, ADM, Casablanca..."
                  className="flex-1 bg-transparent px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-[#1A4B84] to-[#2563EB] text-white px-5 py-2.5 text-[14px] font-semibold hover:opacity-95 whitespace-nowrap"
                >
                  <span>Explorer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('normal')}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 text-white px-5 py-3 text-[14px] font-semibold hover:bg-slate-800"
                >
                  <Zap className="w-4 h-4 text-sky-400" />
                  <span>Lancer le Scan Normal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-[14px] font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>Configurer mon profil gratuit</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-2 border-t border-slate-200/80 w-full max-w-md" dir="ltr">
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {totalIndexed > 0 ? `${totalIndexed.toLocaleString('fr-FR')}+` : '1 900+'}
                  </div>
                  <div className="text-[12px] text-slate-500">Marchés indexés</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">{sources.length || 17}</div>
                  <div className="text-[12px] text-slate-500">Portails unifiés</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">12 / 75</div>
                  <div className="text-[12px] text-slate-500">Régions & Provinces</div>
                </div>
              </div>
            </div>

            {/* Hero Right — Dark Navy Interactive Morocco Network Map Card (Sweetspot style) */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700/60 p-6 sm:p-8 shadow-2xl overflow-hidden">
                <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/60 to-transparent" />
                <div className="flex items-center justify-between gap-2 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                      Réseau National Temps Réel
                    </span>
                    <h2 className="text-[16px] font-semibold text-white">
                      Couverture 12 Régions · PMMP &amp; EEPs
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Sync actif
                  </span>
                </div>

                {/* Stylized Morocco Contracting Hub Map */}
                <div className="relative rounded-2xl bg-slate-950/60 border border-slate-800 p-4">
                  <svg viewBox="0 0 360 310" className="w-full h-[280px] sm:h-[310px]" aria-label="Carte des pôles marchés publics du Maroc">
                    <defs>
                      <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    {/* Stylized Morocco outline silhouette */}
                    <path
                      d="M185,22 L225,28 L298,64 L318,98 L286,136 L252,174 L196,210 L146,248 L112,286 L58,288 L64,234 L82,190 L104,132 L134,92 L162,54 Z"
                      fill="#1E293B"
                      fillOpacity="0.65"
                      stroke="#334155"
                      strokeWidth="1.5"
                    />
                    {/* Arcs between main economic & institutional hubs */}
                    <path d="M190,42 Q155,70 145,95" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />
                    <path d="M145,95 Q130,112 120,125" fill="none" stroke="#60A5FA" strokeOpacity="0.7" strokeWidth="2" />
                    <path d="M120,125 Q116,162 112,198" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />
                    <path d="M112,198 Q98,220 86,245" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" />
                    <path d="M145,95 Q220,76 285,82" fill="none" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 3" />

                    {MOROCCO_HUBS.map((hub) => (
                      <g key={hub.id}>
                        <circle cx={hub.x} cy={hub.y} r="18" fill="url(#hubGlow)" />
                        <circle cx={hub.x} cy={hub.y} r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
                        <text
                          x={hub.x + 9}
                          y={hub.y + 4}
                          fill="#E2E8F0"
                          fontSize="10.5"
                          fontWeight="500"
                        >
                          {hub.name}
                        </text>
                      </g>
                    ))}
                  </svg>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-center border-t border-slate-800 pt-3">
                    <div className="rounded-lg bg-slate-900/80 px-2 py-2">
                      <div className="text-[12px] font-semibold text-white">PMMP AO &amp; BDC</div>
                      <div className="text-[11px] text-slate-400">État &amp; Collectivités</div>
                    </div>
                    <div className="rounded-lg bg-slate-900/80 px-2 py-2">
                      <div className="text-[12px] font-semibold text-sky-300">EEPs Hors PMMP</div>
                      <div className="text-[11px] text-slate-400">ONEE · Marsa · ADM · BKAM</div>
                    </div>
                    <div className="rounded-lg bg-slate-900/80 px-2 py-2">
                      <div className="text-[12px] font-semibold text-emerald-300">Bailleurs</div>
                      <div className="text-[11px] text-slate-400">World Bank · EBRD · AfDB</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Continuous Rolling Institutional Logos Marquee */}
          <div className="flex flex-col items-center gap-4 pt-2 w-full">
            <span className="text-[13px] font-medium text-slate-500">
              {lang === 'ar'
                ? 'البوابات الرسمية والمؤسسات العمومية المراقبة باستمرار'
                : 'Portails officiels & établissements publics surveillés en continu'}
            </span>
            <div className="relative w-full overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <div className="animate-marquee flex items-center gap-5">
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="flex items-center gap-5 shrink-0 pr-5" aria-hidden={dupIdx === 1}>
                    {INSTITUTION_LOGOS.map((inst) => {
                      const src = sources.find((s) => s.code === inst.code);
                      return (
                        <button
                          key={`${dupIdx}-${inst.code}`}
                          type="button"
                          onClick={() => onNavigate('ao')}
                          className="group inline-flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] grayscale opacity-80 hover:grayscale-0 hover:opacity-100 hover:border-[#1A4B84]/40 transition-all shrink-0"
                        >
                          <svg width="30" height="30" viewBox="0 0 32 32" className="shrink-0" aria-hidden="true">
                            <rect x="1" y="1" width="30" height="30" rx="8" fill={inst.color} fillOpacity="0.1" stroke={inst.color} strokeOpacity="0.3" />
                            <path d="M9 21 L16 9 L23 21 Z" fill="none" stroke={inst.color} strokeWidth="1.8" strokeLinejoin="round" />
                            <circle cx="16" cy="17" r="2" fill={inst.color} />
                          </svg>
                          <div className="flex flex-col text-start">
                            <span className="text-[12.5px] font-bold tracking-tight text-slate-900 leading-tight whitespace-nowrap">
                              {inst.abbr}
                            </span>
                            <span className="text-[11px] text-slate-500 whitespace-nowrap leading-tight">
                              {inst.name}
                              {src && src.tender_count > 0 ? ` (${src.tender_count})` : ''}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Ask AI Bar (Sweetspot signature) */}
          <div className="flex flex-col items-center gap-3">
            <span className="text-[13px] text-slate-500">
              Ou lancez directement une requête dans l&apos;Assistant IA Marchia
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                'Quels AO BTP ouverts ce mois-ci ?',
                'Appels d’offres ADM ou ONEE ?',
                'Bons de commande informatique Rabat',
                'Lancer mon scan Normal',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() =>
                    prompt.includes('Normal') ? onNavigate('normal') : onNavigate('assistant')
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[12.5px] font-medium text-slate-700 hover:border-[#1A4B84] hover:text-[#1A4B84]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#1A4B84]" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Dark Slate 3x2 Connected Features Bento Grid */}
      <section className="py-20 lg:py-28 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <div className="max-w-2xl mx-auto text-center flex flex-col gap-3">
            <span className="text-[12px] font-semibold uppercase tracking-widest text-sky-400">
              LA SOLUTION COMPLÈTE
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
              Tout ce dont vous avez besoin pour <span className="text-sky-400">gagner</span>
            </h2>
            <p className="text-[16px] text-slate-300">
              Remplacez le suivi manuel sur 17 sites par une veille unifiée, un scoring IA mensuel et des repères chiffrés.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-slate-700 overflow-hidden bg-slate-800/40">
            {features.map((f) => (
              <div
                key={f.title}
                className="p-7 flex flex-col justify-between gap-5 border-b border-slate-700 md:border-r border-slate-700 hover:bg-slate-800/80 transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-sky-400">
                    <f.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[18px] font-semibold text-white">{f.title}</h3>
                  <p className="text-[14px] leading-relaxed text-slate-300">{f.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(f.view)}
                  className="self-start text-[13px] font-semibold text-sky-400 hover:text-sky-300"
                >
                  {f.linkLabel}
                </button>
              </div>
            ))}
          </div>

          <p className="text-center text-[15px] text-slate-300">
            Les entreprises configurées avec <span className="font-semibold text-sky-400">Scan Normal + Alertes</span> détectent{' '}
            <span className="font-semibold text-white">3x plus d&apos;opportunités qualifiées hors PMMP</span>.
          </p>
        </div>
      </section>

      {/* 4. Light Sticky "Comment ça marche" (Sweetspot Step 01 -> 04) */}
      <section className="py-20 lg:py-28 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-4">
            <span className="text-[12px] font-semibold uppercase tracking-widest text-[#1A4B84]">
              COMMENT ÇA MARCHE
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900">
              Opérationnel en 2 minutes, sans configuration complexe
            </h2>
            <p className="text-[15px] leading-relaxed text-slate-600">
              Créez votre profil entreprise, réglez vos paramètres IA dédiés et laissez Marchia filtrer et prioriser vos marchés du mois.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('ai-settings')}
              className="self-start inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-[#1A4B84] to-[#2563EB] text-white px-6 py-3 text-[14px] font-semibold shadow-sm hover:opacity-95"
            >
              <span>Configurer mes paramètres IA</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-5">
            {steps.map((st) => (
              <article
                key={st.num}
                className="rounded-2xl bg-white border border-slate-200 p-7 shadow-sm flex flex-col gap-3"
              >
                <span className="text-[12px] font-bold tracking-wider text-[#1A4B84]">{st.num}</span>
                <h3 className="text-[19px] font-semibold text-slate-900">{st.title}</h3>
                <p className="text-[14px] leading-relaxed text-slate-600">{st.desc}</p>
                <div className="pt-3 border-t border-slate-100 text-[12.5px] font-medium text-slate-500">
                  {st.footer}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dark Slate Customer Value & Metrics */}
      <section className="py-20 lg:py-28 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
            <span className="text-[12px] font-semibold uppercase tracking-widest text-sky-400">
              CAS D&apos;USAGE MAROC
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
              Conçu pour les PME, BET &amp; <span className="text-sky-400">entreprises BTP / IT</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                tag: 'Entreprise BTP · Casablanca-Settat',
                quote:
                  'Nous ne ratons plus les appels d’offres publiés uniquement sur ADM, Marsa Maroc ou les SRM régionales, et le repère P25–P75 évite les offres anormalement basses.',
                stat: '100% des EEPs couverts',
              },
              {
                tag: 'ESN / Intégrateur IT · Rabat',
                quote:
                  'Le bouton Normal classe dès le début du mois tous les AO et BDC informatiques adaptés à notre fourchette budgétaire et exclut les lots hors métier.',
                stat: 'AO + BDC priorisés',
              },
              {
                tag: "Bureau d'Études & Conseil",
                quote:
                  'L’Assistant IA extrait instantanément les délais, cautions et antécédents d’attribution par maître d’ouvrage pour décider quels DCE étudier.',
                stat: '80% de temps économisé',
              },
              {
                tag: 'Fournisseurs & Distribution',
                quote:
                  'Les consultations BDC de marchespublics.gov.ma sont filtrées par nature de prestation avec accès direct aux pièces jointes.',
                stat: '~340 natures BDC',
              },
            ].map((card) => (
              <article
                key={card.tag}
                className="rounded-2xl bg-slate-800/50 border border-slate-700 p-7 flex flex-col justify-between gap-5"
              >
                <p className="text-[15px] leading-relaxed text-slate-200">&laquo; {card.quote} &raquo;</p>
                <div className="pt-4 border-t border-slate-700 flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-slate-400">{card.tag}</span>
                  <span className="text-[13px] font-semibold text-sky-400 tabular-nums">{card.stat}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-4 sm:gap-8 rounded-2xl sm:rounded-full bg-slate-800/80 border border-slate-700 px-6 py-3.5 text-[13px] font-medium">
            <span>{sources.length || 17} Portails marocains</span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span>Sync horaire automatique</span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span>FR &amp; العربية RTL</span>
          </div>
        </div>
      </section>

      {/* 6. Light FAQ Accordion */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="text-center flex flex-col items-center gap-3">
            <div className="w-12 h-1 rounded-full bg-[#1A4B84]" />
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Questions fréquentes</h2>
            <p className="text-[15px] text-slate-600">Tout savoir sur Marchia, le Scan Normal et la couverture des portails</p>
          </div>

          <div className="flex flex-col divide-y divide-slate-200 border-y border-slate-200">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 text-start font-semibold text-[15px] text-slate-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pt-3 text-[14px] leading-relaxed text-slate-600">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Dark Bottom CTA Banner */}
      <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center flex flex-col items-center gap-6">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
            Centralisez votre veille marchés publics dès aujourd&apos;hui
          </h2>
          <p className="text-[16px] text-slate-300 max-w-2xl">
            Parcourez librement les appels d&apos;offres multi-portails ou configurez votre profil IA pour débloquer le scan Normal du mois.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('ao')}
              className="rounded-lg bg-gradient-to-br from-[#1A4B84] to-[#2563EB] text-white px-7 py-3.5 text-[15px] font-semibold hover:opacity-95"
            >
              Ouvrir le catalogue unifié →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('normal')}
              className="rounded-lg border border-slate-600 bg-slate-800 text-white px-6 py-3.5 text-[15px] font-semibold hover:bg-slate-700"
            >
              Tester Scan Normal
            </button>
          </div>
        </div>
      </section>

      {/* 8. Light 4-Column Footer */}
      <footer className="bg-gray-50 border-t border-gray-200 text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#1A4B84] flex items-center justify-center text-white font-semibold text-xs">
                  M
                </div>
                <span className="font-semibold text-[16px] text-slate-900">marchia</span>
              </div>
              <p className="text-[13px] leading-relaxed">
                Plateforme d&apos;agrégation et d&apos;intelligence sur les marchés publics marocains (PMMP, EEPs et bailleurs).
              </p>
            </div>

            <div className="flex flex-col gap-2 text-[13px]">
              <span className="font-semibold text-slate-900">Produit</span>
              <button type="button" onClick={() => onNavigate('ao')} className="text-start hover:text-slate-900">
                Appels d&apos;offres
              </button>
              <button type="button" onClick={() => onNavigate('bdc')} className="text-start hover:text-slate-900">
                Bons de commande
              </button>
              <button type="button" onClick={() => onNavigate('normal')} className="text-start hover:text-slate-900">
                Scan Normal (IA)
              </button>
              <button type="button" onClick={() => onNavigate('assistant')} className="text-start hover:text-slate-900">
                Assistant IA
              </button>
              <button type="button" onClick={() => onNavigate('ai-settings')} className="text-start hover:text-slate-900">
                Paramètres IA
              </button>
            </div>

            <div className="flex flex-col gap-2 text-[13px]">
              <span className="font-semibold text-slate-900">Sources &amp; Profil</span>
              <button type="button" onClick={() => onNavigate('sources')} className="text-start hover:text-slate-900">
                Portails couverts ({sources.length || 17})
              </button>
              <button type="button" onClick={() => onNavigate('results')} className="text-start hover:text-slate-900">
                Résultats &amp; PV
              </button>
              <button type="button" onClick={() => onNavigate('auth')} className="text-start hover:text-slate-900">
                Mon compte entreprise
              </button>
            </div>

            <div className="flex flex-col gap-2 text-[13px]">
              <span className="font-semibold text-slate-900">Légal &amp; Conformité</span>
              <button type="button" onClick={() => onNavigate('privacy')} className="text-start hover:text-slate-900">
                Confidentialité (Loi n° 09-08)
              </button>
              <button type="button" onClick={() => onNavigate('delete-account')} className="text-start hover:text-slate-900">
                Suppression de compte
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-slate-500">
            <span>
              Agrégation non officielle à titre informatif. Vérifiez systématiquement les pièces officielles sur le portail source.
            </span>
            <span>© 2026 Marchia</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
