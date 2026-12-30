// ════════════════════════════════════════════════════════════════════════════
//  SUIVI DES LOTS ACHETÉS (17 déc. 2026 — Julien : « Suivi des lots achetés »)
// ════════════════════════════════════════════════════════════════════════════
// Il achète un lot 300 € ; VRM additionne ce que SES articles ont rapporté : « 210 € récupérés sur 300 € », et combien
// sont vendus, en stock, pas encore en ligne. Récit : docs/passation/2026-12-17-lots-achetes.md.
//
// LES RÈGLES (CLAUDE.md §2.3, §2.5, §3 « Prix d'achat », §5 identité et chiffres) :
//   · le prix du lot n'est JAMAIS divisé par article : ce module ne rend aucune part, il compare une SOMME à UN prix ;
//   · un article appartient à un lot par IDENTITÉ seulement : `buyFromId` = le n° de transaction de CET achat, posé par
//     SON toucher (« Relier », « Ajouter au lot ») ou par la division de l'achat (`articlesParAchat`, src/achatsSourcing.js).
//     Jamais le titre, la marque, la taille, une photo qui ressemble. Une SUGGESTION peut se montrer ; c'est SON toucher
//     qui relie (`ecritureAjoutLot`) ;
//   · « récupéré » = l'argent REÇU des ventes du lot, lu par les règles PROPRIÉTAIRES de l'app (`ventesDeclarables` : Vinted
//     au versement, eBay `montantRecuEbay`, Vestiaire au montant sûr, Leboncoin, vendu ailleurs) — aucune règle neuve ici :
//     l'appelant passe chaque vente avec SON montant reçu (centimes) ou son état ;
//   · une vente au montant inconnu rend le total PARTIEL : on rend la somme connue ET le nombre de ventes sans montant
//     (l'écran dit « N ventes sans montant », jamais « au moins ») ;
//   · trois états : `undefined` en cours · `null` pas su · valeur lue. « Rien lu » ne vaut pas « 0 € » ;
//   · « remboursé ✓ » dès que le reçu connu atteint le prix du lot ; le BÉNÉFICE seulement quand tout est vendu ET que
//     chaque montant est connu (sinon `null`, « — »).
// Module PUR (aucune lecture, aucune écriture) : la coque (src/ecrans/Comptabilite.jsx), la feuille
// (src/natif/ecrans/LotAchete.jsx), la fiche (src/App.jsx) et scripts/audit-lots-achetes.cjs exécutent CES fonctions.
// ─────────────────────────────────────────────────────────────────────────────

const str = (v) => String(v == null ? '' : v).trim();
const txDe = (v) => { const t = str(v); return /^\d{4,20}$/.test(t) ? t : ''; };
const entier = (v) => Number.isSafeInteger(v);
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// ── 1. LES ARTICLES D'UN LOT — par identité (`buyFromId`) SEULEMENT ─────────────────────────────────────────────────
// fiches : `vinted_annonce_numeros` LU · saleOv : `vinted_sale_overrides` LU. Une lecture absente ⇒ null (pas su).
// Rend [{ cle: 'f:<clé>' | 'v:<tx vente>', numero, titre }] — l'ordre des N° (le plus petit d'abord), sans N° à la fin.
export function articlesDuLot(tx, { fiches, saleOv } = {}) {
  const t = txDe(tx); if (!t) return [];
  if (!estObjet(fiches) || !estObjet(saleOv)) return null;
  const out = [];
  const caseDe = (e) => (e.buyFrom && Number.isInteger(Number(e.buyFrom.lotCase)) ? Number(e.buyFrom.lotCase) : null);
  for (const [k, e] of Object.entries(fiches)) if (estObjet(e) && txDe(e.buyFromId) === t) out.push({ cle: 'f:' + k, numero: str(e.numero), titre: str(e.title), lotCase: caseDe(e) });
  for (const [k, e] of Object.entries(saleOv)) if (estObjet(e) && txDe(e.buyFromId) === t) out.push({ cle: 'v:' + k, numero: str(e.numero), titre: str(e.title || (e.buyFrom && e.buyFrom.title)), lotCase: caseDe(e) });
  return out.sort((a, b) => (!a.numero) - (!b.numero) || (Number(a.numero.replace(/\D/g, '')) || 0) - (Number(b.numero.replace(/\D/g, '')) || 0) || a.cle.localeCompare(b.cle));
}

