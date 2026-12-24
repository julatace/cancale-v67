// ════════════════════════════════════════════════════════════════════════════
//  SUGGESTIONS D'ACHAT À RELIER (3 nov. 2026, Julien 14 h 12-14 h 14)
// ════════════════════════════════════════════════════════════════════════════
// « Je veux juste les SUGGESTIONS pour relier une annonce, une vente à un
// achat » — « ne prends pas en compte la photo, mais la couleur, la taille et la
// marque » — « si les suggestions ne sont pas bonnes, on doit pouvoir relier à
// TOUS les achats non reliés, si ce n'est pas des lots ».
//
// Une suggestion est une PROPOSITION (§5 : elle peut utiliser la ressemblance) ;
// c'est TOUJOURS son tap qui relie. Rien ici n'écrit.
//   · même MARQUE obligatoire (inconnue d'un côté ⇒ pas de suggestion) ;
//   · même TAILLE obligatoire, connue des DEUX côtés, comparée après
//     normalisation d'écriture (« 42,5 » = « 42.5 » = « 42½ » ; « 42 2/3 » ≠ « 42,5 ») ;
//   · MODÈLE (§5) : connu des deux côtés et différent ⇒ écartée (mesuré le 3 nov. :
//     « adidas spezial noir 35,5 » se voyait proposer « Adidas samba 35,5 ») ;
//   · (15 nov., captures de Julien) au moins UN MOT DE MODÈLE COMMUN (hors marque,
//     couleurs, tailles, petits nombres et mots vides en six langues : « maat »,
//     « Gr. », « taille », « Größe »…) — sinon écartée : « nike zoom fly 5 noir et
//     rose » se voyait proposer « Nike speakers maat 40 » (modèle inconnu d'un côté :
//     l'ancienne règle laissait passer) ;
//   · la MARQUE se lit des deux côtés, normalisée (casse, accents, « # ») : le champ
//     « marque » de l'annonce CONTREDIT par la marque de son titre ⇒ marque pas sue ⇒
//     aucune suggestion (mesuré : « Autry reelwind low rose » portait la marque
//     « adidas » sur Vinted et recevait « #Adidas Spezial, dunkelblau, Gr. 36 ») ;
//     l'achat doit porter CETTE marque (reconnue, ou écrite dans son titre) ;
//   · COULEUR : connue des deux côtés et sans couleur commune ⇒ écartée ;
//     commune ⇒ rang 1 (les trois critères) ; inconnue d'un côté ⇒ rang 2
//     (marque + taille). Jamais la marque seule.
//   · achat ANTÉRIEUR à la mise en ligne / la vente (date d'achat inconnue ⇒ écarté) ;
//   · pas déjà relié ailleurs (sauf un LOT qui n'a pas atteint son nombre d'articles) ;
//   · pas remboursé / annulé / échoué (`ACHAT_SANS_COUT`, la règle de prixAchatPropose).
// Rien ne passe ⇒ RIEN n'est affiché (pas de suggestion faible).
//
// LOTS — forme MESURÉE (3 nov., lecture seule, 734 achats) : Vinted n'expose
// aucun champ de nombre d'articles sur `my_orders` (clés : conversation_id, date,
// photo, photo_url, price, status, title, transaction_id, transaction_user_status) ;
// un lot se lit dans son TITRE : « Lot 3 articles » (titre que Vinted donne à un
// lot, 34 fois), « Lot de 2 paires … », « Lot … » sans nombre (8 fois).
//
// Module PUR : l'app (sélecteur « Relier un achat ») et
// `scripts/audit-suggestions-achat.cjs` exécutent CES fonctions. La marque et
// les couleurs viennent des règles de l'app (`extractBrand`, `extractColors`),
// passées en paramètre : une seule définition (§11).
import { achatHorsRelier, raisonStatut, lireHorsRelier } from './achatsHorsRelier.js';
import { moisParis } from './dateParis.js';
import { achatChezMoi, etatAchatChezMoi } from './achatChezMoi.js';   // (21 nov., lot relier-retires) seuls les achats CHEZ LUI se relient

