// ── LES NOMBRES DES CASES D'UN ESPACE DE SITE (17 déc., onglet-vinted-carre) ──────────────────────────────────────────────
// Module PUR : il LIT les publications de leurs propriétaires, il ne compte rien (§5, une règle par notion). Trois états :
// `undefined` (on lit) · `null` (pas su : « — ») · un nombre. Jamais 0 pour « pas su ».
//   ventes    `vrm_colis_aposter[site]` (Colis, src/ecrans/Comptabilite.jsx) — frais selon `publicationColisFraiche`, la règle
//             du badge de Ventes ; pas de publication ⇒ on lit encore ; trop vieille ou site illisible (`null`) ⇒ pas su.
//   achats    `vrm_colis_retirer.total` (Vinted) — la règle du badge d'Achats (`lireRetraitsBadge`, App.jsx : moins de 12 h) ;
//             Leboncoin / Vestiaire : `vrm_colis_retirer.parSite[site]` (22 déc., le nombre d'Achats sous ce site).
//             Achats · Vinted est l'écran qui montre TOUS les retraits (src/retirerSite.js, « sans filtre ») : même nombre.
//   messages  Vinted : les non lues de la coque (`vivants.nonLus`). (22 déc., lbc-vc-niveau) Leboncoin, Vestiaire : les compteurs
//             que l'extension relève (`nonLusSites`, src/nonLusSites.js — la règle de Messages · Leboncoin et de Vestiaire) ;
//             `{ enLecture: true }` ⇒ on lit ; rien relevé ⇒ pas su (« — » et sa raison), jamais 0.
//   annonces  ⚠️ (19 déc., « je ne vois que 2 annonces en ligne ») TOUS les sites : le nombre que l'écran Annonces PUBLIE
//             (`vrm_annonces_enligne`, src/annoncesEnLignePub.js — son segment « En ligne » par site) et, à côté, ses articles
//             « à confirmer » (`aconfirmer`). Avant : Vinted lisait `liveStats.online`, une autre addition (annonces, pas articles ;
//             sans masquées ni en pause) qui écrivait « 2 » en grand sans dire les 59 en attente de relecture.
//   offres    (19 déc.) Vinted, Vestiaire — (22 déc.) et Leboncoin : `vrm_offres_sans_reponse.parSite[site]` (Aujourd'hui, la liste « sans réponse »), < 12 h.
//   favoris   Vinted : `vrm_favoris_nouveaux.n` (Ma journée, `useNouveauxFavoris` : annonces aimées depuis hier), < 12 h.
//   republier Vinted : `vrm_republier_proposees.n` (Ma journée, LA règle `quoiRepublier`), < 12 h.
import { publicationColisFraiche } from '../design/carteChiffres.js';
import { manqueVinted } from '../colisCouverture.js';
import { lirePubEnLigne } from '../annoncesEnLignePub.js';

const RETIRER_MAX_MS = 12 * 3600000;
const nb = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : v === undefined ? undefined : null);

