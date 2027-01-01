// ════════════════════════════════════════════════════════════════════════════
//  LIAISON ACHAT ⇄ ARTICLE — LA PROPOSITION PONDÉRÉE (15 nov. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Julien (15 nov., mot pour mot) : « Je veux que tu améliores la liaison entre les
// achats et les articles en vente ou vendus, avec les titres, dates de retrait,
// couleur de l'article, etc. »
//
// MESURÉ en lecture seule sur sa base (récit : docs/passation/2026-11-15-achats-liaison.md) :
//   · 2 666 achats Vinted captés (638 remboursés) ; 572 fiches numérotées, 11 reliées
//     par lui à un achat (n° de transaction) = la VÉRITÉ TERRAIN ; 2 580 ventes, aucune
//     reliée à un achat (165 prix tapés à la main) ;
//   · un achat (`my_orders`) ne porte QUE titre, prix, date de commande, statut, photo
//     (23 %) — ni marque, ni taille, ni couleur, ni catégorie : tout se lit dans son TITRE ;
//     la date de livraison n'est lue que pour 43 achats (détail de transaction) ;
//   · l'ancienne règle (`suggestionsAchat`) exigeait la taille ÉCRITE dans le titre de
//     l'achat : rejouée sur les 11 liaisons de Julien, le bon achat sort premier 5 fois
//     sur 11 (45 %), et rien n'est proposé 5 fois (« Salomon xt-6 vert kaki », « Nike
//     shox », « Nike Schuhe Gr 39 » : titres sans taille ou sans mot de modèle).
//
// LA RÈGLE (une PROPOSITION, §5 : elle peut utiliser la ressemblance ; c'est TOUJOURS
// SON toucher qui relie — ce module n'écrit rien) :
//   ÉCARTÉ (jamais proposé) :
//     · une autre MARQUE (la marque de l'annonce se prouve par son titre, `marqueAnnonce` ;
//       l'achat porte CETTE marque, reconnue ou écrite) ; marque pas sue ⇒ rien ;
//     · taille de l'article pas sue ⇒ rien ; tailles connues des deux côtés et différentes ;
//     · deux modèles reconnus différents (« air max 90 » / « air max 1 ») ;
//     · un achat qui a des mots de modèle, mais aucun en commun ;
//     · couleurs connues des deux côtés et sans couleur commune ;
//     · un achat commandé APRÈS la mise en ligne (ou la vente) ; date de commande inconnue ;
//     · remboursé / annulé ; déjà relié ailleurs (un LOT jusqu'à son nombre) ;
//     · « Ce n'est pas lui » (`refus`, synchronisé) : ce couple ne revient plus.
//   PESÉ (les poids sont MESURÉS sur sa vérité terrain : docs/passation/2026-11-15-achats-liaison.md) :
//     · les MOTS DU MODÈLE en commun, dans les deux sens (part des mots de l'article retrouvés, part
//       des mots de l'achat retrouvés) et leur nombre ; « xt-6 » = « xt 6 » = « xt6 » ; une VERSION
//       différente (« novablast 4 » / « 3 ») écarte. (Mesuré : peser chaque mot par sa rareté parmi
//       ses achats faisait MOINS bien — top-1 73 % contre 82 % sur ses 11 liaisons — : chaque mot pèse 1.)
//     · la TAILLE (identique ; ou US écrite ⇒ EU par la table de la marque) ;
//     · la COULEUR (champ de l'annonce, puis mots de couleur du titre en 7 langues) ;
//     · la CHRONOLOGIE : jours entre le retrait / la livraison (lus) — sinon la commande —
//       et la mise en ligne ; une mise en ligne qui suit de près pèse plus ;
//     · le PRIX : vendu (ou affiché) au-dessus du prix payé, sans l'exiger ;
//     · la PHOTO : la même empreinte (si l'acheteur a reposté la photo du vendeur), quand
//       les deux empreintes sont connues.
//   LE NIVEAU :
//     · « très probable » seulement si : score haut, assez de mots du modèle en commun, la taille
//       ou la couleur confirmée, pas un lot, ET l'affectation est UNIQUE dans les deux sens :
//       l'achat devance nettement le 2e achat de CET article, et CET article devance nettement le
//       2e article de CET achat (affectation globale par dominance mutuelle, jamais gloutonne :
//       50 paires identiques ⇒ aucune « très probable ») ; un achat n'est « très probable » que pour
//       UN article, et n'est plus proposé ailleurs ;
//     · « possible » sinon (deux candidats trop proches ⇒ `ambigu`, il choisit dans la liste).
//   Chaque proposition dit POURQUOI (`pourquoi` : marque, mots, taille, couleur, jours…) —
//   l'écran en fait la phrase (« même marque · même taille 42 · noire · mise en ligne 2 j après
//   le retrait »).
//
// (16 nov., lot relier-fiable) Julien, sur une capture d'Achats : la MÊME vente « N°116 Adidas Spezial »
// (violette) proposée « Possible » sous TROIS achats (bleu marine, marron, bordeaux) — « je veux que la
// liaison pour relier l'achat soit beaucoup plus fiable, sinon ça ne sert à rien de faire des propositions ».
// Ce qui a changé (récit : docs/passation/2026-11-16-relier-fiable.md) :
//   · EN LIGNE, seule la « très probable » se montre : `parArticle[key]` et `parAchat[tx]` portent AU PLUS
//     UNE proposition, affectée globalement (meilleur couple d'abord, dominance mutuelle : égalité ⇒ rien) ;
//     un achat n'est proposé qu'à UN article, un article ne reçoit qu'UN achat. Les autres candidats (qui
//     passent tous les filtres durs) vont dans `pistes[key]`, montrées SEULEMENT repliées dans la feuille
//     « Choisir un autre achat » ;
//   · « très probable » exige la taille ET la couleur connues des deux côtés et d'accord, et les mots du
//     modèle (plus jamais « la taille OU la couleur ») ; si les deux photos ont une couleur lue, elles
//     doivent s'accorder aussi ;
//   · la COULEUR d'un côté se lit dans l'ordre : le champ couleur de l'annonce, sinon les mots de couleur du
//     titre (sept langues), sinon la couleur DOMINANTE de la photo, calculée sur l'appareil
//     (src/couleurPhoto.js, sans IA, `couleurPhotoDe`) ; couleurs connues des deux côtés et sans accord ⇒
//     écarté (« violet » / « bleu marine » ; deux couleurs vives se comparent entre elles, le blanc d'une
//     semelle n'accorde pas un violet et un bleu) ;
//   · la pointure se normalise (« 42⅔ » = « 42,66 » = « 42 2/3 », « 42,0 » = « 42 ») ;
//   · un « Ce n'est pas lui » range le couple (synchronisé) : il ne revient jamais, ni en ligne ni en piste.
// Module PUR : l'app (Annonces → « Sans achat relié », Achats, « Relier un achat ») et l'audit
// exécutent CES fonctions. La marque, les couleurs et le modèle viennent des règles de l'app
// (`extractBrand`, `extractColors`, `extractModel`), passées en paramètre (§11).
import { tailleNorm, tailleDuTitre, marqueAnnonce, memeMarque, normMots, MOTS_VIDES, achatAnnule, achatDisponible, lotDe } from './suggestionsAchat.js';
// (21 nov., lot relier-retires — Julien : « ça me propose des paires que je n'ai pas retirées ») Un achat n'est proposé que
// s'il est CHEZ LUI (src/achatChezMoi.js : finalisé, retiré prouvé par le suivi ou par SON toucher, livré) — relu à chaque
// appel (la publication change sans que l'achat change). Un achat déjà relié à CET article (`curTx`) reste montré.
import { achatChezMoi } from './achatChezMoi.js';

