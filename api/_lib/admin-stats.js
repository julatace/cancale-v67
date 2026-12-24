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
import { lireTout, lireUsage, etiquetteVendeur, lireComptes } from './pilotage.js';
import { blocFondateur } from '../../src/admin/fondateurRegles.js';   // (22 déc., « améliore tout ») le pilotage d'un coup d'œil
import { resumerVisites, PREFIXE_VISITES } from './visites-accueil.js';
import { stripeApi as stripeApiReel, stripePret } from './stripe.js';
import { agregerVentes, compterRaisons, offreDuPlan, JOUR_MS } from '../../src/admin/statsRegles.js';
import { agregerRetours, ID_RETOUR_SEMAINE } from '../../src/admin/retourSemaine.js';
import { planDeCle, recettesParOffre } from '../../src/admin/bilanRegles.js';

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
    // « Coûts et recettes » (22 déc.) : les abonnements des vendeurs (plan, statut, client Stripe pour relier Stripe à un
    // vendeur), les gains de parrainage du mois (049), la dépense d'IA en ligne (067), les pseudos (sur demande seulement).
    abos: `abonnements?${pasMoi}&select=owner,plan,statut,mode_test,client_stripe`,
    parrainage: (ym) => `parrainage_gains?mois=eq.${ym}&annulee_le=is.null&select=montant_centimes,rembourse_centimes`,
    iaGlobal: 'ia_global?select=periode,micro',
    iaVendeurs: (periode) => `ia_depenses?periode=eq.${periode}&${pasMoi}&select=owner,micro`,
    noms: `vinted_accounts?${pasMoi}&select=owner,login`,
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

// Une table pas encore créée (migration pas appliquée) se DIT : 404 ⇒ { absente: true } ; une autre panne ⇒ null.
async function lireOuAbsente(env, fetcher, chemin) {
  const l = await lireTout(env, fetcher, chemin);
  if (l) return l;
  const { url, service } = cfg(env);
  try { const r = await fetcher(`${url}/rest/v1/${chemin}&limit=1`, { headers: { apikey: service, Authorization: 'Bearer ' + service } }); if (r && r.status === 404) return { absente: true }; } catch (_) {}
  return null;
}
const MICRO_PAR_CENTIME = 10000;   // la dépense d'IA est rangée en micro-euros (plan-regle.js : 1 $ compté 1 €, borne haute)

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

