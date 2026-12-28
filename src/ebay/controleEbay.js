// ════════════════════════════════════════════════════════════════════════════
// LE CONTRÔLE eBAY — AVANT, PENDANT ET APRÈS UNE PUBLICATION (28 déc. 2026, lot v18-ebay2)
// Julien : « sur eBay, essaye d'améliorer tout ça ». Cinq règles PURES (aucun appel, aucune écriture) :
//   a. `bilanPhotosEnvoi`   — « 14 photos sur 14 vont partir » ; moins que l'annonce Vinted ⇒ BLOQUÉ, raison + geste ;
//   b. `planRenvoiPhotos`   — après la publication, les photos relues chez eBay : il en manque ⇒ les seules MANQUANTES,
//                             dans l'ordre (ce qui est prouvé, jamais deviné : « pas su lesquelles » ⇒ rien ne part) ;
//   c. `differencesVintedEbay` + `correctionDe` — un article sur les deux sites, relié par IDENTITÉ seulement (le lien
//                             posé `itemId → annonce Vinted`, ou le SKU `VRM-{n°}` porté par UNE seule fiche), jamais par
//                             le titre (§5) ; la correction est un PLAN, envoyé seulement sur SON toucher, dans le SENS
//                             qu'il choisit — jamais seule ;
//   d. `controleAspects`    — les caractéristiques obligatoires d'eBay qui manquent, TOUTES nommées avant l'envoi ;
//   e. `completudeBrouillon`, `planPublierPrets` — les brouillons rangés par complétude ; « Publier les N prêts » ne prend
//                             QUE les complets, dans les plafonds (lot, quota eBay de VRM), livraison payée par
//                             l'ACHETEUR (§2.8 : jamais « livraison gratuite », jamais une étiquette achetée).
// ════════════════════════════════════════════════════════════════════════════
import { validerAspects } from './aspectsPublication.js';

export const PHOTOS_EBAY_PLAFOND = 24;   // eBay prend 24 photos au plus par annonce
export const PRETS_PAR_GESTE = 20;       // la série d'un toucher (IMPORT_MAX_LOT)
export const PRETS_QUOTA_PROCHE = 5;     // quota eBay de VRM proche ou pas su : une petite série

const URL_OK = /^https?:\/\/\S{4,}$/;
const urls = (l) => (Array.isArray(l) ? l : []).map((u) => String(u == null ? '' : u).trim()).filter((u) => URL_OK.test(u));
const nombre = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const cleNumDefaut = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
export const numDeSkuDefaut = (sku) => { const m = /^VRM-(?!LOT)([A-Z]*\d+)$/i.exec(String(sku || '').trim()); return m ? m[1] : ''; };

// ── a. AVANT L'ENVOI : combien de photos partent, sur combien l'annonce Vinted en a ──────────────────────────────────
// `total` : les photos de l'annonce Vinted (null = pas su) · `envoi` : les adresses qui partiraient, dans l'ordre ·
// `retirees` : celles qu'IL a retirées à la main (pas un manque) · `choix` : SON « Publier avec ces photos ».
// Rend { cle, n, total, manque, bloque } — cle : 'complet' · 'manque' · 'choisi' · 'pas-su' · 'aucune'.
export function bilanPhotosEnvoi({ total = null, envoi = [], retirees = 0, choix = false } = {}) {
  const l = urls(envoi).slice(0, PHOTOS_EBAY_PLAFOND);
  const n = l.length;
  if (!n) return { cle: 'aucune', n: 0, total: nombre(total), manque: null, bloque: true, photos: [] };
  const t = nombre(total);
  if (t == null || t <= 0) return { cle: 'pas-su', n, total: null, manque: null, bloque: false, photos: l };
  const attendu = Math.min(PHOTOS_EBAY_PLAFOND, Math.max(0, t - Math.max(0, Number(retirees) | 0)));
  if (n >= attendu) return { cle: 'complet', n, total: Math.min(t, PHOTOS_EBAY_PLAFOND), manque: 0, bloque: false, photos: l };
  if (choix === true) return { cle: 'choisi', n, total: Math.min(t, PHOTOS_EBAY_PLAFOND), manque: attendu - n, bloque: false, photos: l };
  return { cle: 'manque', n, total: Math.min(t, PHOTOS_EBAY_PLAFOND), manque: attendu - n, bloque: true, photos: l };
}

