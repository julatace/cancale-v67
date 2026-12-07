// ═══════════════════════════════════════════════════════════════════════════
// LES ACHATS ET COMPTES LUS SUR L'OUTIL DE SES COMPTES D'ACHAT (7 déc., ext. 5.572 `kopscapte`) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « j'ai acheté des comptes Kops… ça doit intégrer les comptes qui sont connectés à Kops et qui ne le
// sont pas avec l'extension, leurs achats, absolument tout » ; « sans être sur Vinted avec l'extension ».
// L'extension range, quand il navigue sur kops.gg (ou par « Tout lire »), la ligne
//   `harvest_{compte VRM}_achats_tiers_{t1|t2|t3}` = { achats: { 'tx:N'|'item:N': rec }, comptes: { 'id:N'|'p:pseudo':
//   { pseudo, id, etat } }, ecartes: { 'sans-identite': n, … } }
// (t3 = kops.gg). Un `rec` a la forme d'un enregistrement de l'import CSV (src/importAchatsCsv.js) : ce module le
// REVÉRIFIE (liste blanche, identité exigée), le marque « via Kops » et le rend à `fusionAchatsImportes`, qui le réunit
// aux achats Vinted captés par identité (n° de transaction, puis id d'article) — jamais par titre (CLAUDE.md §5).
//   · un montant `montantIncertain` (nombre entier, devise pas dite, prix lu à l'écran) est MONTRÉ, jamais posé comme prix
//     d'achat (règle 5 : le reçu de CET achat seulement, sûr) ;
//   · un compte n'est jamais dédoublé : même identifiant Vinted qu'un compte connecté ⇒ la même rangée
//     (`listeComptes`, src/comptesAjoutes.js) ; un pseudo seul reste « à confirmer » (jamais relié par le pseudo) ;
//   · « pas su » ≠ vide : une lecture ratée rend `null`, rien n'est montré comme « aucun ».
// ═══════════════════════════════════════════════════════════════════════════

import { fusionnerRec, identitesRec } from './importAchatsCsv.js';

export const PREFIXE_TIERS = 'harvest_';
export const MOTIF_LIGNES_TIERS = 'harvest_*_achats_tiers_*';
// Le code de l'outil d'après l'identifiant de la ligne : t3 = kops.gg (le seul nommé à l'écran, « via Kops »).
// (7 déc., ext. 5.573 `vtoolscapte`) t2 = v-tools.com ⇒ « via VTools » ; t1 (getkops.com, jamais vu) reste « outil ».
export const viaDeLigne = (id) => (/_achats_tiers_t3$/.test(String(id || '')) ? 'kops' : /_achats_tiers_t2$/.test(String(id || '')) ? 'vtools' : /_achats_tiers_t1$/.test(String(id || '')) ? 'outil' : '');

const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
const texte = (v, max) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const TXT = { titre: 200, compte: 40, formulation: 160, statut: 80, groupe: 60, transporteur: 60, point: 120, adressePoint: 200 };
const DATES = ['commandee', 'expediee', 'disponible', 'livree', 'limite'];
const CENTIMES = ['prixC', 'totalC', 'protectionC', 'portC'];

// UN enregistrement capté, revérifié (liste blanche) — `null` sans identité Vinted.
export function recCapte(r, via = '') {
  if (!r || typeof r !== 'object') return null;
  const o = {};
  if (/^\d{5,20}$/.test(String(r.tx || ''))) o.tx = String(r.tx);
  const items = (Array.isArray(r.items) ? r.items : []).map(String).filter((x) => /^\d{4,20}$/.test(x));
  if (items.length) o.items = [...new Set(items)].slice(0, 20);
  if (!o.tx && !o.items) return null;
  o.cle = o.tx ? 'tx:' + o.tx : 'item:' + o.items[0];
  for (const k of CENTIMES) if (Number.isSafeInteger(r[k]) && r[k] >= 0 && r[k] < 1e8) o[k] = r[k];
  o.devise = 'EUR';
  for (const [k, max] of Object.entries(TXT)) { const t = texte(r[k], max); if (t && !/@/.test(t)) o[k] = t; }
  if (o.compte && !RE_PSEUDO.test(o.compte)) delete o.compte;
  if (/^\d{1,20}$/.test(String(r.compteId || ''))) o.compteId = String(r.compteId);
  for (const k of DATES) { const t = texte(r[k], 40); const ms = Date.parse(t); if (t && Number.isFinite(ms)) o[k] = new Date(ms).toISOString(); }
  if (typeof r.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(r.photo)) o.photo = r.photo;
  const su = texte(r.suivi, 40).replace(/\s+/g, '').toUpperCase(); if (/^[A-Z0-9-]{6,40}$/.test(su)) o.suivi = su;
  const cd = texte(r.codeRetrait, 30); if (/^[A-Za-z0-9]{3,24}$/.test(cd)) o.codeRetrait = cd;
  if (/^\d{5,20}$/.test(String(r.conv || ''))) o.conv = String(r.conv);
  const tailles = (Array.isArray(r.tailles) ? r.tailles : []).map((x) => texte(x, 20)).filter(Boolean).slice(0, 20);
  if (tailles.length) o.tailles = tailles;
  o.nb = Number.isSafeInteger(r.nb) && r.nb > 0 && r.nb < 1000 ? r.nb : 1;
  if (r.montantIncertain === true) o.montantIncertain = true;
  if (r.depasse === true) o.depasse = true;
  if (via) o.via = via;
  // (5.573) La date de la dernière lecture sur l'outil : un e-mail plus FRAIS complète l'achat (src/achatsTiersEmails.js).
  if (typeof r.vuLe === 'string' && Number.isFinite(Date.parse(r.vuLe))) o.vuLe = new Date(Date.parse(r.vuLe)).toISOString();
  return o;
}

