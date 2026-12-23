// ═══════════════════════════════════════════════════════════════════════════
// LE PARRAINAGE À 20 % — LA RÈGLE (25 nov. 2026, décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Mot pour mot : « dès qu'une personne me ramène 1 client, le client économise
// 10 % le premier mois et le parrain touche 20 % de ce que je perçois tous les
// mois tant que son filleul paye ». Versement : « Il choisit s'il veut payer son
// abonnement avec ou s'il veut le virement ». L'ancien mois offert (au parrain ET
// au filleul) était devenu « 1 semaine offerte » (25 nov.) — RETIRÉE le 22 déc. (« c'est juste les 20 % »),
// EN PLUS de la nouvelle règle (interprétation écrite dans
// docs/passation/2026-11-25-parrainage-20.md). Les mois déjà gagnés restent acquis.
//
// Ce fichier ne lit RIEN et n'écrit RIEN : des fonctions pures, appelées par le
// webhook Stripe, la route `mode=parrainage`, l'administration de Julien et
// l'export RGPD (une règle, un propriétaire). Lectures/écritures :
// api/_lib/parrainage-gains.js ; tables : supabase/migrations/049-parrainage-20.sql.
//
// LE GAIN DU PARRAIN :
//   · 20 % (`POURCENT_PARRAIN`) de CHAQUE facture d'abonnement réellement payée
//     par le filleul (mêmes filtres que les partenaires, `factureReelle` : payée,
//     > 0, EUR, `subscription_create` / `subscription_cycle`), en centimes
//     arrondis à l'INFÉRIEUR (16,99 € ⇒ 3,39 €) ;
//   · une facture = un gain au plus (clé : l'identifiant de facture) ;
//   · daté du PAIEMENT, DÛ 14 jours après (rétractation) ;
//   · rien avant le rattachement (rien de rétroactif) ; filleul parti ⇒ plus de
//     facture ⇒ plus de gain ; ce qui est gagné reste ;
//   · remboursement, litige, avoir : la règle des partenaires (`remboursementDe`,
//     `commissionNette` — proportionnelle à tout montant, donc à un pourcentage) :
//     tout rendu ou litige ⇒ annulé (gardé, dit) ; partiel ⇒ au prorata ;
//   · règle anti-abus refusée pour ce filleul (même carte, compte Vinted déjà vu…)
//     ⇒ ses gains sont annulés (`anti-abus`) ;
//   · un gain n'est réglé qu'une fois la vérification « pas soi-même » faite
//     (`credit_filleul_le` = « vérifié le » depuis le 22 déc.) : avant, il attend.
// LE RÈGLEMENT (choix du parrain, modifiable à tout moment) :
//   · « credit » (défaut) : les gains DUS sont crédités sur son solde client Stripe
//     (déduits de sa prochaine facture) ; sans client Stripe ⇒ en attente ;
//   · « virement » : les gains DUS s'accumulent ; VRM NE VERSE RIEN — Julien voit
//     « à verser » dès `SEUIL_VIREMENT_CENTIMES` (20 €) et note « Versé » ;
//   · le mode d'un gain est celui en vigueur à sa date d'échéance (`modeAuJour`) :
//     un changement de choix ne touche que les gains devenus dus APRÈS lui, et un
//     gain n'est jamais réglé deux fois.
// PLAFOND : aucun (22 déc. : plus de semaine offerte, donc plus de plafond). Les 20 % ne naissent que d'un
//   euro réellement payé par un autre client vérifié (pas soi-même : compte, e-mail, carte, compte Vinted) —
//   se parrainer soi-même coûterait 100 % pour en récupérer 20 %.
// LE FILLEUL : 3 jours d'essai (comme tous), puis −10 % (`REMISE_FILLEUL_POURCENT`) sur son 1er mois payé, par un
//   coupon Stripe (jamais cumulé avec un code partenaire : un compte est l'un OU
//   l'autre) — voir `COUPON_FILLEUL`.
// Ce qui sort vers le parrain : des NOMBRES, jamais l'identité d'un filleul.
// ═══════════════════════════════════════════════════════════════════════════
import {
  factureReelle, datePaiement, paiementsDeFacture, moisParis, remboursementDe, commissionNette,
  RAISONS_ANNULATION, DELAI_DUE_JOURS, RE_MOIS,
} from './partenaires-regle.js';
import { REGLAGES_AFFILIATION, baseHorsTaxes, dansLaDuree } from './affiliation-reglages.js';

