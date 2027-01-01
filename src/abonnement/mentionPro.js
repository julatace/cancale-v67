// ════════════════════════════════════════════════════════════════════════════
//  LA MENTION DE L'OFFRE PRO — « Notre choix », puis « Le plus utilisé » QUAND C'EST VRAI (26 déc. 2026, demande de Julien)
// ════════════════════════════════════════════════════════════════════════════
//  « Le plus utilisé » sans abonnés serait une pratique trompeuse. Le SERVEUR mesure (api/_lib/plus-utilise.js : au moins 20
//  abonnements payants actifs, et Pro strictement en tête) et ne rend qu'un oui / non public (`mode=places-lancement`,
//  `proLePlusUtilise`), sans aucun nombre. Pas lu, erreur, autre chose que `true` ⇒ « Notre choix ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

export const mentionDe = (reponse) => (reponse && reponse.proLePlusUtilise === true ? 'utilise' : 'choix');
// (26 déc., contrôle des promesses) La même réponse dit si l'IA EN LIGNE répond aux clients (`iaEnLigne`, api/_lib/ia-ouverture.js
// `iaOuverteAuxClients`). Pas lu ⇒ `false` : les cartes disent alors ce qui marche sans elle (paliers, IA de Chrome).
export const etatDe = (reponse) => Object.freeze({ mention: mentionDe(reponse), iaEnLigne: !!(reponse && reponse.iaEnLigne === true),
  // (1er janv. 2027) `paiement` : true ouvert · false fermé · null pas su. Seul `true` laisse dire « 3 jours gratuits » et « Essayer … ».
  paiement: reponse && typeof reponse.paiementOuvert === 'boolean' ? reponse.paiementOuvert : null });
export const paiementOuvertLu = () => su.paiement === true;   // pour une phrase hors composant ; la page appelle `useEtatOffres` pour se redessiner
const INCONNU = etatDe(null);
let lecture = null, su = INCONNU;
function lire() {
  if (!lecture) lecture = fetch('/api/compte?mode=places-lancement', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null)).then((j) => { su = etatDe(j); return su; }).catch(() => { lecture = null; return INCONNU; });
  return lecture;
}
export function useEtatOffres() {
  const [e, setE] = React.useState(su);
  React.useEffect(() => { let vivant = true; lire().then((v) => { if (vivant) setE(v); }); return () => { vivant = false; }; }, []);
  return e;
}
export const useMentionPro = () => useEtatOffres().mention;
