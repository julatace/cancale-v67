// ══════════════════════════════════════════════════════════════════════════
// LA TRADUCTION DE VRM (11 nov., décision de Julien : « traduire toute l'app en
// anglais, espagnol, italien, allemand »). Aucune dépendance : un dictionnaire
// par langue, `t('cle', { vars })`, les pluriels par Intl.PluralRules et les
// formats (nombres, euros, dates, heures) par Intl.
//
// • Le FRANÇAIS est la source (src/i18n/langues/fr.js, dans le JS initial) ; les
//   autres langues se chargent À LA DEMANDE (un morceau chacune, `import()`).
// • Une clé absente d'une langue retombe sur le français, jamais sur un blanc ;
//   une clé absente du français rend la clé elle-même (audit-traduction le refuse).
// • La langue est le CHOIX du vendeur (Paramètres → Langue, `vrm_langue`, dans
//   SYNC_KEYS : la même sur tous ses appareils) ; sans choix, celle du navigateur
//   si elle est parmi les cinq, sinon le français. `<html lang>` la suit.
// • Les TEXTES seulement : aucune règle de calcul ne dépend de la langue (la
//   compta par pays est un lot séparé, `fiscalite-pays`). Les noms propres
//   (Vinted, Leboncoin, eBay, Vestiaire Collective, URSSAF…) et les DONNÉES
//   (titres d'annonces, pseudos, messages) ne se traduisent jamais.
// Méthode pour migrer un écran : docs/passation/2026-11-11-traduction.md.
// ══════════════════════════════════════════════════════════════════════════
// ⚠️ Le français se range en DEUX parties : `fr-accueil.js` (ce qu'une page SANS l'app
// affiche : accueil, erreur du démarrage, documents légaux) est dans le fichier d'entrée ;
// `fr.js` (tout le reste) arrive AVEC l'app (`ajouterSourceApp`, appelé par App.jsx) — le
// fichier d'entrée a un budget de poids (banc accueil). Les autres langues : leurs deux
// parties chargées à la demande, ensemble.
import frAccueil from './langues/fr-accueil.js';
import { VARIANTE_EBAY_OUVERT, ebayOuvertATous, VARIANTE_UN_SITE, seulAutreSite } from '../../api/_lib/plateformes-ouvertes.js';   // (24 déc.) « eBay bientôt » suit la liste ouverte
const EBAY_OUVERT_TOUS = ebayOuvertATous();
const SEUL_SITE = seulAutreSite();   // (27 déc.) « Vendre sur eBay », pas « partout », quand un seul autre site est proposé
const fr = { ...frAccueil };

export const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// Le nom de chaque langue DANS sa langue (un sélecteur se lit par celui qui ne
// comprend pas la langue courante).
export const NOMS_LANGUES = { fr: 'Français', en: 'English', es: 'Español', it: 'Italiano', de: 'Deutsch' };
// La région des formats : l'euro et le jour avant le mois partout (Europe).
export const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
export const CLE_LANGUE = 'vrm_langue';
// ⚠️ (18 déc., décision de Julien — revue de lancement B6) AU LANCEMENT, VRM EST EN FRANÇAIS SEULEMENT. Plusieurs écrans
// (Argent, Premiers pas, Republier, Facture Pro…) ne sont traduits qu'en partie : un vendeur anglophone y lirait des
// chiffres mal dits. Le choix de la langue est CACHÉ (Paramètres → Langue, le sélecteur des pages publiques, la carte
// « VRM est en … ») et une langue déjà rangée (`vrm_langue`, la langue du navigateur) est IGNORÉE : tout s'affiche en
// français. RÉVERSIBLE : rien n'est effacé (`vrm_langue` reste rangé, les dictionnaires et `tr()` sont intacts) ; passer
// ce drapeau à `true` rend le choix tel qu'il était. Tenu par scripts/audit-langue-lancement.cjs.
export const CHOIX_LANGUE_OUVERT = false;
// Le crochet de banc (comme `__vrmBancSansConseils`) : posé par scripts/bancs/_porte-banc.cjs (sauf `BANC_LANGUE_LANCEMENT=1`)
// et par les audits qui jugent les traductions, pour que les cinq langues restent vérifiées pendant que le choix est caché.
export const choixLangueOuvert = () => CHOIX_LANGUE_OUVERT || (typeof globalThis !== 'undefined' && globalThis.__vrmBancLangues === true);

