// L'ANNONCE COMPLÈTE (22 déc., annonce-complete) — la colle avec les lectures : le catalogue de Vinted capté par l'extension
// (marques, couleurs, champs de LA catégorie, arbre), puis src/publier/annonceVinted.js (pur, exécuté par le banc annonce-complete).
// Aucune clé, aucun serveur IA : l'IA est celle du navigateur (src/iaNavigateur.js), ou rien.
import { apiModele } from '../iaNavigateur.js';
import { lireMarquesVinted, lireCouleursVinted, lireChampsVinted } from './catalogueVintedLecture.js';
import { proposerAnnonce, ecrireDescriptionIA, CHAMPS_ANNONCE, motsQuiMarchent, motsDeLigne } from './annonceVinted.js';

// Le catalogue capté : { marques, couleurs, champs, feuilles } (chaque liste absente ⇒ celle du dépôt, dans annonceVinted.js).
export async function contexteAnnonce(M, { catalogId = '', feuilles = null } = {}) {
  const [mq, cl, ch] = await Promise.all([lireMarquesVinted(M).catch(() => null), lireCouleursVinted(M).catch(() => null), catalogId ? lireChampsVinted(M, catalogId).catch(() => null) : null]);
  const fl = Array.isArray(feuilles) ? feuilles.map((f) => f && f.chemin).filter(Boolean) : null;
  return { marques: mq && mq.marques ? mq.marques : null, couleurs: cl && typeof cl === 'object' ? cl : null, champs: ch && Array.isArray(ch.champs) ? ch.champs : null, feuilles: fl && fl.length ? fl : null };
}

// ── LE PACK IA (branche claude/pack-ia-22dec, autre chantier) : LE POINT D'ENTRÉE ─────────────────────────────────────
// Ordre de choix : l'IA de Chrome si elle est là, sinon le pack s'il est actif, sinon les règles. Le pack vit dans
// `src/iaPack.js` (pas encore fusionné : `import.meta.glob` rend {} sans le fichier, le build ne casse pas). Interface attendue :
//   export async function packActif()  → true seulement si SON abonnement au pack est actif (« pas su » = false) ;
//   export async function annonceParPack({ images: [Blob], fiche: {champ: valeur}, catalogue: { marques, couleurs, etats,
//       matieres, details }, consignes: { titreMax, descriptionMax, motsClesMax } })
//     → { champs?: { champ: { valeur, sur } }, description?: string, motsCles?: [string], photos?: [Blob] } | null.
// Tout ce qu'il rend passe par LES MÊMES filtres que l'IA de Chrome (catalogue, description fidèle, mots-clés vrais, marque peu
// sûre jamais posée, SA saisie jamais remplacée) : le pack propose, la règle tranche.
let _pack;
export async function chargerIaPack() {
  if (_pack !== undefined) return _pack;
  let mods = {}; try { mods = import.meta.glob('../iaPack.js'); } catch (_) { mods = {}; }
  const f = mods && mods['../iaPack.js'];
  if (typeof f !== 'function') return (_pack = null);
  try { const m = await f(); _pack = m && typeof m.annonceParPack === 'function' && typeof m.packActif === 'function' ? m : null; } catch (_) { _pack = null; }
  return _pack;
}
export async function sourceIA({ iaChrome = false, pack = null } = {}) {
  if (iaChrome) return 'chrome';
  const p = pack === undefined ? null : pack || (await chargerIaPack());
  if (p) { try { if (await p.packActif()) return 'pack'; } catch (_) {} }
  return 'regles';
}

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

// Les propositions champ par champ, IA du navigateur comprise (`ia` : on peut lui demander la description). `saisi` : SES champs.
export async function annonceComplete({ M = null, props = {}, saisi = {}, feuilles = null, ia = false, images = [] } = {}) {
  const catalogId = (saisi && saisi.catalogId) || (props.categorie && props.categorie.catalogId) || '';
  let ctx = null; try { ctx = await contexteAnnonce(M, { catalogId, feuilles }); } catch (_) { ctx = null; }
  let gagnants = [];
  try { if (M && typeof M.load === 'function') { const cleN = M.cleNum || ((x) => String(x == null ? '' : x).trim().toUpperCase()); const cat = (saisi && saisi.categorie) || (props.categorie && props.categorie.valeur) || ''; gagnants = motsQuiMarchent(ventesPourMots(M.load, cleN), cat); } } catch (_) { gagnants = []; }
  const premier = proposerAnnonce({ props, saisi, ctx, gagnants });
  const fiche = () => { const o = {}; for (const k of CHAMPS_ANNONCE) o[k] = String((saisi && saisi[k]) || '').trim() || (premier[k] ? premier[k].valeur : ''); o.details = premier.details ? premier.details.valeur : ''; return o; };
  const src = await sourceIA({ iaChrome: !!ia });
  if (src === 'pack') {
    // Le pack (sans Chrome, téléphone compris) : ses champs entrent comme des propositions de l'IA, puis les mêmes filtres.
    try { const p = await chargerIaPack(); const r = await p.annonceParPack({ images, fiche: fiche(), catalogue: { marques: ctx && ctx.marques, couleurs: ctx && ctx.couleurs }, consignes: { titreMax: 59, descriptionMax: 700, motsClesMax: 10 } });
      if (r && typeof r === 'object') {
        const p2 = { ...props }; for (const [k, x] of Object.entries(r.champs || {})) if (x && x.valeur && !(props[k] && props[k].sur)) p2[k] = { valeur: String(x.valeur), sur: x.sur === true, par: 'ia' };
        return proposerAnnonce({ props: p2, saisi, ctx, gagnants, descriptionIA: r.description ? { texte: String(r.description), par: 'ia' } : null, motsIA: Array.isArray(r.motsCles) ? r.motsCles : null });
      } } catch (_) {}
    return premier;
  }
  let descIA = null;
  if (src === 'chrome' && !String((saisi && saisi.description) || '').trim()) {
    try { descIA = await ecrireDescriptionIA({ api: apiModele(), v: fiche(), ctx }); } catch (_) { descIA = null; }
  }
  return descIA ? proposerAnnonce({ props, saisi, ctx, gagnants, descriptionIA: descIA, motsIA: descIA.motsCles || null }) : premier;
}

// Les N° portés par une VENTE prouvée (identité : la vente qui porte le N°), pour la fourchette « vu sur VRM ».
export function numerosVendus(load, cle) {
  const out = new Set();
  try { for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) out.add(cle(e.numero)); } catch (_) {}
  return out;
}
