// ════════════════════════════════════════════════════════════════════════════
//  LES AUTOMATISMES eBAY, CÔTÉ SERVEUR (28 nov. 2026, lot ebay-automatismes)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « copie tous les concurrents, fais pareil pour eBay ». Les règles sont dans src/ebay/automatismes.js
// (PURES, la même source pour l'app et le serveur) ; ce module les APPLIQUE à ce qu'eBay rend, par l'API officielle :
//   · la route `api/ebay.js` (actions autolire · autoregler · autolancer · masse · similaire), sur SA session ;
//   · le passage horaire `api/ship-reminders.js?moment=ebayauto` (GitHub chaque heure, .github/workflows/
//     ebay-automatismes.yml) : seuls les vendeurs dont un moteur est ALLUMÉ sont visités — aucune 13e fonction.
//
// CE QUI NE CHANGE JAMAIS (chaque point tenu par scripts/audit-ebay-automatismes.cjs, faux eBay, mutations) :
//   · chaque moteur est ÉTEINT par défaut ; l'allumer exige SA confirmation (la route la vérifie) ;
//   · L'IDENTITÉ d'une annonce = SON SKU `VRM-{n°}` lu chez eBay (traduit par la numérotation 013) ; sans SKU,
//     rien (§5 : jamais un titre) ;
//   · LE PLANCHER (prix mini, sinon ta règle générale, remonté de la majoration eBay) n'est JAMAIS franchi ; sans
//     plancher, ou publication de plus de 72 h, RIEN ;
//   · LE PRIX VU : l'annonce est RELUE chez eBay (GetItem) avant tout geste — prix différent de la liste, autre
//     devise, variantes, terminée ⇒ rien ; après le geste, relue encore : « fait » seulement si eBay tient le prix ;
//   · MARQUÉ AVANT, ÉCRIT APRÈS : le geste est noté « en cours » AVANT l'appel (une note ratée ⇒ rien ne part), puis
//     « fait », « incertain » (eBay n'a pas répondu clairement) ou « refusé » ; une note « en cours » bloque toute
//     reprise automatique (jamais deux baisses, deux offres ou deux remises en vente pour un hoquet) ;
//   · UNE offre aux observateurs par annonce et par PÉRIODE (son réglage, 7 à 30 j), et jamais pendant une offre de
//     son clic (le journal `ebay_offres_envoyees`, le même que l'action `offre`) ;
//   · une CONTRE-offre par palier et par négociation (annonce + acheteur), Action « Counter » SEULEMENT : VRM
//     n'accepte ni ne refuse jamais (§3 : c'est eBay qui accepte, à SON seuil `BestOfferAutoAcceptPrice`) ;
//   · une REMISE EN VENTE seulement d'une paire prouvée chez lui (en vente ailleurs : `presents` publié par l'app),
//     jamais déjà en ligne sur ce compte, et (par défaut) seulement si eBay dit 0 € de frais ; le SKU est recopié
//     par eBay et RELU sur la nouvelle annonce ;
//   · §2.8 : aucun champ de livraison n'est jamais envoyé (ni « livraison gratuite », ni étiquette) — les corps
//     XML ne portent que l'identifiant et le prix ;
//   · PLAFONDS : au plus `GESTES_PASSAGE` gestes par compte et par passage (et par moteur), `parJour` remises en
//     vente par 24 h ; le passage entier est borné dans le temps ;
//   · L'ÉTAT vit sous `ebay_tokens_automatismes` : la garde de la base (`vrm_garde_ebay_tokens`, migration 014)
//     interdit à un navigateur de l'écrire — seul le serveur (clé de service) le range ; l'app le lit par la route.
// ⚠️ NON MESURÉ : aucun appel réel à eBay d'ici — les formes viennent de la documentation d'eBay (Trading, Negotiation)
//    et des modules déjà en place (ebay-relance, ebay-offre, ebay-gestion), servies par un faux eBay au banc.
// ════════════════════════════════════════════════════════════════════════════
import { lireCategories, lireConditions } from './ebay-parametres.js';
import { choixPrixEbay } from '../../src/ebay/prixMemeNet.js';   // (22 déc., ebay-plus-22dec) SON choix de prix eBay, lu par la publication automatique
import { lireItemRelance, jugerRelance, xmlRelance, numDeSkuRelance, centimes, ID_ANNONCE_EBAY } from './ebay-relance.js';
import { jugerOffre, offreEnCours, noterOffre } from './ebay-offre.js';
import { gardePrixRegle } from './garde-prix-regle.js';
import { cleNum, numeroExterne } from './numerotation.js';
import { ID_VENTES_SERVEUR, venduDepuis } from './ventes-serveur.js';
import { offresEbay, lireXmlEbay, messagesEbay } from './ebay-gestion.js';
import { decisionMessageEbay, phraseContreOffre, messageOffreObservateurs } from '../../src/ebay/iaEbay.js';   // (22 déc., lot ebay-poli) l'IA eBay : règles sûres, point d'entrée du moteur commun
import { exclusDuSite, cleAcheteur } from './ebay-crm-regle.js';   // (28 nov., lot ebay-crm) la liste d'exclusion, toutes plateformes
import { marcheDuCompte, lienAnnonce } from './ebay-marches.js';
import { regleBaisseDe, baisseDue } from '../../src/reglesAuto.js';
// (22 déc., bilan-vacances) Le mode vacances / « Tout arrêter » de l'app : le passage horaire ne touche pas un vendeur en pause.
import { CLE_PAUSE } from '../../src/pauseVacances.js';
import { arretServeur } from '../../src/arretTout.js';
import { palierSuivant } from '../../src/negociationPaliers.js';
// (24 déc., propositions 211 et 212) « Ne pas toucher » (par identité : le N°, ou l'annonce `ebay:id`) — la règle de l'app.
import { gaProtege, NE_PAS_TOUCHER_CLE } from '../../src/gardesAutomatismes.js';
import { seuilMiniEbay, jugerSeuil, seuilsARetirer, sourcesAllumees } from '../../src/ebay/automatismes.js';   // (4 déc., F1) E7 : le seuil natif = SON prix mini
import { reglagesCompte, avecReglages, allumes, unAllume, regleBaissePour, reglagesPaliersPour, planchersDit, plancherEbay, presente, majorationDe,
  ligneMasse, MASSE_MAX, JOURNAL_MAX, PLANCHERS_CLE, MAJORATION_CLE } from '../../src/ebay/automatismes.js';
import { ordreDuJour, creneauPassage } from './cron-lots.js';
import { etapeVintedVersEbay, lectureVinted } from './ebay-vinted-auto.js';
import { lireExpeditions } from '../../src/ebay/livraisonEbay.js';   // (11 déc.) ses règles d'expédition, lues   // (9 déc., lot vinted-vers-ebay) E8
import { vveNormal, apercuStockVve, cleNumVve, questionsDites } from '../../src/ebay/vintedVersEbay.js';
import { randomUUID } from 'node:crypto';
import { fetchAvecDelai } from './fetch-delai.js';
import { avecAppelsEbay, bilanAppels } from './ebay-appels.js';   // (22 déc., ebay-poli) le passage du cron aussi : délai ET appels comptés par vendeur (ebay-appels.js)
import { televerserPhotoEbay } from './ebay-photo.js';
import { deuxSitesOuverts } from './plan-vendeur.js';
import { ouvrirPrixRef } from './prix-reference.js';   // (23 déc.) le prix de référence de SA règle générale (ligne synchronisée)   // (22 déc., lot ebay-poli) la copie marquée de la publication automatique

export const ID_AUTO = 'ebay_tokens_automatismes';
export const JOURNAL_OFFRES = 'ebay_offres_envoyees';
export const GESTES_PASSAGE = 12;                 // tous moteurs confondus, par compte et par passage
export const GESTES_MOTEUR = { baisse: 6, offres: 6, paliers: 8, seuil: 8, vinted: 3, ia: 6 };
export function tourner(liste, pas, t) {   // (29 déc.) pur : l'heure décale le départ d'un « pas » (un plafond de moteur)
  const n = Array.isArray(liste) ? liste.length : 0; if (n < 2) return Array.isArray(liste) ? liste : [];
  const d = (Math.floor(Number(t) / 3600000) * Math.max(1, Number(pas) || 1)) % n; return [...liste.slice(d), ...liste.slice(0, d)];
}
const LECTURES_RELANCE = 8;   // (29 déc.) au plus 8 annonces invendues relues (GetItem + frais) par passage
export const IA_FENETRE_MS = 2 * 864e5;           // (22 déc.) les questions des 2 derniers jours, sans réponse
export const TEMPS_COMPTE_MS = 45000;
const DELAI_LECTURE_MS = 10000, DELAI_ECRITURE_MS = 25000;
const SAUTE_REDIT_MS = 24 * 3600000;              // un même « sauté » n'est redit qu'une fois par jour
const SAUTES_MAX = 40;
// (14 déc., ext-fix-baisse) Un geste noté « en-cours » puis COUPÉ (instance tuée à 60 s, note finale ratée, exception) restait
// « en-cours » à vie : l'annonce n'était plus jamais touchée, sans rien dire. Au-delà de 30 min, il est TRANCHÉ par une
// relecture — jamais rejoué dans le même passage ; avant, il est dit « en-cours » (sauté). Et un geste ne COMMENCE que s'il
// reste le temps d'une écriture et de sa relecture avant la fin du passage (la route manuelle donne 40 s sous un plafond de 60 s).
export const EN_COURS_COUPE_MS = 30 * 60000;
const GESTE_RESERVE_MS = 15000;
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const refDe = (compte) => (compte && !compte.principal && compte.cle ? String(compte.cle) : 'principal');
const xmlEsc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const montantXml = (c) => (c / 100).toFixed(2);
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };

