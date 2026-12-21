// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · VENTES | ACHATS CÔTE À CÔTE (20 déc. 2026, lot argent-stats). Julien : « les dépenses d'achat, au cours du
//  mois, des jours, de la semaine, le panier moyen, la répartition par marque, en achat, en vente […] une partie à gauche sur la
//  vente, une partie à droite sur l'achat […] la provenance des colis, la provenance des ventes ».
//  Module PUR, AUCUNE règle de calcul neuve (§5 « une seule règle par notion ») :
//   · les FENÊTRES (jour, semaine du lundi, mois du 1er), les mêmes pour les deux colonnes : la barre « ventes » et la barre
//     « achats » d'une même case couvrent exactement les mêmes heures ;
//   · le côté ACHATS de chaque fenêtre = `achatsFenetre` / `achatsComptes` (src/achats/statsAchats.js, LA règle de « Dépensé »,
//     comptes sélectionnés, annulés et autres devises écartés, un lot compté UNE fois — jamais divisé) ;
//   · le côté VENTES arrive déjà calculé par son propriétaire (`valeurSel('vendu')`, src/aujourdhui/StatsBranche.jsx).
//  Ici : le découpage, le regroupement par site ou par compte d'achats DÉJÀ comptés, et l'écriture courte d'un montant.
//  Exécuté par scripts/bancs/argent-stats-comparees.cjs (et son audit de module).
// ════════════════════════════════════════════════════════════════════════════
import { achatsFenetre, achatsComptes, repartirMarques } from './achats/statsAchats.js';

export const PAS_COMPARES = Object.freeze(['jour', 'semaine', 'mois']);
// Combien de cases : à l'ordinateur (large) et au téléphone.
export const NB_CASES = Object.freeze({ jour: { large: 14, tel: 7 }, semaine: { large: 12, tel: 8 }, mois: { large: 12, tel: 6 } });

const pad = (n) => String(n).padStart(2, '0');
const cleJour = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

// Les `n` dernières fenêtres [de, a) d'un pas (heure locale), la dernière = la période en cours (`courant`).
export function fenetresComparees(pas, n, maintenant = Date.now()) {
  const p = PAS_COMPARES.includes(pas) ? pas : 'mois';
  const d0 = new Date(maintenant); d0.setHours(0, 0, 0, 0);
  if (p === 'semaine') d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
  if (p === 'mois') d0.setDate(1);
  const out = [];
  for (let k = Math.max(1, n) - 1; k >= 0; k--) {
    const de = new Date(d0), a = new Date(d0);
    if (p === 'mois') { de.setMonth(de.getMonth() - k); a.setMonth(a.getMonth() - k + 1); }
    else { const s = p === 'semaine' ? 7 : 1; de.setDate(de.getDate() - k * s); a.setDate(a.getDate() - k * s + s); }
    out.push({ cle: p === 'mois' ? de.getFullYear() + '-' + pad(de.getMonth() + 1) : cleJour(de), de: de.getTime(), a: a.getTime(), courant: k === 0 });
  }
  return out;
}

// Le côté ACHATS d'une série de fenêtres : { cle, de, v (€ | 0 | null), n, sansPrix, partiel, courant }. Pas su (avant la
// publication, ou publication absente) ⇒ v null et n null : la barre n'est pas dessinée, la bulle dit « — ».
export function serieAchats(pub, fenetres) {
  return fenetres.map((f) => {
    const x = pub ? achatsFenetre(pub, f.de, f.a) : null;
    return { cle: f.cle, de: f.de, courant: f.courant, v: x ? x.total : null, n: x ? x.n : null, sansPrix: x ? x.sansPrix : null, partiel: !!(x && x.auMoins) };
  });
}

// Les achats comptés d'une fenêtre, regroupés : par site ('site') ou par compte ('compte', « site · pseudo »).
// [{ cle, site, compte, eur (€ des prix lus), n (achats), sansPrix }] triés par euros puis nombre ; null = pas su.
export function achatsGroupes(pub, de, a, par = 'site') {
  const X = pub ? achatsComptes(pub, de, a) : null;
  if (!X) return null;
  const G = new Map();
  for (const l of X.comptes) {
    if (par === 'compte' && !l.compte) continue;
    const k = par === 'compte' ? l.site + '\u0001' + l.compte : l.site;
    const g = G.get(k) || { cle: k, site: l.site, compte: par === 'compte' ? l.compte : '', cent: 0, n: 0, sansPrix: 0 };
    g.n++; if (l.cent == null) g.sansPrix++; else g.cent += l.cent;
    G.set(k, g);
  }
  return [...G.values()].map((g) => ({ cle: g.cle, site: g.site, compte: g.compte, eur: g.cent / 100, n: g.n, sansPrix: g.sansPrix }))
    .sort((x, y) => y.eur - x.eur || y.n - x.n || (x.cle < y.cle ? -1 : x.cle > y.cle ? 1 : 0));
}

