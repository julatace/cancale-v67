// ════════════════════════════════════════════════════════════════════════════
//  LA PAUSE D'ABONNEMENT — LES ROUTES (23 déc., Julien : « Oui, 1 à 3 mois »)
//    POST /api/compte?mode=pause            { mois: 1 | 2 | 3 }   met SON abonnement en pause (fin de la période payée)
//    POST /api/compte?mode=reprendre-pause  {}                    reprend maintenant (ou annule une pause prévue)
//  La RÈGLE vit dans api/_lib/pause-regle.js (pure). Ici : la session, la ligne `abonnements` lue avec SON jeton,
//  l'abonnement relu chez Stripe (le sien : même client), un seul appel d'écriture, puis la
//  ligne réécrite tout de suite depuis la réponse de Stripe (`provisoire` : le webhook signé reste la vérité).
//  Aucun montant n'est choisi ici : Stripe facture le prix de l'ARTICLE de son abonnement (jamais une clé de recherche).
//  Dépendances injectées (api/compte.js) : l'audit exécute ces routes avec une fausse base et un faux Stripe.
// ════════════════════════════════════════════════════════════════════════════
import { fetchAvecDelai } from './fetch-delai.js';
import { pausePossible, planPause, parametresPause, parametresReprise, pauseDe, pauseEnCours, PAUSE_MOIS, STATUT_EN_PAUSE } from './pause-regle.js';

const repondre = (res, code, corps) => { res.status(code).json(corps); };
// Les phrases du serveur (l'écran a les siennes, en 5 langues ; celles-ci ne servent qu'en dernier recours).
export const PHRASES_PAUSE = Object.freeze({
  essai: "Pendant l'essai, rien n'est prélevé : il n'y a rien à mettre en pause.",
  impaye: "Ton dernier prélèvement n'est pas passé : mets d'abord ta carte à jour.",
  annuel: "Ta formule annuelle est déjà payée pour l'année : une pause n'y changerait rien.",
  deja: 'Une pause est déjà prévue ou en cours.',
  'six-mois': 'Une seule pause tous les 6 mois.',
  prevu: "Un changement d'offre est prévu à la fin de ta période : touche « Garder mon offre » d'abord, puis la pause.",   // (23 déc., lancement)
  statut: "Ton abonnement n'est pas actif.",
  'pas-su': "Je n'ai pas pu lire ton abonnement chez Stripe. Rien n'a changé ; réessaie dans un instant.",
});

// Lire SON abonnement chez Stripe (et son client, pour la règle des 6 mois). `{ sub, client }` ou `{ erreur }`.
async function lireSien({ ligne, stripeApi, avecClient = false }) {
  const lu = await stripeApi('GET', `subscriptions/${encodeURIComponent(ligne.abonnement_stripe)}`);
  if (!lu || !lu.ok || !lu.data) return { erreur: [502, { erreur: 'stripe', raison: 'pas-su', message: PHRASES_PAUSE['pas-su'] }] };
  if (lu.data.customer !== ligne.client_stripe) return { erreur: [403, { erreur: 'pas-a-toi' }] };
  let client = null;
  if (avecClient) {
    const c = await stripeApi('GET', `customers/${encodeURIComponent(ligne.client_stripe)}`);
    if (!c || !c.ok || !c.data) return { erreur: [502, { erreur: 'stripe', raison: 'pas-su', message: PHRASES_PAUSE['pas-su'] }] };
    client = c.data;
  }
  return { sub: lu.data, client };
}