// ── b. APRÈS L'ENVOI : les photos relues chez eBay, et le renvoi des seules manquantes ────────────────────────────────
// `voulues` : les photos de l'article (Vinted), dans l'ordre · `envoyees` : celles que VRM a envoyées (le brouillon
// publié ; null = pas su) · `lues` : les photos de l'annonce relues chez eBay (liste, ou leur nombre).
// eBay héberge chaque photo sous SA propre adresse : on ne peut pas reconnaître une photo par son adresse. Ce qui est
// prouvé : eBay a EXACTEMENT ce que VRM a envoyé (même nombre) et l'envoi était le DÉBUT de la liste voulue ⇒ les
// manquantes sont la suite, dans l'ordre. Tout autre cas ⇒ « pas su lesquelles » : rien ne part, le geste est dit.
export function planRenvoiPhotos({ voulues = [], envoyees = null, lues = null } = {}) {
  const vo = urls(voulues).slice(0, PHOTOS_EBAY_PLAFOND);
  const k = Array.isArray(lues) ? urls(lues).length : nombre(lues);
  if (k == null) return { cle: 'pas-su', nLues: null, nVoulues: vo.length, manquantes: [] };
  if (!vo.length) return { cle: 'pas-su', nLues: k, nVoulues: 0, manquantes: [] };
  if (k >= vo.length) return { cle: 'complet', nLues: k, nVoulues: vo.length, manquantes: [] };
  const en = envoyees == null ? null : urls(envoyees);
  const prefixe = en && en.length === k && en.every((u, i) => u === vo[i]);
  if (!prefixe) return { cle: 'pas-su-lesquelles', nLues: k, nVoulues: vo.length, manquantes: [] };
  return { cle: 'renvoyer', nLues: k, nVoulues: vo.length, manquantes: vo.slice(k), nVu: k };
}
// Le corps du renvoi (action `ajouterphotos` de la route eBay : le nombre vu exigé, ajoutées À LA SUITE, relues après).
export function corpsRenvoi(plan, itemId) {
  if (!plan || plan.cle !== 'renvoyer' || !plan.manquantes.length || !/^\d{6,19}$/.test(String(itemId || ''))) return null;
  return { action: 'ajouterphotos', itemId: String(itemId), photos: plan.manquantes.slice(), nVu: plan.nVu, confirme: true };
}

