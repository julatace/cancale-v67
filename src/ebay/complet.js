// ════════════════════════════════════════════════════════════════════════════
//  eBAY COMPLET — les règles PURES de l'écran (22 déc. 2026, lot ebay-complet) : src/ebay/EbayComplet.jsx les affiche,
//  scripts/audit-ebay-complet-ecran.cjs les exécute. La route : api/_lib/ebay-complet.js.
// ════════════════════════════════════════════════════════════════════════════
// · CSV : l'export (une ligne par annonce, `;` comme Excel en français, guillemets échappés, aucune formule exécutée par
//   le tableur : une cellule qui commence par = + - @ est préfixée d'une apostrophe) et l'import (en-têtes reconnus en
//   5 langues ; seules les colonnes itemId, prix, quantité comptent ; une ligne illisible est DITE, jamais devinée).
// · Lots : une modification de 10 000 annonces part en lots de `LOT` (80, la borne de la route), une pause entre deux,
//   arrêt net au premier « quota » d'eBay (le reste est rendu « pas envoyé », jamais « fait »).
// · Pages : les listes longues s'affichent par `PAR_PAGE` (aucune liste de 10 000 rangées dans le DOM).
// · Frais par mois : les lignes de `fraisventes` sommées par sorte ; une ligne écartée est comptée à part (« au moins »).

export const LOT = 80;
export const PAUSE_MS = 4000;
export const PAR_PAGE = 50;

const ENTETES = {
  itemId: ['itemid', 'item id', 'annonce', 'n° annonce', 'numero annonce', 'listing', 'listing id', 'artikelnummer', 'articolo', 'anuncio', 'id'],
  prix: ['prix', 'price', 'precio', 'prezzo', 'preis'],
  quantite: ['quantite', 'quantité', 'quantity', 'qty', 'cantidad', 'quantita', 'quantità', 'menge', 'stock'],
};
const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/^\ufeff/, '');

// Une ligne CSV en cellules (guillemets, `;` ou `,` ou tabulation).
export function cellules(ligne, sep) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i];
    if (q) { if (c === '"' && ligne[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

// L'import : rend { lignes:[{itemId, prix?, quantite?}], illisibles:[n° de ligne], colonnes } ou { erreur }.
export function lireCsv(texte) {
  const brut = String(texte || '').replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim());
  if (brut.length < 2) return { erreur: 'vide' };
  const t = brut[0];
  const sep = [';', '\t', ','].sort((a, b) => t.split(b).length - t.split(a).length)[0];
  const tete = cellules(t, sep).map(norm);
  const col = {};
  for (const [cle, noms] of Object.entries(ENTETES)) { const i = tete.findIndex((h) => noms.includes(h)); if (i >= 0) col[cle] = i; }
  if (col.itemId == null || (col.prix == null && col.quantite == null)) return { erreur: 'colonnes' };
  const lignes = [], illisibles = [];
  for (let n = 1; n < brut.length; n++) {
    const c = cellules(brut[n], sep);
    const itemId = String(c[col.itemId] || '').trim().replace(/^'/, '');
    const prixTxt = col.prix != null ? String(c[col.prix] || '').trim().replace(/\s|€/g, '').replace(',', '.') : '';
    const qteTxt = col.quantite != null ? String(c[col.quantite] || '').trim().replace(/\s/g, '') : '';
    const prixOk = prixTxt === '' || /^\d+(\.\d{1,2})?$/.test(prixTxt), qteOk = qteTxt === '' || /^\d+$/.test(qteTxt);
    if (!/^\d{6,19}$/.test(itemId) || !prixOk || !qteOk || (prixTxt === '' && qteTxt === '')) { illisibles.push(n + 1); continue; }
    const l = { itemId };
    if (prixTxt !== '') l.prix = prixTxt;
    if (qteTxt !== '') l.quantite = Number(qteTxt);
    lignes.push(l);
  }
  return { lignes, illisibles, colonnes: Object.keys(col) };
}

const cellule = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;   // jamais une formule exécutée par le tableur
  return /[;"\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export const COLONNES_EXPORT = Object.freeze(['itemId', 'sku', 'titre', 'prix', 'devise', 'quantite', 'vendus', 'url']);
export function versCsv(items, entetes = COLONNES_EXPORT) {
  const l = [entetes.join(';')];
  for (const x of Array.isArray(items) ? items : []) l.push(COLONNES_EXPORT.map((k) => cellule(x && x[k])).join(';'));
  return '\ufeff' + l.join('\r\n') + '\r\n';
}

export function enLots(lignes, taille = LOT) {
  const out = [];
  for (let i = 0; i < (lignes || []).length; i += taille) out.push(lignes.slice(i, i + taille));
  return out;
}
// Le bilan d'une série de lots : faits, refusés (message d'eBay), pas envoyés (quota, ou arrêt), incertains.
export function bilanLots(resultats, total) {
  const faits = resultats.filter((x) => x.fait === true).length, incertains = resultats.filter((x) => x.fait === null).length;
  const refuses = resultats.filter((x) => x.fait === false && x.raison !== 'quota').length;
  return { faits, refuses, incertains, pasEnvoyes: Math.max(0, total - faits - refuses - incertains) };
}

export function page(liste, n, par = PAR_PAGE) {
  const l = Array.isArray(liste) ? liste : [];
  const pages = Math.max(1, Math.ceil(l.length / par)), p = Math.min(Math.max(0, n | 0), pages - 1);
  return { items: l.slice(p * par, (p + 1) * par), page: p, pages };
}

// Les frais d'un mois (lignes de `fraisventes`) par sorte, en centimes ; les lignes écartées comptées à part.
export function fraisParSorte(lignes) {
  if (!Array.isArray(lignes)) return null;
  const t = { fvf: 0, fixe: 0, pub: 0, autres: 0 }; let ventes = 0, ecartees = 0;
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    if (l.ecart) { ecartees++; continue; }
    ventes++;
    for (const k of Object.keys(t)) { const v = Number(l[k]); if (Number.isFinite(v)) t[k] += Math.round(v * 100); }
  }
  return { ...t, total: t.fvf + t.fixe + t.pub + t.autres, ventes, ecartees, complet: ecartees === 0 };
}

// Le mois de Paris (AAAA-MM) et les 12 derniers.
export function moisRecents(maintenant = Date.now(), n = 12) {
  const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(new Date(maintenant));
  let an = Number(p.find((x) => x.type === 'year').value), m = Number(p.find((x) => x.type === 'month').value);
  const out = [];
  for (let i = 0; i < n; i++) { out.push(an + '-' + String(m).padStart(2, '0')); m--; if (!m) { m = 12; an--; } }
  return out;
}

export const RAISONS_MASSE = Object.freeze(['sous-plancher', 'sans-plancher', 'plancher-pas-su', 'pas-en-ligne', 'devise', 'quantite', 'prix', 'annonce', 'doublon', 'rien']);