// ── 2. CET ACHAT EST-IL SUIVI COMME UN LOT ? ────────────────────────────────────────────────────────────────────────
// Un lot : la règle de l'écran Achats (`estLot` : titre « Lot … », plusieurs articles dans SA transaction, lot déclaré par
// lui) — passée par l'appelant —, OU plusieurs articles reliés à CET achat par identité, OU un article relié marqué lot.
export function estLotSuivi({ achatEstLot = false, articles = [], marqueLot = false } = {}) {
  if (achatEstLot === true || marqueLot === true) return true;
  return Array.isArray(articles) && articles.length >= 2;
}

// ── 3. LES CASES D'UN LOT (17 déc., maquette de Julien : « un lot de 4 = 4 cases ») ──────────────────────────────────
// Chaque article relié occupe UNE case : celle écrite sur son lien (`buyFrom.lotCase`, posée par SON toucher « Relier la
// case N »), sinon la première libre, dans l'ordre des articles. Deux articles n'ont jamais la même case. Rend Map cle → n°.
export function casesDesArticles(articles) {
  const out = new Map(), prises = new Set();
  const L = (Array.isArray(articles) ? articles : []).filter((a) => a && str(a.cle));
  for (const a of L) { const k = Number(a.lotCase); if (Number.isInteger(k) && k >= 1 && k <= 999 && !prises.has(k) && !out.has(str(a.cle))) { out.set(str(a.cle), k); prises.add(k); } }
  let libre = 1;
  for (const a of L) { if (out.has(str(a.cle))) continue; while (prises.has(libre)) libre++; out.set(str(a.cle), libre); prises.add(libre); }
  return out;
}
// La première case libre (la case qu'un nouvel article prendrait).
export function caseLibre(articles) {
  const prises = new Set(casesDesArticles(articles).values());
  let k = 1; while (prises.has(k)) k++; return k;
}

