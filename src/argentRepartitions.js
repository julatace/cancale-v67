// ── RÉPARTITIONS D'ARGENT : PAR MARQUE ET PAR PAYS (21 déc. 2026, lot porte-entete-argent) ─────────────────────────────────
// Julien : « répartition par marque en camembert », puis « la carte plus haut, avec un camembert des ventes par pays ».
// UNE règle pure, ici ; la vue est src/RepartitionsArgent.jsx. Exécutée par scripts/audit-argent-verite.cjs.
//
// LA POPULATION — la même que la tuile « Vendu » d'Argent (§5, §11) : les lignes de `ventesFaites` (`liveStats.venduLignes`,
// date de la VENTE, comptes écartés déjà retirés par la coque), sur les bornes de la période d'Argent [de, a). Aucune vente
// n'est ajoutée ni retirée : la somme des parts = le total vendu de la période, au centime (prouvé par l'audit).
//
// LA MARQUE — seulement le champ marque CAPTÉ sur l'annonce (Vinted : la transaction ⇒ SON annonce ⇒ `brand`, la même
// lecture que le relevé, `lignesReleve`). Jamais le titre (« Nike » dans un titre ne prouve rien). Sans champ ⇒ « Marque
// inconnue » (eBay, Leboncoin et Vestiaire ne donnent pas la marque à VRM aujourd'hui : dit, jamais deviné).
//
// LE PAYS — `lieuDeVente` (src/lieuxVentes.js), la règle de la carte : le pays de l'acheteur LU (Vinted) ou l'adresse de
// livraison (eBay). Sans ⇒ « Pays inconnu ».
//
// LE BÉNÉFICE (bascule) — vente − prix d'achat, seulement pour les ventes dont le relevé (`vrm_stats_ventes`, par IDENTITÉ :
// plateforme + identifiant) porte un prix d'achat connu ; la couverture « N sur M » est rendue, jamais « au moins » (une
// vente au prix inconnu peut être à perte — la règle de « Ce qui rapporte », src/ceQuiRapporte.js).
import { lieuDeVente, idReleve } from './lieuxVentes.js';

export const TOP_PARTS = 6;
export const CLE_INCONNUE = '?';
export const CLE_AUTRES = '*';
const cents = (e) => (e != null && e !== '' && Number.isFinite(Number(e)) ? Math.round(Number(e) * 100) : null);
const dans = (l, de, a) => l && Number.isFinite(l.ts) && l.ts >= de && l.ts < a;

// La marque CAPTÉE d'une ligne du vendu : '' quand rien n'est capté (jamais lue dans le titre).
export function marqueCaptee(l, extras) {
  if (!l || l.plateforme !== 'Vinted' || !extras || !extras.txn || !extras.items || l.tx == null) return '';
  const t = extras.txn[String(l.tx)];
  const it = t && t.item ? extras.items[String(t.item)] : null;
  return String((it && it.brand) || '').trim();
}

// Prix d'achat par identité (plateforme|id du relevé) : [plateforme, compte, id, ts, eur, achat, …].
export function achatsParIdentite(releve) {
  const m = new Map();
  for (const r of (Array.isArray(releve) ? releve : [])) {
    if (!Array.isArray(r) || r[2] == null || r[2] === '') continue;
    const c = cents(r[5]);
    const k = String(r[0]) + '|' + String(r[2]);
    if (c != null && !m.has(k)) m.set(k, c);
  }
  return m;
}

// Range des groupes { k, nom, v, n, ventes } en parts : les TOP_PARTS plus grandes, puis « Autres », puis l'inconnu.
// La somme des v des parts = la somme des v des groupes (rien ne se perd).
function enParts(groupes, inconnu, { top = TOP_PARTS, nomAutres, nomInconnu } = {}) {
  const tries = groupes.slice().sort((x, y) => y.v - x.v || y.n - x.n || String(x.k).localeCompare(String(y.k)));
  const tete = tries.slice(0, top), reste = tries.slice(top);
  const parts = tete.map((g) => ({ ...g }));
  if (reste.length) parts.push({ k: CLE_AUTRES, nom: nomAutres, neutre: true, v: reste.reduce((s, g) => s + g.v, 0), n: reste.reduce((s, g) => s + g.n, 0),
    ventes: reste.flatMap((g) => g.ventes).sort((x, y) => y.ts - x.ts), membres: reste.map((g) => g.nom) });
  if (inconnu && inconnu.n) parts.push({ k: CLE_INCONNUE, nom: nomInconnu, neutre: true, ...inconnu, ventes: inconnu.ventes.sort((x, y) => y.ts - x.ts) });
  const positif = parts.reduce((s, p) => s + (p.v > 0 ? p.v : 0), 0);
  for (const p of parts) p.pct = p.v > 0 && positif > 0 ? Math.round((p.v / positif) * 100) : null;
  return parts;
}