const txDe = (a) => (a && a.transaction_id != null ? String(a.transaction_id) : '');
const prixDe = (a) => { const v = Number(a && a.price && typeof a.price === 'object' ? a.price.amount : a && a.price); return Number.isFinite(v) && v > 0 ? v : null; };
const dateMs = (d) => { if (d == null || d === '') return NaN; const t = typeof d === 'number' ? (d < 1e12 ? d * 1000 : d) : Date.parse(d); return Number.isFinite(t) ? t : NaN; };

// ── Le lot ──────────────────────────────────────────────────────────────────
// { lot: false } · { lot: true, n: 3 } · { lot: true, n: null } (nombre pas écrit).
export function lotDe(achat) {
  // (17 nov., lot relier-tout-achat) Le nombre d'articles LU (détail de la transaction, ou déclaré par lui) posé sur l'achat
  // par la feuille (`_nbArticles`, la règle `nombreLot` de src/achatsSourcing.js) fait foi avant le titre.
  const nb = Number(achat && achat._nbArticles);
  if (Number.isInteger(nb) && nb > 1) return { lot: true, n: nb };
  const t = String((achat && achat.title) || '').trim();
  if (!/^lot\b/i.test(t)) return { lot: false, n: null };
  const m = /^lot\s+(?:de\s+)?(\d{1,3})\b/i.exec(t);
  const n = m ? Number(m[1]) : null;
  return { lot: true, n: n && n >= 2 ? n : null };
}

// ── La taille, normalisée d'écriture ───────────────────────────────────────
// « 42,5 » / « 42.5 » / « 42½ » ⇒ « 42.5 » ; « 42 2/3 » ⇒ « 42 2/3 » ; « 42 » ⇒ « 42 ».
// (16 nov., relier-fiable) « 42⅔ », « 42,66 », « 42,67 » ⇒ « 42 2/3 » ; « 42⅓ », « 42,33 » ⇒ « 42 1/3 » ;
// « 42,0 » ⇒ « 42 » (la même pointure écrite autrement ne doit ni écarter ni confirmer à tort).
const tiers = (s) => String(s == null ? '' : s).replace(/⅔/g, ' 2/3').replace(/⅓/g, ' 1/3')
  .replace(/(\d)\s*[.,]\s*6[67]?(?![0-9])/g, '$1 2/3').replace(/(\d)\s*[.,]\s*33?(?![0-9])/g, '$1 1/3').replace(/(\d)\s*[.,]\s*0+(?![0-9])/g, '$1');
export function tailleNorm(s) {
  const t = tiers(s).toLowerCase().replace(/\s+/g, ' ').trim();
  const m = /(?:^|[^0-9])(3[0-9]|4[0-9]|5[0-2])(?:\s*([12])\s*\/\s*3|\s*[.,]\s*5|\s*½)?(?![0-9])/.exec(t);
  if (!m) return '';
  const reste = m[0].slice(m[0].indexOf(m[1]) + m[1].length);
  if (m[2]) return `${m[1]} ${m[2]}/3`;
  if (/[.,½]/.test(reste)) return `${m[1]}.5`;
  return m[1];
}
// Une taille lue dans un TITRE : après « taille / pointure / t / eu / fr / maat /
// n. / size » d'abord, sinon un nombre isolé 34-52 (les modèles 90/95/97/270
// sont hors plage).
export function tailleDuTitre(titre) {
  const t = tiers(titre || '').toLowerCase();
  const apres = /(?:taille|pointure|size|maat|eu|fr|\bt|\bn)\s*[.:]?\s*((?:3[4-9]|4[0-9]|5[0-2])(?:\s*[12]\s*\/\s*3|\s*[.,]\s*5|\s*½)?)(?![0-9])/.exec(t);
  if (apres) return tailleNorm(apres[1]);
  const seul = /(?:^|[^0-9.,/])((?:3[4-9]|4[0-9]|5[0-2])(?:\s+[12]\s*\/\s*3|[.,]5|½)?)(?![0-9/])/.exec(t);
  return seul ? tailleNorm(seul[1]) : '';
}

