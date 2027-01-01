// ════════════════════════════════════════════════════════════════════════════
//  CE QUE TU AS DÉPENSÉ : AUJOURD'HUI · CETTE SEMAINE · CE MOIS (31 déc. 2026) — module PUR (scripts/audit-depenses-periodes.cjs, avec mutations).
//  Julien : « on devrait pouvoir voir mieux combien est-ce qu'on a dépensé cette semaine, ce jour-là, le mois-là ».
//  AUCUNE règle neuve : la publication `vrm_achats_stats` et LA règle de « Dépensé » (`achatsComptes` : date de l'achat, annulés et remboursés
//  écartés, autre devise écartée) — les mêmes nombres que la section Achats d'Aujourd'hui et que les Statistiques d'achats.
//  LA COMPARAISON se fait à durée ÉGALE : hier jusqu'à la même heure, la semaine passée jusqu'au même jour et la même heure, le mois passé jusqu'au
//  même jour (un mois plus court s'arrête à sa fin). Comparer trois jours à sept donnait un écart toujours flatteur.
//  · un achat dont seule la DATE est connue (hors plateforme, Vestiaire) compte à son jour, des deux côtés ;
//  · un prix pas lu ne vaut jamais 0 : le total est ce qu'on connaît, `sansPrix` le nomme, et AUCUN écart n'est dit (il serait faux) ;
//  · une période d'avant plus ancienne que la publication (`depuis`) n'est pas sue : `null`, jamais 0.
// ════════════════════════════════════════════════════════════════════════════
import { zeroPasSu } from '../periodeLue.js';
import { achatsComptes, PERIODES_JOURNEE, SITES_HEURE_LUE } from './statsAchats.js';

const debutJour = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const plusJours = (ms, n) => { const d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); };
export const debutPeriode = (p, ms) => { const d = new Date(debutJour(ms)); if (p === 'semaine') d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); if (p === 'mois') d.setDate(1); return d.getTime(); };
// La même durée, une période plus tôt : { de, coupe } (`coupe` : l'instant où elle s'arrête, compris).
export function avantPeriode(p, ms) {
  const de = debutPeriode(p, ms), x = new Date(ms);
  if (p === 'mois') {
    const d0 = new Date(de); d0.setMonth(d0.getMonth() - 1);
    const dernier = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), c = new Date(d0);
    if (x.getDate() > dernier) { c.setDate(dernier); c.setHours(23, 59, 59, 999); } else { c.setDate(x.getDate()); c.setHours(x.getHours(), x.getMinutes(), x.getSeconds(), x.getMilliseconds()); }
    return { de: d0.getTime(), coupe: c.getTime() };
  }
  const n = p === 'semaine' ? -7 : -1;
  return { de: plusJours(de, n), coupe: plusJours(ms, n) };
}
// Les achats comptés de [de, coupe] ; l'heure n'est lue que chez les sites qui la donnent.
function compter(pub, de, coupe) {
  const X = achatsComptes(pub, de, plusJours(debutJour(coupe), 1)); if (!X) return null;
  return X.comptes.filter((l) => l.t <= coupe || !SITES_HEURE_LUE.includes(l.site));
}
const somme = (L) => { let cent = 0, sansPrix = 0; for (const l of L) { if (l.cent == null) sansPrix++; else cent += l.cent; } return { n: L.length, sansPrix, cent, total: L.length && sansPrix === L.length ? null : cent / 100 }; };
const grouper = (L, cle) => { const m = new Map(); for (const l of L) { const k = cle(l), g = m.get(k) || []; g.push(l); m.set(k, g); } return m; };

// pub : la publication · `null` (pas lue) ⇒ `null`. Rend { jour, semaine, mois } : { de, n, sansPrix, total, avant: { total, n } | null, ecart | null,
// raison: '' | 'prix' | 'avant', jours: [{ de, n, sansPrix, total }] (du plus récent au plus ancien), comptes: [{ site, compte, n, sansPrix, total }] }.
export function depensesPeriodes(pub, maintenant = Date.now()) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const depuis = Number(pub.depuis), out = {};
  for (const p of PERIODES_JOURNEE) {
    const de = debutPeriode(p, maintenant), L = compter(pub, de, maintenant), S = somme(L);
    const A = avantPeriode(p, maintenant), su = !(Number.isFinite(depuis) && A.de < depuis), LA = su ? compter(pub, A.de, A.coupe) : null, SA = LA ? somme(LA) : null;
    // (1er janv. 2027) Rien de connu et la liste des achats pas relue depuis le début de la période : « — », jamais « 0 € » (src/periodeLue.js).
    const pasLu = (n, d) => zeroPasSu({ valeur: n, luAt: pub.lu, de: d, maintenant }), relu = pasLu(S.n, de);
    const raison = relu ? 'relu' : S.sansPrix || (SA && SA.sansPrix) ? 'prix' : SA ? '' : 'avant';
    const jours = []; for (let d = debutJour(maintenant); d >= de; d = plusJours(d, -1)) { const fin = plusJours(d, 1), x = somme(L.filter((l) => l.t >= d && l.t < fin)); jours.push({ de: d, n: x.n, sansPrix: x.sansPrix, total: pasLu(x.n, d) ? null : x.total }); }
    const comptes = [...grouper(L, (l) => l.site + '\u0001' + l.compte)].map(([k, l]) => { const [site, compte] = k.split('\u0001'), x = somme(l); return { site, compte, n: x.n, sansPrix: x.sansPrix, total: x.total, cent: x.cent }; }).sort((a, b) => b.cent - a.cent || b.n - a.n);
    out[p] = { de, n: S.n, sansPrix: S.sansPrix, total: relu ? null : S.total, avant: SA ? { de: A.de, coupe: A.coupe, n: SA.n, total: SA.total, sansPrix: SA.sansPrix } : null, ecart: raison ? null : (S.cent - SA.cent) / 100, raison, jours, comptes };
  }
  return out;
}
