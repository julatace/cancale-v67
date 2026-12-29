// ═══════════════════════════════════════════════════════════════════════════
// LE PILOTAGE — LA MESURE D'USAGE CÔTÉ SERVEUR (18 déc. 2026, lot pilotage-admin)
// `POST /api/compte?mode=usage` (recevoir un lot) · `GET /api/compte?mode=pilotage&quoi=usage` (le lire)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « une vue globale de mon application … les heures de connexion, le temps moyen qu'un
// utilisateur passe, la satisfaction, s'il utilise plus Vinted, les messages aux favoris, combien de
// ventes il fait après un message au favori grâce à VRM, est-ce que les boutons sont utilisés … ».
//
// RECEVOIR (n'importe quel vendeur connecté, « Aider à améliorer VRM » allumé chez lui) :
//   · le jeton de la session est VÉRIFIÉ (jamais rangé) ; sans lui ⇒ 401, rien d'écrit ;
//   · le lot repasse par `normaliserUsage` (src/usage/regle.js, la règle de l'appareil) : seulement
//     des compteurs sous des clés fermées ; un jour autre qu'aujourd'hui ou hier (Paris) ⇒ 400 ;
//   · l'identité devient un PSEUDONYME : HMAC-SHA256(clé secrète, uid) tronqué (`pseudoUsage`) —
//     ni uid, ni e-mail, ni IP, ni en-tête ne sont rangés ; le propriétaire n'est pas compté ;
//   · une ligne par pseudonyme et par jour dans `vrm_usage_jour` (migration 062), additionnée EN BASE
//     par `vrm_usage_ajouter` (aucune lecture-écriture concurrente) ; 30 lots par heure au plus
//     (mémoire de la fonction, rien écrit au-delà) ; la base refuse une ligne qui dépasse 16 Ko.
// LIRE (le PROPRIÉTAIRE de l'installation seul, la même porte que l'Administration) : des AGRÉGATS
// sur 90 jours, jamais une ligne par vendeur. La conversion favoris → vente se juge par IDENTITÉ — LA règle
// de src/favorisVentes.js (28 déc., lot attribution ; avant : la même annonce, n'importe quel acheteur, 30 j) :
// le n° de l'annonce contactée (`id` de la file serveur « <annonce>:<personne> ») = le n° de l'annonce d'une
// transaction de VENTE (état non vide, pas annulée), ET l'acheteur lu sur cette transaction = la personne du
// message, dont le dernier état est APRÈS le message et au plus FV_JOURS (14) jours après. Acheteur pas lu d'un
// côté ⇒ jamais comptée, nommée à part (`aVerifier`).
// TROIS ÉTATS (§5) : la valeur lue, ou `null` + sa raison ; « pas su » ne vaut jamais 0.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';
import { lireTout } from './pilotage.js';
import { classifyOrderStatus } from './ventes-regle.js';
import { agregerNotes, ID_SATISFACTION } from '../../src/satisfaction.js';
import { FV_JOURS } from '../../src/favorisVentes.js';
import { normaliserUsage, ECRANS, BOUTONS_USAGE, ETAPES, PARCOURS, FONCTIONS, SITE_DES_ECRANS, SITES_USAGE, APPAREILS_USAGE, LANGUES_USAGE, CONSERVATION_JOURS, OCTETS_MAX } from '../../src/usage/regle.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const JOURS_LUS = 90;
export const FENETRE_VENTE_JOURS = FV_JOURS;   // la fenêtre de LA règle (src/favorisVentes.js)
export const LOTS_PAR_HEURE = 30;
export const CACHE_MS = 3 * 60 * 1000;
const JOUR_MS = 864e5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

export function jourParis(ms) {
  try { const p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)); if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p; } catch (_) {}
  return new Date(ms).toISOString().slice(0, 10);
}
// Le pseudonyme : une empreinte à CLÉ SECRÈTE (`VRM_USAGE_SEL`, sinon dérivée de la clé de service) —
// sans la clé, on ne retrouve pas qui ; avec, on ne peut que recalculer celle d'un compte connu (l'effacer).
export function pseudoUsage(uid, env = process.env) {
  const cle = String(env.VRM_USAGE_SEL || '') || ('vrm-usage|' + cfg(env).service);
  if (!cle || cle === 'vrm-usage|' || !UUID.test(String(uid || ''))) return '';
  return crypto.createHmac('sha256', cle).update('vrm-usage-v1|' + String(uid).toLowerCase()).digest('hex').slice(0, 32);
}