const deux = (a, b) => Promise.all([a, b]).then(([x, y]) => ({ default: { ...(x && x.default), ...(y && y.default) } }));
// (7 déc., accueil-design) Les deux parties de chaque langue, chargeables à part : la page d'accueil publique (comme le
// français, qui n'y a que `fr-accueil.js`) n'attend plus le dictionnaire de TOUTE l'app (≈ 1 Mo, 290 Ko compressés, jusqu'à
// 2 s d'écran blanc sur une 4G pour un visiteur anglais, espagnol, italien ou allemand). La partie « app » suit : quand le
// navigateur est libre, quand l'app est demandée (`ajouterSourceApp`), et l'app ne s'affiche jamais sans elle
// (`completerLangueCourante`, attendue par main.jsx avant de monter App).
const PARTIES = {
  en: [() => import('./langues/en-accueil.js'), () => import('./langues/en.js')],
  es: [() => import('./langues/es-accueil.js'), () => import('./langues/es.js')],
  it: [() => import('./langues/it-accueil.js'), () => import('./langues/it.js')],
  de: [() => import('./langues/de-accueil.js'), () => import('./langues/de.js')],
};
const CHARGEURS = Object.fromEntries(Object.entries(PARTIES).map(([l, [a, b]]) => [l, () => deux(a(), b())]));

let langue = 'fr';
let dict = fr;
const charges = { fr };
const abonnes = new Set();

export const estLangue = (l) => LANGUES.includes(l);
// La partie « app » du français (src/i18n/langues/fr.js), posée par App.jsx à son chargement.
export function ajouterSourceApp(d) { if (d && typeof d === 'object') { Object.assign(fr, d); appDansLaPage = true; if (langue === 'fr') emettre(); else completerLangue(langue); } }
// (17 nov., lot vitesse-poids) Le français des écrans à la demande (src/i18n/langues/fr-reste.js,
// rempli au build : scripts/_francais-differe.cjs) arrive AVANT l'écran qui le lit — personne ne
// l'a encore affiché, on ne redessine rien, sauf si une de ses clés a été demandée avant lui.
let appDansLaPage = false;
let resteArrive = false;
let resteDemande = false;
const enAttente = new Set();
export function ajouterSourceDifferee(d) {
  resteArrive = true;
  if (d && typeof d === 'object') for (const k of Object.keys(d)) if (fr[k] == null) fr[k] = d[k];
  if (enAttente.size) { enAttente.clear(); emettre(); }
}
// (27 nov., budget-vitesse) Le français d'une SECTION de Comptabilite découpée au build (scripts/_sections-differees.cjs),
// posé par son morceau avant qu'il ne s'évalue. Ce n'est pas le reste : le filet ci-dessous reste armé.
export function ajouterSourceSection(d) {
  if (!d || typeof d !== 'object') return;
  let attendue = false;
  for (const k of Object.keys(d)) { if (fr[k] == null) fr[k] = d[k]; if (enAttente.has(k)) { enAttente.delete(k); attendue = true; } }
  if (attendue) emettre();
}
// Le filet : une clé absente demandée dans l'app avant l'arrivée du reste est notée
// (`window.__vrmClesEnAttente`, lu par les bancs) et le reste est chargé, une fois.
function cleEnAttente(cle) {
  if (resteArrive || !appDansLaPage || enAttente.has(cle)) return;
  enAttente.add(cle);
  try { (window.__vrmClesEnAttente = window.__vrmClesEnAttente || []).push(cle); } catch (_) {}
  if (resteDemande) return;
  resteDemande = true;
  import('./langues/fr-reste.js').catch(() => { resteDemande = false; });
}
export const langueCourante = () => langue;
export const localeCourante = () => LOCALES[langue] || 'fr-FR';

