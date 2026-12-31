import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { MarchiaLogo } from '../../components/MarchiaLogo';
import { useTheme } from '../../theme';
import './style.css';

const menus = {
  plateforme: [
    [
      'Découverte & Veille',
      ["Appels d'offres", 'ao'],
      ['Bons de commande (BDC)', 'bdc'],
      ['Résultats & PV', 'results'],
      ['Alertes temps réel', 'alerts'],
      ['Mes suivis', 'saved'],
    ],
    [
      'Intelligence IA',
      ['Assistant IA Marchia', 'assistant'],
      ['Scan Normal (Mensuel)', 'normal'],
      ['Paramètres IA', 'ai-settings'],
    ],
    [
      'Conformité & Compte',
      ['Mon compte entreprise', 'auth'],
      ['Confidentialité (Loi 09-08)', 'privacy'],
      ['Suppression de compte', 'delete-account'],
    ],
  ],
  sources: [
    [
      'Portails Centraux',
      ['PMMP — Appels d’offres', 'ao'],
      ['PMMP — BDC & Résultats', 'bdc'],
      ['MEF & AMMPS', 'ao'],
    ],
    [
      'Grands EEPs',
      ['ONEE (Élec. & Eau)', 'ao'],
      ['Autoroutes du Maroc (ADM)', 'ao'],
      ['Marsa Maroc', 'ao'],
      ['Bank Al-Maghrib', 'ao'],
      ['ONCF · RAM · TMSA', 'ao'],
    ],
    [
      'Bailleurs & Territoire',
      ['Banque Mondiale (Maroc)', 'ao'],
      ['BERD · BAD · UNGM', 'ao'],
      ['12 Régions · 75 Provinces', 'ao'],
    ],
  ],
};

function Chevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="m12.06 6.75-.53.53-2.82 2.82a1 1 0 0 1-1.42 0L4.47 7.28l-.53-.53L5 5.69l.53.53L8 8.69l2.47-2.47.53-.53z"
      />
    </svg>
  );
}

function Columns({ type, onSelect }) {
  return (
    <div className="columns">
      {menus[type].map(([title, ...items]) => (
        <section className="column" key={title}>
          <div className="column-title">{title}</div>
          <ul aria-label={title}>
            {items.map(([label, view]) => (
              <li key={label}>
                <button
                  type="button"
                  className="column-link"
                  onClick={() => onSelect(view)}
                >
                  <span>{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const actions = [
  ['Assistant IA', 'assistant', false],
  ['Connexion', 'auth', false],
  ['Explorer les avis', 'ao', true],
];

export default function App({ onNavigate }) {
  const [theme, , toggleTheme] = useTheme();
  const [open, setOpen] = useState(null);
  const [mobile, setMobile] = useState(false);
  const timer = useRef(null);
  const header = useRef(null);
  const pendingFocus = useRef(null);

  const navigate = (view) => {
    setOpen(null);
    setMobile(false);
    onNavigate?.(view);
  };

  useEffect(() => {
    if (open && pendingFocus.current === open) {
      document.querySelector(`#nav-panel-${open} button`)?.focus();
      pendingFocus.current = null;
    }
  }, [open]);

  function cancel() {
    clearTimeout(timer.current);
  }

  function enter(type) {
    cancel();
    timer.current = setTimeout(() => {
      setOpen(type);
    }, open ? 0 : 100);
  }

  function leave() {
    cancel();
    timer.current = setTimeout(() => setOpen(null), 200);
  }

  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        cancel();
        setOpen(null);
        setMobile(false);
      }
    }
    function outside(e) {
      if (header.current && !header.current.contains(e.target)) {
        setOpen(null);
      }
    }
    function resize() {
      if (window.innerWidth > 880) setMobile(false);
    }
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', resize);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobile]);

  function keyboard(e, type) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cancel();
      pendingFocus.current = type;
      setOpen(type);
      requestAnimationFrame(() =>
        document.querySelector(`#nav-panel-${type} button`)?.focus()
      );
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = type === 'plateforme' ? 'sources' : 'plateforme';
      document.querySelector(`[data-nav-id="${next}"]`)?.focus();
    }
  }

  return (
    <header id="reconstructed-header" ref={header}>
      <div className="bar">
        <button
          type="button"
          className="logo"
          aria-label="MARCH|IA — Haut de page"
          onClick={() => {
            setOpen(null);
            setMobile(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <MarchiaLogo variant="auto" compact markOnly />
        </button>

        <nav aria-label="Navigation principale">
          {['plateforme', 'sources'].map((type) => (
            <React.Fragment key={type}>
              <button
                type="button"
                className={'trigger ' + (open === type ? 'active' : '')}
                data-nav-id={type}
                aria-expanded={open === type}
                aria-controls={'nav-panel-' + type}
                onMouseEnter={() => enter(type)}
                onMouseLeave={leave}
                onClick={() => {
                  cancel();
                  setOpen(open === type ? null : type);
                }}
                onKeyDown={(e) => keyboard(e, type)}
              >
                {type === 'plateforme' ? 'Plateforme' : 'Sources'}
                <span className={open === type ? 'rotated' : ''}>
                  <Chevron />
                </span>
              </button>
              <div
                id={'nav-panel-' + type}
                className="panel"
                hidden={open !== type}
                onMouseEnter={cancel}
                onMouseLeave={leave}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setOpen(null);
                    document.querySelector(`[data-nav-id="${type}"]`)?.focus();
                  }
                }}
              >
                <Columns type={type} onSelect={navigate} />
              </div>
            </React.Fragment>
          ))}

          <button
            type="button"
            className="nav-link"
            onMouseEnter={() => {
              cancel();
              setOpen(null);
            }}
            onClick={() => navigate('normal')}
          >
            Scan Normal
          </button>
          <button
            type="button"
            className="nav-link"
            onMouseEnter={() => {
              cancel();
              setOpen(null);
            }}
            onClick={() => navigate('results')}
          >
            Résultats &amp; PV
          </button>
        </nav>

        <div className="actions">
          <button
            type="button"
            className="action theme-switch-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {actions.map(([label, view, isPrimary]) => (
            <button
              key={label}
              type="button"
              className={'action ' + (isPrimary ? 'primary' : '')}
              onClick={() => navigate(view)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={'mobile-toggle ' + (mobile ? 'close' : '')}
          aria-label={mobile ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobile}
          onClick={() => {
            setMobile(!mobile);
            setOpen(null);
          }}
        >
          <span />
          <span />
        </button>
      </div>

      {mobile && (
        <div className="mobile-menu" role="dialog" aria-label="Menu de navigation">
          <div className="mobile-links">
            {['plateforme', 'sources'].map((type) => (
              <details key={type}>
                <summary>
                  {type === 'plateforme' ? 'Plateforme' : 'Sources'}
                  <Chevron />
                </summary>
                <Columns type={type} onSelect={navigate} />
              </details>
            ))}
            <button
              type="button"
              className="mobile-direct-link"
              onClick={() => navigate('normal')}
            >
              Scan Normal
            </button>
            <button
              type="button"
              className="mobile-direct-link"
              onClick={() => navigate('results')}
            >
              Résultats &amp; PV
            </button>
          </div>
          <div className="mobile-actions">
            <button
              type="button"
              className="action"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            </button>
            {actions.map(([label, view, isPrimary]) => (
              <button
                key={label}
                type="button"
                className={'action ' + (isPrimary ? 'primary' : '')}
                onClick={() => navigate(view)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
