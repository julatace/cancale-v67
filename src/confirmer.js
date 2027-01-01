// ── src/confirmer.js — LA CONFIRMATION DE VRM, POUR UN MORCEAU QUI NE CONNAÎT PAS L'APP (31 déc. 2026) ─────────────────
// Revue du 31 déc. : quitter ou fermer un groupe ouvrait la boîte grise du navigateur. La coque pose ici SA feuille (`askConfirm`,
// src/App.jsx) ; un morceau chargé à part (communauté, parrainage, affiliation) l'appelle sans importer l'app. Même geste, même
// prudence : rien ne part sans un « oui », fermer vaut « non ». Coque absente (page à part) ⇒ la boîte du navigateur, jamais un oui muet.
let porte = null;
export function poserConfirmation(f) { porte = typeof f === 'function' ? f : null; }
// « Quitter « X » ? Tu ne verras plus rien. » ⇒ le titre (la question), puis ce que ça change. Une question à la fin (« … Continuer ? ») ⇒
// la phrase d'avant est le titre. Pur.
export function couperQuestion(texte) {
  const t = String(texte || '').trim();
  const debut = /^([\s\S]*?\?)\s+(\S[\s\S]*)$/.exec(t);
  if (debut) return { title: debut[1], desc: debut[2] };
  const fin = /^([\s\S]*[.!])\s+(\S[^.!]*\?)$/.exec(t);
  return fin ? { title: fin[2], desc: fin[1] } : { title: t, desc: '' };
}
export async function confirmer(texte, { ok = '', danger = false } = {}) {
  if (!porte) return typeof window !== 'undefined' && window.confirm(String(texte || ''));   // eslint-disable-line no-alert
  return (await porte({ ...couperQuestion(texte), ...(ok ? { ok } : {}), ...(danger ? { danger: true } : {}) })) === true;
}
