import { useEffect, useRef, useState } from 'react';
import { MarchiaEmblem } from '../../components/MarchiaLogo';
import './style.css';

const HERO_PROMPTS = [
  'Les marchés de construction de cette semaine...',
  "Appels d'offres cybersécurité et réseaux ADM ou BAM...",
  'Travaux portuaires et équipements Marsa Maroc...',
  "Centrales solaires et adduction d'eau ONEE ce mois-ci...",
];

const capabilities = [
  [
    'Multi-portails unifiés',
    'PMMP, ONEE, ADM, Marsa Maroc, BKAM, IAM et bailleurs dédupliqués sans doublons.',
  ],
  [
    'Scan Normal & IA sourcée',
    'Priorisation mensuelle de vos AO & BDC et réponses chiffrées directement sur PostgreSQL.',
  ],
  [
    'Repères P25–P75 & Décret',
    "Calibrez vos prix selon les PV d'attribution et la formule du Décret n° 2-22-431.",
  ],
];

const logos = [
  { name: 'PMMP Maroc', src: '/logos/pmmp.svg', keepColor: true },
  { name: 'Autoroutes du Maroc', src: '/logos/adm.png', invert: true },
  { name: 'Marsa Maroc', src: '/logos/marsa_maroc.png', invert: true },
  { name: 'ONEE', src: '/logos/onee.png', invert: true },
  { name: 'Bank Al-Maghrib', src: '/logos/bkam.png', keepColor: true },
  { name: 'Maroc Telecom', src: '/logos/iam.svg', invert: true },
  { name: 'ONCF', src: '/logos/oncf.png', invert: true },
  { name: 'Royal Air Maroc', src: '/logos/ram.svg', invert: true },
  { name: 'OCP Group', src: '/logos/ocp.svg', invert: true },
  { name: 'Banque Mondiale', src: '/logos/worldbank.svg', invert: true },
  { name: 'UNGM', src: '/logos/ungm.png', invert: true },
];