// ── c. VINTED ET eBAY DIFFÉRENTS : par identité seulement ────────────────────────────────────────────────────────────
// `articles` : [{ id, uid, num, titre, prix, photos, nPhotos }] (annonces Vinted) ·
// `annonces` : [{ itemId, title, price, currency, sku, photos, nPhotos }] (annonces eBay en ligne) ·
// `liens` : { [itemId]: idAnnonceVinted } (posés par une publication ou SON toucher) · `numDe(annonce)` : le N° de son
// SKU (« VRM-123 ») · `cleNum` : l'identité d'un N°. Un N° porté par deux annonces Vinted, ou par deux annonces eBay,
// ne désigne personne (« mieux vaut un blanc qu'un faux ») : rien n'est comparé.
const titreNet = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const cents = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const nPhotosDe = (x) => { const l = urls(x && x.photos); if (l.length) return l.length; const n = nombre(x && x.nPhotos); return n != null && n > 0 ? n : null; };
export const CHAMPS_DIFF = Object.freeze(['titre', 'prix', 'photos']);
export function differencesVintedEbay({ articles = [], annonces = [], liens = {}, numDe = (a) => numDeSkuDefaut(a && a.sku), cleNum = cleNumDefaut } = {}) {
  const arts = (Array.isArray(articles) ? articles : []).filter((a) => a && a.id != null);
  const parId = new Map(arts.map((a) => [String(a.id), a]));
  const parNum = new Map();
  for (const a of arts) { const k = a.num != null && String(a.num).trim() ? cleNum(a.num) : ''; if (!k) continue; parNum.set(k, parNum.has(k) ? null : a); }
  const ann = (Array.isArray(annonces) ? annonces : []).filter((x) => x && /^\d{6,19}$/.test(String(x.itemId || '')));
  const numEbay = new Map();
  for (const x of ann) { const n0 = numDe(x); const k = n0 ? cleNum(n0) : ''; if (k) numEbay.set(k, (numEbay.get(k) || 0) + 1); }
  const lignes = [], ecartees = [];
  for (const x of ann) {
    const id = String(x.itemId);
    const lie = liens && liens[id] != null ? parId.get(String(liens[id])) : null;
    let art = lie || null, par = lie ? 'lien' : '';
    if (!art) {
      const n0 = numDe(x); const k = n0 ? cleNum(n0) : '';
      if (!k) { ecartees.push({ itemId: id, raison: 'sans-identite' }); continue; }
      if (numEbay.get(k) > 1) { ecartees.push({ itemId: id, raison: 'numero-double-ebay', num: k }); continue; }
      const a = parNum.get(k);
      if (a === null) { ecartees.push({ itemId: id, raison: 'numero-double-vinted', num: k }); continue; }
      if (!a) { ecartees.push({ itemId: id, raison: 'pas-sur-vinted', num: k }); continue; }
      art = a; par = 'sku';
    }
    const champs = [];
    const tv = titreNet(art.titre), te = titreNet(x.title);
    if (tv && te && tv.slice(0, 80) !== te) champs.push({ champ: 'titre', vinted: tv, ebay: te });
    const devise = String(x.currency || 'EUR').toUpperCase();
    const pv = cents(art.prix), pe = cents(x.price);
    if (devise === 'EUR' && pv != null && pe != null && pv !== pe) champs.push({ champ: 'prix', vinted: pv / 100, ebay: pe / 100 });
    const nv = nPhotosDe(art), ne = nPhotosDe(x);
    if (nv != null && ne != null && Math.min(nv, PHOTOS_EBAY_PLAFOND) !== ne) champs.push({ champ: 'photos', vinted: Math.min(nv, PHOTOS_EBAY_PLAFOND), ebay: ne });
    if (champs.length) lignes.push({ itemId: id, articleId: String(art.id), uid: art.uid != null ? String(art.uid) : '', num: art.num != null ? cleNum(art.num) : '', par, prixVinted: pv != null ? pv / 100 : null, titre: tv || te, photo: urls(art.photos)[0] || urls(x.photos)[0] || '', champs, devise });
  }
  return { lignes, ecartees };
}
// LA correction d'UN champ d'UNE ligne, dans le sens qu'IL a choisi ('versEbay' : eBay prend la valeur de Vinted ;
// 'versVinted' : Vinted prend celle d'eBay). Un PLAN : la page l'envoie seulement sur son toucher.
// Rend { site:'ebay', corps } · { site:'vinted', geste:'modifier', args } · { refus: cle }.
export function correctionDe(ligne, champ, sens, { plan = null } = {}) {
  if (!ligne || !Array.isArray(ligne.champs)) return { refus: 'ligne' };
  const c = ligne.champs.find((x) => x.champ === champ);
  if (!c) return { refus: 'champ' };
  if (sens !== 'versEbay' && sens !== 'versVinted') return { refus: 'sens' };
  if (champ === 'photos') {
    if (sens === 'versVinted') return { refus: 'photos-vers-vinted' };
    if (c.ebay > c.vinted) return { refus: 'photos-en-plus' };
    const corps = corpsRenvoi(plan, ligne.itemId);
    return corps ? { site: 'ebay', corps } : { refus: (plan && plan.cle) || 'pas-su-lesquelles' };
  }
  if (sens === 'versEbay') {
    if (champ === 'titre') return { site: 'ebay', corps: { action: 'modifierannonce', itemId: ligne.itemId, title: c.vinted.slice(0, 80), expectedTitle: c.ebay, confirme: true } };
    return { site: 'ebay', corps: { action: 'modifierannonce', itemId: ligne.itemId, price: c.vinted.toFixed(2), expectedPrice: c.ebay.toFixed(2), confirme: true } };
  }
  if (!/^\d{4,15}$/.test(String(ligne.articleId))) return { refus: 'annonce-vinted' };
  if (champ === 'titre') return { site: 'vinted', geste: 'modifier', compte: ligne.uid, args: { id: ligne.articleId, titre: c.ebay, ...(ligne.prixVinted != null ? { prixAvant: ligne.prixVinted } : {}) } };
  return { site: 'vinted', geste: 'modifier', compte: ligne.uid, args: { id: ligne.articleId, prix: c.ebay, prixAvant: c.vinted } };
}

// ── d. LES CARACTÉRISTIQUES OBLIGATOIRES, NOMMÉES AVANT L'ENVOI ────────────────────────────────────────────────────
// `attributs` : la forme de `lireAspects` (catégorie lue chez eBay) · `valeurs` : { nom: valeur(s) }.
// Rend { manquent: [noms], autres: [problèmes validerAspects], pret, requis }.
export function controleAspects(attributs, valeurs) {
  const at = Array.isArray(attributs) ? attributs.filter((a) => a && a.nom) : [];
  const pb = validerAspects(at, valeurs || {});
  const manquent = pb.filter((p) => p.cle === 'manque').map((p) => p.nom);
  const autres = pb.filter((p) => p.cle !== 'manque');
  return { manquent, autres, pret: at.length > 0 && !pb.length, requis: at.filter((a) => a.requis === true).length };
}