export async function routePause(req, res, corps, deps) {
  const { utilisateurDe, ligneDe, stripeApi, stripePret, ecrireStatut, ligneDeLAbonnement, maintenant = Date.now } = deps;
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', raison: 'non-branche', message: "Le paiement n'est pas encore ouvert : rien n'a changé." });
  const mois = Number(corps && corps.mois);
  if (!PAUSE_MOIS.includes(mois)) return repondre(res, 400, { erreur: 'mois', message: 'Une pause dure 1, 2 ou 3 mois.' });
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  if (!ligne || !ligne.abonnement_stripe || !ligne.client_stripe) return repondre(res, 404, { erreur: 'aucun', message: "Tu n'as pas d'abonnement en cours." });
  const l = await lireSien({ ligne, stripeApi, avecClient: true });
  if (l.erreur) return repondre(res, l.erreur[0], l.erreur[1]);
  const t = maintenant();
  const ok = pausePossible(l.sub, { client: l.client, maintenant: t });
  if (!ok.ok) return repondre(res, 409, { erreur: 'pause', raison: ok.raison, prochaine: ok.prochaine, message: PHRASES_PAUSE[ok.raison] || PHRASES_PAUSE['pas-su'] });
  const plan = planPause(l.sub, mois);
  if (!plan) return repondre(res, 409, { erreur: 'pause', raison: 'pas-su', message: PHRASES_PAUSE['pas-su'] });
  // UNE écriture sur l'abonnement : pause de la collecte (factures annulées), nos métadonnées, résiliation prévue annulée.
  // (31 déc.) SANS clé d'idempotence : les mêmes valeurs posées deux fois ne changent rien de plus (et un 2e toucher est refusé,
  // `deja`). Une clé stable faisait rejouer à Stripe sa première réponse quand la même pause était annulée puis redemandée.
  const params = parametresPause(plan);
  const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(l.sub.id)}`, params);
  if (!r || !r.ok || !r.data || !r.data.id) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu enregistrer ta pause. Rien n'a changé ; réessaie dans un instant." });
  // La règle des 6 mois suit aussi le CLIENT (un nouvel abonnement ne la remet pas à zéro). Jamais bloquant : l'abonnement la porte déjà.
  try { await stripeApi('POST', `customers/${encodeURIComponent(ligne.client_stripe)}`, { metadata: { vrm_pause_derniere: String(plan.debut) } }); } catch (_) {}
  await ecrireStatut(u.id, ligneDeLAbonnement(r.data, !!r.data.livemode), Math.floor(t / 1000), { provisoire: true }).catch(() => {});
  return repondre(res, 200, { ok: true, pause: pauseDe(r.data) });
}

export async function routeReprendrePause(req, res, deps) {
  const { utilisateurDe, ligneDe, stripeApi, stripePret, ecrireStatut, ligneDeLAbonnement, maintenant = Date.now } = deps;
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  if (!stripePret()) return repondre(res, 503, { erreur: 'stripe', raison: 'non-branche', message: "Le paiement n'est pas encore ouvert : rien n'a changé." });
  const ligne = await ligneDe(req);
  if (ligne === undefined) return repondre(res, 503, { erreur: 'base-injoignable', message: "Je n'ai pas pu lire ton abonnement. Réessaie dans un instant." });
  if (!ligne || !ligne.abonnement_stripe || !ligne.client_stripe) return repondre(res, 404, { erreur: 'aucun', message: "Tu n'as pas d'abonnement en cours." });
  const l = await lireSien({ ligne, stripeApi });
  if (l.erreur) return repondre(res, l.erreur[0], l.erreur[1]);
  if (l.sub.status !== 'active' || !pauseDe(l.sub)) return repondre(res, 409, { erreur: 'sans-pause', message: "Aucune pause en cours : rien à reprendre." });
  const t = maintenant();
  const { enCours, params } = parametresReprise(l.sub, t);
  // La clé reste pour une reprise EN COURS de pause (elle facture le nouveau mois : jamais deux fois sur un double toucher) ;
  // annuler une pause seulement prévue ne facture rien : pas de clé, le geste est toujours exécuté.
  const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(l.sub.id)}`, params, !enCours ? undefined : `vrm-reprise-${u.id}-${l.sub.id}-${Math.floor(t / 60000)}`);
  if (!r || !r.ok || !r.data || !r.data.id) return repondre(res, 502, { erreur: 'stripe', message: "Stripe n'a pas pu reprendre ton abonnement. Rien n'a changé ; réessaie dans un instant." });
  // Une pause qui n'avait pas commencé ne compte pas dans les 6 mois : sa date est retirée du CLIENT aussi (une pause
  // plus ancienne y était forcément à plus de 183 jours, sinon celle-ci aurait été refusée). Jamais bloquant.
  if (!enCours) { try { await stripeApi('POST', `customers/${encodeURIComponent(ligne.client_stripe)}`, { metadata: { vrm_pause_derniere: '' } }); } catch (_) {} }
  await ecrireStatut(u.id, ligneDeLAbonnement(r.data, !!r.data.livemode), Math.floor(t / 1000), { provisoire: true }).catch(() => {});
  return repondre(res, 200, { ok: true, enCours, statut: r.data.status });
}

