// ═══════════════════════════════════════════════════════════════════════════
// « ANNONCES DISPARUES → REPUBLIÉE ? » (7 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (capture « Annonces disparues · vendeurx_e », N°247 nike shox r4 noir 37,5, 49 €) : une annonce qui disparaît
// puis revient, peu après, sur le MÊME compte (republiée par lui, par Vintex, depuis son téléphone…) ne doit pas rester
// « disparue » : VRM propose « Republiée ? → la nouvelle annonce », et SON « Oui, c'est la même » relie les deux.
//
// LA RÈGLE (§5 : « même avec 50 articles identiques, tu ne dois pas pouvoir te tromper ») :
//  · RIEN n'est relié sans SON clic. Ce module ne fait que PROPOSER ; il ne choisit jamais à sa place.
//  · Une IDENTITÉ (une seule annonce désignée, dite « c'est elle ») ne vient que de :
//      – `recreeDe` : la nouvelle annonce porte, dans SON coffre, l'identifiant de l'ancienne (écrit par VRM) ;
//      – une PHOTO EXACTE : le même fichier d'image (clé de fichier Vinted) sur l'ancienne et sur la nouvelle.
//    Deux annonces désignées par une identité ⇒ plus d'identité (on ne devine pas laquelle).
//  · La RESSEMBLANCE ne fait que PROPOSER, et toutes les candidates sont montrées (jamais une seule « élue ») :
//      même compte · mise en ligne dans la fenêtre (de 5 min avant la dernière lecture qui la voyait à 30 min après
//      celle qui ne la voyait plus ; date inconnue ⇒ écartée) · pas déjà la remplaçante d'une autre · pas déjà refusée
//      par lui · marque DIFFÉRENTE ⇒ écartée · taille différente ⇒ écartée · aucun mot de modèle commun ⇒ écartée.
//    Titre, prix, catégorie, nombre de photos identiques ne servent qu'à les RANGER (les plus proches d'abord).
//  · Le lien posé par SON clic entre dans `vrm_repub_main` ({ [ancienId]: { uid, num, nouvelId, lieAt } }) : la MÊME
//    chaîne que « Republier à la main » (src/annoncesActions.js `liensRepubMain`, src/repriseNumero.js) remet le N°.
// Module PUR (aucun DOM, aucune lecture) : l'app et scripts/audit-republiee-disparue.cjs exécutent les MÊMES fonctions.
// ═══════════════════════════════════════════════════════════════════════════

export const AVANT_MS = 5 * 60e3;
export const APRES_MS = 30 * 60e3;
export const CLE_REFUS = 'vrm_republiee_non';     // { [`${ancienId}>${nouvelId}`]: iso } — SON « Non »
export const CLE_LIENS = 'vrm_repub_main';         // la clé EXISTANTE des republications à la main
const idOk = (x) => /^\d{4,15}$/.test(String(x == null ? '' : x));
const sansAccents = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const normaliser = (s) => sansAccents(s).toLowerCase().replace(/[^a-z0-9,.]+/g, ' ').replace(/\s+/g, ' ').trim();
const MOTS_VIDES = new Set(['taille', 'pointure', 'neuf', 'neuve', 'neuves', 'tres', 'bon', 'etat', 'avec', 'sans', 'pour', 'homme', 'femme', 'enfant', 'mixte', 'les', 'des', 'une', 'paire', 'chaussures', 'chaussure', 'baskets', 'basket', 'sneakers', 'sneaker',
  'noir', 'noire', 'noires', 'blanc', 'blanche', 'blanches', 'gris', 'grise', 'bleu', 'bleue', 'rouge', 'vert', 'verte', 'rose', 'beige', 'marron', 'jaune', 'orange', 'violet', 'argent', 'or', 'eu', 'fr', 'us', 'uk', 'et', 'de', 'du', 'la', 'le', 'en']);
