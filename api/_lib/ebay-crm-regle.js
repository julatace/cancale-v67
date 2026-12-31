// ─────────────────────────────────────────────────────────────────────────────
// LE CRM eBAY — LES RÈGLES PURES (28 nov. 2026, lot ebay-crm).
// Julien : « copie les CRM eBay » (3Dsellers, eDesk, ChannelReply, Seller Hub).
// Ce fichier ne fait AUCUN appel : il est lu par la route (api/_lib/ebay-crm.js)
// ET par l'app (src/crm/…) — UNE règle, un seul propriétaire (§5, §11).
//
// ⚠️ L'IDENTITÉ D'UN ACHETEUR = l'identifiant de SON compte eBay
//   (`buyer.username` de l'API Fulfillment, `SenderID` / `CommentingUser` /
//   `buyerLoginName` ailleurs). Un identifiant eBay est unique sur eBay et ne
//   dépend pas de la casse. JAMAIS le nom, l'adresse, le titre ni une
//   ressemblance : 50 acheteurs nommés « Jean Martin » restent 50 acheteurs
//   (`audit-ebay-crm.cjs` I1). Un identifiant illisible ⇒ '' ⇒ rattaché à
//   personne (mieux vaut un blanc qu'un faux).
// ─────────────────────────────────────────────────────────────────────────────
import { etatCommandeEbay } from './ebay-etat-commande.js';

// Un identifiant de compte eBay : lettres, chiffres, « . _ - * » (les pseudos
// masqués d'eBay portent des « * »), 1 à 64 signes. Rendu en minuscules.
export function cleAcheteur(v) {
  const s = String(v == null ? '' : v).trim();
  return /^[A-Za-z0-9._*-]{1,64}$/.test(s) ? s.toLowerCase() : '';
}
// Les pseudos MASQUÉS (« j***n ») ne désignent personne de façon sûre : eBay
// masque plusieurs comptes de la même façon. Jamais regroupés.
export const acheteurMasque = (v) => String(v == null ? '' : v).includes('*');
export const memeAcheteur = (a, b) => { const x = cleAcheteur(a); return !!x && !acheteurMasque(x) && x === cleAcheteur(b); };
export const acheteurDeCommande = (o) => cleAcheteur(o && o.buyer && o.buyer.username);

// ── Les automatismes (C3 messages, C4 évaluation automatique) ─────────────────
// Chacun ÉTEINT par défaut. Allumé, il ne regarde que les commandes CRÉÉES après
// l'instant où il a été allumé (`depuis`) : allumer ne relance jamais tout
// l'historique. Une fois par commande (journal `faits`), jamais sur un retour,
// un litige, une annulation, un remboursement, ni pour un acheteur exclu.
export const AUTOMATISMES = Object.freeze(['apresVente', 'expedition', 'livraison', 'demandeEval', 'evalAuto']);
export const AUTO_MESSAGE = Object.freeze(['apresVente', 'expedition', 'livraison', 'demandeEval']);
export const VARIABLES = Object.freeze(['acheteur', 'article', 'suivi', 'prenom']);
// (9 déc., lot message-vente-source) {prenom} est FACULTATIF : le prénom de l'acheteur s'il est LU
// (`prenomAcheteur`), sinon il disparaît avec l'espace qui le précède (« Bonjour {prenom}, » ⇒ « Bonjour, »).
// Jamais deviné depuis le pseudo, jamais un nom de famille pris pour un prénom.
export const VARIABLES_FACULTATIVES = Object.freeze(['prenom']);
// Le prénom LU sur la commande : le nom d'inscription de l'acheteur (`buyer.buyerRegistrationAddress.fullName`,
// API Fulfillment) — jamais le destinataire du colis (un cadeau porte le nom d'un autre). Deux mots au moins, le
// premier en lettres, ni tout en capitales (« MARTIN Jean » : on ne sait pas lequel est le prénom ⇒ null).
export function prenomAcheteur(order) {
  const b = order && order.buyer && order.buyer.buyerRegistrationAddress;
  const n = String((b && b.fullName) || '').replace(/\s+/g, ' ').trim();
  const mots = n.split(' ');
  if (mots.length < 2) return null;
  const p = mots[0];
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]{1,29}$/.test(p)) return null;
  if (p === p.toUpperCase()) return null;
  return p.charAt(0).toUpperCase() + p.slice(1);
}
// Un lien externe (adresse web, domaine) : jamais dans un message automatique (eBay l'interdit ; §3 « sans lien »).
export const lienExterne = (t) => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|fr|net|org|io|me|ly|be|de|es|it|co|shop|store)\b)/i.test(String(t == null ? '' : t));
export const TEXTES_MAX = 5;
export const LONGUEUR_MESSAGE = 2000;
export const LONGUEUR_EVALUATION = 80;     // eBay : 80 caractères pour une évaluation et pour sa réponse
export const LONGUEUR_SUJET = 100;
export const DELAI_DEFAUT = Object.freeze({ apresVente: 0, expedition: 0, livraison: 1, demandeEval: 3, evalAuto: 0 });   // en jours (0 = au passage suivant)
export const DELAI_MAX_J = 30;
export const ENVOIS_PAR_PASSAGE = 6;
export const ENVOIS_PAR_JOUR = 30;

