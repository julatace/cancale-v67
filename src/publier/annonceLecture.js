// L'ANNONCE COMPLÈTE (22 déc., annonce-complete) — la colle avec les lectures : le catalogue de Vinted capté par l'extension
// (marques, couleurs, champs de LA catégorie, arbre), puis src/publier/annonceVinted.js (pur, exécuté par le banc annonce-complete).
// Aucune clé, aucun serveur IA : l'IA est celle du navigateur (src/iaNavigateur.js), ou rien.
import { moteurIA } from './moteurIA.js';
import { lireMarquesVinted, lireCouleursVinted, lireChampsVinted } from './catalogueVintedLecture.js';
import { proposerAnnonce, ecrireDescriptionIA, CHAMPS_ANNONCE, motsQuiMarchent, motsDeLigne, COULEURS_VINTED, MATIERES_VINTED } from './annonceVinted.js';
import { choisirExemplesVendus } from './exemplesVendus.js';

// Le catalogue capté : { marques, couleurs, champs, feuilles } (chaque liste absente ⇒ celle du dépôt, dans annonceVinted.js).
export async function contexteAnnonce(M, { catalogId = '', feuilles = null } = {}) {
  const [mq, cl, ch] = await Promise.all([lireMarquesVinted(M).catch(() => null), lireCouleursVinted(M).catch(() => null), catalogId ? lireChampsVinted(M, catalogId).catch(() => null) : null]);
  const fl = Array.isArray(feuilles) ? feuilles.map((f) => f && f.chemin).filter(Boolean) : null;
  return { marques: mq && mq.marques ? mq.marques : null, couleurs: cl && typeof cl === 'object' ? cl : null, champs: ch && Array.isArray(ch.champs) ? ch.champs : null, feuilles: fl && fl.length ? fl : null };
}

// (22 déc., revue) Le « pack » est l'IA EN LIGNE de SON abonnement (src/iaEnLigne.js, branche pack-ia fusionnée) : elle passe
// par LA porte unique (src/publier/moteurIA.js `moteurIA` → `choisirMoteur`) et parle la forme de l'API Prompt ; sa sortie
// est BRUTE et passe par les MÊMES filtres que l'IA de Chrome (proposerAnnonce : catalogue, titre au format, description
// fidèle, mots-clés vrais sans « # », marque peu sûre jamais posée, SA saisie jamais remplacée).

// « Ce qui marche » : SES ventes à catégorie égale, avec le temps de vente LU (mise en ligne → vente). Une fiche sans date de
// mise en ligne ou sans date de vente lisible ne compte pas (« pas su » = rien, jamais 0).
export function ventesPourMots(load, cle, vendus = null) {
  const V = vendus || numerosVendus(load, cle); const out = [];
  let fiches = {}; try { fiches = load('vrm_fiches_neuves', {}) || {}; } catch (_) { fiches = {}; }
  for (const f of Object.values(fiches)) {
    if (!f || f.numero == null || !V.has(cle(f.numero))) continue;
    const t0 = Date.parse(f.publieAt || f.creeAt || ''), t1 = Date.parse(f.venduAt || '');
    if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 < t0) continue;
    out.push({ categorie: f.categorie || '', titre: f.titre || '', description: f.description || '', jours: Math.round((t1 - t0) / 86400000) });
  }
  return out;
}

// (24 déc., ia-chrome-qualite) SES annonces VENDUES, pour les exemples de style de l'IA (src/publier/exemplesVendus.js) : SES fiches
// (`vrm_fiches_neuves`) dont le N° est porté par une VENTE (identité : `vinted_sale_overrides`, le relevé `vrm_stats_ventes`) —
// jamais par le titre. Le temps de vente est lu s'il existe (pour mettre « ce qui part vite » d'abord), sinon `null` (pas su ≠ 0).
export function ventesPourExemples(load, cle = (x) => String(x == null ? '' : x).trim().toUpperCase()) {
  const V = numerosVendus(load, cle);
  try { const rel = load('vrm_stats_ventes', null); const l = Array.isArray(rel) ? rel : rel && Array.isArray(rel.l) ? rel.l : []; for (const r of l) if (Array.isArray(r) && r[8] != null && r[8] !== '') V.add(cle(r[8])); } catch (_) {}
  let fiches = {}; try { fiches = load('vrm_fiches_neuves', {}) || {}; } catch (_) { fiches = {}; }
  const out = [];
  for (const f of Object.values(fiches)) {
    if (!f || f.numero == null || f.numero === '' || !V.has(cle(f.numero)) || typeof f.description !== 'string') continue;
    const t0 = Date.parse(f.publieAt || f.creeAt || ''), t1 = Date.parse(f.venduAt || '');
    out.push({ categorie: f.categorie || '', description: f.description, marque: f.marque || '', modele: f.modele || '', taille: f.taille || '', couleur: f.couleur || '', couleur2: f.couleur2 || '',
      matiere: f.matiere || '', etat: f.etat || '', jours: Number.isFinite(t0) && Number.isFinite(t1) && t1 >= t0 ? Math.round((t1 - t0) / 86400000) : null });
  }
  return out;
}