// Le résumé d'une fenêtre côté ACHATS (les tuiles) : { n, nPrix, sansPrix, total, panier } ou null (pas su).
export function resumeAchats(pub, de, a) {
  return pub ? achatsFenetre(pub, de, a) : null;
}

// Des parts qui ferment à 100 % (la dernière prend le reste), comme l'anneau des sites.
export function enPourcents(parts) {
  const t = parts.reduce((s, p) => s + p.v, 0); let c = 0;
  return parts.map((p, k) => { const x = t > 0 ? (k === parts.length - 1 ? Math.max(0, 100 - c) : Math.round((p.v / t) * 100)) : 0; c += x; return { ...p, pct: x }; });
}

// LES MARQUES VENDUES, sur LES MÊMES ventes que « Ventes » (21 déc., la revue : « 133 ventes » en haut, « 84 » dans l'anneau).
// La population = les lignes VENDU (`ventesFaites().lignes`, le propriétaire, toutes plateformes) dans la fenêtre. La marque d'une
// vente, par IDENTITÉ seulement (jamais le titre, jamais une ressemblance), dans cet ordre (21 déc., le coordinateur) :
//   1. l'ANNONCE de la vente : sa transaction → son item_id → l'annonce lue (`extras.items[id].brand`, le champ `brand_title`/`brand`
//      des facettes d'Annonces, `mapWardrobeItem`) ;
//   2. la marque de l'article dans la TRANSACTION, quand Vinted la donne (`extras.txn[tx].marque`) ;
//   3. le relevé (`lignesReleve`, `marqueLue`) du même n° de transaction : une seule marque, aucun article inconnu.
// Un LOT (plusieurs lignes du relevé sous une transaction) ne prend jamais la marque d'UNE annonce : la règle 3 seule (un lot à
// plusieurs marques ⇒ « non renseignée »). Rien de sûr ⇒ « marque non renseignée » (comptée, jamais devinée).
// Montant : celui de la ligne vendu (la même somme que « Montants »). Rend `repartirMarques` (src/achats/statsAchats.js).
export function marquesVendues(vendu, releve, de, a, mesure = 'n', max = 5, extras = null) {
  if (!Array.isArray(vendu)) return vendu === undefined ? undefined : null;
  const parTx = new Map();
  for (const r of Array.isArray(releve) ? releve : []) {
    if (!r || r.plateforme !== 'Vinted' || r.id == null) continue;
    const k = String(r.id); const m = String(r.marqueLue || '').trim();
    const g = parTx.get(k) || { marques: new Set(), inconnue: false, n: 0 };
    g.n += 1;
    if (m) g.marques.add(m.replace(/\s+/g, '').toLocaleLowerCase('fr') + '\u0000' + m); else g.inconnue = true;
    parTx.set(k, g);
  }
  const txn = extras && extras.txn && typeof extras.txn === 'object' ? extras.txn : null;
  const items = extras && extras.items && typeof extras.items === 'object' ? extras.items : null;
  const net = (x) => (typeof x === 'string' ? x.trim() : '');
  const rows = vendu.filter((l) => l && Number.isFinite(l.ts) && l.ts >= de && l.ts < a).map((l) => {
    const vinted = l.plateforme === 'Vinted' && l.tx != null && l.tx !== '';
    const g = vinted ? parTx.get(String(l.tx)) : null;
    const lot = !!g && g.n > 1;
    const t = vinted && !lot && txn ? txn[String(l.tx)] : null;
    const it = t && t.item != null && items ? items[String(t.item)] : null;
    let marque = net(it && it.brand) || net(t && t.marque);
    if (!marque && g) {
      const cles = [...new Set([...g.marques].map((x) => x.split('\u0000')[0]))];
      marque = !g.inconnue && cles.length === 1 ? [...g.marques][0].split('\u0000')[1] : '';
    }
    return { marque, cent: l.eur != null && Number.isFinite(Number(l.eur)) ? Math.round(Number(l.eur) * 100) : null };
  });
  return repartirMarques(rows, mesure, max);
}
