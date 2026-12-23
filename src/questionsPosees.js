// ── src/questionsPosees.js — UNE QUESTION RÉPONDUE NE REVIENT JAMAIS D'ELLE-MÊME (23 déc. 2026) ─────────────────────────────
// Julien : « des messages répétitifs de merde comme j'ai avec ma micro-entreprise, c'est pas normal » ; « avec le compte pro,
// c'est une fois, pas tout le temps ». LA règle, la même pour tout ce qui s'ouvre ou s'affiche de soi-même (feuille, carte,
// rappel) et attend un geste :
//   · elle s'affiche UNE SEULE FOIS par sujet (le sujet est dans l'identifiant : `comptePro:vinted:123`, `relierEmails:456`…),
//     quelle que soit la réponse (oui, non, relier, plus tard, la croix) — aucun délai de retour, nulle part ;
//   · seule une situation NOUVELLE la rouvre : un autre sujet (un AUTRE compte, un autre mois), jamais le même ;
//   · la réponse est rangée dans un réglage SYNCHRONISÉ (`vrm_questions_posees`, SYNC_KEYS de src/App.jsx : la ligne `main`),
//     jamais le seul stockage de l'appareil : elle survit à une déconnexion, à un stockage vidé et à un autre appareil ;
//   · le geste reste joignable à la main (Paramètres) : ce registre ne ferme que l'ouverture AUTOMATIQUE.
// Module PUR (le stockage est passé par l'appelant : `questionPosee` / `noterQuestion` de src/App.jsx).
// Exécuté par scripts/audit-questions-posees.cjs ; joué dans l'app par scripts/bancs/questions-posees.cjs.

export const CLE_QUESTIONS = 'vrm_questions_posees';
export const REPONSES = Object.freeze(['oui', 'non', 'relier', 'plusTard', 'croix', 'vu', 'saisir']);
const MAX = 400;   // les plus anciennes au-delà : un sujet si vieux ne se repose plus de toute façon (comptes, mois)
const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const idValide = (id) => typeof id === 'string' && /^[a-zA-Z][a-zA-Z0-9]*:.{1,160}$/.test(id);

export function lireQuestions(brut) {
  const q = {};
  if (objet(brut) && objet(brut.q)) for (const [k, v] of Object.entries(brut.q)) {
    if (!idValide(k) || !objet(v)) continue;
    const at = Number(v.at);
    q[k] = { r: REPONSES.includes(v.r) ? v.r : 'vu', at: Number.isFinite(at) ? at : 0 };
  }
  return { v: 1, q };
}

// Déjà posée (répondue) ? « Pas su » (registre illisible) ne vaut pas « jamais posée » : c'est à l'appelant de ne rien
// montrer tant que le registre n'est pas lu (`undefined`).
export function estPosee(registre, id) { return !!(idValide(id) && lireQuestions(registre).q[id]); }

// SA réponse : la PREMIÈRE est gardée (une réponse ne se « rafraîchit » pas, aucun compte à rebours).
export function noterPosee(registre, id, reponse = 'vu', maintenant = Date.now()) {
  const r = lireQuestions(registre);
  if (!idValide(id) || r.q[id]) return r;
  r.q[id] = { r: REPONSES.includes(reponse) ? reponse : 'vu', at: maintenant };
  const cles = Object.keys(r.q);
  if (cles.length > MAX) for (const k of cles.sort((a, b) => r.q[a].at - r.q[b].at).slice(0, cles.length - MAX)) delete r.q[k];
  return r;
}

// Deux copies (l'appareil, le nuage) : l'union — rien de ce qui a été répondu ne se perd.
export function unirQuestions(a, b) {
  const x = lireQuestions(a), y = lireQuestions(b);
  const q = { ...y.q, ...x.q };
  for (const k of Object.keys(y.q)) if (x.q[k] && y.q[k].at && (!x.q[k].at || y.q[k].at < x.q[k].at)) q[k] = y.q[k];
  return { v: 1, q };
}