const J = 86400e3;
const txDe = (a) => (a && a.transaction_id != null ? String(a.transaction_id) : '');
const prixNum = (p) => { const v = p && typeof p === 'object' ? p.amount : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const dateMs = (d) => { if (d == null || d === '') return NaN; const t = typeof d === 'number' ? (d < 1e12 ? d * 1000 : d) : Date.parse(d); return Number.isFinite(t) ? t : NaN; };

// ── Les poids (mesurés : voir l'en-tête et l'audit) ─────────────────────────
export const POIDS = Object.freeze({
  mots: 6,            // × la part des mots du modèle retrouvés (moyenne des deux sens)
  motsBonus: 1,       // la part dépasse 60 %
  raretes: 0.4,       // × le nombre de mots du modèle en commun (plafonné)
  raretesMax: 4,
  taille: 3,          // même taille EU
  tailleUs: 2,        // taille US de l'achat = taille EU de l'article (table de la marque)
  couleur: 2,         // une couleur en commun
  chrono: 2.5,        // × e^(−jours / 25) : jours entre le retrait (sinon la commande) et la mise en ligne
  chronoJours: 25,
  prix: 0.5,          // vendu (ou affiché) au-dessus du prix payé
  prixBas: -1,        // vendu sous 60 % du prix payé
  photo: 6,           // la même photo (empreinte)
});
export const SEUIL_POSSIBLE = 3.5;     // en dessous, rien n'est montré (pas de suggestion faible)
export const SEUIL_TRES_PROBABLE = 8;  // score minimal d'une « très probable »
export const COUVERTURE_TRES_PROBABLE = 0.5;
export const ECART_TRES_PROBABLE = 2.5; // l'écart exigé avec le 2e (dans les DEUX sens)

// ── Les couleurs : celles de l'app, et les écritures qu'elle ne lit pas ─────
// (pluriels, « kaki », « bordeaux », « dunkelblau », « écru »… — vus dans ses titres d'achat)
const COULEURS_EN_PLUS = {
  noir: ['noirs', 'noires', 'schwarze', 'schwarzer', 'zwarte', 'neri', 'nere', 'negras', 'negros'],
  blanc: ['blancs', 'blanches', 'weisse', 'weisser', 'witte', 'bianchi', 'bianche', 'blancas', 'blancos', 'offwhite', 'ivoire', 'ivory'],
  gris: ['grises', 'graue', 'grauer', 'grijze', 'argent', 'silver', 'silber'],
  bleu: ['bleus', 'bleues', 'dunkelblau', 'hellblau', 'blaue', 'blauwe', 'royal', 'azure', 'turquoise', 'celeste'],
  vert: ['verts', 'vertes', 'kaki', 'khaki', 'olive', 'grune', 'gruen', 'groene', 'verdi', 'verdes', 'menthe', 'mint'],
  rouge: ['rouges', 'bordeaux', 'burgundy', 'rote', 'roter', 'rode', 'rossi', 'rosse', 'rojas', 'rojos'],
  rose: ['roses', 'rosas', 'fuchsia'],
  jaune: ['jaunes', 'gelbe', 'gialli', 'gialle', 'amarillas'],
  violet: ['violets', 'violettes', 'mauve', 'lilas'],
  beige: ['beiges', 'ecru', 'creme', 'cremes', 'taupe', 'nude'],
  marron: ['marrons', 'marroni', 'braune', 'bruine', 'camel', 'cognac', 'chocolat'],
};
const MOT_COULEUR = new Map();
for (const [nom, mots] of Object.entries(COULEURS_EN_PLUS)) for (const m of mots) MOT_COULEUR.set(m, nom);
// Toutes les couleurs d'un texte : la règle de l'app, puis les écritures en plus (mots entiers, sans accents).
// `parMot` : la règle de l'app appliquée mot par mot (mémorisée par l'appelant : des milliers de titres).
export function couleursTexte(texte, couleursDe, parMot = false) {
  const t = String(texte || '');
  const out = new Set();
  if (typeof couleursDe === 'function') {
    if (parMot) { for (const w of t.toLowerCase().split(/[^a-zà-ÿ0-9]+/)) if (w) for (const c of couleursDe(w) || []) out.add(String(c).toLowerCase()); if (/mineral/i.test(t)) for (const c of couleursDe(t) || []) out.add(String(c).toLowerCase()); }
    else for (const c of couleursDe(t) || []) out.add(String(c).toLowerCase());
  }
  for (const w of normMots(t).split(' ')) { const c = MOT_COULEUR.get(w); if (c) out.add(c); }
  return [...out];
}
// ── (16 nov.) L'ACCORD DE DEUX COULEURS ─────────────────────────────────────
// x, y : des familles (« violet », « blanc »…). Rend la couleur d'accord, '' (désaccord) ou null (pas su).
// Deux côtés qui ont chacun une couleur VIVE se comparent sur leurs couleurs vives seulement (le blanc d'une
// semelle ne fait pas s'accorder un violet et un bleu marine) ; sinon sur tout. Une couleur lue sur une PHOTO
// tolère les seules voisines que la lecture de pixels confond (bordeaux lu rouge ou marron, marron/beige,
// rouge/rose) — jamais bleu/violet.
const NEUTRES = new Set(['noir', 'blanc', 'gris']);
const PROCHES_PHOTO = new Set(['rouge|marron', 'marron|rouge', 'marron|beige', 'beige|marron', 'rouge|rose', 'rose|rouge']);
export function couleursAccord(x, y, { photo = false } = {}) {
  const X = [...new Set((x || []).filter(Boolean))], Y = [...new Set((y || []).filter(Boolean))];
  if (!X.length || !Y.length) return null;
  const vx = X.filter((c) => !NEUTRES.has(c)), vy = Y.filter((c) => !NEUTRES.has(c));
  const a = vx.length && vy.length ? vx : X, b = vx.length && vy.length ? vy : Y;
  for (const c of a) if (b.includes(c)) return c;
  if (photo) for (const c of a) for (const d of b) if (PROCHES_PHOTO.has(c + '|' + d)) return c;
  return '';
}
// Les familles d'une lecture de photo ([{ c, part }] de src/couleurPhoto.js, ou ['bleu', …]) ; null = pas lue.
const famillesPhoto = (v) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? x.c : x)).filter((c) => typeof c === 'string' && c) : null);
// La couleur d'UN côté, dans l'ordre : le champ de l'annonce, les mots du titre, la photo.
// Rend { c: [familles], source: 'champ' | 'titre' | 'photo' | '' , photo: [familles] | null }.
export function couleurCote({ champ = '', titre = '', photo = null }, couleursDe) {
  const ph = famillesPhoto(photo);
  const ch = champ ? couleursTexte(champ, couleursDe, true) : [];
  if (ch.length) return { c: ch, source: 'champ', photo: ph };
  const t = couleursTexte(titre, couleursDe, true);
  if (t.length) return { c: t, source: 'titre', photo: ph };
  if (ph && ph.length) return { c: ph, source: 'photo', photo: ph };
  return { c: [], source: '', photo: ph };
}
const photoUrl = (p) => (typeof p === 'string' ? p : p && typeof p === 'object' ? String(p.url || p.full_size_url || '') : '');
// Des mots vides en plus de `MOTS_VIDES` (vus dans ses titres d'achat).
const VIDES_EN_PLUS = new Set(['sans', 'sur', 'vends', 'vend', 'vendu', 'porte', 'portees', 'porté', 'peu', 'jamais', 'quasi', 'etat', 'state', 'condition',
  'used', 'worn', 'gebraucht', 'getragen', 'usato', 'usado', 'gedragen', 'cm', 'eu', 'size', 'gr', 'grosse']);
