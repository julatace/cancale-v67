// ══════════════════════════════════════════════════════════════════════════════
// LE PRIX GARANTI À VIE DES ABONNÉS DU LANCEMENT (24 déc. 2026, proposition 98 — Julien : « Oui, fais-le »).
// Récit : docs/passation/2026-12-24-prix-garanti.md.
// ══════════════════════════════════════════════════════════════════════════════
// LA PROMESSE : « Prix garanti à vie tant que tu restes abonné. » Un abonné du lancement garde le prix de SON abonnement
// tant que cet abonnement continue sans interruption (une pause, pause-regle.js, n'est pas une interruption : c'est le même
// abonnement chez Stripe). Chez Stripe, un abonnement garde son `price` tant qu'on ne le change pas : la garantie est donc
// surtout une RÈGLE DE VRM — si un jour les prix montent, un abonnement garanti n'est JAMAIS migré vers le nouveau prix
// (`peutMigrerVersPrix`, `abonnementsAMigrer` : toute migration de prix passe par eux, aucune autre voie).
//
// LA MARQUE (`vrm_prix_garanti` sur l'abonnement Stripe) est posée par le SERVEUR, à la création de la session de paiement
// (api/compte.js, `subscription_data.metadata`, `marqueALaSouscription`) — jamais lue d'un champ du navigateur : le corps de la
// requête ne la porte pas, et la métadonnée d'un abonnement Stripe ne s'écrit qu'avec la clé secrète, côté serveur.
//   '1' = garanti (souscrit pendant le lancement, premier abonnement) ;
//   '0' = pas garanti, avec sa raison (`reprise` : il avait déjà été abonné, puis a résilié ; `apres-lancement`).
//
// LA FIN DU LANCEMENT : UN réglage, la variable d'environnement `VRM_LANCEMENT_FIN` (date ISO, ex. « 2027-03-31T23:59:59+02:00 »).
//   · pas posée (ou illisible) ⇒ le lancement CONTINUE : tout nouvel abonnement (premier) est garanti, et tous les abonnés
//     actuels le sont ;
//   · posée ⇒ un abonnement souscrit avant cette date est garanti ; après, non.
// Les abonnements souscrits AVANT la marque (`MARQUE_DEPUIS`) ne la portent pas : ils sont garantis s'ils ont commencé
// avant la fin du lancement (ou si elle n'est pas posée) — « tous les abonnés actuels ».
//
// UNE RÉSILIATION SUIVIE D'UN NOUVEL ABONNEMENT FAIT PERDRE LA GARANTIE : l'ancien abonnement est fini (chez Stripe, un
// abonnement résilié ne revit pas), et le nouveau est marqué '0' raison `reprise`, même pendant le lancement.
//
// CE QUI NE CHANGE PAS : les coupons « à vie » du lancement (−30 % les 20 premiers, −10 % du 21e au 100e) restent cumulés
// avec la garantie (le coupon reste sur l'abonnement, changement-offre.js le reporte). Un changement d'offre fait PAR LUI
// (montée, descente, mensuel ⇄ annuel) prend le prix actuel de la nouvelle offre : c'est son geste, pas une migration ; son
// abonnement continue, la marque reste (aucune écriture de VRM ne la retire).
// Pur : aucune lecture, aucune écriture.
// ══════════════════════════════════════════════════════════════════════════════

export const META_PRIX_GARANTI = 'vrm_prix_garanti';
export const META_PRIX_GARANTI_RAISON = 'vrm_prix_garanti_raison';
export const META_PRIX_GARANTI_LE = 'vrm_prix_garanti_le';
export const REGLAGE_FIN_LANCEMENT = 'VRM_LANCEMENT_FIN';
// Avant ce jour, aucun abonnement ne porte la marque (elle n'existait pas) : leur garantie se lit de leur date de création.
export const MARQUE_DEPUIS = '2026-12-24T00:00:00.000Z';
// Un abonnement chez Stripe dans un de ces états est FINI : il ne revit pas, la garantie s'arrête avec lui.
const FINIS = Object.freeze(['canceled', 'incomplete_expired']);

// La fin du lancement (ms) lue du réglage, ou `null` (pas posée ou illisible : le lancement continue).
export function finLancement(env = (typeof process !== 'undefined' && process.env) || {}) {
  const brut = String((env && env[REGLAGE_FIN_LANCEMENT]) || '').trim();
  if (!brut) return null;
  const t = Date.parse(brut);
  return Number.isFinite(t) ? t : null;
}
export function lancementEnCours({ env, maintenant = Date.now() } = {}) {
  const fin = finLancement(env);
  return fin == null || maintenant < fin;
}

