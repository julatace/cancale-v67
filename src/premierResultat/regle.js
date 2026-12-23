// ═══════════════════════════════════════════════════════════════════════════
// « TON PREMIER RÉSULTAT » — LA RÈGLE (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (conseil d'une vidéo qu'il veut appliquer) : « Dans un SaaS, une règle passe avant tout : donner un premier
// résultat avant de demander quoi que ce soit (avant le paywall). » Mesuré avant (docs/passation/2026-12-22-premier-
// resultat.md) : « Ton offre » était l'étape 2 sur 4 de « Bien démarrer », AVANT l'extension et avant tout chiffre.
//
// Désormais : dès que la première lecture de Vinted a abouti, « Bien démarrer » montre CE qu'elle a lu, puis seulement
// l'offre. Chaque chiffre est LU sur SES lignes par les règles de toujours (§11, aucune seconde règle ici) :
//   · en ligne = la règle « en ligne » de l'app (`lireLignesEnLigne`, App.jsx), passée déjà tranchée : `enLigne` ;
//   · vendu ce mois = VENDU (`ventesFaites`, api/_lib/ventes-regle.js — la recopie exacte d'App.jsx), mois de Paris ;
//   · dorment = parmi les annonces EN LIGNE, celles mises en ligne il y a plus de 30 jours (date Vinted de l'annonce,
//     `created_at_ts`, sinon l'heure de sa photo : les sources de `dateMiseEnLigneMs`) ;
//   · mis en favori = parmi les annonces EN LIGNE, celles qui ont au moins un favori (`favourite_count`). VRM ne sait
//     pas si une offre est déjà partie : il ne dit pas « sans offre » (un chiffre qu'on ne peut pas vérifier, §2.7) ;
//   · argent en attente = le porte-monnaie lu (`fetchWalletEscrow`, App.jsx : `escrow`, sinon `pending_balance`).
// Trois états partout (§5) : `undefined` on lit · `null` pas su (« — ») · un nombre lu. Un total partiel le dit
// (`auMoins`), jamais présenté complet. Rien n'est jamais inventé : 0 n'est écrit que s'il est LU.
// JS pur, sans React ni lecture : scripts/audit-premier-resultat.cjs l'exécute (et le mute).
// ═══════════════════════════════════════════════════════════════════════════
import { ventesFaites, ymDeTs } from '../../api/_lib/ventes-regle.js';
import { LIMITES_OFFRES } from '../../api/_lib/plan-offres.js';

export const JOURS_DORT = 30;
const JOUR_MS = 864e5;
export const CHIFFRES_RESULTAT = Object.freeze(['enLigne', 'vendu', 'dorment', 'favoris', 'attente']);

const nombreLu = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const ms = (v) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };

// La date de mise en ligne d'une annonce Vinted : les sources de `dateMiseEnLigneMs` (App.jsx), dans le même ordre.
export function dateEnLigne(it) {
  if (!it || typeof it !== 'object') return null;
  const t = ms(it.created_at_ts) ?? ms(it.createdTs);
  if (t != null) return t;
  const hr = it.photo && it.photo.high_resolution;
  return hr ? ms(hr.timestamp) : null;
}
// Les favoris d'une annonce, LUS (`null` = le champ n'est pas là : pas su, jamais 0).
export function favorisDe(it) {
  if (!it || typeof it !== 'object') return null;
  const v = Number.isFinite(it.favourite_count) ? it.favourite_count : (Number.isFinite(it.favourites_count) ? it.favourites_count : null);
  return v != null && v >= 0 ? v : null;
}

// `enLigne` : { items: [...annonces en ligne], partiel: bool } tel que la règle « en ligne » le rend ; `null` = pas su ;
// `undefined` = on lit. Rend { enLigne, dorment, favoris }, chacun { n, auMoins } · null · undefined.
export function resumerAnnonces(enLigne, maintenant = Date.now()) {
  if (enLigne === undefined) return { enLigne: undefined, dorment: undefined, favoris: undefined };
  if (!enLigne || typeof enLigne !== 'object' || !Array.isArray(enLigne.items)) return { enLigne: null, dorment: null, favoris: null };
  const items = enLigne.items.filter((it) => it && typeof it === 'object');
  const partiel = enLigne.partiel === true;
  let dort = 0, sansDate = 0, fav = 0, sansFav = 0;
  for (const it of items) {
    const t = dateEnLigne(it);
    if (t == null) sansDate += 1; else if (maintenant - t > JOURS_DORT * JOUR_MS) dort += 1;
    const f = favorisDe(it);
    if (f == null) sansFav += 1; else if (f > 0) fav += 1;
  }
  // Toutes les dates manquent ⇒ « pas su » (jamais « 0 qui dorment ») ; quelques-unes ⇒ « au moins ».
  const juge = (n, manque) => (items.length && manque === items.length ? null : { n, auMoins: partiel || manque > 0 });
  return { enLigne: { n: items.length, auMoins: partiel }, dorment: juge(dort, sansDate), favoris: juge(fav, sansFav) };
}

