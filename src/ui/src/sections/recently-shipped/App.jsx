import { MarchiaEmblem, MarchiaLogo } from '../../components/MarchiaLogo';
import './style.css';

function Caption({ title, children, showLogo = false }) {
  return (
    <header className="caption">
      {showLogo ? (
        <div className="caption-logo">
          <MarchiaLogo variant="auto" />
        </div>
      ) : (
        <h3>{title}</h3>
      )}
      <p>{children}</p>
    </header>
  );
}

function DedupArt() {
  return (
    <svg
      className="graph-art"
      viewBox="0 0 640 560"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M-40 110 H310 V185 H-40"
        stroke="rgba(255,255,255,0.10)"
        strokeWidth="1.2"
      />
      <path
        d="M-40 245 H140 V305 H-40"
        stroke="rgba(255,255,255,0.09)"
        strokeWidth="1.2"
      />
      <path
        d="M-40 380 H185 V435 H-40"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1.2"
      />
      <path
        d="M275 435 L520 90 H575 L330 435 Z"
        stroke="rgba(250,204,21,0.28)"
        strokeWidth="1.2"
        fill="rgba(27,48,40,0.14)"
      />
      <circle cx="310" cy="148" r="5" fill="#FACC15" />
      <circle cx="140" cy="275" r="4" fill="#F4F4F2" fillOpacity="0.45" />
      <circle cx="302" cy="435" r="5" fill="#FACC15" />
    </svg>
  );
}

function Passport() {
  return (
    <div className="passport-art" aria-hidden="true">
      <div className="book-glow">
        <div className="rainbow" />
        <div className="ellipse">
          <div />
        </div>
      </div>
      <div className="book-crop">
        <div className="book">
          <div className="spine" />
          <div className="cover">
            <div className="cover-shine" />
            <div className="book-heading">
              <span>MARCH|IA</span>
              <div>
                <span>Loi 09-08</span>
                <span>Décret 2-22</span>
                <span>12 Régions</span>
                <span>75 Prov.</span>
              </div>
            </div>
            <div className="triangle" style={{ display: 'grid', placeItems: 'center' }}>
              <MarchiaEmblem size={44} variant="dark" />
            </div>
            <span className="issue">Maroc · 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Terminal() {
  return (
    <div className="terminal" aria-hidden="true">
      <p>
        <span>▲ </span>marchia sync --all
      </p>
      <p className="muted">Pipeline Horaire · Neon PostgreSQL</p>
      <ul>
        <li>PMMP AO &amp; BDC : indexés et normalisés</li>
        <li>EEPs (ONEE, ADM, Marsa, BAM, IAM) : 0 doublon</li>
        <li>Diffs rectificatifs &amp; alertes : prêts</li>
      </ul>
      <p>
        <span className="muted">Catalogue: </span>https://marchia.ma/ao
      </p>
    </div>
  );
}

export default function App({ onNavigate }) {
  return (
    <div className="section-main">
      <section id="recently-shipped" aria-labelledby="section-title">
        <h2 id="section-title">Déployé récemment</h2>
        <div className="cards">
          <button
            type="button"
            className="card eve"
            aria-label="Déduplication multi-portails MARCH|IA"
            onClick={() => onNavigate?.('ao')}
          >
            <div className="eve-background" aria-hidden="true">
              <DedupArt />
            </div>
            <div className="eve-fade" />
            <Caption showLogo>
              Moteur d&apos;agrégation unifié reliant PMMP, grands EEPs et bailleurs sans doublons.
            </Caption>
          </button>

          <button
            type="button"
            className="card passport"
            aria-label="Conformité Loi 09-08 et Décret 2-22-431"
            onClick={() => onNavigate?.('privacy')}
          >
            <Passport />
            <Caption title="Passeport Conformité">
              Protection Loi n° 09-08, consentement explicite et suppression libre-service.
            </Caption>
          </button>

          <button
            type="button"
            className="card containers"
            aria-label="Veille horaire et détection des rectificatifs"
            onClick={() => onNavigate?.('alerts')}
          >
            <Terminal />
            <Caption title="Sync &amp; Rectificatifs">
              Synchronisation horaire idempotente, suivi des reports et alertes temps réel.
            </Caption>
          </button>
        </div>
      </section>
    </div>
  );
}
