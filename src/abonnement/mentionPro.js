// ════════════════════════════════════════════════════════════════════════════
//  LA MENTION DE L'OFFRE PRO — « Notre choix », puis « Le plus utilisé » QUAND C'EST VRAI (26 déc. 2026, demande de Julien)
// ════════════════════════════════════════════════════════════════════════════
//  « Le plus utilisé » sans abonnés serait une pratique trompeuse. Le SERVEUR mesure (api/_lib/plus-utilise.js : au moins 20
//  abonnements payants actifs, et Pro strictement en tête) et ne rend qu'un oui / non public (`mode=places-lancement`,
//  `proLePlusUtilise`), sans aucun nombre. Pas lu, erreur, autre chose que `true` ⇒ « Notre choix ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

export const mentionDe = (reponse) => (reponse && reponse.proLePlusUtilise === true ? 'utilise' : 'choix');
let lecture = null;
function lire() {
  if (!lecture) lecture = fetch('/api/compte?mode=places-lancement', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null)).then(mentionDe).catch(() => { lecture = null; return 'choix'; });
  return lecture;
}
export function useMentionPro() {
  const [m, setM] = React.useState('choix');
  React.useEffect(() => { let vivant = true; lire().then((v) => { if (vivant) setM(v); }); return () => { vivant = false; }; }, []);
  return m;
}