export const variablesDe = (t) => [...new Set([...String(t == null ? '' : t).matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1]))];
// Remplit {acheteur} {article} {suivi}. Une variable demandée mais pas sue ⇒ null
// (le texte ne part pas avec un trou, ni avec un « {suivi} » brut).
export function remplir(texte, vars) {
  const t = String(texte == null ? '' : texte);
  const absente = (v) => { const val = vars && vars[v]; return val == null || String(val).trim() === ''; };
  for (const v of variablesDe(t)) {
    if (!VARIABLES.includes(v)) return null;
    if (absente(v) && !VARIABLES_FACULTATIVES.includes(v)) return null;
  }
  return t.replace(/[ \t]?\{([a-zA-Z]+)\}/g, (m, v) => (absente(v) ? '' : m.replace(/\{[a-zA-Z]+\}/, String(vars[v]).trim())));
}
// Un texte acceptable pour un réglage : non vide, borné, variables connues.
// `sansLien` : un message AUTOMATIQUE ne porte aucun lien externe.
export function texteValide(t, max = LONGUEUR_MESSAGE, { sansLien = false } = {}) {
  const s = String(t == null ? '' : t).trim();
  return !!s && s.length <= max && variablesDe(s).every((v) => VARIABLES.includes(v)) && !(sansLien && lienExterne(s));
}
// Une version AU HASARD parmi celles qui peuvent se remplir (jamais toujours la
// première). `aleatoire` ∈ [0, 1[ (injecté : un banc le fixe). Rien de remplissable ⇒ null.
export function choisirTexte(textes, vars, aleatoire = Math.random()) {
  const possibles = (Array.isArray(textes) ? textes : []).map((t, i) => ({ i, t: remplir(t, vars) })).filter((x) => x.t && x.t.trim());
  if (!possibles.length) return null;
  const k = Math.min(possibles.length - 1, Math.max(0, Math.floor(Number(aleatoire) * possibles.length) || 0));
  return possibles[k];
}

