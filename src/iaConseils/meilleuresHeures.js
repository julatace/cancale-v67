// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA MEILLEURE HEURE POUR PUBLIER OU REPUBLIER (22 déc. 2026, lot ia-trois-idees)
//  Julien (22 déc.) a validé : un choix « Au meilleur moment » dans la publication programmée et dans Republier, tiré
//  de SES données — jamais imposé, jamais de blocage la nuit (refusé, §3 « Discrétion »), délais toujours au hasard.
//
//  Différence avec src/meilleureHeure/ (14 nov.) : celle-là regarde l'heure de VENTE ; celle-ci regarde l'heure de
//  PUBLICATION et ce qu'elle donne : le délai avant la vente (et avant le premier favori, quand il est LU).
//
//  LES DONNÉES (rien d'inventé, rien de rapproché par ressemblance — §5) :
//    ventes   [{ item|id, ts (date de vente), enLigne? }] — les lignes de Ventes (src/lignesReleve.js porte déjà
//             `enLigne`, la date de mise en ligne reliée par SA transaction) ;
//    annonces [{ id, enLigne, premierFavori? }] — facultatif : la date de mise en ligne par IDENTIFIANT d'annonce quand la
//             vente ne la porte pas, et la date du premier favori quand elle est lue.
//  LA RÈGLE : chaque vente mesurée (deux dates lues, dans l'ordre, moins d'un an) tombe dans la case (jour de la semaine,
//  plage de 3 h) de SA publication. Une case est proposée si elle a au moins MIN_CASE ventes ET un délai médian au plus
//  FACTEUR fois celui des autres. Pas assez de cases fines ⇒ on essaie le jour seul, puis la plage seule. 2 ou 3
//  créneaux au plus, chacun avec SA preuve (« 6 j contre 11 j sinon, sur 9 ventes »).
//  Moins de MIN_VENTES ventes mesurées ⇒ AUCUN conseil, et c'est dit (`etat: 'peu'`).
//  Module PUR : scripts/audit-ia-trois-idees.cjs.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const MIN_VENTES = 20;
export const MIN_CASE = 4;
export const FACTEUR = 0.8;
export const PLAGE_H = 3;
export const MAX_CRENEAUX = 3;
const J = 86400000;

const ms = (v) => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? (v < 1e12 ? v * 1000 : v) : null;
  const x = Date.parse(v); return Number.isFinite(x) ? x : null;
};
const mediane = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const jourDe = (t) => (new Date(t).getDay() + 6) % 7;                 // 0 = lundi … 6 = dimanche (heure locale)
const plageDe = (t) => Math.floor(new Date(t).getHours() / PLAGE_H);   // 0 … 7

// Les mesures : une par vente, avec ses deux dates LUES. `annonces` complète la date de mise en ligne par identifiant.
export function mesures(ventes, annonces = []) {
  const parId = new Map();
  for (const a of Array.isArray(annonces) ? annonces : []) { const id = a && a.id != null ? String(a.id) : ''; if (id) parId.set(id, a); }
  const out = [];
  const vues = new Set();
  for (const v of Array.isArray(ventes) ? ventes : []) {
    if (!v) continue;
    const id = String(v.item || '') || '';
    const a = id ? parId.get(id) : null;
    const pub = ms(v.enLigne) ?? (a ? ms(a.enLigne) : null);
    const vente = ms(v.ts);
    if (pub == null || vente == null || vente < pub || vente - pub > 365 * J) continue;
    const cle = id || `${pub}|${vente}`;
    if (vues.has(cle)) continue;   // une annonce ne compte qu'une fois
    vues.add(cle);
    const fav = a ? ms(a.premierFavori) : null;
    out.push({ pub, jours: (vente - pub) / J, favori: fav != null && fav >= pub && fav <= vente ? (fav - pub) / J : null, jour: jourDe(pub), plage: plageDe(pub) });
  }
  return out;
}

