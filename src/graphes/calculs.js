// ═══════════════════════════════════════════════════════════════════════════
// LES GRAPHIQUES DE L'ARGENT ET DES STATISTIQUES — LES CALCULS (26 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « je voudrais que des graphiques, des graphiques explicatifs […] quand je vais dans mes statistiques, je dois tout
// comprendre » ; « j'ai plus les statistiques depuis le début ».
//
// Module PUR : aucune lecture, aucune écriture, AUCUNE règle neuve. Deux entrées, déjà calculées par leurs propriétaires :
//   V : les lignes VENDU (`ventesFaites`, la source de `valeurChiffre('vendu')`) — { ts, eur, plateforme, compte, heureLue } ;
//   A : les articles vendus du relevé (`articlesVendus(lignesDuReleve(…))`, src/statsVendeur.js) — ventes FINALISÉES, avec ce que
//       la vente porte : marque, taille, prix d'achat relié, frais, date de mise en ligne.
// Tout est compté en CENTIMES ENTIERS et chaque ligne tombe dans UNE case : la somme des cases = le total
// (scripts/audit-graphes.cjs, à la minute près au changement d'année). Une phrase de titre est un FAIT de ses données
// (`{ k, …variables }`), jamais un conseil ; pas assez de cas ⇒ un titre neutre, jamais un faux gagnant.
// ═══════════════════════════════════════════════════════════════════════════
import { enPourcents } from '../statsComparees.js';
import { delaisPar } from '../statsVentes.js';

const J = 86400000;
export const MIN_PHRASE = 5;    // sous 5 ventes, aucun titre ne désigne un gagnant
export const MIN_POINTS = 5;    // sous 5 colis au point relais lu, on le DIT (et on montre ce qu'on a)
export const VUES_G = ['mois', 'annee', 'tout'];
const cents = (e) => Math.round(Number(e) * 100);
const valide = (l) => !!l && Number.isFinite(Number(l.ts)) && Number(l.ts) > 0 && l.eur != null && Number.isFinite(Number(l.eur));
const minuit = (ts, k = 0) => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime(); };
export const ventesValides = (V, site = '') => (Array.isArray(V) ? V.filter((l) => valide(l) && (!site || l.plateforme === site)) : null);
export const premiereVente = (V) => { let m = null; for (const l of V || []) if (valide(l) && (m == null || l.ts < m)) m = Number(l.ts); return m; };
const derniere = (V) => { let m = null; for (const l of V || []) if (valide(l) && (m == null || l.ts > m)) m = Number(l.ts); return m; };

// ── LA PÉRIODE : [de, a[ en minuit local ────────────────────────────────────
// { type: 'mois', annee, mois (0-11) } · { type: 'annee', annee } · { type: 'tout' } (du mois de la première vente à demain : une
// vente datée jusqu'à un jour en avance, que `ventesFaites` garde, y est aussi).
export function bornesG(P, V, maintenant = Date.now()) {
  const d = new Date(maintenant);
  // (29 déc., v18-stats — Julien : « chaque carte ouvre un choix de dates ») une PLAGE « du … au … » : `de` et `a` en ms, `a` exclu.
  if (P && P.type === 'plage' && Number.isFinite(P.de) && Number.isFinite(P.a) && P.a > P.de) return { type: 'plage', de: P.de, a: P.a, enCours: maintenant >= P.de && maintenant < P.a };
  if (P && P.type === 'mois') { const de = new Date(P.annee, P.mois, 1).getTime(), a = new Date(P.annee, P.mois + 1, 1).getTime(); return { type: 'mois', de, a, enCours: maintenant >= de && maintenant < a }; }
  if (P && P.type === 'annee') { const de = new Date(P.annee, 0, 1).getTime(), a = new Date(P.annee + 1, 0, 1).getTime(); return { type: 'annee', de, a, enCours: maintenant >= de && maintenant < a }; }
  const p = premiereVente(V), p0 = new Date(p == null ? maintenant : p);
  return { type: 'tout', de: new Date(p0.getFullYear(), p0.getMonth(), 1).getTime(), a: Math.max(minuit(maintenant, 1), (derniere(V) || 0) + 1), enCours: true, annee: d.getFullYear() };
}
export const dansG = (L, b) => (Array.isArray(L) ? L.filter((l) => l.ts >= b.de && l.ts < b.a) : L);
export const somme = (L) => { let n = 0, c = 0; for (const l of L || []) if (valide(l)) { n += 1; c += cents(l.eur); } return { n, c }; };
// La période voisine (‹ ›) ; null hors de ce qui existe (avant la première vente, après aujourd'hui).
export function voisine(P, sens, V, maintenant = Date.now()) {
  if (!P || P.type === 'tout' || P.type === 'plage') return null;
  const n = P.type === 'annee' ? { type: 'annee', annee: P.annee + sens } : (() => { const d = new Date(P.annee, P.mois + sens, 1); return { type: 'mois', annee: d.getFullYear(), mois: d.getMonth() }; })();
  const b = bornesG(n, V, maintenant), p = premiereVente(V);
  return b.de > maintenant || p == null || b.a <= p ? null : n;
}

