// ═══════════════════════════════════════════════════════════════════════════
// RELIER UNE VENTE À UN ACHAT KOPS (21 déc. 2026, lot `vente-achat-kops`) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « Je veux qu'on ait aussi la possibilité de relier une vente à un achat Kops, bien sûr. »
// Un achat lu sur Kops (ligne `harvest_{compte VRM}_achats_tiers_t3`, src/kopsCapte.js) est un achat à part entière dans
// « Relier un achat » (src/relier/FeuilleRelier.jsx), à côté des achats Vinted, marqué « Kops ». Ce module dit :
//   · `liensKopsDeLignes` — les liens « cet achat Kops = cet achat Vinted » posés par SON toucher dans l'onglet Achats de
//     l'extension (5.745.0, `vrmAchatsLiens`, recopiés dans `harvest_{compte VRM}_achats_liens`) : { clé Kops → n° de
//     transaction }. Lecture ratée ⇒ `null` (pas su : rien n'est fusionné de plus, rien n'est inventé) ;
//   · `estKops` / `kopsSeul` — l'achat porte Kops (fusionné à un achat Vinted, ou seulement dans Kops) ;
//   · `montantKops` — le montant PAYÉ lu dans Kops pour CET achat (la règle du reçu importé, `ventilationImport`) ; un montant
//     incertain, absent ou un lot ⇒ « pas su » avec sa raison — jamais 0, jamais deviné (§2.5, §5 « Les chiffres ») ;
//   · `achatsSelonOffreKops` — Kops n'existe que dans l'offre à 20 € (`kopsDansOffreApp`, src/abonnement/kopsOffre.js) :
//     hors offre, ou offre pas lue, les achats SEULEMENT dans Kops sont retirés de la liste, et c'est dit (nombre + raison) ;
//     un achat Vinted fusionné à Kops reste (c'est un achat Vinted), sans la marque « Kops » ;
//   · `ecritureLienKops` — l'écriture du lien (SON toucher) : l'identité de l'achat (`buyFromId`) + la clé Kops
//     (`buyFromKops`), le prix d'achat = le montant LU dans Kops seulement, et seulement si aucun prix n'a été saisi à la
//     main ; une saisie n'est JAMAIS écrasée ;
//   · `acheteViaKops` — ce que la fiche de la vente dit : « Acheté via Kops · 80 € · le 12/12 », « — » et la raison sinon.
// Rien ici ne relie : aucune fonction ne choisit un achat pour une vente. La ressemblance (src/relier/prochesRelier.js) ne
// fait que PROPOSER ; seul SON toucher sur « Relier » appelle l'écriture (CLAUDE.md §5, « même avec 50 articles identiques »).
// ═══════════════════════════════════════════════════════════════════════════
import { ventilationImport } from './importAchatsCsv.js';

export const SUFFIXE_LIGNE_LIENS = '_achats_liens';
const RE_CLE_KOPS = /^(?:tx|item):\d{4,20}$/;
const RE_TX = /^\d{4,20}$/;

// Les lignes `[{ id, liens }]` (projetées) ⇒ { 'tx:N'|'item:N' → 'n° de transaction' } ; pas lues ⇒ null ; une clé portée
// vers DEUX transactions (deux appareils en désaccord) ne relie rien (ambiguë ⇒ retirée).
export function liensKopsDeLignes(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {}, ambigu = new Set();
  for (const l of lignes) {
    if (!l || !String(l.id || '').endsWith(SUFFIXE_LIGNE_LIENS)) continue;
    const L = l.liens && typeof l.liens === 'object' && !Array.isArray(l.liens) ? l.liens : {};
    for (const [k, v] of Object.entries(L)) {
      const tx = String((v && typeof v === 'object' ? v.tx : v) || '');
      if (!RE_CLE_KOPS.test(k) || !RE_TX.test(tx)) continue;
      if (out[k] && out[k] !== tx) ambigu.add(k);
      out[k] = tx;
    }
  }
  for (const k of ambigu) delete out[k];
  return out;
}

export const kopsSeul = (a) => !!a && a._importe === true && a._via === 'kops';
export const estKops = (a) => kopsSeul(a) || !!(a && a._kopsCle);
export const cleKopsDe = (a) => (!a ? '' : a._kopsCle ? String(a._kopsCle) : kopsSeul(a) ? String(a._cleImport || '') : '');

