// ── L'ARTICLE EN ATTENTE SUR LES AUTRES SITES (29 nov., lot en-attente-2) ──────────────────────────────────────────
// Ce que la fiche de l'article doit LIRE pour dire son état sur Leboncoin, Vestiaire et eBay, et préparer son brouillon eBay.
// Les règles (identité, proposition, états) sont dans src/enAttente.js ; ici, seulement les lectures et le geste eBay.
// Lectures projetées (§4.4), une lecture ratée ⇒ `null` (« pas su » : un lien posé reste « posté », jamais « en ligne »).
// `M` : le module App (ou les dépendances du banc). Tout ce que l'app ne fournit pas ⇒ « pas su ».
import { descriptionAvecReference } from '../enAttente.js';

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const str = (v) => String(v == null ? '' : v).trim();

// Rend { leboncoin: { ids: Set, titres } | null, vestiaire: { ids: Set, titres } | null, ebay: Set(cleN) | null, ebayIds: Set(itemId) | null,
//        empreintes: { leboncoin: {…} | null, vestiaire: {…} | null }, marques: { leboncoin: { [adId]: N° } | null, vestiaire: … } }.
export async function lireSitesArticle(M) {
  if (M && typeof M.lireSitesEA === 'function') return M.lireSitesEA();
  const lbc = (async () => {
    try {
      const ls = await M.lbcListingsSession();
      const ra = await M.lireBaseRelue(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=accounts:data->accounts`);
      if (!ls || !ls.items || !Array.isArray(ra)) return null;
      // `lbc_listings` garde aussi des annonces d'AUTRES vendeurs vues en naviguant : seules SES annonces (un compte
      // Leboncoin connecté chez lui) ou celles qu'il a reliées comptent.
      const siens = new Set([...M.comptesLbcSession((ra[0] && ra[0].accounts) || {})].map(M.idCompteLbcApp));
      const liens = M.load('vrm_lbc_liens', {}) || {};
      const ids = new Set(), titres = {};
      for (const ad of Object.values(ls.items)) {
        if (!ad || ad.id == null || !M.annonceLbcEnVente(ad, new Set())) continue;
        // (14 déc.) Absente de la dernière lecture complète de son compte ⇒ plus en ligne (src/enLigneLbc.js).
        if (typeof M.vueDansLectureLbc === 'function' && M.vueDansLectureLbc(ad, ls.lectures || {}) === false) continue;
        const id = String(ad.id);
        if (!siens.has(M.idCompteLbcApp(ad.account || ad.lbcUser || '')) && !str(liens[id])) continue;
        ids.add(id); titres[id] = str(ad.subject || ad.title || ad.titre);
      }
      return { ids, titres };
    } catch (_) { return null; }
  })();
  const vc = (async () => {
    try {
      const r = await M.lireBaseRelue(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items`);
      if (!Array.isArray(r)) return null;
      const items = objet(r[0] && r[0].items) || {};
      const ids = new Set(), titres = {};
      for (const [id, it] of Object.entries(items)) { ids.add(String(id)); titres[id] = str(it && (it.titre || it.title || it.name)); }
      return { ids, titres };
    } catch (_) { return null; }
  })();
  const eb = (async () => { try { const e = await M.lireEbayEnLigne(); return e && e.nums instanceof Set ? e : null; } catch (_) { return null; } })();
  // Les empreintes des photos des annonces Leboncoin / Vestiaire (écrites par l'extension, 5.384) : la PROPOSITION seulement.
  const emp = (async () => {
    try {
      const r = await M.lireBaseRelue(`${M.SUPABASE_URL}/rest/v1/app_data?id=in.(photo_empreinte_lbc,photo_empreinte_vc)&select=id,a:data->payload->annonces`);
      if (!Array.isArray(r)) return { leboncoin: null, vestiaire: null };
      const de = (k) => { const x = r.find((y) => y && y.id === k); return x ? (objet(x.a) || {}) : {}; };
      return { leboncoin: de('photo_empreinte_lbc'), vestiaire: de('photo_empreinte_vc') };
    } catch (_) { return { leboncoin: null, vestiaire: null }; }
  })();
  // (30 nov., marque-lue) Les marques invisibles LUES par l'extension (5.469.0) sur SES photos Leboncoin / Vestiaire : une identité.
  const mq = (async () => {
    try {
      // (9 déc., filigrane-v2, extension 5.584 `marquev2`) eBay aussi : `photo_marque_ebay`.
      const r = await M.lireBaseRelue(`${M.SUPABASE_URL}/rest/v1/app_data?id=in.(photo_marque_lbc,photo_marque_vc,photo_marque_ebay)&select=id,m:data->payload->marques`);
      const { marquesSitesDe } = await import('./marquesLues.js');
      return marquesSitesDe(Array.isArray(r) ? r : null);
    } catch (_) { return { leboncoin: null, vestiaire: null, ebay: null }; }
  })();
  const [leboncoin, vestiaire, ebayLu, empreintes, marques] = await Promise.all([lbc, vc, eb, emp, mq]);
  const ebay = ebayLu ? ebayLu.nums : null;
  const ebayIds = ebayLu && ebayLu.ids instanceof Set ? { ids: ebayLu.ids } : null;
  // Une empreinte d'annonce qui n'est pas (ou plus) dans SES annonces lues n'est jamais proposée.
  const garder = (e, l) => (e && l ? Object.fromEntries(Object.entries(e).filter(([id]) => l.ids.has(String(id)))) : null);
  return { leboncoin, vestiaire, ebay, ebayIds: ebayIds ? ebayIds.ids : null, empreintes: { leboncoin: garder(empreintes.leboncoin, leboncoin), vestiaire: garder(empreintes.vestiaire, vestiaire) },
    marques: { leboncoin: garder(marques.leboncoin, leboncoin), vestiaire: garder(marques.vestiaire, vestiaire), ebay: garder(marques.ebay, ebayIds) } };
}