const estCouleur = (w, couleursDe) => MOT_COULEUR.has(w) || (typeof couleursDe === 'function' && (couleursDe(w) || []).length > 0);

// ── La taille d'un ACHAT : EU écrite, sinon US écrite convertie par la marque ──
// Table homme (la plus vendue chez lui). Une taille US d'une autre marque ne se convertit pas
// (« pas su » : elle ne confirme rien, elle n'écarte rien).
const US_EU = {
  nike: { 6: '38.5', 6.5: '39', 7: '40', 7.5: '40.5', 8: '41', 8.5: '42', 9: '42.5', 9.5: '43', 10: '44', 10.5: '44.5', 11: '45', 11.5: '45.5', 12: '46', 13: '47.5' },
  adidas: { 5: '37 1/3', 5.5: '38', 6: '38 2/3', 6.5: '39 1/3', 7: '40', 7.5: '40 2/3', 8: '41 1/3', 8.5: '42', 9: '42 2/3', 9.5: '43 1/3', 10: '44', 10.5: '44 2/3', 11: '45 1/3', 11.5: '46', 12: '46 2/3' },
};
US_EU.jordan = US_EU.nike; US_EU['air jordan'] = US_EU.nike;
export function tailleAchat(titre, marque = '') {
  const eu = tailleDuTitre(titre);
  if (eu) return { taille: eu, us: false };
  const t = String(titre || '').toLowerCase();
  const m = /(?:\bus\s*m?\s*(\d{1,2}(?:[.,]5)?)\b|\b(\d{1,2}(?:[.,]5)?)\s*us\b)/.exec(t);
  if (!m) return { taille: '', us: false };
  const n = Number(String(m[1] || m[2]).replace(',', '.'));
  const table = US_EU[normMots(marque)];
  const v = table && table[n];
  return v ? { taille: tailleNorm(v) || v, us: true } : { taille: '', us: false };
}

// ── Les mots du modèle et leur VERSION (« xt-6 » = « xt 6 » = « xt6 ») ─────
// Hors marque, mots vides (six langues), couleurs, tailles et petits nombres seuls, lettres seules.
// Un nombre qui suit un mot du modèle (1 à 4 chiffres, hors tailles 34-52) en est la VERSION :
// « novablast 4 » ⇒ novablast + novablast:4 ; « xt6 », « r4 », « p 6000 » ⇒ xt:6, r:4, p:6000.
// Deux versions différentes du même mot ⇒ deux modèles différents (mesuré : « asics novablast 4 » se voyait
// proposer « ASICS NovaBlast 3 », « mexico 66 » « México 68 »). Les nombres de 3-4 chiffres seuls
// (« 550 », « 2002r ») sont des mots du modèle.
const TAILLE_SEULE = /^(3[4-9]|4\d|5[0-2])$/;
export function motsCles(titre, marque, couleursDe) {
  const mq = new Set(normMots(marque).split(' ').filter(Boolean));
  const w = normMots(titre).split(' ').filter(Boolean);
  const out = new Set();
  const vide = (x) => mq.has(x) || MOTS_VIDES.has(x) || VIDES_EN_PLUS.has(x);
  for (let i = 0; i < w.length; i++) {
    const a = w[i], b = w[i + 1];
    if (vide(a)) { if (b && /^\d{1,2}$/.test(b)) i++; continue; }     // « taille 42 », « gr 39 », « us 9 »
    const colle = /^([a-z]{1,4})(\d{1,4})$/.exec(a);                   // « xt6 », « r4 », « p6000 »
    if (colle) { if (colle[1].length > 1 && !vide(colle[1])) out.add(colle[1]); out.add(colle[1] + ':' + colle[2]); continue; }
    if (/^\d+(us|uk|eu|cm|fr)$/.test(a)) continue;                     // « 9 5us »
    if (/^\d+$/.test(a)) { if (a.length >= 3) out.add(a); continue; }  // un nombre seul : modèle s'il a 3-4 chiffres
    if (estCouleur(a, couleursDe)) continue;
    const version = b && /^\d{1,4}$/.test(b) && !TAILLE_SEULE.test(b) ? b : '';
    if (a.length > 1) out.add(a);
    if (version) { out.add(a + ':' + version); i++; }
  }
  return out;
}
// Les versions d'un jeu de mots : base → version.
export function versionsDe(mots) {
  const m = new Map();
  for (const w of mots) { const k = w.indexOf(':'); if (k > 0) m.set(w.slice(0, k), w.slice(k + 1)); }
  return m;
}
// La rareté de chaque mot parmi les achats (un mot présent partout ne prouve rien).
export function poidsMots(listeDeMots) {
  const df = new Map(); let n = 0;
  for (const s of listeDeMots) { n++; for (const w of s) df.set(w, (df.get(w) || 0) + 1); }
  return (w) => Math.log(1 + (n + 1) / (1 + (df.get(w) || 0)));
}