export const POURCENT_PARRAIN = REGLAGES_AFFILIATION.pourcentParrain;   // (23 déc.) le réglage unique : api/_lib/affiliation-reglages.js
export const REMISE_FILLEUL_POURCENT = 10;
// (22 déc., Julien : « c'est juste les 20 %, c'est déjà énorme ») La SEMAINE OFFERTE est RETIRÉE, au parrain
// comme au filleul : plus aucun jour offert, quel que soit le paiement. `JOURS_OFFERTS` et `creditSemaine`
// n'existent plus ; ce qui a déjà été crédité reste acquis (CGV).
export const SEUIL_VIREMENT_CENTIMES = REGLAGES_AFFILIATION.seuilVersementCentimes;       // 50 € (Julien, 29 nov. : « à partir de 50 euros ») : en dessous, rien n'est « à verser »
export const MODES_REGLEMENT = ['credit', 'virement'];
export const MODE_DEFAUT = 'credit';
export const RAISONS_GAIN_ANNULE = [...RAISONS_ANNULATION, 'anti-abus'];
// Le coupon Stripe du filleul. ⚠️ PAS `duration=once` : chez Stripe un coupon « once »
// est consommé par la PREMIÈRE facture finalisée — celle à 0 € de l'essai gratuit (3 jours depuis le 15 déc., 7 avant).
// `repeating` 1 mois court depuis la souscription : il couvre la première facture payée
// (fin d'essai à J+3 — J+7 pour un essai d'avant le 15 déc. —, ou J0 sans essai) et jamais la suivante (J+30 au plus tôt).
export const COUPON_FILLEUL = { id: 'VRM_PARRAINAGE_10', percent_off: REMISE_FILLEUL_POURCENT, duration: 'repeating', duration_in_months: 1, name: 'Parrainage VRM : −10 % le 1er mois' };
export { DELAI_DUE_JOURS };

// 20 % d'un montant payé, en centimes, à l'inférieur.
export const gainDeFacture = (centimes) => (Number.isInteger(Number(centimes)) && Number(centimes) > 0 ? Math.floor((Number(centimes) * POURCENT_PARRAIN) / 100) : 0);
// Le gain qui compte (0 annulé, prorata d'un remboursement partiel) : LA règle des partenaires.
export const gainNet = (g) => commissionNette(g);

// LA DÉCISION. `parrainage` = la ligne { filleul, parrain, inscrit, refus } du filleul.
export function decisionGain({ facture, parrainage, existantes = [], signaux = [] }) {
  const r = factureReelle(facture);
  if (!r.ok) return { rien: r.raison };
  if (!parrainage || !parrainage.filleul || !parrainage.parrain) return { rien: 'pas-parraine' };
  if (parrainage.refus) return { rien: 'refuse' };
  const paye = datePaiement(facture);
  const inscrit = Date.parse(parrainage.inscrit || '');
  if (!Number.isFinite(inscrit) || paye < inscrit) return { rien: 'avant-rattachement' };
  if (!dansLaDuree(paye, inscrit)) return { rien: 'duree' };   // (23 déc.) à vie par défaut (AFFILIATION_DUREE_MOIS)
  if (existantes.some((g) => g && g.facture === facture.id)) return { rien: 'deja' };
  const base = baseHorsTaxes(facture);   // (23 déc.) le payé HORS TAXES, après réductions
  const montant = gainDeFacture(base);
  if (!(montant > 0)) return { rien: 'zero' };
  const p = paiementsDeFacture(facture);
  const ligne = {
    facture: facture.id, parrain: parrainage.parrain, filleul: parrainage.filleul,
    montant_centimes: montant, facture_centimes: base,
    paye_le: new Date(paye).toISOString(), mois: moisParis(paye),
    due_le: new Date(paye + DELAI_DUE_JOURS * 86400000).toISOString(),
    charge: p.charge, payment_intent: p.payment_intent,
    annulee_le: null, annulee_raison: null, rembourse_centimes: 0,
  };
  const rb = remboursementDe(signaux, ligne.facture_centimes);
  if (rb.total) { ligne.annulee_le = rb.le || ligne.paye_le; ligne.annulee_raison = rb.raison; }
  else if (rb.centimes > 0) ligne.rembourse_centimes = rb.centimes;
  return { creer: ligne };
}