// LE PASSAGE DU MATIN (api/ship-reminders.js) : la pause commence à la fin du mois payé et finit à la reprise — deux
// instants où rien ne se passe forcément chez Stripe. Le webhook du renouvellement range d'ordinaire `en_pause` à l'heure ;
// ce passage le RATTRAPE : chaque ligne qui porte une pause VRM (`comptes_vendeurs.pause`, rangée par le webhook signé,
// donc la même que chez Stripe) passe `active` ⇄ `en_pause` selon l'heure, et la pause finie est retirée de la ligne.
// COMPARER-ET-ÉCHANGER : l'écriture ne passe que si la ligne porte ENCORE ce qui a été lu (`maj` et `statut`) ; un webhook
// arrivé entre-temps gagne. Seuls `statut`, `comptes_vendeurs` et `maj` changent ; un abonnement résilié, impayé ou fini
// n'est jamais touché (seuls `active` et `en_pause` sont lus). Une lecture ratée n'écrit RIEN.
export const SELECT_PAUSES = 'owner,statut,maj,comptes_vendeurs';
export async function passagePauses({ url, service, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (!url || !service) return { fait: false, arret: 'cle de service absente' };
  const h = { apikey: service, Authorization: `Bearer ${service}` };
  let lignes;
  try {
    const r = await fetcher(`${url}/rest/v1/abonnements?statut=in.(active,${STATUT_EN_PAUSE})&comptes_vendeurs->pause=not.is.null&select=${SELECT_PAUSES}&order=owner.asc&limit=1000`, { headers: h });
    lignes = r.ok ? await r.json().catch(() => null) : null;
  } catch (_) { lignes = null; }
  if (!Array.isArray(lignes)) return { fait: false, arret: 'abonnements illisibles' };
  let ecrits = 0; const ignores = {};
  const ign = (k) => { ignores[k] = (ignores[k] || 0) + 1; };
  for (const a of lignes) {
    const cv = a && a.comptes_vendeurs && typeof a.comptes_vendeurs === 'object' ? a.comptes_vendeurs : null;
    const p = cv && cv.pause;
    if (!a || !a.owner || !p || !a.maj || ![STATUT_EN_PAUSE, 'active'].includes(a.statut)) { ign('sans pause'); continue; }
    const finie = !(Date.parse(p.reprise || '') > maintenant);
    const statut = pauseEnCours(p, maintenant) ? STATUT_EN_PAUSE : 'active';
    if (statut === a.statut && !finie) { ign('a jour'); continue; }
    const { pause: _p, ...sansPause } = cv;
    const corps = { statut, comptes_vendeurs: finie ? sansPause : cv, maj: new Date(maintenant).toISOString() };
    try {
      const w = await fetcher(`${url}/rest/v1/abonnements?owner=eq.${encodeURIComponent(a.owner)}&maj=eq.${encodeURIComponent(a.maj)}&statut=eq.${encodeURIComponent(a.statut)}&select=owner`, {
        method: 'PATCH', headers: { ...h, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(corps) });
      const out = w.ok ? await w.json().catch(() => null) : null;
      if (Array.isArray(out) && out.length === 1) ecrits++; else ign(Array.isArray(out) ? 'devance' : 'ecriture');
    } catch (_) { ign('ecriture'); }
  }
  return { fait: true, lus: lignes.length, ecrits, ignores };
}