// ── Préparer un achat une fois (titre lu, marque, taille, couleurs, dates) ──
// (16 nov., stabilite-iphone — « l'app bug énormément », touchers de 1,25 à 4 s sur Ventes) Ventes demande, pour
// CHAQUE vente sans achat relié et à CHAQUE rendu, la proposition d'achat (`propositionsArticle`) : chaque appel
// re-préparait TOUS les achats (marque, mots, couleurs, normalisation du titre). Profil de l'ouverture de Ventes
// (base de 1 000 paires) : 1,3 s sur 1,5 s dans cette préparation. Ce qui ne dépend QUE de l'achat et des règles de
// texte (titre, marque, mots, couleurs, prix, dates, lot, annulé, modèle, tailles lues) est gardé par achat (même
// objet, mêmes champs lus, mêmes règles) ; la date de réception (`receptionDe`, qui peut changer) est relue à
// chaque appel. Même résultat, aucune ressemblance de plus : seule la répétition est retirée.
const PREP_ACHAT = new WeakMap();
function baseAchat(a, marqueDe, couleursDe, couleursCle, modeleDe) {
  const peutGarder = !!a && typeof a === 'object';
  if (peutGarder) {
    const g = PREP_ACHAT.get(a);
    if (g && g.marqueDe === marqueDe && g.couleursCle === couleursCle && g.modeleDe === modeleDe && g.titre === a.title && g.prixBrut === a.price
      && g.dateBrute === a.date && g.statut === a.status && g.txBrut === a.transaction_id) return g.base;
  }
  const t = String((a && a.title) || '');
  const marque = normMots(marqueDe(t));
  const base = { tx: txDe(a), t, norm: ' ' + normMots(t) + ' ', marque, couleurs: couleursTexte(t, couleursDe, true), date: dateMs(a && a.date), prix: prixNum(a && a.price),
    lot: lotDe(a).lot, annule: achatAnnule(a), mots: motsCles(t, marque, couleursDe), modele: typeof modeleDe === 'function' ? modeleDe(t) : null, tailles: new Map() };
  base.motsArr0 = [...base.mots]; base.versions0 = versionsDe(base.mots);
  if (peutGarder) PREP_ACHAT.set(a, { marqueDe, couleursCle, modeleDe, titre: a.title, prixBrut: a.price, dateBrute: a.date, statut: a.status, txBrut: a.transaction_id, base });
  return base;
}
function preparerAchat(a, { marqueDe, couleursDe, couleursCle = couleursDe, receptionDe, modeleDe, couleurPhotoDe }) {
  const base = baseAchat(a, marqueDe, couleursDe, couleursCle, modeleDe);
  const rec = typeof receptionDe === 'function' ? receptionDe(a) : null;
  const recMs = rec == null ? NaN : dateMs(typeof rec === 'object' ? rec.ms : rec);
  // (16 nov., relier-fiable) La couleur de la PHOTO (calculée sur l'appareil, elle arrive après) et (lot achats-retour)
  // « hors relier » (la carte publiée des retours / litiges change sans que l'achat change) : relues à CHAQUE appel,
  // jamais gardées avec le reste.
  const url = photoUrl(a && (a.photo || a.photo_url));
  const coul = couleurCote({ titre: base.t, photo: url && typeof couleurPhotoDe === 'function' ? couleurPhotoDe(url) : null }, couleursDe);
  return { ...base, a, couleurs: coul.c, couleurSource: coul.source, couleursPhoto: coul.photo, annule: achatAnnule(a),
    recMs, recSource: rec && typeof rec === 'object' && rec.source ? rec.source : (Number.isFinite(recMs) ? 'livraison' : ''),
    versions: null, motsArr: null, dispo: true };
}

// ── Préparer un article (annonce en vente, ou vente) ─────────────────────────
// cible : { key, titre, marque?, taille?, couleur? (texte du champ), dateRef (mise en ligne, sinon
//          vente), dateRefSource? ('en-ligne' | 'vente'), prix?, curTx?, empreinte? }
// (29 déc., vitesse — Julien : « tout doit être plus fluide ») Le modèle d'un même titre d'article, gardé par règle (`modeleDe` : une
// fonction PURE du titre, `extractModel` de l'app) : chaque calcul de l'affectation relisait le modèle de chaque article (mesuré : 120 ms
// à la 1re visite d'Achats, 2 000 ventes, 390 px ×4). La même règle, la même réponse ; au plus 10 000 titres gardés par règle.
const MODELES_GARDES = new WeakMap();
function modeleGarde(modeleDe, titre) {
  let m = MODELES_GARDES.get(modeleDe);
  if (!m) { m = new Map(); MODELES_GARDES.set(modeleDe, m); }
  if (m.has(titre)) return m.get(titre);
  const v = modeleDe(titre);
  if (m.size >= 10000) m.clear();
  m.set(titre, v);
  return v;
}
function preparerCible(c, { marqueDe, couleursDe, modeleDe, couleurPhotoDe }) {
  const titre = String(c.titre || '');
  const url = photoUrl(c.photo);
  const coul = couleurCote({ champ: c.couleur || '', titre, photo: url && typeof couleurPhotoDe === 'function' ? couleurPhotoDe(url) : null }, couleursDe);
  const marque = marqueAnnonce({ marque: c.marque, titre }, marqueDe);
  const taille = c.taille ? tailleNorm(c.taille) : tailleDuTitre(titre);
  return { c, key: String(c.key == null ? '' : c.key), titre, marque, mq: new Set(marque.split(' ').filter(Boolean)), mqArr: marque.split(' ').filter(Boolean), taille, couleurs: coul.c, couleurSource: coul.source, couleursPhoto: coul.photo,
    ref: dateMs(c.dateRef), refSource: c.dateRefSource === 'vente' ? 'vente' : 'en-ligne', prix: prixNum(c.prix), mots: marque ? motsCles(titre, marque, couleursDe) : new Set(),
    modele: typeof modeleDe === 'function' ? modeleGarde(modeleDe, titre) : null, motsArr: null };
}

