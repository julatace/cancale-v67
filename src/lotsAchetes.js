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
  for (const [k, e] of Object.entries(fiches)) if (estObjet(e) && txDe(e.buyFromId) === t) out.push({ cle: 'f:' + k, numero: str(e.numero), titre: str(e.title) });
  for (const [k, e] of Object.entries(saleOv)) if (estObjet(e) && txDe(e.buyFromId) === t) out.push({ cle: 'v:' + k, numero: str(e.numero), titre: str(e.title || (e.buyFrom && e.buyFrom.title)) });
  return out.sort((a, b) => (!a.numero) - (!b.numero) || (Number(a.numero.replace(/\D/g, '')) || 0) - (Number(b.numero.replace(/\D/g, '')) || 0) || a.cle.localeCompare(b.cle));
}

// ── 2. CET ACHAT EST-IL SUIVI COMME UN LOT ? ────────────────────────────────────────────────────────────────────────
// Un lot : la règle de l'écran Achats (`estLot` : titre « Lot … », plusieurs articles dans SA transaction, lot déclaré par
// lui) — passée par l'appelant —, OU plusieurs articles reliés à CET achat par identité, OU un article relié marqué lot.
export function estLotSuivi({ achatEstLot = false, articles = [], marqueLot = false } = {}) {
  if (achatEstLot === true || marqueLot === true) return true;
  return Array.isArray(articles) && articles.length >= 2;
}

// ── 3. LE SUIVI ─────────────────────────────────────────────────────────────────────────────────────────────────────
// prixC    : le prix PAYÉ du lot, en centimes (le reçu juste, sinon la commande — dit par l'appelant), ou null (pas su).
// articles : `articlesDuLot` + l'état lu de chacun : { cle, numero, titre, etat: 'vendu' | 'enLigne' | 'pasEnLigne' | null }
//            (null = annonces pas lues). undefined ⇒ en cours ; null ⇒ pas su.
// ventes   : les ventes du lot, chacune rattachée par IDENTITÉ (l'entrée de la vente porte `buyFromId` = ce lot) :
//            [{ id: 'vinted:<tx>' | 'ebay:<id>' | …, cle: la clé de l'article (ou '' : pas su lequel), etat, recuC }]
//            etat : 'recu' (argent versé, `recuC` en centimes) · 'attente' (vendue, pas encore versée) ·
//                   'sansMontant' (vendue, montant reçu pas lu). undefined ⇒ en cours ; null ⇒ pas su.
// Rend { etat: 'encours' | 'passu' | 'lu', n, vendus, enStock, pasEnLigne, pasSu, nRecus, attente, sansMontant,
//        recupereC, prixC, resteC, rembourse, complet, toutVendu, beneficeC, lignes }.
export function suiviLot({ prixC = null, articles, ventes } = {}) {
  const prix = entier(prixC) && prixC >= 0 ? prixC : null;
  if (articles === undefined || ventes === undefined) return { etat: 'encours', prixC: prix };
  if (!Array.isArray(articles) || !Array.isArray(ventes)) return { etat: 'passu', prixC: prix };
  // Une vente, une fois (identité) ; une vente annulée n'arrive jamais ici (l'appelant l'écarte).
  const vus = new Set(), vs = [];
  for (const v of ventes) {
    if (!v || !str(v.id) || vus.has(str(v.id))) continue;
    vus.add(str(v.id));
    const etat = v.etat === 'recu' && entier(v.recuC) && v.recuC >= 0 ? 'recu' : v.etat === 'attente' ? 'attente' : 'sansMontant';
    vs.push({ id: str(v.id), cle: str(v.cle), etat, recuC: etat === 'recu' ? v.recuC : null });
  }
  const cles = new Set(articles.map((a) => a && str(a.cle)).filter(Boolean));
  const ventesDe = new Map();
  const orphelines = [];
  for (const v of vs) {
    if (v.cle && cles.has(v.cle)) { if (!ventesDe.has(v.cle)) ventesDe.set(v.cle, []); ventesDe.get(v.cle).push(v); }
    else orphelines.push(v);   // une vente du lot (par identité) dont l'article précis n'est pas su : comptée à part, jamais rangée sur un autre
  }
  const lignes = [];
  let vendus = 0, enStock = 0, pasEnLigne = 0, pasSu = 0, sansMontant = 0, attente = 0, nRecus = 0, recupereC = 0;
  const compterVentes = (l) => {
    for (const v of l) {
      if (v.etat === 'recu') { nRecus++; recupereC += v.recuC; }
      else if (v.etat === 'attente') attente++;
      else sansMontant++;
    }
  };
  const vusArt = new Set();
  for (const a of articles) {
    if (!a || !str(a.cle) || vusArt.has(str(a.cle))) continue;
    vusArt.add(str(a.cle));
    const l = ventesDe.get(str(a.cle)) || [];
    let etat;
    if (l.length) etat = 'vendu';
    else if (a.etat === 'vendu') etat = 'vendu';
    else if (a.etat === 'enLigne') etat = 'enLigne';
    else if (a.etat === 'pasEnLigne') etat = 'pasEnLigne';
    else etat = null;
    if (etat === 'vendu') {
      vendus++;
      // Vendue selon les annonces, mais aucune vente retrouvée par identité : son argent n'est pas lu ⇒ « sans montant ».
      if (!l.length) sansMontant++; else compterVentes(l);
    } else if (etat === 'enLigne') enStock++;
    else if (etat === 'pasEnLigne') pasEnLigne++;
    else pasSu++;
    const recuArt = l.filter((v) => v.etat === 'recu').reduce((s, v) => s + v.recuC, 0);
    lignes.push({ cle: str(a.cle), numero: str(a.numero), titre: str(a.titre), etat,
      argent: !l.length ? (etat === 'vendu' ? 'sansMontant' : null) : l.some((v) => v.etat === 'sansMontant') ? 'sansMontant' : l.some((v) => v.etat === 'attente') ? 'attente' : 'recu',
      recuC: l.some((v) => v.etat === 'recu') ? recuArt : null });
  }
  for (const v of orphelines) {
    vendus++; compterVentes([v]);
    lignes.push({ cle: '', venteId: v.id, numero: '', titre: '', etat: 'vendu', argent: v.etat, recuC: v.recuC });
  }
  const n = lignes.length;
  const complet = sansMontant === 0;
  const toutVendu = n > 0 && vendus === n;
  const rembourse = prix == null || prix <= 0 ? null : recupereC >= prix;
  const beneficeC = prix != null && toutVendu && complet && attente === 0 ? recupereC - prix : null;
  const resteC = prix != null && recupereC < prix ? prix - recupereC : (prix != null ? 0 : null);
  return { etat: 'lu', n, vendus, enStock, pasEnLigne, pasSu, nRecus, attente, sansMontant, recupereC, prixC: prix, resteC, rembourse, complet, toutVendu, beneficeC, lignes };
}