// La langue du navigateur si elle est parmi les cinq (« de-AT » ⇒ de), sinon fr.
export function langueDuNavigateur(nav = (typeof navigator !== 'undefined' ? navigator : null)) {
  const liste = [];
  try { if (nav && Array.isArray(nav.languages)) liste.push(...nav.languages); } catch (_) {}
  try { if (nav && nav.language) liste.push(nav.language); } catch (_) {}
  for (const x of liste) { const l = String(x || '').toLowerCase().split(/[-_]/)[0]; if (estLangue(l)) return l; }
  return 'fr';
}
// Ce que le vendeur a choisi (rangé en JSON par `save`, ou brut) ; rien ⇒ null.
export function langueChoisie(stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  let v = null;
  try { v = stockage && stockage.getItem(CLE_LANGUE); } catch (_) { return null; }
  if (v == null) return null;
  try { v = JSON.parse(v); } catch (_) {}
  return estLangue(v) ? v : null;
}
// ── (14 nov., accueil des nouveaux, n° 141) LA LANGUE DU TOUT PREMIER LANCEMENT ──
// La langue du téléphone (`navigator.languages`) n'est lue qu'UNE fois, au tout premier
// lancement sur cet appareil, et SEULEMENT si aucune langue n'a été choisie. Elle est
// notée à part (`vrm_langue_detectee`, sur l'appareil, jamais synchronisée) : elle
// n'écrit JAMAIS `vrm_langue` — le choix explicite (Paramètres → Langue, le sélecteur de
// l'accueil, ou un autre appareil par le nuage) gagne toujours, et une détection ne
// peut pas écraser, par le nuage, le choix fait ailleurs. Hors des cinq ⇒ français.
export const CLE_LANGUE_DETECTEE = 'vrm_langue_detectee';
export function langueDetectee(stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  let v = null;
  try { v = stockage && stockage.getItem(CLE_LANGUE_DETECTEE); } catch (_) { return null; }
  if (v == null) return null;
  try { v = JSON.parse(v); } catch (_) { return null; }
  return v && typeof v === 'object' && estLangue(v.l) ? { l: v.l, at: typeof v.at === 'string' ? v.at : null, vu: v.vu === true } : null;
}
// Rend { langue, source } — source : 'choix' (explicite) · 'detectee' (notée à un lancement
// d'avant) · 'premier' (lue à l'instant, et notée). Ne touche jamais `vrm_langue`.
export function langueDepart(stockage = (typeof localStorage !== 'undefined' ? localStorage : null), nav = (typeof navigator !== 'undefined' ? navigator : null), at = new Date().toISOString()) {
  const c = langueChoisie(stockage);
  if (c) return { langue: c, source: 'choix' };
  const d = langueDetectee(stockage);
  if (d) return { langue: d.l, source: 'detectee' };
  const l = langueDuNavigateur(nav);
  try { if (stockage) stockage.setItem(CLE_LANGUE_DETECTEE, JSON.stringify({ l, at })); } catch (_) {}
  return { langue: l, source: 'premier' };
}
// L'avis « VRM est en … (la langue de ton téléphone) » a été vu : noté sur l'appareil.
export function noterLangueDetecteeVue(stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  const d = langueDetectee(stockage);
  if (!d || d.vu) return false;
  try { stockage.setItem(CLE_LANGUE_DETECTEE, JSON.stringify({ ...d, vu: true })); return true; } catch (_) { return false; }
}
export const langueInitiale = () => (choixLangueOuvert() ? langueDepart().langue : 'fr');

function emettre() {
  try { if (typeof document !== 'undefined') document.documentElement.lang = langue; } catch (_) {}
  [...abonnes].forEach((fn) => { try { fn(langue); } catch (_) {} });
}
export function abonnerLangue(fn) { abonnes.add(fn); return () => abonnes.delete(fn); }

