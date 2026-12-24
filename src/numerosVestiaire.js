// ════════════════════════════════════════════════════════════════════════════
//  UN N° PAR ANNONCE VESTIAIRE (2 novembre, soir)
//
//  Julien : « je veux un numéro attribué par annonce ». Une annonce Vestiaire
//  SANS numéro en reçoit un (règle (a) de §5 « Les numéros de rangement »), par
//  le MÊME mécanisme que Vinted : `prochainLibre` d'App.jsx (passé en paramètre,
//  jamais recopié — une seule règle) sur TOUS les numéros déjà servis (pool
//  append-only, fiches, ventes, liens Leboncoin et Vestiaire, numéros réservés,
//  numéros Vestiaire déjà donnés). Le plus haut + 1, jamais un trou.
//
//  ⚠️ L'IDENTITÉ (§5) : l'identifiant Vestiaire du PRODUIT (`productId`, la clé
//     de `vc_listings.items` et le `productId` d'une vente) — JAMAIS le titre.
//     50 annonces au même titre ⇒ 50 numéros.
//  ⚠️ PAS DE NUMÉRO NEUF quand l'annonce en porte déjà un :
//       1. le lien posé par VRM à la publication (`vc_listings.liens[id]`) — la
//          paire a déjà son carton ;
//       2. la référence « VRM-{n°} » lue sur l'article (`ref`) ;
//       3. un numéro Vestiaire déjà donné (`auto[id]`) — il ne change JAMAIS
//          (il est écrit sur un carton), même si l'annonce est relue.
//  ⚠️ UNE VENTE HÉRITE du N° de SON annonce par `productId` : la carte est par
//     produit. Une vente (« à expédier » ou déjà partie, 14 déc.) dont l'annonce n'a jamais été lue reçoit
//     le numéro de son produit ici (il faut un N° sur le carton à envoyer) —
//     l'annonce, lue plus tard, garde ce même numéro.
//  ⚠️ Une annonce RETIRÉE n'en reçoit pas (elle n'occupe aucune place) ; une
//     vente annulée non plus.
//
//  Module PUR : `scripts/audit-numeros-vestiaire.cjs` l'exécute avec le VRAI
//  `prochainLibre` extrait d'App.jsx.
// ════════════════════════════════════════════════════════════════════════════

// (11 déc., vestiaire-egalite) le registre des dossiers filigranés du studio : LA règle de Vinted.
import { idDuCode, registreDe } from './atelier/reconnaissance.js';

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// L'entrée d'un numéro Vestiaire donné : { numero, numberedAt, auto: true }.
export const numeroDeCarte = (auto, id) => {
  const e = objet(auto) && id != null ? auto[String(id)] : null;
  if (e == null) return '';
  if (typeof e === 'string' || typeof e === 'number') return String(e);
  return objet(e) && e.numero != null ? String(e.numero) : '';
};

// Les produits Vestiaire qui doivent porter un numéro, dans l'ordre (identifiant
// croissant : Vestiaire les crée dans l'ordre de dépôt). `items` = `vc_listings.items`,
// `ventes` = `vc_ventes.ventes`, `etatRetiree(it)` = vrai pour une annonce retirée,
// `venteAnnulee(v)` = la règle de vestiaire-regle.js.
export function produitsANumeroter({ items, ventes, liens, auto, cleNum, etatRetiree = () => false, venteAnnulee = () => false }) {
  const L = objet(liens) || {}, A = objet(auto) || {};
  const aDeja = (id, ref) => !!(cleNum(L[id] || '') || cleNum(ref || '') || cleNum(numeroDeCarte(A, id)));
  const vus = new Map();
  for (const [id, it] of Object.entries(objet(items) || {})) {
    if (!objet(it) || !/^[\w-]{1,40}$/.test(String(id))) continue;
    if (etatRetiree(it)) continue;
    if (aDeja(String(id), it.ref)) continue;
    vus.set(String(id), 'annonce');
  }
  for (const v of Object.values(objet(ventes) || {})) {
    // (14 déc., numeros-partout — « même si l'article est déjà vendu ») TOUTE vente non annulée, plus seulement « à expédier » :
    // une vente déjà partie dont l'annonce n'a jamais été lue reçoit aussi le N° de son produit.
    if (!objet(v) || venteAnnulee(v)) continue;
    const id = String(v.productId == null ? '' : v.productId);
    if (!/^[\w-]{1,40}$/.test(id) || vus.has(id)) continue;
    // La référence lue sur l'annonce compte aussi pour sa vente (même produit).
    const it = objet(items) && objet(items[id]);
    if (aDeja(id, v.ref) || (it && cleNum(it.ref || ''))) continue;
    vus.set(id, 'vente');
  }
  const num = (s) => (/^\d+$/.test(s) ? Number(s) : NaN);
  return [...vus.keys()].sort((a, z) => {
    const na = num(a), nz = num(z);
    if (Number.isFinite(na) && Number.isFinite(nz)) return na - nz;
    return a.localeCompare(z);
  });
}