// (29 nov., Julien) « quand une personne annule l'abonnement elle le garde jusqu'à la fin du mois mais le
// versement a déjà été fait, juste les prochains mois pas de paiement pas de versement » : un gain DÉJÀ
// crédité ou versé n'est jamais repris (ni annulé, ni réduit) ; seul ce qui n'est pas encore réglé l'est.
// Un parrain SANS abonnement en cours (`abonne === false`) ne peut rien recevoir en crédit : ses gains
// passent en virement (dès le seuil) — le choix « virement » est alors ajouté pour lui (`basculeVirement`).
export const STATUTS_ABONNE = ['active', 'past_due', 'trialing'];
export const estAbonne = (statut) => (statut === undefined ? undefined : statut === null ? false : STATUTS_ABONNE.includes(String(statut)));
// Le montant réellement crédité d'un gain (ce que Stripe a reçu), sinon son net.
export const crediteDe = (g) => (Number(g && g.credit_centimes) > 0 ? Number(g.credit_centimes) : gainNet(g) > 0 ? gainNet(g) : Number(g && g.montant_centimes) || 0);

// Le mode en vigueur à un instant : la dernière ligne de choix posée AVANT lui.
export function modeAuJour(choix = [], instantMs) {
  let mode = MODE_DEFAUT, le = -Infinity;
  for (const c of Array.isArray(choix) ? choix : []) {
    const t = Date.parse(c && c.le || '');
    if (!MODES_REGLEMENT.includes(c && c.mode) || !Number.isFinite(t)) continue;
    if (t <= instantMs && t >= le) { mode = c.mode; le = t; }
  }
  return mode;
}
export const modeActuel = (choix, maintenant = Date.now()) => modeAuJour(choix, maintenant);

// L'état d'un gain : 'annule' · 'attente' (pas encore dû) · 'verification' (dû, « pas soi-même »
// pas encore prouvé) · 'credite' · 'a-crediter' (mode crédit, en attente de son client Stripe)
// · 'a-verser' · 'verse' (versements de Julien répartis du plus ancien au plus récent).
export function etatsGains({ gains = [], choix = [], verifies = null, versements = [], maintenant = Date.now(), abonne = null }) {
  const tries = [...gains].filter((g) => g && g.facture).sort((a, b) => String(a.due_le).localeCompare(String(b.due_le)) || String(a.facture).localeCompare(String(b.facture)));
  let verse = (Array.isArray(versements) ? versements : []).reduce((s, v) => s + (Number(v && v.montant_centimes) || 0), 0);
  return tries.map((g) => {
    // (29 nov.) Crédité = réglé : le montant crédité chez Stripe, jamais repris (une annulation venue après ne le touche pas).
    if (g.credite_le) return { ...g, net: crediteDe(g), etat: 'credite', mode: 'credit' };
    const net = gainNet(g);
    const due = Date.parse(g.due_le || '');
    let etat, mode = null;
    if (g.annulee_le || !(net > 0)) etat = 'annule';
    else if (!(Number.isFinite(due) && due <= maintenant)) etat = 'attente';
    else if (verifies && !verifies.has(String(g.filleul))) etat = 'verification';
    else {
      mode = modeAuJour(choix, due);
      if (mode === 'credit' && abonne === false) mode = 'virement';   // (29 nov.) plus abonné : rien à créditer, virement
      if (mode === 'credit') etat = 'a-crediter';
      else if (verse >= net) { etat = 'verse'; verse -= net; }
      else etat = 'a-verser';
    }
    return { ...g, net, etat, mode };
  });
}

