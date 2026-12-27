// ── src/reprise/feuilles.js — LA FEUILLE OUVERTE REVIENT APRÈS UN RECHARGEMENT (14 déc., reprise-apres-rechargement) ─────
// Julien, sur son iPhone, en pleine « Republier à la main » : « quand l'application recharge, je veux retourner au même
// endroit ou voir l'action en cours […] là ça s'est rechargé, j'ai tout perdu. »
//
// L'écran (onglet, section, filtre, tri, défilement) revenait déjà (src/repriseEcran.js, `useVueSession`,
// `MemoireDefilement`) ; la FEUILLE ouverte par-dessus, non. Ce module est le REGISTRE DES FEUILLES : chaque feuille
// reprenable a un nom et une forme d'identité (liste blanche ci-dessous). Quand elle s'ouvre, l'écran qui la porte note
// `{ nom, p, e?, at }` ; quand il la ferme, il l'oublie. Au chargement suivant (rechargement, mise à jour, iOS qui tue
// l'onglet ou la PWA), l'écran rouvre la feuille par SON ouvreur, à partir de l'identité seule.
//
// ⚠️ RIEN DE LOURD : des identités (id d'annonce, id de compte, N°, id de fiche) et le nom d'une étape. Jamais un titre,
//    un prix, une photo, un texte saisi. L'écran retrouve tout dans SES données, par l'identité (§5).
// ⚠️ 30 MIN AU PLUS (`DUREE_FEUILLE_MS`), PAR VENDEUR : rangé dans `vrm_parcours:<owner>:feuilles` (src/parcoursQuotidien.js),
//    effacé à la déconnexion et au changement de vendeur (`viderParcours`). Dans le `sessionStorage` (il survit au
//    rechargement) ET le `localStorage` (il survit à iOS qui ferme l'app installée) ; chaque lecture et écriture en try/catch.
// ⚠️ UN LIEN REÇU GAGNE (comme l'écran) : une adresse qui porte `?tab=` au chargement ⇒ aucune feuille reprise.
// ⚠️ LA CIBLE N'EXISTE PLUS (annonce vendue, compte retiré, fiche publiée) ⇒ l'ouvreur rend `false` : la feuille est oubliée,
//    l'écran parent reste, une phrase courte le dit. « Pas su » (lecture pas finie) ⇒ l'ouvreur attend, il ne conclut rien.
// ⚠️ RIEN N'EST REJOUÉ : rouvrir une feuille ne lance aucun geste (aucun envoi, aucune suppression, aucune écriture).
// Module PUR pour les fonctions exportées en tête (scripts/audit-reprise-rechargement.cjs les exécute) ; la colle avec le
// navigateur (stockages, vendeur, instantané du chargement) est en bas.
import { lireParcours, garderParcours } from '../parcoursQuotidien.js';

