// ── src/ebay/importVinted.js — « IMPORTER MES ANNONCES VINTED » EN UN GESTE (9 déc. 2026, lot ebay-import-reussite) ──
// Julien veut eBay « très simple ». L'import MANUEL : il coche ses annonces Vinted, VRM en fait des BROUILLONS eBay
// (`ebay_brouillons`, la ligne des brouillons d'eBay → Annonces — jamais une annonce publiée), il les relit, puis les
// publie une par une ou en sélection, d'un toucher, après UNE confirmation. (L'import AUTOMATIQUE Vinted → eBay est un
// autre chantier, `claude/vinted-vers-ebay-auto` : rien ici ne publie sans son toucher.)
//
// RÈGLES PURES (aucune lecture, aucune écriture) — exécutées par scripts/audit-ebay-import-reussite.cjs :
//   · `annoncesAImporter` : ce qui peut devenir un brouillon. EN LIGNE prouvée (la lecture du dressing, `enLigne` ;
//     « toujours chez moi » ne suffit pas), un N° lisible porté par UNE annonce, pas vendue (le verdict
//     `numerosDejaVendus`), PAS déjà sur eBay par IDENTITÉ (SKU `VRM-{n°}` de ses annonces en ligne et programmées, sur
//     tous ses comptes — `carteDejaSurEbay`), pas déjà en brouillon (même annonce Vinted ou même N°), pas la jumelle par
//     photo d'une autre, une photo, un prix lisible, et un prix AU-DESSUS de son plancher. Jamais par ressemblance.
//     « Pas su » sur une source ⇒ RIEN n'est proposé (et c'est dit).
//   · `prixImport` : le prix Vinted (son « + x % sur eBay » s'il l'a réglé ; 0 % par défaut), jamais sous son plancher.
//   · `gardePublication` : la garde AVANT chaque publication d'un brouillon (il a pu changer le prix) — LA règle du
//     prix (`gardePrixRegle`, src/gardePrix.js) : sous le plancher ou à 0 € ⇒ rien ne part, jamais confirmable ici.
//   · `publierLot` : un brouillon après l'autre, une requête à la fois, au plus `IMPORT_MAX_LOT` par geste ;
//     le PREMIER échec arrête tout et dit le geste ; un envoi « incertain » arrête aussi (jamais repris en douce).
//   · `premiereVenteEbay` : l'écran de réussite à la PREMIÈRE vente eBay prouvée — une fois, jamais deux.
import { photosAnnonce } from '../photosAnnonce.js';
import { gardeCentimes, gardePlancher, gardePrixRegle } from '../gardePrix.js';

// Le plafond par geste : celui de l'agent eBay (`AGENT_MAX_PAR_JOUR`, src/agentEbay.js — 20), le seul plafond de
// publication d'eBay que VRM tient déjà (audit-ebay-import-reussite vérifie que les deux restent égaux).
export const IMPORT_MAX_LOT = 20;

// Les raisons d'une annonce écartée (l'écran les dit une fois, par nombre — tr('eimp.raison.<clé>')).
export const RAISONS_IMPORT = Object.freeze(['pas-en-ligne', 'sans-numero', 'numero-double', 'vendue', 'deja-ebay', 'brouillon', 'jumelle', 'sans-photo', 'photos-manquent', 'sans-prix', 'sous-plancher']);