// ── LE BROUILLON eBAY D'UN ARTICLE EN ATTENTE ─────────────────────────────────────────────────────────────────────
// Sur SON toucher confirmé (le prix montré est celui envoyé). Les photos de SA ligne studio sont envoyées chez eBay
// (`appelEbay({ action: 'photo' })`, la route existante — elles deviennent des photos hébergées par eBay), puis le brouillon
// part par LE chemin de « Publier partout » (`preparerBrouillonPartout`) : SKU `VRM-{N°}` = l'identité (§5), livraison gérée
// par eBay (§2.8 : aucune étiquette achetée, jamais « livraison gratuite »), un BROUILLON — la mise en ligne reste celle de
// ses brouillons eBay (frais annoncés, sa confirmation). Rend { ok, brouillonId, manque } ou { ok: false, raison (clé tr) }.
// (23 déc., publier-deux-sites) `titre`, `prix`, `etatEbay` : SES valeurs du côté eBay du formulaire à deux colonnes (le titre de 80
// caractères, le prix d'eBay, l'état choisi parmi ceux d'eBay) — sans elles, celles de la fiche, comme avant.
const PHOTOS_EBAY = 24;   // la limite d'eBay : toutes les photos de l'article
export async function preparerEbayEnAttente(M, f, { categorie = null, aspects = null, titre = '', prix: prixEbay = null, etatEbay = '' } = {}) {   // (16 déc.) `aspects` : SES caractéristiques eBay de la fiche   // (9 déc.) `categorie` : SON choix parmi celles d'eBay (atelier)
  const prix = Number(prixEbay != null && prixEbay !== '' ? prixEbay : f && f.prix);
  if (!(prix > 0)) return { ok: false, raison: 'prix' };
  const ov = { titre: str(titre), etatEbay: /^\d{4}$/.test(str(etatEbay)) ? str(etatEbay) : '' };
  if (!str(f && f.numero) || !/^\d{1,7}$/.test(str(f.numero))) return { ok: false, raison: 'numero' };
  // (29 nov., en-attente-3) Une REPRISE d'un compte bloqué : ses photos d'origine, par leurs adresses, telles quelles (aucune
  // copie retouchée) — eBay les prend par adresse, comme celles d'une annonce Vinted dans « Publier partout ».
  if (Array.isArray(f.photosOrigine) && f.photosOrigine.length) {
    const urls0 = f.photosOrigine.filter((u) => /^https:\/\//.test(str(u))).slice(0, PHOTOS_EBAY);
    if (!urls0.length) return { ok: false, raison: 'aucunePhoto' };
    return brouillon(M, f, prix, urls0, categorie, aspects, ov);
  }
  // (1er janv. 2027, v25-publier) La marque de reconnaissance d'abord : posée si elle manque, sinon RIEN ne part chez eBay. Le filigrane
  // VISIBLE n'y va jamais (eBay le refuse) : il n'est pas dans le dossier, l'extension ne le pose que sur Vinted.
  { const { garantirMarque } = await import('../filigraneGarde.js'); const g = await garantirMarque({ M, fiche: f }); if (!g || !g.ok) return { ok: false, raison: 'filigrane', detail: (await import('../filigranePhrase.js')).phraseFiligrane(g && g.raison) }; }
  let imgs = null;
  try {
    if (typeof M.photosDeFiche === 'function') imgs = await M.photosDeFiche(f);
    else { const { lireStudioTout } = await import('../studioPhoto.js'); const s = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); imgs = s && Array.isArray(s.photos) ? s.photos.map((p) => p.img).filter(Boolean) : null; }
  } catch (_) { imgs = null; }
  if (imgs == null) return { ok: false, raison: 'photosPasLues' };
  if (!imgs.length) return { ok: false, raison: 'aucunePhoto' };
  const urls = [];
  for (const img of imgs.slice(0, PHOTOS_EBAY)) {
    let r = null; try { r = await M.appelEbay({ action: 'photo', image: img }); } catch (_) { r = null; }
    const u = r && r.j && r.j.ok && typeof r.j.url === 'string' && /^https:\/\//.test(r.j.url) ? r.j.url : '';
    if (!u) return { ok: false, raison: 'photoRefusee', detail: (r && r.j && r.j.error) || '' };
    urls.push(u);
  }
  return brouillon(M, f, prix, urls, categorie, aspects, ov);
}
// (1er janv. 2027) LES FAITS DE LA FICHE pour eBay, UNE fois : ce que le brouillon envoie et ce que « Vérifier » juge sont la même chose.
// Avant, l'état, la taille, la couleur et la catégorie de la fiche ne partaient pas : eBay exige l'état, le brouillon restait donc
// incomplet et « Publier » s'arrêtait après avoir dit « Prêt ». Deux couleurs : laquelle eBay veut n'est pas su ⇒ aucune.
export function faitsFicheEbay(f, titreE = '') {
  const coul = Array.isArray(f && f.couleurs) ? f.couleurs.map(str).filter(Boolean) : [];
  return { id: 'en-attente:' + (f && f.id), num: str(f && f.numero), title: str(titreE) || str(f && f.titre), marque: str(f && f.marque), etat: str(f && f.etat), taille: str(f && f.taille), tailleVinted: str(f && f.taille),
    ...(coul.length === 1 ? { couleur: coul[0] } : {}), ...(Array.isArray(f && f.matieres) && str(f.matieres[0]) ? { matiere: str(f.matieres[0]) } : {}), ...(str(f && f.catalogId) ? { catalogId: str(f.catalogId) } : {}), ...(/>/.test(str(f && f.categorie)) ? { cheminVinted: str(f.categorie) } : {}) };
}
// Ce qu'eBay exige encore pour CETTE fiche dans SA catégorie (src/ecrans/Ebay.jsx `manquesEbayPour` : la règle du brouillon).
// Rend { manque: [{ champ, nom, valeurs, libre }], verifier: [{ nom, valeur }] } ou null (pas su — jamais « Prêt »).
export async function manquesEbayEnAttente(M, f, { categorie = null, aspects = null, etatEbay = '' } = {}) {
  const fn = typeof M.manquesEbayPour === 'function' ? M.manquesEbayPour : (await import('../ecrans/Ebay.jsx')).manquesEbayPour;
  let r = null; try { r = await fn(faitsFicheEbay(f), { categorie, aspects, etatEbay }); } catch (_) { r = null; }
  return r && Array.isArray(r.manque) ? r : null;
}
async function brouillon(M, f, prix, urls, categorie = null, aspects = null, ov = {}) {
  const preparer = typeof M.preparerBrouillonEbay === 'function' ? M.preparerBrouillonEbay : (await import('../ecrans/Ebay.jsx')).preparerBrouillonPartout;
  const titreE = str(ov && ov.titre) || str(f.titre);
  const p = { ...faitsFicheEbay(f, titreE), desc: descriptionAvecReference(str(f.description), f.numero), photos: urls, cover: urls[0] };
  let r = null; try { r = await preparer(p, { prix, titre: titreE, ...(ov && ov.etatEbay ? { etatEbay: ov.etatEbay } : {}), ...(categorie ? { categorie } : {}), ...(categorie && aspects && Object.keys(aspects).length ? { aspects } : {}) }); } catch (_) { r = null; }
  if (!r || !r.accepte) return { ok: false, raison: 'ebayRefus', detail: (r && r.raison) || '' };
  return { ok: true, brouillonId: r.brouillonId || '', manque: Array.isArray(r.manque) ? r.manque : [], deja: !!r.deja };
}