export const NOM_FEUILLES = 'feuilles';
export const DUREE_FEUILLE_MS = 30 * 60000;
const RE_ID_VINTED = /^\d{4,15}$/;
const RE_COMPTE = /^\d{1,15}$/;
const RE_NUM = /^[A-Za-z0-9]{1,12}$/;
const RE_FICHE = /^[A-Za-z0-9_-]{1,40}$/;
const RE_ETAPE = /^[a-z][a-z0-9_]{0,23}$/;
// (15 déc., repub-main-photos) La FILE de « Republier à la main » (plusieurs articles choisis) : leurs identités `compte:id`, dans
// SON ordre, 2 à 50 — rien d'autre (ni titre, ni N°, ni photo). Elle ACCOMPAGNE l'identité : elle n'en fait pas partie.
const RE_FILE = /^\d{1,15}:\d{4,15}(?:,\d{1,15}:\d{4,15}){1,49}$/;
// (15 déc., reprise-partout) Les formes ajoutées : le LIEU (l'écran qui porte la feuille quand il est monté plusieurs fois —
// `only` de Comptabilite, `colisDans`), une liste d'annonces par identité (compte:id), une liste de N°, une commande de la file.
const RE_LIEU = /^[a-z][a-z0-9_.]{0,30}$/;
const RE_IDS = /^\d{1,15}:\d{4,15}(,\d{1,15}:\d{4,15}){0,99}$/;
const RE_NUMS = /^[A-Za-z0-9]{1,12}(,[A-Za-z0-9]{1,12}){0,199}$/;
const RE_CMD = /^cmd_dist_[a-z0-9]{8,40}$/;
const RE_CONV = /^\d{1,20}$/;
const RE_TX = /^[A-Za-z0-9_-]{1,40}$/;
const RE_CLE = /^[A-Za-z0-9_-]{1,12}(:[A-Za-z0-9_-]{1,40}){1,2}$/;   // une clé d'article : v:{tx} · a:{id} · s:{Site}:{id}
const RE_REGLAGE = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const RE_CASE = /^\d{1,4}$/;
const enumere = (...l) => new RegExp('^(' + l.join('|') + ')$');
const LIEU = [true, RE_LIEU];
// LA LISTE BLANCHE : nom de la feuille ⇒ ses champs d'identité (obligatoire ? forme).
export const FEUILLES_REPRENABLES = Object.freeze({
  // « Republier à la main » (src/ecrans/Republier.jsx `RepublierALaMain`) : l'annonce par SON identifiant et SON compte.
  'repub-main': { uid: [true, RE_COMPTE], id: [true, RE_ID_VINTED], file: [false, RE_FILE] },
  // « Publier à la main » d'une fiche « À publier » (src/ecrans/Comptabilite.jsx `FichesNeuves`) : la fiche par SON id.
  'publier-main': { id: [true, RE_FICHE] },
  // (15 déc., publier-prepare-robot) L'article en préparation dans l'atelier (src/atelier/Atelier.jsx, l'écran « fiche ») :
  //   par SON id ; rouvert sur « Publier » (App.jsx `HoteAtelierVente`). Ses photos et leur ordre vivent dans le studio.
  'atelier-article': { id: [true, RE_FICHE] },
  // La fiche d'un article (App.jsx `ficheNum`) : par SON N°.
  fiche: { num: [true, RE_NUM] },
  // « Publier ailleurs » (App.jsx `pubAil`) : le N°, et le site s'il était choisi.
  publier: { num: [true, RE_NUM], site: [false, /^(leboncoin|vestiaire|ebay)$/] },
  // (15 déc., repub-sites) « Remettre en vente » eBay en série (src/ebay/SeriesEbay.jsx `FeuilleRelanceEbay`) : la feuille
  // revient ; ses lignes sont RELUES (vérification à blanc chez eBay), rien n'est relancé.
  'ebay-relance': { quoi: [true, /^relance$/] },
  // ── (15 déc., reprise-partout — Julien : « si l'application se recharge, ça doit la rouvrir là où elle a quitté […] un peu
  //    comme pour tous les cas ») Toutes les feuilles et tous les parcours à étapes de l'app. Une identité (N°, id d'annonce,
  //    n° de transaction, id de conversation, id de commande), un nom de vue ou d'étape — jamais un titre, un prix, un code.
  // La coque (App.jsx) :
  'prix-partout': { num: [true, RE_NUM] },                     // « Changer le prix » d'un N°
  calculette: {},                                              // la calculette d'achat
  'stats-achats': {},                                          // Statistiques d'achats
  'publier-partout': { nums: [true, RE_NUMS] },                // « Publier partout » : les N° choisis
  studio: { num: [true, RE_NUM] },                             // le studio photo ouvert sur UN article
  seance: {},                                                  // la séance photo
  'atelier-vente': { mode: [true, enumere('publier', 'articles', 'atelier')] },   // l'atelier de mise en vente (jamais l'appareil photo rouvert seul)
  'en-attente': {},                                            // « Mes N° en attente »
  sneakers: { vue: [true, enumere('valeur', 'entonnoir', 'tags', 'masse')] },
  // « Compléter » (src/completer/) : SON sujet, l'article (N°) ou le genre de la série — jamais `lot` (la règle en lot ne repart pas seule).
  completer: { sujet: [true, enumere('tout', 'achat', 'mini', 'prix', 'numero', 'anciennes', 'photo', 'relier-serie')], genre: [false, enumere('vente', 'annonce')], num: [false, RE_NUM] },
  // Les écrans de Comptabilite (montés plusieurs fois : le LIEU dit lequel rouvre) :
  conversation: { lieu: LIEU, uid: [true, RE_COMPTE], conv: [true, RE_CONV] },   // Messages : la conversation ouverte
  scanner: { lieu: LIEU, mode: [true, enumere('envoi', 'retrait')] },             // Colis / Achats : le scanner
  'saisie-prix': { lieu: LIEU },                               // la saisie en série des prix d'achat
  'relier-serie': { lieu: LIEU, genre: [true, enumere('vente', 'annonce')], cur: [false, /^([A-Za-z0-9_-]{1,40}|[a-z]:[A-Za-z0-9_-]{1,40})$/] },   // « Relier en série » : SA ligne courante
  'relier-achats': { lieu: LIEU, cur: [false, RE_TX] },        // relier les achats arrivés, en série : l'achat courant (n° de transaction)
  'relier-glisser': { lieu: LIEU, achat: [false, RE_TX], cible: [false, RE_CLE] },   // « Relier en glissant » : SON achat, SA cible
  'studio-photo': { lieu: LIEU },                              // Studio photo (Annonces)
  'annonces-action': { k: [true, enumere('modifier', 'baisser', 'mini')], ids: [true, RE_IDS] },   // « Modifier les articles », baisse, prix mini
  // Les autres écrans :
  reglages: { cat: [true, RE_REGLAGE], sous: [false, RE_REGLAGE] },    // Paramètres : la catégorie et la sous-page
  'stock-fiche': { cle: [true, RE_FICHE] },                    // Stock : la fiche d'une case (par la clé de SA fiche)
  'stock-placer': { m: [true, RE_FICHE], i: [true, RE_CASE] }, // Stock : placer dans une case
  'stock-inventaire': {},                                      // Stock : l'inventaire
  organisation: { section: [true, enumere('atelier', 'missions', 'reservations', 'lots', 'consommables', 'receptions', 'dossiers', 'veilles')] },
  favoris: { uid: [true, RE_COMPTE], cmd: [false, RE_CMD] },   // Favoris : le compte, et l'envoi suivi (RELU dans la file, jamais relancé)
  'argent-vue': { v: [true, /^(annee|tout)$/] },               // Argent : « Année » (Mois est le défaut)
  'facture-pas-a-pas': {},                                     // Argent → Factures : la feuille pas à pas
});
export const NOMS_FEUILLES = Object.freeze(Object.keys(FEUILLES_REPRENABLES));
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// L'identité propre d'une feuille (liste blanche), ou null.
export function identiteFeuille(nom, p) {
  const f = FEUILLES_REPRENABLES[nom]; const o = objet(p);
  if (!f || !o) return null;
  const r = {};
  for (const [k, [obligatoire, re]] of Object.entries(f)) {
    const v = o[k] == null ? '' : String(o[k]).trim();
    if (!v) { if (obligatoire) return null; continue; }
    if (!re.test(v)) return null;
    r[k] = v;
  }
  return r;
}
// Les champs qui ACCOMPAGNENT une identité sans en faire partie (la file de « Republier à la main ») : deux notes du même
// article avec ou sans file sont la même feuille (son étape est gardée).
const ACCOMPAGNE = new Set(['file']);
const coeur = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => !ACCOMPAGNE.has(k)));
const memeIdentite = (a, b) => !!a && !!b && JSON.stringify(coeur(a)) === JSON.stringify(coeur(b));
// La file rebâtie à la reprise : chaque identité `compte:id` notée, retrouvée par `trouver(compte, id)` (l'écran : l'annonce en
// ligne, sinon SON suivi), dans l'ordre noté ; une identité introuvable est sautée (vendue, partie) ; l'article rouvert (`p`)
// doit y être. Rend { liste, i } (au moins 2 articles) ou null — jamais une file devinée.
export function fileDepuisIdentites(file, p, trouver) {
  if (typeof file !== 'string' || !RE_FILE.test(file) || !p || typeof trouver !== 'function') return null;
  const liste = []; let i = -1;
  for (const k of file.split(',')) {
    const [uid, id] = k.split(':');
    let a = null; try { a = trouver(uid, id); } catch (_) { a = null; }
    if (!a) continue;
    if (uid === String(p.uid) && id === String(p.id)) i = liste.length;
    liste.push(a);
  }
  return i >= 0 && liste.length > 1 ? { liste, i } : null;
}

