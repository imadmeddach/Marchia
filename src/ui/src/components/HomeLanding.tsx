import { ArrowRight, BellRing, Filter, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { FacetSource, Lang, ViewKey } from '../types';

interface HomeLandingProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
  onSearch: (query: string, sectorCode?: string) => void;
  sources: FacetSource[];
}

export function HomeLanding({ lang, onToggleLang, onNavigate, onSearch, sources }: HomeLandingProps) {
  const [query, setQuery] = useState('');

  return (
    <div className="min-h-screen bg-[#FCFCFD] text-[#18181B]">
      <header className="sticky top-0 z-30 h-16 bg-[#FCFCFD]/95 backdrop-blur border-b border-[#ECEEF2]">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-4 lg:px-9 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#1A4B84] flex items-center justify-center text-white font-semibold text-sm">
              M
            </div>
            <span className="font-semibold text-[16px] sm:text-[17px] tracking-tight">Marchia</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[14px] text-[#52525B]">
            <button type="button" onClick={() => onNavigate('ao')} className="hover:text-[#18181B]">
              {lang === 'ar' ? 'طلبات العروض' : "Appels d'offres"}
            </button>
            <button type="button" onClick={() => onNavigate('bdc')} className="hover:text-[#18181B]">
              {lang === 'ar' ? 'سندات الطلب' : 'Bons de commande'}
            </button>
            <button type="button" onClick={() => onNavigate('sources')} className="hover:text-[#18181B]">
              {lang === 'ar' ? 'البوابات' : 'Portails couverts'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-1.5 text-[#1A4B84] font-medium"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'ar' ? 'المساعد الذكي' : 'Assistant IA'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="inline-flex items-center rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] p-0.5 sm:p-1 gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => onToggleLang('fr')}
                className={`rounded px-1.5 sm:px-2 py-1 text-[11px] sm:text-[12px] font-medium ${
                  lang === 'fr' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('ar')}
                className={`rounded px-1.5 sm:px-2 py-1 text-[11px] sm:text-[12px] font-medium ${
                  lang === 'ar' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
                }`}
              >
                العربية
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="hidden sm:inline-flex rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-2 text-[13px] font-medium hover:bg-[#F8F9FB]"
            >
              {lang === 'ar' ? 'دخول' : 'Connexion'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="inline-flex rounded-lg bg-[#1A4B84] text-white px-2.5 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-medium hover:bg-[#143A66] whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'إنشاء حساب' : 'Créer un compte'}
            </button>
          </div>
        </div>
      </header>

      <nav className="md:hidden bg-white border-b border-[#ECEEF2] px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar text-[13px]">
        <button
          type="button"
          onClick={() => onNavigate('ao')}
          className="rounded-full bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-1 whitespace-nowrap shrink-0 font-medium text-[#18181B]"
        >
          {lang === 'ar' ? 'طلبات العروض' : "Appels d'offres"}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('bdc')}
          className="rounded-full bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-1 whitespace-nowrap shrink-0 font-medium text-[#18181B]"
        >
          {lang === 'ar' ? 'سندات الطلب' : 'Bons de commande'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('assistant')}
          className="inline-flex items-center gap-1 rounded-full bg-[#EFF4FA] border border-[#1A4B84]/25 px-3 py-1 whitespace-nowrap shrink-0 font-medium text-[#1A4B84]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'المساعد الذكي' : 'Assistant IA'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('sources')}
          className="rounded-full bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-1 whitespace-nowrap shrink-0 font-medium text-[#52525B]"
        >
          {lang === 'ar' ? 'البوابات' : 'Portails'}
        </button>
      </nav>

      <main className="max-w-7xl mx-auto px-4 lg:px-9 py-9 flex flex-col gap-8">
        <section className="rounded-2xl bg-white border border-[#ECEEF2] px-5 py-10 lg:p-12 flex flex-col items-center text-center gap-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F8F9FB] border border-[#ECEEF2] text-[#52525B] px-3.5 py-1.5 text-[12px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>PMMP · EEPs (ONEE, Marsa Maroc, BKAM, IAM, RAM) · Bailleurs</span>
          </span>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#18181B] max-w-3xl tracking-tight leading-tight">
            {lang === 'ar'
              ? 'جميع الصفقات العمومية بالمغرب، مفلترة حسب قطاع نشاطك في 30 ثانية.'
              : 'Tous les marchés publics du Maroc, filtrés selon votre secteur en 30 secondes.'}
          </h1>

          <p className="text-[15px] leading-relaxed text-[#52525B] max-w-2xl">
            {lang === 'ar'
              ? 'ابحث في بوابة الصفقات العمومية والمؤسسات العمومية المستقلة والمانحين الدوليين في واجهة واحدة واضحة بدون تكرار.'
              : "Centralisez les appels d'offres de marchespublics.gov.ma, des grands établissements publics hors PMMP et des bailleurs internationaux — dans une interface claire, apaisante et sans doublons."}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearch(query);
            }}
            className="w-full max-w-3xl flex flex-col gap-3 pt-1"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] p-2 focus-within:bg-white focus-within:border-[#1A4B84]">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'مثال: أشغال البناء الدار البيضاء، المعلوميات اتصالات المغرب...'
                    : 'Ex : BTP route Casablanca, cybersécurité IAM, travaux portuaires...'
                }
                className="flex-1 bg-transparent border-0 px-3 py-1.5 text-[14px] text-[#18181B] placeholder:text-[#9CA3AF] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-5 py-2.5 text-[14px] font-medium hover:bg-[#143A66]"
              >
                <span>{lang === 'ar' ? 'بحث' : 'Rechercher'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[12px] text-[#71717A]">
                {lang === 'ar' ? 'وصول سريع:' : 'Accès rapide :'}
              </span>
              {[
                { code: 'btp', labelFr: 'BTP & Travaux', labelAr: 'الأشغال والبناء' },
                { code: 'it', labelFr: 'IT & Télécoms (IAM)', labelAr: 'المعلوميات والاتصالات' },
                { code: 'fournitures', labelFr: 'Fournitures & BDC', labelAr: 'التوريدات وسندات الطلب' },
                { code: 'etudes', labelFr: 'Études & Conseil', labelAr: 'الدراسات والاستشارات' },
              ].map((chip) => (
                <button
                  key={chip.code}
                  type="button"
                  onClick={() => onSearch('', chip.code)}
                  className="rounded-full bg-white border border-[#ECEEF2] px-3.5 py-1 text-[12px] font-medium text-[#52525B] hover:border-[#D4D8E0]"
                >
                  {lang === 'ar' ? chip.labelAr : chip.labelFr}
                </button>
              ))}
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="rounded-lg bg-[#1A4B84] text-white px-6 py-3 text-[14px] font-medium hover:bg-[#143A66]"
            >
              {lang === 'ar' ? 'إعداد قطاعات نشاطي مجاناً' : 'Configurer mes secteurs gratuitement'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#ECEEF2] px-6 py-3 text-[14px] font-medium hover:bg-[#F8F9FB]"
            >
              <Sparkles className="w-4 h-4 text-[#1A4B84]" />
              <span>{lang === 'ar' ? 'تجربة المساعد الذكي' : "Tester l'Assistant IA"}</span>
            </button>
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-7 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[#18181B]">
                {lang === 'ar' ? 'المصادر الرسمية المجمعة' : 'Sources officielles agrégées & dédupliquées'}
              </h2>
              <p className="text-[13px] text-[#71717A]">
                {lang === 'ar'
                  ? 'ابحث في بوابة واحدة أو في كل البوابات دفعة واحدة.'
                  : 'Recherchez dans un portail unique, un groupe personnalisé ou tout le catalogue.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {sources.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => onNavigate('ao')}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium tabular-nums ${
                  s.overlap_mode === 'exclusive'
                    ? 'bg-[#EEF2FF] text-[#3730A3]'
                    : 'bg-[#F4F5F7] text-[#18181B]'
                }`}
              >
                {s.name} ({s.tender_count})
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 flex flex-col gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EFF4FA] text-[#1A4B84] flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </div>
            <h3 className="text-[16px] font-semibold">
              {lang === 'ar' ? '1. تصفية سلسة حسب القطاع' : '1. Filtrage par secteur sans friction'}
            </h3>
            <p className="text-[14px] leading-relaxed text-[#52525B]">
              {lang === 'ar'
                ? 'تصنيف موحد لمجالات النشاط وتأهيلات البناء وسندات الطلب عبر البوابات الرسمية والمؤسسات العمومية.'
                : "Arborescence unifiée des domaines d'activité, qualifications BTP et natures BDC — étendue aux portails hors PMMP."}
            </p>
          </article>
          <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 flex flex-col gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#3730A3] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-[16px] font-semibold">
              {lang === 'ar' ? '2. مساعد ذكاء اصطناعي محادثي' : '2. Assistant IA conversationnel'}
            </h3>
            <p className="text-[14px] leading-relaxed text-[#52525B]">
              {lang === 'ar'
                ? 'اطرح بحثك باللغة الطبيعية واحصل على بطاقات صفقات موثوقة مستخرجة مباشرة من قاعدة بيانات مرشيا.'
                : "Posez votre besoin en langage naturel et recevez des fiches vérifiées extraites directement de l'index Marchia."}
            </p>
          </article>
          <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 flex flex-col gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#047857] flex items-center justify-center">
              <BellRing className="w-4 h-4" />
            </div>
            <h3 className="text-[16px] font-semibold">
              {lang === 'ar' ? '3. ربط التسجيل بالتنبيهات الفورية' : '3. Onboarding lié à vos alertes'}
            </h3>
            <p className="text-[14px] leading-relaxed text-[#52525B]">
              {lang === 'ar'
                ? 'فور إنشاء حسابك، تقوم قطاعاتك وجهاتك بتصفية قائمة «ملفي» تلقائياً وتفعيل تنبيهاتك.'
                : "Dès l'inscription, vos secteurs, régions et portails favoris pré-filtrent votre flux « Pour moi » et activent vos alertes."}
            </p>
          </article>
        </section>
      </main>

      <footer className="bg-white border-t border-[#ECEEF2] mt-6">
        <div className="max-w-7xl mx-auto px-4 lg:px-9 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="text-[13px] text-[#71717A]">
            {lang === 'ar'
              ? 'تجميع غير رسمي لأغراض إخبارية. يُرجى التحقق دائماً من الوثائق الرسمية على البوابة الأصلية.'
              : 'Agrégation non officielle à titre informatif. Vérifiez systématiquement les pièces officielles sur le portail source.'}
          </div>
          <div className="flex items-center gap-6 text-[13px] font-medium text-[#52525B]">
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#18181B]">
              {lang === 'ar' ? 'الخصوصية (قانون 09-08)' : 'Confidentialité (Loi n° 09-08)'}
            </button>
            <button type="button" onClick={() => onNavigate('delete-account')} className="hover:text-[#18181B]">
              {lang === 'ar' ? 'حذف الحساب' : 'Suppression de compte'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
