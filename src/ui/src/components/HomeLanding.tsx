import {
  ArrowRight,
  BellRing,
  ChevronDown,
  FileSearch,
  Globe2,
  HardHat,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { LangSwitcher } from './LangSwitcher';
import type { FacetSource, Lang, ViewKey } from '../types';

interface HomeLandingProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
  onSearch: (query: string, sectorCode?: string) => void;
  sources: FacetSource[];
}

const HERO_TYPEWRITER_SCENES: Array<{
  prompt: string;
  sector: string;
  tag: string;
  sampleTitle: string;
  samplePortal: string;
  sampleEst: string;
  sampleCaution: string;
}> = [
  {
    prompt: 'Les marchés de construction de cette semaine...',
    sector: 'btp',
    tag: 'BTP · Construction',
    sampleTitle: "Travaux d'aménagement et extension des réseaux",
    samplePortal: 'PMMP · SRM',
    sampleEst: '46 062 984 DH',
    sampleCaution: '691 000 DH',
  },
  {
    prompt: "Appels d'offres cybersécurité et réseaux ADM ou BAM...",
    sector: 'it',
    tag: 'IT · Télécoms',
    sampleTitle: "Maintenance évolutive solution BI & réseaux",
    samplePortal: 'Autoroutes du Maroc',
    sampleEst: 'À consulter',
    sampleCaution: '15 000 DH',
  },
  {
    prompt: 'Travaux portuaires et équipements Marsa Maroc...',
    sector: 'btp',
    tag: 'Ports · Maritime',
    sampleTitle: "Magasin technique au port de Nador West Med",
    samplePortal: 'Marsa Maroc',
    sampleEst: 'À consulter',
    sampleCaution: '5 000 DH',
  },
  {
    prompt: "Centrales solaires et adduction d'eau ONEE ce mois-ci...",
    sector: 'energie_eau',
    tag: 'Énergie · Eau',
    sampleTitle: "Renforcement AEP et stations de pompage",
    samplePortal: 'ONEE · PMMP',
    sampleEst: '1 500 000 DH',
    sampleCaution: '15 000 DH',
  },
];

const INSTITUTION_GRID: Array<{
  code: string;
  name: string;
  caption: string;
  logo: string;
}> = [
  { code: 'pmmp_ao', name: 'PMMP · Maroc', caption: "Centralise les AO & BDC de l'État", logo: '/logos/pmmp.svg' },
  { code: 'adm', name: 'Autoroutes du Maroc', caption: 'Autoroutes, génie civil & IT', logo: '/logos/adm.png' },
  { code: 'marsa_maroc', name: 'Marsa Maroc', caption: 'Travaux & équipements portuaires', logo: '/logos/marsa_maroc.png' },
  { code: 'onee', name: 'ONEE', caption: 'Énergie, barrages & eau potable', logo: '/logos/onee.png' },
  { code: 'bkam', name: 'Bank Al-Maghrib', caption: 'Systèmes, sécurité & conseil', logo: '/logos/bkam.png' },
  { code: 'iam', name: 'Maroc Telecom', caption: 'Fibre, télécoms & cybersécurité', logo: '/logos/iam.svg' },
  { code: 'oncf', name: 'ONCF', caption: 'Rail, gares & infrastructures', logo: '/logos/oncf.png' },
  { code: 'worldbank', name: 'Banque Mondiale', caption: 'Grands projets financés au Maroc', logo: '/logos/worldbank.svg' },
];

/** Optional AI-generated video wrapper with crisp fallback stage until the .mp4 file is added */
function HeroVideoPanel({
  src,
  fallback,
  className = '',
}: {
  src: string;
  fallback: React.ReactNode;
  className?: string;
}) {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!videoFailed && (
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      {!videoReady && fallback}
    </div>
  );
}

