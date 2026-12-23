// ═══════════════════════════════════════════════════════════════════════════
// LES STATISTIQUES DU PARRAIN — LA RÈGLE (22 déc. 2026, demande de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Mot pour mot : « le parrain doit aussi avoir des statistiques… des prochains paiements qu'il aura si les
// personnes payent, une notification quand son filleul paye… une cagnotte qui grossit avec l'évolution et
// tout l'argent qu'il a généré » ; « il touche 2 € par client [Extension 10 €]… il doit aussi suivre
// l'évolution, si les personnes prennent un abonnement au-dessus ou pas ».
//
// Ce fichier ne lit RIEN et n'écrit RIEN : des fonctions pures, appelées par la route `mode=parrainage`
// (api/_lib/parrainage-gains.js `vueGains`), le webhook Stripe (le suivi des offres, les notifications) et
// le passage quotidien (« disponible »). Les montants viennent d'UNE source :
//   · le gagné, le disponible, l'attente, le déduit, le versé : `etatsGains` / `chiffresParrain`
//     (api/_lib/parrainage-regle.js) — la même règle que la liste « à verser » de Julien ;
//   · les prix des offres : api/_lib/plan-offres.js (l'année = 10 × le mois) ;
//   · le gain d'une facture : `gainDeFacture` (20 % du montant PAYÉ, au centime inférieur).
//
// ⚠️ LES PROCHAINS GAINS SONT DES ESTIMATIONS (§5 : « un total partiel ou estimé ne se présente jamais comme
//    un fait ») : chacun « s'il paie », le total « au moins », un inconnu « — » et compté à part (`nInconnus`).
// ═══════════════════════════════════════════════════════════════════════════
import { gainDeFacture, gainNet, REMISE_FILLEUL_POURCENT } from './parrainage-regle.js';
import { PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES } from './plan-offres.js';
// (22 déc., fusion des offres finales du 21 déc.) `solo` n'est plus vendu ; un ANCIEN abonnement à 15,00 € garde son prix
// (sa clé Stripe `vrm_solo_mensuel`, plan-regle.js) : le chiffre ici est celui de cette ancienne grille, jamais inventé.
const PRIX_ANCIEN_SOLO_CENTIMES = 1500;

export const PLANS_PARRAIN = ['gratuit', 'extension', 'solo', 'pro', 'illimite'];
// Le prix MENSUEL de chaque offre (centimes). (23 déc., train app 6) L'année = SON prix (plan-offres.js
// `PRIX_ANNUEL_CENTIMES` : 99,99 / 199,99 / 249,99 €), plus « 10 × le mois » (99,90 €, un prix qui n'existe pas) ;
// l'ancien solo garde 10 × son mois (sa grille du 20 déc.). 24,99 € (`illimite`) compté comme les autres.
export const PRIX_MOIS = Object.freeze({ gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, solo: PRIX_ANCIEN_SOLO_CENTIMES, pro: PRIX_PRO_CENTIMES, illimite: PRIX_ILLIMITE_CENTIMES });
export const MOIS_PAYES_PAR_AN = 10;
const VIVANTS = ['active', 'past_due'];
const JOUR = 86400000;

const planPropre = (p) => (PLANS_PARRAIN.includes(String(p || '')) ? String(p) : null);
const intervallePropre = (i) => (i === 'annuel' || i === 'year' ? 'annuel' : i === 'mensuel' || i === 'month' ? 'mensuel' : null);
// Le prix d'une offre pour un intervalle (centimes) · null si l'offre n'est pas connue.
export function prixOffre(plan, intervalle = 'mensuel') {
  const p = planPropre(plan);
  if (!p) return null;
  const m = PRIX_MOIS[p];
  if (intervallePropre(intervalle) !== 'annuel') return m;
  return PRIX_ANNUEL_CENTIMES && PRIX_ANNUEL_CENTIMES[p] > 0 ? PRIX_ANNUEL_CENTIMES[p] : m * MOIS_PAYES_PAR_AN;
}
// Ce que l'offre rapporte au parrain PAR MOIS (l'année ramenée au mois : 20 % de 100 € / 12) — pour comparer deux offres.
export const partParMois = (plan, intervalle) => {
  const px = prixOffre(plan, intervalle);
  if (px == null) return null;
  return intervallePropre(intervalle) === 'annuel' ? Math.floor(gainDeFacture(px) / 12) : gainDeFacture(px);
};