const estSet = (s) => !!(s && typeof s.has === 'function');
const estMap = (m) => !!(m && typeof m.get === 'function');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const prixNombre = (v) => { const n = Number(typeof v === 'object' && v ? v.amount : String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null; };

// Le plancher de chaque N° (clé `cle`) en centimes, par LA règle (`gardePlancher` : le prix mini, sinon ta règle générale).
// `parNum` : la carte des planchers d'eBay (`planchersAPublier(...).parNum`, src/ebay/automatismes.js : { clé: [miniC, achatC] }).
// Rend clé → { c, de } (absente = aucun plancher : ni prix mini ni achat connus — « aucun plancher » n'est pas « pas lu »).
export function planchersParNum(parNum) {
  const out = new Map();
  for (const [k, v] of Object.entries(obj(parNum) || {})) {
    const p = gardePlancher(Array.isArray(v) ? v[0] : null, Array.isArray(v) ? v[1] : null);
    if (p) out.set(k, p);
  }
  return out;
}

// Le prix eBay d'un import : le prix Vinted (majoré s'il l'a réglé), jamais sous son plancher.
//   prixVinted : nombre / « 45,50 » / { amount } ; majorer(p) : son « + x % » (absent ⇒ le prix tel quel) ; plancher : { c, de } | null.
// Rend { prix } ou { prix: null, raison: 'sans-prix' | 'sous-plancher', plancherC }.
export function prixImport(prixVinted, { majorer = null, plancher = null } = {}) {
  const p0 = prixNombre(prixVinted);
  if (p0 == null) return { prix: null, raison: 'sans-prix' };
  const pm = typeof majorer === 'function' ? prixNombre(majorer(p0)) : p0;
  const prix = pm == null ? p0 : pm;
  const c = gardeCentimes(prix);
  // La règle du prix, en mode « à la main » mais SANS confirmation possible : un prix sous le plancher ne part pas.
  const g = gardePrixRegle({ prixC: c, actuelC: c, plancher, mode: 'main', confirmeC: null });
  if (g.raisons.includes('zero')) return { prix: null, raison: 'sans-prix' };
  if (g.raisons.includes('plancher')) return { prix: null, raison: 'sous-plancher', plancherC: g.plancherC };
  return { prix };
}

// La garde AVANT de publier UN brouillon : son prix (il a pu le changer) contre son plancher. Rend { ok } ou
// { ok: false, raison: 'zero' | 'plancher', plancherC }. Jamais confirmable : « son plancher n'est jamais franchi ».
export function gardePublication(prixBrouillon, plancher) {
  const c = gardeCentimes(prixBrouillon);
  const g = gardePrixRegle({ prixC: c, actuelC: c, plancher, mode: 'main', confirmeC: null });
  if (!(c > 0) || g.raisons.includes('zero')) return { ok: false, raison: 'zero', plancherC: g.plancherC };
  if (g.raisons.includes('plancher')) return { ok: false, raison: 'plancher', plancherC: g.plancherC };
  return { ok: true };
}

// ── CE QUI PEUT ÊTRE IMPORTÉ ───────────────────────────────────────────────────────────────────────────────
//  paires      [{ id, num, title, prix, photos, cover }]     — la source partagée (`useEbayPaires`)
//  enLigne     Set des annonces Vinted EN LIGNE (null = pas su, undefined = en cours)
//  doubles     Map clé du N° → nombre d'annonces en ligne qui le portent
//  ventes      le verdict `numerosDejaVendus` ({ vendus: Map, pasSu, enCours })
//  dejaSurEbay Map clé du N° → { etat } (annonces eBay en ligne + programmées, tous comptes, jumelles comprises)
//  ebayLu      true : les annonces eBay ET les programmées ont été LUES (sinon `dejaSurEbay` ne prouve rien) ;
//              false : pas su ; undefined : en cours
//  brouillons  { id: brouillon } (undefined en cours · null pas su)
//  jumelles    Map id → { gardeId } (`jumellesParPhoto`)
//  planchers   Map clé du N° → { c, de } (`planchersParNum`) ; absent = aucun plancher connu
//  majorer     son « + x % sur eBay » (fonction) ; cle : la clé d'un N° (`cleNum`, l'app et l'extension)
// Rend { etat: 'en-cours' } · { etat: 'pas-su', pasSu: [clés] } · { etat: 'lu', liste, ecartees }.
export function annoncesAImporter(o) {
  const x = o || {};
  const cle = typeof x.cle === 'function' ? x.cle : (v) => String(v == null ? '' : v).trim().toUpperCase();
  if (x.paires === undefined || x.enLigne === undefined || x.ventes === undefined || x.ebayLu === undefined || x.brouillons === undefined) return { etat: 'en-cours' };
  if (x.ventes && x.ventes.enCours) return { etat: 'en-cours' };
  // (29 déc., revue) les prix mini : `undefined` = pas encore lus (nuage pas prêt), `null` = calcul raté — jamais « aucun prix mini ».
  if (x.planchers === undefined && 'planchers' in x) return { etat: 'en-cours' };
  const pasSu = [];
  if (!Array.isArray(x.paires)) pasSu.push('annonces');
  if (!estSet(x.enLigne)) pasSu.push('vinted');
  if (!x.ventes || !estMap(x.ventes.vendus) || (Array.isArray(x.ventes.pasSu) && x.ventes.pasSu.length)) pasSu.push('ventes');
  if (x.ebayLu !== true || !estMap(x.dejaSurEbay)) pasSu.push('ebay');
  if (!obj(x.brouillons)) pasSu.push('brouillons');
  if (x.planchers === null) pasSu.push('planchers');
  if (pasSu.length) return { etat: 'pas-su', pasSu };

  // Ce qui est déjà en brouillon : par l'IDENTITÉ de l'annonce Vinted (`pairId`) et par N° (un brouillon pas encore parti).
  const brPaire = new Set(), brNum = new Set();
  for (const b of Object.values(x.brouillons)) {
    if (!b || typeof b !== 'object') continue;
    if (b.pairId) brPaire.add(String(b.pairId));
    const k = b.numero != null ? cle(b.numero) : '';
    if (k && (!b.etatBrouillon || b.etatBrouillon === 'brouillon')) brNum.add(k);
  }
  // Un N° porté par DEUX annonces en ligne : aucune des deux (le SKU en désignerait deux, §5).
  const parCle = new Map();
  for (const p of x.paires) {
    if (!p || !x.enLigne.has(String(p.id))) continue;
    const k = p.num != null ? cle(p.num) : ''; if (!k) continue;
    const s = parCle.get(k) || new Set(); s.add(String(p.id)); parCle.set(k, s);
  }
  const ecartees = {};
  const ecarte = (r) => { ecartees[r] = (ecartees[r] || 0) + 1; };
  const liste = [], vus = new Set();
  for (const p of x.paires) {
    if (!p || p.id == null) continue;
    const id = String(p.id);
    if (vus.has(id)) continue; vus.add(id);
    if (!x.enLigne.has(id)) { ecarte('pas-en-ligne'); continue; }
    const k = p.num != null ? cle(p.num) : '';
    if (!k) { ecarte('sans-numero'); continue; }
    const n2 = Math.max((parCle.get(k) || new Set()).size, estMap(x.doubles) ? Number(x.doubles.get(k)) || 0 : 0);
    if (n2 > 1) { ecarte('numero-double'); continue; }
    if (x.ventes.vendus.get(k)) { ecarte('vendue'); continue; }
    if (x.dejaSurEbay.get(k)) { ecarte('deja-ebay'); continue; }
    if (brPaire.has(id) || brNum.has(k)) { ecarte('brouillon'); continue; }
    const j = estMap(x.jumelles) ? x.jumelles.get(id) : null;
    if (j && j.gardeId && String(j.gardeId) !== id) { ecarte('jumelle'); continue; }
    if (!((Array.isArray(p.photos) && p.photos.length) || p.cover)) { ecarte('sans-photo'); continue; }
    // (27 déc., Julien : « ça a capté qu'une photo sur les 14 ») « Prête » = TOUTES ses photos sont là ; sinon écartée, avec le geste.
    if (photosAnnonce({ page: p.photos, couverture: p.cover, attendu: p.nPhotos }).complete !== true) { ecarte('photos-manquent'); continue; }
    const px = prixImport(p.prix, { majorer: x.majorer, plancher: estMap(x.planchers) ? x.planchers.get(k) || null : null });
    if (px.prix == null) { ecarte(px.raison); continue; }
    liste.push({ id, num: String(p.num), cle: k, titre: String(p.title || ''), prix: px.prix, prixVinted: prixNombre(p.prix), cover: p.cover || (Array.isArray(p.photos) ? p.photos[0] : null) || null, nPhotos: (p.photos || []).length, paire: p });
  }
  return { etat: 'lu', liste, ecartees };
}

// Les coches qui comptent : celles encore dans la liste, dans l'ordre de la liste, au plus `max` (le plafond du geste).
export function lotAImporter(liste, coches, max = IMPORT_MAX_LOT) {
  const c = coches instanceof Set ? coches : new Set(coches || []);
  const choisies = (Array.isArray(liste) ? liste : []).filter((l) => l && c.has(l.id));
  return { lot: choisies.slice(0, Math.max(0, max)), reste: Math.max(0, choisies.length - Math.max(0, max)) };
}

// ── CRÉER LES BROUILLONS, PUBLIER LA SÉLECTION ─────────────────────────────────────────────────────────────
// Un après l'autre : `faire(element)` rend { ok: true, ... } · { ok: false, incertain?, raison, geste } ; on attend
// chaque réponse (une requête à la fois). Le PREMIER échec ARRÊTE le lot : rien d'autre ne part, et le bilan dit
// lequel, pourquoi, et le geste. `avant(element)` (facultatif) est une garde qui peut refuser sans rien envoyer.
// Rend { faits: [...], arret: { element, raison, geste, incertain } | null, restants: n, total }.
// (11 déc., lot ebay-publier) `suite: true` (Publier les brouillons en série, Julien : « un résultat par article ») :
// un REFUS NET (la garde, ou eBay qui dit non) est noté dans `refus` et la file passe au suivant ; un « incertain »
// (coupure, eBay muet : peut-être partie) ARRÊTE toujours tout. Sans `suite` : le premier échec arrête (l'import).
export async function publierLot(elements, { faire, avant = null, max = IMPORT_MAX_LOT, surPas = null, suite = false } = {}) {
  const L = (Array.isArray(elements) ? elements : []).slice(0, Math.max(0, max));
  const faits = [], refus = [];
  for (let i = 0; i < L.length; i++) {
    const e = L[i];
    if (typeof surPas === 'function') { try { surPas(i + 1, L.length, e); } catch (_) {} }
    if (typeof avant === 'function') {
      const g = avant(e);
      if (g && g.ok === false) {
        const a = { element: e, raison: g.raison || 'refus', geste: g.geste || '', plancherC: g.plancherC ?? null, incertain: false };
        if (suite) { refus.push(a); continue; }
        return { faits, refus, arret: a, restants: L.length - i, total: L.length };
      }
    }
    let r;
    try { r = await faire(e); } catch (err) { r = { ok: false, incertain: true, raison: 'erreur' }; }
    if (r && r.ok === true) { faits.push({ element: e, ...r }); continue; }
    const a = { element: e, raison: (r && r.raison) || 'refus', geste: (r && r.geste) || '', incertain: !!(r && r.incertain), detail: (r && r.detail) || '' };
    if (suite && !a.incertain) { refus.push(a); continue; }
    return { faits, refus, arret: a, restants: L.length - i, total: L.length };
  }
  return { faits, refus, arret: null, restants: 0, total: L.length };
}

// L'écran de réussite (la première vente eBay) : src/ebay/premiereVente.js (léger : la coque le lit au démarrage).
export { CLE_PREMIERE_VENTE_EBAY, premiereVenteEbay, marqueurPremiereVente } from './premiereVente.js';
