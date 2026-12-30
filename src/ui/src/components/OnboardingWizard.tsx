import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  HardHat,
  Loader2,
  Phone,
  PlusCircle,
  Search,
  Sparkles,
  Trees,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchAiPreferences, saveAiPreferences, saveProfile } from '../api';
import { MarchiaLogo } from './MarchiaLogo';
import type { FacetSector, FacetsResponse, UserProfile } from '../types';

interface OnboardingWizardProps {
  facets: FacetsResponse;
  existingProfile: UserProfile | null;
  onComplete: (profile: UserProfile) => void;
  onSkip: () => void;
  onNavigateHome: () => void;
  inShell?: boolean;
}

type WizardStep = 'industry' | 'phone' | 'welcome';

function getSectorIcon(code: string, name: string) {
  const norm = `${code} ${name}`.toLowerCase();
  if (norm.includes('btp') || norm.includes('travaux') || norm.includes('constr')) return HardHat;
  if (norm.includes('jardin') || norm.includes('espace') || norm.includes('agri') || norm.includes('eau')) return Trees;
  if (norm.includes('energ') || norm.includes('elec')) return Zap;
  if (norm.includes('it') || norm.includes('inform') || norm.includes('tele')) return Cpu;
  return Building2;
}

export function OnboardingWizard({
  facets,
  existingProfile,
  onComplete,
  onSkip,
  onNavigateHome,
  inShell = false,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<WizardStep>('industry');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedParents, setExpandedParents] = useState<Record<number, boolean>>({});

  const [selectedSectorIds, setSelectedSectorIds] = useState<number[]>(
    existingProfile?.sector_ids || []
  );
  const [otherSelected, setOtherSelected] = useState(false);
  const [otherText, setOtherText] = useState('');

  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [companyName, setCompanyName] = useState(
    existingProfile?.company_name && existingProfile.company_name !== 'Mon Entreprise'
      ? existingProfile.company_name
      : ''
  );

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(existingProfile);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const { parentSectors, childrenByParent, sectorById } = useMemo(() => {
    const parents: FacetSector[] = [];
    const byParent: Record<number, FacetSector[]> = {};
    const byId: Record<number, FacetSector> = {};
    for (const sec of facets.sectors) {
      byId[sec.id] = sec;
      if (!sec.parent_id) {
        parents.push(sec);
      } else {
        if (!byParent[sec.parent_id]) byParent[sec.parent_id] = [];
        byParent[sec.parent_id].push(sec);
      }
    }
    return { parentSectors: parents, childrenByParent: byParent, sectorById: byId };
  }, [facets.sectors]);

  const normQ = searchQuery.trim().toLowerCase();

  const filteredTree = useMemo(() => {
    return parentSectors
      .map((parent) => {
        const children = childrenByParent[parent.id] || [];
        if (!normQ) return { parent, children, autoExpand: false };
        const parentMatches = parent.name_fr.toLowerCase().includes(normQ);
        const matchingChildren = children.filter((c) => c.name_fr.toLowerCase().includes(normQ));
        if (parentMatches) return { parent, children, autoExpand: matchingChildren.length > 0 };
        if (matchingChildren.length > 0) return { parent, children: matchingChildren, autoExpand: true };
        return null;
      })
      .filter((entry): entry is { parent: FacetSector; children: FacetSector[]; autoExpand: boolean } =>
        Boolean(entry)
      );
  }, [parentSectors, childrenByParent, normQ]);

  const selectedLabels = useMemo(() => {
    const list: Array<{ id: number; label: string }> = [];
    for (const id of selectedSectorIds) {
      const s = sectorById[id];
      if (s) list.push({ id, label: s.name_fr });
    }
    return list;
  }, [selectedSectorIds, sectorById]);

  const matchedTenderCount = useMemo(() => {
    return selectedSectorIds.reduce((sum, id) => sum + (sectorById[id]?.tender_count || 0), 0);
  }, [selectedSectorIds, sectorById]);

  function toggleSector(id: number) {
    setErrorMsg(null);
    setSelectedSectorIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleExpand(parentId: number) {
    setExpandedParents((prev) => ({ ...prev, [parentId]: !prev[parentId] }));
  }

  function handleIndustryNext() {
    if (selectedSectorIds.length === 0 && (!otherSelected || !otherText.trim())) {
      setErrorMsg('Sélectionnez au moins un secteur ou précisez votre activité dans « Autre ».');
      setDropdownOpen(true);
      return;
    }
    setErrorMsg(null);
    setDropdownOpen(false);
    setStep('phone');
  }

  async function handleFinishOnboarding(e: React.FormEvent) {
    e.preventDefault();
    const cleanedPhone = phone.trim();
    if (!cleanedPhone || cleanedPhone.replace(/\D/g, '').length < 8) {
      setErrorMsg('Veuillez saisir un numéro de téléphone valide (ex : +212 6 12 34 56 78).');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const customKeyword = otherSelected && otherText.trim() ? otherText.trim() : '';
      const resolvedCompany =
        companyName.trim() ||
        (customKeyword ? customKeyword : existingProfile?.company_name) ||
        'Mon Entreprise';

      const saved = await saveProfile({
        company_name: resolvedCompany,
        phone: cleanedPhone,
        preferred_lang: 'fr',
        sector_ids: selectedSectorIds,
        region_ids: existingProfile?.region_ids || [],
        source_codes: existingProfile?.source_codes || [],
        consent_law_0908: true,
        auto_create_alert: true,
        alert_channels: ['email', 'telegram', 'whatsapp'],
      });

      if (customKeyword) {
        try {
          const prefsRes = await fetchAiPreferences();
          const currentKw = prefsRes.preferences.include_keywords || [];
          const nextKw = Array.from(new Set([...currentKw, customKeyword])).slice(0, 20);
          await saveAiPreferences({ ...prefsRes.preferences, include_keywords: nextKw });
        } catch {
          // Keep onboarding flow smooth even if optional custom keyword sync skips
        }
      }

      setSavedProfile(saved);
      setStep('welcome');

      try {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.55 },
          colors: ['#111111', '#FACC15', '#059669', '#1A4B84'],
        });
      } catch {
        // Decorative only
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde de votre profil.'
      );
    } finally {
      setSaving(false);
    }
  }

  const progressPct = step === 'industry' ? 45 : step === 'phone' ? 88 : 100;

  return (
    <div
      className={
        inShell
          ? 'flex-1 min-w-0 flex flex-col justify-between bg-[#FAF9F7] text-[#18181B]'
          : 'min-h-screen w-full flex flex-col justify-between bg-[#FAF9F7] text-[#18181B] overflow-x-hidden'
      }
    >
      {/* Top Minimal Duolingo-style Progress Header */}
      <header className="w-full max-w-[640px] mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center gap-3.5">
        {step === 'phone' ? (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep('industry');
            }}
            aria-label="Étape précédente"
            className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:border-[#D4D8E0] shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="Accueil MARCH|IA"
            className="shrink-0"
          >
            <MarchiaLogo variant="light" compact />
          </button>
        )}

        {/* Sleek Minimal Progress Bar */}
        <div
          className="flex-1 h-1.5 rounded-full bg-black/[0.08] overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full rounded-full bg-[#111111] relative"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          >
            <span className="absolute right-0 top-0 bottom-0 w-2 rounded-full bg-[#FACC15]" />
          </motion.div>
        </div>

        {step !== 'welcome' ? (
          <button
            type="button"
            onClick={onSkip}
            className="text-[12.5px] font-medium text-[#71717A] hover:text-[#111111] whitespace-nowrap shrink-0 transition-colors"
          >
            Passer
          </button>
        ) : (
          <span className="text-[12px] font-semibold text-[#047857] whitespace-nowrap shrink-0">
            Prêt
          </span>
        )}
      </header>

      {/* Main Centered Onboarding Stage */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 py-4 sm:py-8">
        <div className="w-full max-w-[540px] mx-auto">
          <AnimatePresence mode="wait">
            {step === 'industry' && (
              <motion.section
                key="onb-industry"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="flex flex-col gap-5"
              >
                {/* Mature Construction / Jardinage / Infrastructure Identity Header */}
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E7EB] px-3 py-1 text-[11.5px] font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <HardHat className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>BTP &amp; Travaux</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E7EB] px-3 py-1 text-[11.5px] font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <Trees className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Jardinage</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E7EB] px-3 py-1 text-[11.5px] font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                    <Zap className="w-3.5 h-3.5 text-[#1A4B84]" />
                    <span>Multi-secteurs</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-tight leading-tight text-[#111111]">
                    Dans quel secteur opérez-vous ?
                  </h1>
                  <p className="text-[14px] text-[#52525B] leading-relaxed">
                    Choisissez vos domaines principaux, vos spécialités ou précisez une autre activité.
                  </p>
                </div>

                {/* Hierarchical Searchable Industry Dropdown */}
                <div ref={dropdownRef} className="relative flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((v) => !v)}
                    aria-expanded={dropdownOpen}
                    className={`w-full min-h-[54px] rounded-2xl bg-white border-2 px-4 py-3 flex items-center justify-between gap-3 text-start shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all ${
                      dropdownOpen ? 'border-[#111111]' : 'border-[#E5E7EB] hover:border-[#A1A1AA]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className="w-4 h-4 text-[#71717A] shrink-0" />
                      <span className="text-[14.5px] font-medium text-[#18181B] truncate">
                        {selectedLabels.length === 0 && !otherSelected
                          ? 'Sélectionner vos secteurs d’activité...'
                          : `${selectedLabels.length + (otherSelected ? 1 : 0)} choix sélectionné(s)`}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#52525B] shrink-0 transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Dropdown Panel showing ALL parent sectors + ALL sub-choices + Autre */}
                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.99 }}
                        transition={{ duration: 0.16 }}
                        className="rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_18px_50px_rgba(15,23,42,0.12)] overflow-hidden flex flex-col"
                      >
                        <div className="p-2.5 border-b border-[#ECEEF2] bg-[#FAF9F7]">
                          <div className="relative flex items-center">
                            <Search className="w-4 h-4 text-[#9CA3AF] absolute start-3 pointer-events-none" />
                            <input
                              type="search"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Rechercher BTP, jardinage, voirie, IT, fournitures..."
                              className="w-full h-10 rounded-xl bg-white border border-[#E5E7EB] ps-9 pe-3 text-[13.5px] text-[#18181B] placeholder:text-[#9CA3AF] focus:border-[#111111] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="max-h-[300px] sm:max-h-[330px] overflow-y-auto divide-y divide-[#F1F2F6]">
                          {filteredTree.map(({ parent, children, autoExpand }) => {
                            const parentChecked = selectedSectorIds.includes(parent.id);
                            const hasChildren = children.length > 0;
                            const isExpanded = autoExpand || Boolean(expandedParents[parent.id]);
                            const Icon = getSectorIcon(parent.code, parent.name_fr);

                            return (
                              <div key={parent.id} className="flex flex-col">
                                <div className="px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-[#FAF9F7] transition-colors">
                                  <button
                                    type="button"
                                    onClick={() => toggleSector(parent.id)}
                                    className="flex-1 min-w-0 flex items-center gap-2.5 text-start"
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                        parentChecked
                                          ? 'bg-[#111111] border-[#111111] text-[#FACC15]'
                                          : 'border-[#D4D8E0] bg-white'
                                      }`}
                                    >
                                      {parentChecked && <Check className="w-3.5 h-3.5" />}
                                    </span>
                                    <Icon className="w-4 h-4 text-[#52525B] shrink-0" />
                                    <span className="text-[13.5px] font-semibold text-[#18181B] truncate">
                                      {parent.name_fr}
                                    </span>
                                  </button>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[11.5px] text-[#71717A] tabular-nums">
                                      {parent.tender_count}
                                    </span>
                                    {hasChildren && (
                                      <button
                                        type="button"
                                        onClick={() => toggleExpand(parent.id)}
                                        aria-label={`Afficher les sous-secteurs de ${parent.name_fr}`}
                                        className="inline-flex items-center gap-0.5 rounded-lg bg-[#F4F5F7] px-2 py-1 text-[11px] font-medium text-[#52525B] hover:text-[#111111]"
                                      >
                                        <span>{children.length}</span>
                                        <ChevronRight
                                          className={`w-3.5 h-3.5 transition-transform ${
                                            isExpanded ? 'rotate-90' : ''
                                          }`}
                                        />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {hasChildren && isExpanded && (
                                  <div className="bg-[#FAF9F7]/70 border-t border-[#F1F2F6] ps-8 pe-3 py-1.5 flex flex-col gap-1">
                                    {children.map((child) => {
                                      const childChecked = selectedSectorIds.includes(child.id);
                                      return (
                                        <button
                                          key={child.id}
                                          type="button"
                                          onClick={() => toggleSector(child.id)}
                                          className="py-1.5 px-2 rounded-lg flex items-center justify-between gap-2 text-start hover:bg-white transition-colors"
                                        >
                                          <span className="flex items-center gap-2 min-w-0">
                                            <span
                                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                                childChecked
                                                  ? 'bg-[#111111] border-[#111111] text-[#FACC15]'
                                                  : 'border-[#D4D8E0] bg-white'
                                              }`}
                                            >
                                              {childChecked && <Check className="w-3 h-3" />}
                                            </span>
                                            <span className="text-[13px] text-[#3F3F46] truncate">
                                              {child.name_fr}
                                            </span>
                                          </span>
                                          <span className="text-[11px] text-[#9CA3AF] tabular-nums shrink-0">
                                            {child.tender_count}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {filteredTree.length === 0 && (
                            <p className="py-5 px-4 text-center text-[13px] text-[#71717A]">
                              Aucun domaine trouvé — utilisez « Autre » ci-dessous.
                            </p>
                          )}

                          {/* Always-present Autre option */}
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setOtherSelected((v) => !v);
                            }}
                            className={`w-full px-3 py-3 flex items-center justify-between gap-2 text-start transition-colors ${
                              otherSelected ? 'bg-[#FEF9C3]/40' : 'hover:bg-[#FAF9F7]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                  otherSelected
                                    ? 'bg-[#111111] border-[#111111] text-[#FACC15]'
                                    : 'border-[#D4D8E0] bg-white'
                                }`}
                              >
                                {otherSelected && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <PlusCircle className="w-4 h-4 text-[#B45309] shrink-0" />
                              <span className="text-[13.5px] font-semibold text-[#18181B]">
                                Autre (préciser votre secteur)
                              </span>
                            </span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Custom "Autre" Input */}
                  {otherSelected && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col gap-1.5 pt-1"
                    >
                      <label htmlFor="onb-other-sector" className="text-[12.5px] font-medium text-[#3F3F46]">
                        Précisez votre activité
                      </label>
                      <input
                        id="onb-other-sector"
                        type="text"
                        autoFocus
                        value={otherText}
                        onChange={(e) => {
                          setErrorMsg(null);
                          setOtherText(e.target.value);
                        }}
                        placeholder="Ex : Jardinage urbain, signalisation routière, solaire..."
                        className="w-full h-11 rounded-xl bg-white border border-[#D4D8E0] px-3.5 text-[14px] text-[#18181B] focus:border-[#111111] focus:outline-none"
                      />
                    </motion.div>
                  )}

                  {/* Selected Chips */}
                  {(selectedLabels.length > 0 || (otherSelected && otherText.trim())) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedLabels.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleSector(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] text-white px-3 py-1 text-[12px] font-medium hover:bg-slate-800 transition-colors"
                        >
                          <span className="truncate max-w-[200px]">{item.label}</span>
                          <X className="w-3 h-3 text-[#FACC15] shrink-0" />
                        </button>
                      ))}
                      {otherSelected && otherText.trim() && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FACC15] px-3 py-1 text-[12px] font-medium">
                          <span>Autre : {otherText.trim()}</span>
                          <button type="button" onClick={() => setOtherSelected(false)}>
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <p className="text-[12.5px] font-medium text-[#B91C1C]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={handleIndustryNext}
                    className="w-full h-12 rounded-2xl bg-[#111111] text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(17,17,17,0.16)] hover:bg-slate-800 transition-colors"
                  >
                    <span>Continuer</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                  </motion.button>
                </div>
              </motion.section>
            )}

            {step === 'phone' && (
              <motion.form
                key="onb-phone"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                onSubmit={handleFinishOnboarding}
                className="flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1.5">
                  <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-tight leading-tight text-[#111111]">
                    Quel est votre numéro de téléphone ?
                  </h1>
                  <p className="text-[14px] text-[#52525B] leading-relaxed">
                    Recevez uniquement les appels d&apos;offres qui correspondent à votre secteur (alertes ciblées).
                  </p>
                </div>

                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-phone-input" className="text-[12.5px] font-medium text-[#3F3F46]">
                      Téléphone mobile (Maroc)
                    </label>
                    <div className="h-13 rounded-2xl bg-white border-2 border-[#E5E7EB] focus-within:border-[#111111] px-4 flex items-center gap-3 shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-colors">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F5F7] px-2.5 py-1 text-[13px] font-semibold text-[#18181B] shrink-0">
                        <Phone className="w-3.5 h-3.5 text-[#111111]" />
                        <span dir="ltr">MA</span>
                      </span>
                      <input
                        id="onb-phone-input"
                        type="tel"
                        inputMode="tel"
                        autoFocus
                        dir="ltr"
                        value={phone}
                        onChange={(e) => {
                          setErrorMsg(null);
                          setPhone(e.target.value);
                        }}
                        placeholder="+212 6 12 34 56 78"
                        className="flex-1 min-w-0 bg-transparent py-3 text-[16px] font-medium text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-company-input" className="text-[12.5px] font-medium text-[#3F3F46]">
                      Nom de l&apos;entreprise <span className="text-[#9CA3AF] font-normal">(optionnel)</span>
                    </label>
                    <input
                      id="onb-company-input"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex : Atlas Travaux & Jardins SARL"
                      className="w-full h-11 rounded-xl bg-white border border-[#E5E7EB] px-3.5 text-[14px] text-[#18181B] placeholder:text-[#9CA3AF] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-[12.5px] font-medium text-[#B91C1C]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-1">
                  <motion.button
                    type="submit"
                    disabled={saving}
                    whileTap={{ scale: 0.985 }}
                    className="w-full h-12 rounded-2xl bg-[#111111] text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(17,17,17,0.16)] hover:bg-slate-800 disabled:opacity-60 transition-colors"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#FACC15]" />
                        <span>Activation de votre veille...</span>
                      </>
                    ) : (
                      <>
                        <span>Activer mon espace</span>
                        <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.form>
            )}

            {step === 'welcome' && (
              <motion.section
                key="onb-welcome"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="flex flex-col items-center text-center gap-5 py-4"
              >
                {/* Mature Animated Architectural Welcome Emblem */}
                <div className="relative flex items-center justify-center w-24 h-24">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: [0.85, 1.15, 1], opacity: [0.35, 0.7, 0.45] }}
                    transition={{ duration: 1.8, repeat: Infinity, repeatType: 'reverse' }}
                    className="absolute inset-0 rounded-full bg-[#FACC15]/25"
                  />
                  <motion.div
                    initial={{ scale: 0, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.08 }}
                    className="relative w-16 h-16 rounded-2xl bg-[#111111] text-[#FACC15] flex items-center justify-center shadow-[0_12px_30px_rgba(17,17,17,0.22)]"
                  >
                    <CheckCircle2 className="w-8 h-8" />
                  </motion.div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#047857]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Veille personnalisée activée
                  </span>
                  <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-tight text-[#111111]">
                    Bienvenue chez Marchia !
                  </h1>
                  <p className="text-[14px] text-[#52525B] max-w-md mx-auto leading-relaxed">
                    Votre espace est calibré sur vos secteurs. L&apos;Assistant IA et vos alertes sont prêts.
                  </p>
                </div>

                <div className="w-full rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5 flex flex-col gap-3 text-start shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[#71717A]">Secteurs suivis</span>
                    <span className="font-semibold text-[#18181B] tabular-nums">
                      {selectedLabels.length + (otherSelected && otherText.trim() ? 1 : 0)} sélectionné(s)
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[13px] border-t border-[#F1F2F6] pt-2.5">
                    <span className="text-[#71717A]">Opportunités actives</span>
                    <span className="font-semibold text-[#1A4B84] tabular-nums">
                      {matchedTenderCount > 0 ? `${matchedTenderCount.toLocaleString('fr-FR')} avis` : 'Catalogue unifié'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[13px] border-t border-[#F1F2F6] pt-2.5">
                    <span className="text-[#71717A]">Téléphone alertes</span>
                    <span className="font-semibold text-[#18181B]" dir="ltr">
                      {phone}
                    </span>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    if (savedProfile) onComplete(savedProfile);
                    else onSkip();
                  }}
                  className="w-full h-12 rounded-2xl bg-[#111111] text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(17,17,17,0.18)] hover:bg-slate-800 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#FACC15]" />
                  <span>Ouvrir l&apos;Assistant IA</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="py-4 px-4 text-center text-[11.5px] text-[#71717A]">
        Conformité Loi marocaine n° 09-08 · Paramètres modifiables à tout moment
      </footer>
    </div>
  );
}
