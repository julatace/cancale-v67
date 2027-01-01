// ── src/ebay/accompagnement.js — L'ACCOMPAGNEMENT eBAY (9 déc., lot ebay-accompagnement) — règles PURES ──────────────────────
// Julien : eBay « très simple à utiliser », « un vrai accompagnement avec des animations, des pop-ups, comme les autres
// applications mais mieux ». Quatre pièces, toutes dans l'onglet eBay (src/ecrans/EspaceEbay.jsx, écran src/ebay/Accompagnement.jsx) :
//   1. l'ASSISTANT « premier article » : photos → titre (et la catégorie qu'eBay PROPOSE, choisie par SON toucher) → état et
//      détails → prix → livraison → aperçu ; il passe par la route existante (`pubverify`, puis `publish` avec `confirme: true`,
//      seulement après SON dernier toucher sur la confirmation) ;
//   2. l'APERÇU « comme l'acheteur » : un rendu NEUTRE (aucun logo, aucune marque d'eBay) construit depuis l'`item` qui PART
//      (`apercuDe(item)`), jamais depuis le formulaire : ce qu'on voit est ce qui est envoyé ;
//   3. les BULLES D'AIDE : 1 à 3 par écran eBay, la première fois seulement ; un toucher les ferme, jamais revues ; rangées dans
//      SES réglages synchronisés (`CLE_ACCOMPAGNEMENT`, SYNC_KEYS d'App.jsx), pas seulement l'appareil ; « Revoir l'aide » les rend ;
//   4. le MODE SIMPLE (défaut) / EXPERT : simple = l'essentiel (à expédier, offres, messages, argent, publier), expert = tout.
// Règles de CLAUDE.md tenues ici : §2.8 (livraison GÉRÉE par eBay, payée par l'acheteur, jamais « gratuite », aucune étiquette
// achetée) ; §5 (rien deviné : la catégorie est SON choix parmi celles d'eBay, l'état et les critères aussi, un prix illisible ne
// part pas) ; « pas su » ≠ 0. Aucun texte ici : des CLÉS (src/i18n/langues/*/ebayAccompagnement.js).
import { DEFAUTS_USINE, parametresServeur, colisLu } from './parametres.js';

export const CLE_ACCOMPAGNEMENT = 'vrm_ebay_accompagnement';
export const SUB_PUBLIER = 'espace:publier';

// ── LE MODE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const MODES = Object.freeze(['simple', 'expert']);
export const MODE_DEFAUT = 'simple';
// Les rubriques du mode simple : à expédier (Commandes), offres, messages, argent — « Publier » est la rangée du haut.
export const RUBRIQUES_SIMPLES = Object.freeze(['commandes', 'offres', 'messages', 'argent', 'stats']);   // (31 déc., Julien : « les mêmes statistiques que Vinted ») + Statistiques, introuvable en mode simple
// Ce que SES réglages rangent ⇒ { mode, vues } ; toute forme inattendue retombe sur le défaut (jamais une valeur inventée).
export function reglagesLus(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const mode = MODES.includes(o.mode) ? o.mode : MODE_DEFAUT;
  const vues = {};
  if (o.vues && typeof o.vues === 'object' && !Array.isArray(o.vues)) for (const [k, x] of Object.entries(o.vues)) if (x === true && ECRANS.includes(k)) vues[k] = true;
  return { mode, vues };
}
// Les rubriques montrées : simple ⇒ les cinq essentielles, dans l'ordre de RUBRIQUES ; expert ⇒ toutes.
export function rubriquesVisibles(rubriques, mode) {
  const L = Array.isArray(rubriques) ? rubriques : [];
  return mode === 'expert' ? L.slice() : L.filter((r) => r && RUBRIQUES_SIMPLES.includes(r.cle));
}
// Le tableau du jour en mode simple : l'argent reste (essentiel), le trafic et la santé du compte attendent le mode expert.
export const groupeTableauVisible = (groupe, mode) => mode === 'expert' || !['trafic', 'sante'].includes(groupe);