// LA MARQUE posée par le serveur à la souscription. `dejaAbonne` : il a déjà eu un abonnement VRM (lu par le serveur :
// sa ligne `abonnements` porte un client Stripe, ou Stripe montre un ancien abonnement). `null`/`undefined` = pas su ⇒
// `null` : la route ne crée pas la session (503), jamais une promesse au hasard.
export function marqueALaSouscription({ dejaAbonne, env, maintenant = Date.now() } = {}) {
  if (dejaAbonne !== true && dejaAbonne !== false) return null;
  const le = new Date(maintenant).toISOString();
  if (dejaAbonne) return { [META_PRIX_GARANTI]: '0', [META_PRIX_GARANTI_RAISON]: 'reprise', [META_PRIX_GARANTI_LE]: le };
  if (!lancementEnCours({ env, maintenant })) return { [META_PRIX_GARANTI]: '0', [META_PRIX_GARANTI_RAISON]: 'apres-lancement', [META_PRIX_GARANTI_LE]: le };
  return { [META_PRIX_GARANTI]: '1', [META_PRIX_GARANTI_RAISON]: 'lancement', [META_PRIX_GARANTI_LE]: le };
}

// L'abonnement (objet Stripe relu par le serveur) est-il garanti ? `{ garanti, raison }`.
export function prixGaranti(sub, { env } = {}) {
  if (!sub || typeof sub !== 'object') return { garanti: false, raison: 'illisible' };
  if (FINIS.includes(String(sub.status || ''))) return { garanti: false, raison: 'fini' };
  const m = sub.metadata && typeof sub.metadata === 'object' ? sub.metadata : {};
  const v = m[META_PRIX_GARANTI];
  if (v === '1') return { garanti: true, raison: 'marque' };
  if (v === '0') return { garanti: false, raison: String(m[META_PRIX_GARANTI_RAISON] || 'marque') };
  const creeMs = Number(sub.created) * 1000;
  if (!Number.isFinite(creeMs) || creeMs <= 0) return { garanti: false, raison: 'illisible' };
  // Sans marque, après la marque : pas souscrit par le paiement de VRM (créé à la main chez Stripe…) ⇒ pas garanti.
  if (creeMs >= Date.parse(MARQUE_DEPUIS)) return { garanti: false, raison: 'sans-marque' };
  const fin = finLancement(env);
  return fin == null || creeMs < fin ? { garanti: true, raison: 'avant-marque' } : { garanti: false, raison: 'apres-lancement' };
}

const prixIdDe = (sub) => {
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  const p = it && (it.price || it.plan);
  return p ? String(typeof p === 'string' ? p : p.id || '') : '';
};

// LA PORTE DE TOUTE MIGRATION DE PRIX décidée par VRM (hausse de la grille, prix archivé…) : un abonnement garanti ne
// quitte JAMAIS son prix. `{ ok, raison }`. Un changement d'offre fait par l'abonné lui-même ne passe pas ici
// (changement-offre.js : son geste, le prix de l'offre qu'il choisit).
export function peutMigrerVersPrix(sub, nouveauPrixId, opts = {}) {
  if (!nouveauPrixId) return { ok: false, raison: 'prix' };
  if (prixIdDe(sub) === String(nouveauPrixId)) return { ok: false, raison: 'deja' };
  const g = prixGaranti(sub, opts);
  if (g.garanti) return { ok: false, raison: 'prix-garanti' };
  if (g.raison === 'illisible' || g.raison === 'fini') return { ok: false, raison: g.raison };
  return { ok: true, raison: null };
}
// Une liste d'abonnements ⇒ ceux qu'une migration vers `nouveauPrixId` peut toucher, et ceux qu'elle laisse (garantis…).
export function abonnementsAMigrer(subs, nouveauPrixId, opts = {}) {
  const aMigrer = [], laisses = [];
  for (const s of Array.isArray(subs) ? subs : []) {
    const r = peutMigrerVersPrix(s, nouveauPrixId, opts);
    (r.ok ? aMigrer : laisses).push(r.ok ? s : { sub: s, raison: r.raison });
  }
  return { aMigrer, laisses };
}

// Les clés que VRM ne réécrit JAMAIS après la souscription (changement d'offre, pause, refus de pays…) : retirées de toute
// métadonnée qu'une autre route enverrait à Stripe.
export function sansMarque(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const o = { ...meta };
  delete o[META_PRIX_GARANTI]; delete o[META_PRIX_GARANTI_RAISON]; delete o[META_PRIX_GARANTI_LE];
  return o;
}
