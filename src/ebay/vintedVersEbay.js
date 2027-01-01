// ════════════════════════════════════════════════════════════════════════════
//  DE VINTED VERS eBAY, SEUL (9 déc. 2026, lot vinted-vers-ebay) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien : « que ça puisse être automatique, dès qu'on passe sur Vinted, ça poste sur eBay ».
// Un moteur de plus dans eBay › Automatismes (`vinted`, src/ebay/automatismes.js), ÉTEINT par défaut, un réglage par
// compte eBay ; l'allumer demande SA confirmation (la route l'exige). Le serveur l'applique au passage horaire
// (api/_lib/ebay-vinted-auto.js, appelé par api/_lib/ebay-automatismes.js) : l'annonce part par l'API officielle
// d'eBay, sans l'extension. Ce module ne fait AUCUN appel : le serveur et scripts/audit-vinted-vers-ebay.cjs
// exécutent CES fonctions.
//
// CE QUI DÉCLENCHE (tout est exigé, sinon rien) :
//   · une annonce Vinted NOUVELLE : absente de la photographie prise au premier passage après l'allumage (`base`,
//     toutes les annonces connues de chaque compte Vinted à ce moment-là), et pas créée avant l'allumage quand Vinted
//     dit sa date (`created_at_ts`). Un compte Vinted vu pour la première fois est photographié, jamais publié ;
//   · PROUVÉE en ligne par la lecture complète la plus récente de son dressing (la règle <enligne-regle>, recopiée
//     côté serveur : moins de 24 h, ni fermée, ni masquée, ni supprimée) ;
//   · avec un N° (sa fiche `vinted_annonce_numeros`), porté par UNE seule annonce présente.
// JAMAIS DEUX (par identité, §5) : une annonce Vinted (son identifiant) ou un N° déjà tenté par ce moteur, sur
// N'IMPORTE quel compte eBay (« en cours », « fait », « incertain », « refusé », « déjà là »), n'est plus jamais
// publié seul ; un N° déjà sur eBay (SKU `VRM-{n°}`, en ligne ou programmé, tous ses comptes) est laissé tel quel.
// LE PRIX : le prix Vinted, tel quel ou + x % (SON choix, à l'euro supérieur) ; LE PLANCHER (prix mini, sinon
// ta règle générale, publié par l'app) n'est jamais franchi — la garde commune `gardePrixRegle` (src/gardePrix.js) juge ;
// sans plancher, ou planchers pas relus, RIEN.
// « PAS SU » NE VAUT PAS « OUI » : une lecture ratée (dressings, fiches, présence sur eBay, ventes) ⇒ rien ne part.
// ════════════════════════════════════════════════════════════════════════════
import { gardePrixRegle } from '../gardePrix.js';
import { prixReferenceDe } from '../plancherPrix.js';   // (23 déc.) la base de SA règle générale
import { planchersDit, plancherEbay, VINTED_PCT } from './automatismes.js';
import { prixSelonChoix, modeleDesFraisPublies } from './prixMemeNet.js';   // (22 déc., ebay-plus-22dec) SON choix de prix eBay, UN réglage

import { estTailleVetement, valeurTailleVetement } from './taillesVetements.js';
export const VVE_PCT = VINTED_PCT;
export const VVE_PAR_PASSAGE = 3;            // publications au plus par compte eBay et par passage
export const VVE_PAR_JOUR = 20;              // publications au plus par compte eBay sur 24 h
export const VVE_MEMOIRE_MAX = 3000;         // identifiants gardés dans la photographie
export const VVE_ETATS = Object.freeze(['en-cours', 'fait', 'incertain', 'refuse', 'deja']);
const MARGE_DATE_MS = 10 * 60 * 1000;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const arr = (a) => (Array.isArray(a) ? a : []);
export const cleNumVve = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const ID_VINTED = /^\d{1,15}$/;