// ── LES APPELS À eBAY (Trading en XML, Negotiation en JSON) ─────────────────
// `fetcher` : fetch (le banc sert un faux eBay). `marche` : SiteID, marketplace, devise, langue du compte.
export function clientEbay({ fetcher = (...a) => fetchAvecDelai(...a), token, marche, origine = 'https://api.ebay.com' }) {
  const classe = (xml) => { const errs = []; const re = /<Errors>([\s\S]*?)<\/Errors>/g; let m; while ((m = re.exec(xml))) errs.push({ sev: /warning/i.test(balise(m[1], 'SeverityCode')) ? 'Warning' : 'Error', cl: balise(m[1], 'ErrorClassification'), msg: balise(m[1], 'LongMessage') || balise(m[1], 'ShortMessage') }); const e = errs.filter((x) => x.sev === 'Error'); return { refus: e.length > 0 && e.every((x) => x.cl === 'RequestError'), msg: (e[0] && e[0].msg) || '' }; };
  async function trading(appel, inner, ecrit = false) {
    const body = '<?xml version="1.0" encoding="utf-8"?>' + `<${appel}Request xmlns="urn:ebay:apis:eBLBaseComponents">${inner}</${appel}Request>`;
    try {
      const r = await fetcher(`${origine}/ws/api.dll`, { method: 'POST', headers: { 'X-EBAY-API-CALL-NAME': appel, 'X-EBAY-API-SITEID': String(marche.siteId), 'X-EBAY-API-COMPATIBILITY-LEVEL': '1149', 'X-EBAY-API-IAF-TOKEN': token, 'Content-Type': 'text/xml' },
        body, signal: AbortSignal.timeout(ecrit ? DELAI_ECRITURE_MS : DELAI_LECTURE_MS) });
      const xml = await r.text();
      const ack = balise(xml, 'Ack');
      const ok = r.ok && /^(Success|Warning)$/i.test(ack);
      const c = ok ? { refus: false, msg: '' } : classe(xml);
      return { status: r.status, ok, ack, xml, refus: !ok && !!ack && c.refus, err: c.msg.slice(0, 200) };
    } catch (_) { return { status: 0, ok: false, ack: '', xml: '', refus: false, err: '' }; }
  }
  async function nego(chemin, { method = 'GET', corps = null } = {}) {
    try {
      const r = await fetcher(`${origine}/sell/negotiation/v1/${chemin}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': marche.marketplace, ...(corps ? { 'Content-Type': 'application/json', 'Content-Language': marche.langue || 'fr-FR' } : {}) },
        ...(corps ? { body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(method === 'GET' ? DELAI_LECTURE_MS : DELAI_ECRITURE_MS) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) { data = null; }
      return { status: r.status, ok: r.ok, data, coupe: false };
    } catch (_) { return { status: 0, ok: false, data: null, coupe: true }; }
  }
  // (11 déc., choix de Julien) SES règles d'expédition (Account API, LECTURE seule) pour la publication automatique en
  // « Mes règles eBay ». Rend la liste lue (`lireExpeditions`), ou `null` = pas su (jamais une liste vide inventée).
  async function politiquesExpedition() {
    try {
      const r = await fetcher(`${origine}/sell/account/v1/fulfillment_policy?marketplace_id=${encodeURIComponent(marche.marketplace)}`, { method: 'GET', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': marche.marketplace },
        signal: AbortSignal.timeout(DELAI_LECTURE_MS) });
      if (!r.ok) return null;
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) { data = null; }
      return lireExpeditions(data);
    } catch (_) { return null; }
  }
  // (22 déc., lot ebay-poli) La TAXONOMIE d'eBay (lecture seule) : l'arbre du marché, les catégories proposées pour une
  // recherche, les caractéristiques d'une catégorie. Rend { ok, data } ; une erreur ⇒ { ok: false } (pas su).
  let arbre = null;
  async function taxo(chemin) {
    try {
      const r = await fetcher(`${origine}/commerce/taxonomy/v1/${chemin}`, { method: 'GET', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Accept-Language': marche.langue || 'fr-FR' }, signal: AbortSignal.timeout(DELAI_LECTURE_MS) });
      const txt = await r.text().catch(() => '');
      let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) { data = null; }
      return { ok: r.ok && !!data, status: r.status, data };
    } catch (_) { return { ok: false, status: 0, data: null }; }
  }
  async function arbreId() {
    if (arbre) return arbre;
    const t = await taxo(`get_default_category_tree_id?marketplace_id=${encodeURIComponent(marche.marketplace)}`);
    const id = t.ok && t.data && /^\d{1,6}$/.test(String(t.data.categoryTreeId || '')) ? String(t.data.categoryTreeId) : '';
    if (id) arbre = id;
    return id;
  }
  // (1er janv. 2027, v22-vers-ebay) TOUTES les catégories qu'eBay propose pour une recherche, avec leur chemin :
  // [{ id, nom, chemin }] · [] (eBay n'en a aucune : 204) · null (pas su). La règle qui choisit : src/ebay/versEbay.js.
  async function suggestions(q) {
    const texte = String(q || '').trim().slice(0, 80);
    const id = texte ? await arbreId() : '';
    if (!id) return null;
    const r = await taxo(`category_tree/${id}/get_category_suggestions?q=${encodeURIComponent(texte)}`);
    return r.status === 204 ? [] : r.ok ? lireCategories(r.data) : null;
  }
  // Les ÉTATS que cette catégorie accepte (Sell Metadata) : [{ id, label }] · [] (eBay n'en dit aucun) · null (pas su).
  async function etats(categorie) {
    if (!/^\d{1,9}$/.test(String(categorie || ''))) return null;
    try {
      const r = await fetcher(`${origine}/sell/metadata/v1/marketplace/${encodeURIComponent(marche.marketplace)}/get_item_condition_policies?filter=categoryIds:%7B${categorie}%7D`, { method: 'GET', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Accept-Language': marche.langue || 'fr-FR' }, signal: AbortSignal.timeout(DELAI_LECTURE_MS) });
      if (!r.ok) return null;
      const c = lireConditions(JSON.parse(await r.text()));
      return c && Array.isArray(c.etats) ? c.etats : null;
    } catch (_) { return null; }
  }
  // Les caractéristiques d'une catégorie (la forme brute d'eBay ; `lireAspects` la lit) : objet, ou null (pas su).
  async function aspects(categorie) {
    const id = await arbreId();
    if (!id || !/^\d{1,9}$/.test(String(categorie || ''))) return null;
    const r = await taxo(`category_tree/${id}/get_item_aspects_for_category?category_id=${encodeURIComponent(String(categorie))}`);
    return r.ok ? r.data : null;
  }
  // UNE photo envoyée chez eBay (Media API `createImageFromFile`) : { ok, url } — la copie marquée (api/_lib/ebay-copie-marquee.js).
  async function televerser(octets) {
    const r = await televerserPhotoEbay({ image: Buffer.from(octets).toString('base64') }, { jeton: async () => ({ ok: true, token }), fetchImpl: fetcher });
    return r && r.body && r.body.ok ? { ok: true, url: r.body.url } : { ok: false };
  }
  return { trading, nego, politiquesExpedition, suggestions, etats, aspects, televerser };
}

// ── CE QU'eBAY REND ────────────────────────────────────────────────────────
// Les annonces d'un conteneur de GetMyeBaySelling (ActiveList, UnsoldList) : la lecture de la remise en vente
// (`lireItemRelance`, une identité, jamais un titre) + les observateurs.
export function annoncesDe(xml, nom) {
  const c = new RegExp('<' + nom + '>([\\s\\S]*?)</' + nom + '>').exec(String(xml || ''));
  if (!c) return /<UnsoldList\s*\/>/.test(String(xml || '')) && nom === 'UnsoldList' ? [] : null;
  const out = []; const re = /<Item>([\s\S]*?)<\/Item>/g; let m;
  while ((m = re.exec(c[1])) && out.length < 400) {
    const lu = lireItemRelance('<Item>' + m[1] + '</Item>');
    if (!lu || !ID_ANNONCE_EBAY.test(lu.itemId)) continue;
    const wc = balise(m[1], 'WatchCount');
    out.push({ ...lu, observateurs: /^\d+$/.test(wc) ? Number(wc) : null, photo: balise(m[1], 'GalleryURL') || '' });
  }
  return out;
}
// Les frais d'une remise en vente (VerifyRelist…) : le total `ListingFee`, en centimes ; null = pas dit.
export function fraisListing(xml) {
  const bloc = balise(xml, 'Fees');
  if (!bloc) return null;
  const re = /<Fee>([\s\S]*?)<\/Fee>/g; let m;
  while ((m = re.exec(bloc))) {
    if (!/^ListingFee$/i.test(balise(m[1], 'Name'))) continue;
    const v = (/<Fee\b[^>]*>\s*([\d.]+)/.exec(m[1]) || [])[1];   // le montant (la balise intérieure ; la regex non gourmande s'arrête à sa fermeture)
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
  }
  return null;
}
// (4 déc.) LA PAIRE EST-ELLE DÉJÀ SUR eBAY (en ligne OU programmée), sur N'IMPORTE lequel de ses comptes ?
// La même garde que SON clic (`dejaChezEbay`, api/ebay.js) pour la remise en vente automatique (E4) : chaque compte
// actif relu avec SON jeton sur SON marché, TOUTES les pages d'ActiveList et de ScheduledList. Rend l'ensemble des
// N° présents ; `undefined` = pas su (registre, jeton, marché, page illisible, trop de pages) ⇒ rien ne repart.
const PAGES_ACTIVES_MAX = 10;                                     // (7 déc.) 2 000 annonces en ligne lues au plus
const pagesConteneur = (xml, nom) => {
  const c = new RegExp('<' + nom + '>([\\s\\S]*?)</' + nom + '>').exec(String(xml || ''));
  if (!c) return 0;                                              // conteneur absent : rien dans cette liste
  const n = Number((/<TotalNumberOfPages>(\d+)<\/TotalNumberOfPages>/.exec(c[1]) || [])[1]);
  if (Number.isFinite(n) && n > 0) return n;
  return (c[1].match(/<Item>/g) || []).length >= 200 ? Infinity : 1; // page pleine sans pagination dite : pas su
};
// (1er janv. 2027) Ses annonces en ligne, page après page (200 par page, `max` pages). `null` = pas su ; `complet:false` = la suite
// n'a pas été lue, donc une annonce absente n'est PAS « plus en ligne ». `cherche` : s'arrête dès que ces annonces sont trouvées.
async function lireActives(client, { max = PAGES_ACTIVES_MAX, cherche = null } = {}) {
  const items = []; let total = null, pages = 1;
  for (let p = 1; p <= pages; p++) {
    if (p > max) return { items, total, complet: false };
    const r = await client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
    const l = r && r.ok ? annoncesDe(r.xml, 'ActiveList') : null;
    if (!l) return p === 1 ? null : { items, total, complet: false };
    items.push(...l);
    if (p === 1) {
      pages = pagesConteneur(r.xml, 'ActiveList');
      const t = Number((/<ActiveList>[\s\S]*?<TotalNumberOfEntries>(\d+)<\/TotalNumberOfEntries>/.exec(r.xml || '') || [])[1]); total = Number.isFinite(t) ? t : null;
      if (pages === Infinity) return { items, total, complet: false };
    }
    if (cherche && cherche.every((id) => items.some((a) => a.itemId === id))) return { items, total, complet: p >= pages };
  }
  return { items, total, complet: true };
}
export async function presenceEbay({ comptes, jetonDe, fetcher, mk, pagesMax = 10 }) {
  if (!Array.isArray(comptes) || !comptes.length) return undefined;
  const nums = new Set();
  for (const c of comptes) {
    const at = await jetonDe(c);
    if (!at || !at.ok) { if (c && c.implicite && at && at.reason === 'not-connected') continue; return undefined; }
    const marche = marcheDuCompte(c);
    if (!marche || c.siteInconnu) return undefined;
    const client = clientEbay({ fetcher, token: at.token, marche });
    let pagesA = 1, pagesS = 1;
    for (let p = 1; p <= pagesA || p <= pagesS; p++) {
      if (p > pagesMax) return undefined;                           // plus de pages que lues : pas su
      const pag = `<Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination>`;
      const vA = p <= pagesA, vS = p <= pagesS;
      const r = await client.trading('GetMyeBaySelling', (vA ? `<ActiveList><Include>true</Include>${pag}</ActiveList>` : '') + (vS ? `<ScheduledList><Include>true</Include>${pag}</ScheduledList>` : ''));
      if (!r.ok) return undefined;
      for (const [nom, v] of [['ActiveList', vA], ['ScheduledList', vS]]) {
        if (!v) continue;
        const n = pagesConteneur(r.xml, nom);
        if (n === Infinity) return undefined;
        if (nom === 'ActiveList') pagesA = n; else pagesS = n;
        for (const a of annoncesDe(r.xml, nom) || []) { const num = numDeAnnonce(a, mk); if (num) nums.add(num); }
      }
    }
  }
  return nums;
}
// Le N° que désigne une annonce : son SKU lu chez eBay, traduit par la numérotation 013 (date de mise en ligne).
export function numDeAnnonce(a, mk) {
  const k = numDeSkuRelance(a && a.sku);
  if (!k) return '';
  const t = Date.parse((a && a.debut) || '');
  const n = numeroExterne(k, String(a.itemId || ''), 'ebayAnnonces', Number.isFinite(t) ? t : null, mk);
  return n && NUM_OK.test(n) ? n : '';
}

// ── L'ÉTAT (une ligne par vendeur, un bloc par compte eBay) ─────────────────
// Un compte à visiter : un moteur allumé, OU (E7) un seuil posé par VRM à retirer après l'extinction.
export const aTravail = (c) => !!c && (unAllume(c.reglages) || seuilsARetirer(c));
export function etatNormal(d) {
  const x = obj(d) || {};
  const comptes = {};
  for (const [ref, c] of Object.entries(obj(x.comptes) || {})) {
    const b = obj(c) || {};
    comptes[ref] = { reglages: reglagesCompte(b.reglages), baisses: { ...(obj(b.baisses) || {}) }, offres: { ...(obj(b.offres) || {}) }, vusEligibles: { ...(obj(b.vusEligibles) || {}) },
      paliers: { ...(obj(b.paliers) || {}) }, relances: { ...(obj(b.relances) || {}) }, seuils: { ...(obj(b.seuils) || {}) }, reponses: { ...(obj(b.reponses) || {}) }, sautes: { ...(obj(b.sautes) || {}) }, vve: vveNormal(b.vve), dernier: obj(b.dernier) || null };
  }
  return { v: 1, actif: Object.values(comptes).some(aTravail), comptes, journal: (Array.isArray(x.journal) ? x.journal : []).filter((e) => obj(e)).slice(0, JOURNAL_MAX), ...(x.rev != null ? { rev: x.rev } : {}) };
}
// Le modificateur (rejouable : il ne dépend que de ce qu'il reçoit) : `f(c, noter)` change le bloc du compte, `noter(e)`
// ajoute une ligne au journal (la plus récente d'abord).
export function surCompte(ref, f) {
  return (d) => {
    const e = etatNormal(d);
    const c = e.comptes[ref] || etatNormal({ comptes: { [ref]: {} } }).comptes[ref];
    const ajouts = [];
    const r = f(c, (x) => ajouts.push({ ...x, compte: ref }));
    if (r === false) return undefined;
    e.comptes[ref] = c;
    const { rev, ...sans } = e; void rev;
    return { ...sans, actif: Object.values(e.comptes).some(aTravail), journal: [...ajouts.reverse(), ...e.journal].slice(0, JOURNAL_MAX) };
  };
}

// ── LE PASSAGE D'UN COMPTE ─────────────────────────────────────────────────
// `k` : { client, marche, reglages, planchers, maj, mk, reglesOffre, journalOffres, noterEtat(f), noterOffreJournal(f),
//         maintenant, horloge, finA }. Rend le bilan (des NOMBRES et des raisons, jamais un montant ni un acheteur).
export async function passageCompte(k) {
  const t = k.maintenant;
  const R = reglagesCompte(k.reglages);
  const bilan = { lu: false, gestes: 0, baisse: 0, offres: 0, paliers: 0, relance: 0, seuil: 0, vinted: 0, ia: 0, incertains: 0, refus: 0, raison: null, scope: false };
  if (!aTravail({ reglages: R, seuils: k.etat && k.etat.seuils })) { bilan.raison = 'eteint'; return bilan; }
  const pd = planchersDit(k.planchers, t);
  const tropTard = () => (k.horloge ? k.horloge() : Date.now()) > k.finA;
  // Une note ratée arrête TOUT le compte (on ne fait plus rien qu'on ne pourrait pas noter).
  let arret = false;
  const noter = async (f) => { const w = await k.noterEtat(f); if (w !== true) { arret = true; bilan.raison = 'note'; } return w === true; };
  // Ce qui a été SAUTÉ (et pourquoi) : gardé en mémoire, rangé en UNE écriture à la fin du passage ; une même raison
  // pour une même annonce n'est redite qu'une fois par jour (au plus `SAUTES_MAX` lignes par passage).
  const sautes = [];
  const saute = async (moteur, id, num, raison, plus) => { if (sautes.length < SAUTES_MAX) sautes.push({ moteur, id, num, raison, plancherC: plus && Number.isInteger(plus.plancherC) ? plus.plancherC : undefined }); };
  const fin = async (moteur, id, num, etat, raison, plus) => { if (etat === 'incertain') bilan.incertains++; if (etat === 'refuse') bilan.refus++; if (etat === 'fait') { bilan[moteur]++; } bilan.gestes++; };
  const peut = (moteur) => !arret && !tropTard() && bilan.gestes < GESTES_PASSAGE && (GESTES_MOTEUR[moteur] == null || bilan[moteur] + (bilan['_' + moteur] || 0) < GESTES_MOTEUR[moteur]);
  const tente = (moteur) => { bilan['_' + moteur] = (bilan['_' + moteur] || 0) + 1; };
  // (29 déc., revue eBay) LE TOUR : chaque passage commence plus loin dans la liste (d'un plafond de moteur par heure), pour que
  // les mêmes premières annonces sautées (règle à lui, mini au prix, sous le plancher, frais…) ne prennent plus TOUT le
  // plafond à chaque passage — toutes finissent par être relues. L'ordre change, aucune garde ne change.
  const tour = (liste, pas) => tourner(liste, pas, t);

  // 1. LA LISTE DE SES ANNONCES (en ligne, et les invendues si la remise en vente est allumée).
  const pag = '<Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>1</PageNumber></Pagination>';
  const ls = await k.client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include>${pag}</ActiveList>` + (R.relance.actif ? `<UnsoldList><Include>true</Include><DurationInDays>60</DurationInDays>${pag}</UnsoldList>` : ''));
  if (!ls.ok) { bilan.raison = 'liste-pas-lue'; return bilan; }
  const actives = annoncesDe(ls.xml, 'ActiveList') || [];
  // (7 déc., lot serveur) TOUTES LES PAGES de ses annonces en ligne (200 par page, au plus `PAGES_ACTIVES_MAX`).
  // Avant, seule la page 1 était lue : une annonce passée en page 2 était tenue pour « plus en ligne » et VRM
  // effaçait le seuil qu'il y avait posé (E7) — jamais retiré quand il éteint, jamais remonté quand il remonte
  // son prix mini (eBay acceptait seul sous le nouveau plancher). Liste pas lue en entier ⇒ rien n'est oublié.
  let activesCompletes = true;
  const pagesActives = pagesConteneur(ls.xml, 'ActiveList');
  if (pagesActives === Infinity) activesCompletes = false;
  for (let p = 2; activesCompletes && p <= pagesActives; p++) {
    if (p > PAGES_ACTIVES_MAX || tropTard()) { activesCompletes = false; break; }
    const lp = await k.client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
    const page = lp && lp.ok ? annoncesDe(lp.xml, 'ActiveList') : null;
    if (!page) { activesCompletes = false; break; }
    actives.push(...page);
  }
  const invendues = R.relance.actif ? annoncesDe(ls.xml, 'UnsoldList') : null;
  bilan.lu = true;
  const parId = new Map(actives.map((a) => [a.itemId, a]));
  const devise = k.marche.devise;
  // Relire UNE annonce chez eBay (GetItem) : la vérité au moment du geste.
  const relire = async (id) => { const g = await k.client.trading('GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel>`); return g.ok ? lireItemRelance(g.xml) : null; };
  const identite = (a) => { const num = numDeAnnonce(a, k.mk); return num; };
  // (23 déc.) `prixC` : le prix eBay affiché, la base de SA règle générale sans prix mini (l'achat + 10 % est RETIRÉ).
  const plancherDe = (num, prixC = null) => (pd ? null : plancherEbay(k.planchers, num, k.maj, prixC));
  // LE PRIX DE RÉFÉRENCE de SA règle générale pour CETTE annonce (`ouvrirPrixRef`, ligne synchronisée `vrm_prix_ref`, la même
  // que l'extension) : le plus haut prix vu, jamais redescendu — la baisse, les offres et les contre-offres ont le MÊME plancher.
  const refPrixDe = (a, deja = null) => {
    const p = centimes(a && a.prix);
    if (k.prixRef) return k.prixRef.de('ebay:' + String(a.itemId), Number.isInteger(p) ? p : null, deja);
    return Math.max(Number.isInteger(p) ? p : 0, Number.isInteger(deja) ? deja : 0) || null;
  };
  const refEtat = (id) => { const d = obj(k.etat && k.etat.baisses && k.etat.baisses[id]); return d ? Math.max(Number(d.ref) || 0, Number(d.de) || 0) || null : null; };
  // (24 déc., proposition 212) « NE PAS TOUCHER » : un article qu'il a sorti de tous les automatismes (son N° ou cette annonce).
  // La liste pas lue (`undefined`) ⇒ aucun geste (« pas su » ne vaut pas « personne ») ; absente ⇒ rien de protégé.
  const npt = Object.prototype.hasOwnProperty.call(k, 'nePasToucher') ? k.nePasToucher : null;   // le passage d'un compte la pose toujours
  const protege = (id, num) => (npt === undefined ? 'npt-pas-su' : gaProtege(npt, { numero: num, annonces: [{ site: 'ebay', id }] }) ? 'ne-pas-toucher' : '');

  // 2. E1 — LA BAISSE PAR RÈGLE (la même que Vinted : `baisseDue`).
  if (R.baisse.actif) {
    const regle = regleBaisseDe(regleBaissePour(R), 'ebay');
    // (24 déc., proposition 211) UNE OFFRE (Best Offer) EN ATTENTE ⇒ PAS DE BAISSE : l'acheteur attend la réponse, VRM ne baisse
    // pas le prix sous son nez. Les offres actives sont lues (GetBestOffers, toutes les pages, au plus 5) ; une lecture ratée ou
    // incomplète ⇒ `null` (pas su) ⇒ aucune baisse ce passage-ci (une baisse faite à tort ne se rattrape pas).
    let enOffre = null;
    if (actives.length) {
      const ids = new Set(); let complet = true;
      for (let p = 1; p <= 5; p++) {
        const g = await k.client.trading('GetBestOffers', `<BestOfferStatus>Active</BestOfferStatus><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination>`);
        const root = g && g.ok ? lireXmlEbay(g.xml, 'GetBestOffers') : null;
        if (!root) { complet = false; break; }
        for (const o of offresEbay(root)) if (['Active', 'Pending'].includes(o.status) && !(o.expiresAt && !(Date.parse(o.expiresAt) > t))) ids.add(String(o.itemId));
        const pages = Number(String((root.PaginationResult && root.PaginationResult.TotalNumberOfPages) || '1'));
        if (!(Number.isFinite(pages) && pages > p)) break;
        if (p === 5) complet = false;
      }
      enOffre = complet ? ids : null;
    }
    for (const a of tour(actives, GESTES_MOTEUR.baisse)) {
      if (!peut('baisse')) break;
      const num = identite(a);
      if (!num) { await saute('baisse', a.itemId, '', 'sans-identite'); continue; }
      { const pr = protege(a.itemId, num); if (pr) { await saute('baisse', a.itemId, num, pr); continue; } }
      if (enOffre === null) { await saute('baisse', a.itemId, num, 'offres-pas-sues'); continue; }
      if (enOffre.has(String(a.itemId))) { await saute('baisse', a.itemId, num, 'offre-en-attente'); continue; }
      if (pd) { await saute('baisse', a.itemId, num, 'plancher-' + pd); continue; }
      if (a.devise && a.devise !== devise) continue;
      const prixC = centimes(a.prix);
      const der = obj(k.etat.baisses[a.itemId]);
      // La base de SA règle générale : le plus haut prix vu pour cette annonce (jamais redescendu par les baisses).
      const refC = refPrixDe(a, Math.max(Number(der && der.ref) || 0, Number(der && der.de) || 0) || null);
      const pl = plancherDe(num, refC);
      if (!pl) { await saute('baisse', a.itemId, num, 'sans-plancher'); continue; }
      if (der && der.etat === 'en-cours') {                               // un geste pas fini n'est jamais refait seul
        if (!(t - (Number(der.at) || 0) > EN_COURS_COUPE_MS)) { await saute('baisse', a.itemId, num, 'en-cours'); continue; }
        // Coupé : la vérité chez eBay (GetItem), jamais une nouvelle Revise dans ce passage.
        const lu = await relire(a.itemId);
        const luC = lu && lu.itemId === a.itemId ? centimes(lu.prix) : null;
        const etat = luC != null && luC === der.a ? 'fait' : luC != null && luC === der.de ? 'refuse' : 'incertain';
        const raison = etat === 'fait' ? 'coupee-relue' : etat === 'refuse' ? 'coupee' : luC == null ? 'coupee-pas-relue' : 'coupee-ecart';
        if (!(await noter((c, j) => { c.baisses[a.itemId] = { at: Number(der.at) || t, etat, de: der.de, a: der.a, ref: refC }; j({ at: t, moteur: 'baisse', itemId: a.itemId, num, devise, avantC: der.de, apresC: der.a, plancherC: pl.c, etat, raison }); }))) break;
        continue;
      }
      const depuis = Math.max(Date.parse(a.debut || '') || 0, der ? Number(der.at) || 0 : 0);
      const d = baisseDue({ prixC, depuis, regle, plancher: pl, maintenant: t });
      if (!d.vouluC) continue;
      if (obj(k.reglesOffre && k.reglesOffre[a.itemId]) && (k.reglesOffre[a.itemId].accepte != null || k.reglesOffre[a.itemId].refuse != null)) { await saute('baisse', a.itemId, num, 'regle-offre'); continue; }
      tente('baisse');
      const lu = await relire(a.itemId);
      if (!lu || lu.itemId !== a.itemId) { await saute('baisse', a.itemId, num, 'pas-relue'); continue; }
      if (!/^Active$/i.test(lu.statut) || lu.variantes || (lu.devise && lu.devise !== devise) || numDeSkuRelance(lu.sku) !== numDeSkuRelance(a.sku)) { await saute('baisse', a.itemId, num, 'annonce-changee'); continue; }
      if (centimes(lu.prix) !== prixC) { await saute('baisse', a.itemId, num, 'prix-change'); continue; }
      const g = gardePrixRegle({ prixC: d.vouluC, actuelC: prixC, plancher: pl, mode: 'auto' });
      if (!g.ok || d.vouluC < pl.c) { await saute('baisse', a.itemId, num, 'garde'); continue; }
      if (k.finA - (k.horloge ? k.horloge() : Date.now()) < GESTE_RESERVE_MS) break;   // plus le temps d'un geste entier
      if (!(await noter((c) => { c.baisses[a.itemId] = { at: t, etat: 'en-cours', de: prixC, a: d.vouluC, ref: refC }; }))) break;
      const w = await k.client.trading('ReviseInventoryStatus', `<InventoryStatus><ItemID>${a.itemId}</ItemID><StartPrice>${montantXml(d.vouluC)}</StartPrice></InventoryStatus>`, true);
      let etat, raison = '';
      if (w.ok) { const apres = await relire(a.itemId); etat = apres && centimes(apres.prix) === d.vouluC ? 'fait' : 'incertain'; if (etat === 'incertain') raison = 'pas-relu'; }
      else if (w.refus) { etat = 'refuse'; raison = w.err || 'refus'; }
      else { etat = 'incertain'; raison = 'sans-reponse'; }
      await noter((c, j) => { c.baisses[a.itemId] = { at: t, etat, de: prixC, a: d.vouluC, ref: refC }; j({ at: t, moteur: 'baisse', itemId: a.itemId, num, devise, avantC: prixC, apresC: d.vouluC, plancherC: pl.c, etat, raison }); });
      await fin('baisse', a.itemId, num, etat, raison);
    }
  }

  // 3. E2 — L'OFFRE AUX OBSERVATEURS (une par annonce et par période).
  if (R.offres.actif && !arret && !tropTard()) {
    const ids = []; let complet = true; let chemin = 'find_eligible_items?limit=200';
    for (let p = 0; p < 3 && chemin; p++) {
      const r = await k.client.nego(chemin);
      if (r.status === 204) { chemin = ''; break; }
      if (r.status === 403 || r.status === 401) { bilan.scope = r.status === 403; complet = false; chemin = ''; ids.length = 0; bilan.raison = bilan.raison || (r.status === 403 ? 'scope' : 'jeton'); break; }
      if (!r.ok || !obj(r.data)) { complet = false; chemin = ''; break; }
      for (const e of (Array.isArray(r.data.eligibleItems) ? r.data.eligibleItems : [])) if (e && ID_ANNONCE_EBAY.test(String(e.listingId))) ids.push(String(e.listingId));
      chemin = typeof r.data.next === 'string' && r.data.next.includes('/sell/negotiation/v1/') ? r.data.next.split('/sell/negotiation/v1/')[1] : '';
    }
    if (chemin) complet = false;
    // La 1re fois qu'une annonce est vue éligible : l'heure (« des observateurs depuis N heures »).
    const vus = { ...k.etat.vusEligibles };
    let change = false;
    for (const id of ids) if (!(Number(vus[id]) > 0)) { vus[id] = t; change = true; }
    if (complet) for (const id of Object.keys(vus)) if (!ids.includes(id)) { delete vus[id]; change = true; }
    if (change && !(await noter((c) => { c.vusEligibles = vus; }))) return bilan;
    for (const id of tour(ids, GESTES_MOTEUR.offres)) {
      if (!peut('offres')) break;
      if (t - Number(vus[id]) < R.offres.heures * 3600000) continue;
      const der = obj(k.etat.offres[id]);
      // Coupée (30 min « en-cours ») : partie ou non, on ne le sait pas — « incertaine », la période la borne comme une offre partie.
      if (der && der.etat === 'en-cours' && t - (Number(der.at) || 0) > EN_COURS_COUPE_MS) { if (!(await noter((c) => { c.offres[id] = { ...der, etat: 'incertain' }; }))) break; continue; }
      if (der && (der.etat === 'en-cours' || t - Number(der.at) < R.offres.periode * 864e5)) continue;
      // Son clic (action `offre`) : une offre en cours, ou partie dans la période, bloque aussi.
      if (k.journalOffres === undefined) { await saute('offres', id, '', 'journal-pas-su'); break; }
      const jm = obj(obj(k.journalOffres) && obj(k.journalOffres.items) && k.journalOffres.items[id]);
      if (offreEnCours(k.journalOffres, id, t) || (jm && t - Date.parse(String(jm.at || '')) < R.offres.periode * 864e5)) continue;
      const a = parId.get(id);
      if (!a) continue;
      const num = identite(a);
      if (!num) { await saute('offres', id, '', 'sans-identite'); continue; }
      { const pr = protege(id, num); if (pr) { await saute('offres', id, num, pr); continue; } }
      if (pd) { await saute('offres', id, num, 'plancher-' + pd); continue; }
      const pl = plancherDe(num, refPrixDe(a, refEtat(a.itemId)));
      if (!pl) { await saute('offres', id, num, 'sans-plancher'); continue; }
      tente('offres');
      const lu = await relire(id);
      const jg = jugerOffre(lu, { listingId: id, prixVu: a.prix, remise: R.offres.pct }, { devise });
      if (!jg.ok) { await saute('offres', id, num, jg.body.reason || 'refus'); continue; }
      if (jg.offreCents < pl.c) { await saute('offres', id, num, 'sous-plancher'); continue; }
      if (!(await noter((c) => { c.offres[id] = { at: t, etat: 'en-cours', pct: R.offres.pct, offreC: jg.offreCents }; }))) break;
      // (22 déc., lot ebay-poli) Le MESSAGE de l'offre, dans le ton du vendeur (`ia` allumée seulement) : aucun montant —
      // eBay affiche lui-même le prix remisé, celui de la RÈGLE (déjà ≥ plancher ci-dessus).
      const msgOffre = R.ia.actif ? messageOffreObservateurs({ langue: (k.marche && k.marche.langue) || 'fr', profil: R.ia.profil, dureeHeures: 48 }) : '';
      const r = await k.client.nego('send_offer_to_interested_buyers', { method: 'POST', corps: { allowCounterOffer: false, offerDuration: { unit: 'DAY', value: 2 }, offeredItems: [{ listingId: id, discountPercentage: String(R.offres.pct), quantity: 1 }], ...(msgOffre ? { message: msgOffre } : {}) } });
      const etat = r.ok ? 'fait' : r.coupe || r.status >= 500 ? 'incertain' : 'refuse';
      const n = r.ok && obj(r.data) && Array.isArray(r.data.offers) ? r.data.offers.length : null;
      await noter((c, j) => { c.offres[id] = { at: t, etat, pct: R.offres.pct, offreC: jg.offreCents }; j({ at: t, moteur: 'offres', itemId: id, num, devise, avantC: jg.prixCents, apresC: jg.offreCents, plancherC: pl.c, pct: R.offres.pct, n, etat, raison: etat === 'refuse' ? 'ebay' : etat === 'incertain' ? 'sans-reponse' : '' }); });
      if (etat !== 'refuse') await k.noterOffreJournal(noterOffre({ listingId: id, at: new Date(t).toISOString(), remise: R.offres.pct, prixCents: jg.prixCents, offreCents: jg.offreCents, envoyees: n, etat: etat === 'fait' ? 'envoyee' : 'incertaine' }));
      await fin('offres', id, num, etat);
    }
  }

  // 4. E3 — LA CONTRE-OFFRE PAR PALIERS (la règle `palierSuivant`, Action « Counter » seulement).
  if (R.paliers.actif && !arret && !tropTard()) {
    const g = await k.client.trading('GetBestOffers', `<BestOfferStatus>Active</BestOfferStatus><Pagination><EntriesPerPage>50</EntriesPerPage><PageNumber>1</PageNumber></Pagination>`);
    const root = g.ok ? lireXmlEbay(g.xml, 'GetBestOffers') : null;
    const offres = root ? offresEbay(root) : [];
    const reg = reglagesPaliersPour(R);
    for (const o of offres) {
      if (!peut('paliers')) break;
      if (!['Active', 'Pending'].includes(o.status)) continue;
      if (o.expiresAt && !(Date.parse(o.expiresAt) > t)) continue;
      const a = parId.get(o.itemId);
      if (!a) continue;
      const num = identite(a);
      if (!num) { await saute('paliers', o.itemId, '', 'sans-identite'); continue; }
      { const pr = protege(o.itemId, num); if (pr) { await saute('paliers', o.itemId, num, pr); continue; } }
      if (pd) { await saute('paliers', o.itemId, num, 'plancher-' + pd); continue; }
      const pl = plancherDe(num, refPrixDe(a, refEtat(a.itemId)));
      if (!pl) { await saute('paliers', o.itemId, num, 'sans-plancher'); continue; }
      if (o.currency !== devise || (a.devise && a.devise !== devise)) continue;
      const prixC = centimes(a.prix), offreC = centimes(o.price);
      if (prixC == null || offreC == null || !(Number.isInteger(o.quantity) && o.quantity >= 1)) continue;
      // (28 nov., lot ebay-crm, C6) Un acheteur de SA liste d'exclusion ne reçoit aucune contre-offre automatique ;
      // la liste pas lue (`null`) ⇒ rien (pas su ≠ personne).
      if (k.exclus === null || k.exclus === undefined) { await saute('paliers', o.itemId, num, 'exclusion-pas-sue'); continue; }
      if (k.exclus.has(cleAcheteur(o.buyer))) { await saute('paliers', o.itemId, num, 'exclu'); continue; }
      const cle = o.itemId + '|' + String(o.buyer || '').slice(0, 64);
      const neg = obj(k.etat.paliers[cle]) || { joues: [], offres: [] };
      // Coupée (30 min « en-cours ») : « incertaine » — CETTE offre reste répondue (son id est noté), la suivante de l'acheteur reprend.
      if (neg.etat === 'en-cours' && t - (Number(neg.at) || 0) > EN_COURS_COUPE_MS) { if (!(await noter((c) => { c.paliers[cle] = { ...neg, etat: 'incertain' }; }))) break; continue; }
      if ((neg.offres || []).includes(o.id) || neg.etat === 'en-cours') continue;   // déjà répondu à CETTE offre
      const r = palierSuivant({ prix: prixC / 100, mini: pl.c / 100, achat: null, offre: offreC / 100, joues: neg.joues || [], reglages: reg });
      // Rien à proposer, ou « accepter » : VRM n'accepte jamais (c'est eBay, à SON seuil) — on laisse l'offre à son toucher.
      if (!r || r.accepter) continue;
      const contreC = Math.round(Number(r.prix) * 100);
      if (!(contreC >= pl.c) || !(contreC > offreC) || !(contreC < prixC)) continue;
      tente('paliers');
      const joues = [...(neg.joues || []), r.i];
      const ids = [...(neg.offres || []), o.id].slice(-12);
      if (!(await noter((c) => { c.paliers[cle] = { joues, offres: ids, at: t, etat: 'en-cours' }; }))) break;
      // (22 déc., lot ebay-poli) La phrase du vendeur (`SellerResponse`, 250 car.) : SEUL le montant de la contre-offre, ≥ plancher.
      const phrase = R.ia.actif ? phraseContreOffre({ contreC, plancherC: pl.c, finale: !!r.finale, langue: (k.marche && k.marche.langue) || 'fr', profil: R.ia.profil, devise }) : '';   // (24 déc., point 26) la devise de l'offre
      const w = await contreOffrePalier(k.client, { itemId: o.itemId, offreId: o.id, devise, contreC, quantite: o.quantity, phrase });
      const etat = w.ok ? 'fait' : w.refus ? 'refuse' : 'incertain';
      await noter((c, j) => { c.paliers[cle] = { joues, offres: ids, at: t, etat }; j({ at: t, moteur: 'paliers', itemId: o.itemId, num, devise, avantC: offreC, apresC: contreC, plancherC: pl.c, palier: r.i + 1, finale: !!r.finale, etat, raison: etat === 'refuse' ? (w.err || 'refus') : etat === 'incertain' ? 'sans-reponse' : '' }); });
      await fin('paliers', o.itemId, num, etat);
    }
  }

  // 4 bis. (22 déc., lot ebay-poli) L'IA — LES RÉPONSES AUX QUESTIONS DES ACHETEURS (AskSellerQuestion, sans réponse).
  // Règles sûres (src/ebay/iaEbay.js) ou le moteur commun s'il est branché (`k.ia`) ; un litige, une conversation
  // suspecte, une mesure, un prix, une question inconnue ⇒ AUCUNE réponse : notée « à toi » au journal, une fois.
  if (R.ia.actif && !arret && !tropTard()) {
    const d0 = new Date(t - IA_FENETRE_MS).toISOString(), d1 = new Date(t).toISOString();
    const g = await k.client.trading('GetMemberMessages', `<MailMessageType>AskSellerQuestion</MailMessageType><MessageStatus>Unanswered</MessageStatus><StartCreationTime>${d0}</StartCreationTime><EndCreationTime>${d1}</EndCreationTime><Pagination><EntriesPerPage>25</EntriesPerPage><PageNumber>1</PageNumber></Pagination>`);
    const root = g.ok ? lireXmlEbay(g.xml, 'GetMemberMessages') : null;
    if (!root) await saute('ia', '', '', 'messages-pas-lus');
    const msgs = root ? messagesEbay(root).filter((m) => m.id && ID_ANNONCE_EBAY.test(String(m.itemId)) && !(m.responses && m.responses.length)) : [];
    const langue = (k.marche && k.marche.langue) || 'fr';
    for (const m of msgs) {
      if (!peut('ia')) break;
      const deja = obj(k.etat.reponses[m.id]);
      if (deja) continue;                                    // une réponse (ou un « à toi ») par message, jamais deux
      const a = parId.get(m.itemId);
      const num = a ? identite(a) : '';
      const aJulien = async (raison) => noter((c, j) => { c.reponses[m.id] = { at: t, etat: 'vendeur', raison }; j({ at: t, moteur: 'ia', itemId: m.itemId, num, etat: 'vendeur', raison }); });
      if (k.exclus === null || k.exclus === undefined) { await saute('ia', m.itemId, num, 'exclusion-pas-sue'); break; }
      if (k.exclus.has(cleAcheteur(m.sender))) { if (!(await aJulien('exclu'))) break; continue; }
      if (!a) { if (!(await aJulien('annonce-pas-en-ligne'))) break; continue; }
      tente('ia');
      const gi = await k.client.trading('GetItem', `<ItemID>${m.itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
      if (!gi.ok) { await saute('ia', m.itemId, num, 'annonce-pas-relue'); continue; }
      const fiche = { ...ficheDeItemXml(gi.xml), enLigne: true };
      const dec = await decisionMessageEbay({ texte: m.body, fiche, langue, profil: R.ia.profil, ia: typeof k.ia === 'function' ? k.ia : null });
      if (dec.action !== 'repondre') { if (!(await aJulien(dec.raison))) break; continue; }
      if (!(await noter((c) => { c.reponses[m.id] = { at: t, etat: 'en-cours' }; }))) break;
      const w = await k.client.trading('AddMemberMessageRTQ', `<ItemID>${m.itemId}</ItemID><MemberMessage><ParentMessageID>${xmlTexte(m.id)}</ParentMessageID><Body>${xmlTexte(dec.texte)}</Body><DisplayToPublic>false</DisplayToPublic><EmailCopyToSender>true</EmailCopyToSender></MemberMessage>`, true);
      const etat = w.ok ? 'fait' : w.refus ? 'refuse' : 'incertain';
      await noter((c, j) => { c.reponses[m.id] = { at: t, etat, type: dec.type, par: dec.par }; j({ at: t, moteur: 'ia', itemId: m.itemId, num, etat, type: dec.type, raison: etat === 'refuse' ? (w.err || 'refus') : etat === 'incertain' ? 'sans-reponse' : '' }); });
      await fin('ia', m.itemId, num, etat);
    }
  }

  // 5. E4 — LA REMISE EN VENTE DES INVENDUS (RelistFixedPriceItem : eBay recopie l'annonce, SKU compris).
  if (R.relance.actif && Array.isArray(invendues) && !arret && !tropTard()) {
    const jour = Object.values(k.etat.relances).filter((x) => obj(x) && t - Number(x.at) < 864e5).length;
    let reste = R.relance.parJour - jour;
    const enLigne = new Set(actives.map((a) => identite(a)).filter(Boolean));
    let presEbay = null, ventesSrv = null, lecturesRelance = 0;
    for (const a of tour(invendues, R.relance.parJour)) {
      if (reste <= 0 || arret || tropTard() || bilan.gestes >= GESTES_PASSAGE) break;
      if (obj(k.etat.relances[a.itemId]) || a.relanceeEn) continue;
      const num = identite(a);
      if (!num) { await saute('relance', a.itemId, '', 'sans-identite'); continue; }
      { const pr = protege(a.itemId, num); if (pr) { await saute('relance', a.itemId, num, pr); continue; } }
      const pr = presente(k.planchers, num, t);
      if (pr !== true) { await saute('relance', a.itemId, num, pr === null ? 'presence-pas-sue' : 'pas-prouvee'); continue; }
      if (enLigne.has(num)) { await saute('relance', a.itemId, num, 'deja-en-ligne'); continue; }
      // (4 déc., R7 bug 3) Une vente apprise par le serveur DEPUIS la liste de l'app (ce N°, ou une vente au N° pas sûr) :
      // la liste « en vente ailleurs » est dépassée ⇒ rien ne repart ; registre illisible ⇒ pas su ⇒ rien.
      if (ventesSrv === null) ventesSrv = typeof k.lireVentesServeur === 'function' ? await k.lireVentesServeur() : undefined;
      const vd = venduDepuis(ventesSrv, num, obj(k.planchers) && k.planchers.presentsAt);
      if (vd !== false) { await saute('relance', a.itemId, num, vd === undefined ? 'ventes-pas-sues' : 'vendue-depuis'); continue; }
      // (4 déc.) Toutes les pages, tous ses comptes, les programmées : « pas su » ⇒ rien ne repart.
      if (presEbay === null) presEbay = typeof k.presenceEbay === 'function' ? await k.presenceEbay() : undefined;
      if (!(presEbay instanceof Set)) { await saute('relance', a.itemId, num, 'presence-ebay-pas-sue'); continue; }
      if (presEbay.has(num)) { await saute('relance', a.itemId, num, 'deja-en-ligne'); continue; }
      if (lecturesRelance >= LECTURES_RELANCE) break;   // (29 déc.) les lectures bornées à part : un saut ne mange plus le quota du jour
      lecturesRelance++;
      const g = await k.client.trading('GetItem', `<ItemID>${a.itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
      const lu = g.ok ? lireItemRelance(g.xml) : null;
      const j = jugerRelance(lu, { itemId: a.itemId, numero: num, prixVu: a.prix }, { mk: k.mk, devise });
      if (!j.ok) { await saute('relance', a.itemId, num, j.body.reason || 'refus'); continue; }
      if (R.relance.gratuitSeul) {
        const v = await k.client.trading('VerifyRelistFixedPriceItem', xmlRelance(a.itemId));
        const frais = v.ok ? fraisListing(v.xml) : null;
        if (frais == null) { await saute('relance', a.itemId, num, 'frais-pas-sus'); continue; }
        if (frais > 0) { await saute('relance', a.itemId, num, 'frais'); continue; }
      }
      reste--;
      if (!(await noter((c) => { c.relances[a.itemId] = { at: t, etat: 'en-cours' }; }))) break;
      const w = await k.client.trading('RelistFixedPriceItem', xmlRelance(a.itemId), true);
      const neuf = w.ok ? balise(w.xml, 'ItemID') : '';
      let etat, raison = '';
      if (w.ok && ID_ANNONCE_EBAY.test(neuf)) {
        const l2 = await relire(neuf);
        etat = l2 && l2.itemId === neuf && l2.sku === j.sku && centimes(l2.prix) === centimes(a.prix) && l2.gratuite !== true ? 'fait' : 'incertain';
        if (etat === 'incertain') raison = 'pas-relu';
      } else if (w.refus) { etat = 'refuse'; raison = w.err || 'refus'; }
      else { etat = 'incertain'; raison = 'sans-reponse'; }
      await noter((c, jn) => { c.relances[a.itemId] = { at: t, etat, neuf: neuf || null }; jn({ at: t, moteur: 'relance', itemId: a.itemId, neuf: neuf || null, num, avantC: centimes(a.prix), apresC: centimes(a.prix), sku: j.sku, etat, raison }); });
      await fin('relance', a.itemId, num, etat);
      if (etat !== 'refuse') { enLigne.add(num); if (presEbay instanceof Set) presEbay.add(num); }
    }
  }

  // 6. E7 (4 déc., F1) — LE SEUIL NATIF D'eBAY = SON PRIX MINI (BestOfferAutoAcceptPrice) : c'est eBay qui accepte.
  //    Allumé : posé sur chaque annonce dont le N° a un prix mini ; éteint (ou mini retiré) : celui que VRM a posé est
  //    retiré. Une règle posée par SON clic n'est jamais remplacée. Marqué AVANT, relu APRÈS, comme les autres.
  if (!arret && !tropTard() && (R.seuil.actif || seuilsARetirer({ reglages: R, seuils: k.etat.seuils }))) {
    const seuilsAvant = obj(k.etat.seuils) || {};
    const vus = new Set();
    const lireSeuil = async (id) => {
      const g = await k.client.trading('GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
      if (!g.ok) return null;
      const it = lireItemRelance(g.xml);
      if (!it) return null;
      const item = (/<Item>([\s\S]*)<\/Item>/.exec(String(g.xml)) || [])[1] || '';
      const det = balise(item.replace(/<Variations>[\s\S]*?<\/Variations>/g, ''), 'ListingDetails');
      const mt = (t) => { const v = balise(det, t); if (v === '') return null; const c = centimes(v); return c == null ? NaN : c; };
      const accepteC = mt('BestOfferAutoAcceptPrice'), refuseC = mt('MinimumBestOfferPrice');
      if (Number.isNaN(accepteC) || Number.isNaN(refuseC)) return null;
      return { ...it, prixC: centimes(it.prix), accepteC, refuseC, offresActives: /<BestOfferEnabled>\s*true\s*<\/BestOfferEnabled>/i.test(item) };
    };
    for (const a of tour(actives, GESTES_MOTEUR.seuil)) {
      if (!peut('seuil')) break;
      vus.add(a.itemId);
      const notre = obj(seuilsAvant[a.itemId]);
      // Coupé (30 min « en-cours ») : « incertain » — le passage suivant relit chez eBay le seuil réellement posé (`jugerSeuil`).
      if (notre && notre.etat === 'en-cours' && t - (Number(notre.at) || 0) > EN_COURS_COUPE_MS) { if (!(await noter((c) => { c.seuils[a.itemId] = { ...notre, etat: 'incertain' }; }))) break; continue; }
      if (notre && notre.etat === 'en-cours') continue;                    // un geste pas fini n'est jamais refait seul
      const num = identite(a);
      const nousC = notre && Number.isInteger(notre.c) && ['fait', 'incertain'].includes(notre.etat) ? notre.c : null;
      if (R.seuil.actif && !num) { await saute('seuil', a.itemId, '', 'sans-identite'); continue; }
      if (R.seuil.actif && pd && nousC == null) { await saute('seuil', a.itemId, num, 'plancher-' + pd); continue; }
      if (a.devise && a.devise !== devise) continue;
      const voulu = R.seuil.actif && num && !pd ? seuilMiniEbay(k.planchers, num, k.maj) : (R.seuil.actif && pd ? undefined : null);
      if (voulu === undefined) continue;                                   // planchers pas relus : on ne retire rien non plus
      if (voulu == null && nousC == null) { if (R.seuil.actif) await saute('seuil', a.itemId, num, 'sans-mini'); continue; }
      if (voulu != null && nousC === voulu && notre.etat === 'fait') continue;   // déjà posé par VRM à ce montant
      tente('seuil');
      const lu = await lireSeuil(a.itemId);
      if (!lu || lu.itemId !== a.itemId) { await saute('seuil', a.itemId, num, 'pas-relue'); continue; }
      if (!/^Active$/i.test(lu.statut) || lu.variantes || (lu.devise && lu.devise !== devise) || numDeSkuRelance(lu.sku) !== numDeSkuRelance(a.sku)) { await saute('seuil', a.itemId, num, 'annonce-changee'); continue; }
      const jg = jugerSeuil({ lu, voulu, notre: nousC });
      if (!jg.quoi) {
        if (jg.raison === 'deja' && voulu != null) { if (!(await noter((c) => { c.seuils[a.itemId] = { at: t, etat: 'fait', c: voulu }; }))) break; }
        else if (voulu == null && nousC != null) { if (!(await noter((c) => { delete c.seuils[a.itemId]; }))) break; }   // sa règle à lui désormais : VRM l'oublie
        else if (jg.raison !== 'deja') await saute('seuil', a.itemId, num, jg.raison);
        continue;
      }
      if (!(await noter((c) => { c.seuils[a.itemId] = { at: t, etat: 'en-cours', c: jg.quoi === 'poser' ? voulu : nousC, quoi: jg.quoi }; }))) break;
      const inner = jg.quoi === 'poser'
        ? `<Item><ItemID>${a.itemId}</ItemID>` + (lu.offresActives ? '' : '<BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails>')
          + `<ListingDetails><BestOfferAutoAcceptPrice currencyID="${devise}">${montantXml(voulu)}</BestOfferAutoAcceptPrice></ListingDetails></Item>`
        : `<Item><ItemID>${a.itemId}</ItemID></Item><DeletedField>Item.ListingDetails.BestOfferAutoAcceptPrice</DeletedField>`;
      const w = await k.client.trading('ReviseFixedPriceItem', inner, true);
      let etat, raison = '';
      if (w.ok || !w.refus) {
        const apres = await lireSeuil(a.itemId);
        const tenu = apres && (jg.quoi === 'poser' ? apres.accepteC === voulu : apres.accepteC == null);
        etat = tenu ? 'fait' : 'incertain';
        if (!tenu) raison = w.ok ? 'pas-relu' : 'sans-reponse';
      } else { etat = 'refuse'; raison = w.err || 'refus'; }
      const cNote = jg.quoi === 'poser' ? voulu : nousC;
      await noter((c, j) => {
        if (jg.quoi === 'retirer' && etat === 'fait') delete c.seuils[a.itemId];
        else if (jg.quoi === 'poser' && etat === 'refuse') { if (nousC != null) c.seuils[a.itemId] = { ...notre }; else delete c.seuils[a.itemId]; }
        else c.seuils[a.itemId] = { at: t, etat: etat === 'refuse' ? (notre ? notre.etat : 'fait') : etat, c: cNote, quoi: jg.quoi };
        j({ at: t, moteur: jg.quoi === 'retirer' ? 'seuilretire' : 'seuil', itemId: a.itemId, num, avantC: lu.accepteC, apresC: jg.quoi === 'poser' ? voulu : null, plancherC: voulu, etat, raison: raison || jg.raison });
      });
      await fin('seuil', a.itemId, num, etat, raison);
    }
    // Une annonce qui n'est plus en ligne (vendue, terminée) : VRM oublie son seuil (eBay l'a fermée avec).
    const perdues = Object.keys(seuilsAvant).filter((id) => !vus.has(id) && !parId.has(id) && obj(seuilsAvant[id]) && seuilsAvant[id].etat !== 'en-cours');
    if (activesCompletes && perdues.length && !arret && !tropTard() && bilan.gestes < GESTES_PASSAGE) await noter((c) => { for (const id of perdues) delete c.seuils[id]; });
  }
  // 7. E8 (9 déc., lot vinted-vers-ebay) — CHAQUE NOUVELLE ANNONCE VINTED PUBLIÉE AUSSI SUR eBAY (api/_lib/ebay-vinted-auto.js).
  // (1er janv. 2027, offres) Ce moteur relie DEUX sites : Elite seulement, comme la route qui l'allume. Après une descente, il se tait, dit.
  if (R.vinted.actif && k.deuxSites === false) await saute('vinted', '', '', 'offre');
  else if (R.vinted.actif && !arret && !tropTard()) await etapeVintedVersEbay(k, { R, t, noter, saute, fin, peut, tente, bilan });
  for (const m of ['baisse', 'offres', 'paliers']) delete bilan['_' + m];
  delete bilan._seuil; delete bilan._vinted;
  if (sautes.length && !arret) {
    await noter((c, j) => {
      let n = 0;
      for (const s of Object.keys(c.sautes)) if (!(Number(c.sautes[s]) > t - 7 * 864e5)) delete c.sautes[s];
      for (const x of sautes) { const cle = x.moteur + '|' + x.id + '|' + x.raison; if (Number(c.sautes[cle]) > t - SAUTE_REDIT_MS) continue; c.sautes[cle] = t; n++; j({ at: t, moteur: x.moteur, itemId: x.id, num: x.num, etat: 'saute', raison: x.raison, ...(x.plancherC !== undefined ? { plancherC: x.plancherC } : {}) }); }
      return n ? undefined : false;
    });
    bilan.sautes = sautes.length;
  }
  return bilan;
}
// La contre-offre : Action « Counter » et RIEN d'autre (jamais Accept, jamais Decline — §3), le prix et la quantité
// de l'offre ; aucun champ de livraison. Une fonction à part : `audit-offres-auto.cjs` §5 la lit telle quelle.
// (22 déc., lot ebay-poli) Les FAITS d'une annonce relue (GetItem) pour une réponse : titre, marque, pointure, couleur,
// état, délai d'envoi — ce qu'eBay affiche, rien d'autre (un champ absent = pas su).
export function ficheDeItemXml(xml) {
  const x = String(xml || '');
  const specs = {};
  const re = /<NameValueList>([\s\S]*?)<\/NameValueList>/g; let m;
  while ((m = re.exec(x))) { const n = balise(m[1], 'Name'); const v = balise(m[1], 'Value'); if (n && v && !(n in specs)) specs[n] = v; }
  const pris = (...noms) => { for (const n of noms) if (specs[n]) return specs[n]; return ''; };
  const dt = Number(balise(x, 'DispatchTimeMax'));
  const dec = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return { titre: dec(balise(x, 'Title')), marque: dec(pris('Marque', 'Brand')), taille: dec(pris('Pointure EU', 'Pointure', 'Taille', 'EU Shoe Size', 'UK Shoe Size')),
    couleur: dec(pris('Couleur', 'Colour', 'Color')), etat: dec(balise(x, 'ConditionDisplayName')), delaiJours: Number.isInteger(dt) ? dt : null };
}

export async function contreOffrePalier(client, { itemId, offreId, devise, contreC, quantite, phrase = '' }) {
  if (!ID_ANNONCE_EBAY.test(String(itemId)) || !/^\d{1,24}$/.test(String(offreId)) || !/^[A-Z]{3}$/.test(String(devise)) || !(Number.isInteger(contreC) && contreC >= 100) || !(Number.isInteger(quantite) && quantite >= 1)) return { ok: false, refus: true, err: 'invalide' };
  return client.trading('RespondToBestOffer', `<ItemID>${itemId}</ItemID><BestOfferID>${offreId}</BestOfferID><Action>Counter</Action><CounterOfferPrice currencyID="${devise}">${montantXml(contreC)}</CounterOfferPrice><CounterOfferQuantity>${quantite}</CounterOfferQuantity>` + (phrase ? `<SellerResponse>${xmlTexte(String(phrase).slice(0, 250))}</SellerResponse>` : ''), true);
}
const xmlTexte = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ── CE QUE LE PASSAGE ET LA ROUTE LISENT CHEZ LE VENDEUR ───────────────────
// `lireReglageVendeur` rend le texte d'une clé de `main` (`->>`) : undefined = pas su.
const json = (t) => { if (t === undefined) return undefined; if (!t) return null; try { return JSON.parse(t); } catch (_) { return null; } };
export async function lectureVendeur({ owner, lireReglageVendeur }) {
  const [pl, maj, num] = await Promise.all([lireReglageVendeur(PLANCHERS_CLE, owner), lireReglageVendeur(MAJORATION_CLE, owner), lireReglageVendeur('vrm_numerotation', owner)]);
  const mk = json(num);
  return { planchers: json(pl), majoration: json(maj), mk: mk === undefined ? undefined : (obj(mk) || null) };
}

// Un compte : passer ses moteurs, avec SES réglages et SON jeton. Utilisé par le passage horaire ET par « Lancer
// maintenant » (son clic). `deps` : { owner, compte, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken,
// fetcher, maintenant, horloge, finA, suffixe }.
export async function passerUnCompte(deps) {
  const r = await passerUnCompteBrut(deps);
  // Pourquoi rien n'a tourné (jeton, marché, devise, numérotation) : dit sur la page, au « dernier passage ».
  if (r.raison && !['eteint', 'etat-pas-su'].includes(r.raison) && !('lu' in r)) {
    await deps.modifierDonnee(ID_AUTO, deps.owner, surCompte(r.ref, (x) => { x.dernier = { at: deps.maintenant || Date.now(), lu: false, gestes: 0, raison: r.raison }; })).catch(() => null);
  }
  return r;
}
async function passerUnCompteBrut(deps) {
  const { owner, compte, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, fetcher, maintenant = Date.now(), horloge = () => Date.now() } = deps;
  const ref = refDe(compte), suffixe = deps.suffixe != null ? deps.suffixe : (compte && compte.suffixe) || '';
  const etatBrut = await lireDonnee(ID_AUTO, owner);
  if (etatBrut === undefined) return { ref, raison: 'etat-pas-su' };
  const etat = etatNormal(etatBrut);
  const c = etat.comptes[ref];
  if (!c || !aTravail(c)) return { ref, raison: 'eteint' };
  const marche = marcheDuCompte(compte);
  if (!marche || compte.siteInconnu) return { ref, raison: 'marche' };
  // L'argent de VRM est en euros (le plancher aussi) : un compte en livres ou en dollars n'est jamais touché seul.
  if (marche.devise !== 'EUR') return { ref, raison: 'devise' };
  const lv = await lectureVendeur({ owner, lireReglageVendeur });
  if (lv.mk === undefined) return { ref, raison: 'numerotation-pas-sue' };
  const at = await accessToken(owner, suffixe);
  if (!at || !at.ok) return { ref, raison: (at && at.reason) || 'jeton' };
  const [reglesOffre, journalOffres] = await Promise.all([lireDonnee('ebay_offres' + suffixe, owner), lireDonnee(JOURNAL_OFFRES + suffixe, owner)]);
  const client = clientEbay({ fetcher, token: at.token, marche });
  // (28 nov., lot ebay-crm) La liste d'exclusion du vendeur : `undefined` (pas su) ⇒ `null`, absente ⇒ vide.
  const exclusLu = (reglagesCompte(c.reglages).paliers.actif || reglagesCompte(c.reglages).ia.actif) ? await lireDonnee('vrm_crm_exclus', owner) : null;
  let courant = c;
  const noterEtat = async (f) => {
    let apres = null;
    const w = await modifierDonnee(ID_AUTO, owner, (d) => { const x = surCompte(ref, f)(d); apres = x === undefined ? etatNormal(d).comptes[ref] : etatNormal(x).comptes[ref]; return x; });
    if (w === true && apres) { courant = apres; k.etat = courant; }
    return w;
  };
  const k = { ref, client, marche, reglages: c.reglages, planchers: lv.planchers, maj: majorationDe(lv.majoration, ref), choixPrix: choixPrixEbay(lv.majoration, ref), mk: lv.mk, reglesOffre: obj(reglesOffre) && obj(reglesOffre.items) ? reglesOffre.items : {},
    journalOffres, exclus: exclusLu === undefined ? null : exclusDuSite(exclusLu, 'ebay'), etat: courant, noterEtat, noterOffreJournal: (f) => modifierDonnee(JOURNAL_OFFRES + suffixe, owner, f), maintenant, horloge, finA: deps.finA || (horloge() + TEMPS_COMPTE_MS),
    // (4 déc.) E4 : la paire déjà sur eBay, TOUS ses comptes (sans registre lisible ⇒ pas su ⇒ aucune remise en vente).
    // (4 déc., R7 bug 3) Les ventes apprises par e-mail (api/_lib/ventes-serveur.js) : `undefined` pas su.
    lireVentesServeur: async () => { try { return await lireDonnee(ID_VENTES_SERVEUR, owner); } catch (_) { return undefined; } },
    // (22 déc., lot ebay-poli) LE BRANCHEMENT de l'IA en ligne (branche claude/ia-reponses-22dec, `api/_lib/ia-en-ligne.js`) :
    // `deps.ia(owner, demande)` rend un texte, ou rien. Absent (aujourd'hui) ⇒ les règles sûres de src/ebay/iaEbay.js seules.
    ia: typeof deps.ia === 'function' ? (o) => deps.ia(owner, o) : null,
    iaCategorie: typeof deps.iaCategorie === 'function' ? (o) => deps.iaCategorie(owner, o) : null,
    fetcher: deps.fetcher,
    // (9 déc., E8) Les annonces Vinted de CE vendeur (dressings, fiches) et l'état du moteur sur ses AUTRES comptes eBay.
    lireVinted: reglagesCompte(c.reglages).vinted.actif && typeof deps.lireProjection === 'function' ? () => lectureVinted((ch) => deps.lireProjection(owner, ch), maintenant) : undefined,
    vvesAutres: Object.entries(etat.comptes).filter(([r]) => r !== ref).map(([, x]) => x.vve), compte, uuid: () => randomUUID().replace(/-/g, ''),
    presenceEbay: typeof deps.lireComptes === 'function' && typeof deps.comptesActifs === 'function' ? async () => {
      const reg = await deps.lireComptes(owner);
      if (reg === undefined) return undefined;
      return presenceEbay({ comptes: deps.comptesActifs(reg), jetonDe: (c) => ((c && c.suffixe || '') === suffixe ? at : accessToken(owner, c.suffixe || '')), fetcher, mk: lv.mk });
    } : undefined };
  // (24 déc., proposition 212) « Ne pas toucher » : le TEXTE de `main->>vrm_ne_pas_toucher` (undefined = pas su ⇒ aucun geste).
  { const tx = await lireReglageVendeur(NE_PAS_TOUCHER_CLE, owner).catch(() => undefined); if (tx === undefined) k.nePasToucher = undefined; else if (!tx) k.nePasToucher = null; else { try { k.nePasToucher = JSON.parse(tx); } catch (_) { k.nePasToucher = undefined; } } }
  k.deuxSites = reglagesCompte(c.reglages).vinted.actif ? await (deps.deuxSites || deuxSitesOuverts)(owner).catch(() => true) : true;
  k.prixRef = await ouvrirPrixRef({ lireDonnee, modifierDonnee, owner });
  const bilan = await passageCompte(k);
  await k.prixRef.fermer();
  await modifierDonnee(ID_AUTO, owner, surCompte(ref, (x) => { x.dernier = { at: maintenant, ...bilan }; })).catch(() => null);
  return { ref, ...bilan };
}

// ── LE PASSAGE HORAIRE (api/ship-reminders.js?moment=ebayauto) ──────────────
// Seules les lignes dont un moteur est allumé (`data->>actif=eq.true`). La réponse ne porte que des NOMBRES.
export async function passageAutomatismesEbay({ lire, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, lireComptes, comptesActifs, lireProjection, acces = async () => true,
  fetcher = (...a) => fetchAvecDelai(...a), maintenant = Date.now(), budgetMs = 100000, exclus = [], horloge = () => Date.now(), notifierGestes = null } = {}) {
  const debut = horloge();
  const rows = await lire(`app_data?id=eq.${ID_AUTO}&data->>actif=eq.true&select=owner`);
  if (!Array.isArray(rows)) return { fait: false, raison: 'pas-su' };
  // (5 déc., chantier « milliers de vendeurs ») L'ordre TOURNE à chaque passage : jamais les mêmes vendeurs
  // en dernier, coupés par le budget à chaque fois (api/_lib/cron-lots.js, `ordreDuJour`).
  const vendeurs = ordreDuJour(rows.map((r) => r && r.owner).filter((o) => typeof o === 'string' && !exclus.includes(o)), 'ebayauto|' + creneauPassage(maintenant, 3600000));
  const b = { fait: true, vendeurs: vendeurs.length, traites: 0, comptes: 0, gestes: 0, baisse: 0, offres: 0, paliers: 0, relance: 0, seuil: 0, vinted: 0, incertains: 0, refus: 0, echecs: 0, enPause: 0, budgetAtteint: false };
  b.appels = 0; b.plafonnes = 0;
  for (const owner of vendeurs) {
    if (horloge() - debut > budgetMs) { b.budgetAtteint = true; break; }
    let ouvert; try { ouvert = await acces(owner); } catch (_) { b.echecs++; continue; }   // pas su ⇒ rien pour lui, les autres passent
    if (ouvert === false) continue;
    // (22 déc., bilan-vacances) Mode vacances / « Tout arrêter » (src/pauseVacances.js) : en pause ⇒ rien ; pas su ⇒ rien non
    // plus ce passage-ci (« pas su » ne vaut pas « en marche »). « Lancer maintenant » (SON clic) ne passe pas par là.
    // (1er janv. 2027) Un arrêt posé depuis l'EXTENSION (`ta` de sa ligne) ou Rythme des comptes arrête aussi eBay : le même état que l'app.
    let pause = null;
    try {
      const [discretion, securite, navs] = await Promise.all([lireReglageVendeur(CLE_PAUSE, owner), lireReglageVendeur('vrm_securite_comptes', owner),
        lire(`app_data?owner=eq.${encodeURIComponent(owner)}&id=like.actions_compte_*&data->ta->>at=not.is.null&select=id,ta:data->ta`)]);
      pause = arretServeur({ discretion, securite, rows: navs });
    } catch (_) { pause = null; }
    if (pause !== false) { if (pause === true) b.enPause++; else b.echecs++; continue; }
    // (22 déc., ebay-poli) Le passage de CE vendeur a SON compteur d'appels eBay (api/_lib/ebay-appels.js) : au-delà, ses
    // appels ne partent plus (429 rédigé par VRM) — les autres vendeurs gardent le quota commun.
    // (31 déc.) Un vendeur en erreur est compté, les suivants passent quand même (comme `passagePrevuesEbay`).
    const fin = await avecAppelsEbay(owner, async () => { try { await passerVendeurAuto(owner); } catch (_) { b.echecs++; } return bilanAppels(); });
    if (fin) { b.appels += fin.appels; if (fin.refus) b.plafonnes++; }
  }
  return b;
  async function passerVendeurAuto(owner) {
    const reg = await lireComptes(owner);
    if (reg === undefined) { b.echecs++; return; }
    b.traites++;
    for (const compte of comptesActifs(reg)) {
      if (horloge() - debut > budgetMs) { b.budgetAtteint = true; break; }
      const r = await passerUnCompte({ owner, compte, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, lireComptes, comptesActifs, lireProjection, fetcher, maintenant, horloge, finA: Math.min(debut + budgetMs, horloge() + TEMPS_COMPTE_MS) });
      if (r.raison === 'eteint') continue;
      b.comptes++;
      for (const n of ['gestes', 'baisse', 'offres', 'paliers', 'relance', 'seuil', 'vinted', 'incertains', 'refus']) b[n] += Number(r[n]) || 0;
      if (r.raison && !['eteint'].includes(r.raison) && !r.lu) b.echecs++;
    }
    // (23 déc., ext. 5.791) Ce que le moteur a fait SEUL pour CE vendeur (offre aux observateurs, contre-offre, baisse) : UNE
    // notification, chaque geste une fois (api/_lib/gestes-auto-notif.js `notifierGestesEbay`, registre `vrm_auto_dit`).
    if (notifierGestes) { try { const e = await lireDonnee(ID_AUTO, owner); if (e) await notifierGestes(owner, etatNormal(e).journal); } catch (_) {} }
  }
}

// ── LA ROUTE (api/ebay.js) ─────────────────────────────────────────────────
// `d` : { lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, fetcher, marche: () => marché courant,
//         reviser(b, ctx), terminer(b, ctx) } — `reviser` est `handleRevise` (prix vu, garde, règle d'offre),
//         `terminer` la fin d'annonce de SON clic : la modification en masse passe par les MÊMES chemins.
export function creerAutomatismesEbay(d) {
  const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
  const etatDe = async (owner) => { const e = await d.lireDonnee(ID_AUTO, owner); return e === undefined ? undefined : etatNormal(e); };
  const clientDe = async (ctx) => { const at = await d.accessToken(ctx.owner, ctx.compte.suffixe || ''); return at && at.ok ? { client: clientEbay({ fetcher: d.fetcher, token: at.token, marche: d.marche() }) } : { ko: at || {} }; };
  const vue = (e, ref) => {
    const c = e.comptes[ref];
    return { reglages: reglagesCompte(c && c.reglages), dernier: (c && c.dernier) || null, journal: e.journal.filter((x) => x.compte === ref).slice(0, 80),
      questionsVinted: questionsDites(c && c.vve) };   // (1er janv. 2027) ce qui attend SA réponse
  };

  // LIRE : les réglages de CE compte, son journal, la fraîcheur du plancher, et ses annonces en ligne (avec leur N°
  // et leur plancher) pour la modification en masse.
  async function lire(b, ctx) {
    const ref = refDe(ctx.compte);
    const e = await etatDe(ctx.owner);
    if (e === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes automatisations eBay — rien n\'a changé. Réessaie dans un moment.');
    const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
    const pd = lv.planchers === undefined ? 'pas-su' : planchersDit(lv.planchers);
    const maj = majorationDe(lv.majoration, ref);
    const enEuros = d.marche().devise === 'EUR';
    let annonces = null, raisonAnnonces = null, annoncesTotal = null;
    // (29 déc., revue eBay) la lecture Vinted part EN MÊME TEMPS que celle d'eBay (elles ne dépendent pas l'une de l'autre).
    const luVinted = b.sources === true && typeof d.lireProjection === 'function' ? lectureVinted((ch) => d.lireProjection(ctx.owner, ch), Date.now()).catch(() => undefined) : null;
    if (b.annonces === true) {
      const c = await clientDe(ctx);
      if (!c.client) raisonAnnonces = c.ko.reason || 'jeton';
      else {
        const ls = await lireActives(c.client, { max: 5 }), l = ls && ls.items;
        if (!l) raisonAnnonces = 'pas-lu';
        else { annoncesTotal = ls.total;   // (29 déc.) 5 pages au plus (1 000) : le total dit, jamais une liste partielle présentée comme complète
          const pr = await ouvrirPrixRef({ lireDonnee: d.lireDonnee, owner: ctx.owner }); annonces = l.map((a) => { const num = lv.mk === undefined ? '' : numDeAnnonce(a, lv.mk); const pl = num && !pd && enEuros ? plancherEbay(lv.planchers, num, maj, pr.de('ebay:' + String(a.itemId), centimes(a.prix))) : null;
          return { itemId: a.itemId, titre: a.titre, prixC: centimes(a.prix), devise: a.devise || '', num, plancherC: pl ? pl.c : null, observateurs: a.observateurs, photo: a.photo, debut: a.debut, url: lienAnnonce(d.marche(), a.itemId) }; }); }
      }
    }
    // (22 déc. soir) LES COMPTES SOURCES : la liste de ses comptes Vinted (uid, pseudo, lu) et, sur demande, l'APERÇU du stock
    // d'un compte (« Mettre aussi les N articles déjà en ligne ? » : prêts / à compléter / déjà sur eBay). Lecture seule.
    let sourcesVinted = null;
    if (b.sources === true && typeof d.lireProjection === 'function') {
      const lu = await luVinted;
      if (lu) {
        const caches = new Set(lu.masques);
        const parNum = new Map();
        for (const { uid, res } of lu.comptes) { if (caches.has(String(uid)) || !res) continue; for (const it of [...(res.enLigne || []), ...(res.aConfirmer || [])]) { const n = cleNumVve(lu.fiches[String(it && it.id)] && lu.fiches[String(it.id)].numero); if (n) parNum.set(n, (parNum.get(n) || 0) + 1); } }
        let pres = null;
        const uidApercu = b.apercu != null ? String(b.apercu) : '';
        if (uidApercu && typeof d.lireComptes === 'function' && typeof d.comptesActifs === 'function') {
          const reg = await d.lireComptes(ctx.owner);
          pres = reg === undefined ? undefined : await presenceEbay({ comptes: d.comptesActifs(reg), jetonDe: (c) => d.accessToken(ctx.owner, (c && c.suffixe) || ''), fetcher: d.fetcher, mk: lv.mk });
        }
        const vves = Object.values(e.comptes).map((x) => x && x.vve);
        sourcesVinted = lu.comptes.filter((c) => !caches.has(String(c.uid))).map(({ uid, res }) => ({ uid: String(uid), enLigne: res && Array.isArray(res.enLigne) ? res.enLigne.length : null, lu: res && Number(res.lu) ? Number(res.lu) : null,
          ...(uidApercu === String(uid) ? { apercu: pres instanceof Set ? apercuStockVve({ res, fiches: lu.fiches, presEbay: pres, vves, parNum }) : null } : {}),
          ailleurs: Object.entries(e.comptes).filter(([r2, c2]) => r2 !== ref && c2 && reglagesCompte(c2.reglages).vinted.sources[String(uid)]).map(([r2]) => r2)[0] || null }));
      }
    }
    return { status: 200, body: { ok: true, ...vue(e, ref), ...(b.sources === true ? { sourcesVinted } : {}), planchers: { etat: pd || 'ok', at: lv.planchers && Number(lv.planchers.at) ? Number(lv.planchers.at) : null, n: lv.planchers && obj(lv.planchers.parNum) ? Object.keys(lv.planchers.parNum).length : 0 }, majoration: maj, enEuros, annonces, annoncesTotal, raisonAnnonces } };
  }

  // RÉGLER : SON geste. Allumer un moteur exige `confirme: true` (vérifié ICI, pas seulement à l'écran).
  async function regler(b, ctx) {
    const ref = refDe(ctx.compte);
    if (!obj(b.reglages)) return refus(400, 'reglages', 'Réglages illisibles — rien n\'a changé.');
    const e = await etatDe(ctx.owner);
    if (e === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes automatisations eBay — rien n\'a changé.');
    // ⚠️ (29 déc., revue) Le calcul se refait SUR LE DOCUMENT RELU dans le compare-et-échange : deux gestes rapprochés (éteindre la
    // baisse, puis « 48 h ») ne se réécrasent plus — avant, le second réécrivait son `apres` calculé sur l'ancienne lecture.
    const tN = Date.now();
    const calculer = (avant) => {
      const apres = avecReglages(avant, b.reglages);
      const neufs = allumes(avant, apres);
      if (neufs.length && b.confirme !== true) return { refus: refus(400, 'confirmation', 'Confirme pour allumer cette automatisation — rien n\'a changé.', { allumes: neufs }) };
      // (9 déc., E8) Allumé : l'heure de l'allumage est posée ICI (seules les annonces Vinted mises en ligne après comptent)
      // et la photographie des annonces déjà là est refaite au prochain passage. Ce qui a déjà été tenté reste noté.
      const allumeVinted = neufs.includes('vinted');
      if (allumeVinted) apres.vinted = { ...apres.vinted, depuis: Date.now() };
      // (22 déc. soir) LES COMPTES SOURCES. Allumer un compte = SA confirmation ; son heure est posée ICI (seules ses annonces
      // mises en ligne après sont « nouvelles ») et il est re-photographié au prochain passage. Un compte Vinted ne publie que
      // vers UN compte eBay : allumé ici, il est éteint sur ses autres comptes eBay (même écriture).
      // `b.stock` (un uid) : « Mettre aussi ses articles déjà en ligne » — SA confirmation, sur un compte ALLUMÉ seulement.
      const srcNeufs = sourcesAllumees(avant, apres);
      if (srcNeufs.length && b.confirme !== true) return { refus: refus(400, 'confirmation', 'Confirme pour mettre les articles de ce compte sur eBay — rien n\'a changé.', { sources: srcNeufs }) };
      const stockUid = b.stock != null ? String(b.stock) : '';
      if (stockUid && (!/^\d{1,15}$/.test(stockUid) || !apres.vinted.sources[stockUid])) return { refus: refus(400, 'stock', 'Allume d\'abord ce compte — rien n\'a changé.') };
      if (stockUid && b.confirme !== true) return { refus: refus(400, 'confirmation', 'Confirme pour mettre aussi les articles déjà en ligne — rien n\'a été envoyé.') };
      const sd = { ...apres.vinted.sourcesDepuis }; for (const u of srcNeufs) sd[u] = tN;
      const st = { ...apres.vinted.stock }; for (const u of Object.keys(st)) if (!apres.vinted.sources[u]) delete st[u];
      if (stockUid) st[stockUid] = tN;
      apres.vinted = { ...apres.vinted, sourcesDepuis: sd, stock: st };
      if (Object.keys(apres.vinted.sources).length && !apres.vinted.actif) { apres.vinted.actif = true; if (!apres.vinted.depuis) apres.vinted.depuis = tN; }
      if (!Object.keys(apres.vinted.sources).length && avant.vinted && Object.keys((avant.vinted.sources) || {}).length) apres.vinted.actif = false;
      return { avant, apres, neufs, allumeVinted, srcNeufs, stockUid };
    };
    const avant0 = e.comptes[ref] ? e.comptes[ref].reglages : reglagesCompte(null);
    const k0 = calculer(avant0);
    if (k0.refus) return k0.refus;
    let k = k0, refusTardif = null;
    const w = await d.modifierDonnee(ID_AUTO, ctx.owner, (doc) => {
      refusTardif = null;   // chaque essai du compare-et-échange juge SA relecture
      const x = surCompte(ref, (c, j) => {
        const kr = calculer(reglagesCompte(c.reglages));   // relu : le réglage d'un autre geste arrivé entre-temps est gardé
        if (kr.refus) { refusTardif = kr.refus; return false; }
        k = kr;
        const { avant, apres, neufs, allumeVinted, srcNeufs, stockUid } = kr;
        c.reglages = apres;
        if (allumeVinted) c.vve = { ...vveNormal(c.vve), base: null };
        else if (srcNeufs.length) { const v = vveNormal(c.vve); if (v.base) c.vve = { ...v, base: { ...v.base, uids: v.base.uids.filter((u) => !srcNeufs.includes(u)) } }; }
        j({ at: tN, moteur: 'reglage', etat: 'fait', allumes: neufs, eteints: allumes(apres, avant), ...(srcNeufs.length ? { sources: srcNeufs } : {}), ...(stockUid ? { stock: stockUid } : {}) });
      })(doc);
      if (!x || !k.srcNeufs.length) return x;
      const srcNeufs = k.srcNeufs;
      for (const [r2, c2] of Object.entries(x.comptes || {})) {
        if (r2 === ref || !c2 || !c2.reglages) continue;
        const r = reglagesCompte(c2.reglages), so = { ...r.vinted.sources };
        let ch = false; for (const u of srcNeufs) if (so[u]) { delete so[u]; ch = true; }
        if (ch) x.comptes[r2] = { ...c2, reglages: { ...r, vinted: { ...r.vinted, sources: so, actif: Object.keys(so).length ? r.vinted.actif : false } } };
      }
      return x;
    });
    if (refusTardif) return refusTardif;
    if (w !== true) return refus(503, 'note', 'Je n\'ai pas pu ranger ce réglage — rien n\'a changé. Réessaie dans un moment.');
    return { status: 200, body: { ok: true, reglages: k.apres, allumes: k.neufs } };
  }

  // LANCER MAINTENANT : le même passage que l'heure, sur SON clic, pour CE compte.
  async function lancer(b, ctx) {
    const r = await passerUnCompte({ owner: ctx.owner, compte: ctx.compte, suffixe: ctx.compte.suffixe || '', lireDonnee: d.lireDonnee, modifierDonnee: d.modifierDonnee, lireReglageVendeur: d.lireReglageVendeur, accessToken: d.accessToken, lireComptes: d.lireComptes, comptesActifs: d.comptesActifs, lireProjection: d.lireProjection, fetcher: d.fetcher, maintenant: Date.now(), finA: Date.now() + 40000 });
    return { status: 200, body: { ok: true, bilan: r } };
  }

  // LA MODIFICATION EN MASSE (E6). `op` : 'pct' | 'prix' | 'fin' ; `lignes` : [{ itemId, prixVu }] (ce qu'il a VU).
  // Chaque ligne passe par `reviser` (prix vu relu chez eBay, garde du prix) ou `terminer` ; sous son plancher ⇒ refusée.
  async function masse(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme la modification — rien n\'a été envoyé à eBay.');
    const op = String(b.op || '');
    if (!['pct', 'prix', 'fin'].includes(op)) return refus(400, 'op', 'Modification inconnue — rien n\'a été envoyé.');
    const lignes = Array.isArray(b.lignes) ? b.lignes : [];
    if (!lignes.length || lignes.length > MASSE_MAX) return refus(400, 'lignes', `Choisis de 1 à ${MASSE_MAX} annonces — rien n'a été envoyé.`);
    const ids = new Set();
    for (const l of lignes) { if (!obj(l) || !ID_ANNONCE_EBAY.test(String(l.itemId)) || ids.has(String(l.itemId))) return refus(400, 'lignes', 'Une annonce est illisible ou en double — rien n\'a été envoyé.'); ids.add(String(l.itemId)); }
    const ref = refDe(ctx.compte);
    if (op !== 'fin' && d.marche().devise !== 'EUR') return refus(409, 'devise', 'Ce compte eBay n\'est pas en euros : VRM ne change pas ses prix en série (son plancher est en euros). Fais-le sur eBay.');
    let lv = null, sku = null, toutLu = true;
    if (op !== 'fin') {
      lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
      if (lv.mk === undefined || lv.planchers === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire tes numéros et tes planchers — rien n\'a été envoyé à eBay.');
      // L'identité de chaque annonce (son SKU, lu chez eBay) : le plancher de SON N°.
      const c = await clientDe(ctx);
      if (!c.client) return refus(c.ko.status || 502, c.ko.reason || 'jeton', c.ko.error || 'Compte eBay indisponible.');
      const ls = await lireActives(c.client, { cherche: [...ids] }), l = ls && ls.items;
      if (!l) return refus(503, 'pas-su', 'eBay n\'a pas rendu tes annonces — rien n\'a été envoyé.');
      sku = new Map(l.map((a) => [a.itemId, a])); toutLu = ls.complet;
    }
    const maj = lv ? majorationDe(lv.majoration, ref) : 0;
    const pd = lv ? planchersDit(lv.planchers) : null;
    const res = [];
    let prRef = null;   // (23 déc.) le prix de référence de SA règle générale (ligne synchronisée)
    for (const l of lignes) {
      const id = String(l.itemId);
      if (op === 'fin') {
        const r = await d.terminer({ itemId: id, confirme: true }, ctx);
        res.push({ itemId: id, ok: !!(r && r.body && r.body.ok), etat: r && r.body && r.body.ok ? 'fait' : r && r.body && r.body.reason === 'incertain' ? 'incertain' : 'refuse', raison: r && r.body && !r.body.ok ? (r.body.reason || 'refus') : '' });
        continue;
      }
      const a = sku.get(id);
      const prixC = centimes(l.prixVu);
      if (!a) { res.push({ itemId: id, ok: false, etat: 'refuse', raison: toutLu ? 'plus-en-ligne' : 'pas-su' }); continue; }
      const num = numDeAnnonce(a, lv.mk);
      if (!prRef) prRef = await ouvrirPrixRef({ lireDonnee: d.lireDonnee, modifierDonnee: d.modifierDonnee, owner: ctx.owner });
      const pl = num && !pd ? plancherEbay(lv.planchers, num, maj, prRef.de('ebay:' + id, prixC)) : null;
      const lm = ligneMasse({ op, prixC, valeur: op === 'pct' ? b.pct : b.prix, plancher: pl });
      if (!lm.ok) { res.push({ itemId: id, num, ok: false, etat: 'refuse', raison: lm.raison, apresC: lm.apresC ?? null, plancherC: pl ? pl.c : null }); continue; }
      const r = await d.reviser({ itemId: id, price: montantXml(lm.apresC), prixVu: montantXml(prixC), confirme: true, gardeConfirmeC: lm.apresC }, ctx);
      const okR = !!(r && r.body && r.body.ok);
      res.push({ itemId: id, num, ok: okR, etat: okR ? 'fait' : r && r.status === 504 ? 'incertain' : 'refuse', raison: okR ? '' : (r && r.body && (r.body.reason || 'refus')) || 'refus', avantC: prixC, apresC: lm.apresC, plancherC: pl ? pl.c : null });
    }
    const t = Date.now();
    if (prRef) await prRef.fermer();
    await d.modifierDonnee(ID_AUTO, ctx.owner, surCompte(ref, (c, j) => { for (const x of res) j({ at: t, moteur: 'masse', op, itemId: x.itemId, num: x.num || '', avantC: x.avantC ?? null, apresC: x.apresC ?? null, etat: x.etat, raison: x.raison }); })).catch(() => null);
    return { status: 200, body: { ok: true, op, lignes: res, faites: res.filter((x) => x.ok).length } };
  }

  // « VENDRE UN SIMILAIRE » (E4) : l'annonce RELUE chez eBay devient un BROUILLON (`ebay_brouillons`) — sans N° ni
  // paire (il choisit la paire, donc un nouveau N° et son SKU à la publication) ; la pointure est retirée des
  // caractéristiques (à reposer). Rien n'est publié ici.
  async function similaire(b, ctx) {
    const id = String(b.itemId || '');
    if (!ID_ANNONCE_EBAY.test(id)) return refus(400, 'invalide', 'Annonce inconnue.');
    const c = await clientDe(ctx);
    if (!c.client) return refus(c.ko.status || 502, c.ko.reason || 'jeton', c.ko.error || 'Compte eBay indisponible.');
    const g = await c.client.trading('GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`);
    if (!g.ok) return refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce — aucun brouillon créé.');
    const lu = lireItemRelance(g.xml);
    if (!lu || lu.itemId !== id) return refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce — aucun brouillon créé.');
    if (lu.variantes) return refus(409, 'variantes', 'Une annonce à variantes ne se copie pas ici — fais-le sur eBay.');
    const x = g.xml;
    const dex = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    const photos = []; const pre = /<PictureURL[^>]*>([\s\S]*?)<\/PictureURL>/g; let pm;
    while ((pm = pre.exec(x)) && photos.length < 24) { const u = dex(pm[1]).trim(); if (/^https:\/\//.test(u)) photos.push(u); }
    const aspects = {}; const sre = /<NameValueList>([\s\S]*?)<\/NameValueList>/g; let sm;
    while ((sm = sre.exec(x))) { const n = dex(balise(sm[1], 'Name')); const v = dex(balise(sm[1], 'Value')); if (n && !/pointure|size|taille|größe|taglia|talla/i.test(n)) aspects[n.slice(0, 65)] = v.slice(0, 65); }
    const cat = (/<PrimaryCategory>([\s\S]*?)<\/PrimaryCategory>/.exec(x) || [])[1] || '';
    const bid = 'b-sim-' + id.slice(-8) + '-' + Date.now().toString(36);
    const t = Date.now();
    const brouillon = { id: bid, titre: lu.titre, prix: centimes(lu.prix) != null ? String(centimes(lu.prix) / 100) : '', quantite: '1', etat: balise(x, 'ConditionID') || '3000',
      description: dex(balise(x, 'Description')).slice(0, 100000), photos, aspects, categorie: balise(cat, 'CategoryID') ? { id: balise(cat, 'CategoryID'), nom: dex(balise(cat, 'CategoryName')), requis: [] } : null,
      compte: refDe(ctx.compte), creeLe: t, majLe: t, etatBrouillon: 'brouillon', verif: null, envoi: null, similaireDe: id };
    const w = await d.modifierDonnee('ebay_brouillons', ctx.owner, (row) => { const items = { ...((obj(row) && obj(row.items)) || {}) }; items[bid] = brouillon; return { ...(obj(row) || {}), items, majAt: t }; });
    if (w !== true) return refus(503, 'note', 'Je n\'ai pas pu ranger le brouillon — rien n\'a été créé. Réessaie dans un moment.');
    await d.modifierDonnee(ID_AUTO, ctx.owner, surCompte(refDe(ctx.compte), (c0, j) => { j({ at: t, moteur: 'similaire', itemId: id, etat: 'fait', brouillon: bid }); })).catch(() => null);
    return { status: 200, body: { ok: true, brouillon: bid, photos: photos.length } };
  }

  return { lire, regler, lancer, masse, similaire };
}
// (pour les bancs)
export { refDe, cleNum };