// Une entrée lue : { p, e?, at } propre, ou null.
export function entreeFeuille(nom, x, maintenant = Date.now()) {
  const o = objet(x); if (!o) return null;
  const p = identiteFeuille(nom, o.p);
  const at = Number(o.at);
  if (!p || !Number.isFinite(at) || at > maintenant + 60000 || maintenant - at >= DUREE_FEUILLE_MS) return null;
  const r = { p, at };
  if (typeof o.e === 'string' && RE_ETAPE.test(o.e)) r.e = o.e;
  return r;
}
// La carte propre { [nom]: entrée } (entrées périmées ou illisibles retirées).
export function carteFeuilles(x, maintenant = Date.now()) {
  const o = objet(x) || {}; const r = {};
  for (const nom of NOMS_FEUILLES) { const e = entreeFeuille(nom, o[nom], maintenant); if (e) r[nom] = e; }
  return r;
}
// Noter l'ouverture (ou la même feuille encore ouverte : son heure repart, son étape est gardée si c'est la même identité).
export function noterFeuilleDans(carte, nom, p, maintenant = Date.now()) {
  const id = identiteFeuille(nom, p); const c = carteFeuilles(carte, maintenant);
  if (!id) return c;
  const avant = c[nom];
  c[nom] = { p: id, at: maintenant, ...(avant && avant.e && memeIdentite(avant.p, id) ? { e: avant.e } : {}) };
  return c;
}
export function etapeDans(carte, nom, p, e, maintenant = Date.now()) {
  const c = carteFeuilles(carte, maintenant); const id = identiteFeuille(nom, p);
  if (!id || !c[nom] || !memeIdentite(c[nom].p, id)) return c;
  if (typeof e === 'string' && RE_ETAPE.test(e)) c[nom] = { ...c[nom], e, at: maintenant }; else { const { e: _x, ...reste } = c[nom]; c[nom] = { ...reste, at: maintenant }; }
  return c;
}
export function oublierDans(carte, nom, maintenant = Date.now()) { const c = carteFeuilles(carte, maintenant); delete c[nom]; return c; }
// La plus récente des deux mémoires (session d'abord, puis appareil), par feuille.
export function fusionFeuilles(a, b, maintenant = Date.now()) {
  const x = carteFeuilles(a, maintenant), y = carteFeuilles(b, maintenant), r = {};
  for (const nom of NOMS_FEUILLES) { const u = x[nom], v = y[nom]; if (u || v) r[nom] = !u ? v : !v ? u : (v.at > u.at ? v : u); }
  return r;
}
// L'étape à rouvrir : celle notée, si elle est dans la liste de la feuille ET pas en arrière d'une étape PROUVÉE
// (`initiale`, calculée par la feuille d'après ses preuves) — jamais revenir avant ce qui est prouvé.
// `plancher` (15 déc.) : quand l'étape de départ n'est qu'une SUPPOSITION (« Republier à la main » ouvre sur « Créer »
// dès que les photos sont faites), la feuille donne à part ce qui est PROUVÉ (« Fini » : la nouvelle annonce est lue) ;
// l'étape notée gagne alors tant qu'elle n'est pas avant ce plancher. Sans plancher : `initiale` en tient lieu.
export function etapeAReprendre(notee, initiale, valides, plancher) {
  const l = Array.isArray(valides) ? valides : [];
  if (!notee || !l.includes(notee)) return initiale;
  const i = l.indexOf(plancher === undefined ? initiale : plancher);
  return i >= 0 && l.indexOf(notee) < i ? initiale : notee;
}