const ent = (v, min, max, def) => { const n = Number(v); return Number.isInteger(n) && n >= min && n <= max ? n : def; };
// Les réglages lus (ou absents) ⇒ une forme sûre : tout éteint par défaut.
export function normaliserReglages(d) {
  const src = d && typeof d === 'object' && d.auto && typeof d.auto === 'object' ? d.auto : {};
  const auto = {};
  for (const k of AUTOMATISMES) {
    const a = src[k] && typeof src[k] === 'object' ? src[k] : {};
    const max = k === 'evalAuto' ? LONGUEUR_EVALUATION : LONGUEUR_MESSAGE;
    const textes = (Array.isArray(a.textes) ? a.textes : []).filter((t) => texteValide(t, max, { sansLien: true })).map((t) => String(t).trim()).slice(0, TEXTES_MAX);
    const depuis = Number.isSafeInteger(a.depuis) && a.depuis > 0 ? a.depuis : null;
    auto[k] = {
      actif: a.actif === true && textes.length > 0 && depuis != null,
      depuis, textes,
      delaiJ: ent(a.delaiJ, 0, DELAI_MAX_J, DELAI_DEFAUT[k]),
      ...(k === 'evalAuto' ? {} : { sujet: String(a.sujet || '').trim().slice(0, LONGUEUR_SUJET) }),
    };
  }
  const modeles = (Array.isArray(d && d.modeles) ? d.modeles : [])
    .filter((m) => m && /^[a-z0-9-]{1,40}$/.test(String(m.id || '')) && String(m.nom || '').trim() && texteValide(m.texte))
    .slice(0, 50).map((m) => ({ id: String(m.id), nom: String(m.nom).trim().slice(0, 60), texte: String(m.texte).trim() }));
  return { version: 1, auto, modeles };
}