// ── 4. LE SUIVI ─────────────────────────────────────────────────────────────────────────────────────────────────────
// prixC    : le prix PAYÉ du lot, en centimes (le reçu juste, sinon la commande — dit par l'appelant), ou null (pas su).
// nCases   : le nombre de cases du lot (lu ou posé par lui) ; jamais moins que les articles reliés.
// articles : `articlesDuLot` + l'état lu de chacun : { cle, numero, titre, photo, lotCase, afficheC (le prix affiché de son
//            annonce), etat: 'vendu' | 'enLigne' | 'pasEnLigne' | null } (null = annonces pas lues).
//            undefined ⇒ en cours ; null ⇒ pas su.
// ventes   : les ventes du lot, rattachées par IDENTITÉ : [{ id, cles: [clés de SES articles dans ce lot] (ou `cle`), etat,
//            recuC }] — etat 'recu' (versé, `recuC` centimes) · 'attente' (pas encore versée) · 'sansMontant'. Une vente de
//            plusieurs articles du lot (une transaction) est UNE vente : son argent compte UNE fois, une tuile pour ses cases.
//            undefined ⇒ en cours ; null ⇒ pas su.
// Rend { etat, n, vendus, enStock, pasEnLigne, pasSu, nRecus, attente, sansMontant, recupereC, prixC, resteC, rembourse,
//        complet, toutVendu, beneficeC, lignes, nCases, remplies, tuiles }.
//   tuiles : [{ type: 'article', cases: [k], ligne } | { type: 'ensemble', cases: [k…], venteId, lignes, argent, recuC }
//            | { type: 'vente', cases: [k], venteId, argent, recuC } | { type: 'vide', cases: [k] }] — dans l'ordre des cases.
export function suiviLot({ prixC = null, nCases = null, articles, ventes } = {}) {
  const prix = entier(prixC) && prixC >= 0 ? prixC : null;
  if (articles === undefined || ventes === undefined) return { etat: 'encours', prixC: prix };
  if (!Array.isArray(articles) || !Array.isArray(ventes)) return { etat: 'passu', prixC: prix };
  const arts = [], vusArt = new Set();
  for (const a of articles) { if (!a || !str(a.cle) || vusArt.has(str(a.cle))) continue; vusArt.add(str(a.cle)); arts.push(a); }
  const cles = new Set(arts.map((a) => str(a.cle)));
  // Une vente, une fois (identité) ; une vente annulée n'arrive jamais ici (l'appelant l'écarte).
  const vus = new Set(), vs = [];
  for (const v of ventes) {
    if (!v || !str(v.id) || vus.has(str(v.id))) continue;
    vus.add(str(v.id));
    const etat = v.etat === 'recu' && entier(v.recuC) && v.recuC >= 0 ? 'recu' : v.etat === 'attente' ? 'attente' : 'sansMontant';
    const cs = [...new Set((Array.isArray(v.cles) ? v.cles : [v.cle]).map(str).filter((c) => c && cles.has(c)))];
    vs.push({ id: str(v.id), cles: cs, etat, recuC: etat === 'recu' ? v.recuC : null });
  }
  // L'argent : par VENTE (une vente de plusieurs articles compte une fois).
  let sansMontant = 0, attente = 0, nRecus = 0, recupereC = 0;
  for (const v of vs) { if (v.etat === 'recu') { nRecus++; recupereC += v.recuC; } else if (v.etat === 'attente') attente++; else sansMontant++; }
  const ventesDe = new Map();
  for (const v of vs) for (const c of v.cles) { if (!ventesDe.has(c)) ventesDe.set(c, []); ventesDe.get(c).push(v); }
  const lignes = [];
  let vendus = 0, enStock = 0, pasEnLigne = 0, pasSu = 0;
  for (const a of arts) {
    const l = ventesDe.get(str(a.cle)) || [];
    const etat = l.length || a.etat === 'vendu' ? 'vendu' : a.etat === 'enLigne' ? 'enLigne' : a.etat === 'pasEnLigne' ? 'pasEnLigne' : null;
    if (etat === 'vendu') {
      vendus++;
      // Vendue selon les annonces, mais aucune vente retrouvée par identité : son argent n'est pas lu ⇒ « sans montant ».
      if (!l.length) sansMontant++;
    } else if (etat === 'enLigne') enStock++;
    else if (etat === 'pasEnLigne') pasEnLigne++;
    else pasSu++;
    const seules = l.filter((v) => v.cles.length === 1);
    const ens = l.find((v) => v.cles.length > 1);
    lignes.push({ cle: str(a.cle), numero: str(a.numero), titre: str(a.titre), taille: str(a.taille), photo: str(a.photo), etat, afficheC: entier(a.afficheC) ? a.afficheC : null,
      argent: !l.length ? (etat === 'vendu' ? 'sansMontant' : null) : l.some((v) => v.etat === 'sansMontant') ? 'sansMontant' : l.some((v) => v.etat === 'attente') ? 'attente' : 'recu',
      recuC: seules.some((v) => v.etat === 'recu') ? seules.filter((v) => v.etat === 'recu').reduce((t, v) => t + v.recuC, 0) : null,
      ensemble: ens ? ens.id : '' });
  }
  const orphelines = vs.filter((v) => !v.cles.length);   // une vente du lot dont l'article précis n'est pas su : à part, jamais rangée sur un autre
  for (const v of orphelines) { vendus++; lignes.push({ cle: '', venteId: v.id, numero: '', titre: '', photo: '', etat: 'vendu', argent: v.etat, recuC: v.recuC, ensemble: '' }); }
  // Les cases.
  const caseDe = casesDesArticles(arts);
  const prises = new Set(caseDe.values());
  const caseOrph = new Map(); { let k = 1; for (const v of orphelines) { while (prises.has(k)) k++; caseOrph.set(v.id, k); prises.add(k); } }
  const maxPrise = prises.size ? Math.max(...prises) : 0;
  const total = Math.max(Number.isInteger(nCases) && nCases > 0 ? Math.min(nCases, 999) : 0, maxPrise, arts.length + orphelines.length);
  const tuiles = [], dansEnsemble = new Set();
  for (const v of vs.filter((x) => x.cles.length > 1)) {
    const ls = lignes.filter((l) => l.cle && v.cles.includes(l.cle));
    ls.forEach((l) => dansEnsemble.add(l.cle));
    tuiles.push({ type: 'ensemble', cases: v.cles.map((c) => caseDe.get(c)).sort((x, y) => x - y), venteId: v.id, lignes: ls, argent: v.etat, recuC: v.recuC });
  }
  for (const l of lignes) {
    if (l.cle && !dansEnsemble.has(l.cle)) tuiles.push({ type: 'article', cases: [caseDe.get(l.cle)], ligne: l });
    if (!l.cle) tuiles.push({ type: 'vente', cases: [caseOrph.get(l.venteId)], venteId: l.venteId, argent: l.argent, recuC: l.recuC });
  }
  for (let k = 1; k <= total; k++) if (!prises.has(k)) tuiles.push({ type: 'vide', cases: [k] });
  tuiles.sort((x, y) => x.cases[0] - y.cases[0]);
  const n = lignes.length;
  const complet = sansMontant === 0;
  const toutVendu = n > 0 && vendus === n && n >= total;
  const rembourse = prix == null || prix <= 0 ? null : recupereC >= prix;
  const beneficeC = prix != null && toutVendu && complet && attente === 0 ? recupereC - prix : null;
  const resteC = prix != null && recupereC < prix ? prix - recupereC : (prix != null ? 0 : null);
  return { etat: 'lu', n, vendus, enStock, pasEnLigne, pasSu, nRecus, attente, sansMontant, recupereC, prixC: prix, resteC, rembourse, complet, toutVendu, beneficeC, lignes,
    nCases: total, remplies: prises.size, tuiles };
}

