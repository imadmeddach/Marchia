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

const ASK_PROMPT =
  "Explique-moi ce qu'est MARCH|IA (marchia-web.aiberg-startup.workers.dev) et comment la plateforme aide les entreprises marocaines à trouver et gagner des marchés publics (PMMP, ONEE, ADM, Marsa Maroc, bailleurs).";

export default function App({ onNavigate }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function askFavoriteAi() {
    try {
      await navigator.clipboard.writeText(ASK_PROMPT);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback to opening ChatGPT with prefilled prompt
    }
    window.open(
      `https://chatgpt.com/?q=${encodeURIComponent(ASK_PROMPT)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  const label = copied ? 'Prompt copié · Ouvert !' : 'Demander à ChatGPT / Claude';

  return (
    <div className="section-main">
      <section className="deployment-section" aria-labelledby="deployment-title">
        <h2 id="deployment-title">
          Demandez à votre IA préférée à propos de MARCH|IA
        </h2>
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
            onClick={askFavoriteAi}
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
                  Demander à ChatGPT / Claude
                </span>
                <span className="reserve" aria-hidden="true">
                  Prompt copié · Ouvert !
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
            {copied ? 'Prompt copié et ouvert dans votre IA' : ''}
          </span>
        </div>
      </section>
    </div>
  );
}
