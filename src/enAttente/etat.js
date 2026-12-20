// ── CE QUE L'APP CONNAÎT DES ARTICLES EN ATTENTE (déplacé tel quel de src/enAttente/EnAttente.jsx le 12 déc., lot studio-qualite) ──
// Une seule règle (§11) pour « En attente » ET le studio (« Pas encore en ligne », src/atelier/Studio.jsx `PasEnLigne`) :
// un N° est « porté » (donc en ligne / vendu) par une IDENTITÉ seulement (annonce, vente, lien, marque lue) — jamais un titre.
import { CLE_FICHES, fichesOuvertes } from '../enAttente.js';
import { originesReprise } from './reprise.js';

// Ce que l'app connaît : les fiches, les N° portés par une annonce / une vente / un lien Leboncoin, et comment.
export function lireEtatEnAttente(load) {
  const neuves = load(CLE_FICHES, {}) || {};
  const portes = new Set(), reconnues = {}, portesVinted = new Set();
  // (29 nov., en-attente-3) L'annonce d'ORIGINE d'une reprise (restée sur le compte bloqué) ne « reconnaît » pas sa fiche.
  const origines = originesReprise(fichesOuvertes(neuves), (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; });
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
  for (const [id, e] of Object.entries(load('vinted_annonce_numeros', {}) || {})) if (e && e.numero && origines[id] !== cle(e.numero)) { portes.add(cle(e.numero)); portesVinted.add(cle(e.numero)); if (e.enAttente) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'annonce' }; }
  for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) { portes.add(cle(e.numero)); portesVinted.add(cle(e.numero)); if (e.enAttente && !reconnues[cle(e.numero)]) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'vente' }; }
  for (const n of Object.values(load('vrm_lbc_liens', {}) || {})) if (n) portes.add(cle(n));
  for (const f of Object.values(neuves)) if (f && f.lienLbc && f.lienLbc.at && !reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: f.lienLbc.par === 'marque' ? 'marque' : 'lien', at: f.lienLbc.at, ou: 'leboncoin' };
  // (29 nov., en-attente-2) Vestiaire : le lien du produit collé (`vrm_vc_liens`, la carte de src/lienVestiaire.js).
  for (const e of Object.values(load('vrm_vc_liens', {}) || {})) if (e && e.numero) portes.add(cle(e.numero));
  for (const f of Object.values(neuves)) if (f && f.lienVc && f.lienVc.at && !reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: f.lienVc.par === 'marque' ? 'marque' : 'lien', at: f.lienVc.at, ou: 'vestiaire' };
  // (9 déc., filigrane-v2) eBay : l'annonce reconnue par SA marque (lue par l'extension 5.584) porte le N° de la fiche.
  for (const f of Object.values(neuves)) if (f && f.ebayMarque && f.ebayMarque.itemId && f.ebayMarque.at && !f.retireeAt) { portes.add(cle(f.numero)); if (!reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: 'marque', at: f.ebayMarque.at, ou: 'ebay' }; }
  return { neuves, portes, portesVinted, reconnues, cle };
}