const rangerEnAttente = (l) => { if (charges[l] && enAttenteTextes[l]) { for (const [k, v] of Object.entries(enAttenteTextes[l])) if (charges[l][k] == null) charges[l][k] = v; delete enAttenteTextes[l]; } };
export async function chargerLangue(l) {
  if (charges[l]) return partielles[l] ? completerLangue(l) : charges[l];
  if (!CHARGEURS[l]) return null;
  const m = await CHARGEURS[l]();
  if (charges[l]) return partielles[l] ? completerLangue(l) : charges[l];   // la partie « accueil » est arrivée entre-temps
  charges[l] = (m && m.default) || null;
  rangerEnAttente(l);
  return charges[l];
}
// La partie « accueil » seule (page publique) ; la langue est notée PARTIELLE jusqu'à sa partie « app ».
const partielles = {};
async function chargerPartieAccueil(l) {
  if (charges[l]) return charges[l];
  if (!PARTIES[l]) return null;
  const m = await PARTIES[l][0]();
  if (charges[l]) return charges[l];
  charges[l] = { ...((m && m.default) || {}) };
  partielles[l] = true;
  rangerEnAttente(l);
  return charges[l];
}
// La partie « app » rejoint la langue (une seule demande ; ratée ⇒ redemandée la fois suivante). Le dictionnaire est
// complété EN PLACE (le même objet) : la page redessine, rien ne se perd.
const completions = {};
function completerLangue(l) {
  if (!partielles[l] || !PARTIES[l]) return Promise.resolve(charges[l] || null);
  if (!completions[l]) {
    completions[l] = PARTIES[l][1]().then((m) => {
      const d = (m && m.default) || {};
      const cible = charges[l];
      for (const k of Object.keys(d)) cible[k] = d[k];
      delete partielles[l];
      if (l === langue) emettre();
      return cible;
    }, () => { delete completions[l]; return charges[l]; });
  }
  return completions[l];
}
// Pour main.jsx : l'app ne se monte qu'avec SA langue entière (sinon des phrases en français, le temps qu'elle arrive).
export function completerLangueCourante() { return completerLangue(langue).catch(() => null); }
// Pose une langue (chargée d'abord : jamais une moitié d'écran dans l'autre langue).
// Un chargement raté garde la langue d'avant et rend false.
export async function appliquerLangue(l) {
  const cible = choixLangueOuvert() && estLangue(l) ? l : 'fr';   // (18 déc.) choix caché au lancement : le français
  let d = null;
  try { d = await chargerLangue(cible); } catch (_) { d = null; }
  if (!d) return false;
  if (cible === langue && d === dict) { emettre(); return true; }
  langue = cible; dict = d; emettre();
  return true;
}
// Au démarrage : la langue initiale, au plus `ms` d'attente (au-delà, le français
// s'affiche et la langue arrive dès que son morceau est là).
// (7 déc.) `{ publique: true }` (la page d'accueil, sans l'app) : la partie « accueil » seule, la partie « app » quand le
// navigateur est libre (après le chargement de la page).
export function preparerLangue(ms = 2000, { publique = false } = {}) {
  const l = langueInitiale();
  if (l === 'fr') { emettre(); return Promise.resolve(true); }
  if (!publique) return Promise.race([appliquerLangue(l), new Promise((r) => setTimeout(() => r(false), ms))]);
  const pose = chargerPartieAccueil(l).then((d) => { if (!d) return false; langue = l; dict = d; emettre(); planifierCompletion(l); return true; }, () => false);
  return Promise.race([pose, new Promise((r) => setTimeout(() => r(false), ms))]);
}
function planifierCompletion(l) {
  if (typeof window === 'undefined') { completerLangue(l); return; }
  const lancer = () => { const go = () => completerLangue(l); try { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500); } catch (_) { go(); } };
  if (document.readyState === 'complete') setTimeout(lancer, 1000); else window.addEventListener('load', () => setTimeout(lancer, 1000), { once: true });
}
// Le choix du vendeur : rangé (par `ranger`, le `save` de l'app ⇒ synchronisé), puis posé.
// ⚠️ (29 déc., revue-parametres #32) CHARGER D'ABORD, ranger ENSUITE : un dictionnaire qui n'arrive pas (réseau coupé) laisse
// l'écran dans l'ancienne langue ET n'écrit rien (avant, la nouvelle langue partait sur tous ses appareils sur un échec).
export async function choisirLangue(l, ranger) {
  if (!choixLangueOuvert() || !estLangue(l)) return false;   // (18 déc.) choix caché : rien n'est rangé
  let ok = false;
  try { ok = await appliquerLangue(l); } catch (_) { ok = false; }
  if (!ok) return false;
  try { if (typeof ranger === 'function') ranger(CLE_LANGUE, l); else localStorage.setItem(CLE_LANGUE, JSON.stringify(l)); } catch (_) {}
  return true;
}
// La langue relue du nuage (un autre appareil l'a changée) ou d'un autre onglet.
if (typeof window !== 'undefined') {
  const relire = () => { const l = langueChoisie(); if (l && l !== langue) appliquerLangue(l); };
  try { window.addEventListener('vrm:save', (e) => { const d = e && e.detail; if (d && d.k === CLE_LANGUE) relire(); }); } catch (_) {}
  try { window.addEventListener('storage', (e) => { if (e && e.key === CLE_LANGUE) relire(); }); } catch (_) {}
}