// Deux modèles reconnus : compatibles quand l'un prolonge l'autre (« dunk » / « dunk low »).
const modelesCompatibles = (x, y) => !x || !y || x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ');

// ── Une paire article × achat : null (écartée) ou { score, … } ───────────────
// (les filtres les moins chers d'abord, aucune allocation tant que la paire n'est pas gardée :
//  2 500 articles × 2 600 achats doivent tenir dans la seconde)
const COMMUNS = [];
function evaluer(P, A, ctx) {
  const { refus, poids, distancePhoto } = ctx;
  // Chronologie : commandé AVANT la mise en ligne (ou la vente) ; date de commande inconnue ⇒ écarté.
  if (!Number.isFinite(A.date) || (Number.isFinite(P.ref) && !(A.date < P.ref))) return null;
  // Au moins un mot du modèle en commun (un achat SANS aucun mot de modèle est pesé plus bas).
  // Les mots de la marque de l'article ne comptent pas (« air jordan 1 » / « jordan »).
  let com = 0, totA = A.totPoids, nA = A.motsArr.length; COMMUNS.length = 0;
  for (const w of P.mqArr) if (A.mots.has(w)) { nA--; totA -= poids(w); }
  const generique = nA === 0;
  const tot = P.totPoids;
  if (!generique) {
    for (const w of P.motsArr) if (A.mots.has(w)) { com += poids(w); COMMUNS.push(w); }
    if (!COMMUNS.length) return null;
  }
  // Deux versions différentes du même mot (« novablast 4 » / « novablast 3 ») ⇒ deux modèles différents.
  for (const [base, v] of P.versions) { const va = A.versions.get(base); if (va && va !== v) return null; }
  // Remboursé / annulé ; déjà relié ailleurs (`achatDisponible`, un lot jusqu'à son nombre) ; refusé par lui.
  if (A.annule || !(A.dispo || (P.c.curTx && String(P.c.curTx) === A.tx))) return null;
  // (21 nov.) Pas chez lui (en route, au point relais pas retiré, pas su) ⇒ jamais proposé — sauf l'achat déjà relié à CET article.
  if (!A.chez && !(P.c.curTx && String(P.c.curTx) === A.tx)) return null;
  if (refus.size && refus.has(P.key + '>' + A.tx)) return null;
  // La marque : CELLE de l'article, reconnue ou écrite dans le titre de l'achat.
  // (les deux marques sont déjà normalisées : `memeMarque` sans renormaliser, mémorisé par couple)
  if (A.marque) { const k = A.marque + '|' + P.marque; let ok = ctx.marques.get(k); if (ok == null) { ok = memeMarque(A.marque, P.marque); ctx.marques.set(k, ok); } if (!ok) return null; }
  else if (!A.norm.includes(' ' + P.marque + ' ')) return null;
  // Deux modèles reconnus et différents.
  if (!modelesCompatibles(P.modele, A.modele)) return null;
  // La taille : connue des deux côtés et différente ⇒ écarté (une taille US d'une autre table ne dit rien).
  let ta = A.tailles.get(P.marque);
  if (!ta) { ta = tailleAchat(A.t, P.marque); A.tailles.set(P.marque, ta); }
  const tailleOk = !!ta.taille && ta.taille === P.taille;
  if (ta.taille && !tailleOk && !ta.us) return null;
  // La couleur : connue des deux côtés et sans couleur commune ⇒ écarté.
  // (16 nov.) Le champ, sinon le titre, sinon la photo — et, quand les DEUX photos sont lues, leur accord (pour « très probable »).
  const accord = couleursAccord(P.couleurs, A.couleurs, { photo: P.couleurSource === 'photo' || A.couleurSource === 'photo' });
  if (accord === '') return null;
  const couleur = accord || '';
  const accordPhotos = P.couleursPhoto && P.couleursPhoto.length && A.couleursPhoto && A.couleursPhoto.length ? couleursAccord(P.couleursPhoto, A.couleursPhoto, { photo: true }) : null;
  // La chronologie : retrait / livraison lus, sinon la commande.
  const recu = Number.isFinite(A.recMs) && (!Number.isFinite(P.ref) || A.recMs <= P.ref);
  const depuis = recu ? A.recMs : A.date;
  const jours = Number.isFinite(P.ref) ? Math.max(0, Math.round((P.ref - depuis) / J)) : null;
  // Un achat sans aucun mot de modèle (« Nike Schuhe Gr 39 ») ne se propose que sur la taille ET une
  // chronologie serrée (≤ 60 j) — et jamais « très probable ».
  if (generique && !(tailleOk && jours != null && jours <= 60)) return null;
  let score = 0, couv = 0;
  if (!generique) {
    // La part des mots retrouvés dans les DEUX sens (un titre d'achat court, « Nike shox », retrouve
    // tout le sien dans l'annonce même s'il n'en dit pas autant), plus le nombre de mots communs.
    couv = ((tot > 0 ? com / tot : 0) + (totA > 0 ? com / totA : 0)) / 2;
    score += POIDS.mots * couv + (couv >= 0.6 ? POIDS.motsBonus : 0) + Math.min(POIDS.raretesMax, POIDS.raretes * com);
  }
  if (tailleOk) score += ta.us ? POIDS.tailleUs : POIDS.taille;
  if (couleur) score += POIDS.couleur;
  // Une mise en ligne qui suit de près pèse plus, en continu (8 j : 1,8 ; 21 j : 1,1 ; 60 j : 0,2).
  if (jours != null) score += POIDS.chrono * Math.exp(-jours / POIDS.chronoJours);
  // Le prix : vendu (ou affiché) au-dessus du prix payé, sans l'exiger.
  if (P.prix != null && A.prix != null) { if (P.prix >= A.prix) score += POIDS.prix; else if (P.prix < 0.6 * A.prix) score += POIDS.prixBas; }
  // La photo (empreintes connues des deux côtés).
  let photoOk = false;
  if (typeof distancePhoto === 'function') { const d = distancePhoto(P.c, A.a); if (d != null && d <= ctx.seuilPhoto) { photoOk = true; score += POIDS.photo; } }
  if (score < SEUIL_POSSIBLE) return null;
  // (16 nov.) « Très probable » : la taille ET la couleur connues des deux côtés et d'accord, les mots du modèle,
  // les photos d'accord quand les deux sont lues ; jamais un lot, jamais un titre d'achat sans modèle.
  const fort = !A.lot && !generique && score >= SEUIL_TRES_PROBABLE && couv >= COUVERTURE_TRES_PROBABLE && tailleOk && !!couleur && accordPhotos !== '';
  return { A, score: Math.round(score * 100) / 100, couv, tailleOk, tailleUs: tailleOk && ta.us, couleur, couleurPhoto: P.couleurSource === 'photo' || A.couleurSource === 'photo', generique, fort, photoOk, jours,
    depuis: recu ? (A.recSource === 'clic' ? 'retrait' : 'livraison') : 'commande', communs: COMMUNS.slice() };
}
// POURQUOI, dans l'ordre de lecture : marque · mots · taille · couleur · jours · photo.
function expliquer(P, e) {
  const out = [{ cle: 'marque', v: P.marque }];
  if (e.generique) out.push({ cle: 'generique' }); else out.push({ cle: 'mots', v: e.communs.join(' ') });
  if (e.tailleOk) out.push({ cle: e.tailleUs ? 'tailleUs' : 'taille', v: P.taille }); else out.push({ cle: 'tailleInconnue' });
  if (e.couleur) out.push({ cle: e.couleurPhoto ? 'couleurPhoto' : 'couleur', v: e.couleur });
  if (e.jours != null) out.push({ cle: 'jours', v: e.jours, depuis: e.depuis, ref: P.refSource });
  if (e.photoOk) out.push({ cle: 'photo' });
  return out;
}

