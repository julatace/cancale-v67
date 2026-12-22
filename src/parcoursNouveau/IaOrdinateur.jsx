// ════════════════════════════════════════════════════════════════════════════
//  LES FONCTIONS IA, DITES UNE FOIS (22 déc., parcours-inconnu — demande de Julien)
//  « L'extension IA marche que sur Chrome […] il faut bien dire que c'est pas sur le téléphone. »
//  Sur « Tout est prêt » de « Bien démarrer » (vu une fois), un nouveau client DÉCOUVRE les deux fonctions IA :
//  l'annonce complète depuis ses photos, les réponses aux acheteurs. L'IA est celle du navigateur (Chrome,
//  src/iaNavigateur.js : `apiModele`), sur l'appareil, sans clé.
//   · ici = un ordinateur dont le navigateur a l'API (Chrome) ⇒ les deux fonctions, AUCUNE phrase ;
//   · sinon (téléphone, Safari, Firefox…) ⇒ les fonctions quand même, et UNE phrase : « Ces fonctions marchent sur
//     ordinateur, avec Chrome. Pas sur téléphone. » ; au téléphone, « M'envoyer le lien pour l'ordinateur » COPIE
//     l'adresse de VRM (aucun e-mail ne part sans son geste).
//  Le détourage et la retouche des photos marchent PARTOUT : ils ne sont pas dans ce groupe (rien ne laisse croire
//  le contraire).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { apiModele } from '../iaNavigateur.js';

export const LIEN_ORDINATEUR = 'https://vrm.center';

// La règle : l'IA est-elle là, sur CET appareil ? (`w` remplaçable pour les audits.)
export function iaIci({ telephone = false, w = (typeof window !== 'undefined' ? window : null) } = {}) {
  return !telephone && !!apiModele(w);
}

export default function IaOrdinateur({ telephone = false }) {
  const ici = iaIci({ telephone });
  const [copie, setCopie] = React.useState(null);   // null rien fait · true copié · false pas pu
  const copier = async () => {
    try { await navigator.clipboard.writeText(LIEN_ORDINATEUR); setCopie(true); } catch (_) { setCopie(false); }
  };
  return (
    <Groupe titre={tr('iao.groupe')} attrs={{ 'data-ia-ordi': ici ? 'ici' : 'ailleurs' }}
      pied={ici ? null : <span data-ia-ordi-phrase="">{tr('iao.phrase')}</span>}>
      <Rangee titre={tr('iao.annonce')} attrs={{ 'data-ia-fonction': 'annonce' }}/>
      <Rangee titre={tr('iao.reponses')} attrs={{ 'data-ia-fonction': 'reponses' }}/>
      {telephone ? (
        <Rangee titre={copie === true ? tr('iao.copie') : copie === false ? LIEN_ORDINATEUR : tr('iao.lien')} fin={copie ? null : 'chevron'}
          onClick={copier} attrs={{ 'data-ia-ordi-lien': copie === true ? 'copie' : copie === false ? 'passu' : '', role: 'button', 'aria-live': 'polite' }}/>
      ) : null}
    </Groupe>
  );
}