// ── LES CHIFFRES DU PARRAIN (des nombres, jamais qui) ───────────────────────
// actifs : Set des filleuls dont l'abonnement vit (null = pas su ⇒ « — »).
export function chiffresParrain({ gains = [], choix = [], verifies = null, versements = [], actifs = null, maintenant = Date.now(), limite = 120, rangs = null, abonne = null }) {
  const etats = etatsGains({ gains, choix, verifies, versements, maintenant, abonne });
  // (25 nov.) Le rang d'un filleul : l'ordre d'INSCRIPTION (`rangs`, stable), sinon celui du premier paiement.
  const rang = rangs instanceof Map ? new Map(rangs) : new Map();
  [...gains].filter(Boolean).sort((a, b) => String(a.paye_le).localeCompare(String(b.paye_le))).forEach((g) => { if (g.filleul && !rang.has(String(g.filleul))) rang.set(String(g.filleul), rang.size + 1); });
  const moisCourant = moisParis(maintenant);
  const somme = (f) => etats.filter(f).reduce((s, g) => s + g.net, 0);
  const vivants = etats.filter((g) => g.etat !== 'annule');
  const payeurs = new Set(vivants.map((g) => String(g.filleul)));
  const verseCentimes = (Array.isArray(versements) ? versements : []).reduce((s, v) => s + (Number(v && v.montant_centimes) || 0), 0);
  const dusVirement = somme((g) => g.etat === 'a-verser' || g.etat === 'verse');
  // Les 12 derniers mois (le courant en dernier), au mois du PAIEMENT.
  const douze = [];
  { const d = new Date(maintenant); for (let i = 11; i >= 0; i--) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 15, 12); douze.push(moisParis(t)); } }
  const parMois = douze.map((m) => ({ mois: m, centimes: vivants.filter((g) => g.mois === m).reduce((s, g) => s + g.net, 0), n: vivants.filter((g) => g.mois === m).length }));
  const historique = [...etats].sort((a, b) => String(b.paye_le).localeCompare(String(a.paye_le))).slice(0, limite).map((g) => ({
    filleul: rang.get(String(g.filleul)) || null, mois: g.mois, payeLe: String(g.paye_le || '').slice(0, 10), dueLe: String(g.due_le || '').slice(0, 10),
    centimes: g.net, brutCentimes: Number(g.montant_centimes) || 0, reduit: Number(g.rembourse_centimes) > 0 && !g.annulee_le, etat: g.etat,
  }));
  const aVerser = Math.max(0, dusVirement - verseCentimes);
  return {
    filleulsPayants: actifs instanceof Set ? [...payeurs].filter((f) => actifs.has(f)).length : null,
    filleulsAyantPaye: payeurs.size,
    moisCentimes: vivants.filter((g) => g.mois === moisCourant).reduce((s, g) => s + g.net, 0),
    totalCentimes: vivants.reduce((s, g) => s + g.net, 0),
    attenteCentimes: somme((g) => g.etat === 'attente' || g.etat === 'verification'),
    crediteCentimes: somme((g) => g.etat === 'credite'),
    aCrediterCentimes: somme((g) => g.etat === 'a-crediter'),
    verseCentimes,
    aVerserCentimes: aVerser,
    // Une annulation APRÈS versement : du trop-versé, dit (jamais caché).
    tropVerseCentimes: Math.max(0, verseCentimes - dusVirement),
    seuilCentimes: SEUIL_VIREMENT_CENTIMES,
    virementPret: aVerser >= SEUIL_VIREMENT_CENTIMES,
    parMois, historique,
  };
}

