// ═══════════════════════════════════════════════════════════════════════════
// LA BASE RÉPOND-ELLE ? — une seule vérité, lisible partout (12 déc., lot « pannes »)
// ═══════════════════════════════════════════════════════════════════════════
// La coque (`AppCoeur`, src/App.jsx) pose l'état à chaque lecture de la liste des
// comptes : `true` = la base n'a pas répondu (pas su), `false` = elle a répondu.
// Une ligne qui n'a pas reçu `baseKO` en prop (« Tout va bien », src/aujourdhui/
// AlertesGroupees.jsx) le lit ici : « rien à régler » ne se dit QUE si on a pu
// regarder (§5 « pas su ne vaut pas oui »).
// Et la relance (`relancePanne`) : tant que la base ne répond pas, on la relit
// seul — 10 s, puis 20, 40, jusqu'à 60 s, au retour du réseau et au premier plan —
// pour que le bandeau « Je n'arrive pas à joindre tes données » parte de lui-même
// quand elle revient (avant : il restait jusqu'au rechargement, comptes vides).
import React from 'react';

let ko = false;
const abonnes = new Set();
export const EVT_BASE_REVENUE = 'vrm:base-revenue';
export function poserBaseKO(v) {
  const n = !!v; if (n === ko) return;
  ko = n; for (const f of abonnes) { try { f(); } catch (_) {} }
  // Revenue : ceux qui attendent la base (le chargement du nuage, en attente de son prochain essai) relisent tout de suite.
  if (!n) { try { window.dispatchEvent(new Event(EVT_BASE_REVENUE)); } catch (_) {} }
}
export const baseKOActuel = () => ko;

// ── LA CAUSE DE LA PANNE (17 déc., etats-erreur — audit F7) ──────────────────────────────────────────────
// « Vérifie ta connexion, puis recharge » était dit pour TOUT refus : faux sur un 429 (recharger aggrave) et sur un quota
// dépassé (ni le réseau ni un rechargement n'y peuvent rien, incident réel de 5,7 Go, §4.4). La lecture des comptes note
// ici le statut de son dernier refus ; `BaseInjoignable` (src/App.jsx) choisit sa phrase dessus. Rien n'est écrit en base.
//   · 'trop'    : 429 — `reprise` = l'heure où ça reprend (Retry-After, sinon dans une minute) ;
//   · 'quota'   : 402 / `exceed_*_quota` — le quota du projet est atteint ;
//   · 'serveur' : tout autre refus, ou la base muette.
let cause = { sorte: 'serveur', reprise: null };
export const causePanne = (status, corps = '', retryAfter = null, maintenant = Date.now()) => {
  const st = Number(status) || 0;
  if (st === 402 || /exceed[_a-z]*quota|quota/i.test(String(corps || ''))) return { sorte: 'quota', reprise: null };
  if (st === 429) {
    const s = Number(retryAfter);
    const ms = Number.isFinite(s) && s > 0 ? Math.min(3600, s) * 1000 : 60000;
    return { sorte: 'trop', reprise: maintenant + ms };
  }
  return { sorte: 'serveur', reprise: null };
};
export function noterCausePanne(c) { cause = c && c.sorte ? c : { sorte: 'serveur', reprise: null }; for (const f of abonnes) { try { f(); } catch (_) {} } }
export const causePanneActuelle = () => cause;
export const useCausePanne = () => React.useSyncExternalStore(sAbonnerCause, causePanneActuelle, () => cause);
const sAbonnerCause = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
const sAbonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
export const useBaseKO = () => React.useSyncExternalStore(sAbonner, baseKOActuel, () => false);

// Les délais de relance : 10 s, 20 s, 40 s, puis 60 s (jamais une rafale sur une base qui tombe).
export const delaiRelance = (essai) => Math.min(60000, 10000 * Math.pow(2, Math.max(0, essai | 0)));

// `relire()` rend la liste lue (tableau) ou `null` (pas su). `surRetour(liste)` est appelé UNE fois, au premier
// tableau rendu. Rend la fonction d'arrêt. Rien ne s'écrit ici : une relance ratée ne change rien.
export function relancePanne(relire, surRetour, { win = (typeof window !== 'undefined' ? window : null), doc = (typeof document !== 'undefined' ? document : null) } = {}) {
  let stop = false, essai = 0, t = null, enVol = false;
  const visible = () => !doc || doc.visibilityState !== 'hidden';
  const planifier = () => { if (stop) return; clearTimeout(t); t = setTimeout(tenter, delaiRelance(essai)); };
  async function tenter() {
    if (stop || enVol) return;
    if (!visible()) return planifier();
    enVol = true;
    let l = null; try { l = await relire(); } catch (_) { l = null; }
    enVol = false;
    if (stop) return;
    if (Array.isArray(l)) { arreter(); try { surRetour(l); } catch (_) {} return; }
    essai++; planifier();
  }
  const tout = () => { if (stop) return; essai = 0; clearTimeout(t); tenter(); };
  const surVue = () => { if (visible()) tout(); };
  function arreter() {
    stop = true; clearTimeout(t);
    try { win && win.removeEventListener('online', tout); } catch (_) {}
    try { doc && doc.removeEventListener('visibilitychange', surVue); } catch (_) {}
  }
  try { win && win.addEventListener('online', tout); } catch (_) {}
  try { doc && doc.addEventListener('visibilitychange', surVue); } catch (_) {}
  planifier();
  return arreter;
}

// ── LA SESSION REFUSÉE (12 déc., lot « pannes ») ─────────────────────────────
// Le service de connexion a REFUSÉ de renouveler la session (jeton révoqué : mot de passe changé, « déconnecter
// partout », compte supprimé) PENDANT l'usage. Avant : chaque lecture tombait en 401 et l'app disait « le serveur ne
// répond pas, vérifie ta connexion » — mauvaise cause, mauvais geste, et rien ne revenait jamais. Posé par
// `authRefresh` (src/App.jsx) sur un refus (pas sur une coupure : « pas su » ne déconnecte jamais), levé dès qu'une
// session neuve est rangée (un autre onglet l'a renouvelée, ou il s'est reconnecté).
let sessionRefusee = false;
const abonnesS = new Set();
export function poserSessionRefusee(v) {
  const n = !!v; if (n === sessionRefusee) return;
  sessionRefusee = n; for (const f of abonnesS) { try { f(); } catch (_) {} }
}
export const sessionRefuseeActuelle = () => sessionRefusee;
const sAbonnerS = (f) => { abonnesS.add(f); return () => abonnesS.delete(f); };
export const useSessionRefusee = () => React.useSyncExternalStore(sAbonnerS, sessionRefuseeActuelle, () => false);
