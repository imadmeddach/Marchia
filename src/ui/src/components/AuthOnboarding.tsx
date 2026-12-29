import {
  Building2,
  Globe2,
  LogOut,
  MapPin,
  Save,
  Search,
  Shield,
  Tag,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { saveProfile } from '../api';
import { signInWithNeonAuth, signOutNeonAuth, signUpWithNeonAuth } from '../auth';
import { LangSwitcher } from './LangSwitcher';
import type { FacetsResponse, Lang, UserProfile, ViewKey } from '../types';

interface AuthOnboardingProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  facets: FacetsResponse;
  existingProfile: UserProfile | null;
  onProfileSaved: (profile: UserProfile | null) => void;
  onNavigate: (view: ViewKey) => void;
  inShell?: boolean;
}

type ProfileSection = 'identity' | 'sectors' | 'regions' | 'sources' | 'security';

export function AuthOnboarding({
  lang,
  onToggleLang,
  facets,
  existingProfile,
  onProfileSaved,
  onNavigate,
  inShell = false,
}: AuthOnboardingProps) {
  const [mode, setMode] = useState<'signup' | 'login'>(existingProfile ? 'login' : 'signup');
  const [section, setSection] = useState<ProfileSection>('identity');
  const [navSearch, setNavSearch] = useState('');

  const [companyName, setCompanyName] = useState(existingProfile?.company_name || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [password, setPassword] = useState('');
  const [selectedSectors, setSelectedSectors] = useState<number[]>(existingProfile?.sector_ids || []);
  const [selectedRegions, setSelectedRegions] = useState<number[]>(existingProfile?.region_ids || []);
  const [selectedSources, setSelectedSources] = useState<string[]>(existingProfile?.source_codes || []);
  const [sectorSearch, setSectorSearch] = useState('');
  const [consent, setConsent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const parentSectors = facets.sectors.filter((s) => !s.parent_id);
  const visibleSectors = parentSectors.filter((s) =>
    `${s.name_fr} ${s.name_ar || ''}`.toLowerCase().includes(sectorSearch.toLowerCase())
  );

  function toggleId(list: number[], id: number, setter: (v: number[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function toggleSource(code: string) {
    setSelectedSources((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  }

  async function handleSubmit(redirectToNormal = false) {
    if (!consent) {
      setStatusMsg(lang === 'ar' ? 'يرجى الموافقة على سياسة الخصوصية.' : 'Veuillez accepter la politique Loi n° 09-08.');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    setSavedOk(false);
    try {
      if (!existingProfile) {
        if (email.trim() && password.length >= 6) {
          if (mode === 'signup') {
            try {
              await signUpWithNeonAuth(email.trim(), password, companyName.trim());
            } catch (signupErr) {
              const msg = signupErr instanceof Error ? signupErr.message.toLowerCase() : '';
              if (msg.includes('exist') || msg.includes('already')) {
                await signInWithNeonAuth(email.trim(), password);
              } else {
                throw signupErr;
              }
            }
          } else {
            await signInWithNeonAuth(email.trim(), password);
          }
        } else if (import.meta.env.DEV) {
          const handle = (email || companyName || 'entreprise-demo').toLowerCase().replace(/[^a-z0-9_-]/g, '-');
          localStorage.setItem('marchia_token', `dev:${handle}`);
        } else {
          throw new Error('Veuillez saisir votre adresse e-mail et votre mot de passe.');
        }
      }

      const profile = await saveProfile({
        company_name: companyName || existingProfile?.company_name || 'Mon Entreprise',
        phone: phone.trim() || undefined,
        preferred_lang: lang,
        sector_ids: selectedSectors,
        region_ids: selectedRegions,
        source_codes: selectedSources,
        consent_law_0908: true,
        auto_create_alert: true,
        alert_channels: phone.trim() ? ['email', 'whatsapp'] : ['email'],
      });
      onProfileSaved(profile);
      setSavedOk(true);
      setStatusMsg(lang === 'ar' ? 'تم حفظ الملف' : 'Modifications enregistrées');
      if (redirectToNormal) onNavigate('normal');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  const navItems: Array<{ id: ProfileSection; label: string; icon: typeof Building2 }> = [
    { id: 'identity', label: existingProfile ? 'Profil entreprise' : 'Compte & Accès', icon: Building2 },
    { id: 'sectors', label: `Secteurs (${selectedSectors.length})`, icon: Tag },
    { id: 'regions', label: `Régions (${selectedRegions.length})`, icon: MapPin },
    { id: 'sources', label: `Portails (${selectedSources.length || 'Tous'})`, icon: Globe2 },
    { id: 'security', label: 'Confidentialité', icon: Shield },
  ];

  const q = navSearch.trim().toLowerCase();
  const visibleNav = q ? navItems.filter((n) => n.label.toLowerCase().includes(q)) : navItems;

  return (
    <div
      className={
        inShell
          ? 'flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden'
          : 'min-h-screen bg-[#FCFCFD] text-[#18181B] w-full max-w-full overflow-x-hidden'
      }
    >
      {!inShell && (
        <header className="h-16 bg-[#FCFCFD] border-b border-[#ECEEF2] px-4 lg:px-9 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate('home')} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#1A4B84] text-white flex items-center justify-center font-semibold text-sm">
              M
            </div>
            <span className="font-semibold text-[17px]">Marchia</span>
          </button>
          <div className="flex items-center gap-3">
            <LangSwitcher lang={lang} onToggleLang={onToggleLang} />
            <button
              type="button"
              onClick={() => onNavigate('ao')}
              className="text-[13px] font-medium text-[#1A4B84] hover:underline"
            >
              {lang === 'ar' ? 'العودة إلى الصفقات' : 'Accéder au flux'}
            </button>
          </div>
        </header>
      )}

      <div className="flex-1 px-4 py-6 lg:px-10 lg:py-8 pb-24 md:pb-10 max-w-[1040px] w-full mx-auto flex flex-col gap-6 min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF2] pb-4">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
            {lang === 'ar' ? 'الحساب والملف المهني' : 'Compte & Profil'}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {statusMsg && (
              <span className={`text-[12.5px] font-medium ${savedOk ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                {statusMsg}
              </span>
            )}
            {inShell && <LangSwitcher lang={lang} onToggleLang={onToggleLang} />}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] font-medium text-[#18181B] hover:bg-[#F8F9FB] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-3.5 py-1.5 text-[13px] font-medium hover:bg-[#143A66] disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Enregistrer &amp; Scan Normal</span>
            </button>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start min-w-0 w-full">
          {/* Claude-Style Left Navigation */}
          <aside className="w-full min-w-0 md:w-56 shrink-0 flex flex-col gap-3">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute start-3 pointer-events-none" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Rechercher"
                className="w-full rounded-lg bg-[#F4F5F7] border border-transparent focus:border-[#D4D8E0] focus:bg-white ps-8 pe-3 py-1.5 text-[13px] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <nav className="flex flex-wrap md:flex-col gap-1.5 w-full min-w-0">
              {visibleNav.map(({ id, label, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#F4F5F7] text-[#18181B] font-medium'
                        : 'text-[#52525B] hover:bg-[#F8F9FB] hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[#71717A]" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Claude-Light Hairline Pane */}
          <main className="flex-1 min-w-0 w-full">
            {section === 'identity' && (
              <section className="flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">
                    {existingProfile ? 'Profil entreprise' : 'Accès & Profil entreprise'}
                  </h2>
                  {!existingProfile && (
                    <div className="inline-flex rounded-full bg-[#F4F5F7] border border-[#ECEEF2] p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => setMode('signup')}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                          mode === 'signup' ? 'bg-white text-[#18181B]' : 'text-[#71717A]'
                        }`}
                      >
                        Créer un compte
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                          mode === 'login' ? 'bg-white text-[#18181B]' : 'text-[#71717A]'
                        }`}
                      >
                        Connexion
                      </button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  {(existingProfile || mode === 'signup') && (
                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-[14px] text-[#18181B]">Raison sociale / Entreprise</label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex : Atlas Travaux SARL"
                        className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  )}

                  {!existingProfile && (
                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-[14px] text-[#18181B]">Adresse e-mail</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nom@entreprise.ma"
                        className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  )}

                  {(existingProfile || mode === 'signup') && (
                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-[14px] text-[#18181B]">Téléphone (WhatsApp / Alertes)</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+212 6 12 34 56 78"
                        dir="ltr"
                        className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  )}

                  {!existingProfile && (
                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-[14px] text-[#18181B]">Mot de passe</label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  )}

                  {existingProfile && (
                    <div className="py-4 flex items-center justify-between gap-4">
                      <span className="text-[14px] text-[#18181B]">Session active</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await signOutNeonAuth();
                          onProfileSaved(null);
                          setStatusMsg('Déconnecté.');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F5F7] px-3 py-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Se déconnecter</span>
                      </button>
                    </div>
                  )}

                  <div className="py-4 flex items-start gap-2.5">
                    <input
                      id="consent-0908"
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-1 rounded border-[#D4D8E0] text-[#1A4B84]"
                    />
                    <label htmlFor="consent-0908" className="text-[13px] text-[#52525B] leading-relaxed cursor-pointer">
                      J&apos;accepte la{' '}
                      <button type="button" onClick={() => onNavigate('privacy')} className="text-[#1A4B84] underline">
                        politique de confidentialité (Loi n° 09-08)
                      </button>{' '}
                      pour le filtrage « Pour moi » et mes alertes.
                    </label>
                  </div>
                </div>
              </section>
            )}

            {section === 'sectors' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Secteurs d&apos;activité</h2>
                  <span className="text-[12.5px] font-medium text-[#1A4B84] tabular-nums">
                    {selectedSectors.length} sélectionné(s)
                  </span>
                </div>
                <input
                  type="search"
                  value={sectorSearch}
                  onChange={(e) => setSectorSearch(e.target.value)}
                  placeholder="Filtrer (BTP, IT, Énergie, Études...)"
                  className="rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                />
                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  {visibleSectors.map((sec) => {
                    const checked = selectedSectors.includes(sec.id);
                    return (
                      <label
                        key={sec.id}
                        className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF9F7] px-1 transition-colors"
                      >
                        <div className="flex flex-col">
                          <span className="text-[14px] text-[#18181B]">
                            {lang === 'ar' && sec.name_ar ? sec.name_ar : sec.name_fr}
                          </span>
                          <span className="text-[12px] text-[#71717A] tabular-nums">{sec.tender_count} marchés</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(selectedSectors, sec.id, setSelectedSectors)}
                          className="rounded text-[#1A4B84]"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'regions' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Régions cibles</h2>
                  <span className="text-[12.5px] font-medium text-[#1A4B84] tabular-nums">
                    {selectedRegions.length || 'Toutes'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#ECEEF2]">
                  {facets.regions.map((r) => {
                    const active = selectedRegions.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleId(selectedRegions, r.id, setSelectedRegions)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                        }`}
                      >
                        {lang === 'ar' ? r.name_ar : r.name_fr}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'sources' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Portails surveillés</h2>
                  <span className="text-[12px] text-[#71717A]">Vide = tous les portails</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#ECEEF2]">
                  {facets.sources.map((s) => {
                    const active = selectedSources.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleSource(s.code)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'security' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#18181B] pb-3">Confidentialité &amp; Données</h2>
                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#18181B]">Politique Loi n° 09-08</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('privacy')}
                      className="rounded-lg bg-[#F4F5F7] px-3 py-1.5 text-[13px] font-medium text-[#18181B] hover:bg-[#ECEEF2]"
                    >
                      Consulter
                    </button>
                  </div>
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#18181B]">Supprimer mon compte &amp; mes données</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('delete-account')}
                      className="rounded-lg bg-[#FEF2F2] px-3 py-1.5 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      Gérer
                    </button>
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