export function HomeLanding({ lang, onToggleLang, onNavigate, onSearch, sources }: HomeLandingProps) {
  const [query, setQuery] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [scrolledDark, setScrolledDark] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => {
      setScrolledDark(window.scrollY > 680);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Live Typewriter animation cycling through real Moroccan procurement queries
  useEffect(() => {
    if (query.length > 0 || inputFocused) return;
    const currentPrompt = HERO_TYPEWRITER_SCENES[sceneIdx].prompt;
    let delay = deleting ? 26 : 48;
    if (!deleting && typedLen === currentPrompt.length) {
      delay = 1900;
    } else if (deleting && typedLen === 0) {
      delay = 320;
    }
    const timer = setTimeout(() => {
      if (!deleting && typedLen < currentPrompt.length) {
        setTypedLen((v) => v + 1);
      } else if (!deleting && typedLen === currentPrompt.length) {
        setDeleting(true);
      } else if (deleting && typedLen > 0) {
        setTypedLen((v) => v - 1);
      } else {
        setDeleting(false);
        setSceneIdx((i) => (i + 1) % HERO_TYPEWRITER_SCENES.length);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [query, inputFocused, sceneIdx, typedLen, deleting]);

  const activeScene = HERO_TYPEWRITER_SCENES[sceneIdx];
  const typedText = activeScene.prompt.slice(0, typedLen);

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
      {/* 1. Floating Centered Pill Navbar (Motionstash proportion) */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div
          className={`pointer-events-auto max-w-4xl mx-auto rounded-full border transition-all duration-300 px-3.5 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ${
            scrolledDark
              ? 'bg-slate-900/95 backdrop-blur-xl border-slate-800 text-white'
              : 'bg-white/95 backdrop-blur-md border-slate-200/90 text-slate-900'
          }`}
        >
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 shrink-0"
          >
            <div className="w-7 h-7 rounded-full bg-[#111111] flex items-center justify-center text-white font-semibold text-xs">
              M
            </div>
            <span className="font-semibold text-[15px] tracking-tight">Marchia</span>
            <span
              className={`hidden sm:inline-flex rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium ${
                scrolledDark
                  ? 'border-slate-700 text-slate-300'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              IA
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium">
            <button type="button" onClick={() => onNavigate('ao')} className="hover:opacity-70 transition-opacity">
              {lang === 'ar' ? 'طلبات العروض' : "Appels d'offres"}
            </button>
            <button type="button" onClick={() => onNavigate('normal')} className="hover:opacity-70 transition-opacity">
              Scan Normal
            </button>
            <button type="button" onClick={() => onNavigate('assistant')} className="hover:opacity-70 transition-opacity">
              {lang === 'ar' ? 'المساعد الذكي' : 'Assistant IA'}
            </button>
            <a href="#portails" className="hover:opacity-70 transition-opacity">
              {lang === 'ar' ? 'البوابات' : 'Portails'}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LangSwitcher lang={lang} onToggleLang={onToggleLang} dark={scrolledDark} />
            <button
              type="button"
              onClick={() => onNavigate('ao')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-3.5 sm:px-4 py-1.5 text-[12px] sm:text-[13px] font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{lang === 'ar' ? 'ابدأ الآن' : 'Accéder au flux'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile quick-nav ribbon */}
      <div className="md:hidden pt-16 bg-white border-b border-slate-100 px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar text-[12.5px]">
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

      {/* 2. Hero Section — Pure White Canvas, Centered Headline + Single Pill Input + 3-Panel Perspective Showcase */}
      <section className="relative pt-14 md:pt-32 pb-16 lg:pb-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-8">
          {/* Headline + 1-line Subtitle (Image 2 exact typography proportions) */}
          <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-3.5">
            <h1 className="text-[36px] sm:text-[50px] lg:text-[56px] font-semibold tracking-tight leading-[1.06] text-[#111111] whitespace-pre-line">
              {lang === 'ar'
                ? 'الذكاء الاصطناعي للصفقات العمومية بالمغرب'
                : "L'IA qui trouve vos\nmarchés publics au Maroc."}
            </h1>
            <p className="text-[15px] sm:text-[16px] text-[#71717A] max-w-lg">
              {lang === 'ar'
                ? 'ابحث في كل البوابات الوطنية والمؤسسات العمومية والمانحين بسؤال واحد.'
                : 'Interrogez PMMP, les grands établissements publics et les bailleurs en français.'}
            </p>
          </div>

          {/* Single Centered Pill Input Bar (Image 2 exact proportions + Live Typewriter) */}
          <div className="w-full max-w-[540px] flex flex-col items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const finalQ = query.trim() || activeScene.prompt.replace(/\.\.\.$/, '');
                onSearch(finalQ, query.trim() ? undefined : activeScene.sector);
              }}
              className="w-full rounded-full bg-white border border-[#E5E7EB] p-1.5 ps-5 flex items-center gap-2 shadow-[0_8px_30px_rgba(15,23,42,0.06)] focus-within:border-[#111111] transition-colors"
            >
              <div className="relative flex-1 min-w-0 flex items-center">
                {!query && !inputFocused && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 start-0 flex items-center text-[13.5px] sm:text-[14px] text-[#71717A] truncate max-w-full"
                  >
                    <span>{typedText}</span>
                    <span className="inline-block w-[1.5px] h-4 bg-[#111111] ms-0.5 animate-cursor-blink" />
                  </span>
                )}
                <input
                  type="text"
                  value={query}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Rechercher un marché public au Maroc"
                  placeholder={inputFocused ? 'Les marchés de construction de cette semaine...' : ''}
                  className="w-full bg-transparent py-2 text-[13.5px] sm:text-[14px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-4 sm:px-5 py-2.5 text-[12.5px] sm:text-[13px] font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{lang === 'ar' ? 'ابحث الآن' : 'Explorer'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            <span className="inline-flex items-center rounded-full bg-[#F8F9FB] border border-slate-200/70 px-3.5 py-1 text-[11.5px] text-[#71717A] tabular-nums">
              {totalIndexed > 0 ? `${totalIndexed.toLocaleString('fr-FR')}+ marchés actifs` : '2 800+ marchés actifs'} · {sources.length || 17} portails · Scan Normal gratuit
            </span>
          </div>

          {/* 3-Panel Perspective Stage (supports your AI-generated .mp4 videos in /videos/hero-*.mp4 with crisp fallback UI) */}
          <div className="relative w-full max-w-6xl mx-auto pt-4 [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-center">
              {/* Left Perspective Video Panel (Construction & BTP Excavator) */}
              <div className="hidden lg:block lg:col-span-4 [transform:perspective(1200px)_rotateY(10deg)_scale(0.96)] origin-right">
                <HeroVideoPanel
                  src="/videos/hero-left.mp4"
                  className="h-[250px] rounded-2xl border border-slate-200 bg-gradient-to-br from-[#FAF9F7] to-[#EFF4FA] shadow-lg"
                  fallback={
                    <div className="h-full p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#1A4B84]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 border border-slate-200">
                          <HardHat className="w-3 h-3" /> BTP &amp; Génie civil
                        </span>
                        <span className="tabular-nums text-slate-500">1 255 actifs</span>
                      </div>
                      {/* Subtle animated excavator vector while custom video loads */}
                      <div className="flex items-center justify-center py-2">
                        <svg viewBox="0 0 220 110" className="w-48 h-24" aria-hidden="true">
                          <rect x="28" y="76" width="76" height="16" rx="8" fill="#1E293B" opacity="0.82" />
                          <rect x="38" y="50" width="52" height="26" rx="4" fill="#D97706" />
                          <rect x="58" y="34" width="26" height="18" rx="3" fill="#0F172A" opacity="0.85" />
                          <g className="animate-crane-bob">
                            <path d="M86 58 L134 22 L166 56" fill="none" stroke="#D97706" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M162 54 L182 68 L162 76 Z" fill="#1E293B" />
                          </g>
                        </svg>
                      </div>
                      <div className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2 text-[12px]">
                        <div className="font-semibold text-slate-900 truncate">Route &amp; Assainissement · SRM / ADM</div>
                        <div className="text-slate-500 text-[11px] tabular-nums">Est. 46 062 984 DH · Caution 691 000 DH</div>
                      </div>
                    </div>
                  }
                />
              </div>

              {/* Center Featured AI Chatbot / Video Stage */}
              <div className="lg:col-span-4">
                <HeroVideoPanel
                  src="/videos/hero-center.mp4"
                  className="h-[270px] sm:h-[290px] rounded-2xl border border-slate-200/90 bg-gradient-to-b from-sky-50 via-white to-[#FAF9F7] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16)]"
                  fallback={
                    <div
                      onClick={() => onNavigate('assistant')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onNavigate('assistant');
                      }}
                      className="h-full p-5 flex flex-col justify-between cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111]">
                          <span className="w-5 h-5 rounded bg-[#1A4B84] text-white flex items-center justify-center text-[10px]">M</span>
                          Assistant IA
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700">
                          Temps réel
                        </span>
                      </div>

                      <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 shadow-sm flex flex-col gap-2">
                        <span className="text-[11px] text-[#1A4B84] font-medium">{activeScene.tag}</span>
                        <p className="text-[13px] font-semibold text-slate-900 line-clamp-2 leading-snug">
                          {activeScene.sampleTitle}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11.5px] tabular-nums" dir="ltr">
                          <span className="text-slate-500">Est. <strong className="text-slate-900">{activeScene.sampleEst}</strong></span>
                          <span className="text-slate-500">Caut. <strong className="text-slate-900">{activeScene.sampleCaution}</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[12px] text-[#1A4B84] font-medium group-hover:underline">
                        <span>Ouvrir l&apos;Assistant IA</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  }
                />
              </div>

              {/* Right Dark Perspective Video Panel (Ports, Énergie & IT) */}
              <div className="hidden lg:block lg:col-span-4 [transform:perspective(1200px)_rotateY(-10deg)_scale(0.96)] origin-left">
                <HeroVideoPanel
                  src="/videos/hero-right.mp4"
                  className="h-[250px] rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-[#111827] text-white shadow-xl"
                  fallback={
                    <div className="h-full p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-sky-300">
                          <Wind className="w-3 h-3" /> Ports &amp; Énergie
                        </span>
                        <span className="tabular-nums text-emerald-300">100% Hors PMMP</span>
                      </div>
                      <div className="flex items-center justify-center py-2">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-full bg-emerald-400/80 animate-pulse" />
                          <span className="w-10 h-10 rounded-xl bg-sky-400/80 rotate-12" />
                          <span className="w-9 h-9 rounded-full bg-amber-400/80" />
                          <span className="w-10 h-10 rounded-2xl bg-indigo-400/80 -rotate-12" />
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-[12px]">
                        <div className="font-medium text-white truncate">ONEE · Marsa Maroc · Tanger Med</div>
                        <div className="text-slate-400 text-[11px]">Veille directe hors portail central</div>
                      </div>
                    </div>
                  }
                />
              </div>
            </div>
          </div>

          {/* Minimalist Monochrome 4x2 Official Institutions Grid (Exact match to Image 1) */}
          <div id="portails" className="w-full pt-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-slate-100 divide-y lg:divide-y-0">
              {INSTITUTION_GRID.map((inst, idx) => (
                <button
                  key={inst.code}
                  type="button"
                  onClick={() => onNavigate('ao')}
                  className={`group text-start px-5 sm:px-7 py-7 flex flex-col justify-between gap-6 bg-white hover:bg-[#FAF9F7] transition-colors ${
                    idx % 4 !== 3 ? 'lg:border-e lg:border-slate-100' : ''
                  } ${idx < 4 ? 'lg:border-b lg:border-slate-100' : ''} ${
                    idx % 2 === 0 ? 'border-e border-slate-100 lg:border-e-0' : ''
                  }`}
                >
                  <img
                    src={inst.logo}
                    alt={inst.name}
                    loading="lazy"
                    className="h-7 w-auto max-w-[124px] object-contain object-left grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all"
                  />
                  <span className="text-[13px] text-[#71717A] group-hover:text-[#18181B] transition-colors leading-snug">
                    {inst.caption}
                  </span>
                </button>
              ))}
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
              <button type="button" onClick={() => onNavigate('ao')} className="text-start hover:text-slate-900">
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
