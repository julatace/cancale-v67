// ── UNE VENTE EN LOT, VUE PARTOUT OÙ ELLE PARAÎT (30 déc., v18-lotapp) ──
// Julien, 30 déc. au soir, sur une vente en lot de 2 articles : « c'est marqué deux lots, deux articles », « je vois que le premier
// article », « je veux le détail de mes deux articles dans l'application […] l'application, c'est un compte rendu global de toutes
// les extensions qui sont connectées ».
// CAUSE : la rangée, la fiche, « En route » et Aujourd'hui écrivaient le titre brut de la liste Vinted (« Lot 2 articles ») et
// montraient la photo et la taille de la commande, c'est-à-dire celles du PREMIER article ; seule la rangée « À envoyer » savait
// déplier le lot, et la fiche de la vente n'en montrait rien.
// LA RÈGLE (une seule, ici ; exécutée par scripts/audit-vente-lot-partout.cjs) :
//   1. Le titre d'une vente en lot est « Lot · N articles » (pluriel par tr()), jamais le titre brut de Vinted ni « N lots ».
//      N = le nombre d'articles LUS de la transaction ; pas encore lus ⇒ le nombre que donne le titre Vinted (« Lot 3 articles » :
//      un NOMBRE, jamais une identité) ; aucun des deux ⇒ « Lot ».
//   2. Chaque article a SA ligne : photo, N° (par IDENTITÉ — `resumeVenteLot`, l'identifiant d'annonce de `order.items`, sa photo
//      exacte ou SON lien « Relier » ; jamais le titre), titre, taille. Inconnu ⇒ null, que l'écran écrit « — » ; rien d'inventé.
//   3. Le prix reste celui du LOT (une vente, son total) : rien n'est divisé ici.
/* eslint-disable */
import { titreDitLot } from './venteLot.js';

// Le NOMBRE d'articles que dit le titre de la liste Vinted (« Lot 3 articles », « Lot de 3 articles ») ; sinon null.
export const nombreDuTitreLot = (titre) => {
  if (!titreDitLot(titre)) return null;
  // Le titre que VINTED donne à une commande de plusieurs annonces, en entier (« Lot 3 articles ») : une annonce seule titrée
  // « Lot 2 paires de chaussettes » n'en est pas un.
  const m = /^\s*lot\s+(?:de\s+)?(\d{1,3})\s+(?:articles?|items?|art[ií]culos?|articoli|artikel)\s*$/i.exec(String(titre || ''));
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n >= 2 ? n : null;
};

const texte = (v) => { const s = v == null ? '' : String(v).trim(); return s || null; };

// La vue d'un lot. `lot` = `resumeVenteLot(...)` (ou { lu:false, attente } pendant la lecture), `titre` = le titre de la vente.
// → null si ce n'est pas une vente en lot ; sinon { n, lu, attente, articles: [{ item, titre, taille, num, photo, conflit }] }.
// `lot` null ⇒ pas un lot (la transaction lue n'a qu'un article, ou la vente n'est pas titrée « Lot … ») : rien n'est changé.
export const vueLot = (lot, titre) => {
  if (!lot || typeof lot !== 'object') return null;
  const lu = !!(lot && lot.lu && Array.isArray(lot.articles) && lot.articles.length > 1);
  const nTitre = nombreDuTitreLot(titre);
  if (!lu && nTitre == null && !(lot && Number.isInteger(lot.n) && lot.n > 1)) return null;
  const articles = lu ? lot.articles.map((a) => ({
    item: texte(a && a.item), titre: texte(a && a.titre), taille: texte(a && a.taille), num: texte(a && a.num), photo: texte(a && a.photo), conflit: !!(a && a.conflit),
  })) : [];
  const n = lu ? articles.length : (lot && Number.isInteger(lot.n) && lot.n > 1 ? lot.n : nTitre);
  return { n, lu, attente: !lu && !!(lot && lot.attente), articles };
};

// Le titre affiché : « Lot · N articles » (clé `lot29.titre`), « Lot » sans nombre ; `trf` = tr de src/i18n.
export const titreLot = (vue, trf) => (vue && Number.isInteger(vue.n) && vue.n > 1 ? trf('lot29.titre', { n: vue.n }) : trf('lot29.titreSans'));

// La taille d'un article sans la redire quand le titre la porte déjà (« … taille 42 » · 42).
export const tailleAAfficher = (a) => {
  if (!a || !a.taille) return null;
  const t = String(a.taille).trim(), ti = String(a.titre || '');
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s·(/])(?:taille\\s*|t\\.?\\s*)?${esc}(?=$|[\\s·)/,])`, 'i').test(ti) ? null : t;
};

// ── (30 déc., v18-lotapp2 — Julien : « on doit pouvoir relier chaque article à un achat ») L'ACHAT DE CHAQUE ARTICLE ──
// `lot` = la vue de l'écran (src/ecrans/Comptabilite.jsx `lotPourVue`) : chaque article porte `achatLien` = { cle, relie, achat }
// lu sur la fiche de SON annonce (identité : l'identifiant d'annonce, sinon la photo exacte — jamais le titre).
//   · `etat` : 'achete' (coût connu) · 'aSaisir' (relié, prix pas su : un achat en lot n'est jamais divisé) · 'libre' (rien) ·
//     'sansIdentite' (aucun identifiant d'annonce : rien ne peut être relié à CET article — dit, jamais deviné) ;
//   · `couverture` : combien d'articles ont leur achat sur combien ; `complet` seulement quand le coût du LOT est connu (posé sur la
//     vente par lui, ou tous les articles connus : `achatLot`) — un bénéfice partiel n'est jamais présenté comme complet ;
//   · `lotRelie` : un lien posé AVANT sur la vente elle-même (« Relié au lot »), gardé visible, rattaché à aucun article.
export const achatsArticlesLot = (lot) => {
  if (!lot || !lot.lu || !Array.isArray(lot.articles) || lot.articles.length < 2) return null;
  const articles = lot.articles.map((a) => {
    const l = (a && a.achatLien) || {};
    const achat = Number.isSafeInteger(l.achat) && l.achat >= 0 ? l.achat : null;
    const etat = !(a && a.item) ? 'sansIdentite' : achat != null ? 'achete' : l.relie ? 'aSaisir' : 'libre';
    return { item: (a && a.item) || null, cle: l.cle || null, etat, achat, relie: !!l.relie };
  });
  const relies = articles.filter((a) => a.etat === 'achete' || a.etat === 'aSaisir').length;
  const coutLot = lot.achat && Number.isSafeInteger(lot.achat.achat) ? lot.achat.achat : null;
  const lr = lot.lotRelie ? { achat: Number.isSafeInteger(lot.lotRelie.achat) ? lot.lotRelie.achat : null } : null;
  return { articles, couverture: { relies, n: articles.length, complet: coutLot != null }, coutLot, lotRelie: lr };
};