// L'état du moteur sur UN compte eBay, toujours complet : { base: { at, uids, ids } | null, faits: { [idVinted]: { num, etat, at, itemId?, raison? } } }.
export function vveNormal(v) {
  const x = obj(v) || {};
  const b = obj(x.base);
  const base = b && Number.isFinite(Number(b.at)) ? { at: Number(b.at), uids: arr(b.uids).map(String).filter((u) => ID_VINTED.test(u)), ids: arr(b.ids).map(String).filter((i) => ID_VINTED.test(i)).slice(-VVE_MEMOIRE_MAX) } : null;
  const faits = {};
  for (const [id, f] of Object.entries(obj(x.faits) || {})) {
    const e = obj(f);
    if (!ID_VINTED.test(id) || !e || !VVE_ETATS.includes(e.etat)) continue;
    faits[id] = { ...e, num: cleNumVve(e.num) };
  }
  // (22 déc., lot ebay-poli) LES QUESTIONS EN ATTENTE : une annonce dont la catégorie eBay n'est pas sûre, ou dont une
  // caractéristique obligatoire manque. Elle ATTEND (rien ne part) ; elle n'est pas « tentée » : sa réponse (la mémoire de
  // « Publier ») la fait partir au passage suivant. Au plus `VVE_QUESTIONS_MAX`, les plus récentes.
  const questions = {};
  for (const [id, q] of Object.entries(obj(x.questions) || {}).sort((u, w) => (Number((obj(w[1]) || {}).at) || 0) - (Number((obj(u[1]) || {}).at) || 0)).slice(0, VVE_QUESTIONS_MAX)) {
    const e = obj(q);
    if (!ID_VINTED.test(id) || !e || !['categorie', 'aspect'].includes(e.champ) || faits[id]) continue;
    questions[id] = { num: cleNumVve(e.num), at: Number(e.at) || 0, champ: e.champ, titre: String(e.titre || '').slice(0, 80),
      candidats: arr(e.candidats).filter((c) => obj(c) && /^\d{1,9}$/.test(String(c.id))).slice(0, 3).map((c) => ({ id: String(c.id), nom: String(c.nom || '').slice(0, 120) })),
      manquants: arr(e.manquants).map((m) => String(m).slice(0, 65)).filter(Boolean).slice(0, 6),
      // (1er janv. 2027, v22-vers-ebay) UNE question par CATÉGORIE Vinted : son identifiant, son chemin, et les AUTRES annonces qui
      // attendent la même réponse. Une caractéristique : la catégorie eBay, et la clé sous laquelle la réponse se retient.
      ...(/^\d{1,7}$/.test(String(e.catalogId || '')) ? { catalogId: String(e.catalogId) } : {}), ...(e.chemin ? { chemin: String(e.chemin).slice(0, 200) } : {}),
      autres: arr(e.autres).map(String).filter((i) => ID_VINTED.test(i) && i !== id).slice(0, 200),
      ...(obj(e.ebay) && /^\d{1,9}$/.test(String(e.ebay.id)) ? { ebay: { id: String(e.ebay.id), nom: String(e.ebay.nom || '').slice(0, 120) } } : {}),
      cles: obj(e.cles) ? Object.fromEntries(Object.entries(e.cles).slice(0, 6).map(([k, v]) => [String(k).slice(0, 65), String(v || '').slice(0, 65)])) : {} };
  }
  return { base, faits, questions };
}
// Ce que l'écran montre (eBay › Automatismes) : les questions, la plus récente d'abord, avec le nombre d'articles qui l'attendent.
export function questionsDites(v) {
  return Object.entries(vveNormal(v).questions).map(([vinted, q]) => ({ vinted, num: q.num, champ: q.champ, titre: q.titre, catalogId: q.catalogId || '', chemin: q.chemin || '', candidats: q.candidats, manquants: q.manquants, ebay: q.ebay || null, cles: q.cles, n: 1 + q.autres.length, at: q.at })).sort((a, b) => b.at - a.at);
}
export const VVE_QUESTIONS_MAX = 30;