// La part du prix déjà revenue, en pour cent (0–100), pour la barre — jamais au-delà de 100, null si pas su.
export function pctRecupere(s) {
  if (!s || s.etat !== 'lu' || !entier(s.prixC) || s.prixC <= 0) return null;
  return Math.max(0, Math.min(100, Math.floor((s.recupereC * 100) / s.prixC)));
}

// ── 4. AJOUTER UN ARTICLE AU LOT — SON toucher ──────────────────────────────────────────────────────────────────────
// L'écriture : le lien (n° de transaction + instantané, `lot: true`). AUCUN prix n'est posé (le prix du lot n'est jamais
// divisé, ni posé entier sur un article) ; un prix déjà saisi reste tel quel. `confirme !== true` ⇒ rien.
//   entree : la fiche (ou la correction de vente) RELUE ; achat : la commande lue.
export function ecritureAjoutLot(entree, achat, { confirme = false, accNom = '', photo = '' } = {}) {
  if (confirme !== true) return null;
  const tx = txDe(achat && achat.transaction_id); if (!tx) return null;
  const x = estObjet(entree) ? entree : {};
  // Déjà relié à un AUTRE achat : on ne déplace rien en silence (il délie d'abord, depuis la fiche).
  if (txDe(x.buyFromId) && txDe(x.buyFromId) !== tx) return null;
  const avant = estObjet(x.buyFrom) ? x.buyFrom : {};
  return { buyFromId: tx, buyFrom: { ...avant, title: str(achat.title), date: str(achat.date), photo: photo || str(avant.photo), price: null, devise: 'EUR', status: str(achat.status), account: accNom || str(avant.account), lot: true } };
}

// ── 5. LE LOT D'UN ARTICLE (la fiche : « Fait partie du lot … ») ────────────────────────────────────────────────────
// entree : la fiche ou la correction qui porte le lien (`buyFromId`) ; fiches/saleOv : lus. Rend { tx, titre, n } ou null.
export function lotDeLArticle(entree, { fiches, saleOv, achatEstLot = false } = {}) {
  const tx = txDe(entree && entree.buyFromId); if (!tx) return null;
  const arts = articlesDuLot(tx, { fiches, saleOv });
  if (!Array.isArray(arts)) return null;
  const marque = !!(entree.buyFrom && entree.buyFrom.lot === true);
  if (!estLotSuivi({ achatEstLot, articles: arts, marqueLot: marque })) return null;
  return { tx, titre: str(entree.buyFrom && entree.buyFrom.title), n: arts.length };
}
