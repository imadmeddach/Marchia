import './style.css';

function AssistantIllustration({ onNavigate }) {
  return (
    <div className="mock-stage mock-assistant">
      <div className="mock-doc-back" aria-hidden="true">
        <div className="mock-doc-badge">M</div>
        <div className="mock-doc-title">Dossier CPS · BTP &amp; VRD</div>
        <div className="mock-doc-lines">
          <span style={{ width: '84%' }} />
          <span style={{ width: '68%' }} />
          <span style={{ width: '92%' }} />
          <span style={{ width: '54%' }} />
        </div>
      </div>

      <div className="mock-chat-front">
        <div className="mock-chat-top">
          <span className="mock-chat-select">Nouvelle analyse IA ▾</span>
          <span className="mock-chat-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>

        <div className="mock-chat-body">
          <div className="mock-avatar-mark">M|IA</div>
          <h3>Comment puis-je vous aider aujourd&apos;hui ?</h3>
          <div className="mock-chat-actions">
            <button type="button" onClick={() => onNavigate?.('assistant')}>
              <span className="dot-gold" />
              Quels AO BTP ouverts cette semaine à Casablanca-Settat ?
            </button>
            <button type="button" onClick={() => onNavigate?.('assistant')}>
              <span className="dot-gold" />
              Vérifier cautions provisoires &amp; estimations ADM / ONEE
            </button>
            <button type="button" onClick={() => onNavigate?.('bdc')}>
              <span className="dot-gold" />
              Lister les bons de commande informatiques à Rabat
            </button>
          </div>
          <div className="mock-chat-composer">
            <span className="mock-chip">@ 17 portails · Neon SQL</span>
            <span className="mock-placeholder">Posez une question sur un marché…</span>
            <span className="mock-send-pill">→</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NormalScanIllustration({ onNavigate }) {
  return (
    <div className="mock-stage mock-normal">
      <div className="mock-browser-bar">
        <span className="mock-brand-mono">MARCH|IA</span>
        <div className="mock-nav-pills">
          <span>AO</span>
          <span>BDC</span>
          <span className="active">Scan Normal</span>
          <span>PV</span>
        </div>
        <button
          type="button"
          className="mock-mini-cta"
          onClick={() => onNavigate?.('normal')}
        >
          Ouvrir
        </button>
      </div>

      <div className="mock-normal-body">
        <span className="mock-eyebrow">VEILLE MENSUELLE AUTOMATISÉE</span>
        <h4>Votre profil. Vos règles. Priorité IA.</h4>
        <p>
          Classez automatiquement les appels d&apos;offres et bons de commande du mois selon vos secteurs, régions et budgets.
        </p>
        <div className="mock-normal-btns">
          <button
            type="button"
            className="mock-btn-gold"
            onClick={() => onNavigate?.('normal')}
          >
            Lancer le Scan Normal
          </button>
          <button
            type="button"
            className="mock-btn-ghost"
            onClick={() => onNavigate?.('ai-settings')}
          >
            Paramètres IA
          </button>
        </div>
        <div className="mock-kpis tabular-nums">
          <div>
            <strong>2 800+</strong>
            <span>Avis actifs indexés</span>
          </div>
          <div>
            <strong>17</strong>
            <span>Portails marocains</span>
          </div>
          <div>
            <strong>&lt; 2s</strong>
            <span>Scoring AO + BDC</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BenchmarkIllustration({ onNavigate }) {
  return (
    <div className="mock-stage mock-benchmark">
      <div className="mock-bench-top">
        <span className="mock-brand-mono">MARCH|IA · PV &amp; DÉCRET</span>
        <div className="mock-bench-tabs">
          <span className="active">Repères P25–P75</span>
          <span>Décret 2-22-431</span>
          <span>Extraits PV</span>
        </div>
        <button
          type="button"
          className="mock-mini-cta"
          onClick={() => onNavigate?.('results')}
        >
          Consulter
        </button>
      </div>

      <div className="mock-bench-grid">
        <aside className="mock-bench-side" aria-hidden="true">
          <span className="side-head">Indicateurs</span>
          <span className="side-item active">Fourchette P25–P75</span>
          <span className="side-item">Prix de référence P</span>
          <span className="side-item">Offres concurrentes</span>
          <span className="side-item">Taux de rabais moyen</span>
          <span className="side-item">~340 natures BDC</span>
        </aside>

        <div className="mock-bench-main">
          <span className="mock-eyebrow">ANALYSE SECTORIELLE · DÉCRET N° 2-22-431</span>
          <h4>Calibration des offres sur les attributions réelles</h4>
          <div className="mock-p-bar">
            <div className="mock-p-track">
              <div className="mock-p-range" />
              <div className="mock-p-marker" title="Prix de référence P" />
            </div>
            <div className="mock-p-labels tabular-nums">
              <span>P25 · 1 120 000 DH</span>
              <span className="gold">P = (s + m) / 2 · 1 345 000 DH</span>
              <span>P75 · 1 590 000 DH</span>
            </div>
          </div>

          <div className="mock-bench-cards">
            <button
              type="button"
              className="mock-subcard"
              onClick={() => onNavigate?.('results')}
            >
              <strong>2 618+ PV d&apos;attribution</strong>
              <span>Enveloppes, rangs et offres avant/après correction.</span>
            </button>
            <button
              type="button"
              className="mock-subcard"
              onClick={() => onNavigate?.('bdc')}
            >
              <strong>20 436+ résultats BDC</strong>
              <span>Montants TTC, nombre de devis et attributaires.</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const showcases = [
  {
    id: 'assistant',
    heading: 'Interrogez les marchés avec une IA qui cite ses sources',
    highlight: "L'Assistant IA Marchia",
    description: 'analyse en temps réel les avis et dossiers indexés.',
    features: [
      'Requêtes SQL sourcées',
      'Extraction cautions & délais',
      'Multi-portails dédupliqués',
      'Réponses en français naturel',
    ],
    renderMock: (onNavigate) => <AssistantIllustration onNavigate={onNavigate} />,
  },
  {
    id: 'normal',
    heading: 'Priorisez tout le mois en un clic avec le Scan Normal',
    highlight: 'Le Scan Normal',
    description: 'balaie chaque mois tous les AO & BDC selon votre profil.',
    features: [
      'Scoring Haute / Moyenne / Veille',
      'Filtres secteurs & 12 régions',
      'Mots-clés inclus & exclus',
      'Horizons et délais minimum',
    ],
    renderMock: (onNavigate) => <NormalScanIllustration onNavigate={onNavigate} />,
  },
  {
    id: 'results',
    heading: 'Calibrez vos offres sur les PV et le Décret 2-22-431',
    highlight: "L'intelligence marché",
    description: "transforme les PV d'attribution en avantage compétitif.",
    features: [
      'Fourchettes P25–P75 scopées',
      'Calculateur Décret n° 2-22-431',
      'Historique des attributions',
      '~340 natures BDC indexées',
    ],
    renderMock: (onNavigate) => <BenchmarkIllustration onNavigate={onNavigate} />,
  },
];

function Showcase({ item, index, onNavigate }) {
  return (
    <article
      className={`showcase ${index === 1 ? 'reverse' : ''}`}
      aria-labelledby={`${item.id}-heading`}
    >
      <div className="heading-grid">
        <h2 id={`${item.id}-heading`}>{item.heading}</h2>
      </div>
      <div className="panel-grid">
        <div className="illustration">
          {item.renderMock(onNavigate)}
          <div className="image-fade" aria-hidden="true" />
        </div>
        <div className="details">
          <p>
            <span>{item.highlight}</span> {item.description}
          </p>
          <ul>
            <li className="feature-label">Fonctionnalités</li>
            {item.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

export default function App({ onNavigate }) {
  return (
    <div className="section-main">
      <section className="platform" aria-label="Fonctionnalités clés MARCH|IA">
        {showcases.map((item, index) => (
          <Showcase
            key={item.id}
            item={item}
            index={index}
            onNavigate={onNavigate}
          />
        ))}
      </section>
    </div>
  );
}