// Les comptes Vinted connus (pour « Où le publier ? ») : [{ uid, nom }] ou null (pas su — seuls les sites sont proposés).
export async function lireComptesVintedEA(M) {
  if (M && typeof M.lireComptesVintedEA === 'function') return M.lireComptesVintedEA();
  try {
    const r = await fetch(`${M.SUPABASE_URL}/rest/v1/vinted_accounts?select=vinted_user_id,login`, { headers: M.sbAuth() });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    const vus = new Set();
    return j.filter((a) => a && a.vinted_user_id != null && !vus.has(String(a.vinted_user_id)) && vus.add(String(a.vinted_user_id)))
      .map((a) => ({ uid: String(a.vinted_user_id), nom: str(a.login) || String(a.vinted_user_id) }));
  } catch (_) { return null; }
}

// ── LA REPRISE D'UN COMPTE BLOQUÉ (29 nov., en-attente-3) ─────────────────────────────────────────────────────────────
// Les annonces PRÉSENTES du compte (sa dernière lecture du dressing, rangée par l'extension — aucun appel à Vinted) et les
// fiches de leurs pages (description, toutes les photos). Rend { presentes: [...] | null, pages: {...} | null }.
export async function lireAnnoncesCompteEA(M, uid, { pages: avecPages = true } = {}) {
  if (M && typeof M.lireAnnoncesCompteEA === 'function') return M.lireAnnoncesCompteEA(uid);
  const { presentesDuCompte } = await import('./reprise.js');
  let lu = null; try { lu = await M.fetchVintedListings({ vinted_user_id: String(uid) }, 1, { harvestOnly: true, force: true }); } catch (_) { lu = null; }
  const presentes = presentesDuCompte(lu);
  if (!presentes) return { presentes: null, pages: null };
  if (!avecPages) return { presentes, pages: null };
  let pages = null; try { pages = presentes.length ? await M.lireFichesPage(presentes.map((x) => x.id)) : {}; if (pages && typeof M.avecToutesPhotos === 'function') pages = await M.avecToutesPhotos(pages, presentes.map((x) => ({ id: String(x.id), uid: String(uid), nPhotos: x.nPhotos }))); } catch (_) { pages = null; }
  return { presentes, pages };
}
