// ═══════════════════════════════════════════════════════════════════════════
// L'AFFILIATION — LES RÉGLAGES, EN UN SEUL ENDROIT (23 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Décision de Julien (23 déc.), mot pour mot : « pour les mecs qui me font des vidéos, je leur envoie un lien
// spécial, dans lequel chaque personne qui me ramène… ils ont l'argent, parce qu'ils ont déjà l'accès gratos.
// Et sinon, c'est 20 de commission pour chaque personne lambda qui ramène un client, à chaque paiement, et il
// peut déduire ça de son abonnement. » Puis : « Il a 20 aussi » (le créateur touche aussi 20 %, en argent) et,
// pour les créateurs : « ça peut être à partir de 50 € et ça peut être des virements automatiques ».
//
// Chaque valeur ci-dessous est lue par TOUT le programme (parrainage d'un utilisateur ET liens créateur, serveur
// ET appareil) : la changer ici la change partout — jamais une seconde copie (scripts/audit-affiliation.cjs).
// Module PUR, sans dépendance : il est aussi importé par l'appareil (src/partenaires/lien.js, src/attribution/).
export const REGLAGES_AFFILIATION = Object.freeze({
  // Le lien posé sur l'appareil vaut 60 jours après le clic (puis il est oublié ; le serveur revérifie la date).
  // Le PREMIER lien gagne : un second lien cliqué pendant ces 60 jours n'écrase rien.
  attributionJours: 60,
  // L'utilisateur « lambda » : 20 % de chaque paiement réussi de son filleul, en CRÉDIT sur son abonnement.
  pourcentParrain: 20,
  // Le créateur (lien spécial) : 20 % par défaut, réglable PAR LIEN dans l'Administration (1 à 50).
  pourcentCreateurDefaut: 20,
  // Rien n'est dû (ni crédité, ni versé) avant 30 jours : délai de rétractation et de litige.
  delaiDueJours: 30,
  // Le créateur n'est versé qu'à partir de 50 € acquis ; en dessous, reporté au mois suivant. (Julien peut encore le
  // changer dans l'Administration : ce nombre est la valeur par défaut.)
  seuilVersementCentimes: 5000,
  // Les virements automatiques (Stripe Connect Express) : ÉTEINTS tant que cette variable d'environnement ne vaut pas
  // '1' sur Vercel — Julien la pose seulement quand Connect est activé sur son compte Stripe. L'interrupteur de
  // l'Administration reste le geste de tous les jours ; il faut les DEUX.
  variableVirementsAuto: 'AFFILIATION_VIREMENTS_AUTO',
  // (23 déc., validé par Julien) Les PALIERS du créateur : 20 % de base, 25 % à partir de 50 abonnés actifs venus par
  // lui, 30 % à partir de 200. « Actifs » = filleuls distincts qui ont payé le mois PRÉCÉDENT (lu dans le registre) :
  // un palier franchi s'applique donc au mois SUIVANT, jamais rétroactivement (chaque commission garde SON taux).
  // Le parrainage d'un utilisateur reste à 20 % : la base (049) borne son gain à 20 % d'une facture.
  paliersCreateur: Object.freeze([Object.freeze({ actifs: 50, pourcent: 25 }), Object.freeze({ actifs: 200, pourcent: 30 })]),
  // Durée de la commission : null = À VIE tant que le client paie (« à chaque paiement »). Un nombre N ⇒ seules les
  // factures payées dans les N mois après le rattachement rapportent.
  dureeMois: null,
  // (23 déc., Julien) L'accès gratuit du créateur est CONDITIONNEL : au moins 1 client PAYANT (premier paiement réussi,
  // non remboursé) venu par son lien avant l'échéance (création + 1 mois ≈ 30 jours), sinon l'accès s'arrête (prévenu à
  // J-7 et le jour même) ; son lien et ses commissions continuent. Règle : api/_lib/partenaires-suivi.js.
  // (23 déc.) Les frais Stripe Connect (2 € par compte actif et par mois + 0,25 % + 0,10 € par virement, stripe.com/fr/connect/pricing,
  // vérifiés le 23 déc.) sont à la charge de VRM : jamais déduits du créateur ni du parrain. 'beneficiaire' ⇒ à décider par
  // Julien (non câblé : il faudrait le dire au créateur avant). Le virement manuel reste le chemin par défaut (interrupteur éteint).
  fraisACharge: 'vrm',
  createurMinClients: 1,
  accesGratuitMois: 1,
  // Les UTM ne sont rangés qu'à l'inscription : un compte de plus de 7 jours ne se voit plus attribuer de source.
  utmJoursApresInscription: 7,
});

