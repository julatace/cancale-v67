// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES DE vrm.center/tarifs (refaites le 26 déc., Julien : « c'est ça que je veux… en noir avec le bleu »)
// ════════════════════════════════════════════════════════════════════════════
//  Les cartes communes (CartesOffres.jsx), puis « Ce que VRM fait pour toi » (CeQueVrmFait.jsx). Les montants viennent de la règle du serveur ;
//  aucun n'est écrit ici. `lien(offre)` : chaque geste est un vrai lien (`data-offre-cta`).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import CartesOffres from './CartesOffres.jsx';
import CeQueVrmFait from './CeQueVrmFait.jsx';
import { VersionsSite } from './VersionsSite.jsx';
import { LIMITES_OFFRES } from '../../api/_lib/plan-offres.js';
import { tr, localeCourante, ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/offresV3.js';
import en from '../i18n/langues/en/offresV3.js';
import es from '../i18n/langues/es/offresV3.js';
import it from '../i18n/langues/it/offresV3.js';
import de from '../i18n/langues/de/offresV3.js';

ajouterTextes({ fr, en, es, it, de });

// La ligne « Sans … » d'une offre se DÉDUIT de la règle du serveur (décision de Julien, 23 déc.) : un mot par droit à false, dans cet
// ordre ; aucun texte écrit à la main. Rien de false ⇒ pas de ligne.
export const DROITS_SANS = Object.freeze(['stock', 'numerosVrm', 'achatsRelies', 'filigrane', 'compta', 'crm']);
export function ligneSans(offre, limites = LIMITES_OFFRES) {
  const L = limites && limites[offre]; if (!L) return '';
  const mots = DROITS_SANS.filter((k) => L[k] === false).map((k) => tr('o3.sans.mot.' + k));
  if (!mots.length) return '';
  let liste = mots.join(', ');
  try { liste = new Intl.ListFormat(localeCourante(), { style: 'long', type: 'conjunction' }).format(mots); } catch { /* navigateur ancien : virgules */ }
  return tr('o3.sans.liste', { liste });
}

// Sur la carte : les deux versions du prix (Vinted, eBay), dites. Le site se choisit à l'écran de paiement (ChoixForfait).
function CarteOffre({ offre, nom }) {
  return <VersionsSite offre={offre} court nom={nom}/>;
}

export default function OffresV3({ lien, bientot = null, niveau = 1, avant = null, parrain = null }) {
  const sans = Object.keys(LIMITES_OFFRES).filter((o) => o !== 'gratuit' && o !== 'solo').map((o) => [o, ligneSans(o)]).filter(([, l]) => l);
  return (<>
    <CartesOffres lien={lien} bientot={bientot} niveau={niveau} avant={avant} parrain={parrain} versions={(cle, nom) => <CarteOffre offre={cle} nom={nom}/>}
      apres={sans.map(([o, l]) => <p key={o} className="co-sans" data-o3-sans={o}><b>{tr('offres.nomCourt.' + o)}</b> · {l}</p>)}/>
    <h2 className="vt-h2 vt-h2-centre">{tr('accueil.benef.titre')}</h2>
    <CeQueVrmFait/>
  </>);
}
