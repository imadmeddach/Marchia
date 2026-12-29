import {
  ArrowRight,
  ArrowUp,
  BellRing,
  Building2,
  ChevronDown,
  Cpu,
  FileSearch,
  Globe2,
  HardHat,
  Layers,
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
    tag: 'BTP & Génie civil',
    sampleTitle: "Travaux d'aménagement et extension des réseaux d'assainissement",
    samplePortal: 'PMMP · SRM',
    sampleEst: '46 062 984 DH',
    sampleCaution: '691 000 DH',
  },
  {
    prompt: "Appels d'offres cybersécurité et réseaux ADM ou BAM...",
    sector: 'it',
    tag: 'IT & Télécoms',
    sampleTitle: "Maintenance évolutive de la solution BI & infrastructure réseau",
    samplePortal: 'Autoroutes du Maroc',
    sampleEst: 'À consulter',
    sampleCaution: '15 000 DH',
  },
  {
    prompt: 'Travaux portuaires et équipements Marsa Maroc...',
    sector: 'btp',
    tag: 'Ports & Maritime',
    sampleTitle: "Réalisation et équipement d'un magasin technique à Nador West Med",
    samplePortal: 'Marsa Maroc',
    sampleEst: 'À consulter',
    sampleCaution: '5 000 DH',
  },
  {
    prompt: "Centrales solaires et adduction d'eau ONEE ce mois-ci...",
    sector: 'energie_eau',
    tag: 'Énergie & Eau',
    sampleTitle: "Alimentation en eau potable et stations de pompage — Branche Eau",
    samplePortal: 'ONEE · PMMP',
    sampleEst: '1 500 000 DH',
    sampleCaution: '15 000 DH',
  },
];

const INSTITUTION_LOGOS: Array<{
  code: string;
  name: string;
  logo: string;
  darkBg?: boolean;
}> = [
  { code: 'pmmp_ao', name: 'PMMP · Maroc', logo: '/logos/pmmp.svg' },
  { code: 'onee', name: 'ONEE', logo: '/logos/onee.png' },
  { code: 'marsa_maroc', name: 'Marsa Maroc', logo: '/logos/marsa_maroc.png' },
  { code: 'adm', name: 'Autoroutes du Maroc', logo: '/logos/adm.png' },
  { code: 'bkam', name: 'Bank Al-Maghrib', logo: '/logos/bkam.png' },
  { code: 'tangermed', name: 'Tanger Med', logo: '/logos/tangermed.png', darkBg: true },
  { code: 'iam', name: 'Maroc Telecom', logo: '/logos/iam.svg' },
  { code: 'ram', name: 'Royal Air Maroc', logo: '/logos/ram.svg' },
  { code: 'oncf', name: 'ONCF', logo: '/logos/oncf.png' },
  { code: 'ocp', name: 'OCP Group', logo: '/logos/ocp.svg' },
  { code: 'worldbank', name: 'Banque Mondiale', logo: '/logos/worldbank.svg' },
  { code: 'ebrd', name: 'BERD / EBRD', logo: '/logos/ebrd.png', darkBg: true },
  { code: 'ungm', name: 'Nations Unies · UNGM', logo: '/logos/ungm.png' },
];

