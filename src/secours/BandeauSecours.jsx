// ═══════════════════════════════════════════════════════════════════════════
// LE MODE SECOURS — le dessin (22 déc., lot lancement-secours ; la règle : src/secours/regle.js)
// ═══════════════════════════════════════════════════════════════════════════
// Quand Vinted bloque ou casse l'extension, l'app le DIT, une fois, en une phrase, et passe en lecture claire :
//   · la pastille flottante v4 (src/natif/PastilleEtat.jsx — rien ne bouge dans la page, Julien : « fais des vrais pop-up ») ;
//   · une phrase courte (≤ 5 mots), le « Pourquoi ? » au toucher (« Lecture seule… » + la raison, sans jargon) ;
//   · UN geste, seulement quand il est au vendeur : « Ouvrir Vinted » (vérification, session) — un simple lien vers vinted.fr.
//     ⚠️ Jamais de contournement : rien n'est relancé, aucun contrôle n'est passé à sa place (arrêt au captcha, CLAUDE.md §3).
// Les boutons d'action se sont déjà éteints d'eux-mêmes (la porte `peutAgir`, avec leur raison) : ce dessin ne coupe rien.
// La pastille part seule quand l'état vieillit (30 min pour un arrêt) : « ça reprend seul ».
// ⚠️ (24 déc., capture de Julien : « Vinted a changé une page » posée sur « Dernières ventes ») Un écart de LECTURE de la vigie
// (rien à faire de son côté) ne flotte JAMAIS par-dessus le contenu : `vigie: false`. Il est dit à sa place, une fois, avec son
// effet (« Tes ventes et achats Vinted ne se lisent plus depuis le … ») — src/secours/vigieLecture.js, src/AlerteFormeVinted.jsx.
// Les faits viennent de la porte (`useFaitsAgir` : les lignes `ext_appareil_*` déjà lues par `SourceAgir`) — aucune lecture ici.
import React from 'react';
import { PastilleEtat } from '../natif/PastilleEtat.jsx';
import { useFaitsAgir } from '../agir/porte.js';
import { tr } from '../i18n/index.js';
import { etatSecours, texteSecours } from './regle.js';

export const ADRESSE_VINTED = 'https://www.vinted.fr/';

export function BandeauSecours({ icone = null }) {
  const faits = useFaitsAgir();
  // Le temps avance : un arrêt vieillit sans qu'aucune relecture n'arrive (la pastille doit partir seule).
  const [, setTic] = React.useState(0);
  React.useEffect(() => { const t = setInterval(() => setTic((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const etat = etatSecours({ rows: faits ? faits.appareils : undefined, maintenant: Date.now(), vigie: false });
  const t = texteSecours(etat);
  if (!etat || !t) return null;
  const action = t.geste === 'ouvrir-vinted'
    ? { libelle: tr('secours.ouvrirVinted'), onClick: () => { try { window.open(ADRESSE_VINTED, '_blank', 'noopener'); } catch (_) {} }, attrs: { 'data-secours-geste': 'ouvrir-vinted' } }
    : null;
  return (
    <PastilleEtat icone={icone} texte={tr(t.cle)} detail={tr('secours.lecture') + ' ' + tr(t.pourquoi)}
      action={action} role="status"
      attrs={{ 'data-secours': etat.code, 'data-secours-sorte': etat.sorte || undefined }}/>
  );
}
export default BandeauSecours;
