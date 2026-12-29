// ═══════════════════════════════════════════════════════════════════════════
// L'ÉCRAN STOCK FERMÉ (23 déc. 2026, lot essentiel-leger ; règle : ./stockOffre.js)
// ═══════════════════════════════════════════════════════════════════════════
// À 9,99 € et au Gratuit : les vrais composants du Stock ne sont PAS montés (aucune lecture, aucun N°, aucune case) ; à leur
// place un FAUX gabarit (des cases vides, jamais un vrai numéro), flouté, `inert`, `aria-hidden`, puis la carte de l'offre
// (`ProposerOffre` raison « stock » : prix du catalogue, bouton vers Abonnement). Même mécanisme qu'`EcranCalculsFerme`.
// `useStockOuvert` : 'oui' · 'non' · 'attente' (lecture du serveur en cours : rien n'est montré).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { stockDansOffreApp, OFFRE_CIBLE_STOCK } from './stockOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { ProposerOffre } from './ProposerOffre.jsx';
import { cleNomOffre } from './offresInclus.js';
import { tr } from '../i18n/index.js';

// La lecture du serveur peut ne jamais être publiée (réseau, serveur muet : l'app garde « pas su ») : passé ATTENTE_MAX_MS
// sans réponse, « pas su » ⇒ ouvert, comme avant (stockOffre.js).
export const ATTENTE_MAX_MS = 6000;
export function useStockOuvert() {
  // (29 déc., revue compte) L'état dérivé seul (un mot) : une publication qui ne le change pas ne redessine rien.
  const [e, setEt] = React.useState(() => stockDansOffreApp(abonnementPublie()).etat);
  const [trop, setTrop] = React.useState(false);
  React.useEffect(() => suivreAbonnement((x) => setEt(stockDansOffreApp(x).etat)), []);
  React.useEffect(() => { const t = setTimeout(() => setTrop(true), ATTENTE_MAX_MS); return () => clearTimeout(t); }, []);
  return e === 'attente' && trop ? 'oui' : e;
}

const CASES = 24;
// (24 déc., audit-stockage-sur D) Chaque case du gabarit est nommée par sa place (rangée · colonne de 6) : une identité fixe, pas l'index.
const CASES_GABARIT = Object.freeze(Array.from({ length: CASES }, (_, n) => `r${Math.floor(n / 6) + 1}c${(n % 6) + 1}`));
export function EcranStockFerme({ ecran = 'garage' }) {
  const nom = tr(cleNomOffre(OFFRE_CIBLE_STOCK));
  return (
    <section className="vrm-stock-ferme n-page" data-stock-ferme={ecran} style={{ padding: '24px 16px', maxWidth: 760, margin: '0 auto' }}>
      {/* Sous 1024 px la barre de l'écran dit déjà « Stock » : le titre reste pour les lecteurs d'écran seulement (jamais deux fois). */}
      <style>{'@media (max-width: 1023px){.vrm-stock-ferme-titre{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}'}</style>
      <h1 className="vrm-stock-ferme-titre" style={{ fontSize: 24, lineHeight: 1.2, margin: "0 0 6px", color: "var(--n-texte, inherit)" }}>{tr('stockFerme.titre')}</h1>
      <p style={{ margin: '0 0 18px', color: 'var(--n-texte-2, inherit)' }}>{tr('stockFerme.phrase', { nom })}</p>
      <div aria-hidden="true" inert="" data-stock-gabarit="" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', gap: 8, marginBottom: 20, filter: 'blur(5px)', opacity: 0.6, userSelect: 'none', WebkitUserSelect: 'none', pointerEvents: 'none' }}>
        {CASES_GABARIT.map((place) => (
          <div key={place} style={{ height: 52, borderRadius: 10, background: 'var(--n-carte, rgba(127,127,127,.14))', border: '1px solid rgba(127,127,127,.18)' }}/>
        ))}
      </div>
      <ProposerOffre raison="stock" seule attrs={{ 'data-stock-ferme-offre': OFFRE_CIBLE_STOCK }}/>
    </section>
  );
}