// Les lignes captées (`[{ id, achats }]`) ⇒ { [cle]: rec } fusionnés par identité ; `null` (pas su) ⇒ `null`.
export function achatsDeLignesTiers(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {}; const idx = new Map();
  for (const l of lignes) {
    const via = viaDeLigne(l && l.id);
    const a = l && l.achats && typeof l.achats === 'object' && !Array.isArray(l.achats) ? l.achats : {};
    for (const brut of Object.values(a)) {
      const r = recCapte(brut, via); if (!r) continue;
      const k = identitesRec(r).map((x) => idx.get(x)).find(Boolean);
      const fus = k ? fusionnerRec(out[k], r) : r;
      if (k && k !== fus.cle) delete out[k];
      out[fus.cle] = fus; for (const x of identitesRec(fus)) idx.set(x, fus.cle);
    }
  }
  return out;
}

// Réunit les achats importés (fichier) et les achats captés (page) : une identité = un achat ; ce que la page a lu
// complète le fichier (une case vide ne vide rien, un statut ne recule pas : `fusionnerRec`).
export function fusionImportesEtCaptes(importes, captes) {
  if (importes == null && captes == null) return null;
  const out = { ...(importes || {}) }; const idx = new Map();
  for (const [k, r] of Object.entries(out)) for (const x of identitesRec(r)) idx.set(x, k);
  for (const r of Object.values(captes || {})) {
    const k = identitesRec(r).map((x) => idx.get(x)).find(Boolean);
    if (!k) { out[r.cle] = r; for (const x of identitesRec(r)) idx.set(x, r.cle); continue; }
    const fus = fusionnerRec(out[k], r);
    if (out[k].via || r.via) fus.via = out[k].via || r.via;
    if (k !== fus.cle) delete out[k];
    out[fus.cle] = fus; for (const x of identitesRec(fus)) idx.set(x, fus.cle);
  }
  return out;
}

// Les COMPTES de l'outil, en entrées « ajoutées » pour `listeComptes` (site vinted, `via`) : l'identifiant Vinted
// quand il est lu, sinon le pseudo (« à confirmer »). Ceux que nomment les achats en font partie.
export function comptesDeLignesTiers(lignes) {
  if (!Array.isArray(lignes)) return null;
  const vus = new Map();
  const poser = (pseudo, id, etat, via) => {
    const p = RE_PSEUDO.test(String(pseudo || '')) && !/@/.test(String(pseudo)) ? String(pseudo) : null;
    const i = /^\d{1,20}$/.test(String(id || '')) ? String(id) : null;
    if (!p && !i) return;
    const k = i ? 'id:' + i : 'p:' + p.toLowerCase();
    // Le même pseudo déjà vu avec son identifiant (même source) : la même entrée.
    if (!i && [...vus.values()].some((e) => e.id && e.pseudo && e.pseudo.toLowerCase() === p.toLowerCase())) return;
    if (i && p && vus.has('p:' + p.toLowerCase())) vus.delete('p:' + p.toLowerCase());
    const avant = vus.get(k);
    vus.set(k, { site: 'vinted', id: i, pseudo: p || (avant && avant.pseudo) || null, lien: null, at: 0, via, etat: texte(etat, 30) || (avant && avant.etat) || '' });
  };
  for (const l of lignes) {
    const via = viaDeLigne(l && l.id) || 'outil';
    const c = l && l.comptes && typeof l.comptes === 'object' ? l.comptes : {};
    for (const e of Object.values(c)) if (e && typeof e === 'object') poser(e.pseudo, e.id, e.etat, via);
    const a = l && l.achats && typeof l.achats === 'object' ? l.achats : {};
    for (const r of Object.values(a)) if (r && typeof r === 'object' && (r.compte || r.compteId)) poser(r.compte, r.compteId, '', via);
  }
  return [...vus.values()];
}

// Le tableau « Kops : N comptes, N achats lus, N à relier » (à relier = rangées vues SANS identité : « ouvre la commande »).
export function resumeTiers(lignes, via = 'kops') {
  if (!Array.isArray(lignes)) return null;
  const L = lignes.filter((l) => viaDeLigne(l && l.id) === via);
  const achats = achatsDeLignesTiers(L) || {};
  const comptes = comptesDeLignesTiers(L) || [];
  const aRelier = L.reduce((n, l) => Math.max(n, Number(l && l.ecartes && l.ecartes['sans-identite']) || 0), 0);
  const maj = L.map((l) => Date.parse((l && l.capturedAt) || '') || 0).reduce((a, b) => Math.max(a, b), 0) || null;
  return { lignes: L.length, comptes: comptes.length, achats: Object.keys(achats).length, aRelier, maj };
}