export const AFFILIATION_DUREE_MOIS = REGLAGES_AFFILIATION.dureeMois;

// Le taux d'une facture de créateur : le plus haut entre le taux du lien (ou le taux commun) et le palier atteint le mois
// précédent. `commun` null = programme fermé ⇒ null (jamais un taux inventé). `actifs` null = pas su ⇒ null (le webhook
// répond 503 et Stripe rejoue : jamais un palier oublié).
export function tauxCreateur({ lien = null, commun = null, actifs = 0, paliers = REGLAGES_AFFILIATION.paliersCreateur } = {}) {
  const ok = (t) => Number.isInteger(t) && t >= 1 && t <= 50;
  if (!ok(commun)) return null;
  if (actifs == null || !Number.isInteger(Number(actifs)) || Number(actifs) < 0) return null;
  let t = ok(Number(lien)) ? Number(lien) : commun;
  for (const p of paliers) if (Number(actifs) >= p.actifs && p.pourcent > t) t = p.pourcent;
  return t;
}
// Le mois (AAAA-MM) qui précède un mois AAAA-MM.
export const moisPrecedent = (ym) => { const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '')); if (!m) return ''; const y = Number(m[1]), mo = Number(m[2]); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };
// La durée : une facture payée après N mois de rattachement ne rapporte plus (null = à vie).
export const dansLaDuree = (payeMs, inscritMs, dureeMois = AFFILIATION_DUREE_MOIS) => (dureeMois == null ? true : Number.isFinite(payeMs) && Number.isFinite(inscritMs) && payeMs <= inscritMs + dureeMois * 30.4375 * 86400000);

// L'interrupteur maître des virements automatiques (lu à chaque passage, jamais mis en cache).
export const virementsAutoPermis = (env = (typeof process !== 'undefined' ? process.env : {})) => String((env || {})[REGLAGES_AFFILIATION.variableVirementsAuto] || '') === '1';

// La base d'une commission : ce que le client a RÉELLEMENT payé, hors taxes, après réductions (coupons, crédit de
// solde déjà déduit par Stripe dans `amount_paid`). VRM facture en 293 B (aucune taxe sur ses factures aujourd'hui) :
// la base vaut alors `amount_paid`. Si une taxe apparaît un jour (`total_taxes`, ou `tax` des anciennes versions), elle
// est retirée. Rend des centimes entiers ≥ 0, ou 0 si illisible.
export function baseHorsTaxes(f) {
  const paye = Number(f && f.amount_paid);
  if (!Number.isInteger(paye) || paye <= 0) return 0;
  let taxes = 0;
  if (f && Array.isArray(f.total_taxes)) taxes = f.total_taxes.reduce((s, t) => s + (Number(t && t.amount) || 0), 0);
  else if (f && Number.isInteger(Number(f.tax))) taxes = Number(f.tax);
  const total = Number(f && f.total);
  // La taxe porte sur le total ; ce qui a été payé peut être plus petit (crédit de solde) : la part hors taxes au prorata.
  if (!(taxes > 0)) return paye;
  if (Number.isInteger(total) && total > 0) return Math.max(0, Math.floor((paye * (total - taxes)) / total));
  return Math.max(0, paye - taxes);
}

export const AFFILIATION_FRAIS_A_CHARGE = REGLAGES_AFFILIATION.fraisACharge;
