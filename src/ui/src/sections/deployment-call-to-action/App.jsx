import { useEffect, useRef, useState } from 'react';
import paths from './icons.json';
import './style.css';

function Icon({ index, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d={paths[index]}
      />
    </svg>
  );
}

export default function App({ onNavigate }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(
        "Analyse les appels d'offres BTP et IT ouverts cette semaine au Maroc sur Marchia et résume les cautions et dates limites."
      );
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      onNavigate?.('normal');
    }
  }

  const label = copied ? 'Prompt copié !' : "Copier le prompt d'analyse";

  return (
    <div className="section-main">
      <section className="deployment-section" aria-labelledby="deployment-title">
        <h2 id="deployment-title">Piloté par vous, ou votre agent IA</h2>
        <div className="actions">
          <button
            type="button"
            className="pill deploy"
            onClick={() => onNavigate?.('assistant')}
          >
            Ouvrir l&apos;Assistant IA
          </button>
          <button
            type="button"
            className="pill onboard"
            aria-label={label}
            onClick={copyPrompt}
          >
            <span className="button-content">
              <span className="agents" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span
                    className="agent"
                    key={index}
                    style={{ left: index * 16 }}
                  >
                    <Icon index={index} />
                  </span>
                ))}
              </span>
              <span className="label">
                <span className="reserve" aria-hidden="true">
                  Copier le prompt d&apos;analyse
                </span>
                <span className="reserve" aria-hidden="true">
                  Prompt copié !
                </span>
                <span className="label-text" key={label}>
                  {label}
                </span>
              </span>
              <span
                className={'copy-icons' + (copied ? ' copied' : '')}
                aria-hidden="true"
              >
                <span className="copy">
                  <Icon index={3} size={16} />
                </span>
                <span className="check">
                  <Icon index={4} size={16} />
                </span>
              </span>
            </span>
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? 'Prompt copié dans le presse-papiers' : ''}
          </span>
        </div>
      </section>
    </div>
  );
}