// ── Les pluriels ─────────────────────────────────────────────────────────────
const regles = {};
const regle = (l) => regles[l] || (regles[l] = (() => { try { return new Intl.PluralRules(LOCALES[l] || l); } catch (_) { return { select: (n) => (n === 1 ? 'one' : 'other') }; } })());
export function choisirPluriel(entree, n, l = langue) {
  if (n === 0 && entree.zero != null) return entree.zero;
  const cat = regle(l).select(Number(n) || 0);
  return entree[cat] != null ? entree[cat] : entree.other;
}

// ── Les formats ──────────────────────────────────────────────────────────────
// (28 nov., vitesse-fluide) Un formateur Intl se construit en ~70 µs (×1) ; `nombre` en refaisait un à CHAQUE appel (profil
// d'une frappe dans Annonces, banc iphone-rapide ×4 : 70 ms dans `nombre`). Gardé par (constructeur, langue, options) — le
// même formateur rend le même texte (comme src/formatsRapides.js pour toLocaleString). Une construction qui échoue n'est
// pas gardée (l'appelant garde son repli).
const _formateurs = new Map();
const formateur = (Ctor, loc, opts) => {
  let k;
  try { k = (Ctor === Intl.NumberFormat ? 'n|' : Ctor === Intl.DateTimeFormat ? 'd|' : 'r|') + loc + '|' + (opts ? JSON.stringify(opts) : ''); } catch (_) { return new Ctor(loc, opts); }
  let f = _formateurs.get(k);
  if (!f) { f = new Ctor(loc, opts); if (_formateurs.size > 400) _formateurs.clear(); _formateurs.set(k, f); }
  return f;
};
// (2 déc., chasse aux bugs n°2) §4.12 : un « −0 » ne s'écrit jamais. Intl écrit « -0,00 € » pour −0 et pour un reste de
// calcul (45,3 − 40,1 − 5,2 = −4,4·10⁻¹⁵ ; une somme avec un remboursement) : si le texte n'a aucun chiffre non nul, c'est
// zéro — écrit sans signe, comme `montant()` (src/format.js). Tenu par scripts/audit-monnaie-zero.cjs.
export const nombre = (n, opts) => {
  try {
    const f = formateur(Intl.NumberFormat, localeCourante(), opts);
    const s = f.format(n);
    return (n < 0 || Object.is(n, -0)) && !/[1-9]/.test(s) ? f.format(0) : s;
  } catch (_) { return String(n); }
};
// L'euro par défaut ; `null`/`undefined` ⇒ « — » (pas su ne vaut pas 0, §5).
export const monnaie = (n, devise = 'EUR', opts) => (n == null || Number.isNaN(Number(n)) ? '—'
  : nombre(Number(n), { style: 'currency', currency: devise, ...opts }));