// ── La liste d'exclusion (C6), TOUTES plateformes ─────────────────────────────
// Une entrée = (site, identifiant de compte sur ce site). eBay : le pseudo ;
// Vinted : l'identifiant de membre (chiffres, lu dans un lien de profil) ;
// Leboncoin / Vestiaire : l'identifiant de leur profil. Jamais un nom.
export const SITES_EXCLUSION = Object.freeze(['ebay', 'vinted', 'leboncoin', 'vestiaire']);
export function cleExclusion(site, id) {
  const s = String(site || '');
  if (!SITES_EXCLUSION.includes(s)) return '';
  if (s === 'ebay') { const c = cleAcheteur(id); return c && !acheteurMasque(c) ? c : ''; }
  let v = String(id == null ? '' : id).trim();
  // Un lien de profil collé : on n'en garde que l'identifiant.
  const m = s === 'vinted' ? /\/member\/(\d{1,20})/.exec(v) : s === 'leboncoin' ? /\/profil\/([A-Za-z0-9-]{6,64})/.exec(v) : /\/profile\/([A-Za-z0-9_-]{1,64})/.exec(v);
  if (m) v = m[1];
  if (s === 'vinted') return /^\d{1,20}$/.test(v) ? v : '';
  return /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v.toLowerCase() : '';
}
// (23 déc., ext-mesure — Julien : « exclure un acheteur ») Une entrée Vinted peut porter `compte` : le n° du compte Vinted
// du vendeur pour lequel l'exclusion vaut (SON choix « sur ce compte ») ; absent = sur TOUS ses comptes. Deux entrées du même
// membre (une pour tous, une pour un compte) coexistent ; « réintégrer » retire celle qu'il touche.
// <exclusion-membre-regle>
function exclusionCompte(site, c) { const v = String(c == null ? '' : c).trim(); return site === 'vinted' && /^\d{1,20}$/.test(v) ? v : ''; }
// (30 déc. — Julien : « on peut mettre indéfiniment ou juste aujourd'hui ») Une entrée peut porter `jusqua` (ms) : l'exclusion
// « aujourd'hui seulement » finit à minuit, heure de Paris (posée par le serveur, `finJourParis`). Passée, elle ne compte plus
// NULLE PART (moteurs, files, aperçu) : le membre est recontacté le lendemain. Sans `jusqua` (ou illisible) : pour toujours.
function exclusionActive(e, t) { const j = Number(e && e.jusqua); return !(j > 0) || j > (Number.isFinite(t) ? t : Date.now()); }
// La liste d'un site, PRÊTE pour UN compte (les entrées « tous » et celles de CE compte) ; `liste` illisible ⇒ null (pas su).
function exclusPourCompte(liste, site, compte, t = Date.now()) {
  if (!Array.isArray(liste)) return null;
  const c = exclusionCompte(site, compte), out = new Set();
  for (const e of liste) {
    if (!e || e.site !== site || !exclusionActive(e, t)) continue;
    const id = String(e.id == null ? '' : e.id).trim();
    if (!id) continue;
    const ec = exclusionCompte(site, e.compte);
    if (!ec || (c && ec === c)) out.add(site === 'vinted' ? id : id.toLowerCase());
  }
  return out;
}
// (28 déc., lot exclus — Julien : « exclure des personnes aux favoris, en mettant le pseudo de la personne ») UN PSEUDO TAPÉ.
// Une entrée Vinted peut porter `pseudo` (son login Vinted, comparé sans casse ni espaces, « @ » de tête retiré) : tant que
// son numéro de membre n'est pas connu (`id` vide), c'est le pseudo qui le désigne ; dès qu'un favori montre ce pseudo AVEC
// son numéro, le numéro est posé sur l'entrée (`resoudrePseudoExclu`) et il reste la vraie identité — un pseudo change, le
// numéro jamais. Les deux désignent : un pseudo exclu n'est jamais « réintégré » parce qu'il a changé de numéro.
function pseudoVinted(v) { const s = String(v == null ? '' : v).trim().replace(/^@+/, ''); return /^[A-Za-z0-9._-]{1,64}$/.test(s) ? s.toLowerCase() : ''; }
// Les pseudos exclus pour UN compte ; `liste` illisible ⇒ null.
function pseudosExclusPourCompte(liste, compte, t = Date.now()) {
  if (!Array.isArray(liste)) return null;
  const c = exclusionCompte('vinted', compte), out = new Set();
  for (const e of liste) {
    if (!e || e.site !== 'vinted' || !exclusionActive(e, t)) continue;
    const p = pseudoVinted(e.pseudo);
    if (!p) continue;
    const ec = exclusionCompte('vinted', e.compte);
    if (!ec || (c && ec === c)) out.add(p);
  }
  return out;
}
// Les pseudos dont le numéro n'est PAS encore connu (aucune entrée de ce pseudo n'a d'`id`) : ceux qu'un favori doit résoudre.
function pseudosSansNumero(liste, t = Date.now()) {
  if (!Array.isArray(liste)) return new Set();
  const out = new Set();
  for (const e of liste) { if (!e || e.site !== 'vinted' || !exclusionActive(e, t)) continue; const p = pseudoVinted(e.pseudo); if (p && !/^\d{1,20}$/.test(String(e.id == null ? '' : e.id).trim())) out.add(p); }
  return out;
}
// Ce membre Vinted est-il exclu pour CE compte ? true · false · null (liste pas lue, ou membre illisible : l'appelant S'ABSTIENT).
// `pseudo` (facultatif) : le pseudo LU avec ce membre (le favori, la conversation) — un pseudo exclu le désigne aussi.
function membreVintedExclu(liste, compte, membre, pseudo = '', t = Date.now()) {
  const m = String(membre == null ? '' : membre).trim(), p = pseudoVinted(pseudo);
  const s = exclusPourCompte(liste, 'vinted', compte, t);
  if (s === null) return null;
  const idLu = /^\d{1,20}$/.test(m);
  if (idLu && s.has(m)) return true;
  if (p && pseudosExclusPourCompte(liste, compte, t).has(p)) return true;
  return idLu ? false : null;
}
// Le numéro de membre vu AVEC un pseudo exclu (un favori qui porte les deux) : posé sur chaque entrée de ce pseudo qui n'en a
// pas. Rend la liste neuve, ou null si rien ne change (jamais un numéro remplacé : la première identité vue reste).
function resoudrePseudoExclu(liste, pseudo, membre) {
  const p = pseudoVinted(pseudo), m = String(membre == null ? '' : membre).trim();
  if (!Array.isArray(liste) || !p || !/^\d{1,20}$/.test(m)) return null;
  let change = false;
  const l = liste.map((e) => { if (e && e.site === 'vinted' && pseudoVinted(e.pseudo) === p && !/^\d{1,20}$/.test(String(e.id == null ? '' : e.id).trim())) { change = true; return { ...e, id: m }; } return e; });
  return change ? l : null;
}
// </exclusion-membre-regle>
export function normaliserExclus(d, t = Date.now()) {
  const vus = new Set(), liste = [];
  for (const e of (Array.isArray(d && d.liste) ? d.liste : [])) {
    if (!exclusionActive(e, t)) continue;   // (30 déc.) une exclusion « aujourd'hui » passée : retirée de la liste
    const id = cleExclusion(e && e.site, e && e.id);
    const compte = exclusionCompte(e && e.site, e && e.compte);
    // (28 déc., lot exclus) Vinted : un PSEUDO tapé, avec ou sans numéro connu. Le numéro, s'il est là, reste la clé.
    const pseudo = e && e.site === 'vinted' ? pseudoVinted(e.pseudo) : '';
    const k = e && e.site + ':' + (id || '@' + pseudo) + ':' + compte;
    if ((!id && !pseudo) || vus.has(k)) continue;
    vus.add(k);
    const jusqua = Number.isSafeInteger(e && e.jusqua) && e.jusqua > 0 ? e.jusqua : 0;
    liste.push({ site: e.site, id, ...(pseudo ? { pseudo } : {}), ...(compte ? { compte } : {}), ...(jusqua ? { jusqua } : {}), note: String((e && e.note) || '').slice(0, 120), le: Number.isSafeInteger(e && e.le) ? e.le : null });
  }
  return { version: 1, liste: liste.slice(0, 5000) };
}
// (30 déc.) La fin d'une exclusion « aujourd'hui seulement » : le prochain minuit à Paris (heure d'été comprise), en ms.
const _heureParis = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(t)).map((x) => [x.type, x.value])); return { y: +p.year, m: +p.month, d: +p.day, ecart: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000 }; };
export function finJourParis(t = Date.now()) {
  const a = _heureParis(t), mur = Date.UTC(a.y, a.m - 1, a.d + 1, 0, 0, 0);
  let fin = mur - a.ecart;
  const b = _heureParis(fin); fin = mur - b.ecart;   // l'écart de l'instant visé (un passage à l'heure d'été la nuit même)
  return fin;
}
// `exclus` : la ligne lue. `undefined` (pas su) ⇒ `null` : l'appelant ne fait RIEN ; `null` (ligne absente) = liste vide.
// `compte` (Vinted) : l'exclusion « sur ce compte » ne vaut que pour lui ; sans compte, seules les entrées « tous » comptent.
export function estExclu(exclus, site, id, compte = '') {
  if (exclus === undefined) return null;
  const c = cleExclusion(site, id);
  if (!c) return null;   // un identifiant illisible : on ne sait pas ⇒ l'appelant s'abstient
  return exclusPourCompte(normaliserExclus(exclus).liste, site, compte).has(c);
}
export const exclusDuSite = (exclus, site, compte = '') => exclusPourCompte(normaliserExclus(exclus).liste, site, compte);
export { exclusionCompte, exclusionActive, exclusPourCompte, membreVintedExclu, pseudoVinted, pseudosExclusPourCompte, pseudosSansNumero, resoudrePseudoExclu };