// ── LES BULLES D'AIDE ───────────────────────────────────────────────────────────────────────────────────────────────────
// Par écran de l'onglet eBay : 1 à 3 bulles { cible (sélecteur d'un élément RENDU), cle (le texte) }. Une cible absente ⇒ la
// bulle se pose au haut de l'écran, sans flèche (jamais rien de caché).
export const AIDES = Object.freeze({
  jour: [{ cible: '[data-ebe-tuiles]', cle: 'eba.aide.jour.1' }, { cible: '[data-v4-rond="plus"]|[data-ebe-plus-ordi]', cle: 'eba.aide.jour.2' }, { cible: '[data-v4-rond="menu"]|[data-ebe-plus-ordi]', cle: 'eba.aide.jour.3' }],
  publier: [{ cible: '[data-eba-progres]', cle: 'eba.aide.publier.1' }, { cible: '[data-eba-astuce]', cle: 'eba.aide.publier.2' }],
  annonces: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.annonces' }],
  offres: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.offres' }],
  commandes: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.commandes' }],
  argent: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.argent' }],
  acheteurs: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.acheteurs' }],
  retours: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.retours' }],
  auto: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.auto' }],
  messages: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.messages' }],
  sante: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.sante' }],
  trafic: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.trafic' }],
  promo: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.promo' }],
  analyse: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.analyse' }],   // (10 déc., fusion de ebay-analyse) la rubrique Analyse
  stats: [{ cible: '[data-ebst-tuile]', cle: 'eba.aide.stats' }],   // (22 déc. soir, train eBay) la rubrique Statistiques (ebay-stats)
  gerer: [{ cible: '[data-ebg-groupe="prix"]', cle: 'eba.aide.gerer' }],   // (23 déc., lot ebay-gestion) eBay → Gérer
  outils: [{ cible: '[data-ebe-corps]', cle: 'eba.aide.outils' }],   // (24 déc., train app 7) la rubrique Outils (ebay-complet) a sa bulle
});
export const ECRANS = Object.freeze(Object.keys(AIDES));
// Les bulles à montrer : celles d'un écran pas encore vu, une fois SES réglages LUS (`pret`) — avant, rien (un autre appareil
// qui les a déjà fermées ne doit pas les revoir le temps que le nuage arrive). Jamais deux fois.
export function aideAMontrer(reglages, ecran, pret = true) {
  if (!pret || !AIDES[ecran]) return [];
  return reglagesLus(reglages).vues[ecran] ? [] : AIDES[ecran].slice(0, 3);
}
export const marquerVue = (reglages, ecran) => { const r = reglagesLus(reglages); return ECRANS.includes(ecran) ? { ...r, vues: { ...r.vues, [ecran]: true } } : r; };
export const revoirAide = (reglages) => ({ ...reglagesLus(reglages), vues: {} });
export const avecMode = (reglages, mode) => ({ ...reglagesLus(reglages), mode: MODES.includes(mode) ? mode : MODE_DEFAUT });

// ── L'ASSISTANT « PREMIER ARTICLE » ─────────────────────────────────────────────────────────────────────────────────────
export const ETAPES = Object.freeze(['photos', 'titre', 'etat', 'prix', 'livraison', 'apercu']);
export const TITRE_MAX = 80;
export const PHOTOS_MAX = 24;   // (24 déc., ebay-finitions2, point 30) la limite d'eBay, la même que la route (api/ebay.js `slice(0, 24)`)
// (24 déc., point 29) SES défauts (ConditionDescription d'eBay, 1 000 caractères au plus ; jamais pour un article neuf, 1000).
export const DEFAUTS_MAX = 1000;
// Les états standards d'eBay (ConditionID) quand la catégorie n'a pas dit les siens : la liste d'eBay, jamais un mot inventé.
export const ETATS_STANDARD = Object.freeze(['1000', '1500', '1750', '3000']);
// Les tailles de colis proposées (grammes, cm) : SON choix ; eBay en déduit le port que paie l'acheteur (§2.8).
export const COLIS = Object.freeze({
  petit: Object.freeze({ poids: 500, longueur: 25, largeur: 18, hauteur: 8 }),
  moyen: Object.freeze({ poids: 1200, longueur: 35, largeur: 24, hauteur: 13 }),
  grand: Object.freeze({ poids: 3000, longueur: 45, largeur: 35, hauteur: 20 }),
});
const memeColis = (a, b) => !!a && !!b && ['poids', 'longueur', 'largeur', 'hauteur'].every((k) => Number(a[k]) === Number(b[k]));
// Les choix de colis : le sien (Paramètres › eBay) s'il n'est pas déjà une des trois tailles, puis les trois.
export function choixColis(defautsStockes) {
  const c = colisLu((defautsStockes && defautsStockes.colis) || DEFAUTS_USINE.colis);
  const out = [];
  const tailles = Object.entries(COLIS);
  if (c && c.actif !== false && !tailles.some(([, t]) => memeColis(t, c))) out.push({ cle: 'mien', colis: { poids: c.poids, longueur: c.longueur, largeur: c.largeur, hauteur: c.hauteur } });
  for (const [cle, t] of tailles) out.push({ cle, colis: { ...t } });
  const defaut = (out.find((o) => memeColis(o.colis, c)) || out.find((o) => o.cle === 'moyen')).cle;
  return { options: out, defaut };
}