function candidats(M, cleDe, forme) {
  const groupes = new Map();
  for (const m of M) { const k = cleDe(m); if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(m); }
  const out = [];
  for (const [k, g] of groupes) {
    if (g.length < MIN_CASE) continue;
    const autres = M.filter((m) => cleDe(m) !== k);
    if (autres.length < MIN_CASE) continue;
    const med = mediane(g.map((m) => m.jours)), medA = mediane(autres.map((m) => m.jours));
    if (!(med <= FACTEUR * medA)) continue;
    const favs = g.map((m) => m.favori).filter((x) => x != null);
    const ex = g[0];
    out.push({
      forme, jour: forme === 'plage' ? null : ex.jour, debut: forme === 'jour' ? null : ex.plage * PLAGE_H, fin: forme === 'jour' ? null : (ex.plage + 1) * PLAGE_H,
      n: g.length, mediane: Math.round(med * 10) / 10, medianeAutres: Math.round(medA * 10) / 10, nAutres: autres.length,
      favori: favs.length >= MIN_CASE ? Math.round(mediane(favs) * 10) / 10 : null,
    });
  }
  return out.sort((a, b) => (a.mediane - b.mediane) || (b.n - a.n) || ((a.jour ?? 9) - (b.jour ?? 9)) || ((a.debut ?? 99) - (b.debut ?? 99)));
}

// LE CONSEIL. Rend :
//   { etat: 'encours' }                          ventes encore en lecture (undefined) ;
//   { etat: 'passu' }                            ventes pas lues (null) ;
//   { etat: 'peu', n, min }                      moins de MIN_VENTES ventes mesurées : aucun conseil ;
//   { etat: 'plat', n }                          aucun moment ne se détache ;
//   { etat: 'ok', n, creneaux: [{ forme: 'case'|'jour'|'plage', jour, debut, fin, n, mediane, medianeAutres, nAutres, favori }] }.
export function meilleuresHeures(ventes, annonces = [], { min = MIN_VENTES } = {}) {
  if (ventes === undefined) return { etat: 'encours' };
  if (!Array.isArray(ventes)) return { etat: 'passu' };
  const M = mesures(ventes, annonces);
  if (M.length < min) return { etat: 'peu', n: M.length, min };
  let c = candidats(M, (m) => `${m.jour}|${m.plage}`, 'case');
  if (!c.length) c = candidats(M, (m) => String(m.jour), 'jour');
  if (!c.length) c = candidats(M, (m) => String(m.plage), 'plage');
  if (!c.length) return { etat: 'plat', n: M.length };
  return { etat: 'ok', n: M.length, creneaux: c.slice(0, MAX_CRENEAUX) };
}

// UN MOMENT DANS LE CRÉNEAU, au hasard (jamais une heure pile, jamais deux fois la même) : la prochaine occurrence du
// créneau au moins `marge` après `maintenant`, puis une minute tirée dans la plage (forme 'jour' : entre 9 h et 21 h de ce
// jour — une simple fourchette de départ, rien n'est bloqué à aucune heure). `rnd` injectable pour l'audit.
export function momentDansCreneau(c, { maintenant = Date.now(), rnd = Math.random, marge = 10 * 60000 } = {}) {
  if (!c) return null;
  const debut = c.debut != null ? c.debut : 9, fin = c.fin != null ? c.fin : 21;
  const r = Math.min(0.999999, Math.max(0, Number(rnd()) || 0));
  const minutes = Math.floor(r * Math.max(1, (fin - debut) * 60 - 1));
  const d0 = new Date(maintenant);
  for (let k = 0; k < 15; k++) {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + k, debut, 0, 0, 0);
    if (c.jour != null && jourDe(d.getTime()) !== c.jour) continue;
    const t = d.getTime() + minutes * 60000 + Math.floor(r * 59) * 1000;
    if (t >= maintenant + marge) return t;
    const finCase = d.getTime() + (fin - debut) * 3600000;   // le créneau d'aujourd'hui est déjà commencé : au hasard dans ce qui reste
    if (finCase - marge > maintenant + marge) return maintenant + marge + Math.floor(r * (finCase - maintenant - 2 * marge));
  }
  return null;
}