// ── L'OFFRE D'UN FILLEUL ─────────────────────────────────────────────────────
// `abo` = { statut, plan, fin_periode, annule_fin_periode } (table `abonnements`), `suivi` = la dernière offre
// notée par le webhook ({ plan, intervalle }), `gains` = ses gains (pour l'intervalle si rien n'est noté).
// Rend { plan, intervalle, prixCentimes, partCentimes } — `intervalle` null quand rien ne le dit.
export function offreDuFilleul(abo, suivi = null, gains = []) {
  const statut = abo ? String(abo.statut || '') : '';
  const vivant = VIVANTS.includes(statut) || statut === 'trialing';
  const plan = vivant ? (planPropre(abo.plan) || (suivi && planPropre(suivi.plan)) || 'solo') : abo === undefined ? null : 'gratuit';
  let intervalle = suivi && intervallePropre(suivi.intervalle);
  if (!intervalle && plan && plan !== 'gratuit') {
    // Le dernier paiement vivant le dit : un montant d'au moins 5 mois de cette offre ⇒ à l'année.
    const v = [...gains].filter((g) => g && !g.annulee_le).sort((a, b) => String(b.paye_le).localeCompare(String(a.paye_le)))[0];
    if (v && Number(v.facture_centimes) > 0) intervalle = Number(v.facture_centimes) >= 5 * PRIX_MOIS[plan] ? 'annuel' : 'mensuel';
  }
  const px = plan ? prixOffre(plan, intervalle || 'mensuel') : null;
  return { plan, intervalle: plan === 'gratuit' ? null : intervalle, prixCentimes: px, partCentimes: px == null ? null : gainDeFacture(px) };
}

// ── LE PROCHAIN GAIN D'UN FILLEUL (une ESTIMATION) ──────────────────────────
// · abonné vivant, pas résilié, date de prochaine facture connue : 20 % de ce qu'il paiera — le prix de son
//   offre ; s'il a déjà payé DEUX fois cette offre (même montant, hors 1er mois remisé), ce montant (une remise
//   à vie, l'offre de lancement, se retrouve ainsi) ;
// · en essai : sa 1re facture, à la fin de l'essai, avec −10 % (le coupon du filleul, mensuel seulement) ;
// · résilié (`annule_fin_periode`), arrêté, gratuit, refusé : rien (et la raison) ;
// · une date ou un prix inconnu : `centimes: null` (« — »), compté dans `nInconnus`.
export function prochainGain({ abo, offre, gains = [], refus = null, maintenant = Date.now() }) {
  if (refus) return { centimes: null, raison: 'refuse' };
  if (!abo) return { centimes: null, raison: abo === undefined ? 'pas-su' : 'gratuit' };
  const statut = String(abo.statut || '');
  if (!(VIVANTS.includes(statut) || statut === 'trialing')) return { centimes: null, raison: 'arrete' };
  if (abo.annule_fin_periode) return { centimes: null, raison: 'resilie', le: abo.fin_periode ? String(abo.fin_periode).slice(0, 10) : null };
  const t = Date.parse(abo.fin_periode || '');
  const date = Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
  if (!offre || offre.prixCentimes == null || offre.plan === 'gratuit') return { centimes: null, raison: 'pas-su', date };
  let paye = offre.prixCentimes;
  if (statut === 'trialing') {
    if (offre.intervalle !== 'annuel') paye = Math.round(offre.prixCentimes * (100 - REMISE_FILLEUL_POURCENT) / 100);
  } else {
    const memes = [...gains].filter((g) => g && !g.annulee_le).sort((a, b) => String(b.paye_le).localeCompare(String(a.paye_le)));
    if (memes.length >= 2 && Number(memes[0].facture_centimes) === Number(memes[1].facture_centimes) && Number(memes[0].facture_centimes) > 0
      && Math.abs(Number(memes[0].facture_centimes) - offre.prixCentimes) <= offre.prixCentimes * 0.15) paye = Number(memes[0].facture_centimes);
  }
  if (!date || (Number.isFinite(t) && t < maintenant - 7 * JOUR)) return { centimes: null, raison: 'pas-su', date };
  return { centimes: gainDeFacture(paye), payeCentimes: paye, date, essai: statut === 'trialing', estimation: true };
}

