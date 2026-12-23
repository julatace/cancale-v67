// ═══════════════════════════════════════════════════════════════════════════
// L'ADMINISTRATION — « STATISTIQUES » : ce que les autres routes ne lisent pas (22 déc. 2026, lot admin-stats)
// `GET /api/compte?mode=pilotage&quoi=stats`
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Je veux toutes les statistiques possibles et imaginables ». L'écran Statistiques
// (src/admin/Statistiques.jsx) lit d'abord les routes qui existent (`mode=pilotage`, `quoi=usage`,
// `quoi=technique`) ; CETTE route n'ajoute que ce qu'aucune ne rend :
//   · VENTES : la photo `widget_stats` que l'app de chaque vendeur publie déjà (vendu du mois, nombre de
//     ventes, vendu depuis le début) — projetée (jamais `select=data`), sous une étiquette ANONYME
//     (« V-3fa9c2 », la même que l'usage par vendeur) ; un vendeur qui a coupé « Aider à améliorer VRM »
//     (`vrm_usage_aide.on = false`) n'est PAS compté ; si ce choix ne se lit pas, les ventes sont « pas su ».
//     Un total qui ne couvre que les vendeurs dont l'app a publié ce mois est « au moins » (§5).
//   · RETOURS : les réponses à la question d'après une semaine (src/admin/retourSemaine.js) — deux textes
//     et un jour, jamais de qui, une adresse ou un numéro masqués ;
//   · VISITES : les compteurs du jour de l'accueil public (déjà rangés, api/_lib/visites-accueil.js) — le
//     haut de l'entonnoir ;
//   · DÉPARTS : les RAISONS de résiliation (codes `cancellation_details.feedback` de Stripe, jamais le
//     commentaire libre) et les CHANGEMENTS D'OFFRE des 30 derniers jours (événements Stripe), clients du
//     propriétaire écartés ; Stripe pas branché ⇒ `null` + 'stripe-absent' ;
//   · PLACE : lignes et octets par vendeur (migration 041, `lireUsage`), pour la place par type et par abonné.
// QUI : la MÊME porte que le reste (propriétaire de l'installation, 403 sinon, RIEN n'est lu avant).
// AUCUNE écriture. TROIS ÉTATS : chaque bloc est la valeur, ou `null` avec sa raison dans `raisons`.
// Banc : scripts/audit-admin-stats.cjs (route EXÉCUTÉE, porte, consentement, aucune fuite d'identifiant).
// ═══════════════════════════════════════════════════════════════════════════
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';
import { lireTout, lireUsage, etiquetteVendeur } from './pilotage.js';
import { resumerVisites, PREFIXE_VISITES } from './visites-accueil.js';
import { stripeApi as stripeApiReel, stripePret } from './stripe.js';
import { agregerVentes, compterRaisons, offreDuPlan, JOUR_MS } from '../../src/admin/statsRegles.js';
import { agregerRetours, ID_RETOUR_SEMAINE } from '../../src/admin/retourSemaine.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const CACHE_MS = 3 * 60 * 1000;
const PAGES_STRIPE = 5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const moisParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7);

export function requetesStats(proprio) {
  const pasMoi = `owner=not.in.(${proprio},${NEUTRE})`;
  return {
    ventes: `app_data?id=eq.widget_stats&${pasMoi}&select=owner,ca:data->>caMois,n:data->>ventesMois,ym:data->>ym,tout:data->>caEncaisse`,
    // Le choix « Aider à améliorer VRM » : UN scalaire projeté de la ligne `main` (jamais `data` entière).
    choix: `app_data?id=eq.main&${pasMoi}&select=owner,on:data->vrm_usage_aide->>on`,
    retours: `app_data?id=eq.${ID_RETOUR_SEMAINE}&${pasMoi}&select=aide:data->reponse->>aide,gene:data->reponse->>gene,at:data->reponse->>at,jamais:data->>jamais`,
    visites: `app_data?owner=eq.${proprio}&id=like.${PREFIXE_VISITES}*&select=id,data`,
    clientsProprio: `abonnements?owner=in.(${proprio},${NEUTRE})&select=client_stripe`,
  };
}

// Les ventes de ceux qui n'ont PAS refusé (absent = allumé, la règle de src/usage/regle.js).
export function ventesConsenties(ventes, choix, ym) {
  if (!Array.isArray(ventes) || !Array.isArray(choix)) return null;
  const refuse = new Set(choix.filter((c) => c && String(c.on) === 'false').map((c) => String(c.owner || '').toLowerCase()));
  const lignes = ventes.filter((l) => l && UUID.test(String(l.owner || '')) && !refuse.has(String(l.owner).toLowerCase()))
    .map((l) => ({ v: etiquetteVendeur(l.owner), ca: l.ca, n: l.n, tout: l.tout, ym: l.ym }));
  const r = agregerVentes(lignes, ym);
  return r ? { ...r, refus: refuse.size } : null;
}

async function listerStripe(stripeApi, chemin, params) {
  const out = []; let apres = null;
  for (let p = 0; p < PAGES_STRIPE; p++) {
    const r = await stripeApi('GET', chemin, { limit: 100, ...params, ...(apres ? { starting_after: apres } : {}) });
    if (!r || !r.ok || !r.data || !Array.isArray(r.data.data)) return null;
    out.push(...r.data.data);
    if (!r.data.has_more || !r.data.data.length) return { liste: out, complet: true };
    apres = r.data.data[r.data.data.length - 1].id;
  }
  return { liste: out, complet: false };
}
const clientDe = (s) => (typeof (s && s.customer) === 'string' ? s.customer : (s && s.customer && s.customer.id) || '');
const cleDePrix = (it) => { const p = it && it.price; return p ? String(p.lookup_key || p.nickname || '') : ''; };