// ── (22 déc., lot ebay-poli) LA CATÉGORIE eBAY PAR DOUBLE VÉRIFICATION ─────────
// Julien : « la reconnaissance des catégories serait absolument parfaite ». Trois sources, dans l'ordre :
//   1. SA réponse passée (mémoire de « Publier », `vrm_agent_publier` / correspondances) : c'est SA décision ⇒ sûre ;
//   2. la RÈGLE : la catégorie qu'eBay propose pour la recherche de la table Vinted → eBay (`TABLE_VINTED[…].ebay.requete`) ;
//   3. le SECOND avis : l'IA (Chrome dans l'app, IA en ligne au serveur, quand la branche est fusionnée), sinon la
//      catégorie qu'eBay propose pour le TITRE de l'annonce (une autre lecture, indépendante de la table).
// La règle ET le second avis d'accord (même identifiant eBay) ⇒ sûre. Sinon, ou l'un des deux muet ⇒ UNE question à
// Julien (les candidats nommés) et l'annonce attend. Jamais « la première venue ».
// `x` : { id, nom } | null. Rend { sure: { id, nom, origine } } ou { question: { candidats } }.
const catOk = (c) => !!(obj(c) && /^\d{1,9}$/.test(String(c.id)));
export function categorieDouble({ memoire = null, regle = null, second = null } = {}) {
  if (catOk(memoire)) return { sure: { id: String(memoire.id), nom: String(memoire.nom || ''), chemin: String(memoire.chemin || ''), origine: 'memoire' } };
  if (catOk(regle) && catOk(second) && String(regle.id) === String(second.id)) return { sure: { id: String(regle.id), nom: String(regle.nom || second.nom || ''), chemin: '', origine: 'double' } };
  const candidats = [regle, second].filter(catOk).filter((c, i, t) => t.findIndex((d) => String(d.id) === String(c.id)) === i).map((c) => ({ id: String(c.id), nom: String(c.nom || '') }));
  return { question: { candidats } };
}

// ── (22 déc., lot ebay-poli) LES CARACTÉRISTIQUES OBLIGATOIRES DEPUIS LA FICHE ───
// `attributs` : la forme de `lireAspects` (api/_lib/ebay-parametres.js). `faits` : ce que la fiche Vinted ENREGISTRE
// (marque, pointure, couleur, genre) — jamais une déduction du titre. Une valeur d'une liste FERMÉE d'eBay n'est posée
// que si elle y est EXACTEMENT (casse et accents près). Rend { aspects, manquants } : `manquants` = les obligatoires
// qu'aucun fait ne remplit (⇒ question, rien ne part).
const plat = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const GENRES = { homme: ['homme', 'hommes', 'men', "men's"], femme: ['femme', 'femmes', 'women', "women's"], enfant: ['enfant', 'enfants', 'garcon', 'fille', 'unisexe enfant'] };
export function aspectsDepuisFiche(attributs, faits = {}) {
  const aspects = {}, manquants = [];
  for (const a of arr(attributs)) {
    if (!obj(a) || !a.nom) continue;
    const nl = plat(a.nom);
    let voulu = '';
    if (/marque|brand/.test(nl)) voulu = String(faits.marque || '');
    // (23 déc., ebay-huit) un VÊTEMENT (« Taille », « Size », « Größe »…, pas une pointure) : la lettre ou le jean tels quels,
    // un chiffre seulement dans SON système — jamais converti (./taillesVetements.js) ; la pointure garde sa règle d'avant.
    else if (estTailleVetement(a.nom)) voulu = valeurTailleVetement(a, faits.taille, { sysTaille: faits.sysTaille || '' }).valeur;
    else if (/pointure|shoe size/.test(nl) && !/\b(us|uk)\b/.test(nl)) voulu = String(faits.taille || '').replace('.', ',');
    else if (/couleur|colou?r/.test(nl)) voulu = String(faits.couleur || '');
    else if (/departement|department|genre|gender/.test(nl)) {
      const liste = GENRES[plat(faits.genre)] || [];
      const v = arr(a.valeurs).find((x) => liste.includes(plat(x)));
      voulu = v ? String(v) : '';
    }
    voulu = voulu.trim();
    if (voulu && arr(a.valeurs).length && a.mode === 'SELECTION_ONLY') {
      const exact = arr(a.valeurs).find((x) => plat(x) === plat(voulu));
      voulu = exact ? String(exact) : '';
    }
    if (voulu && a.longueurMax && voulu.length > a.longueurMax) voulu = '';
    if (voulu) aspects[a.nom] = voulu;
    else if (a.requis === true) manquants.push(String(a.nom));
  }
  return { aspects, manquants };
}

// ── (22 déc., lot ebay-poli) LA PHRASE DU ROBOT (« Veste Carhartt publiée sur eBay, 52 € ») ─────────────────────
// Le titre (40 caractères au plus) et le prix ENVOYÉ, lu dans la ligne du journal ; sans titre ⇒ le N°.
export function titreRobotVve(titre, num) {
  const t = String(titre || '').replace(/\s+/g, ' ').trim();
  if (t) return t.length > 40 ? t.slice(0, 39).trimEnd() + '…' : t;
  return num ? 'N°' + String(num) : '';
}

