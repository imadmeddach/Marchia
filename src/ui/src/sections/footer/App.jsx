import { MarchiaLogo } from '../../components/MarchiaLogo';
import data from './footer-data.json';
import './style.css';

function Icon({ index, className = '' }) {
  return (
    <span
      className={`icon ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: data.icons[index] }}
    />
  );
}

/** @param {{ onNavigate?: (view: any) => void; sources?: Array<any> }} props */
export default function App({ onNavigate, sources = [] }) {
  const sourceCount = sources.length || 17;

  return (
    <footer className="footer">
      <nav aria-label="Annuaire MARCH|IA">
        <div className="directory">
          {data.groups.map((group) => (
            <section className="link-group" key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.text}>
                    {link.href ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {link.text}
                        {link.badge && <span className="badge">{link.badge}</span>}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate?.(link.view)}
                      >
                        {link.text}
                        {link.badge && <span className="badge">{link.badge}</span>}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="brand-row">
          <button
            type="button"
            className="brand-btn"
            aria-label="MARCH|IA — Retour en haut"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <MarchiaLogo variant="dark" />
          </button>
          <span className="disclaimer">
            Agrégation non officielle à titre informatif. Vérifiez systématiquement les pièces officielles sur le portail source. © 2026 MARCH|IA
          </span>
        </div>
      </nav>

      <div className="bottom-row">
        <button
          type="button"
          className="status ready"
          onClick={() => onNavigate?.('ao')}
        >
          <span className="dot" />
          <span>
            {sourceCount} PORTAILS OPÉRATIONNELS · SYNC HORAIRE
          </span>
        </button>

        <div className="controls">
          <div className="theme-pill" aria-label="Mode sombre Obsidienne actif">
            <Icon index={0} />
            <span>Obsidienne · FR</span>
          </div>
          <div className="agent-container">
            <button
              type="button"
              className="agent"
              aria-label="Ouvrir l'Assistant IA"
              onClick={() => onNavigate?.('assistant')}
            >
              <Icon index={1} className="idle-icon" />
              <Icon index={2} className="hover-icon" />
            </button>
            <div className="tooltip" role="tooltip">
              Assistant IA
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