// ── L'AFFECTATION GLOBALE ──────────────────────────────────────────────────
// cibles : [cible] (voir `preparerCible` ; `photo` : l'adresse de sa photo) · achats : la liste captée ·
// liens : `liensParAchat` · refus : Set|objet de clés `${key}>${tx}` (« Ce n'est pas lui ») ·
// receptionDe(a) → { ms, source } | ms | null · couleurPhotoDe(url) → [{ c, part }] | null (la couleur
// dominante LUE sur l'appareil, src/indexCouleurs.js ; null = pas lue).
// Rend {
//   parArticle: { [key]: [proposition] }  — AU PLUS UNE, et seulement « très probable » (ce qui se montre EN LIGNE) ;
//   parAchat:   { [tx]: [{ key, score, niveau }] } — AU PLUS UNE, la même (Achats : sous l'achat) ;
//   pistes:     { [key]: [proposition] }  — les autres candidats qui passent TOUS les filtres durs, `niveau: 'piste'`,
//               montrés seulement repliés dans la feuille « Choisir un autre achat » ;
//   tresProbables: [{ key, tx }],
//   stats: { couples, articles, ambigus } }
// proposition : { achat, score, niveau: 'tres-probable' | 'piste', ambigu, rang, pourquoi, jours, recu }
// (31 déc., v19-vitesse) `affecterParMorceaux(options)` : LE MÊME calcul, en générateur — il rend la main tous les 25 articles pesés (et achats
// préparés). Mesuré sur ses vraies données : 1,4 à 2,4 s d'un bloc à la 1re visite d'Achats, l'écran sourd pendant ce temps.
// `affecterPropositions` le déroule d'un trait : une seule règle, un seul résultat (audit-affectation-morceaux).
const MORCEAU_ARTICLES = 25;
export function affecterPropositions(options) { const g = affecterParMorceaux(options); for (;;) { const x = g.next(); if (x.done) return x.value; } }
export function* affecterParMorceaux({ cibles, achats, liens = null, refus = null, marqueDe, couleursDe, modeleDe = null, receptionDe = null,
  distancePhoto = null, seuilPhoto = 12, couleurPhotoDe = null, max = 3 } = {}) {
  const vide = { parArticle: {}, parAchat: {}, pistes: {}, tresProbables: [], stats: { couples: 0, articles: 0, ambigus: 0 } };
  if (!Array.isArray(cibles) || !Array.isArray(achats) || typeof marqueDe !== 'function' || typeof couleursDe !== 'function') return vide;
  const refusSet = refus instanceof Set ? refus : new Set(Object.keys(refus || {}));
  // Les couleurs d'un mot, lues une fois (la règle de l'app compile ses motifs à chaque appel).
  const memo = new Map();
  const couleursM = (x) => { const k = String(x || ''); let v = memo.get(k); if (!v) { v = couleursDe(k) || []; memo.set(k, v); } return v; };
  const lz = liens || new Map();
  const As = []; let faits = 0;
  for (const a of achats) { if (!(a && txDe(a))) continue; As.push(preparerAchat(a, { marqueDe, couleursDe: couleursM, couleursCle: couleursDe, receptionDe, modeleDe, couleurPhotoDe })); if (++faits % MORCEAU_ARTICLES === 0) yield; }
  for (const A of As) { A.motsArr = A.motsArr0; A.versions = A.versions0; A.dispo = achatDisponible(A.a, lz, ''); A.chez = achatChezMoi(A.a); }
  // Le poids d'un mot : 1. (MESURÉ sur ses 11 liaisons : la rareté parmi ses achats, `poidsMots`, donnait
  // top-1 73 % / top-3 73 % ; le poids plat 82 % / 91 %. `poidsMots` reste pour une mesure future.)
  const poids = () => 1;
  const ctx = { refus: refusSet, poids, distancePhoto, seuilPhoto, marques: new Map() };
  // L'index des achats par mot du modèle (un achat ne se pèse que s'il partage un mot avec l'article).
  const index = new Map(), sansMots = [];
  let tampon = 0;
  for (const A of As) {
    A.totPoids = 0; for (const w of A.motsArr) A.totPoids += poids(w);
    A.vu = 0;
    if (!A.motsArr.length) { sansMots.push(A); continue; }
    for (const w of A.motsArr) { let l = index.get(w); if (!l) { l = []; index.set(w, l); } l.push(A); }
  }
  const cand = new Map();   // key → [éval] (score décroissant)
  const Pde = new Map();    // key → article préparé
  const parTx = new Map();  // tx → [{ key, e }]
  const Ps = [];
  let couples = 0;
  for (const c of cibles) {
    if (!c) continue;
    if (++faits % MORCEAU_ARTICLES === 0) yield;
    const P = preparerCible(c, { marqueDe, couleursDe: couleursM, modeleDe, couleurPhotoDe });
    if (!P.key || !P.marque || !P.taille || !P.mots.size) { cand.set(P.key, []); continue; }
    P.motsArr = [...P.mots]; P.versions = [...versionsDe(P.mots)];
    P.totPoids = 0; for (const w of P.motsArr) P.totPoids += poids(w);
    Ps.push(P); Pde.set(P.key, P);
    const l = [];
    // Les achats à peser : ceux qui partagent un mot du modèle (index), et ceux sans aucun mot de
    // modèle ; la marque, la date et le reste sont jugés par `evaluer`.
    tampon++;
    for (const w of P.motsArr) for (const A of (index.get(w) || [])) { if (A.vu === tampon) continue; A.vu = tampon; const e = evaluer(P, A, ctx); if (e) l.push(e); }
    for (const A of sansMots) { const e = evaluer(P, A, ctx); if (e) l.push(e); }
    l.sort((x, y) => (y.score - x.score) || (y.A.date - x.A.date));
    cand.set(P.key, l); couples += l.length;
    for (const e of l) { if (!parTx.has(e.A.tx)) parTx.set(e.A.tx, []); parTx.get(e.A.tx).push({ key: P.key, e }); }
  }
  // ── L'EXCLUSIVITÉ (16 nov.) : meilleur couple d'abord, dominance MUTUELLE, égalité ⇒ rien ──
  // Les couples « forts » (taille + couleur + modèle) sont pris du meilleur score au moins bon. Un couple n'est
  // retenu que si, parmi ce qui n'est pas déjà retenu ailleurs, l'achat devance de ECART_TRES_PROBABLE tout
  // autre achat de CET article ET cet article devance de ECART_TRES_PROBABLE tout autre article de CET achat
  // — les concurrents comptent TOUS (même faibles, même eux-mêmes sans proposition) : un article qui
  // ressemble autant à deux achats n'en reçoit aucun ; un achat qui ressemble autant à deux articles n'est
  // proposé à aucun. Jamais un tirage, jamais « le premier de la liste ».
  const pris = new Map();   // key → tx
  const prisTx = new Map(); // tx → key
  const forts = [];
  for (const [key, l] of cand) for (const e of l) if (e.fort) forts.push({ key, e });
  forts.sort((x, y) => (y.e.score - x.e.score) || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0) || (x.e.A.tx < y.e.A.tx ? -1 : 1));
  for (const { key, e } of forts) {
    if (pris.has(key) || prisTx.has(e.A.tx)) continue;
    let rival = -Infinity;
    for (const x of cand.get(key)) if (x !== e && !(prisTx.has(x.A.tx) && prisTx.get(x.A.tx) !== key)) { rival = Math.max(rival, x.score); break; }
    if (e.score - rival < ECART_TRES_PROBABLE) continue;
    let rivalA = -Infinity;
    for (const x of parTx.get(e.A.tx) || []) if (x.key !== key && !pris.has(x.key)) rivalA = Math.max(rivalA, x.e.score);
    if (e.score - rivalA < ECART_TRES_PROBABLE) continue;
    pris.set(key, e.A.tx); prisTx.set(e.A.tx, key);
  }
  const versProposition = (key, e, niveau, ambigu) => ({
    achat: e.A.a, score: e.score, niveau, ambigu,
    rang: e.tailleOk && e.couleur ? 1 : 2, pourquoi: expliquer(Pde.get(key), e), jours: e.jours,
    recu: Number.isFinite(e.A.recMs) ? { ms: e.A.recMs, source: e.A.recSource } : null,
  });
  const parArticle = {}, parAchat = {}, pistes = {}, tresProbables = [];
  let ambigus = 0;
  for (const [key, l0] of cand) {
    if (++faits % (4 * MORCEAU_ARTICLES) === 0) yield;
    const sien = pris.get(key);
    // Un achat retenu pour UN autre article n'est plus proposé ici, même en piste (un lot excepté).
    const l = l0.filter((e) => !(prisTx.has(e.A.tx) && prisTx.get(e.A.tx) !== key && !e.A.lot));
    const e0 = sien ? l.find((e) => e.A.tx === sien) : null;
    parArticle[key] = e0 ? [versProposition(key, e0, 'tres-probable', false)] : [];
    const reste = l.filter((e) => e !== e0);
    const ambigu = !e0 && reste.length > 1 && reste[0].score - reste[1].score < ECART_TRES_PROBABLE;
    if (ambigu) ambigus++;
    if (reste.length) pistes[key] = reste.slice(0, max).map((e, i) => versProposition(key, e, 'piste', i === 0 ? ambigu : false));
    if (e0) { tresProbables.push({ key, tx: sien }); parAchat[sien] = [{ key, score: e0.score, niveau: 'tres-probable' }]; }
  }
  return { parArticle, parAchat, pistes, tresProbables, stats: { couples, articles: Ps.length, ambigus } };
}