/** Continuous animated multi-industry vector reel playing behind the AI Hero card */
function IndustryBackdropReel() {
  const cards = [
    {
      label: 'BTP · Terrassement',
      color: '#1A4B84',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Hydraulic Excavator */}
          <rect x="20" y="76" width="66" height="16" rx="8" fill="#1E293B" opacity="0.22" />
          <circle cx="32" cy="84" r="5" fill="#1A4B84" opacity="0.45" />
          <circle cx="53" cy="84" r="5" fill="#1A4B84" opacity="0.45" />
          <circle cx="74" cy="84" r="5" fill="#1A4B84" opacity="0.45" />
          <rect x="30" y="54" width="44" height="22" rx="4" fill="#D97706" opacity="0.35" />
          <rect x="48" y="42" width="22" height="14" rx="2" fill="#1A4B84" opacity="0.28" />
          <g className="animate-crane-bob">
            <path d="M72 60 L112 28 L138 56" fill="none" stroke="#D97706" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.48" />
            <path d="M134 54 L148 66 L132 72 Z" fill="#1E293B" opacity="0.35" />
          </g>
        </svg>
      ),
    },
    {
      label: 'Construction · Grue',
      color: '#0369A1',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Tower Crane & Building Structure */}
          <rect x="92" y="48" width="52" height="44" rx="2" fill="#1A4B84" opacity="0.14" stroke="#1A4B84" strokeOpacity="0.25" />
          <line x1="108" y1="48" x2="108" y2="92" stroke="#1A4B84" strokeOpacity="0.2" />
          <line x1="126" y1="48" x2="126" y2="92" stroke="#1A4B84" strokeOpacity="0.2" />
          <line x1="48" y1="20" x2="48" y2="92" stroke="#D97706" strokeWidth="5" opacity="0.4" />
          <line x1="22" y1="26" x2="144" y2="26" stroke="#D97706" strokeWidth="4" opacity="0.45" />
          <g className="animate-crane-bob">
            <line x1="118" y1="26" x2="118" y2="44" stroke="#1E293B" strokeWidth="1.5" opacity="0.45" />
            <rect x="110" y="40" width="16" height="8" rx="1.5" fill="#1A4B84" opacity="0.35" />
          </g>
        </svg>
      ),
    },
    {
      label: 'Ports · Marsa & Tanger',
      color: '#0F766E',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Port Gantry Crane & Containers */}
          <path d="M24 90 L38 24 L62 24 L76 90" fill="none" stroke="#0F766E" strokeWidth="4" opacity="0.38" />
          <line x1="16" y1="30" x2="152" y2="30" stroke="#0F766E" strokeWidth="4" opacity="0.45" />
          <rect x="92" y="64" width="24" height="14" rx="2" fill="#1A4B84" opacity="0.3" />
          <rect x="118" y="64" width="24" height="14" rx="2" fill="#D97706" opacity="0.3" />
          <rect x="104" y="48" width="24" height="14" rx="2" fill="#0F766E" opacity="0.32" />
          <path d="M18 92 Q90 86 162 92" fill="none" stroke="#0284C7" strokeWidth="2.5" opacity="0.3" />
        </svg>
      ),
    },
    {
      label: 'Énergie & Eau · ONEE',
      color: '#059669',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Wind Turbine + Solar Panels */}
          <line x1="54" y1="42" x2="54" y2="92" stroke="#059669" strokeWidth="3.5" opacity="0.4" />
          <circle cx="54" cy="42" r="4" fill="#059669" opacity="0.55" />
          <path d="M54 42 L34 22 M54 42 L78 30 M54 42 L48 68" stroke="#059669" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          <polygon points="94,88 112,62 154,62 138,88" fill="#1A4B84" opacity="0.25" stroke="#1A4B84" strokeOpacity="0.4" />
          <line x1="124" y1="62" x2="108" y2="88" stroke="#FFFFFF" strokeOpacity="0.55" />
        </svg>
      ),
    },
    {
      label: 'IT, Cloud & Réseaux',
      color: '#2563EB',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Server Racks & Signal */}
          <rect x="40" y="34" width="38" height="56" rx="4" fill="#1E293B" opacity="0.22" />
          <rect x="46" y="42" width="26" height="6" rx="2" fill="#2563EB" opacity="0.45" />
          <rect x="46" y="54" width="26" height="6" rx="2" fill="#059669" opacity="0.45" />
          <rect x="46" y="66" width="26" height="6" rx="2" fill="#2563EB" opacity="0.45" />
          <path d="M108 58 A18 18 0 0 1 134 58 M100 48 A28 28 0 0 1 142 48" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
          <circle cx="121" cy="70" r="5" fill="#2563EB" opacity="0.48" />
        </svg>
      ),
    },
    {
      label: 'Routes & Rail · ADM / ONCF',
      color: '#4338CA',
      svg: (
        <svg viewBox="0 0 180 110" className="w-40 h-24">
          {/* Viaduct / Bridge & High-Speed Train */}
          <path d="M16 74 L164 74" stroke="#1E293B" strokeWidth="4" opacity="0.32" />
          <path d="M40 74 Q60 54 80 74 M98 74 Q118 54 138 74" fill="none" stroke="#1A4B84" strokeWidth="3" opacity="0.32" />
          <rect x="42" y="56" width="84" height="14" rx="7" fill="#EA580C" opacity="0.34" />
          <circle cx="62" cy="70" r="3" fill="#1E293B" opacity="0.4" />
          <circle cx="106" cy="70" r="3" fill="#1E293B" opacity="0.4" />
        </svg>
      ),
    },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_88%)]"
    >
      {/* Subtle architectural drafting grid */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Row 1 scrolling left */}
      <div className="absolute top-12 inset-x-0 opacity-80">
        <div className="animate-hero-stream flex gap-6">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex gap-6 shrink-0 pr-6">
              {cards.map((c) => (
                <div
                  key={`${dup}-r1-${c.label}`}
                  className="rounded-2xl bg-white/75 border border-slate-200/70 px-4 py-3 flex flex-col items-center gap-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                >
                  {c.svg}
                  <span className="text-[10.5px] font-medium text-slate-500 tracking-wide uppercase">
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Row 2 scrolling right */}
      <div className="hidden sm:block absolute bottom-24 inset-x-0 opacity-75">
        <div className="animate-hero-stream-reverse flex gap-6">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex gap-6 shrink-0 pr-6">
              {[...cards].reverse().map((c) => (
                <div
                  key={`${dup}-r2-${c.label}`}
                  className="rounded-2xl bg-white/70 border border-slate-200/70 px-4 py-3 flex flex-col items-center gap-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                >
                  {c.svg}
                  <span className="text-[10.5px] font-medium text-slate-500 tracking-wide uppercase">
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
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
            <a href="#portails" className="hover:opacity-75 transition-opacity">
              {lang === 'ar' ? 'البوابات' : 'Portails'}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <LangSwitcher lang={lang} onToggleLang={onToggleLang} dark={scrolledDark} />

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

      {/* 2. AI Chatbot Hero with Multi-Industry Animated Backdrop */}
      <section className="relative pt-12 md:pt-28 pb-14 lg:pb-20 bg-[#FAF9F7] overflow-hidden">
        <IndustryBackdropReel />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          {/* Top Centered Hero Copy */}
          <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { icon: Globe2, text: `${sources.length || 17} Portails unifiés` },
                { icon: Scale, text: 'Décret n° 2-22-431' },
                { icon: ShieldCheck, text: 'Loi n° 09-08' },
              ].map((b) => (
                <span
                  key={b.text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 backdrop-blur-sm px-3 py-1 text-[12px] font-medium text-slate-700 shadow-sm"
                >
                  <b.icon className="w-3.5 h-3.5 text-[#1A4B84]" />
                  <span>{b.text}</span>
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-slate-900">
              {lang === 'ar'
                ? 'اسأل الذكاء الاصطناعي عن كل الصفقات العمومية بالمغرب'
                : "L'IA pour les Marchés Publics au Maroc"}
            </h1>

            <p className="text-[16px] sm:text-[17px] leading-relaxed text-slate-600 max-w-2xl">
              {lang === 'ar'
                ? 'بحث فوري في طلبات العروض وسندات الطلب من كل البوابات الوطنية والمؤسسات العمومية والمانحين.'
                : 'Interrogez en langage naturel les appels d’offres, BDC, cautions provisoires et PV d’attribution sur PMMP et les grands établissements publics.'}
            </p>
          </div>

          {/* Centerpiece: Live AI Chatbot Interface Showcase */}
          <div className="w-full max-w-[780px] mx-auto rounded-[28px] bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-[0_24px_70px_-18px_rgba(15,23,42,0.14)] p-4 sm:p-6 flex flex-col gap-5">
            {/* Window Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECEEF2]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-[#1A4B84] text-white flex items-center justify-center text-[11px] font-semibold">
                  M
                </div>
                <span className="text-[13px] font-semibold text-[#18181B]">Assistant IA Marchia</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {totalIndexed > 0 ? `${totalIndexed.toLocaleString('fr-FR')} indexés` : 'Temps réel'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('normal')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F7] border border-[#ECEEF2] px-2.5 py-1 text-[11.5px] font-medium text-[#52525B] hover:text-[#18181B]"
                >
                  <Zap className="w-3 h-3 text-[#1A4B84]" />
                  <span>Scan Normal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFF4FA] px-2.5 py-1 text-[11.5px] font-medium text-[#1A4B84] hover:bg-[#E1ECFA]"
                >
                  <span>Plein écran</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Typewriter Prompt Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const finalQ = query.trim() || activeScene.prompt.replace(/\.\.\.$/, '');
                onSearch(finalQ, query.trim() ? undefined : activeScene.sector);
              }}
              className="rounded-[24px] bg-[#FAF9F7] border border-[#E5E7EB] px-4 py-2.5 flex items-center gap-3 focus-within:bg-white focus-within:border-[#1A4B84] transition-colors shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
            >
              <Sparkles className="w-4 h-4 text-[#1A4B84] shrink-0" />
              <div className="relative flex-1 min-w-0 flex items-center">
                {!query && !inputFocused && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 start-0 flex items-center text-[14px] text-[#18181B] truncate max-w-full"
                  >
                    <span>{typedText}</span>
                    <span className="inline-block w-[2px] h-4 bg-[#1A4B84] ms-0.5 animate-cursor-blink" />
                  </span>
                )}
                <input
                  type="text"
                  value={query}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Posez une question à l'Assistant IA Marchia"
                  placeholder={inputFocused ? 'Tapez votre recherche ou secteur...' : ''}
                  className="w-full bg-transparent py-1 text-[14px] text-[#18181B] placeholder:text-[#9CA3AF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Lancer la recherche"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A4B84] text-white px-4 py-1.5 text-[13px] font-medium hover:bg-[#143A66] shrink-0 transition-colors"
              >
                <span className="hidden sm:inline">Explorer</span>
                <ArrowUp className="w-4 h-4" />
              </button>
            </form>

            {/* Synced Multi-Industry Quick Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { icon: HardHat, label: 'BTP & Construction', idx: 0 },
                  { icon: Cpu, label: 'IT & Réseaux', idx: 1 },
                  { icon: Layers, label: 'Ports & Maritime', idx: 2 },
                  { icon: Wind, label: 'Énergie & Eau', idx: 3 },
                ].map(({ icon: Icon, label, idx }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setSceneIdx(idx);
                      setTypedLen(HERO_TYPEWRITER_SCENES[idx].prompt.length);
                      setDeleting(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium border transition-colors ${
                      sceneIdx === idx
                        ? 'bg-[#EFF4FA] border-[#1A4B84]/40 text-[#1A4B84]'
                        : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <span className="text-[#71717A] tabular-nums hidden sm:inline">
                12 Régions · 64 Secteurs
              </span>
            </div>

            {/* Live AI Preview Row synced to current Typewriter Industry */}
            <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECEEF2] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 text-[11.5px]">
                  <span className="rounded-full bg-white border border-[#ECEEF2] px-2 py-0.5 font-medium text-[#1A4B84]">
                    {activeScene.tag}
                  </span>
                  <span className="text-[#71717A]">{activeScene.samplePortal}</span>
                </div>
                <p className="text-[13.5px] font-medium text-[#18181B] truncate">
                  {activeScene.sampleTitle}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0 text-[12px] tabular-nums" dir="ltr">
                <div className="flex flex-col">
                  <span className="text-[#71717A] text-[11px]">Est. TTC</span>
                  <span className="font-semibold text-[#18181B]">{activeScene.sampleEst}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[#71717A] text-[11px]">Caution</span>
                  <span className="font-semibold text-[#18181B]">{activeScene.sampleCaution}</span>
                </div>
              </div>
            </div>

            {/* Secondary Hero Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[13px]">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-4 py-2 font-medium hover:bg-[#143A66]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ouvrir l&apos;Assistant IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-4 py-2 font-medium text-[#18181B] hover:bg-[#F8F9FB]"
                >
                  <span>Créer mon profil veille</span>
                </button>
              </div>
              <div className="flex items-center gap-4 text-[12.5px] text-[#71717A] tabular-nums" dir="ltr">
                <span>{totalIndexed > 0 ? `${totalIndexed.toLocaleString('fr-FR')}+ marchés` : '2 100+ marchés'}</span>
                <span>·</span>
                <span>{sources.length || 17} portails</span>
              </div>
            </div>
          </div>

          {/* Continuous Rolling Real Official Institutional Logos Marquee */}
          <div id="portails" className="flex flex-col items-center gap-4 pt-2 w-full">
            <span className="text-[13px] font-medium text-slate-600">
              {lang === 'ar'
                ? 'البوابات الرسمية والمؤسسات العمومية المراقبة باستمرار'
                : 'Portails officiels & établissements publics surveillés en continu'}
            </span>
            <div className="relative w-full overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <div className="animate-marquee flex items-center gap-5">
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="flex items-center gap-5 shrink-0 pr-5" aria-hidden={dupIdx === 1}>
                    {INSTITUTION_LOGOS.map((inst) => (
                      <button
                        key={`${dupIdx}-${inst.code}`}
                        type="button"
                        onClick={() => onNavigate('ao')}
                        title={inst.name}
                        className={`group inline-flex items-center gap-3 rounded-xl border px-4 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all shrink-0 ${
                          inst.darkBg
                            ? 'bg-slate-900 border-slate-800 hover:border-[#1A4B84]'
                            : 'bg-white border-slate-200/80 hover:border-[#1A4B84]/40'
                        }`}
                      >
                        <img
                          src={inst.logo}
                          alt={inst.name}
                          loading="lazy"
                          className="h-7 w-auto max-w-[116px] object-contain shrink-0"
                        />
                        <span
                          className={`text-[12px] font-medium whitespace-nowrap ${
                            inst.darkBg ? 'text-slate-200' : 'text-slate-600'
                          }`}
                        >
                          {inst.name}
                        </span>
                      </button>
                    ))}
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