// Un montant tapé (« 74 », « 74,50 », « 1 250 ») ⇒ nombre > 0, sinon null (jamais deviné : « 1.250 » ambigu ⇒ refusé).
export function prixLu(s) {
  const t = String(s == null ? '' : s).replace(/[\s  €£$]/g, '').replace(',', '.');   // (24 déc., ebay-p0) « 45 £ » aussi
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? Math.round(n * 100) / 100 : null;
}
// (24 déc., ebay-finitions3, point 28) LE PRIX MINI du « Premier article » (facultatif, en EUROS seulement : la ligne
// `vrm_prix_mini` est en euros) : vide ⇒ rien n'est posé ; illisible ou au-dessus du prix ⇒ l'étape le dit, rien ne part.
// Rend { etat: 'vide' | 'illisible' | 'au-dessus' | 'ok', min? (euros) }.
export function miniLu(b) {
  const d = b || {};
  const t = String(d.mini == null ? '' : d.mini).trim();
  if (!t) return { etat: 'vide' };
  const m = prixLu(t);
  if (m == null) return { etat: 'illisible' };
  const p = prixLu(d.prix);
  if (p != null && m > p) return { etat: 'au-dessus', min: m };
  return { etat: 'ok', min: m };
}
// Ce qui manque à une étape (des CLÉS) ; [] = l'étape est faite. `b` : le brouillon de l'assistant.
export function manqueEtape(b, etape) {
  const d = b || {};
  if (etape === 'photos') return (Array.isArray(d.photos) && d.photos.length) ? [] : ['eba.manque.photo'];
  if (etape === 'titre') {
    const t = String(d.titre || '').trim();
    if (!t) return ['eba.manque.titre'];
    if (t.length > TITRE_MAX) return ['eba.manque.titreLong'];
    return d.categorie && /^\d{1,9}$/.test(String(d.categorie.id || '')) ? [] : ['eba.manque.categorie'];
  }
  if (etape === 'etat') {
    const out = [];
    if (!/^\d{4}$/.test(String(d.etat || ''))) out.push('eba.manque.etat');
    for (const a of (Array.isArray(d.requis) ? d.requis : [])) if (!String(((d.aspects || {})[a]) || '').trim()) { out.push('eba.manque.detail'); break; }
    return out;
  }
  if (etape === 'prix') {
    if (prixLu(d.prix) == null) return ['eba.manque.prix'];
    const m = miniLu(d);
    return m.etat === 'illisible' ? ['ebf3.manque.mini'] : m.etat === 'au-dessus' ? ['ebf3.manque.miniHaut'] : [];
  }
  if (etape === 'livraison') return d.colis && COLIS[d.colis] || d.colis === 'mien' ? [] : ['eba.manque.colis'];
  if (etape === 'apercu') return ETAPES.slice(0, -1).flatMap((e) => manqueEtape(d, e));
  return [];
}
// La première étape qui n'est pas faite (l'assistant n'en saute aucune).
export const premiereAFaire = (b) => ETAPES.find((e) => manqueEtape(b, e).length) || 'apercu';

// L'`item` qui PART chez eBay (la forme de `itemDeBrouillon` d'Ebay.jsx et de la route `publish`) : null tant qu'il manque
// quelque chose. Livraison GÉRÉE par eBay (`ebayGere: true`, §2.8) : aucun port, jamais « gratuite » ; le colis seulement.
// `defautsStockes` : SES réglages de publication (Paramètres › eBay) ; `typeCompte` : 'pro' | 'particulier' | ''.
export function itemAssistant(b, defautsStockes = null, typeCompte = '') {
  if (manqueEtape(b, 'apercu').length) return null;
  const px = prixLu(b.prix);
  const choix = choixColis(defautsStockes).options.find((o) => o.cle === b.colis);
  const r0 = { ...(defautsStockes && typeof defautsStockes === 'object' ? defautsStockes : {}), colis: { actif: true, ...(choix ? choix.colis : COLIS.moyen) } };
  delete r0.sponsorisee;           // l'assistant ne pose aucune option payante : jamais une promotion sans SON choix
  const pa = parametresServeur(r0, { type: typeCompte || '' });
  if (pa) { delete pa.format; delete pa.dureeJours; delete pa.achatImmediat; delete pa.prixReserve; }   // prix fixe seulement
  const aspects = {};
  for (const [k, v] of Object.entries(b.aspects || {})) if (String(v || '').trim()) aspects[k] = String(v).trim();
  const titre = String(b.titre).trim();
  return {
    title: titre, categoryId: String(b.categorie.id), price: px.toFixed(2), quantity: '1', conditionId: String(b.etat),
    description: String(b.description || '').trim() || titre, photos: b.photos.slice(0, PHOTOS_MAX), aspects, ebayGere: true,
    ...(String(b.defauts || '').trim() && String(b.etat) !== '1000' ? { conditionDescription: String(b.defauts).trim().slice(0, DEFAUTS_MAX) } : {}),
    ...(pa ? { parametres: pa } : {}),
  };
}