// ── e. LES BROUILLONS PRÊTS ────────────────────────────────────────────────────────────────────────────────────────
// Ce qui est vérifiable dans le brouillon lui-même (la page garde EN PLUS la règle complète `itemDeBrouillon`).
// La livraison : gérée par eBay (l'acheteur paie à eBay, eBay fournit l'étiquette) ou SA règle d'expédition ; un
// brouillon qui dirait « gratuite » ou porterait un coût d'envoi à VRM n'est jamais prêt (§2.8).
export function livraisonPayeeParAcheteur(d) {
  const l = d && d.livraison;
  if (d && (d.livraisonGratuite === true || d.freeShipping === true)) return false;
  if (!l) return true;
  if (l.gratuite === true || l.freeShipping === true || l.mode === 'gratuite' || l.etiquette === 'vrm' || l.acheterEtiquette === true) return false;
  if (l.mode === 'politique') return /^\d{6,19}$/.test(String(l.politique || ''));
  return l.mode == null || l.mode === 'geree';
}
export const POINTS_COMPLETUDE = Object.freeze(['titre', 'prix', 'etat', 'categorie', 'caracteristiques', 'photos', 'livraison']);
export function completudeBrouillon(d) {
  const manque = [];
  if (!d || typeof d !== 'object') return { faits: 0, total: POINTS_COMPLETUDE.length, pct: 0, manque: POINTS_COMPLETUDE.slice(), complet: false };
  if (!titreNet(d.titre)) manque.push('titre');
  if (cents(d.prix) == null) manque.push('prix');
  if (!/^\d{4}$/.test(String(d.etat == null ? '' : d.etat))) manque.push('etat');
  const cat = d.categorie || {};
  if (!cat.id) manque.push('categorie');
  const asp = d.aspects || {};
  const vide = (v) => (Array.isArray(v) ? !v.some((x) => String(x || '').trim()) : !String(v == null ? '' : v).trim());
  if (!cat.id || (Array.isArray(cat.requis) && cat.requis.some((n) => vide(asp[n])))) manque.push('caracteristiques');
  const ph = urls(d.photos);
  if (!ph.length || (Number(d.photosTotal) > ph.length)) manque.push('photos');
  if (!livraisonPayeeParAcheteur(d)) manque.push('livraison');
  const total = POINTS_COMPLETUDE.length, faits = total - manque.length;
  return { faits, total, pct: Math.round((faits / total) * 100), manque, complet: !manque.length };
}
export function trierParCompletude(liste) {
  return (Array.isArray(liste) ? liste : []).filter(Boolean).map((d) => ({ d, c: completudeBrouillon(d) }))
    .sort((x, y) => (y.c.faits - x.c.faits) || ((y.d.majLe || 0) - (x.d.majLe || 0)) || String(x.d.id).localeCompare(String(y.d.id)));
}
// `quota` : { niveau:'ok'|'proche'|'epuise', panne } (le quota eBay de TOUT VRM, src/ebay/quotaEbay.js) ; undefined/null
// = pas su ⇒ une petite série seulement. `estPret(d)` : la règle complète de la page (`itemDeBrouillon(d)` sans erreur).
export function planPublierPrets(brouillons, { quota, max = PRETS_PAR_GESTE, estPret = () => true } = {}) {
  const tous = (Array.isArray(brouillons) ? brouillons : Object.values(brouillons || {})).filter((d) => d && d.id);
  const ouverts = tous.filter((d) => !d.etatBrouillon || d.etatBrouillon === 'brouillon');
  const ecartes = [];
  const prets = [];
  for (const { d, c } of trierParCompletude(ouverts)) {
    if (d.envoi && d.envoi.incertain === true) { ecartes.push({ id: d.id, raison: 'incertain' }); continue; }
    if (!c.complet) { ecartes.push({ id: d.id, raison: 'incomplet', manque: c.manque }); continue; }
    let ok = false; try { ok = estPret(d) === true; } catch (_) { ok = false; }
    if (!ok) { ecartes.push({ id: d.id, raison: 'regle' }); continue; }
    prets.push(d);
  }
  const q = quota && typeof quota === 'object' ? quota : null;
  if (q && (q.niveau === 'epuise' || q.panne === true)) return { prets, lot: [], plafond: 0, raison: 'quota', ecartes };
  const plafond = Math.max(0, Math.min(Number(max) || 0, PRETS_PAR_GESTE, q && q.niveau === 'ok' ? PRETS_PAR_GESTE : PRETS_QUOTA_PROCHE));
  return { prets, lot: prets.slice(0, plafond), plafond, raison: prets.length > plafond ? (q && q.niveau === 'ok' ? 'lot' : 'quota-prudent') : '', ecartes };
}
