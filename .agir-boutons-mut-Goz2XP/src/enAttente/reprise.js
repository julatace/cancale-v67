// ══════════════════════════════════════════════════════════════════════════════
//  « REPRENDRE SES ANNONCES » D'UN COMPTE VINTED BLOQUÉ (29 nov., lot en-attente-3)
// ══════════════════════════════════════════════════════════════════════════════
// Vinted a bloqué un de ses comptes (PROUVÉ : `is_account_banned` lu, src/compteBloque.js). Ses paires sont toujours
// chez lui, sur leurs cartons. Sur SON toucher, chaque annonce encore PRÉSENTE (la dernière lecture complète du dressing :
// en ligne, à confirmer, masquée — jamais une vendue, jamais une supprimée) devient un article « En attente » :
//   · son N° INCHANGÉ (celui que l'annonce porte par identité, `vinted_annonce_numeros[id]`) — aucun N° neuf, rien au pool ;
//     une annonce SANS N° n'est pas reprise (rien n'est deviné), elle est dite ;
//   · ses photos ORIGINALES : les adresses déjà captées (fiche de la page, sinon la vignette), telles quelles — AUCUNE
//     modification, AUCUNE marque ajoutée dans ce chemin (§3 : « modifier les photos pour tromper / changer de compte » est
//     REFUSÉ ; la marque de src/enAttente/filigrane.js n'est jamais posée ici) ;
//   · titre, description (fiche de la page), prix, marque, taille ; `reprise: { uid, itemId, at }` = l'identité de l'annonce
//     d'origine. IL choisit où republier (« Où le publier », comme un article neuf).
// La nouvelle annonce est reconnue par les chemins habituels (lien collé, référence, son toucher) ; l'annonce d'origine,
// restée sur le compte bloqué, ne compte pas comme « ce N° est déjà porté ailleurs » pour CETTE fiche (`originesReprise`).
//
// COMPTE DÉBLOQUÉ ENSUITE (« actif » relu) : « Annonces en double » — les annonces de CE compte dont la paire (même N° par
// identité) est en ligne AILLEURS (une autre annonce Vinted qui porte le N°, un lien Leboncoin / Vestiaire posé). Supprimer
// reste SON toucher confirmé, dans le panneau de l'extension (§3 : jamais de suppression automatique).
// Module PUR : l'écran (src/enAttente/EnAttente.jsx) et scripts/audit-identite.cjs l'EXÉCUTENT.

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const urlPhoto = (p) => { const u = typeof p === 'string' ? p : p && (p.url || p.full_size_url); return /^https:\/\//.test(str(u)) ? str(u) : ''; };
const prixDe = (p) => { const n = Number(p && typeof p === 'object' ? p.amount : p); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };

// Les annonces PRÉSENTES d'un compte, d'après sa lecture (`fetchVintedListings` : items + aConfirmer + masquees).
// `lu` null ⇒ null (pas su : rien n'est proposé). Une vendue (`soldIds`) n'y est jamais.
export function presentesDuCompte(lu) {
  if (!lu || lu.ok === false) return null;
  const vendues = new Set((lu.soldIds || []).map(String));
  const vus = new Set(), out = [];
  for (const it of [...(lu.items || []), ...(lu.aConfirmer || []), ...(lu.masquees || [])]) {
    const id = str(it && it.id);
    if (!/^\d{3,20}$/.test(id) || vus.has(id) || vendues.has(id)) continue;
    vus.add(id); out.push(it);
  }
  return out;
}

// Ce qui sera repris, une rangée par annonce présente. `numeros` : `vinted_annonce_numeros` ; `pages` : les fiches des pages
// (`lireFichesPage`, { [id]: { description, photos } } — null = pas lues : la vignette seule) ; `ouvertes` : les fiches
// « À publier » ouvertes (une annonce déjà reprise, ou un N° déjà en attente, n'est pas reprise deux fois).
// Rend [{ itemId, numero, titre, description, prix, marque, taille, photos, raison }] — `raison` : '' (reprise) ·
// 'sans-numero' · 'deja' (déjà en attente).
export function annoncesAReprendre({ annonces = [], numeros = {}, pages = null, ouvertes = [], cle = cleDefaut } = {}) {
  const dejaItem = new Set(ouvertes.filter((f) => f && f.reprise && f.reprise.itemId).map((f) => str(f.reprise.itemId)));
  const dejaNum = new Set(ouvertes.map((f) => cle(f && f.numero)).filter(Boolean));
  const out = [];
  for (const it of annonces) {
    const id = str(it.id);
    const e = numeros && numeros[id];
    const numero = e && str(e.numero) ? str(e.numero) : '';
    const page = pages && pages[id] && typeof pages[id] === 'object' ? pages[id] : null;
    const photosPage = page && Array.isArray(page.photos) ? page.photos.map(urlPhoto).filter(Boolean) : [];
    const photos = photosPage.length ? photosPage : [urlPhoto(it.photo)].filter(Boolean);
    const raison = !numero ? 'sans-numero' : (dejaItem.has(id) || dejaNum.has(cle(numero))) ? 'deja' : '';
    out.push({ itemId: id, numero, titre: str(it.title), description: page ? String(page.description == null ? '' : page.description) : '', prix: prixDe(it.price),
      marque: str(it.brand), taille: str(it.size), photos: photos.slice(0, 20), raison });
  }
  return out;
}

// Les fiches « En attente » à écrire, pour les rangées reprises (raison vide). `uid` : le compte BLOQUÉ ; `ou` : { site, compte }
// qu'il a choisi pour republier (jamais le compte bloqué). Aucune fiche n'a `marquees`, aucune ne touche aux photos.
export function fichesDeReprise(lignes, { uid, ou = {}, maintenant = new Date().toISOString(), idDe = (i) => 'r' + Date.now().toString(36) + i } = {}) {
  const site = ['vinted', 'leboncoin', 'vestiaire', 'ebay'].includes(ou.site) ? ou.site : '';
  const compte = ou.compte && str(ou.compte) !== str(uid) ? str(ou.compte) : '';
  return (lignes || []).filter((l) => l && !l.raison && l.numero).map((l, i) => ({
    id: idDe(i), numero: l.numero, origine: 'en-attente', creeAt: maintenant,
    titre: l.titre.slice(0, 200), marque: l.marque.slice(0, 60), taille: l.taille.slice(0, 40), description: l.description.slice(0, 5000),
    ...(l.prix ? { prix: l.prix } : {}), ...(site ? { site } : {}), ...(compte ? { compte } : {}),
    photosOrigine: l.photos.slice(0, 20), empreintes: [], photos: [],
    reprise: { uid: str(uid), itemId: l.itemId, at: maintenant },
  }));
}

// Les annonces d'origine des fiches reprises OUVERTES : { [itemId]: cléN° }. La numérotation ne compte pas CETTE annonce
// (restée sur le compte bloqué) comme « le N° est déjà porté ailleurs » pour la fiche qui la reprend — et seulement pour
// ce N°-là.
export function originesReprise(ouvertes, cle = cleDefaut) {
  const out = {};
  for (const f of ouvertes || []) if (f && f.reprise && str(f.reprise.itemId) && str(f.numero) && !f.retireeAt) out[str(f.reprise.itemId)] = cle(f.numero);
  return out;
}

// « ANNONCES EN DOUBLE » d'un compte débloqué. `etat` : la ligne lue de CE compte (`panel_comptes_etat`) — seul « actif »
// compte (pas su ⇒ rien) ; `presentes` : ses annonces présentes relues (null ⇒ rien) ; `fiches` : toutes les fiches (même
// retirées : la reprise a eu lieu) ; `numeros`, `lbcLiens`, `vcLiens` : les identités qui disent « en ligne ailleurs ».
// Rend [{ itemId, numero, titre, ou: ['vinted:<id>' | 'leboncoin:<id>' | 'vestiaire:<id>'] }].
export function annoncesEnDouble({ uid, etat, presentes, fiches = {}, numeros = {}, lbcLiens = {}, vcLiens = {}, cle = cleDefaut } = {}) {
  if (!etat || etat.etat !== 'actif' || !Array.isArray(presentes)) return [];
  const ici = new Map(presentes.map((it) => [str(it.id), it]));
  const out = [];
  for (const f of Object.values(fiches || {})) {
    if (!f || !f.reprise || str(f.reprise.uid) !== str(uid)) continue;
    const origine = str(f.reprise.itemId), k = cle(f.numero);
    if (!ici.has(origine) || !k) continue;
    // L'annonce d'origine porte-t-elle TOUJOURS ce N° (par identité) ? Sinon ce n'est plus la même paire.
    if (!numeros[origine] || cle(numeros[origine].numero) !== k) continue;
    const ou = [];
    for (const [id, e] of Object.entries(numeros || {})) if (id !== origine && e && cle(e.numero) === k) ou.push('vinted:' + id);
    for (const [id, n] of Object.entries(lbcLiens || {})) if (cle(n) === k) ou.push('leboncoin:' + id);
    for (const [id, e] of Object.entries(vcLiens || {})) if (e && cle(e.numero) === k) ou.push('vestiaire:' + id);
    if (ou.length) out.push({ itemId: origine, numero: str(f.numero), titre: str(ici.get(origine).title || f.titre), ou });
  }
  return out.sort((a, b) => a.numero.localeCompare(b.numero, 'fr', { numeric: true }));
}