// ── LA COURBE CUMULÉE ───────────────────────────────────────────────────────
// Un point par jour (mois, année) ou par semaine (depuis le début, au-delà de 400 jours) : le total vendu depuis le début de la
// période à la FIN de ce pas. La période en cours s'arrête aujourd'hui. `avant` : la période d'avant, mêmes pas (mois, année).
function cumulDe(L, de, fin, pas) {
  const T = [...L].filter(valide).sort((x, y) => x.ts - y.ts);
  const pts = []; let i = 0, c = 0, n = 0;
  for (let k = 1, t = de; t < fin; k += 1) {
    const s = Math.min(minuit(de, k * pas), fin);
    while (i < T.length && T[i].ts < s) { c += cents(T[i].eur); n += 1; i += 1; }
    pts.push({ de: t, t: s, c, n }); t = s;
  }
  return pts;
}
export function cumul(V, P, maintenant = Date.now()) {
  if (!Array.isArray(V)) return null;
  const b = bornesG(P, V, maintenant), L = dansG(V, b);
  const fin = b.type !== 'tout' && b.enCours ? Math.min(b.a, Math.max(minuit(maintenant, 1), (derniere(L) || 0) + 1)) : b.a;
  const jours = Math.round((b.a - b.de) / J), pas = (b.type === 'tout' || b.type === 'plage') && jours > 400 ? 7 : 1;
  const pts = cumulDe(L, b.de, fin, pas);
  let avant = null;
  if (b.type === 'mois' || b.type === 'annee') {
    const Pa = b.type === 'annee' ? { type: 'annee', annee: P.annee - 1 } : (() => { const d = new Date(P.annee, P.mois - 1, 1); return { type: 'mois', annee: d.getFullYear(), mois: d.getMonth() }; })();
    const ba = bornesG(Pa, V, maintenant), La = dansG(V, ba);
    if (La.length) avant = { P: Pa, pts: cumulDe(La, ba.de, ba.a, 1) };
  }
  return { b, pts, avant, pas, total: somme(L), nPas: Math.max(Math.round(jours / pas), pts.length, avant ? avant.pts.length : 0) };
}

// ── PAR ANNÉE, PAR MOIS ─────────────────────────────────────────────────────
export const annees = (V, maintenant = Date.now()) => {
  const p = premiereVente(V); if (p == null) return [];
  const y0 = new Date(p).getFullYear(), y1 = Math.max(new Date(maintenant).getFullYear(), new Date(derniere(V)).getFullYear());
  return Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
};
// Les douze mois d'une année. `futur` : pas commencé ; `avant` : avant la première vente connue (rien à dire, jamais « 0 »).
export function moisDe(V, annee, maintenant = Date.now()) {
  const p = premiereVente(V);
  const out = Array.from({ length: 12 }, (_, m) => { const de = new Date(annee, m, 1).getTime(), a = new Date(annee, m + 1, 1).getTime(); return { m, de, a, c: 0, n: 0, futur: de > maintenant, avant: p == null || a <= p, courant: maintenant >= de && maintenant < a, sites: {} }; });
  for (const l of V || []) { if (!valide(l)) continue; const d = new Date(l.ts); if (d.getFullYear() !== annee) continue; const x = out[d.getMonth()], c = cents(l.eur); x.c += c; x.n += 1; x.futur = false; x.sites[l.plateforme] = (x.sites[l.plateforme] || 0) + c; }
  return out;
}
export function parAnnee(V, maintenant = Date.now()) {
  return annees(V, maintenant).map((annee) => { const M = moisDe(V, annee, maintenant); return { annee, c: M.reduce((s, x) => s + x.c, 0), n: M.reduce((s, x) => s + x.n, 0), mois: M, enCours: annee === new Date(maintenant).getFullYear() }; });
}