// `pret` : la base est arrivée (`onCloudReady`) — une publication encore absente ne viendra plus d'elle seule ⇒ pas su.
// Une publication datée `{ n, at }` d'un propriétaire : absente ⇒ on lit encore (ou pas su une fois la base lue), trop vieille ou
// illisible ⇒ pas su.
const publie = (p, absente, maintenant) => (p == null ? absente : Number.isFinite(p.n) && maintenant - (Number(p.at) || 0) < RETIRER_MAX_MS ? nb(p.n) : null);
// La publication des offres (`vrm_offres_sans_reponse`) pour UN site : absente ⇒ `absente` ; vieille, d'un autre compte, site pas su ⇒ null.
const offresDuSite = (p, site, owner, absente, maintenant) => {
  if (p == null) return absente;
  if (typeof p !== 'object' || (owner && String(p.owner || '') !== String(owner)) || !(maintenant - (Number(p.at) || 0) < RETIRER_MAX_MS)) return null;
  const v = p.parSite && typeof p.parSite === 'object' ? p.parSite[site] : undefined;
  return v === undefined ? null : nb(v);
};
export function nombresEspace(site, { aposter, retirer, enligne, offres, owner = '', nonLus, nonLusSites, favoris, republier, pret = false } = {}, maintenant = Date.now()) {
  const out = {};
  const absente = pret ? null : undefined;
  // À envoyer : la part de CE site dans la publication de Colis.
  if (aposter === undefined || aposter === null) out.ventes = absente;
  else if (!publicationColisFraiche(aposter, maintenant)) out.ventes = null;
  else out.ventes = nb(aposter[site] === undefined ? null : aposter[site]);
  if (site === 'vinted') {
    out.achats = retirer == null ? absente : (Number.isFinite(retirer.total) && maintenant - (Number(retirer.at) || 0) < RETIRER_MAX_MS ? retirer.total : null);
    out.messages = nb(nonLus);
    out.favoris = publie(favoris, absente, maintenant);
    out.republier = publie(republier, absente, maintenant);
  } else {
    // (22 déc., lbc-vc-niveau) Leboncoin, Vestiaire : les retraits de CE site, rangés par Colis dans la même publication
    // (`parSite`, src/retirerSite.js `retirerDesSites`) — périmée ou absente ⇒ pas su ; achats du site pas lus ⇒ null (« — »).
    if (retirer == null) out.achats = absente;
    else if (!(maintenant - (Number(retirer.at) || 0) < RETIRER_MAX_MS) || !retirer.parSite || typeof retirer.parSite !== 'object') out.achats = null;
    else out.achats = nb(retirer.parSite[site] === undefined ? null : retirer.parSite[site]);
    // (22 déc., lbc-vc-niveau) Leboncoin, Vestiaire : les non lus relevés par l'extension (src/nonLusSites.js). Lecture en cours ⇒
    // on lit ; pas fournie ⇒ comme une publication absente ; rien relevé pour CE site ⇒ pas su (« — », dit sous « Pourquoi ? »).
    if (nonLusSites && nonLusSites.enLecture === true) out.messages = undefined;
    else if (nonLusSites === undefined) out.messages = absente;
    else out.messages = nonLusSites && typeof nonLusSites === 'object' ? nb(nonLusSites[site] === undefined ? null : nonLusSites[site]) : null;
  }
  // En ligne et à confirmer : la publication de l'écran Annonces (une règle, un propriétaire), pour CE site et CE compte VRM.
  const el = lirePubEnLigne(enligne, site, { owner, maintenant });
  out.annonces = el === undefined ? absente : el === null ? null : el.enligne;
  out.aconfirmer = el === undefined ? absente : el === null ? null : el.aconfirmer;
  if (site === 'vinted' || site === 'vestiaire' || site === 'leboncoin') out.offres = offresDuSite(offres, site, owner, absente, maintenant);
  return out;
}

// Ce qu'une case écrit : son état, le texte du chiffre (« 1 234 », espace fine insécable), la clé de son unité.
const UNITES = { ventes: 'esc.u.ventes', achats: 'esc.u.achats', messages: 'esc.u.messages', annonces: 'esc.u.annonces', favoris: 'esc.u.favoris', republier: 'esc.u.republier', offres: 'esc.u.offres' };
const FINE = '\u202f';
export const texteNombre = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
export function chiffreCase(cle, n) {
  if (!UNITES[cle]) return { etat: 'sans', texte: '', unite: '', n: null };
  if (n === undefined) return { etat: 'lecture', texte: '', unite: UNITES[cle], n: null };
  if (n === null || !Number.isFinite(n)) return { etat: 'passu', texte: '—', unite: UNITES[cle], n: null };
  return { etat: 'lu', texte: texteNombre(n), unite: UNITES[cle], n };
}