// Les gains à créditer maintenant (mode crédit, dus, vérifiés, pas encore crédités).
export const gainsACrediter = (o) => etatsGains(o).filter((g) => g.etat === 'a-crediter');
// Les gains d'un filleul refusé par la règle anti-abus : à annuler.
export const gainsAAnnulerAntiAbus = (gains = [], refuses = new Set(), regles = new Set()) => gains.filter((g) => g && !g.annulee_le && !g.credite_le && !regles.has(String(g.facture)) && refuses.has(String(g.filleul)));
// (29 nov.) Les factures dont le gain est DÉJÀ réglé (crédité, ou couvert par un versement noté) : jamais reprises.
export const facturesReglees = (o) => new Set(etatsGains(o).filter((g) => g.etat === 'credite' || g.etat === 'verse').map((g) => String(g.facture)));
// (29 nov.) Un parrain sans abonnement en cours, encore en « crédit », avec un gain à régler : le choix « virement »
// lui est ajouté. Rend { le } (l'instant du choix ajouté) ou null. Daté au plus tôt de l'échéance de son plus ancien gain
// en attente, jamais avant son dernier choix (l'historique ne se réécrit pas), jamais dans le futur.
export function basculeVirement({ gains = [], choix = [], abonne = null, maintenant = Date.now() }) {
  if (abonne !== false || modeAuJour(choix, maintenant) !== 'credit') return null;
  const ouverts = gains.filter((g) => g && !g.credite_le && !g.annulee_le && gainNet(g) > 0);
  if (!ouverts.length) return null;
  const dernier = (Array.isArray(choix) ? choix : []).reduce((m, c) => Math.max(m, Date.parse(c && c.le || '') || -Infinity), -Infinity);
  const plusTot = Math.min(...ouverts.map((g) => Date.parse(g.due_le || '') || maintenant));
  const le = Math.min(maintenant, Math.max(plusTot, Number.isFinite(dernier) ? dernier + 1 : -Infinity));
  return { le: new Date(le).toISOString() };
}

// ── L'IBAN (mode virement) : contrôle ISO 13616 (mod 97), affiché masqué ────
export function ibanPropre(brut) {
  const t = String(brut == null ? '' : brut).toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(t)) return '';
  if (t.startsWith('FR') && t.length !== 27) return '';
  const r = (t.slice(4) + t.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0;
  for (const ch of r) m = (m * 10 + Number(ch)) % 97;
  return m === 1 ? t : '';
}
export const ibanMasque = (iban) => { const t = String(iban || ''); return t.length >= 8 ? `${t.slice(0, 4)} •••• ${t.slice(-4)}` : ''; };
export const titulairePropre = (brut) => { const t = String(brut == null ? '' : brut).normalize('NFC').replace(/\s+/g, ' ').trim(); return t.length >= 2 && t.length <= 70 && /\p{L}/u.test(t) && !/[<>{}\\@]/.test(t) ? t : ''; };

// ── LA VUE DE JULIEN : les parrains à verser ────────────────────────────────
// parrains : [{ parrain, gains, choix, versements, verifies }] → triés, le plus ancien dû d'abord.
export function aVerserAdmin(parrains = [], maintenant = Date.now()) {   // p.abonne : true / false / null
  const out = [];
  for (const p of parrains) {
    const c = chiffresParrain({ ...p, maintenant });
    if (!(c.aVerserCentimes > 0)) continue;
    const ouverts = etatsGains({ ...p, maintenant }).filter((g) => g.etat === 'a-verser');
    out.push({ parrain: p.parrain, centimes: c.aVerserCentimes, pret: c.virementPret, depuis: ouverts.length ? String(ouverts[0].due_le).slice(0, 10) : null, gains: ouverts.length });
  }
  out.sort((a, b) => Number(b.pret) - Number(a.pret) || String(a.depuis).localeCompare(String(b.depuis)));
  return { parrains: out, totalCentimes: out.filter((x) => x.pret).reduce((s, x) => s + x.centimes, 0), seuilCentimes: SEUIL_VIREMENT_CENTIMES };
}
export { RE_MOIS };

