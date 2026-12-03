// ═══════════════════════════════════════════════════════════════════════════
// PARLER À LA LOUPE (11 nov.) — ce qui s'affiche pendant la dictée.
// ═══════════════════════════════════════════════════════════════════════════
// `useEtatVoix(canal)` : { ecoute, direct, erreur, parle } du moteur (src/dicteeNavigateur.js).
// `LigneVoix` : la ligne de la loupe — l'ONDE et « Je t’écoute… », puis ce qui est
// entendu EN DIRECT, ou la phrase de l'erreur (micro refusé : que faire). Le
// « Pourquoi ? » dit que la voix est reconnue par le navigateur, pas par VRM.
// (1er déc., recherche vocale parfaite) Tous les textes par tr() (5 langues) ;
// `OndeVoix` : cinq barres qui respirent pendant l'écoute (src/styles-recherche.css, fin), plus amples
// quand le navigateur entend une voix ; `phraseVoix(code)` : la phrase traduite.
import React from 'react';
import { etatVoix, ecouterEtatVoix, VOIX, voixDisponible } from '../dicteeNavigateur.js';
import { tr, langueCourante, localeCourante, abonnerLangue } from '../i18n/index.js';
import { VOIX_LANGUE } from '../rechercheVocale.js';

// (1er déc.) La voix écoute (`VOIX.lang`, « en-GB ») et lit les nombres (`VOIX_LANGUE`, « en ») dans la langue de
// l'app ; appelé à chaque changement de langue et juste avant chaque écoute.
export function alignerLangueVoix() {
  try { VOIX.lang = localeCourante() || 'fr-FR'; VOIX_LANGUE.l = langueCourante() || 'fr'; } catch (_) {}
}
alignerLangueVoix();
try { abonnerLangue(alignerLangueVoix); } catch (_) {}

export function useEtatVoix(canal) {
  const [, rafraichir] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => ecouterEtatVoix((c) => { if (c === canal) rafraichir(); }), [canal]);
  return etatVoix(canal);
}

// Le code d'erreur du moteur ⇒ la clé de sa phrase (src/i18n/langues/*/rechercheVoix.js).
const CLES_ERREUR = { refus: 'refus', service: 'service', langue: 'langue', 'aucun-son': 'aucunSon', reseau: 'reseau', materiel: 'materiel', autre: 'autre' };
export const phraseVoix = (code) => tr('voix.erreur.' + (CLES_ERREUR[code] || 'autre'));

export function OndeVoix({ parle = false }) {
  return <span className="vrm-voix-onde" data-voix-onde={parle ? 'parle' : 'attend'} aria-hidden="true"><i/><i/><i/><i/><i/></span>;
}

// `Pourquoi` est celui de l'app (passé par la coque : il vit dans App.jsx).
export function LigneVoix({ canal = 'loupe', Pourquoi, vide = false, mobile = false, couleur }) {
  const e = useEtatVoix(canal);
  if (!voixDisponible()) return null;
  const pq = Pourquoi ? <Pourquoi titre={tr('voix.pourquoiTitre')}>{tr('voix.pourquoi')}</Pourquoi> : null;
  const style = couleur ? { color: couleur } : undefined;
  if (e.ecoute) {
    return <div className="vrm-voix-ligne vrm-voix-ligne-ecoute" data-voix-ecoute="1" data-voix-direct={e.direct || ''} data-voix-parle={e.parle ? '1' : '0'} role="status" aria-live="polite" style={style}>
      <OndeVoix parle={e.parle || !!e.direct}/>
      <span>{e.direct ? <>{tr('voix.entends')} « <strong data-voix-entendu="">{e.direct}</strong> »</> : <><strong data-voix-jecoute="">{tr('voix.ecoute')}</strong> {tr('voix.ecouteAide')}</>}</span>{pq}
    </div>;
  }
  const code = e.erreur || (VOIX.refus ? (VOIX.raison || 'refus') : null);
  if (code) return <div className="vrm-voix-ligne" data-voix-erreur={code} role="status" style={style}><span>{phraseVoix(code)}</span>{pq}</div>;
  if (!vide) return null;
  return <div className="vrm-voix-ligne" data-voix-aide="" style={style}><span>{mobile ? tr('voix.aideMobile') : tr('voix.aide')}</span>{pq}</div>;
}