// Donne un numéro NEUF à chaque produit de `ids`. `pris` (entiers) et `prisCles`
// (clés texte) sont TOUS les numéros déjà servis ; `prochainLibre` les complète
// lui-même (c'est la règle d'App.jsx). Rend la carte complète et les nouveaux.
// (24 déc.) `articleDe(id)` (facultatif) : { titre, … } de l'annonce — SON modèle de N° (catégorie) en a besoin ; absent ⇒ null.
export function attribuerNumerosVc({ ids, auto, pris, prisCles, pref, prochainLibre, cleNum, articleDe = null, maintenant = new Date().toISOString() }) {
  const out = { ...(objet(auto) || {}) };
  const nouveaux = [];
  for (const id of ids || []) {
    if (cleNum(numeroDeCarte(out, id))) continue;   // jamais renuméroté
    const n = String(prochainLibre(pris, prisCles, pref, typeof articleDe === 'function' ? articleDe(String(id)) : null));
    // `prochainLibre` ajoute l'entier (sans préfixe) ; la clé aussi, pour qu'un
    // numéro à lettres et le même en chiffres restent pris tous les deux.
    prisCles.add(cleNum(n));
    out[String(id)] = { numero: n, numberedAt: maintenant, auto: true };
    nouveaux.push({ id: String(id), numero: n });
  }
  return { auto: out, nouveaux };
}

// La carte « produit → N° » pour l'affichage : seulement les numéros lisibles.
export const carteNumerosVc = (auto) => {
  const out = {};
  for (const id of Object.keys(objet(auto) || {})) { const n = numeroDeCarte(auto, id); if (n) out[id] = n; }
  return out;
};

// ════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE VRM AVANT UN N° NEUF (11 déc., lot vestiaire-egalite-11dec)
// ════════════════════════════════════════════════════════════════════════════
//  Julien (11 déc.) : « Vestiaire doit être traité comme Vinted » — une annonce Vestiaire déposée avec les photos du
//  studio reprend le N° de SON dossier, par le filigrane lu sur sa photo (`photo_marque_vc`, écrit par l'extension,
//  la même lecture que Vinted). L'ordre (src/atelier/reconnaissance.js `numeroDeLAnnonce`, la même règle) :
//    1. une IDENTITÉ (lien de publication, référence VRM-n°, N° déjà donné, liaison à la main) ⇒ GARDÉE — ces annonces
//       n'arrivent jamais ici (`produitsANumeroter` les écarte) ;
//    2. le filigrane d'un dossier du registre ⇒ le N° de CE dossier (l'article du studio, son carton) ;
//       ce N° déjà porté par une AUTRE annonce Vestiaire présente ⇒ rien (deux présentes sous un N° : §5) ;
//    3. photo pas encore lue alors qu'un dossier filigrané l'attend peut-être (déposé avant elle, 72 h au plus) ⇒
//       ATTENDRE (pas su : aucun N° à ce passage, rien n'est demandé) ;
//    4. sinon (lue sans filigrane, aucun dossier filigrané, ou plus de 72 h) ⇒ un N° NEUF (`prochainLibre`).
//  Lecture des marques ratée (`null`) ⇒ « pas su » : attendre s'il existe un dossier filigrané, sinon la règle d'avant.
//  Jamais le titre, jamais une ressemblance. Rend { filigrane: [{ id, numero, fiche }], attendre: [id], neufs: [id],
//  conflits: [{ id, numero }] }.
export const VC_LECTURE_MAX_MS = 72 * 3600e3;
export const VC_AVANCE_MS = 3600e3;
const tMs = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v == null ? '' : v)); return Number.isFinite(t) && t > 0 ? t : null; };
export function numerosParFiligraneVc({ ids = [], marques, sans, fiches, dateDe = () => null, portesVc = new Map(), cleNum, maintenant = Date.now() } = {}) {
  const out = { filigrane: [], attendre: [], neufs: [], conflits: [] };
  const registre = registreDe(fiches);
  const marqueesOuvertes = Object.values(objet(fiches) || {}).filter((f) => f && f.marquees && !f.retireeAt && f.marqueId != null && String(f.numero == null ? '' : f.numero).trim());
  const parAncienNum = (n) => { const l = marqueesOuvertes.filter((f) => cleNum(f.numero) === cleNum(n)); return l.length === 1 ? { ficheId: String(l[0].id), numero: String(l[0].numero).trim() } : null; };
  for (const id0 of ids) {
    const id = String(id0);
    const code = objet(marques) ? marques[id] : undefined;
    let article = null;
    const mid = idDuCode(code);
    if (mid != null) article = registre.get(mid) || null;
    else if (code != null && /^[A-Z]?\d{1,6}$/i.test(String(code).trim())) article = parAncienNum(String(code).trim());   // l'ancienne marque porte le N°
    if (article) {
      const k = cleNum(article.numero), porteur = portesVc.get(k);
      if (porteur != null && String(porteur) !== id) out.conflits.push({ id, numero: article.numero });
      else out.filigrane.push({ id, numero: article.numero, fiche: article.ficheId });
      continue;
    }
    if (code != null && String(code).trim() !== '') { out.neufs.push(id); continue; }   // un filigrane hors de ses dossiers (retiré) : pas cet article
    if (!objet(marques) || !objet(sans)) { (marqueesOuvertes.length ? out.attendre : out.neufs).push(id); continue; }
    if (sans[id]) { out.neufs.push(id); continue; }                                       // lue en entier, aucun filigrane
    const t = tMs(dateDe(id));
    const attend = t != null && maintenant - t >= -VC_AVANCE_MS && maintenant - t <= VC_LECTURE_MAX_MS
      && marqueesOuvertes.some((f) => { const c = tMs(f.creeAt); return c == null || t >= c - VC_AVANCE_MS; });
    (attend ? out.attendre : out.neufs).push(id);
  }
  return out;
}