// La part du prix déjà revenue, en pour cent (0–100), pour la barre — jamais au-delà de 100, null si pas su.
export function pctRecupere(s) {
  if (!s || s.etat !== 'lu' || !entier(s.prixC) || s.prixC <= 0) return null;
  return Math.max(0, Math.min(100, Math.floor((s.recupereC * 100) / s.prixC)));
}

// ── 5. AJOUTER UN ARTICLE AU LOT — SON toucher (« Relier la case N ») ──────────────────────────────────────────────────────────────────────
// L'écriture : le lien (n° de transaction + instantané, `lot: true`). AUCUN prix n'est posé (le prix du lot n'est jamais
// divisé, ni posé entier sur un article) ; un prix déjà saisi reste tel quel. `confirme !== true` ⇒ rien.
//   entree : la fiche (ou la correction de vente) RELUE ; achat : la commande lue.
export function ecritureAjoutLot(entree, achat, { confirme = false, accNom = '', photo = '', caseK = null, at = '' } = {}) {
  if (confirme !== true) return null;
  const tx = txDe(achat && achat.transaction_id); if (!tx) return null;
  const x = estObjet(entree) ? entree : {};
  // Déjà relié à un AUTRE achat : on ne déplace rien en silence (il délie d'abord, depuis la fiche).
  if (txDe(x.buyFromId) && txDe(x.buyFromId) !== tx) return null;
  const avant = estObjet(x.buyFrom) ? x.buyFrom : {};
  return { buyFromId: tx, buyFrom: { ...avant, title: str(achat.title), date: str(achat.date), photo: photo || str(avant.photo), price: null, devise: 'EUR', status: str(achat.status), account: accNom || str(avant.account), lot: true,
    ...(Number.isInteger(caseK) && caseK >= 1 ? { lotCase: caseK } : {}), ...(at ? { lieLe: str(at) } : {}) } };
}