// ── Combien d'articles sont reliés à chaque achat ───────────────────────────
// `numeros` (fiches) et `saleOv` (ventes sans fiche) : Map tx → nombre de liens.
// (24 déc., republication-filigrane) UN ARTICLE = UN N° : l'annonce republiée continue la fiche de l'ancienne (même N°, même achat,
// `ficheContinuee`) et la vente porte le N° de sa fiche — deux lignes au même achat ET au même N° comptent pour UN article (comme
// `prixAPoser`). Une ligne sans N° compte seule.
const cleNumLien = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
export function liensParAchat(numeros, saleOv) {
  const vus = new Map();
  let i = 0;
  for (const src of [numeros, saleOv]) for (const e of Object.values(src || {})) {
    if (!e || e.buyFromId == null || String(e.buyFromId) === '') continue;
    const k = String(e.buyFromId); const n = cleNumLien(e.numero);
    if (!vus.has(k)) vus.set(k, new Set());
    vus.get(k).add(n ? 'n:' + n : 'l:' + (i++));
  }
  const m = new Map();
  for (const [k, s] of vus) m.set(k, s.size);
  return m;
}
// L'achat peut-il encore être relié ? `curTx` : celui déjà relié à CET article.
// Un lot reste proposable tant qu'il n'a pas atteint son nombre d'articles
// (nombre pas écrit ⇒ toujours proposable : on ne devine pas sa taille).
export function achatDisponible(achat, liens, curTx = '') {
  const tx = txDe(achat);
  if (!tx) return false;
  if (curTx && String(curTx) === tx) return true;
  const n = (liens && liens.get(tx)) || 0;
  if (!n) return true;
  const l = lotDe(achat);
  return l.lot && (l.n == null || n < l.n);
}
// (16 nov., lot achats-retour) Hors relier : annulé, remboursé, en retour, en litige — le statut, et les
// PREUVES publiées par l'écran qui les lit (bordereau de retour, remboursement, litige ouvert, par SON n°) :
// src/achatsHorsRelier.js. Un litige clos sans retour (commande finalisée) redevient proposable.
export const achatAnnule = (achat) => achatHorsRelier(achat);
// « lot · 2/5 reliés » (ou « lot · 2 reliés » sans nombre écrit). '' hors lot.
export function etiquetteLot(achat, liens) {
  const l = lotDe(achat); if (!l.lot) return '';
  const n = (liens && liens.get(txDe(achat))) || 0;
  return l.n ? `lot · ${n}/${l.n} reliés` : `lot · ${n} relié${n > 1 ? 's' : ''}`;
}
// Une INDICATION (jamais pré-remplie, jamais écrite) : prix du lot ÷ nombre d'articles.
export function prixIndicatifLot(achat) {
  const l = lotDe(achat), p = prixDe(achat);
  return l.lot && l.n && p != null ? Math.round((p / l.n) * 100) / 100 : null;
}