// Les propositions champ par champ, IA du navigateur comprise (`ia` : on peut lui demander la description). `saisi` : SES champs.
export async function annonceComplete({ M = null, props = {}, saisi = {}, feuilles = null, ia = false, images = [], article = '', moteur = null, langue = null, descriptionDonnee = null, defautsVus = null, etatIA = null } = {}) {
  // (22 déc.) La langue de l'annonce : celle du vendeur par défaut, celle du site du compte si SON réglage est allumé.
  let lg = langue; if (!lg) { try { const LA = await import('./langueAnnonce.js'); const I = await import('../i18n/index.js'); lg = LA.langueAnnonce({ vendeur: I.langueCourante(), reglage: !!(M && M.load && M.load(LA.CLE_LANGUE_SITE, false) === true), domaine: (M && M.load && M.load('vrm_vinted_domaine', '')) || '' }); } catch (_) { lg = 'fr'; } }
  const catalogId = (saisi && saisi.catalogId) || (props.categorie && props.categorie.catalogId) || '';
  let ctx = null; try { ctx = await contexteAnnonce(M, { catalogId, feuilles }); } catch (_) { ctx = null; }
  let gagnants = [];
  try { if (M && typeof M.load === 'function') { const cleN = M.cleNum || ((x) => String(x == null ? '' : x).trim().toUpperCase()); const cat = (saisi && saisi.categorie) || (props.categorie && props.categorie.valeur) || ''; gagnants = motsQuiMarchent(ventesPourMots(M.load, cleN), cat); } } catch (_) { gagnants = []; }
  const premier = proposerAnnonce({ props, saisi, ctx, gagnants, defautsVus, etatIA });
  const fiche = () => { const o = {}; for (const k of CHAMPS_ANNONCE) o[k] = String((saisi && saisi[k]) || '').trim() || (premier[k] ? premier[k].valeur : ''); o.details = premier.details ? premier.details.valeur : ''; return o; };
  // (22 déc., coût) L'IA en ligne a déjà rendu la description dans SA requête unique : aucune 2e requête, le même contrôle.
  let descIA = descriptionDonnee && !String((saisi && saisi.description) || '').trim() ? descriptionDonnee : null;
  if (!descIA && ia && !(moteur && moteur.moteur === 'en-ligne') && !String((saisi && saisi.description) || '').trim()) {
    let api = moteur && moteur.api; if (!api) { try { api = (await moteurIA({ numero: article || null })).api; } catch (_) { api = null; } }
    // (24 déc.) Jusqu'à 3 de SES annonces vendues de la MÊME catégorie : son style, faits masqués (aucune ⇒ la demande d'avant).
    let exemples = []; try { if (M && typeof M.load === 'function') exemples = choisirExemplesVendus(ventesPourExemples(M.load, M.cleNum || undefined), { categorie: fiche().categorie, couleurs: COULEURS_VINTED, matieres: MATIERES_VINTED }); } catch (_) { exemples = []; }
    if (api) { try { descIA = await ecrireDescriptionIA({ api, v: fiche(), ctx, langue: lg, exemples }); } catch (_) { descIA = null; } }
  }
  return descIA ? proposerAnnonce({ props, saisi, ctx, gagnants, descriptionIA: descIA, motsIA: descIA.motsCles || null, defautsVus, etatIA }) : premier;
}

// Les N° portés par une VENTE prouvée (identité : la vente qui porte le N°), pour la fourchette « vu sur VRM ».
export function numerosVendus(load, cle) {
  const out = new Set();
  try { for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) out.add(cle(e.numero)); } catch (_) {}
  return out;
}

// (22 déc.) LES VENTES pour le prix de départ (src/publier/prixDepart.js) : SES ventes (le relevé `vrm_stats_ventes`, lignes
// [plateforme, compte, tx, ts, vente €, achat €, frais, titre, N°, …]) jointes à SES fiches PAR LE N° (identité, jamais le titre) —
// marque, catégorie, taille, état, modèle, photo, date de mise en ligne viennent de la fiche. Sans fiche ou sans prix : ne compte pas.
export function ventesPourPrix(load, cle = (x) => String(x == null ? '' : x).trim().toUpperCase()) {
  let rel = null, fiches = {};
  try { rel = load('vrm_stats_ventes', null); } catch (_) { rel = null; }
  try { fiches = load('vrm_fiches_neuves', {}) || {}; } catch (_) { fiches = {}; }
  const l = Array.isArray(rel) ? rel : rel && Array.isArray(rel.l) ? rel.l : [];
  const parNum = new Map(); for (const f of Object.values(fiches)) if (f && f.numero != null) parNum.set(cle(f.numero), f);
  const out = [];
  for (const r of l) {
    if (!Array.isArray(r)) continue;
    const prix = Number(r[4]); const num = r[8]; const ts = Number(r[3]);
    if (!(prix > 0) || num == null || num === '') continue;
    const f = parNum.get(cle(num)); if (!f) continue;
    const t0 = Date.parse(f.publieAt || f.creeAt || f.at || '');
    const tsMs = ts > 1e12 ? ts : ts * 1000;
    const jours = Number.isFinite(t0) && Number.isFinite(tsMs) && tsMs >= t0 ? Math.round((tsMs - t0) / 86400000) : null;
    out.push({ prix, ts: Number.isFinite(tsMs) && tsMs > 0 ? tsMs : null, marque: f.marque || '', categorie: f.categorie || '', taille: f.taille || '', etat: f.etat || '', modele: f.modele || '', titre: String(r[7] || f.titre || ''),
      photo: (Array.isArray(f.photos) && typeof f.photos[0] === 'string' && f.photos[0]) || (typeof f.photo === 'string' ? f.photo : ''), numero: String(num), jours });
  }
  return out;
}