// Les mots de MODÈLE d'un titre : hors marque, hors mots vides, hors nombres seuls (une taille, un prix).
export function motsModele(titre, marque) {
  const m = new Set(normaliser(marque).split(' ').filter(Boolean));
  return new Set(normaliser(titre).split(' ').filter((w) => w.length >= 2 && !MOTS_VIDES.has(w) && !m.has(w) && !/^[\d.,]+$/.test(w)));
}
const memeTexte = (a, b) => { const x = normaliser(a), y = normaliser(b); return !!x && !!y && x === y; };
const differentSiConnus = (a, b) => { const x = normaliser(a), y = normaliser(b); return !!x && !!y && x !== y; };
const prixDe = (p) => { const v = p && typeof p === 'object' ? p.amount : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const msDe = (t) => { const n = Number(t); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };
// La clé d'un FICHIER d'image Vinted (« …/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg » ⇒ « 01_0121e_hsUzFGeDP3Vk ») : le même
// fichier sous une autre taille garde sa clé ; une photo téléversée de nouveau en reçoit une NEUVE.
export function cleFichierPhoto(u) {
  const s = String(u == null ? '' : (typeof u === 'object' ? (u.full_size_url || u.url || '') : u));
  const m = /images\d*\.vinted\.net\/(?:t|tc)\/([0-9a-z]{2}_[0-9a-z]{3,8}_[A-Za-z0-9]{8,})\//i.exec(s);
  return m ? m[1] : '';
}
// Une annonce du dressing (forme rangée par l'extension) ⇒ ce que la règle lit.
export function annonceLue(it) {
  if (!it || typeof it !== 'object' || !idOk(it.id)) return null;
  const photos = [];
  const pousser = (p) => { const k = cleFichierPhoto(p); if (k && !photos.includes(k)) photos.push(k); };
  if (Array.isArray(it.photos)) it.photos.forEach(pousser);
  if (it.photo) pousser(it.photo);
  const ph = it.photo && typeof it.photo === 'object' ? (it.photo.url || it.photo.full_size_url || '') : (typeof it.photo === 'string' ? it.photo : '');
  return {
    id: String(it.id),
    titre: String(it.title || ''),
    marque: it.brand_title || (typeof it.brand === 'string' ? it.brand : (it.brand && it.brand.title)) || '',
    taille: it.size_title || (typeof it.size === 'string' ? it.size : (it.size && it.size.title)) || '',
    prix: prixDe(it.price),
    categorie: it.catalog_id != null ? String(it.catalog_id) : '',
    nPhotos: Number.isFinite(it.nPhotos) ? it.nPhotos : (Array.isArray(it.photos) ? it.photos.length : null),
    cree: msDe(it.created_at_ts != null ? it.created_at_ts : it.createdTs != null ? it.createdTs : (it.photo && it.photo.high_resolution && it.photo.high_resolution.timestamp)),
    photos,
    photo: ph,
    ferme: it.is_closed === true || it.is_draft === true,
  };
}

// (18 déc., republier-main-propre) LA RÈGLE DE SUGGESTION, une seule pour VRM : « Annonces disparues → Republiée ? » ET
// « Republier à la main → C'est celle-ci » (src/annoncesActions.js `candidatsNouvelle`) la lisent ici. Rend la raison qui
// ÉCARTE `x` de l'annonce `anc` ('marque' | 'taille' | 'modele'), ou null : marque DIFFÉRENTE (connues des deux côtés) ⇒
// jamais ; taille différente ⇒ jamais ; aucun mot de modèle commun ⇒ jamais (§5). `motsAnc` : déjà calculés (facultatif).
export function ecartParRessemblance(anc, x, motsAnc = null) {
  const a = anc && typeof anc === 'object' ? anc : {}, y = x && typeof x === 'object' ? x : {};
  if (differentSiConnus(a.marque, y.marque)) return 'marque';
  if (differentSiConnus(a.taille, y.taille)) return 'taille';
  const ma = motsAnc instanceof Set ? motsAnc : motsModele(a.titre, a.marque);
  const mx = motsModele(y.titre, y.marque || a.marque);
  if (![...mx].some((w) => ma.has(w))) return 'modele';
  return null;
}
// Ce qui RAPPROCHE deux annonces (pour les RANGER, jamais pour choisir) : titre, marque, taille, prix, catégorie, nb de photos.
export function pointsProches(anc, x) {
  const a = anc && typeof anc === 'object' ? anc : {}, y = x && typeof x === 'object' ? x : {};
  const proche = [];
  if (memeTexte(a.titre, y.titre)) proche.push('titre');
  if (normaliser(a.marque) && memeTexte(a.marque, y.marque)) proche.push('marque');
  if (normaliser(a.taille) && memeTexte(a.taille, y.taille)) proche.push('taille');
  if (a.prix != null && y.prix != null && Math.abs(Number(a.prix) - Number(y.prix)) < 0.005) proche.push('prix');
  if (a.categorie && y.categorie && String(a.categorie) === String(y.categorie)) proche.push('categorie');
  if (Number(a.nPhotos) > 0 && y.nPhotos === Number(a.nPhotos)) proche.push('photos');
  return proche;
}

// `disparue`   : l'événement { a: ancienId, compte: uid, t, av }
// `ancienne`   : ce que VRM sait de l'ancienne (son coffre et sa fiche) { titre, marque, taille, prix, categorie, nPhotos, photos[] }
// `dressing`   : les annonces lues du MÊME compte (forme rangée) — en ligne, masquées (« en vérification ») comprises
// `recrees`    : { nouvelId: ancienId } (table de l'extension + liens posés par lui) — `null` = pas su
// `refus`      : { [`${a}>${n}`]: iso } — SES « Non »
// `numeros`    : `vinted_annonce_numeros` (pour écarter une annonce dont le N° est posé à la main pour une autre paire)
// Rend { identite: id | null, pourquoi: 'recreeDe' | 'photo' | null, candidates: [{ id, sure, proche: [...], annonce }] }.
export function republieeCandidates({ disparue, ancienne, dressing, recrees, refus, numeros } = {}) {
  const vide = { identite: null, pourquoi: null, candidates: [] };
  const a = disparue && String(disparue.a || '');
  if (!idOk(a) || !Array.isArray(dressing)) return vide;
  const t = msDe(disparue.t), av = msDe(disparue.av) || t;
  if (!t) return vide;
  const anc = ancienne && typeof ancienne === 'object' ? ancienne : {};
  const rec = recrees && typeof recrees === 'object' ? recrees : {};
  const non = refus && typeof refus === 'object' ? refus : {};
  const nums = numeros && typeof numeros === 'object' ? numeros : {};
  const photosAnc = new Set((anc.photos || []).map((p) => cleFichierPhoto(p) || String(p || '')).filter(Boolean));
  const motsAnc = motsModele(anc.titre, anc.marque);
  const annonces = dressing.map(annonceLue).filter((x) => x && x.id !== a && !x.ferme);
  // 1. Les IDENTITÉS : recreeDe d'abord, puis la photo exacte.
  const parRecree = annonces.filter((x) => String(rec[x.id] || '') === a);
  const parPhoto = photosAnc.size ? annonces.filter((x) => x.photos.some((k) => photosAnc.has(k))) : [];
  const idents = parRecree.length ? parRecree : parPhoto;
  const identite = idents.length === 1 && !non[`${a}>${idents[0].id}`] ? idents[0].id : null;
  const pourquoi = identite ? (parRecree.length ? 'recreeDe' : 'photo') : null;
  // 2. La RESSEMBLANCE (proposition seulement).
  const out = [];
  for (const x of annonces) {
    if (non[`${a}>${x.id}`]) continue;
    const sure = x.id === identite;
    if (!sure) {
      const autre = rec[x.id]; if (autre && String(autre) !== a) continue;                         // la remplaçante PROUVÉE d'une autre
      const f = nums[x.id]; if (f && f.recreeDe && String(f.recreeDe) !== a) continue;
      if (!x.cree || x.cree < av - AVANT_MS || x.cree > t + APRES_MS) continue;                     // hors de la fenêtre (ou date inconnue)
      if (ecartParRessemblance(anc, x, motsAnc)) continue;                                          // marque / taille / modèle
    }
    const proche = pointsProches(anc, x);
    out.push({ id: x.id, sure, proche, annonce: x });
  }
  out.sort((p, q) => (q.sure - p.sure) || (q.proche.length - p.proche.length) || ((p.annonce.cree || 0) - (q.annonce.cree || 0)) || (p.id < q.id ? -1 : 1));
  return { identite, pourquoi, candidates: out };
}

// SON « Oui, c'est la même » : le suivi à poser dans `vrm_repub_main` (la chaîne de « Republier à la main »).
// Jamais par-dessus un lien qu'il a déjà posé vers une AUTRE annonce (rend null : rien n'est écrit).
export function lienRepubliee(suivis, { ancienId, nouvelId, uid, num, at = new Date().toISOString() } = {}) {
  const a = String(ancienId || ''), n = String(nouvelId || '');
  if (!idOk(a) || !idOk(n) || a === n) return null;
  const s = suivis && typeof suivis === 'object' ? suivis : {};
  const cur = s[a];
  if (cur && cur.nouvelId && String(cur.nouvelId) !== n) return null;
  for (const [k, v] of Object.entries(s)) if (k !== a && v && String(v.nouvelId || '') === n) return null;   // déjà la nouvelle d'une autre
  return { ...s, [a]: { ...(cur || {}), uid: String(uid || (cur && cur.uid) || ''), num: String(num == null ? ((cur && cur.num) || '') : num), at: (cur && cur.at) || at, nouvelId: n, lieAt: at, source: 'disparue' } };
}
// Le N° à réécrire sur le carton : la nouvelle porte DÉJÀ un N° posé à la main, différent de celui du carton.
export function numeroAReecrire({ numAncien, ficheNouvelle } = {}) {
  const de = String(numAncien == null ? '' : numAncien).trim();
  const f = ficheNouvelle && typeof ficheNouvelle === 'object' ? ficheNouvelle : null;
  const vers = f ? String(f.numero == null ? '' : f.numero).trim() : '';
  if (!de || !vers) return null;
  const k = (v) => String(v).toUpperCase().replace(/[\s\-_.]/g, '').replace(/^0+(?=\d)/, '');
  if (k(de) === k(vers)) return null;
  if (f.auto && !f.manuelAt) return null;   // un N° automatique est remplacé par celui du carton (src/repriseNumero.js)
  return { de, vers };
}
