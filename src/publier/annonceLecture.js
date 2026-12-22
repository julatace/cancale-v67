// L'ANNONCE COMPLÈTE (22 déc., annonce-complete) — la colle avec les lectures : le catalogue de Vinted capté par l'extension
// (marques, couleurs, champs de LA catégorie, arbre), puis src/publier/annonceVinted.js (pur, exécuté par le banc annonce-complete).
// Aucune clé, aucun serveur IA : l'IA est celle du navigateur (src/iaNavigateur.js), ou rien.
import { apiModele } from '../iaNavigateur.js';
import { lireMarquesVinted, lireCouleursVinted, lireChampsVinted } from './catalogueVintedLecture.js';
import { proposerAnnonce, ecrireDescriptionIA, CHAMPS_ANNONCE } from './annonceVinted.js';

// Le catalogue capté : { marques, couleurs, champs, feuilles } (chaque liste absente ⇒ celle du dépôt, dans annonceVinted.js).
export async function contexteAnnonce(M, { catalogId = '', feuilles = null } = {}) {
  const [mq, cl, ch] = await Promise.all([lireMarquesVinted(M).catch(() => null), lireCouleursVinted(M).catch(() => null), catalogId ? lireChampsVinted(M, catalogId).catch(() => null) : null]);
  const fl = Array.isArray(feuilles) ? feuilles.map((f) => f && f.chemin).filter(Boolean) : null;
  return { marques: mq && mq.marques ? mq.marques : null, couleurs: cl && typeof cl === 'object' ? cl : null, champs: ch && Array.isArray(ch.champs) ? ch.champs : null, feuilles: fl && fl.length ? fl : null };
}

// Les propositions champ par champ, IA du navigateur comprise (`ia` : on peut lui demander la description). `saisi` : SES champs.
export async function annonceComplete({ M = null, props = {}, saisi = {}, feuilles = null, ia = false } = {}) {
  const catalogId = (saisi && saisi.catalogId) || (props.categorie && props.categorie.catalogId) || '';
  let ctx = null; try { ctx = await contexteAnnonce(M, { catalogId, feuilles }); } catch (_) { ctx = null; }
  const premier = proposerAnnonce({ props, saisi, ctx });
  let descIA = null;
  if (ia && !String((saisi && saisi.description) || '').trim()) {
    const fiche = {}; for (const k of CHAMPS_ANNONCE) fiche[k] = String((saisi && saisi[k]) || '').trim() || (premier[k] ? premier[k].valeur : '');
    try { descIA = await ecrireDescriptionIA({ api: apiModele(), v: fiche, ctx }); } catch (_) { descIA = null; }
  }
  return descIA ? proposerAnnonce({ props, saisi, ctx, descriptionIA: descIA }) : premier;
}

// Les N° portés par une VENTE prouvée (identité : la vente qui porte le N°), pour la fourchette « vu sur VRM ».
export function numerosVendus(load, cle) {
  const out = new Set();
  try { for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) out.add(cle(e.numero)); } catch (_) {}
  return out;
}