// ── L'affectation PUBLIÉE (une seule vérité pour tous les écrans) ──────────
// L'app publie ici la dernière affectation globale calculée (Annonces → « Sans achat relié », Achats) ; un
// écran qui juge UN article seul (le numérotage, le récap d'une vente, la feuille « Relier un achat ») la lit :
// un achat déjà retenu pour un AUTRE article ne lui est jamais proposé, et un article de l'affectation reçoit
// exactement ce qu'elle dit. Rien n'est écrit en base.
// (29 déc., revue vinted-achats n° 2 et 19) La publication garde l'IDENTITÉ des liens et des refus qui l'ont produite (`avec`) : un
// appel qui passe d'autres liens ou d'autres refus (un lien posé ailleurs, un « Ce n'est pas lui » depuis la fiche) ne reçoit
// JAMAIS la copie figée — il recalcule sur SES liens et refus (un achat déjà relié n'est pas reproposé, un couple refusé ne revient pas).
let _publiee = null;
export function publierAffectation(r, cles = null, avec = null) {
  _publiee = r && r.parArticle ? { ...r, cles: new Set(cles || Object.keys(r.parArticle)), avec: avec && typeof avec === 'object' ? { liens: avec.liens, refus: avec.refus } : null } : null;
}
export const lireAffectation = () => _publiee;
// La copie publiée vaut pour CET appel : mêmes liens et mêmes refus (par identité) que ceux qui l'ont produite.
const publieeFraiche = (pub, o) => !pub.avec || ((o.liens === undefined || o.liens === pub.avec.liens) && (o.refus === undefined || o.refus === pub.avec.refus));