// Le montant payé LU dans Kops pour CET achat : { centimes } ou { pasSu: 'incertain' | 'lot' | 'absent' }.
export function montantKops(a) {
  if (!a) return { pasSu: 'absent' };
  if (a._montantIncertain) return { pasSu: 'incertain' };
  if (a.lot === true || (Number.isSafeInteger(a._nbArticles) && a._nbArticles > 1)) return { pasSu: 'lot' };
  const v = ventilationImport(a);
  if (v && Number.isSafeInteger(v.paye) && v.paye > 0) return { centimes: v.paye };
  return { pasSu: 'absent' };
}

// L'offre lue ⇒ la liste montrée. offre : { etat: 'oui' | 'non' | 'pas-su', raison }.
export function achatsSelonOffreKops(achats, offre) {
  const L = Array.isArray(achats) ? achats : null;
  if (!L) return { achats: L, caches: 0, raison: null };
  const etat = offre && offre.etat;
  if (etat === 'oui') return { achats: L, caches: 0, raison: null };
  let caches = 0; const out = [];
  for (const a of L) {
    if (kopsSeul(a)) { caches++; continue; }
    if (a && a._kopsCle) { const { _kopsCle, _kopsPar, ...reste } = a; out.push(reste); continue; }
    out.push(a);
  }
  return { achats: out, caches, raison: etat === 'non' ? 'offre' : 'pas-su' };
}

const vide = (v) => v == null || String(v).trim() === '';
const nombre = (v) => { if (vide(v)) return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
// Un prix SAISI à la main : présent, et pas celui qu'un lien a posé (égal au prix de l'instantané `buyFrom`).
export function prixSaisiMain(entree) {
  if (!entree || vide(entree.buyPrice)) return false;
  if (entree.buyFromId == null || String(entree.buyFromId) === '') return true;
  const pose = nombre(entree.buyFrom && entree.buyFrom.price), prix = nombre(entree.buyPrice);
  return !(pose != null && prix != null && Math.abs(pose - prix) < 0.005);
}

// L'écriture du lien vers un achat Kops. w : l'écriture préparée par l'app (`ecritureRelierAchat`) ; a : l'achat ; entree :
// la fiche / vente telle qu'elle est LUE. Rend l'écriture corrigée (rien n'est écrit ici).
export function ecritureLienKops(w, a, entree) {
  if (!w || !estKops(a)) return w;
  // La clé Kops voyage AUSSI dans l'instantané `buyFrom` : les écritures de liaison (src/relierGlisser.js) ne gardent que
  // buyPrice / buyFromId / buyFrom.
  const cle = cleKopsDe(a) || null;
  const out = { ...w, buyFrom: { ...(w.buyFrom || {}), via: 'kops', ...(cle ? { kopsCle: cle } : {}) }, buyFromKops: cle };
  // Un lot garde la règle du lot (prix saisi par lui, jamais divisé) : rien de plus ici.
  const lot = !!(w.buyFrom && w.buyFrom.aSaisir);
  if (kopsSeul(a) && !lot) {
    const m = montantKops(a);
    if (m.centimes) { out.buyPrice = (m.centimes / 100).toFixed(2).replace('.', ','); out.buyFrom.price = m.centimes / 100; out.buyFrom.recuKops = true; }
    else { out.buyPrice = ''; out.buyFrom.price = null; out.buyFrom.prixPasSu = m.pasSu; }
  }
  if (prixSaisiMain(entree)) out.buyPrice = String(entree.buyPrice);
  return out;
}

const jjmm = (ms) => { const d = new Date(ms); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
// La ligne de la fiche d'une vente : { prix: '80 €' | '—', date: '12/12' | '', raison: '' | 'incertain' | 'absent' | 'lot' } ou
// null (pas un achat Kops). Le prix dit est le montant LU dans Kops (l'instantané du lien), jamais 0.
export function acheteViaKops(entree) {
  if (!entree || vide(entree.buyFromId) || !(entree.buyFromKops || (entree.buyFrom && entree.buyFrom.via === 'kops'))) return null;
  const bf = entree.buyFrom && typeof entree.buyFrom === 'object' ? entree.buyFrom : {};
  const p = nombre(bf.price);
  const t = Date.parse(bf.date || '');
  const prix = p != null && p > 0 ? (Number.isInteger(p) ? String(p) : p.toFixed(2).replace('.', ',')) + '\u00a0€' : '—';
  return { prix, date: Number.isFinite(t) ? jjmm(t) : '', raison: prix === '—' ? (bf.prixPasSu || 'absent') : '', tx: String(entree.buyFromId), cle: String(entree.buyFromKops || bf.kopsCle || '') };
}