// ── Ce qui interdit tout automatisme sur une commande ────────────────────────
// `blocages` : { commandes:Set(orderId), annonces:Set(itemId) } — retours,
// litiges de paiement, réclamations « objet non reçu », cas ouverts (un litige
// ne porte souvent que l'annonce : toute commande de cette annonce s'abstient).
export function raisonBlocage(order, blocages) {
  const e = etatCommandeEbay(order);
  if (e.kind === 'cancelled' || e.kind === 'refunded' || e.kind === 'review') return 'annulee-ou-remboursee';
  if (e.kind === 'payment') return 'pas-payee';
  if (!blocages) return 'litiges-pas-su';
  const id = String((order && order.orderId) || '');
  if (blocages.commandes && blocages.commandes.has(id)) return 'retour-ou-litige';
  for (const l of (order && Array.isArray(order.lineItems) ? order.lineItems : [])) {
    if (blocages.annonces && blocages.annonces.has(String(l.legacyItemId || ''))) return 'retour-ou-litige';
  }
  return null;
}

// Qu'est-ce qu'un automatisme peut faire de cette commande, MAINTENANT ?
// Rend { ok:true } ou { ok:false, raison, plusTard? } — `plusTard` : rien
// d'interdit, l'heure n'est pas venue (ou la livraison pas encore prouvée).
export function jugerAutomatisme({ quoi, order, reglage, faits, exclus, blocages, livreLe, maintenant }) {
  if (!reglage || reglage.actif !== true) return { ok: false, raison: 'eteint' };
  const id = String((order && order.orderId) || '');
  if (!id) return { ok: false, raison: 'commande-illisible' };
  if (faits && faits[id] && faits[id][quoi]) return { ok: false, raison: 'deja-fait' };
  const cree = Date.parse((order && order.creationDate) || '');
  if (!Number.isFinite(cree)) return { ok: false, raison: 'date-illisible' };
  if (cree < reglage.depuis) return { ok: false, raison: 'avant-allumage' };
  const acheteur = acheteurDeCommande(order);
  if (!acheteur || acheteurMasque(acheteur)) return { ok: false, raison: 'acheteur-illisible' };
  const ex = estExclu(exclus, 'ebay', acheteur);
  if (ex === null) return { ok: false, raison: 'exclusion-pas-sue' };
  if (ex) return { ok: false, raison: 'exclu' };
  const b = raisonBlocage(order, blocages);
  if (b) return { ok: false, raison: b };
  const etat = etatCommandeEbay(order);
  const jour = 86400000, delai = (reglage.delaiJ || 0) * jour;
  if (quoi === 'apresVente' || quoi === 'evalAuto') {
    // « Quand il a payé » : PAYÉE (raisonBlocage a écarté le reste).
    return maintenant - cree >= delai ? { ok: true } : { ok: false, raison: 'pas-encore', plusTard: true };
  }
  if (quoi === 'expedition') return etat.expedie ? { ok: true } : { ok: false, raison: 'pas-expediee', plusTard: true };
  if (quoi === 'livraison' || quoi === 'demandeEval') {
    if (!etat.expedie) return { ok: false, raison: 'pas-expediee', plusTard: true };
    // La livraison se PROUVE (ActualDeliveryTime lu chez eBay) : « pas su » ne vaut pas « livrée ».
    if (!Number.isFinite(livreLe)) return { ok: false, raison: 'livraison-pas-prouvee', plusTard: true };
    return maintenant - livreLe >= delai ? { ok: true } : { ok: false, raison: 'pas-encore', plusTard: true };
  }
  return { ok: false, raison: 'inconnu' };
}

