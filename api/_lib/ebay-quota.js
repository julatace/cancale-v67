// api/_lib/ebay-quota.js
// ════════════════════════════════════════════════════════════════════════════
//  LE QUOTA eBAY DE TOUT VRM, COMPTÉ PAR JOUR ET PAR API (24 déc. 2026, lot ebay-quota)
// ════════════════════════════════════════════════════════════════════════════
// eBay ouvre aux clients. Le plafond d'eBay est celui de L'APPLICATION VRM, commun à tous les vendeurs (doc « API Call
// Limits », plafonds par défaut ci-dessous — ⚠️ NON MESURÉ d'ici : developer.ebay.com n'est pas joignable de la session qui
// a écrit ce module). Le frein PAR VENDEUR (api/_lib/ebay-appels.js) vit en mémoire de l'instance : personne ne savait
// combien TOUT VRM avait consommé aujourd'hui. Ici :
//   1. CHAQUE appel eBay compté (celui qui PART : la garde de fetchAvecDelai, après le frein par vendeur) est ajouté, dans
//      l'instance, à un panier `jour UTC → API → n` ; chaque réponse d'eBay note l'état de l'API (dernier succès, dernière
//      panne, panne d'affilée, dernier 429 d'eBay) ;
//   2. le panier est VERSÉ dans UNE ligne dédiée, `ebay_tokens_quota_app` du propriétaire NEUTRE (préfixe `ebay_tokens` :
//      aucun navigateur ne la lit ni ne l'écrit — migration 058 et garde 014 ; AUCUNE migration neuve), par
//      comparer-et-échanger (`modifierDonnee`, `data.rev`). ⚠️ §5 : une LECTURE ratée n'écrit RIEN, et le panier est
//      GARDÉ pour le versement suivant (rien n'est perdu, rien n'est effacé) ; une écriture refusée, pareil ;
//   3. le plafond RÉEL d'eBay, quand eBay le dit (Developer Analytics `getRateLimits`, une lecture par heure au plus, jeton
//      d'application) : `limite`, `restant`, `raz` par API — il prime sur la table documentée ;
//   4. `niveauQuota` : 'ok' · 'proche' (≥ 70 % d'une API) · 'epuise' (≥ 98 %, ou un 429 d'eBay il y a moins d'une heure) ·
//      'inconnu' (ligne pas lue : « pas su » ne vaut pas « ok ») ; `panne` : une API qui échoue d'affilée depuis 30 min ;
//   5. `passageAutoPermis` : près du plafond, les RELECTURES AUTOMATIQUES (veille eBay, alertes d'achat) ralentissent —
//      'proche' (≥ 70 %) ⇒ plus de relecture rapprochée (15 min) : la veille de chaque heure seule ; ≥ 80 % ⇒ une heure sur
//      trois (premier quart d'heure des heures UTC multiples de 3) ; 'epuise' ⇒ aucune jusqu'au jour suivant. Les GESTES du vendeur (route api/ebay.js) ne sont jamais freinés ici. « Pas su » ne freine pas.
// La ligne ne porte AUCUNE donnée d'un vendeur : des nombres par API. `/api/sante` en dit le niveau et le pourcentage.
// Tenu par scripts/audit-ebay-quota.cjs (exécuté : fetchAvecDelai, garde, versement, lecture ratée ⇒ rien d'écrit).
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const LIGNE_QUOTA = 'ebay_tokens_quota_app';
export const JOURS_GARDES = 8;
// Les plafonds PAR JOUR, par défaut, de la page « API Call Limits » d'eBay (application sans « Application Growth Check »).
// ⚠️ Non mesurés d'ici ; une API absente de la table vaut `PLAFOND_INCONNU` (le plus bas de la page : on ne suppose jamais plus).
export const PLAFONDS_DOC = Object.freeze({
  trading: 5000,
  'buy.browse': 5000,
  'commerce.taxonomy': 5000,
  'commerce.catalog': 10000,
  'sell.inventory': 2000000,
  'sell.fulfillment': 100000,
  'sell.account': 25000,
  'sell.finances': 25000,
  'sell.marketing': 10000,
  'sell.metadata': 5000,
  'sell.negotiation': 5000,
  'sell.analytics': 5000,
  'sell.feed': 5000,
  'post-order': 5000,
  'commerce.notification': 10000,
  'commerce.media': 5000,
  'developer.analytics': 5000,
});
export const PLAFOND_INCONNU = 5000;
export const SEUIL_PROCHE = 0.7;   // (24 déc., analyse de capacité) dès 70 % : la veille s'espace
export const SEUIL_SERRE = 0.8;    // dès 80 % : une heure sur trois
export const SEUIL_EPUISE = 0.98;
export const REFUS_EBAY_MS = 3600e3;       // un 429 d'eBay compte « épuisé » une heure
export const PANNE_SUITE = 5;              // 5 échecs d'affilée…
export const PANNE_FRAICHE_MS = 30 * 60e3; // …le dernier il y a moins de 30 min
export const LIMITES_FRAICHES_MS = 2 * 3600e3;
export const LIMITES_TOUTES_LES_MS = 55 * 60e3;
export const CACHE_MS = 10 * 60e3;         // au-delà, le niveau gardé par l'instance n'est plus su
export const VERSER_TOUTES_LES_MS = 30e3;