// Déjà tenté ? (`vves` : les blocs de TOUS ses comptes eBay.) Par l'identifiant Vinted OU par le N°. Rend l'état, ou null.
export function dejaTente(vves, id, num) {
  const n = cleNumVve(num);
  for (const v of arr(vves)) {
    const f = vveNormal(v).faits;
    if (f[String(id)]) return f[String(id)].etat;
    if (n) for (const e of Object.values(f)) if (e.num === n) return e.etat;
  }
  return null;
}

// Le prix eBay voulu, en centimes : le prix Vinted tel quel (pct 0) ou + pct %, à l'euro SUPÉRIEUR. null = illisible.
export function prixVve(vintedC, pct) {
  if (!(Number.isInteger(vintedC) && vintedC > 0 && vintedC < 1e7)) return null;
  const k = VVE_PCT.includes(Number(pct)) ? Number(pct) : 0;
  if (!k) return vintedC;
  return Math.ceil(vintedC * (100 + k) / 10000 - 1e-9) * 100;
}
// Le prix d'une annonce Vinted (objet `{ amount, currency_code }` ou nombre) en centimes, et sa devise.
export function prixVinted(p) {
  const o = obj(p);
  const v = o ? o.amount : p;
  if (v == null || v === '' || typeof v === 'boolean') return { c: null, devise: '' };
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return { c: Number.isFinite(n) && n > 0 && n < 1e5 ? Math.round(n * 100) : null, devise: o ? String(o.currency_code || o.currency || '') : '' };
}
// La date de création dite par Vinted (secondes, millisecondes ou texte ISO) ; null = pas dite.
export function dateCreation(it) {
  const v = it && it.created_at_ts;
  if (v == null || v === '') return null;
  if (typeof v === 'number' || /^\d+$/.test(String(v))) { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; }
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t : null;
}