// ── LA COLLE AVEC LE NAVIGATEUR ─────────────────────────────────────────────────────────────────────────────────────
// `poserRepriseDeps({ owner, pret, lien })` : posé UNE fois par l'app (App.jsx) — le vendeur courant, l'attente du nuage
// (`onCloudReady`, §5 : rien ne se rouvre avant que la session et les données soient là), le lien reçu au chargement.
const deps = { owner: () => '', pret: (f) => { f(); return () => {}; }, lien: false };
export function poserRepriseDeps(d) { if (d && typeof d === 'object') Object.assign(deps, d); }
export const repriseDeps = () => deps;
function stockages() {
  const l = [];
  try { if (typeof sessionStorage !== 'undefined') l.push(sessionStorage); } catch (_) {}
  try { if (typeof localStorage !== 'undefined') l.push(localStorage); } catch (_) {}
  return l;
}
const proprietaire = () => { try { return String(deps.owner() || ''); } catch (_) { return ''; } };
function lireCarte(owner, maintenant = Date.now()) {
  const [a, b] = stockages().map((s) => lireParcours(s, owner, NOM_FEUILLES, null, maintenant, DUREE_FEUILLE_MS));
  return fusionFeuilles(a, b, maintenant);
}
function ecrireCarte(owner, c) { for (const s of stockages()) { try { garderParcours(s, owner, NOM_FEUILLES, c); } catch (_) {} } }
// L'INSTANTANÉ DU CHARGEMENT : ce qui était ouvert AVANT ce chargement (lu une fois, avant toute note de cette page).
let instant = null; let instantOwner = '';
const pris = new Set(), etapesPrises = new Set();
function instantane() {
  const o = proprietaire();
  if (!o) return {};
  if (instant && instantOwner === o) return instant;
  instantOwner = o; pris.clear(); etapesPrises.clear();
  instant = deps.lien ? {} : lireCarte(o);
  return instant;
}
function modifier(f) { const o = proprietaire(); if (!o) return; instantane(); try { ecrireCarte(o, f(lireCarte(o))); } catch (_) {} }
// L'étape notée par la feuille AVANT que l'écran ait noté la feuille elle-même (l'effet de l'enfant passe avant celui
// du parent : l'article suivant de la file notait son étape, puis l'écran notait l'article sans elle — 15 déc.).
const etapesEnAttente = new Map();
export const noterFeuille = (nom, p) => modifier((c) => {
  const r = noterFeuilleDans(c, nom, p); const att = etapesEnAttente.get(nom); etapesEnAttente.delete(nom);
  return att && r[nom] && !r[nom].e && memeIdentite(r[nom].p, att.id) ? etapeDans(r, nom, att.id, att.e) : r;
});
export const noterEtapeFeuille = (nom, p, e) => {
  modifier((c) => {
    const id = identiteFeuille(nom, p);
    if (id && typeof e === 'string' && !(c[nom] && memeIdentite(c[nom].p, id))) etapesEnAttente.set(nom, { id, e }); else etapesEnAttente.delete(nom);
    return etapeDans(c, nom, p, e);
  });
  // La feuille remontée dans le même chargement (la file rebâtie, le suivi relu) retrouve l'étape où elle EST, pas
  // celle d'avant le chargement ni sa supposition de départ (15 déc.).
  const x = instant && instant[nom], id = identiteFeuille(nom, p);
  if (x && id && memeIdentite(x.p, id) && typeof e === 'string') instant[nom] = { ...x, e };
};
export const oublierFeuille = (nom) => { modifier((c) => oublierDans(c, nom)); if (instant) delete instant[nom]; };
// La feuille à rouvrir (une fois par chargement) : { p, e? } ou null. `accepte(p)` (facultatif) : l'écran ne la prend que si
// elle est à LUI (le même écran monté deux fois — Colis sous Ventes et sous Achats — : seul le bon lieu la consomme).
export function prendreFeuille(nom, accepte) {
  if (pris.has(nom)) return null;
  const x = instantane()[nom];
  if (!x) return null;
  if (typeof accepte === 'function') { let ok = false; try { ok = !!accepte(x.p); } catch (_) { ok = false; } if (!ok) return null; }
  pris.add(nom);
  return x;
}
// (27 déc., « tu dois être fixe ») La feuille à rouvrir, REGARDÉE sans la prendre : une vue (« Année » d'Argent) se dessine choisie dès la
// première image, au lieu de « Mois » puis « Année » quand le nuage a répondu. La reprise, elle, passe toujours par `prendreFeuille`.
export function voirFeuille(nom) { const x = pris.has(nom) ? null : instantane()[nom]; return (x && x.p) || null; }
// L'étape notée pour CETTE identité (une fois par chargement, après `prendreFeuille`).
export function prendreEtape(nom, p) {
  if (!pris.has(nom)) return null;
  const x = instant && instant[nom]; const id = identiteFeuille(nom, p);
  if (!x || !id || !memeIdentite(x.p, id)) return null;
  // Relue tant que c'est la MÊME identité (une feuille remontée par la file ou le suivi garde son étape) ; une autre
  // identité n'en reçoit jamais (15 déc. ; avant : une seule lecture, la 2ᵉ montée retombait sur la supposition).
  etapesPrises.add(nom);
  return x.e || null;
}
// Pour les bancs (jamais appelé par l'app) : oublier l'instantané lu.
export function _oublierInstantane() { etapesEnAttente.clear(); instant = null; instantOwner = ''; pris.clear(); etapesPrises.clear(); }