// Les cases « — » (pas su) d'un espace, pour dire leur raison sous « Pourquoi ? ».
export const clesPasSu = (cles, n) => cles.filter((cle) => chiffreCase(cle, n[cle]).etat === 'passu');

// ── (17 déc. soir, « c'est mieux mais tu peux faire encore mieux ») LA PETITE LIGNE UTILE d'une case, LUE chez son propriétaire :
//   ventes    `liveStats.ventesJour` (les ventes du jour, la même valeur que Ma journée) ⇒ « +3 aujourd'hui » ;
//   annonces  `liveStats.annAConfirmer.length` (les annonces dont la lecture du dressing a plus de 24 h, <enligne-regle>) ⇒ « 2 à confirmer ».
// Rien quand on ne sait pas, rien quand c'est 0 (une ligne vide ne dit rien) ; jamais recalculée ici. Vinted seul (ces deux valeurs
// sont celles des comptes Vinted).
// (21 déc., aposter-pas-su) `aposter` : la publication de Colis — un compte Vinted dont les ventes n'ont pas été lues ⇒ la case
// Ventes dit « <compte> pas lu · au moins » (`auMoins`), avant toute autre ligne : un total partiel ne se présente pas complet (§5).
export function infosEspace(site, { ventesJour, aConfirmer, aposter } = {}) {
  const out = {};
  if (site !== 'vinted') return out;
  const manque = manqueVinted(aposter);
  if (manque.length && aposter && Number.isFinite(aposter.vinted) && publicationColisFraiche(aposter)) out.ventes = manque.length === 1 && manque[0].nom ? { cle: 'esc.i.auMoinsUn', n: 1, vars: { nom: manque[0].nom }, auMoins: true } : { cle: 'esc.i.auMoinsN', n: manque.length, auMoins: true };
  else if (Number.isFinite(ventesJour) && ventesJour > 0) out.ventes = { cle: 'esc.i.aujourdhui', n: Math.floor(ventesJour) };
  if (Number.isFinite(aConfirmer) && aConfirmer > 0) out.annonces = { cle: 'esc.i.aConfirmer', n: Math.floor(aConfirmer) };
  return out;
}

// LA case qui demande un geste (une au plus) : envoyer d'abord, puis retirer, puis répondre — un nombre LU et > 0. Elle se
// distingue à l'encre seule (aucune couleur, src/ecrans/espace-site.css).
export const ORDRE_ACTION = Object.freeze(['ventes', 'achats', 'offres', 'messages']);
export function caseAction(cles, n) {
  for (const c of ORDRE_ACTION) if (cles.includes(c) && Number.isFinite(n[c]) && n[c] > 0) return c;
  return null;
}

// LA PHRASE DU HAUT : le compte et l'heure de sa dernière lecture (`lireCapturesDetail().by`, { uid: ms }). Un compte ⇒ son
// pseudo ; plusieurs ⇒ leur nombre (le détail est dans Mes comptes). Heure pas sue ⇒ le pseudo seul, jamais une heure inventée.
//   rend null (rien à dire) · { cle, vars } pour `tr`.
export function phraseCompte(comptes, lus, maintenant = Date.now()) {
  if (!Array.isArray(comptes) || !comptes.length) return null;
  let lu = null;
  if (lus && typeof lus === 'object') for (const c of comptes) { const t = Number(lus[String(c.vinted_user_id)]); if (Number.isFinite(t) && t > 0 && (lu == null || t > lu)) lu = t; }
  const qui = comptes.length === 1 ? { login: String(comptes[0].login || '') } : { n: comptes.length };
  if (comptes.length === 1 && !qui.login) return null;
  const base = comptes.length === 1 ? 'esc.c.un' : 'esc.c.plusieurs';
  if (lu == null || lu > maintenant + 60e3) return { cle: base, vars: qui };
  const d = new Date(lu), m = new Date(maintenant);
  const memeJour = d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth() && d.getDate() === m.getDate();
  const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  return memeJour ? { cle: base + '.heure', vars: { ...qui, heure: hh } } : { cle: base + '.jours', vars: { ...qui, j: Math.max(1, Math.round((maintenant - lu) / 86400e3)) } };
}