// LES COLONNES DE LA PÉRIODE, empilées par site : un jour par colonne (mois), un mois par colonne (année, depuis le début).
export function colonnesPeriode(V, P, maintenant = Date.now()) {
  if (!Array.isArray(V)) return null;
  const b = bornesG(P, V, maintenant), out = [];
  if (b.type === 'mois' || (b.type === 'plage' && b.a - b.de <= 62 * J)) { for (let k = 0, t = b.de; t < b.a; k += 1) { const s = minuit(b.de, k + 1); out.push({ de: t, a: s }); t = s; } }
  else for (let d = new Date(b.de); d.getTime() < b.a; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push({ de: d.getTime(), a: Math.min(b.a, new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()) });
  // `avant` : la case finit avant la première vente connue (rien de lu, jamais « 0 » ; 28 déc., la courbe à points y laisse un trou).
  const p0 = premiereVente(V), C = out.map((x) => ({ ...x, c: 0, n: 0, sites: {}, futur: x.de > maintenant, avant: p0 == null || x.a <= p0, courant: maintenant >= x.de && maintenant < x.a }));
  for (const l of dansG(V, b)) { if (!valide(l)) continue; const x = C.find((y) => l.ts >= y.de && l.ts < y.a); if (!x) continue; const c = cents(l.eur); x.c += c; x.n += 1; x.sites[l.plateforme] = (x.sites[l.plateforme] || 0) + c; }
  const T = C.filter((x) => x.c > 0).sort((x, y) => y.c - x.c);
  return { grain: b.type === 'mois' || (b.type === 'plage' && b.a - b.de <= 62 * J) ? 'jour' : 'mois', C, fort: T.length >= 2 && T[0].c > T[1].c ? T[0] : null };
}

// DEUX ANNÉES CÔTE À CÔTE. L'écart se prend AU MÊME POINT (l'année en cours, du 1er janvier à maintenant, contre l'année d'avant du
// 1er janvier au même jour et à la même heure) ; `ecart` null quand les ventes connues commencent après janvier de l'année d'avant
// (elle n'est pas entière : on dit depuis quand, jamais un pourcentage).
export function comparerAnnees(V, annee, maintenant = Date.now()) {
  if (!Array.isArray(V)) return null;
  const cur = moisDe(V, annee, maintenant), prev = moisDe(V, annee - 1, maintenant);
  const p = premiereVente(V), enCours = new Date(maintenant).getFullYear() === annee;
  const d = new Date(maintenant);
  const finC = enCours ? maintenant + 1 : new Date(annee + 1, 0, 1).getTime();
  // le 29 février de l'année en cours se compare au 28 février de l'année d'avant (borné à la fin du mois).
  const dernierJour = new Date(annee - 1, d.getMonth() + 1, 0).getDate();
  const finP = enCours ? new Date(annee - 1, d.getMonth(), Math.min(d.getDate(), dernierJour), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()).getTime() + 1 : new Date(annee, 0, 1).getTime();
  const c1 = somme(V.filter((l) => l.ts >= new Date(annee, 0, 1).getTime() && l.ts < finC)), c0 = somme(V.filter((l) => l.ts >= new Date(annee - 1, 0, 1).getTime() && l.ts < finP));
  const entiere = p != null && p < new Date(annee - 1, 1, 1).getTime();
  const ecart = entiere && c0.c > 0 ? Math.round(((c1.c - c0.c) / c0.c) * 100) : null;
  return { annee, cur, prev, c1, c0, enCours, ecart, debut: !entiere && p != null && new Date(p).getFullYear() === annee - 1 ? p : null, sansAvant: !prev.some((x) => x.n > 0) };
}
// Le meilleur mois (unique) sur les mois d'une ou plusieurs années.
export function meilleurMois(A) {
  const L = (A || []).flatMap((a) => a.mois).filter((m) => m.c > 0).sort((x, y) => y.c - x.c);
  return L.length >= 2 && L[0].c > L[1].c ? L[0] : null;
}


// ── LES PARTS (site, compte) : au plus `max` + « autres » ; des parts qui font 100 ─────────────────────────────────────
export function parts(V, cle, max = 5) {
  if (!Array.isArray(V)) return null;
  const m = new Map(); let sans = 0, sansC = 0;
  for (const l of V) { if (!valide(l)) continue; const k = String(cle(l) || ''); const c = cents(l.eur); if (!k) { sans += 1; sansC += c; continue; } const g = m.get(k) || { k, n: 0, c: 0 }; g.n += 1; g.c += c; m.set(k, g); }
  const L = [...m.values()].sort((x, y) => y.c - x.c || y.n - x.n || (x.k < y.k ? -1 : 1));
  const tete = L.length <= max + 1 ? L : L.slice(0, max), reste = L.length <= max + 1 ? [] : L.slice(max);
  const out = tete.slice();
  if (reste.length) out.push({ k: '_autres', autres: reste.length, n: reste.reduce((s, x) => s + x.n, 0), c: reste.reduce((s, x) => s + x.c, 0) });
  if (sans) out.push({ k: '_sans', n: sans, c: sansC });
  const P = enPourcents(out.map((x) => ({ ...x, v: x.c })));
  return { parts: P, c: P.reduce((s, x) => s + x.c, 0), n: P.reduce((s, x) => s + x.n, 0), groupes: L.length };
}

// ── JOUR × HEURE (cases de 3 h) ─────────────────────────────────────────────
// La même lecture de l'heure que `quandTuVends` (src/statsVentes.js) : une vente sans heure lue (Leboncoin daté à la main, minuit
// pile) est NOMMÉE à part, jamais rangée à minuit. Le titre nomme le jour et le moment qui portent le plus de ventes, s'il est seul.
export const MOMENTS = ['nuit', 'matin', 'apres', 'soir'];   // 0-6 · 6-12 · 12-18 · 18-24
export function chaleur(V) {
  if (!Array.isArray(V)) return null;
  const G = Array.from({ length: 7 }, () => Array(8).fill(0)), M = Array.from({ length: 7 }, () => Array(4).fill(0));
  let n = 0, sansHeure = 0;
  for (const l of V) {
    if (!valide(l)) continue;
    const d = new Date(l.ts);
    if (l.heureLue === false || (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0)) { sansHeure += 1; continue; }
    const j = (d.getDay() + 6) % 7; G[j][Math.floor(d.getHours() / 3)] += 1; M[j][Math.floor(d.getHours() / 6)] += 1; n += 1;
  }
  const C = M.flatMap((r, j) => r.map((v, k) => ({ j, k, v }))).sort((x, y) => y.v - x.v);
  const fort = n >= MIN_PHRASE && C[0].v > C[1].v ? { jour: C[0].j, moment: MOMENTS[C[0].k], n: C[0].v } : null;
  return { grille: G, n, sansHeure, max: Math.max(0, ...G.flat()), fort };
}

// LE JOUR DE LA SEMAINE : chaque vente dans SON jour (la date suffit, l'heure n'est pas demandée).
export function semaineVentes(V) {
  if (!Array.isArray(V)) return null;
  const jours = Array.from({ length: 7 }, (_, j) => ({ j, n: 0, c: 0 })); let n = 0;
  for (const l of V) { if (!valide(l)) continue; const d = jours[(new Date(l.ts).getDay() + 6) % 7]; d.n += 1; d.c += cents(l.eur); n += 1; }
  const T = jours.slice().sort((x, y) => y.n - x.n);
  return { jours, n, fort: n >= MIN_PHRASE && T[0].n > T[1].n ? T[0] : null };
}

// ── HISTOGRAMMES : LE PRIX DE VENTE, LE DÉLAI DE VENTE ──────────────────────
export const BORNES_PRIX = [0, 10, 20, 30, 40, 50, 75, 100, 150, 200, Infinity];
export const BORNES_DELAI = [0, 1, 3, 7, 14, 30, 60, 90, Infinity];
const classes = (B) => B.slice(0, -1).map((de, i) => ({ de, a: B[i + 1], n: 0 }));
const ranger = (C, v) => { const k = C.findIndex((c) => v >= c.de && v < c.a); if (k >= 0) C[k].n += 1; return k; };
const seulPlusFort = (C, n) => { const L = C.slice().sort((x, y) => y.n - x.n); return n >= MIN_PHRASE && L[0].n > (L[1] ? L[1].n : 0) ? L[0] : null; };
const sansQueue = (C) => { let k = C.length; while (k > 1 && C[k - 1].n === 0) k -= 1; return C.slice(0, k); };
export function prixClasses(V) {
  if (!Array.isArray(V)) return null;
  const C = classes(BORNES_PRIX); let n = 0, c = 0;
  for (const l of V) { if (!valide(l) || Number(l.eur) < 0) continue; ranger(C, Number(l.eur)); n += 1; c += cents(l.eur); }
  return { classes: sansQueue(C), n, moyen: n ? Math.round(c / n) : null, fort: seulPlusFort(C, n) };
}
export function delaisClasses(A) {
  if (!Array.isArray(A)) return null;
  const C = classes(BORNES_DELAI); let k = 0;
  for (const a of A) { const e = Number(a.enLigne); if (a.enLigne == null || !Number.isFinite(e) || e <= 0 || a.ts < e) continue; ranger(C, (a.ts - e) / J); k += 1; }
  const D = delaisPar(A, () => '');   // la règle de la médiane, telle quelle
  return { classes: sansQueue(C), k, n: A.length, mediane: D && k >= MIN_PHRASE ? D.mediane : null };   // (29 déc.) jamais une dernière colonne « Plus de 90 jours · 0 vente »
}

// ── LES CLASSEMENTS (marque, taille, pays) : chaque article vendu dans UNE barre, « autres » ou « pas renseigné » ──────
export function rangs(A, cle, max = 8) {
  if (!Array.isArray(A)) return null;
  const m = new Map(); let sans = 0;
  for (const a of A) { const k = String(cle(a) || '').trim(); if (!k) { sans += 1; continue; } const g = m.get(k) || { k, n: 0, c: 0, lus: 0 }; g.n += 1; if (a.eur != null) { g.c += cents(a.eur); g.lus += 1; } m.set(k, g); }
  const L = [...m.values()].sort((x, y) => y.n - x.n || y.c - x.c || (x.k < y.k ? -1 : 1));
  const tete = L.slice(0, max), reste = L.slice(max);
  return { L: tete, autres: reste.length ? { groupes: reste.length, n: reste.reduce((s, x) => s + x.n, 0), c: reste.reduce((s, x) => s + x.c, 0), lus: reste.reduce((s, x) => s + x.lus, 0) } : null, sans, n: A.length, fort: A.length - sans >= MIN_PHRASE && L.length && (L.length === 1 || L[0].n > L[1].n) ? L[0] : null };
}
// Les tailles en ordre de taille (36, 37, 37,5…) quand toutes se lisent comme des nombres, sinon XS → XXL, sinon par nombre de ventes.
const LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
export function ordreTailles(L) {
  const num = (k) => { const m = /^(?:EU\s*)?(\d{1,3}(?:[.,]\d)?)$/i.exec(String(k).trim()); return m ? Number(m[1].replace(',', '.')) : null; };
  if (L.every((x) => num(x.k) != null)) return L.slice().sort((x, y) => num(x.k) - num(y.k));
  const let_ = (k) => LETTRES.indexOf(String(k).trim().toUpperCase());
  if (L.every((x) => let_(x.k) >= 0)) return L.slice().sort((x, y) => let_(x.k) - let_(y.k));
  return L;
}

// ── CE QUE PORTE CHAQUE VENTE, DEPUIS LE DÉBUT ──────────────────────────────
// Le relevé de Ventes ne garde que l'année en cours et l'année d'avant. La marque, la taille, le pays et la date de mise en ligne se
// lisent donc sur les lignes VENDU elles-mêmes, par IDENTITÉ : SA transaction → SON annonce (`extras.txn[tx].item` → `extras.items`),
// sinon la marque de SA transaction, sinon la ligne du relevé du MÊME n°. Une vente en lot (plusieurs lignes au relevé sous une
// transaction) ne prend la marque d'aucune annonce : « pas renseignée ». Jamais un titre. Une ligne vendue = UN article ici.
export function articlesDuVendu(V, A, extras, miseEnLigne = () => null) {
  if (!Array.isArray(V)) return V;
  const parId = new Map(); for (const a of A || []) { if (!a.id) continue; const k = a.plateforme + '|' + a.id; (parId.get(k) || parId.set(k, []).get(k)).push(a); }
  const X = extras || {};
  return V.filter(valide).map((l) => {
    const tx = l.tx ? String(l.tx) : '', R = tx ? parId.get(l.plateforme + '|' + tx) || [] : [], lot = R.length > 1 || R.some((a) => a.lot);
    const t = l.plateforme === 'Vinted' && tx && X.txn ? X.txn[tx] || null : null, it = !lot && t && t.item && X.items ? X.items[t.item] || null : null, a = !lot && R.length === 1 ? R[0] : null;
    return { plateforme: l.plateforme, ts: Number(l.ts), eur: Number(l.eur), item: lot ? '' : (t && t.item ? String(t.item) : ''),
      marque: String((it && it.brand) || (!lot && t && t.marque) || (a && a.marque) || '').trim(), taille: String((it && it.size) || (a && a.taille) || '').trim(),
      pays: t && t.cc ? String(t.cc) : (a && a.pays) || '', enLigne: it ? miseEnLigne(it, X.dates || null, X.items || null) : (a && a.enLigne) || null };   // (29 déc.) l'annonce reliée et pas datée (ou sa chaîne) : « pas su », jamais la date d'une autre source
  });
}

// ── LA CASCADE : PRIX DE VENTE − ACHAT − FRAIS = CE QU'IL RESTE ──────────────
// Sur les seuls articles vendus au prix d'achat RELIÉ (`k` sur `n`, dit à l'écran). Les frais LUS sont retirés ; combien ne le sont
// pas est nommé (`fraisInconnus`). Jamais les cotisations ni les autres dépenses : le mot « bénéfice » reste à sa règle.
export function cascade(A) {
  if (!Array.isArray(A)) return null;
  // (29 déc., v18-stats) Frais PAS LUS ⇒ la vente sort de la cascade (la règle de `brutC`, revue argent n° 3) et elle est NOMMÉE
  // (`fraisInconnus`) : jamais « Frais −0 € » qui voudrait dire « aucun frais ».
  const P = A.filter((a) => a.eur != null && a.achat != null), L = P.filter((a) => a.frais != null);
  let v = 0, h = 0, f = 0;
  for (const a of L) { v += cents(a.eur); h += cents(a.achat); f += cents(a.frais); }
  return { k: L.length, n: A.length, vente: v, achat: h, frais: f, fraisInconnus: P.length - L.length, reste: v - h - f, sur100: v > 0 ? Math.round(((v - h - f) / v) * 100) : null };
}

// Le bénéfice d'ARGENT découpé, en centimes : la base (les ventes au prix d'achat connu) − leurs achats − tout ce que SA règle retire encore
// (frais, dépenses, URSSAF) = LE montant affiché, au centime. `null` si les morceaux ne se recomposent pas (jamais un graphique faux).
export function etapesBenefice(H) {
  if (!H || H.valeur == null || H.base == null || H.cout == null) return null;
  const vente = cents(H.base), achat = cents(H.cout), reste = cents(H.valeur), autres = vente - achat - reste;
  return [vente, achat, reste].every(Number.isFinite) && vente > 0 && achat >= 0 && autres >= 0 ? { vente, achat, autres, reste } : null;
}

// ── L'ENTONNOIR : MISES EN LIGNE → EN FAVORI → VENDUES ───────────────────────
// Les annonces Vinted LUES (`items` : { id, uid, favourites, createdTs }) ; vendue = l'annonce d'une vente (par SA transaction,
// `a.item`), jamais un titre. La troisième marche = vendues PARMI celles mises en favori ; les vendues sans favori sont dites à part.
export function entonnoir(items, A, b, ecarte = null) {
  if (!items || typeof items !== 'object' || !Array.isArray(A)) return null;
  const vendus = new Set(A.map((a) => a.item).filter(Boolean));
  let enLigne = 0, favori = 0, vendues = 0, sansFavori = 0, pasLues = 0;
  for (const it of Object.values(items)) {
    if (!it || it.id == null || it.draft || (it.uid != null && ecarte && ecarte(String(it.uid)))) continue;
    const t = Number(it.createdTs);
    if (b && b.type !== 'tout' && !(Number.isFinite(t) && t >= b.de && t < b.a)) continue;
    if (it.favourites == null || !Number.isFinite(Number(it.favourites))) { pasLues += 1; continue; }
    enLigne += 1; const f = Number(it.favourites) > 0, v = vendus.has(String(it.id));
    if (f) favori += 1; if (f && v) vendues += 1; if (!f && v) sansFavori += 1;
  }
  return { enLigne, favori, vendues, sansFavori, pasLues };
}

// ── (26 déc., « propose en plus pour Argent ») LES SUJETS D'ARGENT ───────────────────────────────────────────────────────────────────
const medianeDe = (xs) => { if (!xs.length) return null; const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// (29 déc., revue argent n° 3) Frais PAS LUS ⇒ pas de bénéfice brut (comme `margesPar`/`beneficeReleve`, src/vraiBenefice.js) : la vente
// sort du compte `k` (« k sur n » à l'écran), jamais comptée à 0 € de frais.
const brutC = (a) => (a.eur == null || a.achat == null || a.frais == null ? null : cents(a.eur) - cents(a.achat) - cents(a.frais));
// Les articles vendus au prix d'achat RELIÉ, du plus gros bénéfice brut au plus petit (la règle de la cascade, article par article).
export function classerArticles(A) {
  if (!Array.isArray(A)) return null;
  const L = A.map((a) => ({ a, brut: brutC(a), marge: brutC(a) != null && a.eur > 0 ? Math.round((brutC(a) / cents(a.eur)) * 100) : null })).filter((x) => x.brut != null).sort((x, y) => y.brut - x.brut || y.a.ts - x.a.ts);
  return { L, k: L.length, n: A.length };
}
// La marge par tranche de PRIX D'ACHAT : bénéfice brut ÷ vendu de la tranche ; sous 3 ventes la tranche ne dit pas de marge.
export const BORNES_ACHAT = [0, 10, 20, 30, 50, 80, Infinity];
export const MIN_MARGE = 3;
export function margeParAchat(A) {
  if (!Array.isArray(A)) return null;
  const C = classes(BORNES_ACHAT).map((c) => ({ ...c, vente: 0, brut: 0 })); let k = 0;
  for (const a of A) { const b = brutC(a); if (b == null || a.achat < 0) continue; const i = C.findIndex((c) => a.achat >= c.de && a.achat < c.a); if (i < 0) continue; C[i].n += 1; C[i].vente += cents(a.eur); C[i].brut += b; k += 1; }
  const T = C.map((c) => ({ ...c, marge: c.n >= MIN_MARGE && c.vente > 0 ? Math.round((c.brut / c.vente) * 100) : null })), S = T.filter((c) => c.marge != null).sort((x, y) => y.marge - x.marge);
  return { classes: sansQueue(T), k, n: A.length, fort: S.length >= 2 && S[0].marge > S[1].marge ? S[0] : null };
}
// La marge par marque, de la plus rentable en euros à la moins ; `sans` = ventes reliées sans marque lue.
export function margeParMarque(A, max = 8) {
  if (!Array.isArray(A)) return null;
  const m = new Map(); let k = 0, sans = 0;
  for (const a of A) { const b = brutC(a); if (b == null) continue; k += 1; const q = String(a.marque || '').trim(); if (!q) { sans += 1; continue; } const g = m.get(q) || { k: q, n: 0, vente: 0, brut: 0 }; g.n += 1; g.vente += cents(a.eur); g.brut += b; m.set(q, g); }
  const L = [...m.values()].map((g) => ({ ...g, marge: g.n >= MIN_MARGE && g.vente > 0 ? Math.round((g.brut / g.vente) * 100) : null })).sort((x, y) => y.brut - x.brut || y.n - x.n);
  return { L: L.slice(0, max), reste: L.length - Math.min(L.length, max), k, n: A.length, sans };
}
// PAYER AU PLUS : pour une marque (et, quand il est sûr, un modèle) vendue au moins 5 fois : la médiane de SES prix de vente, moins SES frais
// lus, moins SA marge (le bénéfice brut ÷ le vendu de ses ventes au prix d'achat relié, 5 au moins). Au-dessus, il gagne moins que d'habitude :
// toujours « au plus », arrondi à l'euro du dessous. Pas assez de cas ⇒ rien.
export const MIN_AU_PLUS = 5;
export function payerAuPlus(A) {
  if (!Array.isArray(A)) return null;
  const rel = A.filter((a) => brutC(a) != null), v = rel.reduce((s, a) => s + cents(a.eur), 0), b = rel.reduce((s, a) => s + brutC(a), 0), marge = rel.length >= MIN_AU_PLUS && v > 0 ? b / v : null;
  if (marge == null || marge < 0) return { marge: null, k: rel.length, n: A.length, L: [] };
  const m = new Map(); const poser = (k, nom, a) => { const g = m.get(k) || { k, nom, xs: [] }; g.xs.push(cents(a.eur) - cents(a.frais)); m.set(k, g); };
  for (const a of A) { if (a.eur == null || a.frais == null) continue; const q = String(a.marque || '').trim(); if (q) poser('m|' + q, q, a); if (a.modele) poser('o|' + a.modele.cle, a.modele.nom, a); }
  const L = [...m.values()].filter((g) => g.xs.length >= MIN_AU_PLUS).map((g) => { const med = medianeDe(g.xs); return { k: g.k, nom: g.nom, n: g.xs.length, mediane: Math.round(med), max: Math.floor((med * (1 - marge)) / 100) * 100 }; }).filter((g) => g.max > 0).sort((x, y) => y.n - x.n || y.max - x.max);
  return { marge: Math.round(marge * 100), k: rel.length, n: A.length, L };
}
// LES COMPTES CÔTE À CÔTE : ventes et panier sur le VENDU ; délai (médiane, 3 ventes datées au moins) et bénéfice brut sur le relevé.
export function comparerComptes(V, A) {
  if (!Array.isArray(V)) return null;
  const m = new Map(), g = (k) => m.get(k) || m.set(k, { k, n: 0, c: 0, d: [], brut: 0, kb: 0 }).get(k), cle = (l) => `${l.plateforme || ''}|${l.compte || ''}`;
  for (const l of V) { if (!valide(l)) continue; const x = g(cle(l)); x.n += 1; x.c += cents(l.eur); }
  for (const a of Array.isArray(A) ? A : []) { const x = m.get(cle(a)); if (!x) continue; if (a.enLigne != null && a.ts >= a.enLigne) x.d.push((a.ts - a.enLigne) / J); const b = brutC(a); if (b != null) { x.brut += b; x.kb += 1; } }
  return [...m.values()].map((x) => ({ k: x.k, n: x.n, c: x.c, panier: Math.round(x.c / x.n), delai: x.d.length >= MIN_MARGE ? medianeDe(x.d) : null, brut: x.kb ? x.brut : null, kb: x.kb })).sort((x, y) => y.c - x.c);
}

// Une échelle ronde : [0, pas, 2 pas…] jusqu'au-dessus du max, 3 à 5 traits.
export function gradues(max) {
  if (!(max > 0)) return [0, 1];
  const e = 10 ** Math.floor(Math.log10(max / 4)); const p = [1, 2, 2.5, 5, 10].map((x) => x * e).find((x) => x * 5 >= max) || e * 10;
  const out = []; for (let v = 0; v < max + p * 0.999; v += p) out.push(Math.round(v * 100) / 100); return out;
}

// ── LES PARTS D'UN CLASSEMENT (28 déc., le camembert des marques, catégories, pays) : les `rangs` (5 + « autres »), en nombre de ventes,
// des parts qui ferment à 100 % sur les ventes dont la clé est connue ; le montant de chaque part et combien de ses ventes ont un prix lu.
export function partsDeRangs(R) {
  if (!R || !R.L.length) return null;
  const L = [...R.L.map((g) => ({ k: g.k, n: g.n, c: g.c, lus: g.lus })), ...(R.autres ? [{ k: '_autres', autres: R.autres.groupes, n: R.autres.n, c: R.autres.c || 0, lus: R.autres.lus || 0 }] : [])];
  const P = enPourcents(L.map((x) => ({ ...x, v: x.n })));
  return { parts: P, n: P.reduce((s, x) => s + x.n, 0), c: P.reduce((s, x) => s + x.c, 0), sans: R.sans, sur: R.n };
}
// ── LA SÉRIE D'UNE COURBE À POINTS : une valeur par case, `null` quand elle n'est pas sue — pas encore arrivée, avant la première vente
// connue, ou un zéro sous une lecture partielle (« au moins 0 » ne se dit jamais). La somme des valeurs = le total de la période.
export const serieCases = (C, partiel = false) => C.map((x) => (x.futur || x.avant || (partiel && !x.c) ? null : x.c));
// ── (29 déc., v18-stats — Julien : « dans les marques, j'aimerais bien pouvoir choisir ») LES CHIFFRES D'UNE MARQUE : la marque LUE de
// chaque vente (jamais un titre), égalité exacte. `E` : les ventes de la période (articlesDuVendu) ; `A` : le relevé (prix d'achat, frais).
// n ventes, c vendu (centimes, sur `lus` montants lus), prix moyen ; bénéfice brut sur les `kb` ventes au prix d'achat ET aux frais connus.
export function chiffresMarque(E, A, marque) {
  if (!Array.isArray(E) || !marque) return null;
  const k = String(marque).trim(), de = (a) => String((a && a.marque) || '').trim() === k;
  const V = E.filter(de); let c = 0, lus = 0; for (const a of V) if (a.eur != null && Number.isFinite(Number(a.eur))) { c += cents(a.eur); lus += 1; }
  const R = Array.isArray(A) ? A.filter(de) : null; let brut = 0, kb = 0; if (R) for (const a of R) { const b = brutC(a); if (b != null) { brut += b; kb += 1; } }
  return { k, n: V.length, c, lus, moyen: lus ? Math.round(c / lus) : null, brut: R && kb ? brut : null, kb, nReleve: R ? R.length : null };
}
// ── (29 déc., v18-stats) LES RACCOURCIS DU CHOIX DE DATES : une plage { type: 'plage', de, a } (minuit local, `a` exclu), ou 'tout'.
export const RACCOURCIS_DATES = ['7j', '30j', 'ceMois', 'moisDernier', 'cetteAnnee', 'anneeDerniere', 'tout'];
export function plageDe(k, maintenant = Date.now()) {
  const d = new Date(maintenant), y = d.getFullYear(), m = d.getMonth(), demain = minuit(maintenant, 1);
  if (k === '7j') return { type: 'plage', de: minuit(maintenant, -6), a: demain };
  if (k === '30j') return { type: 'plage', de: minuit(maintenant, -29), a: demain };
  if (k === 'ceMois') return { type: 'plage', de: new Date(y, m, 1).getTime(), a: new Date(y, m + 1, 1).getTime() };
  if (k === 'moisDernier') return { type: 'plage', de: new Date(y, m - 1, 1).getTime(), a: new Date(y, m, 1).getTime() };
  if (k === 'cetteAnnee') return { type: 'plage', de: new Date(y, 0, 1).getTime(), a: new Date(y + 1, 0, 1).getTime() };
  if (k === 'anneeDerniere') return { type: 'plage', de: new Date(y - 1, 0, 1).getTime(), a: new Date(y, 0, 1).getTime() };
  if (k === 'tout') return { type: 'tout' };
  return null;
}
// Du jour `j1` au jour `j2` COMPRIS (ms de n'importe quelle heure, dans l'ordre ou pas) ⇒ la plage, minuit à minuit.
export function plageEntre(j1, j2) {
  if (!Number.isFinite(j1) || !Number.isFinite(j2)) return null;
  const x = Math.min(j1, j2), y = Math.max(j1, j2);
  return { type: 'plage', de: minuit(x, 0), a: minuit(y, 1) };
}
