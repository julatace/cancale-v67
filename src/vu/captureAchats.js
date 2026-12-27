// ════════════════════════════════════════════════════════════════════════════
//  QUAND UN ACHAT EST ENTRÉ DANS VRM (27 déc. 2026 au soir) — module PUR (exécuté par scripts/audit-achats-captes.cjs, avec mutations).
//  Julien : « tout achat nouvellement capté, en surbrillance jusqu'à ce que je l'aie vu » ; « dans En livraison je n'en vois aucune ».
//  LA CAUSE : un achat s'allumait sur SA DATE D'ACHAT (après le début du registre). Un achat du 20, lu par l'extension le 27, était « vieux » : jamais
//  allumé. Aucune ligne ne porte l'heure où CET achat a été lu la première fois ; elle est donc notée ici, par SON identité.
//   · par compte (ou outil : Kops, V-Tools) : { a: l'amorce, l: { identité: première fois vu (ms), 0 = déjà là à l'amorce } } ;
//   · un compte rencontré la première fois est AMORCÉ : ce qui existe ne s'allume pas (jamais 1 800 d'un coup) ;
//   · seuls les achats de moins de JOURS_RECENT jours sont suivis : un vieil achat relu ne s'allume pas, et la mémoire reste petite ;
//   · une liste PAS FINIE de lire n'apprend rien (« pas encore lu » n'est pas « nouveau ») — l'appelant passe `complet`.
// ════════════════════════════════════════════════════════════════════════════
export const CLE_ACHATS_CAPTES = 'vrm_achats_captes';
export const JOURS_RECENT = 45, JOURS_GARDE = 60;
const J = 864e5;
const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lire = (b) => (objet(b) && b.v === 1 && objet(b.c) ? b : { v: 1, c: {} });

// items : [{ id, compte, date }] ; rend l'état à écrire, ou null si rien n'est neuf.
export function noterCaptes(brut, items, { complet = true, maintenant = Date.now() } = {}) {
  if (!complet || !Array.isArray(items)) return null;
  const e = lire(brut), c = { ...e.c }; let change = false;
  const parCompte = new Map();
  for (const x of items) { if (!x || !x.id || !(Number(x.date) > 0) || maintenant - Number(x.date) > JOURS_RECENT * J) continue; const k = String(x.compte || ''); if (!parCompte.has(k)) parCompte.set(k, []); parCompte.get(k).push(x); }
  for (const [k, l] of parCompte) {
    const deja = objet(c[k]) && objet(c[k].l) ? c[k] : null, n = deja ? { ...deja.l } : {}; let ici = !deja;
    for (const x of l) if (!Object.prototype.hasOwnProperty.call(n, String(x.id))) { n[String(x.id)] = deja ? maintenant : 0; ici = true; }
    if (!ici) continue;
    const dates = new Map(l.map((x) => [String(x.id), Number(x.date)]));
    for (const id of Object.keys(n)) { const d = dates.get(id) || Number(n[id]) || Number((deja || {}).a) || maintenant; if (maintenant - d > JOURS_GARDE * J) delete n[id]; }
    c[k] = { a: deja ? deja.a : maintenant, l: n }; change = true;
  }
  return change ? { v: 1, c } : null;
}
// Le temps de CET achat pour la surbrillance : son entrée dans VRM si elle est connue, sinon sa date d'achat. Pas de date ⇒ null (pas su).
export function tempsCapteAchat(brut, { id, compte, date }) {
  if (!(Number(date) > 0)) return null;
  const k = lire(brut).c[String(compte || '')], v = k && objet(k.l) ? Number(k.l[String(id)]) : NaN;
  return v > 0 ? Math.max(v, Number(date)) : Number(date);
}