// LES DERNIÈRES VENTES DE CE SITE (17 déc. soir) : la publication de Ma journée `vrm_dernieres_ventes` (src/ecrans/Comptabilite.jsx,
// `publierDernieresParSite` — les mêmes lignes que sa bande « Dernières ventes »), fraîche de moins de 12 h. Rend la liste (4 au plus),
// ou [] quand on ne sait pas : la bande se cache alors, comme celle de Ma journée sans vente (jamais une vente inventée).
export function dernieresDuSite(pub, site, maintenant = Date.now()) {
  if (!pub || typeof pub !== 'object' || !pub.parSite || !(maintenant - (Number(pub.at) || 0) < RETIRER_MAX_MS)) return [];
  const L = pub.parSite[site];
  return Array.isArray(L) ? L.filter((l) => l && l.cle).slice(0, 4) : [];
}

// ── (18 déc. soir, « les cases Achats et Annonces ont l'air vides ») LES VIGNETTES D'UNE CASE : les photos de SES articles, LUES
// dans ce que l'app a déjà (le dressing capté, les achats captés, les annonces Leboncoin) — jamais une photo devinée ni rapprochée
// par ressemblance : chaque photo est celle de l'article lu lui-même. Trois états (§5) : `undefined` on lit · `null` pas su (aucune
// lecture n'a répondu) · la liste (3 au plus, sans doublon, adresses https seulement ; [] = rien à montrer).
//   lectures : [{ ok, items }] (une par compte) · photoDe(item) → adresse · garder(item) → bool · trier(a, b) → ordre.
export const PHOTOS_CASE_MAX = 3;
const adresseSure = (u) => (typeof u === 'string' && u.length <= 2000 && /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '');
export function apercuPhotos(lectures, photoDe, { garder = null, trier = null } = {}) {
  if (!Array.isArray(lectures) || typeof photoDe !== 'function') return null;
  const lues = lectures.filter((r) => r && r.ok && Array.isArray(r.items));
  if (!lues.length) return null;
  let tous = [];
  for (const r of lues) for (const it of r.items) { if (it && (!garder || garder(it))) tous.push(it); }
  if (trier) tous = tous.slice().sort(trier);
  const vus = new Set(), out = [];
  for (const it of tous) {
    let u = ''; try { u = adresseSure(photoDe(it)); } catch (_) { u = ''; }
    if (!u || vus.has(u)) continue;
    vus.add(u); out.push(u);
    if (out.length >= PHOTOS_CASE_MAX) break;
  }
  return out;
}

// La pile d'une case Achats : les achats que Vinted dit « au point relais » quand la case compte des retraits ; sinon (0 ou pas su)
// les derniers achats — jamais des photos d'achats quelconques sous « 3 à retirer » (elles diraient : ce sont ceux-là).
export function pileAchats(n, ap) {
  if (!ap) return ap === null ? null : undefined;
  if (Number.isFinite(n) && n > 0) return ap.relais;
  return ap.derniers;
}