// LE CHOIX D'UN PASSAGE. Entrées :
//   comptes : [{ uid, res }] — `res` = la sortie de `enLigneDuCompte` (api/_lib/enligne-regle.js) pour ce compte Vinted ;
//             `null`/`undefined` = pas su ;
//   fiches  : `vinted_annonce_numeros` ({ [idVinted]: { numero } }) ; `undefined` = pas su ;
//   masques : les comptes Vinted qu'il a retirés (`vinted_accounts_hidden`) — jamais lus pour publier ;
//   depuis  : l'heure de l'allumage (posée par le serveur) ; vve : le bloc de CE compte eBay ; vves : ceux de tous.
// Rend { pasSu, base (la photographie à ranger, ou null), candidats: [{ id, uid, num, item }], sautes: [{ id, num, raison }] }.
// (22 déc. soir, Julien : « tous les articles de ce compte-là … et pas les autres ») LES COMPTES SOURCES :
//   sources       : un Set des comptes Vinted ALLUMÉS (`reglagesCompte().vinted.sources`) ; le serveur le passe TOUJOURS ;
//                   vide ⇒ rien (`aucune-source`). `undefined` (bancs d'avant) = tous les comptes, comme avant.
//   sourcesDepuis : { uid: heure où il l'a allumé } — une annonce créée avant n'est pas « nouvelle » pour ce compte ;
//   stock         : { uid: heure de SA confirmation } — ses annonces DÉJÀ en ligne entrent aussi, APRÈS les nouvelles
//                   (`stock: true` sur le candidat) ; sans confirmation, jamais.
export function choisirVve({ comptes, fiches, masques = [], depuis, vve, vves = [], maintenant = Date.now(), sources = undefined, sourcesDepuis = {}, stock = {} } = {}) {
  const out = { pasSu: null, base: null, candidats: [], sautes: [], resteStock: 0 };
  if (!Number.isFinite(Number(depuis)) || Number(depuis) <= 0) { out.pasSu = 'pas-allume'; return out; }
  if (sources !== undefined && !(sources instanceof Set && sources.size > 0)) { out.pasSu = 'aucune-source'; return out; }
  const estSource = (u) => sources === undefined || sources.has(String(u));
  const SD = obj(sourcesDepuis) || {}, ST = obj(stock) || {};
  const stockCands = [];
  if (!Array.isArray(comptes)) { out.pasSu = 'annonces-pas-sues'; return out; }
  if (fiches === undefined || (fiches !== null && !obj(fiches))) { out.pasSu = 'fiches-pas-sues'; return out; }
  const F = obj(fiches) || {};
  const caches = new Set(arr(masques).map(String));
  const V = vveNormal(vve);
  const base = V.base || { at: Number(maintenant), uids: [], ids: [] };
  const uidsBase = new Set(base.uids), idsBase = new Set(base.ids);
  let baseChange = !V.base;
  // Les N° des annonces présentes (en ligne ou à confirmer) de TOUS ses comptes : un N° porté deux fois n'est jamais publié.
  const parNum = new Map();
  for (const { uid, res } of comptes) {
    if (caches.has(String(uid)) || !res) continue;
    for (const it of [...arr(res.enLigne), ...arr(res.aConfirmer)]) {
      const n = cleNumVve(F[String(it && it.id)] && F[String(it.id)].numero);
      if (n) parNum.set(n, (parNum.get(n) || 0) + 1);
    }
  }
  for (const { uid, res } of comptes) {
    const u = String(uid);
    if (!ID_VINTED.test(u) || caches.has(u) || !res || !estSource(u)) continue;   // un compte éteint n'envoie JAMAIS rien
    const tous = [...arr(res.enLigne), ...arr(res.aConfirmer), ...arr(res.fermees), ...arr(res.absentes), ...arr(res.supprimees)];
    if (!uidsBase.has(u)) {
      // Un compte vu pour la PREMIÈRE fois : photographié, rien ne part (ses annonces d'avant ne sont pas « nouvelles »).
      if (!Number.isFinite(Number(res.lu))) continue;               // jamais lu : on attend une lecture
      uidsBase.add(u); for (const it of tous) if (it && it.id != null) idsBase.add(String(it.id));
      baseChange = true;
      continue;
    }
    const depuisU = Math.max(Number(depuis), Number(SD[u]) || 0);
    const stockOk = Number(ST[u]) > 0;
    for (const it of arr(res.enLigne)) {
      const id = String((it && it.id) == null ? '' : it.id);
      if (!ID_VINTED.test(id)) continue;
      const cree = dateCreation(it);
      const ancienne = idsBase.has(id) || (cree != null && cree < depuisU - MARGE_DATE_MS);   // déjà là avant l'allumage
      if (ancienne && !stockOk) continue;                                    // le stock n'entre que sur SA confirmation
      const num = cleNumVve(F[id] && F[id].numero);
      if (ancienne) {
        if (!num || !NUM_OK.test(num) || (parNum.get(num) || 0) > 1 || it.is_hidden === true) continue;   // dit dans l'aperçu
        if (dejaTente([V, ...arr(vves)], id, num)) continue;
        stockCands.push({ id, uid: u, num, item: it, stock: true });
        continue;
      }
      if (!num || !NUM_OK.test(num)) { out.sautes.push({ id, num: '', raison: 'sans-numero' }); continue; }
      if ((parNum.get(num) || 0) > 1) { out.sautes.push({ id, num, raison: 'numero-double' }); continue; }
      if (dejaTente([V, ...arr(vves)], id, num)) continue;                // jamais deux (identité ou N°)
      out.candidats.push({ id, uid: u, num, item: it });
    }
  }
  if (baseChange) out.base = { at: base.at, uids: [...uidsBase], ids: [...idsBase].slice(-VVE_MEMOIRE_MAX) };
  out.candidats.push(...stockCands);       // les nouvelles d'abord, puis le stock confirmé (par lots, le reste repris ensuite)
  out.resteStock = stockCands.length;
  return out;
}