// ── L'APERÇU « COMME L'ACHETEUR » ───────────────────────────────────────────────────────────────────────────────────────
// Construit depuis l'`item` qui part (et seulement lui) : galerie, titre, prix, état, caractéristiques, livraison, retours.
// `etats` : [{ id, label }] lus chez eBay pour la catégorie (sinon le libellé standard, par clé) ; `categorie` : son nom.
// Les retours : ceux que l'item envoie (`parametres.retours`), sinon SA règle eBay (`parametres.politiques.retour`), sinon ce
// que la route envoie par défaut (DEFAUTS_USINE, 14 jours, port du retour à l'acheteur — api/ebay.js) ; jamais inventés.
export function apercuDe(item, { etats = null, categorie = '' } = {}) {
  if (!item || typeof item !== 'object') return null;
  const pa = item.parametres || {};
  const e = (Array.isArray(etats) ? etats : []).find((x) => x && String(x.id) === String(item.conditionId));
  const ret = pa.politiques && pa.politiques.retour ? { cle: 'politique' }
    : pa.retours && pa.retours.acceptes === false ? { cle: 'aucun' }
    : { cle: 'jours', jours: (pa.retours && pa.retours.jours) || DEFAUTS_USINE.retours.jours, payePar: (pa.retours && pa.retours.payePar) || DEFAUTS_USINE.retours.payePar };
  const prix = Number(item.price);
  return {
    photos: Array.isArray(item.photos) ? item.photos.slice() : [],
    titre: String(item.title || ''),
    prix: Number.isFinite(prix) && prix > 0 ? prix : null,
    etat: e ? { texte: e.label, id: String(item.conditionId || '') } : { cle: ETATS_STANDARD.includes(String(item.conditionId)) ? 'eba.etat.' + item.conditionId : '', id: String(item.conditionId || '') },
    categorie: String(categorie || ''),
    caracteristiques: Object.entries(item.aspects || {}).filter(([, v]) => String(v || '').trim()).map(([nom, valeur]) => ({ nom, valeur: String(valeur) })),
    description: String(item.description || ''),
    livraison: { geree: item.ebayGere !== false, delai: Number.isInteger(pa.delaiEnvoi) ? pa.delaiEnvoi : DEFAUTS_USINE.delaiEnvoi, colis: pa.colis || null },
    retours: ret,
    offres: pa.offres === true,
  };
}

// L'identifiant d'ENVOI (32 hex, `uuid` de la route) : eBay refuse un second ajout portant le même (488) — un essai repris après
// une réponse incertaine ne crée jamais une seconde annonce. Un par assistant, gardé jusqu'à la fin.
export function uuidEnvoi(alea = null) {
  try { if (!alea && globalThis.crypto && globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID().replace(/-/g, '').toUpperCase(); } catch (_) {}
  const r = typeof alea === 'function' ? alea : Math.random;
  let s = ''; while (s.length < 32) s += Math.floor(r() * 16).toString(16);
  return s.toUpperCase();
}
// L'issue d'une publication : 'publiee' (l'ItemID rendu) · 'refusee' (eBay a dit non : rien n'est créé) · 'incertaine'
// (coupure, 504, `incertain` : l'annonce a pu être créée — relire avant de recommencer, le même uuid protège).
export function issuePublication(code, j) {
  if (j && j.ok === true && j.itemId) return 'publiee';
  if (code === 0 || code === 504 || !j || j.ok === true || j.reason === 'incertain') return 'incertaine';
  return 'refusee';
}