// ── Les suggestions ─────────────────────────────────────────────────────────
// cible : { titre, marque?, taille?, couleur? (texte), dateRef? (mise en ligne ou
// vente), curTx? } · achats : la liste captée · liens : `liensParAchat`.
// marqueDe(texte) → nom | null ; couleursDe(texte) → [noms].
// Rend [{ achat, rang: 1|2, marque, taille, couleurs }] (au plus `max`).
// ── La marque et les mots de modèle, normalisés (15 nov.) ─────────────────────
// Normalisation : minuscules, sans accents, tout ce qui n'est ni lettre ni chiffre
// devient une espace (« #Adidas » = « adidas », « Größe » = « grosse »).
export const normMots = (s) => String(s == null ? '' : s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();
// Le titre porte-t-il cette marque (mots entiers) ? « new balance » dans « New-Balance 550 ».
export const titrePorteMarque = (titre, marque) => { const m = normMots(marque); return !!m && (' ' + normMots(titre) + ' ').includes(' ' + m + ' '); };
// Deux marques sont la même quand l'une contient l'autre en mots entiers (« air jordan » / « jordan »).
export const memeMarque = (a, b) => { const x = normMots(a), y = normMots(b); return !!x && !!y && (x === y || (' ' + x + ' ').includes(' ' + y + ' ') || (' ' + y + ' ').includes(' ' + x + ' ')); };
// La marque d'une ANNONCE se PROUVE par son titre (mesuré le 15 nov. : 81 annonces sur 691 ont un
// champ « marque » absent du titre — « Nike SB », « Nike x Sacai » (reconnues : Nike, écrite),
// « no marque », et « adidas » sur une « Autry reelwind low rose ») :
//   · le champ (choisi sur Vinted, ramené à la marque reconnue) écrit dans le titre ⇒ lui ;
//   · le champ est une marque RECONNUE mais absente du titre ⇒ '' (pas su : le titre la contredit
//     ou ne la confirme pas — « Autry … » marquée « adidas ») ;
//   · sinon la marque reconnue dans le titre (« no marque » + « adidas spezial… » ⇒ adidas), ou ''.
export function marqueAnnonce({ marque, titre } = {}, marqueDe) {
  const reconnue = marque ? marqueDe(String(marque)) : null;
  const champ = normMots(reconnue || marque);
  if (champ && titrePorteMarque(titre, champ)) return champ;
  if (reconnue) return '';
  return normMots(marqueDe(String(titre || '')));
}
// Les mots vides d'un titre, en six langues (fr, en, nl, de, it, es) : tailles, genres,
// « chaussures », état, liaisons. Un mot vide ne fait jamais une ressemblance de modèle.
export const MOTS_VIDES = new Set([
  'taille', 'tailles', 'pointure', 'pointures', 'size', 'maat', 'gr', 'groesse', 'grosse', 'gross', 'talla', 'taglia', 'numero', 'nr',
  'no', 'tg', 'eu', 'eur', 'fr', 'us', 'uk', 'it', 't', 'n', 'et', 'and', 'und', 'en',
  'de', 'du', 'des', 'le', 'la', 'les', 'un', 'une', 'une', 'of', 'the', 'for', 'pour', 'avec',
  'with', 'met', 'mit', 'con', 'y', 'e', 'o', 'ou', 'or', 'sur', 'van', 'der', 'die', 'das',
  'el', 'los', 'il', 'lo', 'homme', 'femme', 'enfant', 'mixte', 'men', 'man', 'women', 'woman', 'kids', 'unisex',
  'unisexe', 'herren', 'damen', 'heren', 'dames', 'uomo', 'donna', 'hombre', 'mujer', 'chaussures', 'chaussure', 'baskets', 'basket', 'sneakers',
  'sneaker', 'schoenen', 'schuhe', 'scarpe', 'zapatillas', 'zapatos', 'shoes', 'shoe', 'trainers', 'trainer', 'neuf', 'neuve', 'neufs', 'neuves',
  'new', 'nieuw', 'neu', 'nuovo', 'nuova', 'nuevo', 'nueva', 'comme', 'etat', 'bon', 'bonne', 'tres', 'tbe', 'be',
  'excellent', 'parfait', 'low', 'mid', 'high', 'basse', 'basses', 'montante', 'montantes', 'paire', 'paires', 'pair', 'lot', 'boite',
  'box', 'original', 'originale', 'originals', 'authentique', 'vintage', 'rare',
]);
// Les mots de MODÈLE d'un titre : hors marque, couleurs, mots vides, tailles (34-52, demi-tailles)
// et petits nombres (« 5 » de « zoom fly 5 » ne suffit pas à lui seul). « air max 1 » ⇒ air, max.
export function motsModeleAchat(titre, marque, couleursDe) {
  const mq = new Set(normMots(marque).split(' ').filter(Boolean));
  return new Set(normMots(titre).split(' ').filter((w) => w && !mq.has(w) && !MOTS_VIDES.has(w)
    && !(/^\d+$/.test(w) && w.length <= 2) && !(/^[a-z]$/.test(w))
    && !(typeof couleursDe === 'function' && (couleursDe(w) || []).length)));
}

export function suggestionsAchat({ cible, achats, liens, marqueDe, couleursDe, modeleDe = null, max = 3 } = {}) {
  if (!cible || typeof marqueDe !== 'function' || typeof couleursDe !== 'function' || !Array.isArray(achats)) return [];
  const bas = (s) => String(s || '').trim().toLowerCase();
  const titre = String(cible.titre || '');
  const marque = marqueAnnonce({ marque: cible.marque, titre }, marqueDe);
  const taille = cible.taille ? tailleNorm(cible.taille) : tailleDuTitre(titre);
  const couleurs = (couleursDe([cible.couleur || '', titre].join(' ')) || []).map(bas);
  if (!marque || !taille) return [];
  const ref = dateMs(cible.dateRef);
  // §5 : deux MODÈLES connus et différents (« Spezial » / « Samba ») ⇒ écartée.
  const modele = typeof modeleDe === 'function' ? modeleDe(titre) : null;
  // (15 nov.) Les mots de modèle de l'annonce : aucun ⇒ aucune suggestion (jamais la marque seule).
  const mots = motsModeleAchat(titre, marque, couleursDe);
  if (!mots.size) return [];
  const out = [];
  for (const a of achats) {
    if (!a || !txDe(a) || achatAnnule(a) || !achatDisponible(a, liens, cible.curTx)) continue;
    if (!achatChezMoi(a) && !(cible.curTx && String(cible.curTx) === txDe(a))) continue;   // (21 nov.) pas chez lui ⇒ jamais proposé
    const t = String(a.title || '');
    // La marque de l'achat : CELLE de l'annonce, reconnue ou écrite dans son titre ; une autre ⇒ écartée.
    const ma = normMots(marqueDe(t));
    if (ma ? !memeMarque(ma, marque) : !titrePorteMarque(t, marque)) continue;
    // Au moins un mot de modèle commun.
    const motsA = motsModeleAchat(t, marque, couleursDe);
    if (![...mots].some((w) => motsA.has(w))) continue;
    const ta = tailleDuTitre(t);
    if (!ta || ta !== taille) continue;
    const mo = modele ? modeleDe(t) : null;
    if (modele && mo && mo !== modele) continue;
    const da = dateMs(a.date);
    if (!Number.isFinite(da) || (Number.isFinite(ref) && !(da < ref))) continue;
    const cs = (couleursDe(t) || []).map(bas);
    let rang = 2;
    if (couleurs.length && cs.length) { if (!cs.some((c) => couleurs.includes(c))) continue; rang = 1; }
    out.push({ achat: a, rang, marque, taille, couleurs: cs, da });
  }
  out.sort((x, y) => (x.rang - y.rang) || (y.da - x.da));
  return out.slice(0, max).map(({ da, ...r }) => r);
}

// ── La SAISIE EN SÉRIE (« Prix d'achat à compléter ») : la MÊME règle (6 nov.) ─
// Avant, la saisie en série classait les achats par un barème (`scoreAchatPrep` de
// l'app) où le TITRE seul suffisait (marque + couleur + titre identique passaient
// le seuil sans taille) et où un achat POSTÉRIEUR à l'annonce pouvait être proposé
// (vague 2, point 7). Une notion, une règle (§11) : chaque ligne passe par
// `suggestionsAchat` — marque ET taille obligatoires, modèle et couleur
// contradictoires écartés, achat antérieur à la mise en ligne (ou à la vente),
// remboursés écartés, déjà reliés écartés sauf un LOT jusqu'à son nombre.
//   lignes : [{ key, titre, marque?, taille?, couleur?, dateRef? }] (dateRef = la
//            date la plus ANCIENNE connue de l'article : mise en ligne, vente, N° posé).
// Rend { [key]: [{ achat, rang, sur }] } — `sur` = les trois critères (rang 1).
export function suggestionsSaisieSerie({ lignes, achats, liens, marqueDe, couleursDe, modeleDe = null, max = 3 } = {}) {
  const out = {};
  if (!Array.isArray(lignes) || !Array.isArray(achats) || !achats.length) return out;
  for (const l of lignes) {
    if (!l || l.key == null) continue;
    const s = suggestionsAchat({ cible: { titre: l.titre || '', marque: l.marque || '', taille: l.taille || '', couleur: l.couleur || '', dateRef: l.dateRef || null, curTx: '' },
      achats, liens, marqueDe, couleursDe, modeleDe, max });
    if (s.length) out[String(l.key)] = s.map((x) => ({ ...x, sur: x.rang === 1 }));
  }
  return out;
}

// ── « Voir tous les achats » ────────────────────────────────────────────────
// Les achats pas encore reliés (un lot reste tant qu'il n'est pas complet), sans
// les remboursés, les plus récents d'abord. q : mot dans le titre, la marque ou
// le n° de transaction ; compte : nom du compte acheteur (compteDe) ; mois : 'AAAA-MM'.
// (5 nov., Julien : « relier un achat à une annonce ou une vente en sélectionnant
// par prix, par date de reçu… ») Des FILTRES de la liste — rien n'est relié sans
// SON tap :
//   prixMin / prixMax : euros, bornes incluses, sur le prix PAYÉ (`prixAchat(a)`,
//     la règle de l'app ; à défaut le prix lu de l'achat) — un prix illisible
//     n'est pas gardé quand une borne est posée ;
//   recuDu / recuAu : 'AAAA-MM-JJ' (jours inclus, heure locale), sur la DATE DE
//     RÉCEPTION LUE (`receptionDe(a)` → ms | null : livraison lue ou « Je l'ai
//     retiré » cliqué). « Pas su » ne vaut pas « oui » : une réception pas lue
//     n'est PAS gardée quand une date est posée — elle est COMPTÉE à part
//     (`sansReception`), jamais cachée en silence ;
//   marque : la marque lue du titre (`marqueDe`), sans casse ; taille : la taille
//     lue du titre (`tailleDuTitre`) = `tailleNorm(taille)`.
const jourMs = (j, fin) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(j || ''));
  if (!m) return null;
  const d = fin ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999) : new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(d.getTime()) ? d.getTime() : null;
};
const euroBorne = (v) => { if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
// (17 nov., lot relier-tout-achat — Julien : « je veux que quand je relie les paires on me laisse choisir autre chose
// que les articles achetés choisis par VRM ») La recherche couvre AUSSI la taille (lue chez Vinted `tailleDe(a)`, sinon
// écrite dans le titre), le vendeur (`vendeurDe(a)`, sinon celui de l'achat), le prix (« 45 », « 45,00 », « 45.5 »),
// la date (« 12/11 », « 12/11/2026 », « novembre », « nov. 2026 ») et le compte (`compteDe`). Le filtre de taille lit
// la même taille. Les achats hors relier (retour, litige, remboursé, annulé — `achatHorsRelier`) restent écartés,
// mais ils sont COMPTÉS (`exclus`, par raison) : la feuille dit combien sont masqués et pourquoi (§5 « un total
// partiel se dit »). Rien n'est relié ici : c'est toujours SON toucher.
const MOIS_FR = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
export function foinAchat(a, { compteDe = null, marqueDe = null, tailleDe = null, vendeurDe = null } = {}) {
  const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const parts = [a && a.title, txDe(a)];
  try { if (typeof marqueDe === 'function') parts.push(marqueDe(String((a && a.title) || '')) || ''); } catch (_) { /* rien */ }
  try { if (typeof compteDe === 'function') parts.push(compteDe(a) || ''); } catch (_) { /* rien */ }
  let t = '';
  try { t = typeof tailleDe === 'function' ? String(tailleDe(a) || '') : ''; } catch (_) { t = ''; }
  if (!t) t = tailleDuTitre(String((a && a.title) || ''));
  if (t) parts.push(t, t.replace('.', ','), 'taille ' + t, 't' + t);
  let v = '';
  try { v = typeof vendeurDe === 'function' ? String(vendeurDe(a) || '') : ''; } catch (_) { v = ''; }
  parts.push(v || (a && (a.seller || a.user_login)) || '');
  const px = prixDe(a);
  if (px != null) { const e = px.toFixed(2); parts.push(e, e.replace('.', ','), String(px), String(px).replace('.', ','), e + '€', e.replace('.', ',') + '€'); }
  const d = dateMs(a && a.date);
  if (Number.isFinite(d)) {
    const x = new Date(d), j = String(x.getDate()).padStart(2, '0'), m = String(x.getMonth() + 1).padStart(2, '0'), y = String(x.getFullYear());
    const nm = MOIS_FR[x.getMonth()];
    parts.push(`${j}/${m}/${y}`, `${j}/${m}`, `${x.getDate()}/${x.getMonth() + 1}`, `${y}-${m}-${j}`, `${y}-${m}`, `${x.getDate()} ${nm} ${y}`, nm, nm.slice(0, 3) + '.', y);
  }
  return sansAccent(parts.filter(Boolean).join(' '));
}
export function tousAchatsLibresDetail({ achats, liens, curTx = '', q = '', compte = '', mois = '', compteDe = null, marqueDe = null,
  prixMin = null, prixMax = null, prixAchat = null, recuDu = '', recuAu = '', receptionDe = null, marque = '', taille = '', tailleDe = null, vendeurDe = null,
  chezMoiDe = etatAchatChezMoi } = {}) {
  const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // « taille 43 » / « pointure 42,5 » / « T43 » dans la recherche : la TAILLE de l'achat (lue, sinon écrite), pas deux mots
  // qui se trouveraient n'importe où (« 43 » est aussi dans des n° et des prix).
  let qq = sansAccent(q), tq2 = '';
  qq = qq.replace(/(?:^|\s)(?:taille|pointure|size|t)\s*((?:3[0-9]|4[0-9]|5[0-2])(?:\s*[.,]\s*5|\s*[12]\s*\/\s*3)?)(?=\s|$)/, (m0, t) => { tq2 = tailleNorm(t); return ' '; });
  const mots = qq.split(/\s+/).filter(Boolean);
  const exclus = { total: 0, parRaison: {} };
  const tailleLue = (a) => { let t = ''; try { t = typeof tailleDe === 'function' ? String(tailleDe(a) || '') : ''; } catch (_) { t = ''; } return t ? (tailleNorm(t) || t) : tailleDuTitre(String((a && a.title) || '')); };
  const pMin = euroBorne(prixMin), pMax = euroBorne(prixMax);
  const rDu = jourMs(recuDu, false), rAu = jourMs(recuAu, true);
  const parDate = (rDu != null || rAu != null) && typeof receptionDe === 'function';
  const mq = String(marque || '').trim().toLowerCase();
  const tq = taille ? tailleNorm(taille) : '';
  const out = [], pris = [], auPoint = [];
  let sansReception = 0, pasChez = 0;
  for (const a of (Array.isArray(achats) ? achats : [])) {
    if (!a || !txDe(a)) continue;
    if (achatAnnule(a)) { exclus.total++; const r = raisonStatut(a) || ((lireHorsRelier() || new Map()).get(txDe(a))) || 'annule'; exclus.parRaison[r] = (exclus.parRaison[r] || 0) + 1; continue; }
    // (11 nov., lot DJ5) Un achat déjà relié ailleurs passe les MÊMES filtres et part dans `pris`
    // (« Déjà relié à N°… », après les libres) : visible, jamais mêlé aux libres.
    const libre = achatDisponible(a, liens, curTx);
    // (21 nov., lot relier-retires) Un achat LIBRE qui n'est pas CHEZ LUI (src/achatChezMoi.js) n'est pas reliable : au point
    // relais pas retiré ⇒ `auPoint` (montré replié, « Je l'ai retiré » le rend reliable) ; en route / payé / pas su ⇒ compté.
    // L'achat déjà relié à CET article (`curTx`) reste où il est.
    let chez = true;
    if (libre && !(curTx && String(curTx) === txDe(a))) { let e = null; try { e = typeof chezMoiDe === 'function' ? chezMoiDe(a) : { chez: true }; } catch (_) { e = null; } chez = !!(e && e.chez); if (!chez && !(e && e.etat === 'au-point')) { pasChez++; continue; } }
    if (compte && typeof compteDe === 'function' && String(compteDe(a) || '') !== compte) continue;
    const d = dateMs(a.date);
    if (mois && !(Number.isFinite(d) && moisParis(d) === mois)) continue;
    if (mots.length) {
      const foin = foinAchat(a, { compteDe, marqueDe, tailleDe, vendeurDe });
      if (!mots.every((m) => foin.includes(m))) continue;
    }
    if (mq && !(typeof marqueDe === 'function' && String(marqueDe(String(a.title || '')) || '').trim().toLowerCase() === mq)) continue;
    if (tq && tailleLue(a) !== tq) continue;
    if (tq2 && tailleLue(a) !== tq2) continue;
    if (pMin != null || pMax != null) {
      const px = typeof prixAchat === 'function' ? Number(prixAchat(a)) : prixDe(a);
      if (px == null || !Number.isFinite(px) || px <= 0) continue;
      if ((pMin != null && px < pMin) || (pMax != null && px > pMax)) continue;
    }
    if (parDate) {
      const r = receptionDe(a);
      if (r == null || !Number.isFinite(Number(r))) { if (libre) sansReception++; continue; }
      if ((rDu != null && r < rDu) || (rAu != null && r > rAu)) continue;
    }
    (!libre ? pris : chez ? out : auPoint).push({ a, d: Number.isFinite(d) ? d : -Infinity });
  }
  const parDateDesc = (x, y) => y.d - x.d;
  return { liste: out.sort(parDateDesc).map((x) => x.a), sansReception, pris: pris.sort(parDateDesc).map((x) => x.a), exclus,
    auPoint: auPoint.sort(parDateDesc).map((x) => x.a), pasChez };
}
export const tousAchatsLibres = (o = {}) => tousAchatsLibresDetail(o).liste;
// Les mois, comptes, marques et tailles présents (filtres rapides), du plus récent au plus ancien.
export function filtresAchats(achats, compteDe, marqueDe = null, tailleDe = null) {
  const mois = new Set(), comptes = new Set(), marques = new Set(), tailles = new Set();
  for (const a of (Array.isArray(achats) ? achats : [])) {
    const d = dateMs(a && a.date); if (Number.isFinite(d)) mois.add(moisParis(d));
    const c = typeof compteDe === 'function' ? String(compteDe(a) || '') : ''; if (c) comptes.add(c);
    const m = typeof marqueDe === 'function' ? String(marqueDe(String((a && a.title) || '')) || '').trim() : ''; if (m) marques.add(m);
    let tl = ''; try { tl = typeof tailleDe === 'function' ? String(tailleDe(a) || '') : ''; } catch (_) { tl = ''; }
    const t = (tl && tailleNorm(tl)) || tailleDuTitre(String((a && a.title) || '')); if (t) tailles.add(t);
  }
  const num = (t) => { const m = /^(\d+)(?:\.5| ([12])\/3)?/.exec(t); return m ? Number(m[1]) + (/\.5/.test(t) ? 0.5 : m[2] ? Number(m[2]) / 3 : 0) : 0; };
  return { mois: [...mois].sort().reverse(), comptes: [...comptes].sort(), marques: [...marques].sort((x, y) => x.localeCompare(y, 'fr')), tailles: [...tailles].sort((x, y) => num(x) - num(y)) };
}
// L'écriture d'un LOT : le prix de CET article, SAISI (jamais deviné, jamais le
// prix du lot). Montant illisible ⇒ null (rien n'est écrit).
export function ecritureLot(achat, saisi, { accNom = '', photo = '' } = {}) {
  const v = Number(String(saisi == null ? '' : saisi).replace(/\s/g, '').replace(',', '.'));
  if (!String(saisi == null ? '' : saisi).trim() || !Number.isFinite(v) || v <= 0) return null;
  const l = lotDe(achat);
  return {
    buyPrice: v.toFixed(2).replace('.', ','),
    buyFromId: txDe(achat),
    buyFrom: { title: achat.title || '', date: achat.date || '', photo, price: v, devise: 'EUR', seller: achat.seller || achat.user_login || '',
      status: achat.status || '', account: accNom, lot: true, lotN: l.n, prixLot: prixDe(achat) },
  };
}