// ── 6. LE LOT D'UN ARTICLE (la fiche : « Fait partie du lot … ») ────────────────────────────────────────────────────
// entree : la fiche ou la correction qui porte le lien (`buyFromId`) ; fiches/saleOv : lus. Rend { tx, titre, n } ou null.
export function lotDeLArticle(entree, { fiches, saleOv, achatEstLot = false, cle = '' } = {}) {
  const tx = txDe(entree && entree.buyFromId); if (!tx) return null;
  const arts = articlesDuLot(tx, { fiches, saleOv });
  if (!Array.isArray(arts)) return null;
  const marque = !!(entree.buyFrom && entree.buyFrom.lot === true);
  if (!estLotSuivi({ achatEstLot, articles: arts, marqueLot: marque })) return null;
  // `cle` : la clé de CET article ('f:<fiche>' ou 'v:<vente>'), pour dire SA case (« Case 3 »).
  const caseK = cle ? casesDesArticles(arts).get(str(cle)) || null : null;
  return { tx, titre: str(entree.buyFrom && entree.buyFrom.title), n: arts.length, caseK };
}

// ── 7. L'ARGENT REÇU DE CHAQUE VENTE — lu dans la sortie de `ventesDeclarables` (la règle propriétaire, App.jsx) ─────────
// decl : { lignes, aDater, ecartees } (undefined en cours · null pas su). Rend { recu: Map id → centimes, sansMontant: Set }
// ou null (pas su : dates de versement illisibles). Les lignes datées ET « à dater » sont versées : leur montant compte.
export function indexRecus(decl) {
  if (!decl || typeof decl !== 'object') return null;
  const recu = new Map(), sansMontant = new Set();
  for (const l of [...(Array.isArray(decl.lignes) ? decl.lignes : []), ...(Array.isArray(decl.aDater) ? decl.aDater : [])]) {
    if (!l || !l.id) continue;
    const e = Number(l.eur);
    if (l.eur != null && l.eur !== '' && Number.isFinite(e)) recu.set(String(l.id), Math.round(e * 100));
  }
  for (const l of (Array.isArray(decl.ecartees) ? decl.ecartees : [])) if (l && l.id && l.manque) sansMontant.add(String(l.id));
  return { recu, sansMontant };
}
// L'état de l'argent d'UNE vente (vendue, pas annulée) : 'recu' (+ centimes) · 'attente' (pas encore finalisée) · 'sansMontant'.
// idx null (pas su) ⇒ 'sansMontant' — jamais 0 €, jamais « en attente » inventé. `finalisee` : la vente est finalisée chez le site.
export function etatArgentVente(id, idx, { finalisee = false } = {}) {
  const k = str(id);
  if (!idx) return { etat: 'sansMontant', recuC: null };
  if (idx.recu.has(k)) return { etat: 'recu', recuC: idx.recu.get(k) };
  if (idx.sansMontant.has(k) || finalisee) return { etat: 'sansMontant', recuC: null };
  return { etat: 'attente', recuC: null };
}