// VENDU ce mois-ci (mois de Paris), par LA règle des ventes faites. `commandes` : les ventes Vinted lues (`_acc` posé) ;
// `null` pas su · `undefined` on lit. `importEnCours` : l'import du passé n'a pas fini ⇒ « au moins ».
export function venduDuMois(commandes, { maintenant = Date.now(), importEnCours = false } = {}) {
  if (commandes === undefined) return undefined;
  if (!Array.isArray(commandes)) return null;
  const ym = ymDeTs(maintenant);
  const r = ventesFaites({ vinted: commandes });
  let eur = 0, n = 0;
  for (const l of r.lignes || []) if (l && l.plateforme === 'Vinted' && ymDeTs(l.ts) === ym) { eur += Number(l.eur) || 0; n += 1; }
  const manque = (r.nonComptees || []).some((x) => x && (x.ts == null || ymDeTs(x.ts) === ym));
  return { eur: Math.round(eur * 100) / 100, n, auMoins: !!importEnCours || manque };
}

// L'argent en attente : le résultat de `fetchWalletEscrow` ({ total, accounts, autreDevise }). Aucun porte-monnaie LU
// (`accounts` 0, ou lecture ratée) ⇒ `null` (« — »), jamais 0 €. Un solde en autre devise : écarté, « au moins ».
export function attenteDe(w, nComptes = null) {
  if (w === undefined) return undefined;
  if (!w || typeof w !== 'object' || !(Number(w.accounts) > 0) || nombreLu(Number(w.total)) == null) return null;
  const autre = Array.isArray(w.autreDevise) && w.autreDevise.length > 0;
  const manque = Number.isInteger(nComptes) && nComptes > Number(w.accounts);
  return { eur: Math.round(Number(w.total) * 100) / 100, auMoins: autre || manque };
}

// Quand le montrer : la première lecture de Vinted a ABOUTI (`donneesArrivees(...).etat === 'fait'`, src/parcoursNouveau/
// regle.js) — rien d'autre. Un vendeur qui ne vend pas sur Vinted : pas de premier résultat (VRM ne lit pas ici ses autres
// sites), `inutile`.
export function etatResultat(donnees, sites = ['vinted']) {
  const s = Array.isArray(sites) && sites.length ? sites : ['vinted'];
  if (!s.includes('vinted')) return 'inutile';
  if (!donnees || typeof donnees !== 'object') return 'attend';
  if (donnees.etat === 'fait') return 'lu';
  if (donnees.etat === 'passu') return 'passu';
  return 'attend';
}

// Ce que VRM peut faire de SES chiffres, et ce que chaque offre en fait (les nombres viennent de LIMITES_OFFRES, jamais
// écrits ici). Une ligne seulement pour un chiffre LU et non nul : « 12 articles dorment : VRM peut les republier ».
//   gratuit : le quota de l'offre Gratuit (par mois) ; abo : 'tous' (Extension et Tout VRM : sans limite).
export function actionsPossibles(chiffres) {
  const L = LIMITES_OFFRES.gratuit;
  const out = [];
  const d = chiffres && chiffres.dorment;
  if (d && d.n > 0) out.push({ cle: 'republier', n: d.n, auMoins: !!d.auMoins, gratuit: Math.min(d.n, L.republications), quota: L.republications, abo: LIMITES_OFFRES.extension.republications == null ? 'tous' : LIMITES_OFFRES.extension.republications });
  const f = chiffres && chiffres.favoris;
  if (f && f.n > 0) out.push({ cle: 'favoris', n: f.n, auMoins: !!f.auMoins, gratuit: Math.min(f.n, L.favoris), quota: L.favoris, abo: LIMITES_OFFRES.extension.favoris == null ? 'tous' : LIMITES_OFFRES.extension.favoris });
  return out;
}

// Le premier résultat entier. `lu` : { enLigne, commandes, wallet, nComptes } (les lectures, trois états chacune) ;
// `lu.commandesPartiel` : un compte n'a pas encore de ventes lues ; `importEnCours` (bool) : l'import du passé avance. Rend { etat, chiffres: { enLigne, vendu, dorment, favoris, attente }, actions }.
export function premierResultat({ etat = 'lu', lu = {}, importEnCours = false, maintenant = Date.now() } = {}) {
  const a = resumerAnnonces(lu.enLigne, maintenant);
  const chiffres = { enLigne: a.enLigne, vendu: venduDuMois(lu.commandes, { maintenant, importEnCours: !!importEnCours || lu.commandesPartiel === true }), dorment: a.dorment, favoris: a.favoris, attente: attenteDe(lu.wallet, lu.nComptes) };
  return { etat, chiffres, actions: actionsPossibles(chiffres) };
}

// Le texte d'un chiffre, pour l'écran : `undefined` ⇒ « … » (on lit) ; `null` ⇒ « — » ; sinon le nombre (ou le montant)
// formaté par `fmt`, précédé de « au moins » quand c'est partiel (la clé `pres.auMoins`).
export function texteChiffre(c, { montant = false, fmtNombre = String, fmtMontant = String, tr = (k, v) => k } = {}) {
  if (c === undefined) return { texte: '…', etat: 'lecture' };
  if (c === null) return { texte: '—', etat: 'passu' };
  // « Au moins 0,00 € » ne se dit jamais (§5) : un montant partiel à zéro n'est pas su.
  if (montant && c.auMoins && !(c.eur > 0)) return { texte: '—', etat: 'passu' };
  const v = montant ? fmtMontant(c.eur) : fmtNombre(c.n);
  return { texte: c.auMoins ? tr('pres.auMoins', { v }) : v, etat: 'lu' };
}