const enDate = (d) => (d instanceof Date ? d : new Date(d));
export const date = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => { try { return formateur(Intl.DateTimeFormat, localeCourante(), opts).format(enDate(d)); } catch (_) { return ''; } };
export const heure = (d, opts = { hour: '2-digit', minute: '2-digit' }) => { try { return formateur(Intl.DateTimeFormat, localeCourante(), opts).format(enDate(d)); } catch (_) { return ''; } };
// (11 déc., revue) « 0 minute » : Intl écrit « cette minute-ci » (« this minute ») ; on dit « à l’instant », dans chaque
// langue — la même règle pour tous les « il y a » de l'app (banc scripts/bancs/kops-seul.cjs, « Lu à l’instant »).
export const A_L_INSTANT = { fr: 'à l’instant', en: 'just now', es: 'ahora mismo', it: 'proprio ora', de: 'gerade eben' };
export const dateRelative = (valeur, unite) => {
  if (Number(valeur) === 0 && (unite === 'minute' || unite === 'minutes' || unite === 'second' || unite === 'seconds')) return A_L_INSTANT[langue] || A_L_INSTANT.fr;
  try { return formateur(Intl.RelativeTimeFormat, localeCourante(), { numeric: 'auto' }).format(valeur, unite); } catch (_) { return ''; }
};

// Une liste de noms jointe dans la langue (« A, B or C »), les noms eux-mêmes jamais traduits.
export const listeDansLaLangue = (noms, l = langue) => { try { return new Intl.ListFormat(LOCALES[l] || l, { style: 'long', type: 'disjunction' }).format(noms); } catch (_) { return noms.join(', '); } };