// lignes : `venduLignes` | null (pas su) | undefined (en cours). Rend { etat: 'encours' | 'passu' | 'lu', … }.
// mesure 'ca' : v = centimes vendus ; 'benef' : v = vente − achat (centimes), ventes au prix d'achat connu seulement.
export function repartitionMarques({ lignes, extras, releve, de = -Infinity, a = Infinity, mesure = 'ca', top = TOP_PARTS, nomAutres = 'Autres', nomInconnu = 'Marque inconnue' } = {}) {
  if (lignes === undefined || extras === undefined) return { etat: 'encours' };
  if (!Array.isArray(lignes)) return { etat: 'passu' };
  const achats = mesure === 'benef' ? achatsParIdentite(releve) : null;
  const G = new Map(), inconnu = { v: 0, n: 0, ventes: [] };
  let n = 0, c = 0, nCouvert = 0, marquesLues = 0;
  for (const l of lignes) {
    if (!dans(l, de, a)) continue;
    const e = cents(l.eur);
    if (e == null) continue;
    n += 1; c += e;
    let v = e;
    if (achats) {
      const ac = achats.get(String(l.plateforme) + '|' + idReleve(l));
      if (ac == null) continue;
      v = e - ac; nCouvert += 1;
    }
    const m = marqueCaptee(l, extras);
    const vente = { ts: l.ts, c: e, v, plateforme: String(l.plateforme || ''), tx: String(l.tx || ''), marque: m };
    if (!m) { inconnu.v += v; inconnu.n += 1; inconnu.ventes.push(vente); continue; }
    marquesLues += 1;
    const k = m.toLocaleLowerCase('fr');
    const g = G.get(k) || (G.set(k, { k, nom: m, v: 0, n: 0, ventes: [] }), G.get(k));
    g.v += v; g.n += 1; g.ventes.push(vente);
  }
  const parts = enParts([...G.values()], inconnu, { top, nomAutres, nomInconnu });
  const total = parts.reduce((s, p) => s + p.v, 0);
  return { etat: 'lu', mesure, n, c, total, nCouvert: achats ? nCouvert : n, marquesLues, extrasPasSu: !extras || !extras.txn || !extras.items, parts };
}

// Par pays : la règle de la carte (`lieuDeVente`). paysVinted = extras.txn (tx ⇒ { cc } | 'FR').
export function repartitionPays({ lignes, paysVinted, ebay, de = -Infinity, a = Infinity, top = TOP_PARTS, nomAutres = 'Autres', nomInconnu = 'Pays inconnu', nomDe = (cc) => cc } = {}) {
  if (lignes === undefined) return { etat: 'encours' };
  if (!Array.isArray(lignes)) return { etat: 'passu' };
  const ebayParId = new Map();
  for (const o of (Array.isArray(ebay) ? ebay : [])) if (o && o.orderId != null) ebayParId.set(String(o.orderId), o);
  const G = new Map(), inconnu = { v: 0, n: 0, ventes: [] };
  let n = 0, c = 0;
  for (const l of lignes) {
    if (!dans(l, de, a)) continue;
    const e = cents(l.eur);
    if (e == null) continue;
    n += 1; c += e;
    const lieu = lieuDeVente(l, { paysVinted, ebayParId });
    const vente = { ts: l.ts, c: e, v: e, plateforme: String(l.plateforme || ''), tx: String(l.tx || ''), pays: lieu ? lieu.pays : '' };
    if (!lieu) { inconnu.v += e; inconnu.n += 1; inconnu.ventes.push(vente); continue; }
    const g = G.get(lieu.pays) || (G.set(lieu.pays, { k: lieu.pays, nom: nomDe(lieu.pays), v: 0, n: 0, ventes: [] }), G.get(lieu.pays));
    g.v += e; g.n += 1; g.ventes.push(vente);
  }
  const parts = enParts([...G.values()], inconnu, { top, nomAutres, nomInconnu });
  return { etat: 'lu', n, c, total: parts.reduce((s, p) => s + p.v, 0), paysEnCours: paysVinted === undefined, parts };
}