// Un article seul : la MÊME règle. Rend [] ou [la « très probable »] (ce qui se montre en ligne).
export function propositionsArticle({ cible, ...o } = {}) {
  if (!cible) return [];
  const key = cible.key == null ? '_' : String(cible.key);
  const pub = _publiee;
  if (pub && pub.cles.has(key) && publieeFraiche(pub, o)) return pub.parArticle[key] || [];
  const r = affecterPropositions({ ...o, cibles: [{ ...cible, key }] });
  const l = r.parArticle[key] || [];
  return pub ? l.filter((p) => !(pub.parAchat[txDe(p.achat)] && pub.parAchat[txDe(p.achat)][0].key !== key)) : l;
}
// Les PISTES d'un article (la feuille « Choisir un autre achat », repliées) : tout ce qui passe les filtres
// durs, sans la « très probable » ; jamais un achat retenu pour un autre article.
export function pistesArticle({ cible, ...o } = {}) {
  if (!cible) return [];
  const key = cible.key == null ? '_' : String(cible.key);
  const pub = _publiee;
  if (pub && pub.cles.has(key) && publieeFraiche(pub, o)) return (pub.pistes && pub.pistes[key]) || [];
  const r = affecterPropositions({ ...o, cibles: [{ ...cible, key }] });
  const l = r.pistes[key] || [];
  return pub ? l.filter((p) => !(pub.parAchat[txDe(p.achat)] && pub.parAchat[txDe(p.achat)][0].key !== key)) : l;
}

// ── La SAISIE EN SÉRIE (« Prix d'achat à compléter ») : la MÊME affectation ──
// lignes : [{ key (id de la fiche), titre, marque, taille, dateRef, photo? }] — chaque ligne devient l'article
// `a:<key>` (les « Ce n'est pas lui » de Annonces s'y appliquent). Rend { [key]: [{ achat, sur, niveau }] } :
// la « très probable » (`sur: true`, « C'est ça ») d'abord, puis les pistes (`sur: false`, repliées par l'écran).
export function seriePropositions({ lignes, ...o } = {}) {
  const out = {};
  if (!Array.isArray(lignes)) return out;
  const cle = (k) => cleArticleAnnonce(k);
  const r = affecterPropositions({ ...o, cibles: lignes.filter((l) => l && l.key != null).map((l) => ({ key: cle(l.key), titre: l.titre || '', marque: l.marque || '', taille: l.taille || '', couleur: l.couleur || '', dateRef: l.dateRef || null, photo: l.photo || '' })) });
  for (const l of lignes) {
    if (!l || l.key == null) continue;
    const k = cle(l.key);
    const v = [...(r.parArticle[k] || []).map((p) => ({ ...p, sur: true })), ...((r.pistes[k] || []).slice(0, 2)).map((p) => ({ ...p, sur: false }))];
    if (v.length) out[String(l.key)] = v;
  }
  return out;
}

// ── « Ce n'est pas lui » : la clé du couple refusé ──────────────────────────
export const cleRefusLiaison = (key, tx) => `${key}>${tx}`;
export const cleArticleAnnonce = (id) => `a:${id}`;
export const cleArticleVente = (tx) => `v:${tx}`;

// ── « Valider les N très probables » : la liste MONTRÉE avant SON toucher ───
// Un article, un achat ; jamais un lot (le prix de l'article serait à saisir).
export function aValider(parArticle) {
  const out = [], vus = new Set();
  for (const [key, l] of Object.entries(parArticle || {})) {
    const p = l && l[0];
    if (!p || p.niveau !== 'tres-probable' || lotDe(p.achat).lot) continue;
    const tx = txDe(p.achat); if (vus.has(tx)) continue; vus.add(tx);
    out.push({ key, achat: p.achat, proposition: p });
  }
  return out;
}

// ── La phrase « pourquoi », en morceaux (l'écran les traduit) ────────────────
// Rend [{ cle, vars }] dans l'ordre de lecture : marque · mots · taille · couleur · jours.
export function morceauxPourquoi(p) {
  const out = [];
  for (const x of (p && p.pourquoi) || []) {
    if (x.cle === 'marque') out.push({ cle: 'marque', vars: {} });
    else if (x.cle === 'mots') out.push({ cle: 'mots', vars: { mots: motsLisibles(x.v) } });
    else if (x.cle === 'taille' || x.cle === 'tailleUs') out.push({ cle: x.cle, vars: { taille: String(x.v).replace('.', ',') } });
    else if (x.cle === 'couleur') out.push({ cle: 'couleur', vars: { couleur: x.v } });
    else if (x.cle === 'couleurPhoto') out.push({ cle: 'couleurPhoto', vars: { couleur: x.v } });
    else if (x.cle === 'jours') out.push({ cle: `jours.${x.ref}.${x.depuis}`, vars: { n: String(x.v) } });
    else if (x.cle === 'photo') out.push({ cle: 'photo', vars: {} });
    else if (x.cle === 'tailleInconnue') out.push({ cle: 'tailleInconnue', vars: {} });
    else if (x.cle === 'generique') out.push({ cle: 'generique', vars: {} });
  }
  return out;
}
// « xt xt:6 » ⇒ « xt 6 » ; trois mots au plus.
export function motsLisibles(v) {
  const ws = String(v || '').split(' ').filter(Boolean);
  const bases = new Set(ws.filter((w) => w.includes(':')).map((w) => w.split(':')[0]));
  return ws.filter((w) => w.includes(':') || !bases.has(w)).map((w) => w.replace(':', ' ')).slice(0, 3).join(' ');
}

// ── Ce que l'écran montre d'un ACHAT : sa taille et ses couleurs, lues dans son titre ──
export function lectureAchat(achat, marqueDe, couleursDe) {
  const t = String((achat && achat.title) || '');
  const marque = typeof marqueDe === 'function' ? normMots(marqueDe(t)) : '';
  return { taille: tailleAchat(t, marque).taille, couleurs: couleursTexte(t, couleursDe) };
}
