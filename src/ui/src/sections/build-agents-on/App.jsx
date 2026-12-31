import './style.css';

const showcases = [
  {
    id: 'assistant',
    targetView: 'assistant',
    heading: 'Interrogez les marchés avec une IA qui cite ses sources',
    highlight: "L'Assistant IA Marchia",
    description: 'analyse en temps réel les avis et dossiers indexés.',
    image: '/images/showcase-ai.jpg',
    alt: "Assistant IA Marchia connecté aux chantiers BTP, grues et dossiers d'appels d'offres",
    features: [
      'Requêtes SQL sourcées',
      'Extraction cautions & délais',
      'Multi-portails dédupliqués',
      'Réponses en français naturel',
    ],
  },
  {
    id: 'normal',
    targetView: 'normal',
    heading: 'Priorisez tout le mois en un clic avec le Scan Normal',
    highlight: 'Le Scan Normal',
    description: 'balaie chaque mois tous les AO & BDC selon votre profil.',
    image: '/images/showcase-normal.jpg',
    alt: 'Radar multi-portails Marchia surveillant ports, énergie et infrastructures marocaines',
    features: [
      'Scoring Haute / Moyenne / Veille',
      'Filtres secteurs & 12 régions',
      'Mots-clés inclus & exclus',
      'Horizons et délais minimum',
    ],
  },
  {
    id: 'results',
    targetView: 'results',
    heading: 'Calibrez vos offres sur les PV et le Décret 2-22-431',
    highlight: "L'intelligence marché",
    description: "transforme les PV d'attribution en avantage compétitif.",
    image: '/images/showcase-decree.jpg',
    alt: 'Calibration de prix P25–P75 et Décret 2-22-431 sur ouvrages routiers et dossiers publics',
    features: [
      'Fourchettes P25–P75 scopées',
      'Calculateur Décret n° 2-22-431',
      'Historique des attributions',
      '~340 natures BDC indexées',
    ],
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
        <button
          type="button"
          className="illustration p-0 block text-left group"
          onClick={() => onNavigate?.(item.targetView)}
          aria-label={`Ouvrir ${item.highlight}`}
        >
          <img
            src={item.image}
            alt={item.alt}
            loading="lazy"
            className="w-full h-full object-cover block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        </button>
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

/** @param {{ onNavigate?: (view: any) => void }} props */
export default function App({ onNavigate }) {
  return (
    <div className="section-main">
      <section className="platform" aria-label="Fonctionnalités clés MARCH|IA">
        {showcases.map((item, i) => (
          <Showcase
            key={item.id}
            item={item}
            index={i}
            onNavigate={onNavigate}
          />
        ))}
      </section>
    </div>
  );
}