const HOTES = /^(api|apiz|apim)(\.sandbox)?\.ebay\.com$/i;
const HORS = [/^\/identity\/v1\/oauth2\/token/i, /^\/commerce\/notification\/v1\/public_key\//i];
const n0 = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
export const jourUtc = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// L'API d'une adresse eBay (`null` : pas un appel eBay compté). Trading : `/ws/api.dll` ; REST : les deux premiers segments.
export function apiDe(url) {
  let u; try { u = new URL(String((url && url.url) || url)); } catch (_) { return null; }
  if (!HOTES.test(u.hostname)) return null;
  if (HORS.some((re) => re.test(u.pathname))) return null;
  if (/^\/ws\/api\.dll/i.test(u.pathname)) return 'trading';
  const s = u.pathname.split('/').filter(Boolean).map((x) => x.toLowerCase());
  if (s[0] === 'post-order') return 'post-order';
  if (s.length >= 2 && /^[a-z_-]{2,30}$/.test(s[0]) && /^[a-z_-]{2,40}$/.test(s[1])) return `${s[0]}.${s[1]}`;
  return 'autre';
}

// ── LE PANIER DE L'INSTANCE (rien n'en sort avant un versement ABOUTI) ──────────────────────────────────────────────
let panier = { jours: {}, etat: {}, limites: null };
export function oublierPanier() { panier = { jours: {}, etat: {}, limites: null }; cache = null; dernierVersement = 0; }   // bancs
export const lirePanier = () => JSON.parse(JSON.stringify(panier));
const etatApi = (api) => (panier.etat[api] || (panier.etat[api] = { ok: 0, ko: 0, suite: 0, q: 0 }));

export function noterAppel(url, maintenant = Date.now()) {
  const api = apiDe(url); if (!api) return null;
  const j = jourUtc(maintenant);
  const jour = panier.jours[j] || (panier.jours[j] = {});
  jour[api] = (jour[api] || 0) + 1;
  // Le panier ne garde que les jours utiles (un versement qui rate longtemps ne fait pas gonfler l'instance).
  const cles = Object.keys(panier.jours).sort();
  for (const k of cles.slice(0, Math.max(0, cles.length - JOURS_GARDES))) delete panier.jours[k];
  return api;
}
// `statut` : le code HTTP d'eBay, 0 = pas de réponse (réseau, délai). Un 429 = le quota d'eBay ; 5xx/0 = une panne ; le reste = eBay répond.
export function noterReponse(url, statut, maintenant = Date.now()) {
  const api = apiDe(url); if (!api) return null;
  const e = etatApi(api);
  const s = Number(statut) || 0;
  if (s === 429) { e.q = maintenant; e.ok = maintenant; e.suite = 0; }
  else if (s === 0 || s >= 500) { e.ko = maintenant; e.suite += 1; }
  else { e.ok = maintenant; e.suite = 0; }
  return api;
}
// Trading répond 200 avec ErrorCode 518 (« Call usage limit ») : l'appelant qui le lit le dit ici.
export function noterQuotaRefuse(api = 'trading', maintenant = Date.now()) { const e = etatApi(api); e.q = maintenant; }

// ── LA FUSION (pure) : la ligne lue + un panier ⇒ la ligne à écrire ────────────────────────────────────────────────
export function fusionner(d, p, maintenant = Date.now()) {
  const base = d && typeof d === 'object' ? d : {};
  const jours = {};
  for (const [k, v] of Object.entries(base.jours && typeof base.jours === 'object' ? base.jours : {})) if (v && typeof v === 'object') jours[k] = { ...v };
  for (const [k, v] of Object.entries((p && p.jours) || {})) {
    const j = jours[k] || (jours[k] = {});
    for (const [api, n] of Object.entries(v || {})) j[api] = n0(j[api]) + n0(n);
  }
  for (const k of Object.keys(jours).sort().slice(0, Math.max(0, Object.keys(jours).length - JOURS_GARDES))) delete jours[k];
  const etat = {};
  for (const [api, v] of Object.entries(base.etat && typeof base.etat === 'object' ? base.etat : {})) if (v && typeof v === 'object') etat[api] = { ok: n0(v.ok), ko: n0(v.ko), suite: n0(v.suite), q: n0(v.q) };
  for (const [api, v] of Object.entries((p && p.etat) || {})) {
    const a = etat[api] || { ok: 0, ko: 0, suite: 0, q: 0 };
    const ok = Math.max(a.ok, n0(v.ok)), ko = Math.max(a.ko, n0(v.ko));
    // Les échecs d'affilée : ceux qui suivent le dernier succès connu, d'un côté comme de l'autre.
    const suite = ko > ok ? (a.ko > ok ? a.suite : 0) + (n0(v.ko) > ok ? n0(v.suite) : 0) : 0;
    etat[api] = { ok, ko, suite, q: Math.max(a.q, n0(v.q)) };
  }
  const limBase = base.limites && typeof base.limites === 'object' ? base.limites : null;
  const limites = p && p.limites && (!limBase || n0(p.limites.lueA) >= n0(limBase.lueA)) ? p.limites : limBase;
  const { rev: _rev, ...reste } = base;
  return { ...reste, v: 1, jours, etat, ...(limites ? { limites } : {}), majA: maintenant };
}

// Retire du panier ce qui vient d'être versé (ce qui est arrivé PENDANT le versement reste).
function retirer(instantane) {
  for (const [k, v] of Object.entries(instantane.jours || {})) {
    const j = panier.jours[k]; if (!j) continue;
    for (const [api, n] of Object.entries(v)) { const r = n0(j[api]) - n0(n); if (r > 0) j[api] = r; else delete j[api]; }
    if (!Object.keys(j).length) delete panier.jours[k];
  }
  for (const [api, v] of Object.entries(instantane.etat || {})) {
    const e = panier.etat[api];
    if (e && e.ok === v.ok && e.ko === v.ko && e.suite === v.suite && e.q === v.q) delete panier.etat[api];
  }
  if (instantane.limites && panier.limites && panier.limites.lueA === instantane.limites.lueA) panier.limites = null;
}
const panierVide = (p) => !Object.keys(p.jours).length && !Object.keys(p.etat).length && !p.limites;

// ── LE NIVEAU (pur) ────────────────────────────────────────────────────────────────────────────────────────────────
// `d` : la ligne lue (undefined/false = pas lue ⇒ 'inconnu' ; null = absente ⇒ rien compté aujourd'hui).
export function niveauQuota(d, maintenant = Date.now()) {
  if (d === undefined || d === false) return { niveau: 'inconnu', panne: null, pire: null, apis: [] };
  const base = d && typeof d === 'object' ? d : {};
  const jour = jourUtc(maintenant);
  const compte = base.jours && base.jours[jour] && typeof base.jours[jour] === 'object' ? base.jours[jour] : {};
  const lim = base.limites && typeof base.limites === 'object' && maintenant - n0(base.limites.lueA) < LIMITES_FRAICHES_MS && base.limites.apis && typeof base.limites.apis === 'object' ? base.limites.apis : {};
  const etat = base.etat && typeof base.etat === 'object' ? base.etat : {};
  const noms = new Set([...Object.keys(compte), ...Object.keys(lim), ...Object.keys(etat)]);
  const apis = [];
  let panne = false;
  for (const api of noms) {
    const vrm = n0(compte[api]);
    const l = lim[api] && n0(lim[api].limite) ? lim[api] : null;
    const limite = l ? n0(l.limite) : (PLAFONDS_DOC[api] || PLAFOND_INCONNU);
    const utilise = Math.max(vrm, l ? Math.max(0, n0(l.limite) - n0(l.restant)) : 0);
    const e = etat[api] || {};
    const refus = n0(e.q) > 0 && maintenant - n0(e.q) < REFUS_EBAY_MS;
    const enPanne = n0(e.suite) >= PANNE_SUITE && n0(e.ko) > n0(e.ok) && maintenant - n0(e.ko) < PANNE_FRAICHE_MS;
    if (enPanne) panne = true;
    apis.push({ api, utilise, limite, pct: Math.min(999, Math.round((utilise / limite) * 100)), source: l ? 'ebay' : 'doc', refus, panne: enPanne, ...(l && l.raz ? { raz: String(l.raz) } : {}) });
  }
  apis.sort((a, b) => (b.refus - a.refus) || (b.pct - a.pct) || a.api.localeCompare(b.api));
  const pire = apis[0] || null;
  const epuise = apis.some((a) => a.refus || a.utilise >= a.limite * SEUIL_EPUISE);
  const proche = apis.some((a) => a.utilise >= a.limite * SEUIL_PROCHE);
  return { niveau: epuise ? 'epuise' : proche ? 'proche' : 'ok', panne, pire, apis, jour };
}

// ── LE RALENTI DES RELECTURES AUTOMATIQUES (pur) ────────────────────────────────────────────────────────────────────
// `rapide` : la relecture rapprochée (toutes les 15 min, comptes pas « en direct ») — la première à s'espacer.
export function relectureAutoPermise(n, maintenant = Date.now(), { rapide = false } = {}) {
  if (!n || n.niveau === 'inconnu' || n.niveau === 'ok') return { ok: true, niveau: n ? n.niveau : 'inconnu' };
  if (n.niveau === 'epuise') return { ok: false, raison: 'epuise', niveau: 'epuise' };
  if (rapide) return { ok: false, raison: 'proche', niveau: 'proche' };
  const serre = (n.apis || []).some((a) => a.utilise >= a.limite * SEUIL_SERRE);
  if (!serre) return { ok: true, niveau: 'proche', ralenti: true };
  const d = new Date(maintenant);
  const ok = d.getUTCHours() % 3 === 0 && d.getUTCMinutes() < 15;
  return ok ? { ok: true, niveau: 'proche', ralenti: true } : { ok: false, raison: 'proche', niveau: 'proche' };
}

// ── LE NIVEAU GARDÉ PAR L'INSTANCE (pour une décision sans lecture) ────────────────────────────────────────────────
let cache = null;   // { d, lu }
let dernierVersement = 0;
export function niveauCourant(maintenant = Date.now()) {
  if (!cache || maintenant - cache.lu > CACHE_MS) return niveauQuota(undefined, maintenant);
  // Ce qui n'est pas encore versé compte aussi (le panier de l'instance).
  return niveauQuota(fusionner(cache.d, panier, maintenant), maintenant);
}

// ── LE VERSEMENT ───────────────────────────────────────────────────────────────────────────────────────────────────
// `modifierDonnee(id, owner, f)` : celui d'api/_lib/ebay.js — true écrit (ou rien à écrire) · false écriture ratée ·
// null LECTURE ratée (et alors `f` n'a pas écrit). Rend { ecrit, raison?, niveau }.
export async function verserCompteur({ modifierDonnee, maintenant = Date.now(), force = false } = {}) {
  if (typeof modifierDonnee !== 'function') return { ecrit: false, raison: 'sans-base', niveau: niveauCourant(maintenant) };
  const instantane = lirePanier();
  const vide = panierVide(instantane);
  if (vide && !force && cache && maintenant - cache.lu < CACHE_MS / 2) return { ecrit: false, raison: 'rien', niveau: niveauCourant(maintenant) };
  let lu = undefined, ecrite = null;
  let r = null;
  try {
    r = await modifierDonnee(LIGNE_QUOTA, NEUTRE, (d) => {
      lu = d;
      if (vide) { ecrite = d; return undefined; }
      ecrite = fusionner(d, instantane, maintenant);
      return ecrite;
    });
  } catch (_) { r = null; }
  dernierVersement = maintenant;
  if (r !== true) return { ecrit: false, raison: r === null ? 'lecture' : 'ecriture', niveau: niveauCourant(maintenant) };   // rien écrit, panier gardé
  if (!vide) retirer(instantane);
  cache = { d: ecrite === undefined ? lu : ecrite, lu: maintenant };
  return { ecrit: !vide, niveau: niveauCourant(maintenant) };
}
// La route d'eBay : un versement au plus toutes les 30 s par instance, et jamais plus de `bornerMs` d'attente pour le vendeur.
export async function synchroniserQuota({ modifierDonnee, maintenant = Date.now(), bornerMs = 1500 } = {}) {
  if (maintenant - dernierVersement < VERSER_TOUTES_LES_MS) return null;
  dernierVersement = maintenant;
  const p = verserCompteur({ modifierDonnee, maintenant }).catch(() => null);
  return Promise.race([p, new Promise((ok) => { const t = setTimeout(() => ok(null), bornerMs); if (t && t.unref) t.unref(); })]);
}

// Un passage AUTOMATIQUE (cron) : relire le compteur (et verser le panier), puis décider. Rend { ok, raison?, niveau }.
export async function passageAutoPermis({ modifierDonnee, maintenant = Date.now(), rapide = false } = {}) {
  const v = await verserCompteur({ modifierDonnee, maintenant, force: true });
  const n = v && v.niveau ? v.niveau : niveauCourant(maintenant);
  const dec = relectureAutoPermise(n, maintenant, { rapide });
  return { ...dec, pct: n.pire ? n.pire.pct : null, api: n.pire ? n.pire.api : null };
}

// ── LE PLAFOND RÉEL D'eBAY (Developer Analytics `getRateLimits`) ───────────────────────────────────────────────────
// Forme de la documentation (non mesurée) : { rateLimits: [{ apiContext, apiName, resources: [{ name, rates: [{ count,
// limit, remaining, reset, timeWindow }] }] }] }. Par API : la ressource la plus entamée (count/limit le plus haut).
const CONTEXTES = ['tradingapi', 'sell', 'buy', 'commerce'];
export function cleApiEbay(contexte, nom) {
  const c = String(contexte || '').toLowerCase(), n = String(nom || '').toLowerCase().replace(/[^a-z-]/g, '');
  if (c === 'tradingapi' || n === 'tradingapi') return 'trading';
  if (!n) return null;
  if (n === 'postorder' || n === 'post-order') return 'post-order';
  return `${c}.${n}`;
}
export function limitesDeReponse(j) {
  const out = {};
  for (const g of (j && Array.isArray(j.rateLimits) ? j.rateLimits : [])) {
    const api = cleApiEbay(g && g.apiContext, g && g.apiName); if (!api) continue;
    for (const r of (Array.isArray(g.resources) ? g.resources : [])) for (const t of (Array.isArray(r && r.rates) ? r.rates : [])) {
      const limite = Number(t && t.limit), restant = Number(t && t.remaining);
      if (!(limite > 0) || !Number.isFinite(restant) || restant < 0) continue;
      const fen = Number(t.timeWindow);
      if (Number.isFinite(fen) && fen > 0 && fen < 86400) continue;   // une fenêtre courte (par seconde) n'est pas le quota du jour
      const pris = (limite - restant) / limite, deja = out[api];
      if (!deja || pris > (deja.limite - deja.restant) / deja.limite) out[api] = { limite, restant, ...(typeof t.reset === 'string' ? { raz: t.reset.slice(0, 40) } : {}) };
    }
  }
  return out;
}
export async function rafraichirLimitesEbay({ jetonApplication, fetcher = fetchAvecDelai, origine = 'https://api.ebay.com', maintenant = Date.now(), force = false } = {}) {
  const deja = Math.max(n0(panier.limites && panier.limites.lueA), n0(cache && cache.d && cache.d.limites && cache.d.limites.lueA));
  if (!force && maintenant - deja < LIMITES_TOUTES_LES_MS) return { lu: false, raison: 'frais' };
  const jeton = typeof jetonApplication === 'function' ? await jetonApplication().catch(() => null) : null;
  if (!jeton) return { lu: false, raison: 'jeton' };
  const apis = {};
  let lus = 0;
  for (const c of CONTEXTES) {
    try {
      const r = await fetcher(`${origine}/developer/analytics/v1_beta/rate_limit/?api_context=${c}`, { headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/json' } });
      if (!r || !r.ok) continue;
      Object.assign(apis, limitesDeReponse(await r.json().catch(() => null)));
      lus++;
    } catch (_) { /* pas lu : ce contexte garde la table documentée */ }
  }
  if (!lus) return { lu: false, raison: 'ebay' };
  panier.limites = { lueA: maintenant, apis };
  return { lu: true, apis: Object.keys(apis).length };
}

// ── CE QUE DIT /api/sante (public : des pourcentages, jamais un vendeur ni un volume) ───────────────────────────────
let memoPublic = null;
export const MEMO_PUBLIC_MS = 60e3;
export function resumePublic(n) {
  if (!n || n.niveau === 'inconnu') return null;
  const p = n.pire;
  return { niveau: n.niveau, panne: !!n.panne, pct: p ? Math.min(100, p.pct) : 0, api: p ? p.api : null, ralenti: n.niveau !== 'ok', ...(p && p.raz ? { raz: p.raz } : {}),
    apis: n.apis.filter((a) => a.pct >= 1 || a.refus || a.panne).slice(0, 8).map((a) => ({ api: a.api, pct: Math.min(100, a.pct), ...(a.refus ? { refus: true } : {}), ...(a.panne ? { panne: true } : {}) })) };
}
export async function quotaPublic({ url = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', cle = process.env.SUPABASE_SERVICE_KEY || '', fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memoPublic && maintenant - memoPublic.t < MEMO_PUBLIC_MS) return memoPublic.v;
  let v = null;
  if (cle) {
    try {
      const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${LIGNE_QUOTA}&select=jours:data->jours,etat:data->etat,limites:data->limites&limit=1`, { headers: sbCle(cle), signal: AbortSignal.timeout(4000) });
      const j = r.ok ? await r.json().catch(() => null) : null;
      if (Array.isArray(j)) v = resumePublic(niveauQuota(j[0] || null, maintenant));
    } catch (_) { v = null; }
  }
  memoPublic = { t: maintenant, v };
  return v;
}
export const oublierQuotaPublic = () => { memoPublic = null; };