// (18 déc. soir, revue des planches) Combien d'articles d'une lecture passent `garder` (un par identifiant : la même commande lue
// sur deux lectures ne compte qu'une fois). Rien lu ⇒ null (pas su), jamais 0.
export function compterLues(lectures, garder, idDe) {
  if (!Array.isArray(lectures)) return null;
  const lues = lectures.filter((r) => r && r.ok && Array.isArray(r.items));
  if (!lues.length) return null;
  const vus = new Set(); let sansId = 0;
  for (const r of lues) for (const it of r.items) {
    if (!it || (garder && !garder(it))) continue;
    let id = ''; try { id = idDe ? String(idDe(it) ?? '') : ''; } catch (_) { id = ''; }
    if (id) vus.add(id); else sansId++;
  }
  return vus.size + sansId;
}
// La case Achats (direction A) : son nombre, sa ligne et sa pile. Le nombre publié (`vrm_colis_retirer`) d'abord ; sinon, quand la
// lecture des achats en voit AU POINT RELAIS, leur nombre (les photos montrées en sont : on sait combien) ; sinon « — », et les
// photos des derniers achats se disent pour ce qu'elles sont (« Derniers achats »), jamais comme des articles à retirer.
export function caseAchats(n, ap) {
  if (Number.isFinite(n)) {
    const photos = pileAchats(n, ap);
    return { nombre: n, photos, derniers: n === 0 && Array.isArray(photos) && photos.length > 0 };
  }
  if (ap && Number.isFinite(ap.relaisN) && ap.relaisN > 0) return { nombre: ap.relaisN, photos: ap.relais, source: 'relais' };
  const photos = pileAchats(n, ap);
  return { nombre: n, photos, derniers: Array.isArray(photos) && photos.length > 0 };
}

// Le bloc d'identité : les comptes Leboncoin / Vestiaire dont l'extension a LU le pseudo (jamais un compte « non identifié » nommé).
export const comptesIdentifies = (liste) => (Array.isArray(liste) ? liste.filter((c) => c && !c.nonIdentifie) : null);

// ── (19 déc., onglets-sites) LES COMPTES D'UN SITE À RELIRE : ceux dont la dernière lecture (`lireCapturesDetail().by`) a plus de
// 24 h (la règle « à relire » de src/comptesLies.js et de <enligne-regle>) ou n'a jamais eu lieu — c'est ce qui met leurs annonces
// « à confirmer ». Du plus ancien au plus récent, `max` au plus. `lus` pas su ⇒ null (on ne dit pas « à relire » sans le savoir).
//   rend null · { n, liste: [{ uid, login, lu }] } (lu : ms ou null = jamais lu)
export const COMPTE_A_RELIRE_MS = 24 * 3600e3;
export function comptesARelire(comptes, lus, maintenant = Date.now(), max = 3) {
  if (!Array.isArray(comptes) || !lus || typeof lus !== 'object') return null;
  const L = [];
  for (const c of comptes) {
    if (!c || c.vinted_user_id == null) continue;
    const t = Number(lus[String(c.vinted_user_id)]);
    const lu = Number.isFinite(t) && t > 0 ? t : null;
    if (lu == null || maintenant - lu > COMPTE_A_RELIRE_MS) L.push({ uid: String(c.vinted_user_id), login: String(c.login || ''), lu });
  }
  L.sort((a, b) => (a.lu == null ? -Infinity : a.lu) - (b.lu == null ? -Infinity : b.lu));
  return { n: L.length, liste: L.slice(0, Math.max(0, max)) };
}

// LES CASES « EN ATTENTE SUR CE SITE » (19 déc.) : seulement ce qui a un propriétaire pour CE site (une case toujours « — » parce
// qu'aucun écran ne compte ce site ne s'écrit pas : ce n'est pas « pas su », c'est « pas compté »). Ordre : envoyer, retirer,
// répondre aux offres, aux messages, puis les articles en ligne.
export const CASES_SITE = Object.freeze({
  vinted: Object.freeze(['ventes', 'achats', 'offres', 'messages', 'annonces']),
  // (22 déc., lbc-vc-niveau, §2.11 « les mêmes informations ») + Messages : leurs non lus ont maintenant un propriétaire.
  //   + Offres (Leboncoin) : les offres des fils comptées par Aujourd'hui (`vrm_offres_sans_reponse.parSite.leboncoin`).
  //   + Achats (22 déc.) : les retraits de CE site, le nombre d'Achats sous ce site (`vrm_colis_retirer.parSite`, src/retirerSite.js).
  leboncoin: Object.freeze(['ventes', 'achats', 'offres', 'messages', 'annonces']),
  vestiaire: Object.freeze(['ventes', 'achats', 'offres', 'messages', 'annonces']),
});