const lotsRecus = new Map();   // pseudonyme → [instants] (mémoire de la fonction : l'anti-abus n'écrit rien)
export function oublierLimites() { lotsRecus.clear(); }
function limite(pseudo, maintenant) {
  const l = (lotsRecus.get(pseudo) || []).filter((t) => maintenant - t < 3600e3);
  if (l.length >= LOTS_PAR_HEURE) { lotsRecus.set(pseudo, l); return false; }
  l.push(maintenant); lotsRecus.set(pseudo, l);
  if (lotsRecus.size > 5000) lotsRecus.delete(lotsRecus.keys().next().value);
  return true;
}

function lireCorps(corps) {
  if (corps == null) return null;
  if (typeof corps === 'object' && !Buffer.isBuffer(corps)) { const s = JSON.stringify(corps); return s.length > OCTETS_MAX + 4200 ? null : corps; }
  const t = Buffer.isBuffer(corps) ? corps.toString('utf8') : String(corps);
  if (t.length > OCTETS_MAX + 4200) return null;   // le lot (≤ 6 Ko) + le jeton
  try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; }
}

export async function recevoirUsage({ corps, verifierJeton, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const c = lireCorps(corps);
  if (!c) return { code: 400, corps: { ok: false, raison: 'corps' } };
  const jeton = String(c.jeton || '');
  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return { code: 401, corps: { ok: false, raison: 'session' } };
  const lot = normaliserUsage(c);
  if (!lot) return { code: 400, corps: { ok: false, raison: 'lot' } };
  const auj = jourParis(maintenant), hier = jourParis(maintenant - JOUR_MS);
  if (lot.j !== auj && lot.j !== hier) return { code: 400, corps: { ok: false, raison: 'jour' } };
  const u = await verifierJeton(jeton);
  if (u === undefined) return { code: 503, corps: { ok: false, raison: 'connexion-injoignable' } };
  if (!u || !UUID.test(String(u.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (proprio && String(u.id).toLowerCase() === proprio) return { code: 200, corps: { ok: true, compte: false, raison: 'proprietaire' } };
  const pseudo = pseudoUsage(u.id, env);
  if (!pseudo) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  if (!limite(pseudo, maintenant)) return { code: 429, corps: { ok: false, raison: 'trop-de-lots' } };
  const { j, v, ...compteurs } = lot;
  let r;
  try {
    r = await fetcher(`${url}/rest/v1/rpc/vrm_usage_ajouter`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_pseudo: pseudo, p_jour: j, p_lot: compteurs }) });
  } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
  if (r && r.status === 404) return { code: 503, corps: { ok: false, raison: 'migration-062' } };
  if (!r || !r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
  return { code: 200, corps: { ok: true, compte: true } };
}

// ── L'ASSEMBLAGE (fonction PURE, jugée par scripts/tests/usage-pilotage.test.mjs) ─────────────────
const listeJours = (maintenant, n) => { const l = []; for (let k = n - 1; k >= 0; k--) l.push(jourParis(maintenant - k * JOUR_MS)); return l; };
const jourSemaine = (jour) => { const d = new Date(jour + 'T12:00:00Z').getUTCDay(); return (d + 6) % 7; };   // lundi = 0
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const somme = (o) => Object.values(objet(o)).reduce((s, n) => s + (Number(n) || 0), 0);
const cmpVersion = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
const mediane = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); const k = Math.floor(s.length / 2); return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

export function assemblerUsage(lignes, { maintenant = Date.now(), exclu = '' } = {}) {
  const jours = listeJours(maintenant, JOURS_LUS);
  const ensemble = new Set(jours);
  const j30 = new Set(jours.slice(-30)), j7 = new Set(jours.slice(-7));
  const auj = jours[jours.length - 1], memeJourAvant = jours[jours.length - 8];
  const L = (Array.isArray(lignes) ? lignes : []).filter((x) => x && ensemble.has(String(x.jour)) && /^[0-9a-f]{32}$/.test(String(x.pseudo || '')) && x.pseudo !== exclu)
    .map((x) => ({ p: x.pseudo, jour: String(x.jour), d: objet(x.d) }));
  const actif = (x) => somme(x.d.m) > 0 || Number(x.d.s) > 0 || somme(x.d.f) > 0;
  const parJour = Object.fromEntries(jours.map((j) => [j, new Set()]));
  for (const x of L) if (actif(x)) parJour[x.jour].add(x.p);
  const distinct = (filtre) => new Set(L.filter((x) => filtre(x) && actif(x)).map((x) => x.p)).size;
  const depuis = L.length ? L.reduce((m, x) => (x.jour < m ? x.jour : m), auj) : null;

  // Les heures : minutes actives, jour de la semaine × heure (30 jours).
  const chaleur = Array.from({ length: 7 }, () => new Array(24).fill(0));
  let minutes30 = 0, sessions30 = 0;
  const minutesParActifJour = [];
  for (const x of L) {
    if (!j30.has(x.jour)) continue;
    const m = objet(x.d.m); let mj = 0;
    for (let h = 0; h < 24; h++) { const n = Math.min(60, Number(m[String(h)]) || 0); chaleur[jourSemaine(x.jour)][h] += n; mj += n; }
    minutes30 += mj; sessions30 += Number(x.d.s) || 0;
    if (mj > 0) minutesParActifJour.push(mj);
  }
  // Les écrans, boutons, étapes : les vendeurs distincts sur 30 jours (et les touchers).
  const vendeursDe = (sorte, cle, fen = j30) => new Set(L.filter((x) => fen.has(x.jour) && Number(objet(x.d[sorte])[cle]) > 0).map((x) => x.p));
  const etape = (s) => { const [sorte, ...r] = s.split(':'); return vendeursDe(sorte, r.join(':')); };
  const parcours = PARCOURS.map((p) => {
    let avant = null;
    const etapes = p.etapes.map((s) => { const v = etape(s); const n = avant ? [...v].filter((q) => avant.has(q)).length : v.size; avant = avant ? new Set([...v].filter((q) => avant.has(q))) : v; return { cle: s, n }; });
    return { cle: p.cle, etapes };
  });
  const fonctions = Object.entries(FONCTIONS).map(([cle, preuves]) => {
    const v = new Set(); for (const s of preuves) for (const q of etape(s)) v.add(q);
    return { cle, vendeurs: v.size };
  }).sort((a, b) => b.vendeurs - a.vendeurs || a.cle.localeCompare(b.cle));
  const sites = SITES_USAGE.map((site) => { const v = new Set(); for (const [e, s] of Object.entries(SITE_DES_ECRANS)) if (s === site) for (const q of vendeursDe('f', e)) v.add(q); return { site, vendeurs: v.size }; });
  const touches = {};
  for (const x of L) for (const [k, n] of Object.entries(objet(x.d.b))) if (BOUTONS_USAGE.includes(k)) touches[k] = (touches[k] || 0) + (Number(n) || 0);
  const boutons = {
    plusTouches: Object.entries(touches).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([cle, n]) => ({ cle, n })),
    jamais: BOUTONS_USAGE.filter((k) => !touches[k]),
    total: BOUTONS_USAGE.length,
  };
  const ecrans = ECRANS.map((e) => ({ cle: e, vendeurs: vendeursDe('f', e).size })).filter((x) => x.vendeurs > 0).sort((a, b) => b.vendeurs - a.vendeurs).slice(0, 12);
  // Appareils, langues : vendeurs distincts sur 30 jours ; versions : la DERNIÈRE vue de chaque vendeur (ordinateur).
  const compte = (cleD, liste) => liste.map((k) => ({ cle: k, vendeurs: new Set(L.filter((x) => j30.has(x.jour) && x.d[cleD] === k).map((x) => x.p)).size })).filter((x) => x.vendeurs > 0);
  const derniere = new Map();
  for (const x of L) if (j30.has(x.jour) && typeof x.d.x === 'string' && (!derniere.has(x.p) || derniere.get(x.p).jour < x.jour)) derniere.set(x.p, { jour: x.jour, v: x.d.x });
  const parVersion = {};
  for (const { v } of derniere.values()) parVersion[v] = (parVersion[v] || 0) + 1;
  const versions = Object.entries(parVersion).map(([v, n]) => ({ version: v, vendeurs: n })).sort((a, b) => (a.version === 'aucune' ? 1 : b.version === 'aucune' ? -1 : cmpVersion(b.version, a.version)));
  const erreursJours = jours.slice(-30).map((j) => ({ jour: j, n: L.filter((x) => x.jour === j).reduce((s, x) => s + (Number(x.d.r) || 0), 0) }));
  return {
    depuis,
    actifs: { aujourdhui: parJour[auj].size, semaineAvant: parJour[memeJourAvant] ? parJour[memeJourAvant].size : null, j7: distinct((x) => j7.has(x.jour)), j30: distinct((x) => j30.has(x.jour)), courbe: jours.slice(-30).map((j) => ({ jour: j, n: parJour[j].size })) },
    temps: { minutes30, sessions30, parSession: sessions30 ? Math.round((minutes30 / sessions30) * 10) / 10 : null, medianeParJour: mediane(minutesParActifJour) },
    chaleur, parcours, fonctions, sites, boutons, ecrans,
    appareils: compte('a', APPAREILS_USAGE), langues: compte('l', LANGUES_USAGE), versions,
    erreurs: { jours: erreursJours, total: erreursJours.reduce((s, x) => s + x.n, 0), vendeurs: new Set(L.filter((x) => j30.has(x.jour) && Number(x.d.r) > 0).map((x) => x.p)).size },
    etapesConnues: ETAPES.length,
  };
}