/** @param {{ onNavigate?: (view: any) => void; onSearch?: (query: string) => void; sources?: Array<{ tender_count?: number }> }} props */
export default function App({ onNavigate, onSearch, sources = [] }) {
  const [active, setActive] = useState(-1);
  const [color, setColor] = useState(true);
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [query, setQuery] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') {
        setActive(-1);
        setDrag(false);
        setFile(null);
        setLoading(false);
        depth.current = 0;
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);

  useEffect(() => {
    if (query.length > 0 || inputFocused) return;
    const currentPrompt = HERO_PROMPTS[sceneIdx];
    let delay = deleting ? 24 : 46;
    if (!deleting && typedLen === currentPrompt.length) {
      delay = 1900;
    } else if (deleting && typedLen === 0) {
      delay = 300;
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
        setSceneIdx((i) => (i + 1) % HERO_PROMPTS.length);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [query, inputFocused, sceneIdx, typedLen, deleting]);

  const typedText = HERO_PROMPTS[sceneIdx].slice(0, typedLen);
  const totalIndexed = sources.reduce((acc, s) => acc + (s.tender_count || 0), 0);

  const drop = (e) => {
    e.preventDefault();
    depth.current = 0;
    const f = e.dataTransfer.files[0];
    if (!f) {
      setDrag(false);
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setDrag(false);
      setFile(f.name);
    }, 600);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalQ = query.trim() || HERO_PROMPTS[sceneIdx].replace(/\.\.\.$/, '');
    onSearch?.(finalQ);
  };

  return (
    <div className="section-main">
      <section className={'hero' + (drag ? ' dragging' : '')} aria-label="Présentation MARCH|IA">
        <div className="announcement">
          <span className="announcement-badge tabular-nums">
            {totalIndexed > 0
              ? `${totalIndexed.toLocaleString('fr-FR')}+ avis indexés`
              : '2 800+ avis actifs'}{' '}
            · {sources.length || 17} portails marocains
          </span>
          <button
            type="button"
            className="announcement-link"
            onClick={() => onNavigate?.('normal')}
          >
            Lancer le Scan Normal
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 5 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>

        <div
          className="stage"
          data-hero-drop-active={drag}
          onDragEnter={(e) => {
            e.preventDefault();
            if (e.dataTransfer.types.includes('Files')) {
              depth.current++;
              setDrag(true);
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (--depth.current <= 0) {
              depth.current = 0;
              setDrag(false);
            }
          }}
          onDrop={drop}
        >
          <button
            type="button"
            className={'emblem-centerpiece' + (color || drag ? ' lit' : '')}
            onClick={() => setColor((v) => !v)}
            aria-label="Basculer l'éclat du logo MARCH|IA"
          >
            <span className="emblem-aura" aria-hidden="true" />
            <MarchiaEmblem size={96} variant="auto" className="emblem-svg" />
          </button>

          <header className="hero-copy">
            <h1>Veille Marchés du Maroc</h1>
            <p className="hero-subtitle">
              PMMP, grands établissements publics et bailleurs — centralisés avec Assistant IA et Scan Normal.
            </p>
            <p className="mobile-capability">Pour les PME, BET &amp; intégrateurs</p>

            <form className="hero-search" onSubmit={handleSubmit}>
              <div className="hero-search-input-wrap">
                {!query && !inputFocused && (
                  <span className="hero-typewriter" aria-hidden="true">
                    <span className="hero-typewriter-text">{typedText}</span>
                    <span className="hero-cursor" />
                  </span>
                )}
                <input
                  type="text"
                  value={query}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Rechercher un marché public au Maroc"
                  placeholder={inputFocused ? 'Rechercher AO, BDC, acheteur ou secteur...' : ''}
                />
              </div>
              <button type="submit" className="hero-search-submit">
                Explorer
              </button>
            </form>

            <div className="actions">
              <button
                type="button"
                className="button primary"
                onClick={() => onNavigate?.('assistant')}
              >
                Assistant IA
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => onNavigate?.('ao')}
              >
                Appels d&apos;offres
              </button>
            </div>
          </header>

          <nav
            className="capabilities"
            aria-label="Capacités de la plateforme"
            onMouseLeave={() => setActive(-1)}
          >
            {capabilities.map(([title, description], i) => (
              <div
                key={title}
                className={
                  'capability' +
                  (active === i ? ' expanded' : '') +
                  (active !== -1 && active !== i ? ' muted' : '')
                }
                tabIndex={0}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(-1)}
                onClick={() => setActive(active === i ? -1 : i)}
              >
                <span className="title">{title}</span>
                <span className="description">{description}</span>
              </div>
            ))}
          </nav>

          <div className="drop-message" aria-live="polite">
            {loading ? 'Analyse en cours…' : 'Déposez un avis ou CPS pour analyser'}
          </div>
        </div>

        <div className="customers-marquee" aria-label="Institutions et portails couverts">
          <div className="customers-track">
            {[...logos, ...logos].map((logo, idx) => (
              <button
                key={`${logo.name}-${idx}`}
                type="button"
                className="customer-logo-btn"
                title={logo.name}
                onClick={() => onNavigate?.('ao')}
              >
                <img
                  alt={logo.name}
                  src={logo.src}
                  loading="lazy"
                  className={logo.invert ? 'logo-invert' : 'logo-color'}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {file && (
        <div className="modal-backdrop" onClick={() => setFile(null)}>
          <div
            className="file-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Fichier déposé"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="close"
              onClick={() => setFile(null)}
              aria-label="Fermer"
            >
              ×
            </button>
            <h2>{file}</h2>
            <p>
              Document prêt. Ouvrez l&apos;Assistant IA Marchia pour rechercher les marchés correspondants et vérifier les cautions.
            </p>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                const name = file;
                setFile(null);
                onSearch?.(`Analyse ou marchés liés au dossier : ${name}`);
              }}
            >
              Ouvrir dans l&apos;Assistant IA
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