// ── t() ──────────────────────────────────────────────────────────────────────
// `t('reglages.titre')` · `t('colis.n', { n: 3 })` (pluriel par `n`) ·
// `{nom}` remplacé par la variable (un nombre est formaté dans la langue).
const remplir = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => {
  if (!(k in vars)) return m;
  const v = vars[k];
  return typeof v === 'number' ? nombre(v) : String(v == null ? '' : v);
}) : String(s));
// (26 nov., lot vocabulaire-article) LES CLÉS À DEUX FORMES : `cle` dit « paire » (Sneakers, mot pour
// mot) et `cle.art` dit « article ». Hors Sneakers, `t(cle)` rend `cle.art` quand elle existe — chaque
// écran garde SA clé. La source (« vend-il des sneakers ? ») est posée par l'app (`poserVarianteArticle`,
// App.jsx, la même que `motsVendeur()`) ; sans source (banc, page sans app) ⇒ les textes d'avant.
// Garde : scripts/audit-vocabulaire-article.cjs (S1, E4).
let horsSneakers = null;
export const poserVarianteArticle = (f) => { horsSneakers = typeof f === 'function' ? f : null; };
// (11 déc.) Une clé par profil (« nn.notif.sneakers » / « nn.notif.autre ») : la forme « autre » pour tous.
const profilArticle = (cle) => (typeof cle === 'string' && cle.endsWith('.sneakers') && fr[cle.slice(0, -9) + '.autre'] != null ? cle.slice(0, -9) + '.autre' : null);
const variante = (cle) => {
  // (11 déc.) Julien : « Et dit article pas paires. » ⇒ la forme « article » pour TOUS (Sneakers compris) ;
  // `poserVarianteArticle` reste (l'app la pose) mais ne choisit plus rien. Garde : audit-article-pas-paire.
  const pa = profilArticle(cle);
  if (pa) return dict[pa] != null ? dict[pa] : fr[pa];
  const a = dict[cle + '.art'];
  if (a != null) return a;
  // une langue qui a la clé mais pas sa forme « article » garde SA phrase (jamais du français au milieu)
  return dict !== fr && dict[cle] != null ? null : fr[cle + '.art'];
};
// (24 déc., ebay-lancement) eBay ouvert à tous ⇒ la forme `<clé>@ebayOuvert` (sans « bientôt » pour eBay), dans la langue,
// sinon en français si la langue n'a pas la clé de base (jamais du français au milieu d'une langue qui a SA phrase).
const formeEbayOuvert = (cle) => {
  if (!EBAY_OUVERT_TOUS || typeof cle !== 'string') return null;
  const k = cle + VARIANTE_EBAY_OUVERT;
  if (dict[k] != null) return dict[k];
  return dict !== fr && dict[cle] != null ? null : fr[k];
};
// (27 déc.) Un seul autre site proposé ⇒ la forme `<clé>@unSite`, qui le NOMME (`{seul}`) ; même règle de langue que ci-dessus.
const formeUnSite = (cle) => {
  if (!SEUL_SITE || typeof cle !== 'string') return null;
  const k = cle + VARIANTE_UN_SITE;
  if (dict[k] != null) return dict[k];
  return dict !== fr && dict[cle] != null ? null : fr[k];
};
export function t(cle, vars) {
  const u = formeUnSite(cle);
  if (u != null) return remplir(typeof u === 'object' ? choisirPluriel(u, vars && (vars.n != null ? vars.n : vars.count)) : u, { seul: SEUL_SITE, ...(vars || {}) });
  let e = formeEbayOuvert(cle);
  if (e == null) e = variante(cle);
  if (e == null) e = dict[cle];
  if (e == null) e = fr[cle];
  if (e == null) { cleEnAttente(cle); return cle; }
  if (typeof e === 'object') e = choisirPluriel(e, vars && (vars.n != null ? vars.n : vars.count));
  return remplir(e, vars);
}
// (14 nov., n° 144) Des textes chargés AVEC un morceau à part (la page des tarifs) :
// `ajouterTextes({ fr: {...}, en: {...} })`. Le français rejoint la source ; une langue
// pas encore chargée les reçoit à son chargement. Rien n'écrase une clé déjà là.
const enAttenteTextes = {};
export function ajouterTextes(parLangue) {
  if (!parLangue || typeof parLangue !== 'object') return;
  for (const [l, d] of Object.entries(parLangue)) {
    if (!estLangue(l) || !d || typeof d !== 'object') continue;
    const cible = charges[l];
    if (cible) { for (const k of Object.keys(d)) if (cible[k] == null) cible[k] = d[k]; }
    else enAttenteTextes[l] = { ...(enAttenteTextes[l] || {}), ...d };
  }
  emettre();
}
// Une clé existe-t-elle (dans la langue ou en français) ?
export const aCle = (cle) => { const ok = dict[cle] != null || fr[cle] != null; if (!ok) cleEnAttente(cle); return ok; };
// Pour les bancs et l'audit : le dictionnaire source.
export const SOURCE = fr;
export const tr = t;
// (17 déc., traductions) Pour un module PUR qu'un audit exécute hors de l'app (le français de l'app pas posé) : la clé
// absente rend le texte français donné, jamais la clé brute. Dans l'app, c'est `t()`.
// En français, le français écrit dans le code fait foi (le même texte que le dictionnaire) : rien n'est lu — la clé peut
// rester hors du démarrage (scripts/_francais-differe.cjs saute le premier argument de `trOu`).
export const trOu = (cle, repli, vars) => { if (langue === 'fr') return remplir(repli, vars); const v = t(cle, vars); return v === cle ? remplir(repli, vars) : v; };
// (24 déc., train app 7) Les modules PURS qu'un audit copie seuls (registres, livre de police, export comptable : sans ce
// fichier à côté) traduisent par ce crochet quand l'app l'a posé (`dit` de ces modules) ; sans lui, leur français.
try { if (typeof globalThis !== 'undefined') globalThis.__vrmTrOu = trOu; } catch (_) { /* rien */ }
// (17 déc., squelette-a-sa-place) La clé est-elle DÉJÀ là (sans rien charger ni rien noter) ? La forme d'attente (src/Squelette.jsx)
// écrit les noms des onglets d'état avant l'arrivée du dictionnaire de l'app : elle ne doit jamais montrer une clé.
export const connu = (cle) => variante(cle) != null || dict[cle] != null || fr[cle] != null;