// Les prochains gains de TOUS ses filleuls : la liste par date, et le total « au moins » (jamais un fait).
export function prochainsGains(lignes = []) {
  const avec = lignes.filter((x) => x && x.prochain && x.prochain.centimes != null).sort((a, b) => String(a.prochain.date).localeCompare(String(b.prochain.date)) || a.rang - b.rang);
  const inconnus = lignes.filter((x) => x && x.prochain && x.prochain.centimes == null && x.prochain.raison === 'pas-su').length;
  return {
    estimation: true,
    auMoinsCentimes: avec.reduce((s, x) => s + x.prochain.centimes, 0),
    nInconnus: inconnus,
    lignes: avec.map((x) => ({ rang: x.rang, nom: x.nom || null, date: x.prochain.date, centimes: x.prochain.centimes, payeCentimes: x.prochain.payeCentimes, essai: !!x.prochain.essai, plan: x.offre ? x.offre.plan : null, intervalle: x.offre ? x.offre.intervalle : null })),
  };
}

// ── LA COURBE DE LA CAGNOTTE : le cumul par mois ─────────────────────────────
// `etats` = `etatsGains(...)` (le net de chaque gain, annulé = 0). Du mois du 1er gain au mois courant, sans
// trou (un mois sans gain garde le cumul) ; chaque point : { mois, centimes (gagnés ce mois-là), cumul }.
// Au plus `max` mois (les plus récents ; le cumul part quand même de TOUT ce qui précède).
const moisSuivant = (m) => { const [y, mm] = m.split('-').map(Number); return mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`; };
export function courbeCagnotte(etats = [], moisCourant, max = 24) {
  const vivants = etats.filter((g) => g && g.etat !== 'annule' && /^\d{4}-\d{2}$/.test(String(g.mois || '')) && g.net > 0);
  if (!vivants.length || !/^\d{4}-\d{2}$/.test(String(moisCourant || ''))) return [];
  const parMois = new Map();
  for (const g of vivants) parMois.set(g.mois, (parMois.get(g.mois) || 0) + g.net);
  const premier = [...parMois.keys()].sort()[0];
  const fin = premier > moisCourant ? premier : moisCourant;
  const points = [];
  let cumul = 0;
  for (let m = premier, garde = 0; m <= fin && garde < 600; m = moisSuivant(m), garde++) { const c = parMois.get(m) || 0; cumul += c; points.push({ mois: m, centimes: c, cumul }); }
  return points.slice(-max);
}

// ── LA CAGNOTTE : cinq nombres, la même règle que « à verser » ──────────────
// `c` = `chiffresParrain(...)`. disponible = dû et vérifié, pas encore réglé (à créditer + à verser).
export function cagnotte(c) {
  if (!c) return null;
  return {
    totalCentimes: c.totalCentimes,
    disponibleCentimes: (c.aCrediterCentimes || 0) + (c.aVerserCentimes || 0),
    attenteCentimes: c.attenteCentimes,
    deduitCentimes: c.crediteCentimes,
    verseCentimes: c.verseCentimes,
  };
}

// ── L'ÉVOLUTION D'UNE OFFRE (le webhook la note, l'historique la dit) ───────
// avant / apres = { plan, intervalle, resilie } · rend null si rien n'a changé.
// sens : 'debut' (1re offre notée) · 'hausse' · 'baisse' · 'resiliation' · 'reprise' · 'change' (même part).
export function evolutionOffre(avant, apres) {
  if (!apres || !planPropre(apres.plan)) return null;
  const a = avant && planPropre(avant.plan) ? avant : null;
  if (!a) return { sens: 'debut', de: null, vers: { plan: apres.plan, intervalle: intervallePropre(apres.intervalle) }, deltaMoisCentimes: 0 };
  const memeOffre = a.plan === apres.plan && intervallePropre(a.intervalle) === intervallePropre(apres.intervalle);
  if (!!a.resilie !== !!apres.resilie && memeOffre) return { sens: apres.resilie ? 'resiliation' : 'reprise', de: { plan: a.plan, intervalle: intervallePropre(a.intervalle) }, vers: { plan: apres.plan, intervalle: intervallePropre(apres.intervalle) }, deltaMoisCentimes: 0 };
  if (memeOffre) return null;
  const pa = partParMois(a.plan, a.intervalle || 'mensuel') || 0, pb = partParMois(apres.plan, apres.intervalle || 'mensuel') || 0;
  // La même offre au mois ⇄ à l'année : un changement de rythme (ligne d'historique), ni hausse ni baisse.
  const sens = a.plan === apres.plan ? 'change' : pb > pa ? 'hausse' : pb < pa ? (apres.plan === 'gratuit' ? 'resiliation' : 'baisse') : 'change';
  return { sens, de: { plan: a.plan, intervalle: intervallePropre(a.intervalle) }, vers: { plan: apres.plan, intervalle: intervallePropre(apres.intervalle) }, deltaMoisCentimes: pb - pa,
    // La part d'une facture de la nouvelle offre (« +2 €/mois », « +20 €/an ») : ce que l'historique écrit.
    deltaFactureCentimes: (gainDeFacture(prixOffre(apres.plan, apres.intervalle || 'mensuel') || 0)) - (gainDeFacture(prixOffre(a.plan, a.intervalle || 'mensuel') || 0)) };
}
// Une seule notification par CHANGEMENT : seulement une hausse, jamais une baisse ni une résiliation.
export const notifierEvolution = (ev) => !!ev && ev.sens === 'hausse';

// ── LE JOURNAL DU PARRAIN (rangé par le serveur, une ligne `app_data` à lui) ─
// { offres: { [cleFilleul]: { plan, intervalle, resilie, le } }, evenements: [...], payes: [factures], dispo: [factures] }
export const JOURNAL_ID = 'vrm_parrainage_journal';
export const JOURNAL_MAX = 300;
export function journalPropre(j) {
  const o = j && typeof j === 'object' ? j : {};
  const liste = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string' && y).slice(-JOURNAL_MAX) : []);
  return {
    offres: o.offres && typeof o.offres === 'object' && !Array.isArray(o.offres) ? o.offres : {},
    evenements: Array.isArray(o.evenements) ? o.evenements.filter((e) => e && typeof e === 'object').slice(-JOURNAL_MAX) : [],
    payes: liste(o.payes), dispo: liste(o.dispo), cles: liste(o.cles),
    rev: Number.isInteger(o.rev) ? o.rev : 0,
  };
}
// Noter l'offre lue d'un filleul. Rend { journal, evenement, notifier } — `evenement` null si rien n'a changé ou
// si cet événement Stripe (`cle`) a déjà été noté (un rejeu ne note ni ne notifie deux fois).
export function noterOffre(journal, cleFilleul, apres, { cle = '', le = new Date().toISOString() } = {}) {
  const j = journalPropre(journal);
  if (cle && j.cles.includes(cle)) return { journal: j, evenement: null, notifier: false };
  const avant = j.offres[cleFilleul] || null;
  const ev = evolutionOffre(avant, apres);
  const suivant = { ...j, offres: { ...j.offres, [cleFilleul]: { plan: apres.plan, intervalle: intervallePropre(apres.intervalle), resilie: !!apres.resilie, le } }, cles: cle ? [...j.cles, cle].slice(-JOURNAL_MAX) : j.cles };
  if (!ev) return { journal: suivant, evenement: null, notifier: false };
  const evenement = { filleul: cleFilleul, le, ...ev };
  return { journal: { ...suivant, evenements: [...j.evenements, evenement].slice(-JOURNAL_MAX) }, evenement, notifier: notifierEvolution(ev) };
}
// « Ton filleul a payé » : une fois par facture. Rend { journal, notifier }.
export function noterPaye(journal, facture) {
  const j = journalPropre(journal);
  const f = String(facture || '');
  if (!f || j.payes.includes(f)) return { journal: j, notifier: false };
  return { journal: { ...j, payes: [...j.payes, f].slice(-JOURNAL_MAX) }, notifier: true };
}
// « Disponible » : une fois par facture, seulement pour un gain devenu disponible (état réglable ou réglé) et
// devenu dû il y a moins de 3 jours (un vieux gain ne sonne pas au premier passage).
const ETATS_DISPO = ['a-crediter', 'a-verser', 'credite', 'verse'];
export function gainsDevenusDisponibles(etats = [], journal, maintenant = Date.now()) {
  const j = journalPropre(journal);
  return etats.filter((g) => g && ETATS_DISPO.includes(g.etat) && !j.dispo.includes(String(g.facture))
    && Date.parse(g.due_le || '') <= maintenant && Date.parse(g.due_le || '') > maintenant - 3 * JOUR && gainNet(g) > 0);
}

// ── LES TEXTES DES NOTIFICATIONS AU PARRAIN (5 langues ; jamais qui : « Filleul 2 » ou le prénom MONTRÉ) ─
const eurL = (c, l) => { try { return new Intl.NumberFormat({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[l] || 'fr-FR', { style: 'currency', currency: 'EUR' }).format((Number(c) || 0) / 100); } catch (_) { return `${((Number(c) || 0) / 100).toFixed(2)} €`; } };
const jourL = (iso, l) => { try { return new Intl.DateTimeFormat({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[l] || 'fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).format(new Date(String(iso).slice(0, 10) + 'T12:00:00Z')); } catch (_) { return String(iso || '').slice(0, 10); } };
export const NOMS_OFFRES = {
  fr: { gratuit: 'Gratuit', extension: 'Extension', solo: 'Une plateforme', pro: 'Toutes les plateformes' },
  en: { gratuit: 'Free', extension: 'Extension', solo: 'One platform', pro: 'All platforms' },
  es: { gratuit: 'Gratis', extension: 'Extensión', solo: 'Una plataforma', pro: 'Todas las plataformas' },
  it: { gratuit: 'Gratis', extension: 'Estensione', solo: 'Una piattaforma', pro: 'Tutte le piattaforme' },
  de: { gratuit: 'Gratis', extension: 'Erweiterung', solo: 'Eine Plattform', pro: 'Alle Plattformen' },
};
const T = {
  fr: { filleul: (n) => `Filleul ${n}`, payeT: 'Ton filleul a payé', paye: (m, d) => `+${m} dans ta cagnotte (disponible le ${d}).`, dispoT: 'Gain disponible', dispo: (m) => `${m} disponibles dans ta cagnotte.`, hausseT: (q, o) => `${q} : ${o}`, hausse: (m, an) => `Passé à l’offre au-dessus : +${m} par ${an ? 'an' : 'mois'} pour toi.` },
  en: { filleul: (n) => `Referral ${n}`, payeT: 'Your referral paid', paye: (m, d) => `+${m} in your kitty (available on ${d}).`, dispoT: 'Earning available', dispo: (m) => `${m} available in your kitty.`, hausseT: (q, o) => `${q}: ${o}`, hausse: (m, an) => `Moved up a plan: +${m} per ${an ? 'year' : 'month'} for you.` },
  es: { filleul: (n) => `Ahijado ${n}`, payeT: 'Tu ahijado ha pagado', paye: (m, d) => `+${m} en tu hucha (disponible el ${d}).`, dispoT: 'Ganancia disponible', dispo: (m) => `${m} disponibles en tu hucha.`, hausseT: (q, o) => `${q}: ${o}`, hausse: (m, an) => `Subió de oferta: +${m} al ${an ? 'año' : 'mes'} para ti.` },
  it: { filleul: (n) => `Invitato ${n}`, payeT: 'Il tuo invitato ha pagato', paye: (m, d) => `+${m} nel tuo salvadanaio (disponibile il ${d}).`, dispoT: 'Guadagno disponibile', dispo: (m) => `${m} disponibili nel tuo salvadanaio.`, hausseT: (q, o) => `${q}: ${o}`, hausse: (m, an) => `Offerta superiore: +${m} al ${an ? 'anno' : 'mese'} per te.` },
  de: { filleul: (n) => `Geworbene ${n}`, payeT: 'Dein Geworbener hat bezahlt', paye: (m, d) => `+${m} in deinem Topf (verfügbar am ${d}).`, dispoT: 'Einnahme verfügbar', dispo: (m) => `${m} verfügbar in deinem Topf.`, hausseT: (q, o) => `${q}: ${o}`, hausse: (m, an) => `Höheres Angebot: +${m} pro ${an ? 'Jahr' : 'Monat'} für dich.` },
};
export function texteNotifParrain(sorte, d = {}, langue = 'fr') {
  const l = T[langue] ? langue : 'fr';
  const t = T[l];
  if (sorte === 'paye') return { title: t.payeT, body: t.paye(eurL(d.centimes, l), jourL(d.dueLe, l)) };
  if (sorte === 'dispo') return { title: t.dispoT, body: t.dispo(eurL(d.centimes, l)) };
  if (sorte === 'hausse') {
    const qui = d.nom || t.filleul(d.rang || '?');
    const an = d.intervalle === 'annuel';
    return { title: t.hausseT(qui, (NOMS_OFFRES[l] || NOMS_OFFRES.fr)[d.plan] || d.plan), body: t.hausse(eurL(d.deltaCentimes, l), an) };
  }
  return null;
}