// ── 8. CHAQUE VENTE DU LOT → SON ARTICLE (identités seulement) ──────────────────────────────────────────────────────
// ventes : [{ id, etat, recuC, cleFiche?, saleTx?, itemId?, numero? }] — déjà rattachées au LOT par `buyFromId` ;
// articles : `articlesDuLot` ; cleNum : l'identité des N° de l'app. L'article, dans l'ordre : la fiche désignée (N° unique de la
// vente sur un autre site), la correction posée sur CETTE vente (`v:<tx>`), la fiche de SON annonce (`f:<item>`), puis la fiche
// de SON N° si un seul article du lot le porte. Sinon '' (pas su lequel : comptée à part, jamais rangée sur un autre).
export function rattacherVentes(ventes, articles, cleNum = (x) => str(x).toUpperCase()) {
  const cles = new Set((Array.isArray(articles) ? articles : []).map((a) => a && str(a.cle)).filter(Boolean));
  const parNum = new Map();
  for (const a of (Array.isArray(articles) ? articles : [])) {
    if (!a || !str(a.numero)) continue;
    const k = cleNum(a.numero);
    parNum.set(k, parNum.has(k) ? '' : str(a.cle));   // deux articles du lot au même N° : ambigu ⇒ rien
  }
  return (Array.isArray(ventes) ? ventes : []).filter(Boolean).map((v) => {
    // Une vente de PLUSIEURS articles (une transaction, chaque article relié par SON identité par l'appelant) : ses articles du lot.
    if (Array.isArray(v.clesFiches) && v.clesFiches.length) { const cs = v.clesFiches.map(str).filter((c) => cles.has(c)); return { id: str(v.id), cle: cs.length === 1 ? cs[0] : '', cles: cs, etat: v.etat, recuC: v.recuC }; }
    const c = v.cleFiche && cles.has(str(v.cleFiche)) ? str(v.cleFiche)
      : v.saleTx && cles.has('v:' + str(v.saleTx)) ? 'v:' + str(v.saleTx)
        : v.itemId && cles.has('f:' + str(v.itemId)) ? 'f:' + str(v.itemId)
          : (str(v.numero) && parNum.get(cleNum(v.numero))) || '';
    return { id: str(v.id), cle: c, cles: c ? [c] : [], etat: v.etat, recuC: v.recuC };
  });
}

// ── 9. « RELIER LA CASE N » : chercher, et ce qui vient du MÊME achat ─────────────────────────────────────────────────
const plat = (t) => str(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// libres : [{ cle, numero, titre, taille, at }] ; q : « N°, modèle, taille ». Les plus récents d'abord (numérotés le plus tard),
// puis le N° le plus haut. Chaque mot tapé doit se trouver dans le N°, le titre ou la taille (aucun mot ⇒ tout).
export function filtrerLibres(libres, q = '') {
  const mots = plat(q).replace(/^n\s*°?\s*/, '').split(/\s+/).filter(Boolean);
  const num = (x) => Number(str(x).replace(/\D/g, '')) || 0;
  return (Array.isArray(libres) ? libres : []).filter((f) => {
    if (!f) return false;
    const hay = [plat(f.numero), plat(f.titre), plat(f.taille)].join(' ');
    return mots.every((m) => hay.includes(m) || (/^\d+$/.test(m) && plat(f.numero).replace(/\D/g, '') === m));
  }).sort((a, b) => (Date.parse(b.at || '') || 0) - (Date.parse(a.at || '') || 0) || num(b.numero) - num(a.numero));
}
// « Du même achat » : les articles libres dont la PHOTO est exactement un fichier de CET achat (§5 : la photo exacte est une
// identité ; jamais une photo qui ressemble). Un fichier porté par deux articles libres n'en désigne aucun (ambigu). `sur` :
// prouvé par identité ⇒ peut être relié tout seul (case libre, geste annulable).
//   libres : [{ cle, photo, … }] ; photosAchat : les adresses des photos de l'achat ; clePhoto(url) → le fichier (l'app).
export function candidatsMemeAchat(libres, photosAchat, clePhoto = (u) => str(u)) {
  const fichiers = new Set((Array.isArray(photosAchat) ? photosAchat : []).map((u) => (u ? str(clePhoto(u)) : '')).filter(Boolean));
  if (!fichiers.size) return [];
  const parFichier = new Map();
  for (const f of (Array.isArray(libres) ? libres : [])) {
    const k = f && f.photo ? str(clePhoto(f.photo)) : '';
    if (!k || !fichiers.has(k)) continue;
    if (!parFichier.has(k)) parFichier.set(k, []);
    parFichier.get(k).push(f);
  }
  return [...parFichier.values()].filter((l) => l.length === 1).map((l) => ({ ...l[0], sur: true }));
}