// La conversion favoris → vente, par IDENTITÉ (n° de l'annonce ET n° de la personne). `envois` : [{ item, qui, at(ms) }] ;
// `transactions` : [{ item, t (état), d (date du dernier état), sens, by (l'acheteur lu) }].
export function conversionFavoris(envois, transactions, { maintenant = Date.now(), fenetreJours = FENETRE_VENTE_JOURS } = {}) {
  const ID = /^[1-9]\d{0,19}$/;
  const premier = new Map(), msgs = new Map();   // une annonce contactée compte une fois, à son PREMIER message
  for (const e of envois || []) {
    const item = String((e && e.item) || ''); const at = Number(e && e.at); if (!ID.test(item) || !Number.isFinite(at)) continue;
    if (!premier.has(item) || premier.get(item) > at) premier.set(item, at);
    (msgs.get(item) || msgs.set(item, []).get(item)).push({ at, qui: ID.test(String((e && e.qui) || '')) ? String(e.qui) : '' });
  }
  const ventes = new Map();
  for (const t of transactions || []) {
    const item = String((t && t.item) || ''); const titre = String((t && t.t) || '').trim();
    if (!item || !titre || t.sens !== 'seller' || classifyOrderStatus(titre) === 'cancelled') continue;
    const d = Date.parse(String(t.d || '')); if (!Number.isFinite(d)) continue;
    (ventes.get(item) || ventes.set(item, []).get(item)).push({ d, by: ID.test(String((t && t.by) || '')) ? String(t.by) : '' });
  }
  const F = fenetreJours * JOUR_MS;
  // Le TAUX ne se juge que sur les annonces contactées il y a au moins `fenetreJours` jours (sinon une vente
  // rapide compterait tout de suite et une absence de vente jamais : le taux serait gonflé).
  let vendues = 0, enAttente = 0, juges = 0, vendusJuges = 0, aVerifier = 0; const delais = [];
  for (const [item, at] of premier) {
    const M = msgs.get(item) || [];
    // la vente qui revient à un message : la MÊME personne, après le message, au plus `fenetreJours` jours après.
    const lien = (ventes.get(item) || []).map((v) => ({ v, m: M.filter((m) => m.qui && v.by && m.qui === v.by && v.d >= m.at && v.d - m.at <= F).sort((x, y) => y.at - x.at)[0] || null }))
      .filter((x) => x.m).sort((x, y) => x.v.d - y.v.d)[0] || null;
    const douteuse = !lien && (ventes.get(item) || []).some((v) => M.some((m) => (!m.qui || !v.by) && v.d >= m.at && v.d - m.at <= F));
    const mur = maintenant - at >= F;
    if (mur) juges++;
    if (lien) { vendues++; delais.push((lien.v.d - lien.m.at) / JOUR_MS); if (mur) vendusJuges++; }
    else { if (douteuse) aVerifier++; if (!mur) enAttente++; }
  }
  const n = premier.size;
  return { annonces: n, messages: (envois || []).length, vendues, enAttente, juges, vendusJuges, aVerifier, auMoins: aVerifier > 0, taux: juges > 0 ? Math.round((vendusJuges / juges) * 1000) / 10 : null, delaiMedianJours: delais.length ? Math.round(mediane(delais) * 10) / 10 : null, fenetreJours };
}