// ── LA FICHE ACHETEUR (C1) ────────────────────────────────────────────────────
const centimes = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
export function commandesDeAcheteur(orders, acheteur) {
  const c = cleAcheteur(acheteur);
  if (!c || acheteurMasque(c)) return [];
  return (Array.isArray(orders) ? orders : []).filter((o) => o && typeof o.orderId === 'string' && acheteurDeCommande(o) === c);
}
// Les achats d'un acheteur chez lui, et leur montant. Le total ne compte que les
// commandes payées, ni annulées ni remboursées, EN EUROS ; une autre devise est
// écartée et DITE (jamais convertie), un montant illisible est nommé (« sur N »).
export function resumeAchats(commandes) {
  let eur = 0, nEur = 0, illisibles = 0; const autres = {}; const lignes = [];
  for (const o of commandes) {
    const e = etatCommandeEbay(o);
    const t = o.pricingSummary && o.pricingSummary.total;
    const l0 = Array.isArray(o.lineItems) && o.lineItems[0] ? o.lineItems[0] : {};
    lignes.push({ orderId: o.orderId, date: o.creationDate || null, titre: String(l0.title || '').slice(0, 120), itemId: String(l0.legacyItemId || ''), n: Array.isArray(o.lineItems) ? o.lineItems.length : 0,
      montant: t && Number.isFinite(centimes(t.value)) ? (centimes(t.value) / 100).toFixed(2) : null, devise: t && /^[A-Z]{3}$/.test(String(t.currency || '')) ? t.currency : null,
      etat: { label: e.label, kind: e.kind }, compte: o._compte || 'principal' });
    if (['cancelled', 'refunded', 'review', 'payment'].includes(e.kind)) continue;
    if (!t || !Number.isFinite(centimes(t.value)) || !/^[A-Z]{3}$/.test(String(t.currency || ''))) { illisibles++; continue; }
    if (t.currency === 'EUR') { eur += centimes(t.value); nEur++; } else autres[t.currency] = (autres[t.currency] || 0) + 1;
  }
  lignes.sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0));
  return { commandes: lignes, total: { eur: nEur ? (eur / 100).toFixed(2) : null, nCompte: nEur, illisibles, autresDevises: Object.entries(autres).map(([devise, n]) => ({ devise, n })) } };
}
// (9 déc., lot ebay-paiements-fideles) LES ACHETEURS QUI REVIENNENT — INFORMATION SEULE.
// Un achat = une commande PAYÉE de CET identifiant eBay (jamais un nom), pas annulée ; un paiement
// pas confirmé ou une annulation en cours n'est pas compté, il est NOMMÉ (`aVerifier`). Deux achats ou
// plus ⇒ `revient`. Les dates sont celles des commandes, la plus ancienne d'abord.
// ⚠️ Julien a REFUSÉ toute action vers les anciens acheteurs (segments, offres, relances : §3,
// 11 oct. et 28 nov.) : cette règle ne déclenche RIEN, elle ne sert qu'à l'affichage.
export const SEUIL_REVIENT = 2;
export function fideliteAcheteur(commandes) {
  const dates = []; let aVerifier = 0;
  const vues = new Set();
  for (const o of (Array.isArray(commandes) ? commandes : [])) {
    if (!o || typeof o.orderId !== 'string' || vues.has(o.orderId)) continue;
    vues.add(o.orderId);
    const k = etatCommandeEbay(o).kind;
    if (k === 'cancelled') continue;
    // Paiement pas confirmé, ou annulation en cours : pas su ⇒ pas compté, NOMMÉ.
    const annulationEnCours = !['', 'NONE_REQUESTED', 'CANCEL_REJECTED'].includes(String((o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase());
    if (k === 'payment' || annulationEnCours) { aVerifier++; continue; }
    const t = Date.parse(o.creationDate || '');
    dates.push(Number.isFinite(t) ? new Date(t).toISOString() : null);
  }
  dates.sort((a, b) => (a ? Date.parse(a) : Infinity) - (b ? Date.parse(b) : Infinity));
  return { achats: dates.length, dates, aVerifier, revient: dates.length >= SEUIL_REVIENT };
}
// L'annuaire : un acheteur par identifiant (jamais par nom), le plus récent d'abord.
// `q` cherche dans l'IDENTIFIANT seulement (une proposition ; c'est son toucher qui ouvre la fiche).
// Chaque acheteur porte sa fidélité (achats, dates, `revient`) — information seule.
export function annuaireAcheteurs(orders, q = '', max = 200) {
  const par = new Map();
  const qq = String(q || '').trim().toLowerCase();
  for (const o of (Array.isArray(orders) ? orders : [])) {
    const c = acheteurDeCommande(o);
    if (!c || acheteurMasque(c)) continue;
    if (qq && !c.includes(qq)) continue;
    const x = par.get(c) || { acheteur: String(o.buyer.username).trim(), n: 0, dernier: 0, comptes: new Set(), commandes: [] };
    x.n++; x.dernier = Math.max(x.dernier, Date.parse(o.creationDate || '') || 0); x.comptes.add(o._compte || 'principal'); x.commandes.push(o);
    par.set(c, x);
  }
  return [...par.values()].sort((a, b) => b.dernier - a.dernier || a.acheteur.localeCompare(b.acheteur)).slice(0, max)
    .map((x) => { const f = fideliteAcheteur(x.commandes); return { acheteur: x.acheteur, n: x.n, dernier: x.dernier ? new Date(x.dernier).toISOString() : null, comptes: [...x.comptes], achats: f.achats, dates: f.dates.slice(-12), aVerifier: f.aVerifier, revient: f.revient }; });
}