// (22 déc. soir) L'APERÇU « Mettre aussi les N articles déjà en ligne ? » d'UN compte source, avant SA confirmation (pur).
// `res` : la lecture de ce compte (`enLigneDuCompte`) ; `fiches` : les N° ; `presEbay` : les N° déjà sur eBay (Set) ;
// `vves` : les blocs de TOUS ses comptes eBay ; `parNum` : Map N° → nombre d'annonces présentes (tous comptes).
// Rend { total, prets, aCompleter, deja } — `aCompleter` : sans N°, N° double ou sans photo (la catégorie et les
// caractéristiques peuvent encore être demandées au moment de l'envoi, une question chacune) ; `null` si pas su.
export function apercuStockVve({ res, fiches, presEbay, vves = [], parNum = null } = {}) {
  if (!res || !obj(fiches) && fiches !== null || !(presEbay instanceof Set)) return null;
  const F = obj(fiches) || {};
  const o = { total: 0, prets: 0, aCompleter: 0, deja: 0 };
  for (const it of arr(res.enLigne)) {
    const id = String((it && it.id) == null ? '' : it.id);
    if (!ID_VINTED.test(id) || it.is_hidden === true) continue;
    o.total++;
    const num = cleNumVve(F[id] && F[id].numero);
    if (num && (presEbay.has(num) || dejaTente(vves, id, num))) { o.deja++; continue; }
    const photo = it.photo || (Array.isArray(it.photos) && it.photos[0]);
    if (!num || !NUM_OK.test(num) || (parNum instanceof Map && (parNum.get(num) || 0) > 1) || !photo) { o.aCompleter++; continue; }
    o.prets++;
  }
  return o;
}

// LE PRIX D'UN CANDIDAT. `planchers` : `vrm_planchers_ebay` publié par l'app. Rend { ok, prixC, vintedC, plancherC } ou
// { ok: false, raison }. Le plancher n'est JAMAIS franchi : la garde commune juge le prix final (mode automatique).
// (22 déc., ebay-plus-22dec) `choix` : SON choix de prix eBay (`choixPrixEbay` de `vrm_ebay_majoration`, le réglage de la
// publication à la main — pas deux réglages). Posé ⇒ il gagne : 'meme' le prix Vinted, 'pct' + X %, 'net' le même net
// (frais LUS publiés par l'app ; pas publiés ou trop vieux ⇒ rien ne part), 'choisir' ⇒ rien ne part seul (il choisit à
// chaque fois). Pas encore posé ⇒ le + x % du moteur (`pct`, comme avant).
// (23 déc.) sans prix mini, SA règle générale (publiée dans `planchers.regle`) sur le PRIX DE RÉFÉRENCE de l'annonce Vinted
// (`prixRefs[cleRef]`, ligne `vrm_prix_ref`, jamais sous le prix vu) ; l'achat n'est plus un plancher.
export function prixPourEbay({ prix, pct = 0, planchers, num, maintenant = Date.now(), choix = null, prixRefs = null, cleRef = '' } = {}) {
  const pd = planchersDit(planchers, maintenant);
  if (pd) return { ok: false, raison: 'plancher-' + pd };
  const pv = prixVinted(prix);
  if (pv.c == null) return { ok: false, raison: 'prix-pas-lu' };
  if (pv.devise && pv.devise !== 'EUR') return { ok: false, raison: 'devise' };
  const pl = plancherEbay(planchers, num, 0, cleRef ? prixReferenceDe(prixRefs, cleRef, pv.c) : pv.c);
  if (!pl) return { ok: false, raison: 'sans-plancher' };
  let prixC = prixVve(pv.c, pct);
  if (choix && choix.pose) {
    if (choix.mode === 'choisir') return { ok: false, raison: 'prix-a-choisir', plancherC: pl.c };
    const r = prixSelonChoix({ choix, prixVinted: pv.c / 100, modele: modeleDesFraisPublies(choix, maintenant), plancher: { c: pl.c, de: pl.de }, relever: false });
    if (r.etat !== 'ok') return { ok: false, raison: r.etat === 'pasLu' ? 'frais-pas-lus' : 'prix-pas-lu', plancherC: pl.c };
    prixC = r.brutC;
  }
  const g = gardePrixRegle({ prixC, actuelC: pv.c, plancher: { c: pl.c, de: pl.de }, plancherLu: true, mode: 'auto' });
  if (!g.ok) return { ok: false, raison: g.raisons.includes('plancher') ? 'sous-plancher' : 'garde-' + (g.raisons[0] || 'prix'), plancherC: pl.c, prixC };
  return { ok: true, prixC, vintedC: pv.c, plancherC: pl.c };
}

// Publications de CE compte eBay sur les dernières 24 h (le plafond du jour).
export const publieesDuJour = (vve, maintenant = Date.now()) => Object.values(vveNormal(vve).faits).filter((f) => f.etat !== 'deja' && Number(maintenant) - Number(f.at) < 864e5).length;