// ── LES LECTURES (propriétaire seul) ────────────────────────────────────────
export function requetesUsage({ depuis, proprio = NEUTRE }) {
  return {
    // La note « VRM t'aide-t-il ? » : la note, le mot (masqué par `agregerNotes`) et la date — jamais de qui.
    satisfaction: `app_data?id=eq.${ID_SATISFACTION}&owner=not.in.(${proprio},${NEUTRE})&select=note:data->reponse->>note,mot:data->reponse->>mot,at:data->reponse->>at`,
    usage: `vrm_usage_jour?jour=gte.${depuis}&select=pseudo,jour,d&order=jour.asc,pseudo.asc`,
    favoris: `app_data?owner=eq.${NEUTRE}&id=like.favoris_file_*&select=id,g:data->groupes`,
  };
}
export const requeteVentes = (depuisIso) => `app_data?id=like.harvest_*_txn_*&meta->>status_updated_at=gte.${encodeURIComponent(depuisIso)}&select=owner,item:meta->>item_id,t:meta->>status_title,d:meta->>status_updated_at,sens:data->payload->transaction->>user_side,by:data->payload->transaction->buyer->>id`;

let memoire = null;
export function oublierMemoireUsage() { memoire = null; }

export async function routeUsageAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), frais = false }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  if (!frais && memoire && maintenant - memoire.t < CACHE_MS) return { code: 200, corps: { ...memoire.corps, memoire: true } };
  const debut = maintenant - JOURS_LUS * JOUR_MS;
  const q = requetesUsage({ depuis: jourParis(debut), proprio });
  const { url, service } = cfg(env);
  // La table existe-t-elle ? (migration 062 pas appliquée ⇒ « — » et la raison, jamais 0)
  let tableLue = true;
  try { const r = await fetcher(`${url}/rest/v1/vrm_usage_jour?select=jour&limit=1`, { headers: sbCle(service) }); if (r && r.status === 404) tableLue = false; else if (!r || !r.ok) tableLue = null; } catch (_) { tableLue = null; }
  const [lignes, files, notes] = await Promise.all([tableLue ? lireTout(env, fetcher, q.usage) : Promise.resolve(null), lireTout(env, fetcher, q.favoris), lireTout(env, fetcher, q.satisfaction)]);
  const raisons = {};
  let usage = null;
  if (Array.isArray(lignes)) usage = assemblerUsage(lignes, { maintenant, exclu: pseudoUsage(proprio, env) });
  else raisons.usage = tableLue === false ? 'migration-062' : 'base';
  // Les messages aux favoris ENVOYÉS (file du serveur) puis les ventes de ces annonces.
  let favoris = null;
  if (Array.isArray(files)) {
    const envois = [];
    for (const f of files) for (const g of Object.values(objet(f && f.g))) for (const j of (g && Array.isArray(g.jobs) ? g.jobs : [])) if (j && j.etat === 'envoye' && Number(j.envoyeLe) >= debut) { const m = /^(\d{1,20}):(\d{1,20})$/.exec(String(j.id || '')); envois.push({ item: String(j.itemId || (m ? m[1] : '')), qui: m && (!j.itemId || String(j.itemId) === m[1]) ? m[2] : '', at: Number(j.envoyeLe) }); }
    const ventes = envois.length ? await lireTout(env, fetcher, requeteVentes(new Date(debut).toISOString())) : [];
    if (Array.isArray(ventes)) favoris = conversionFavoris(envois, ventes, { maintenant });
    else raisons.favoris = 'base';
  } else raisons.favoris = 'base';
  let satisfaction = null;
  if (Array.isArray(notes)) satisfaction = agregerNotes(notes); else raisons.satisfaction = 'base';
  // Les vieilles lignes (plus de 13 mois) : purgées en base à chaque lecture (rien d'autre n'est effacé).
  if (tableLue) { try { await fetcher(`${url}/rest/v1/rpc/vrm_usage_purger`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_jours: CONSERVATION_JOURS }) }); } catch (_) {} }
  const corps = { ok: true, at: new Date(maintenant).toISOString(), jours: JOURS_LUS, usage, favoris, satisfaction, raisons, memoire: false };
  memoire = { t: maintenant, corps };
  return { code: 200, corps };
}

// « Supprimer mon compte » : ses lignes d'usage (son pseudonyme) partent aussi. → 'efface' · 'absente' · 'non-efface'.
export async function effacerUsage(uid, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  const pseudo = pseudoUsage(uid, env);
  if (!service || !pseudo) return 'non-efface';
  try {
    const r = await fetcher(`${url}/rest/v1/vrm_usage_jour?pseudo=eq.${pseudo}`, { method: 'DELETE', headers: { ...sbCle(service), Prefer: 'return=minimal' } });
    return r && r.ok ? 'efface' : r && r.status === 404 ? 'absente' : 'non-efface';
  } catch (_) { return 'non-efface'; }
}