export async function calculerStats({ proprio, env = process.env, fetcher = fetchAvecDelai, stripeApi = stripeApiReel, stripeBranche = stripePret(), maintenant = Date.now(), noms = false }) {
  const q = requetesStats(proprio);
  const exclus = (id) => !id || id === proprio || id === NEUTRE;
  const depuis = Math.floor((maintenant - 30 * JOUR_MS) / 1000);
  const ym = moisParis(maintenant), periodeIa = 'M' + ym;
  const debutMois = Math.floor(Date.parse(ym + '-01T00:00:00+01:00') / 1000);
  const [ventes, choix, retours, visites, place, clients, resilies, evenements, abos, parr, iaG, iaV, actifsStripe, rembs, lesNoms, tousStripe, comptes] = await Promise.all([
    lireTout(env, fetcher, q.ventes), lireTout(env, fetcher, q.choix), lireTout(env, fetcher, q.retours), lireTout(env, fetcher, q.visites),
    lireUsage(env, fetcher, exclus, 500).catch(() => null),
    stripeBranche ? lireTout(env, fetcher, q.clientsProprio) : Promise.resolve(null),
    stripeBranche ? listerStripe(stripeApi, 'subscriptions', { status: 'canceled', 'created[gte]': depuis - 400 * 86400 }).catch(() => null) : Promise.resolve(null),
    stripeBranche ? listerStripe(stripeApi, 'events', { type: 'customer.subscription.updated', 'created[gte]': depuis }).catch(() => null) : Promise.resolve(null),
    lireTout(env, fetcher, q.abos), lireOuAbsente(env, fetcher, q.parrainage(ym)), lireOuAbsente(env, fetcher, q.iaGlobal), lireOuAbsente(env, fetcher, q.iaVendeurs(periodeIa)),
    stripeBranche ? listerStripe(stripeApi, 'subscriptions', { status: 'active' }).catch(() => null) : Promise.resolve(null),
    stripeBranche ? listerStripe(stripeApi, 'refunds', { 'created[gte]': debutMois }).catch(() => null) : Promise.resolve(null),
    noms ? lireTout(env, fetcher, q.noms) : Promise.resolve(null),
    // (22 déc., « améliore tout ») TOUS les abonnements, remises comprises (`expand` : le coupon lisible), pour le MRR par
    // offre, la courbe sur 12 mois, le churn, la durée de vie ; et les comptes (date d'inscription) pour les cohortes.
    stripeBranche ? listerStripe(stripeApi, 'subscriptions', { status: 'all', expand: ['data.discounts'] }).catch(() => null) : Promise.resolve(null),
    lireComptes(env, fetcher).catch(() => null),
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
  const bilan = assemblerBilan({ proprio, ym, abos, parr, iaG, iaV, place, actifsStripe, rembs, lesNoms, clientsProprio: clients, stripeBranche, raisons });
  // (22 déc.) LE PILOTAGE D'UN COUP D'ŒIL (src/admin/fondateurRegles.js) : Stripe lu EN ENTIER, sinon « pas su » (une liste
  // coupée ferait un MRR trop bas présenté comme complet). Les cohortes : seulement si les comptes ET la table `abonnements`
  // se lisent (sans elle on ne relie pas un compte à Stripe).
  let fondateur = null;
  if (!stripeBranche) raisons.fondateur = 'stripe-absent';
  else if (!tousStripe || !tousStripe.complet || !clients) raisons.fondateur = 'stripe-muet';
  else {
    const exclusClients = new Set(clients.map((c) => c && c.client_stripe).filter(Boolean));
    const vendeurs = Array.isArray(comptes) ? comptes.filter((c) => !exclus(c.id)) : null;
    let lien = null;
    if (Array.isArray(abos)) { lien = new Map(); for (const a of abos) { const o = String((a && a.owner) || '').toLowerCase(); if (!a || !a.client_stripe || exclus(o)) continue; const l = lien.get(o) || []; l.push(a.client_stripe); lien.set(o, l); } }
    // En mode test de Stripe, tout est `livemode:false` : on ne l'écarte pas (sinon il ne resterait rien à regarder).
    const modeTest = tousStripe.liste.length > 0 && tousStripe.liste.every((x) => x && x.livemode === false);
    fondateur = blocFondateur({ subs: tousStripe.liste, exclusClients, comptes: vendeurs, clients: vendeurs ? lien : null, maintenant, testExclus: !modeTest });
    fondateur.modeTest = modeTest;
    if (!fondateur.cohortes) raisons.fondateurCohortes = !vendeurs ? 'comptes-illisibles' : 'base';
  }
  return { ok: true, at: new Date(maintenant).toISOString(), ventes: ventesBloc, retours: retoursBloc, visites: visitesBloc, place: placeBloc, departs, bilan, fondateur, raisons };
}

// « COÛTS ET RECETTES » : des agrégats et des lignes par CLÉ ANONYME (« V-3fa9c2 »), jamais un identifiant. Les pseudos ne
// partent QUE si le propriétaire les demande (`&noms=1`), et jamais avec un identifiant de compte.
export function assemblerBilan({ proprio, ym, abos, parr, iaG, iaV, place, actifsStripe, rembs, lesNoms, clientsProprio, stripeBranche, raisons }) {
  const rb = {};
  const exclu = (o) => !o || String(o).toLowerCase() === proprio || o === NEUTRE;
  const ownerDeClient = new Map((Array.isArray(abos) ? abos : []).filter((a) => a && a.client_stripe).map((a) => [a.client_stripe, String(a.owner || '').toLowerCase()]));
  const clientsMoi = new Set((Array.isArray(clientsProprio) ? clientsProprio : []).map((c) => c && c.client_stripe).filter(Boolean));
  // Les abonnés : Stripe d'abord (montant LU, période lue), sinon la base (prix de l'offre, ESTIMÉ).
  let lignesAbos = null, source = null;
  if (actifsStripe && actifsStripe.complet) {
    source = 'stripe';
    lignesAbos = [];
    for (const s of actifsStripe.liste) {
      const cl = clientDe(s); if (!cl || clientsMoi.has(cl)) continue;
      const it = s.items && s.items.data && s.items.data[0], pr = it && it.price;
      const pd = planDeCle(pr && (pr.lookup_key || pr.nickname));
      const cur = String((pr && pr.currency) || 'eur').toLowerCase();
      const an = pr && pr.recurring && pr.recurring.interval === 'year';
      const montant = pr && Number.isFinite(pr.unit_amount) && cur === 'eur' ? (an ? Math.round(pr.unit_amount / 12) : pr.unit_amount) * (Number(it.quantity) || 1) : undefined;
      lignesAbos.push({ owner: ownerDeClient.get(cl) || null, plan: pd ? pd.plan : null, periode: an ? 'an' : 'mois', statut: s.status, test: s.livemode === false, montantMois: montant });
    }
  } else if (Array.isArray(abos)) {
    source = 'base';
    lignesAbos = abos.filter((a) => a && !exclu(String(a.owner || '').toLowerCase())).map((a) => { const pd = planDeCle(a.plan); return { owner: String(a.owner).toLowerCase(), plan: pd ? pd.plan : null, periode: null, statut: a.statut, test: !!a.mode_test }; });
  } else rb.abonnements = 'base';
  const offres = recettesParOffre(lignesAbos);
  // Remboursements du mois (Stripe, euros seulement ; une autre devise est écartée et dite).
  let remboursements = null, autresDevises = 0;
  if (rembs && rembs.complet) { remboursements = 0; for (const r of rembs.liste) { if (!r || r.status === 'failed' || r.status === 'canceled') continue; if (String(r.currency || '').toLowerCase() !== 'eur') { autresDevises++; continue; } remboursements += Number(r.amount) || 0; } }
  else rb.remboursements = stripeBranche ? 'stripe-muet' : 'stripe-absent';
  let parrainage = null;
  if (Array.isArray(parr)) parrainage = parr.reduce((s, g) => s + Math.max(0, (Number(g.montant_centimes) || 0) - (Number(g.rembourse_centimes) || 0)), 0);
  else rb.parrainage = parr && parr.absente ? 'migration-049' : 'base';
  // L'IA en ligne : la dépense par mois (12 derniers) et par vendeur (mois en cours), en centimes.
  let ia = null, iaParVendeur = null;
  if (Array.isArray(iaG)) ia = { mois: iaG.filter((x) => x && /^M\d{4}-\d{2}$/.test(String(x.periode))).map((x) => ({ ym: String(x.periode).slice(1), centimes: Math.round((Number(x.micro) || 0) / MICRO_PAR_CENTIME) })).sort((a, b) => a.ym.localeCompare(b.ym)).slice(-12) };
  else rb.ia = iaG && iaG.absente ? 'migration-067' : 'base';
  if (Array.isArray(iaV)) { iaParVendeur = new Map(); for (const x of iaV) if (x && !exclu(String(x.owner || '').toLowerCase())) iaParVendeur.set(etiquetteVendeur(x.owner), Math.round((Number(x.micro) || 0) / MICRO_PAR_CENTIME)); }
  // Par vendeur (clé anonyme) : taille (041), IA, offre.
  const parV = new Map();
  const pose = (v, k, val) => { const o = parV.get(v) || { v }; o[k] = val; parV.set(v, o); };
  if (place && !place.absente && Array.isArray(place.lignes)) for (const l of place.lignes) pose(l.vendeur, 'octets', l.octets);
  for (const a of lignesAbos || []) if (a.owner) { const v = etiquetteVendeur(a.owner); pose(v, 'plan', a.plan); pose(v, 'periode', a.periode); pose(v, 'statut', a.statut); pose(v, 'test', a.test); }
  if (iaParVendeur) for (const [v, c] of iaParVendeur) pose(v, 'iaCentimes', c);
  const vendeurs = [...parV.values()].map((x) => ({ ...x, octets: Number.isFinite(x.octets) ? x.octets : null, iaCentimes: iaParVendeur ? (x.iaCentimes || 0) : null }));
  let nomsBloc = null;
  if (Array.isArray(lesNoms)) { nomsBloc = {}; for (const n of lesNoms) { if (!n || exclu(String(n.owner || '').toLowerCase()) || !n.login) continue; const v = etiquetteVendeur(n.owner); if (!nomsBloc[v]) nomsBloc[v] = String(n.login).slice(0, 40); } }
  Object.assign(raisons, Object.fromEntries(Object.entries(rb).map(([k, v]) => ['bilan_' + k, v])));
  return { mois: ym, source, offres, remboursements, autresDevises, parrainage, ia, vendeurs, octetsTotal: place && !place.absente ? place.octetsTotal : null, noms: nomsBloc, raisons: rb };
}

const memoire = new Map();
export function viderMemoireStats() { memoire.clear(); }
export async function routeStatsAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, stripeApi, stripeBranche, maintenant = Date.now(), frais = false, noms = false }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const m = memoire.get(proprio);
  if (!frais && !noms && m && maintenant - m.t >= 0 && maintenant - m.t < CACHE_MS) return { code: 200, corps: { ...m.corps, memoire: true } };
  const opts = { proprio, env, fetcher, maintenant, noms: !!noms };
  if (stripeApi) opts.stripeApi = stripeApi;
  if (stripeBranche !== undefined) opts.stripeBranche = stripeBranche;
  const corps = await calculerStats(opts);
  if (!noms) memoire.set(proprio, { t: maintenant, corps });
  return { code: 200, corps: { ...corps, memoire: false } };
}