// Les départs (raisons) et les changements d'offre, en codes et en nombres seulement.
export function resumerDeparts({ resilies, evenements, exclus = new Set(), maintenant = Date.now() }) {
  const depuis30 = maintenant - 30 * JOUR_MS;
  const raisons = resilies ? compterRaisons(resilies.liste.filter((s) => s && !exclus.has(clientDe(s)) && Number(s.canceled_at) * 1000 >= depuis30)
    .map((s) => (s.cancellation_details && s.cancellation_details.feedback) || 'aucune')) : null;
  let changements = null;
  if (evenements) {
    const m = new Map();
    for (const ev of evenements.liste) {
      const obj = ev && ev.data && ev.data.object, avant = ev && ev.data && ev.data.previous_attributes;
      if (!obj || !avant || !avant.items || exclus.has(clientDe(obj))) continue;
      const de = offreDuPlan(cleDePrix(avant.items.data && avant.items.data[0])), vers = offreDuPlan(cleDePrix(obj.items && obj.items.data && obj.items.data[0]));
      if (!de || !vers || de === vers) continue;
      const k = de + '>' + vers; m.set(k, (m.get(k) || 0) + 1);
    }
    changements = [...m.entries()].map(([k, n]) => ({ de: k.split('>')[0], vers: k.split('>')[1], n })).sort((a, b) => b.n - a.n);
  }
  return { raisons, raisonsComplet: resilies ? resilies.complet : null, changements, changementsComplet: evenements ? evenements.complet : null };
}

export async function calculerStats({ proprio, env = process.env, fetcher = fetchAvecDelai, stripeApi = stripeApiReel, stripeBranche = stripePret(), maintenant = Date.now() }) {
  const q = requetesStats(proprio);
  const exclus = (id) => !id || id === proprio || id === NEUTRE;
  const depuis = Math.floor((maintenant - 30 * JOUR_MS) / 1000);
  const [ventes, choix, retours, visites, place, clients, resilies, evenements] = await Promise.all([
    lireTout(env, fetcher, q.ventes), lireTout(env, fetcher, q.choix), lireTout(env, fetcher, q.retours), lireTout(env, fetcher, q.visites),
    lireUsage(env, fetcher, exclus, 30).catch(() => null),
    stripeBranche ? lireTout(env, fetcher, q.clientsProprio) : Promise.resolve(null),
    stripeBranche ? listerStripe(stripeApi, 'subscriptions', { status: 'canceled', 'created[gte]': depuis - 400 * 86400 }).catch(() => null) : Promise.resolve(null),
    stripeBranche ? listerStripe(stripeApi, 'events', { type: 'customer.subscription.updated', 'created[gte]': depuis }).catch(() => null) : Promise.resolve(null),
  ]);
  const raisons = {};
  const ventesBloc = ventesConsenties(ventes, choix, moisParis(maintenant));
  if (!ventesBloc) raisons.ventes = !Array.isArray(choix) ? 'consentement' : 'base';
  const retoursBloc = agregerRetours(retours);
  if (!retoursBloc) raisons.retours = 'base';
  const visitesJours = resumerVisites(visites);
  const visitesBloc = visitesJours ? {
    depuis: visitesJours.length ? visitesJours[0].jour : null,
    vues: visitesJours.reduce((s, j) => s + j.vue, 0), essayer: visitesJours.reduce((s, j) => s + j.essayer, 0), connexion: visitesJours.reduce((s, j) => s + j.connexion, 0),
    jours: visitesJours.slice(-30).map((j) => ({ jour: j.jour, vues: j.vue, essayer: j.essayer })),
  } : null;
  if (!visitesBloc) raisons.visites = 'base';
  let placeBloc = null;
  if (place && !place.absente) placeBloc = { octetsAppData: place.octetsTotal, vendeurs: place.vendeurs, plusGros: (place.lignes || []).slice(0, 10).map((l) => ({ vendeur: l.vendeur, lignes: l.lignes, octets: l.octets })) };
  else raisons.place = place && place.absente ? 'migration-041' : 'base';
  let departs = null;
  if (!stripeBranche) raisons.departs = 'stripe-absent';
  else if (!clients || (!resilies && !evenements)) raisons.departs = 'stripe-muet';
  else {
    const ex = new Set(clients.map((c) => c && c.client_stripe).filter(Boolean));
    departs = resumerDeparts({ resilies, evenements, exclus: ex, maintenant });
    if (!resilies) raisons.departsRaisons = 'stripe-muet';
    if (!evenements) raisons.departsChangements = 'stripe-muet';
  }
  return { ok: true, at: new Date(maintenant).toISOString(), ventes: ventesBloc, retours: retoursBloc, visites: visitesBloc, place: placeBloc, departs, raisons };
}

const memoire = new Map();
export function viderMemoireStats() { memoire.clear(); }
export async function routeStatsAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, stripeApi, stripeBranche, maintenant = Date.now(), frais = false }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const m = memoire.get(proprio);
  if (!frais && m && maintenant - m.t >= 0 && maintenant - m.t < CACHE_MS) return { code: 200, corps: { ...m.corps, memoire: true } };
  const opts = { proprio, env, fetcher, maintenant };
  if (stripeApi) opts.stripeApi = stripeApi;
  if (stripeBranche !== undefined) opts.stripeBranche = stripeBranche;
  const corps = await calculerStats(opts);
  memoire.set(proprio, { t: maintenant, corps });
  return { code: 200, corps: { ...corps, memoire: false } };
}