// ── (22 déc., Julien) « éviter que je fasse 2 fois le même virement » ────────
// Un « Versé » ne peut dépasser le reste dû de CE parrain (même règle que la liste :
// `chiffresParrain(...).aVerserCentimes`). Rien à verser ⇒ 'deja-verse' ; plus que le
// reste ⇒ 'depasse'. Pur : l'appelant relit gains, choix, versements juste avant.
export function decisionVersement({ resteCentimes, centimes }) {
  const reste = Number(resteCentimes), c = Number(centimes);
  if (!Number.isInteger(c) || c <= 0) return { refus: 'montant' };
  if (!Number.isFinite(reste) || reste <= 0) return { refus: 'deja-verse', resteCentimes: Math.max(0, reste || 0) };
  if (c > reste) return { refus: 'depasse', resteCentimes: reste };
  return { ok: true, resteCentimes: reste };
}
// La référence à copier dans le libellé du virement : stable tant que rien n'est noté,
// change au versement suivant (« VRM P-ABCDEF-2 » = 2e versement de ce parrain).
export function referenceVirement(code, nVersements, parrain = '') {
  const base = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
    || String(parrain || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'XXXXXX';
  const n = Math.max(0, Math.floor(Number(nVersements) || 0)) + 1;
  return `VRM P-${base}-${n}`;
}
// Un versement du MÊME montant à ce parrain il y a moins de `jours` jours (⇒ l'écran demande).
export const JOURS_VERSEMENT_RECENT = 30;
export function versementRecent(versements = [], centimes, maintenant = Date.now(), jours = JOURS_VERSEMENT_RECENT) {
  let le = null;
  for (const v of Array.isArray(versements) ? versements : []) {
    if (!v || Number(v.montant_centimes) !== Number(centimes)) continue;
    const t = Date.parse(v.cree || '') || Date.parse(String(v.verse_le || '') + 'T12:00:00Z');
    if (Number.isFinite(t) && maintenant - t < jours * 86400000 && (!le || t > Date.parse(le))) le = new Date(t).toISOString();
  }
  return le;
}

// ════════════════════════════════════════════════════════════════════════════
// (25 nov., Julien) « que le parrain puisse voir TOUS ses filleuls et tous les paiements qu'il serait
// possible qu'il ait si jamais la personne paye ». Une ligne PAR filleul, numérotée dans l'ordre
// d'inscription (stable), SANS identité — sauf le prénom que le FILLEUL a choisi de montrer (`noms`,
// revalidé par l'appelant). Les montants « possibles » sont des ESTIMATIONS, rendues À PART du gagné
// (jamais additionnées : §5 « un total partiel ou estimé ne se présente jamais comme un fait »).
// Entrées :
//   lignes       les parrainages du parrain [{ filleul, inscrit, refus }]
//   abonnements  Map filleul → { statut, plan, fin_periode }   (null ⇒ pas su : états « — »)
//   gains, choix, verifies, versements : comme `chiffresParrain`
//   prix         { solo, pro } en centimes — LES prix des CGV (lus par l'appelant, jamais en dur ici)
//   noms         Map filleul → prénom montré (le choix du filleul)
// Rend { filleuls: [...], potentielMoisCentimes, siTousCentimes, nPayants, nPossibles }.
export const ETATS_FILLEUL_DETAIL = ['inscrit', 'essai', 'paie', 'arrete', 'rembourse', 'refuse'];
const VIVANTS = ['active', 'past_due'];
export function vueFilleuls({ lignes = [], abonnements = null, gains = [], choix = [], verifies = null, versements = [], prix = {}, noms = null, maintenant = Date.now(), abonne = null, offres = null }) {
  const etats = etatsGains({ gains, choix, verifies, versements, maintenant, abonne });
  const tries = [...lignes].filter((x) => x && x.filleul).sort((a, b) => String(a.inscrit || '').localeCompare(String(b.inscrit || '')) || String(a.filleul).localeCompare(String(b.filleul)));
  // (22 déc.) Quatre offres : Gratuit (rien), Extension, Une plateforme (`solo`), Toutes (`pro`).
  const prixDe = (plan) => { const c = Number(plan === 'pro' ? prix.pro : plan === 'extension' ? prix.extension : plan === 'gratuit' ? 0 : prix.solo); return Number.isInteger(c) && c > 0 ? c : null; };
  let potentiel = 0, possibles = 0, nPayants = 0, nPossibles = 0;
  const filleuls = tries.map((l, i) => {
    const f = String(l.filleul);
    const ses = etats.filter((g) => String(g.filleul) === f).sort((a, b) => String(a.paye_le).localeCompare(String(b.paye_le)));
    const vivants = ses.filter((g) => g.etat !== 'annule');
    const annules = ses.filter((g) => g.etat === 'annule');
    const sub = abonnements instanceof Map ? (abonnements.get(f) || null) : undefined;
    const statut = sub ? String(sub.statut || '') : '';
    const plan = sub && ['pro', 'extension', 'gratuit'].includes(sub.plan) ? sub.plan : sub ? 'solo' : null;
    let etat, depuis = null, jusquau = null, le = null;
    if (l.refus) etat = 'refuse';
    else if (VIVANTS.includes(statut) && (vivants.length || !annules.length)) { etat = 'paie'; depuis = vivants.length ? String(vivants[0].paye_le).slice(0, 7) : null; }
    else if (!vivants.length && annules.length) etat = 'rembourse';
    else if (statut === 'trialing') { etat = 'essai'; jusquau = sub.fin_periode ? String(sub.fin_periode).slice(0, 10) : null; }
    else if (vivants.length || ['canceled', 'unpaid', 'incomplete_expired'].includes(statut)) { etat = 'arrete'; le = sub && sub.fin_periode ? String(sub.fin_periode).slice(0, 10) : vivants.length ? String(vivants[vivants.length - 1].paye_le).slice(0, 10) : null; }
    else etat = sub === undefined ? null : 'inscrit';
    const p = prixDe(plan || 'solo');
    // (22 déc.) L'offre lue (au mois ou à l'année) prime : 20 % de ce qu'il paie VRAIMENT.
    const of = offres instanceof Map ? offres.get(f) : null;
    const part = of && of.partCentimes != null && of.plan !== 'gratuit' ? of.partCentimes : p == null ? null : gainDeFacture(p);
    // Le mois prochain s'il continue (il paie) · ce qu'il POURRAIT rapporter (inscrit, en essai).
    const prochain = etat === 'paie' ? part : null;
    const pourrait = etat === 'inscrit' || etat === 'essai' ? part : null;
    if (etat === 'paie') nPayants++;
    if (prochain != null) potentiel += prochain;
    if (pourrait != null) { possibles += pourrait; nPossibles++; }
    const nom = noms instanceof Map && typeof noms.get(f) === 'string' && noms.get(f) ? noms.get(f) : null;
    return {
      rang: i + 1, nom, etat, plan, inscritLe: l.inscrit ? String(l.inscrit).slice(0, 10) : null, depuis, jusquau, le,
      moisPayes: vivants.length, gagneCentimes: vivants.reduce((s, g) => s + g.net, 0), prochainCentimes: prochain, pourraitCentimes: pourrait,
      paiements: ses.map((g) => ({ payeLe: String(g.paye_le || '').slice(0, 10), dueLe: String(g.due_le || '').slice(0, 10),
        payeCentimes: Math.max(0, (Number(g.facture_centimes) || 0) - (Number(g.rembourse_centimes) || 0)), partCentimes: g.net, etat: g.etat, raison: g.annulee_raison || null })),
    };
  });
  return { filleuls, nPayants, nPossibles, potentielMoisCentimes: potentiel, siTousCentimes: potentiel + possibles };
}
// Le rang d'inscription de chaque filleul (pour l'historique) : Map filleul → rang.
export const rangsInscription = (lignes = []) => new Map([...lignes].filter((x) => x && x.filleul)
  .sort((a, b) => String(a.inscrit || '').localeCompare(String(b.inscrit || '')) || String(a.filleul).localeCompare(String(b.filleul)))
  .map((x, i) => [String(x.filleul), i + 1]));
