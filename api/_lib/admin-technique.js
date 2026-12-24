// ═══════════════════════════════════════════════════════════════════════════
// L'ADMINISTRATION — « TECHNIQUE ET STATISTIQUES » (19 déc. 2026)
// `/api/compte?mode=pilotage&quoi=technique`
// ═══════════════════════════════════════════════════════════════════════════
// Julien (19 déc.) : « un vrai onglet statistiques … pour que je puisse voir vraiment
// absolument tout, pas simplement des trucs simples, par exemple l'utilisation de la base
// de données », « le nombre d'utilisations par utilisateur … je veux kiffer », « on va avoir
// une demande exceptionnelle … des vraies statistiques pour gérer l'application ».
//
// CE QUE LA ROUTE REND (le propriétaire seul) :
//   · LA BASE : taille, connexions, schémas, 25 plus grosses tables (lignes mortes, nettoyage),
//     familles de lignes d'app_data, requêtes les plus coûteuses (opération + table), tâches
//     pg_cron — par la fonction `vrm_admin_technique` (supabase/brouillons/069, à appliquer :
//     tant qu'elle manque, `base` vaut `null`, raison `migration-069`) ;
//   · SUPABASE (si `SUPABASE_PAT` est posé sur Vercel) : appels API par jour, sortie de données
//     (egress) lue dans les journaux, offre ; sinon `null`, raison `pat-absent` ;
//   · VERCEL (si `VERCEL_TOKEN` est posé) : mises en ligne des 24 h (plafond 100), par jour, et
//     la consommation du mois (invocations, transfert) ; sinon `null`, raison `jeton-absent` ;
//   · E-MAILS reçus par jour, mis de côté, en erreur (la route répond 503 sur une écriture
//     ratée : l'état `erreur`) ; NOTIFICATIONS par jour et par état ; EXTENSION (versions,
//     lectures par jour et par site, budgets de l'heure) ; PLANTAGES de l'app par jour ;
//   · LE PRODUIT : entonnoir, cohortes, rétention J1/J7/J30, ce qui s'écrit, écrans et gestes
//     (mesures de terrain, déjà agrégées), départs, argent (le calcul de « Ton entreprise ») ;
//   · PAR COMPTE : les comptes que la liste d'administration montre déjà (api/_lib/admin-comptes.js,
//     même identification), plus leurs NOMBRES d'usage (poids en base, lectures, écritures, jours
//     actifs, notifications, e-mails, actions) — jamais un titre, un acheteur, un message, un montant ;
//   · LES LIMITES : chaque plafond dur ou facturé, l'usage d'aujourd'hui, l'usage par vendeur actif,
//     la projection à 200 / 1 000 / 5 000 vendeurs et le nombre de vendeurs où il casse.
//
// QUI : la MÊME porte que le reste de l'administration (`proprietaireInstallation`) ; le jeton est
// vérifié AVANT par `vendeurExige` (api/compte.js) ; un autre compte ⇒ 403 et RIEN n'est lu.
// Les jetons `SUPABASE_PAT` / `VERCEL_TOKEN` ne servent qu'ici, côté serveur, en lecture ; ils ne
// sont jamais renvoyés, jamais écrits dans un journal (aucun `console.*` dans ce fichier).
// TROIS ÉTATS (§5) : la valeur, ou `null` et sa raison dans `raisons` — jamais 0 pour « pas su ».
// Mémoire de 5 minutes dans la fonction (jamais dans le navigateur : `no-store`).
// Banc : scripts/audit-admin-technique.cjs (route EXÉCUTÉE, 403 sans lecture, aucune fuite).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { lireTout } from './pilotage.js';
import { lecturesEnPanne, REQ_APPAREILS_PL, VENDEURS_MIN } from './lectures-panne.js';
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { calculerAdmin } from './admin-comptes.js';
import { assemblerDesinscrits } from './admin-tableau.js';
import { listerPlantagesTerrain } from './alertes-plantages.js';
import { calculerPilotage } from './pilotage.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const CACHE_MS = 5 * 60 * 1000;
export const JOURS = 30;
const JOUR_MS = 864e5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const n = (x) => { const v = Number(x); return Number.isFinite(v) ? v : null; };
const ent = (x) => { const v = n(x); return v == null ? null : Math.max(0, Math.round(v)); };
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const listeJours = (maintenant, jours) => { const l = []; for (let k = jours - 1; k >= 0; k--) l.push(jourParis(maintenant - k * JOUR_MS)); return l; };
const mot = (x, max = 40) => { const s = String(x == null ? '' : x); return /^[a-z][a-z0-9_]{0,60}$/i.test(s) ? s.slice(0, max) : null; };

// ── LES PLAFONDS (prix et offres publics, relevés le 19 déc. 2026 — à revérifier à chaque changement d'offre) ──
// `sorte` : 'dur' (au-delà, ça s'arrête), 'facture' (au-delà, ça se paie), 'contrat' (une règle d'usage).
export const PLAFONDS = Object.freeze({
  supabaseDisque: { plafond: 8 * 1024 ** 3, sorte: 'facture', source: 'Supabase Pro : 8 Go de disque compris, puis 0,125 $/Go' },
  supabaseEgress: { plafond: 250 * 1024 ** 3, sorte: 'facture', source: 'Supabase Pro : 250 Go de sortie par mois, puis 0,09 $/Go' },
  supabaseMau: { plafond: 100000, sorte: 'facture', source: 'Supabase Pro : 100 000 comptes actifs par mois' },
  supabaseConnexions: { plafond: 60, sorte: 'dur', source: 'Serveur Micro : 60 connexions directes' },
  supabaseStockage: { plafond: 100 * 1024 ** 3, sorte: 'facture', source: 'Supabase Pro : 100 Go de fichiers' },
  vercelDeploiements: { plafond: 100, sorte: 'dur', source: 'Vercel Hobby : 100 mises en ligne par 24 h' },
  vercelFonctions: { plafond: 12, sorte: 'dur', source: 'Vercel Hobby : 12 fonctions' },
  vercelInvocations: { plafond: 1000000, sorte: 'dur', source: 'Vercel Hobby : 1 million d\'invocations par mois' },
  vercelTransfert: { plafond: 100 * 1024 ** 3, sorte: 'dur', source: 'Vercel Hobby : 100 Go de transfert par mois' },
  emailsEntrants: { plafond: 20000, sorte: 'dur', source: 'Google Apps Script (compte gratuit) : 20 000 appels sortants par jour' },
});
// Les seuils STRUCTURELS déjà mesurés (docs/capacite-3000.md, 19 nov.) : ils ne se lisent pas, ils se calculent.
export const SEUILS_ETUDIES = Object.freeze([
  { cle: 'vercelHobby', casseA: 1, sorte: 'contrat', source: 'Vercel Hobby interdit l\'usage commercial : dès le premier abonné payant' },
  { cle: 'serveurMicro', casseA: 300, sorte: 'dur', source: 'Serveur Micro (1 Go de mémoire) : ≈ 300 à 500 vendeurs actifs (docs/capacite-3000.md)' },
  { cle: 'emailsCarre', casseA: 500, sorte: 'facture', source: 'E-mails hors adresse unique : chaque e-mail relit tous les vendeurs (≈ 500, docs/capacite-3000.md)' },
  { cle: 'tempsReel', casseA: 500, sorte: 'facture', source: 'Temps réel : 500 appareils ouverts en même temps compris' },
]);
export const PALIERS = Object.freeze([200, 1000, 5000]);

// ── LES LECTURES EXTÉRIEURES (facultatives, jeton côté serveur seulement) ──
const refProjet = (env) => { const m = /^https:\/\/([a-z0-9]{10,40})\.supabase\.co/.exec(cfg(env).url); return m ? m[1] : null; };
async function json(fetcher, url, opts) {
  let r; try { r = await fetcher(url, opts); } catch (_) { return { ok: false, statut: 0 }; }
  if (!r) return { ok: false, statut: 0 };
  if (!r.ok) return { ok: false, statut: r.status || 0 };
  const texte = await r.text().catch(() => '');
  try { return { ok: true, corps: JSON.parse(texte) }; } catch (_) { return { ok: true, texte }; }
}
// Supabase (Management API, `SUPABASE_PAT`) : les appels par jour, la sortie de données (journaux, 7 jours), l'offre.
export const SQL_EGRESS = "select format_timestamp('%Y-%m-%d', timestamp_trunc(t.timestamp, day)) as jour, count(*) as requetes, sum(safe_cast(h.content_length as int64)) as octets from edge_logs t cross join unnest(t.metadata) m cross join unnest(m.response) r cross join unnest(r.headers) h group by jour order by jour";
export async function lireSupabase({ env, fetcher, maintenant }) {
  const pat = String(env.SUPABASE_PAT || '');
  if (!pat) return { valeur: null, raison: 'pat-absent' };
  const ref = refProjet(env); if (!ref) return { valeur: null, raison: 'pat-refus' };
  const h = { headers: { Authorization: 'Bearer ' + pat, Accept: 'application/json' } };
  const base = 'https://api.supabase.com/v1/projects/' + ref;
  const debut = new Date(maintenant - 7 * JOUR_MS).toISOString(), fin = new Date(maintenant).toISOString();
  const [api, eg, projet] = await Promise.all([
    json(fetcher, `${base}/analytics/endpoints/usage.api-counts?interval=7day`, h),
    json(fetcher, `${base}/analytics/endpoints/logs.all?sql=${encodeURIComponent(SQL_EGRESS)}&iso_timestamp_start=${encodeURIComponent(debut)}&iso_timestamp_end=${encodeURIComponent(fin)}`, h),
    json(fetcher, base, h),
  ]);
  if (!api.ok && !eg.ok && !projet.ok) return { valeur: null, raison: [api.statut, eg.statut, projet.statut].some((s) => s === 401 || s === 403) ? 'pat-refus' : 'supabase-muet' };
  const lignes = (c) => (c && Array.isArray(c.result) ? c.result : Array.isArray(c) ? c : []);
  const apiJours = api.ok ? (() => {
    const m = new Map();
    for (const x of lignes(api.corps)) {
      const t = Date.parse(String((x && x.timestamp) || '')); if (!Number.isFinite(t)) continue;
      const j = jourParis(t); const e = m.get(j) || { jour: j, rest: 0, auth: 0, stockage: 0, tempsReel: 0 };
      e.rest += ent(x.total_rest_requests) || 0; e.auth += ent(x.total_auth_requests) || 0; e.stockage += ent(x.total_storage_requests) || 0; e.tempsReel += ent(x.total_realtime_requests) || 0;
      m.set(j, e);
    }
    return [...m.values()].sort((a, b) => a.jour.localeCompare(b.jour));
  })() : null;
  const egressJours = eg.ok ? lignes(eg.corps).filter((x) => x && JOUR.test(String(x.jour))).map((x) => ({ jour: String(x.jour), octets: ent(x.octets), requetes: ent(x.requetes) })) : null;
  let plan = null;
  if (projet.ok && projet.corps && projet.corps.organization_id) {
    const org = await json(fetcher, 'https://api.supabase.com/v1/organizations/' + encodeURIComponent(String(projet.corps.organization_id)), h);
    if (org.ok && org.corps && mot(org.corps.plan)) plan = mot(org.corps.plan);
  }
  const eg7 = egressJours && egressJours.length ? egressJours.reduce((s, x) => s + (x.octets || 0), 0) : null;
  return { valeur: { plan, apiJours, egressJours, egress7j: eg7, egressMois: eg7 == null ? null : Math.round((eg7 / 7) * 30) }, raison: null };
}
// Vercel (REST, `VERCEL_TOKEN`) : les mises en ligne (24 h, par jour sur 7 jours) et la consommation du mois (FOCUS).
const SERVICES_VERCEL = { 'Function Invocations': 'invocations', 'Fast Data Transfer': 'transfert', 'Edge Requests': 'requetes', 'Fluid Active CPU': 'cpu', 'Fast Origin Transfer': 'origine', 'Image Optimization Transformations': 'images' };
export async function lireVercel({ env, fetcher, maintenant }) {
  const jeton = String(env.VERCEL_TOKEN || '');
  if (!jeton) return { valeur: null, raison: 'jeton-absent' };
  const h = { headers: { Authorization: 'Bearer ' + jeton, Accept: 'application/json' } };
  const equipe = env.VERCEL_TEAM_ID ? '&teamId=' + encodeURIComponent(env.VERCEL_TEAM_ID) : '';
  // Le projet : VERCEL_PROJECT_ID s'il est posé (un compte à plusieurs projets) ; sinon toutes les mises en ligne du compte (un seul projet).
  const projet = env.VERCEL_PROJECT_ID ? 'projectId=' + encodeURIComponent(env.VERCEL_PROJECT_ID) + '&' : '';
  const depuis = maintenant - 7 * JOUR_MS;
  const deps = [];
  let suivant = null, refus = 0;
  for (let p = 0; p < 6; p++) {
    const r = await json(fetcher, `https://api.vercel.com/v6/deployments?${projet}since=${depuis}&limit=100${suivant ? '&until=' + suivant : ''}${equipe}`, h);
    if (!r.ok) { refus = r.statut; break; }
    const L = r.corps && Array.isArray(r.corps.deployments) ? r.corps.deployments : [];
    for (const d of L) { const t = n(d && (d.created || d.createdAt)); if (t != null && t >= depuis) deps.push({ t, etat: String((d && (d.state || d.readyState)) || '') }); }
    suivant = r.corps && r.corps.pagination && n(r.corps.pagination.next);
    if (!suivant || L.length < 100) break;
  }
  const lu = refus === 0 || deps.length > 0;
  const jours = listeJours(maintenant, 7);
  const deploiements = lu ? {
    h24: deps.filter((d) => maintenant - d.t < JOUR_MS).length,
    erreurs24: deps.filter((d) => maintenant - d.t < JOUR_MS && d.etat === 'ERROR').length,
    jours: jours.map((j) => ({ jour: j, n: deps.filter((d) => jourParis(d.t) === j).length })),
  } : null;
  const debutMois = new Date(new Date(maintenant).toISOString().slice(0, 8) + '01T00:00:00.000Z').toISOString();
  const ch = await json(fetcher, `https://api.vercel.com/v1/billing/charges?from=${encodeURIComponent(debutMois)}&to=${encodeURIComponent(new Date(maintenant).toISOString())}${equipe}`, { headers: { ...h.headers, Accept: 'application/jsonl, application/json' } });
  let services = null;
  if (ch.ok) {
    const lignes = ch.texte != null ? String(ch.texte).split('\n').map((l) => { try { return JSON.parse(l); } catch (_) { return null; } }) : Array.isArray(ch.corps) ? ch.corps : ch.corps ? [ch.corps] : [];
    const s = {};
    for (const l of lignes) { const k = l && SERVICES_VERCEL[l.ServiceName]; const q = n(l && l.ConsumedQuantity); if (k && q != null) s[k] = { quantite: (s[k] ? s[k].quantite : 0) + q, unite: mot(String(l.ConsumedUnit || '').replace(/\s+/g, '_'), 20) }; }
    services = s;
  }
  if (!deploiements && !services) return { valeur: null, raison: refus === 401 || refus === 403 ? 'jeton-refus' : 'vercel-muet' };
  const jourDuMois = Math.max(1, new Date(maintenant).getUTCDate());
  return { valeur: { deploiements, services, raisonServices: services ? null : 'vercel-facturation', jourDuMois }, raison: null };
}

// ── L'APPEL DE LA FONCTION 069 ──
export async function lireTechniqueBase({ env, fetcher }) {
  const { url, service } = cfg(env);
  let r;
  try { r = await fetcher(`${url}/rest/v1/rpc/vrm_admin_technique`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_jours: JOURS }) }); } catch (_) { return { valeur: null, raison: 'base' }; }
  if (!r) return { valeur: null, raison: 'base' };
  if (r.status === 404) return { valeur: null, raison: 'migration-069' };
  if (!r.ok) return { valeur: null, raison: 'base' };
  const j = await r.json().catch(() => null);
  return j && typeof j === 'object' && !Array.isArray(j) ? { valeur: j, raison: null } : { valeur: null, raison: 'base' };
}

// ── L'ASSEMBLAGE (fonction PURE : `lu` → ce que l'écran montre) ──
// Rien de ce qui sort n'est recopié tel quel : chaque champ est REBÂTI, nombre par nombre, sous une liste fermée de clés.
// ── LA FIABILITÉ DES DONNÉES (19 déc., demande de Julien) ──
// Chaque appareil écrit UNE ligne par vendeur : `app_data` id `vrm_fiabilite` (owner = le vendeur), forme v1 :
//   data = { v: 1, at: ISO, jours: { 'AAAA-MM-JJ' (Paris): { <notion>: { e: 'sur'|'partiel'|'perime'|'pas_su', r?: <raison> } } } }
//   (30 derniers jours au plus, la dernière photo du jour gagne ; notion et raison : codes /^[a-z][a-z0-9_]{0,40}$/, jamais un texte).
// La route ne lit que `owner`, `at` et `jours` (projection), agrège, et ne renvoie que des codes et des nombres.
export const ETATS_FIABILITE = Object.freeze(['sur', 'partiel', 'perime', 'pas_su']);
const CODE = /^[a-z][a-z0-9_]{0,40}$/;
export function assemblerFiabilite(lignes, { maintenant = Date.now(), comptesConnus = null } = {}) {
  if (!Array.isArray(lignes)) return null;
  const jours = listeJours(maintenant, JOURS), dans = new Set(jours);
  const parCompte = new Map();
  for (const l of lignes) {
    const owner = String((l && l.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === NEUTRE || (comptesConnus && !comptesConnus.has(owner))) continue;
    const J = l.jours && typeof l.jours === 'object' && !Array.isArray(l.jours) ? l.jours : {};
    const propre = {};
    for (const [j, notions] of Object.entries(J)) {
      if (!JOUR.test(j) || !dans.has(j) || !notions || typeof notions !== 'object') continue;
      const n2 = {};
      for (const [k, v] of Object.entries(notions)) if (CODE.test(k) && v && ETATS_FIABILITE.includes(v.e)) n2[k] = { e: v.e, r: CODE.test(String(v.r || '')) ? v.r : null };
      if (Object.keys(n2).length) propre[j] = n2;
    }
    if (Object.keys(propre).length) parCompte.set(owner, propre);
  }
  if (!parCompte.size) return { mesures: 0, notions: [], raisons: [], comptes: {}, tendance: jours.map((j) => ({ jour: j, utilisateurs: 0, partSur: null })) };
  const score = (n) => { const v = Object.values(n); return v.length ? Math.round((v.reduce((s, x) => s + (x.e === 'sur' ? 1 : x.e === 'partiel' ? 0.5 : 0), 0) / v.length) * 100) : null; };
  const notions = {}, raisons = {}, comptes = {};
  for (const [owner, J] of parCompte) {
    const dernier = J[Object.keys(J).sort().pop()];
    for (const [k, v] of Object.entries(dernier)) {
      const o = notions[k] || (notions[k] = { notion: k, utilisateurs: 0, sur: 0, partiel: 0, perime: 0, pas_su: 0 });
      o.utilisateurs++; o[v.e]++;
      if (v.e !== 'sur' && v.r) raisons[v.r] = (raisons[v.r] || 0) + 1;
    }
    const rang = { pas_su: 0, perime: 1, partiel: 2 };
    comptes[owner] = { score: score(dernier), faibles: Object.entries(dernier).filter(([, v]) => v.e !== 'sur').sort((a, b) => rang[a[1].e] - rang[b[1].e] || a[0].localeCompare(b[0])).slice(0, 3).map(([k]) => k) };
  }
  return {
    mesures: parCompte.size,
    notions: Object.values(notions).map((o) => ({ ...o, partSur: Math.round((o.sur / o.utilisateurs) * 1000) / 10 })).sort((a, b) => a.partSur - b.partSur || b.utilisateurs - a.utilisateurs).slice(0, 40),
    raisons: Object.entries(raisons).map(([raison, n2]) => ({ raison, n: n2 })).sort((a, b) => b.n - a.n || a.raison.localeCompare(b.raison)).slice(0, 10),
    comptes,
    tendance: jours.map((j) => { const S = [...parCompte.values()].map((J) => J[j]).filter(Boolean).map(score).filter((x) => x != null); return { jour: j, utilisateurs: S.length, partSur: S.length ? Math.round(S.reduce((a, b) => a + b, 0) / S.length) : null }; }),
  };
}

// ── LES CASSURES SANS GESTE POUR LE VENDEUR (24 déc.) ──
// La garde de fraîcheur (api/_lib/garde-fraicheur.js) n'envoie plus « Vinted a changé sa page… On corrige » chez le vendeur
// (§2.7 : une alerte qui ne dit pas quoi faire ne sert à rien) : l'incident reste dans SA ligne `vrm_fraicheur` (discret,
// « Tout va bien ? ») et monte ICI, chez le propriétaire, qui, lui, a à corriger. Lu en projection (`owner`, `incidents`),
// rebâti sous une liste fermée : la clé, le site, les flux, le nombre de vendeurs touchés, la date la plus ancienne. Jamais un
// pseudo, jamais un n° de compte.
const SITES_PANNE = new Set(['vinted', 'vestiaire', 'suivi']);
const FLUX_PANNE = new Set(['ventes', 'achats', 'annonces', 'messages', 'avis', 'suivi']);
export function assemblerPannesSite(lignes, { comptesConnus = null } = {}) {
  if (!Array.isArray(lignes)) return null;
  const parCle = new Map();
  for (const l of lignes) {
    const owner = String((l && l.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === NEUTRE || (comptesConnus && !comptesConnus.has(owner))) continue;
    const inc = l.incidents && typeof l.incidents === 'object' && !Array.isArray(l.incidents) ? l.incidents : {};
    for (const i of Object.values(inc)) {
      if (!i || typeof i !== 'object' || i.type !== 'casse' || !SITES_PANNE.has(i.site)) continue;
      if (!(i.cause === 'site' || i.site === 'suivi')) continue;                       // le vendeur, lui, a un geste : pas ici
      const cle = /^casse:(vinted|vestiaire|suivi):[a-z]{2,20}$/.test(String(i.cle || '')) ? String(i.cle) : null; if (!cle) continue;
      const depuis = Number(i.depuis); if (!Number.isFinite(depuis) || depuis <= 0) continue;
      const o = parCle.get(cle) || { cle, site: i.site, flux: [], vendeurs: 0, depuis };
      for (const f of Array.isArray(i.flux) ? i.flux : []) if (FLUX_PANNE.has(f) && !o.flux.includes(f)) o.flux.push(f);
      o.vendeurs++; o.depuis = Math.min(o.depuis, depuis);
      parCle.set(cle, o);
    }
  }
  return [...parCle.values()].sort((a, b) => b.vendeurs - a.vendeurs || a.depuis - b.depuis).slice(0, 20)
    .map((o) => ({ ...o, depuis: new Date(o.depuis).toISOString() }));
}

// (24 déc.) Une lecture en panne ⇒ une rangée du même bloc : site `vinted`, « clé · code · chemin », vendeurs, depuis.
export function pannesLecture(groupes) {
  return (Array.isArray(groupes) ? groupes : []).filter((g) => g.vendeurs >= VENDEURS_MIN)
    .map((g) => ({ cle: `lecture:${g.cle}`, site: 'vinted', flux: [`${g.c} · ${g.s} · ${g.p}`], vendeurs: g.vendeurs, depuis: new Date(g.depuis).toISOString() }));
}

export function assemblerTechnique(lu, { maintenant = Date.now() } = {}) {
  const raisons = { ...(lu.raisons || {}) };
  const t = lu.base || null;
  const jours = listeJours(maintenant, JOURS);

  // La base.
  const base = t ? {
    octets: ent(t.base && t.base.octets), maxConnexions: ent(t.base && t.base.max_connexions),
    connexions: t.base && t.base.connexions ? Object.fromEntries(['total', 'actives', 'inactives', 'transaction', 'autres'].map((k) => [k, ent(t.base.connexions[k])])) : null,
    schemas: (Array.isArray(t.schemas) ? t.schemas : []).map((s) => ({ schema: mot(s.schema), octets: ent(s.octets) })).filter((s) => s.schema).slice(0, 12),
    tables: (Array.isArray(t.tables) ? t.tables : []).map((x) => ({ schema: mot(x.schema), table: mot(x.table), octets: ent(x.octets), index: ent(x.index), lignes: ent(x.lignes), mortes: ent(x.mortes), nettoyage: Number.isFinite(Date.parse(x.nettoyage)) ? new Date(Date.parse(x.nettoyage)).toISOString() : null })).filter((x) => x.schema && x.table).slice(0, 25),
    familles: (Array.isArray(t.familles) ? t.familles : []).map((f) => ({ famille: mot(f.famille) || 'autres', lignes: ent(f.lignes), octets: ent(f.octets) })).slice(0, 40),
    stockage: t.stockage ? { octets: ent(t.stockage.octets), fichiers: ent(t.stockage.fichiers) } : null,
    requetes: Array.isArray(t.requetes) ? t.requetes.map((q) => ({ op: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'].includes(String(q.op)) ? q.op : 'AUTRE', cible: mot(q.cible) || 'autre', appels: ent(q.appels), totalMs: ent(q.total_ms), moyenneMs: n(q.moyenne_ms) })).slice(0, 10) : null,
    crons: Array.isArray(t.crons) ? t.crons.map((c) => ({ nom: /^[a-z0-9_-]{1,40}$/i.test(String(c.nom || '')) ? c.nom : '?', horaire: /^[0-9*/,\- ]{1,40}$/.test(String(c.horaire || '')) ? c.horaire : '', actif: c.actif === true,
      dernier: c.dernier ? { etat: ['succeeded', 'failed', 'running', 'starting'].includes(c.dernier.etat) ? c.dernier.etat : 'autre', debut: Number.isFinite(Date.parse(c.dernier.debut)) ? new Date(Date.parse(c.dernier.debut)).toISOString() : null, dureeMs: ent(c.dernier.duree_ms) } : null,
      passages7: ent(c.passages_7j), echecs7: ent(c.echecs_7j) })) : null,
  } : null;
  if (!t) raisons.base = lu.raisonBase || 'base';
  else {
    if (!base.requetes) raisons.requetes = t.requetes_erreur ? 'base' : 'stats-absentes';
    if (!base.crons) raisons.crons = t.crons_erreur ? 'base' : 'cron-absent';
  }

  // Les séries par jour (30 jours, un trou = 0 SEULEMENT si la série est lue).
  const parJour = (L, f) => { const m = {}; for (const x of (Array.isArray(L) ? L : [])) if (x && JOUR.test(String(x.jour))) f(m, x); return m; };
  const notifications = t && Array.isArray(t.notifications) ? (() => {
    const m = parJour(t.notifications, (o, x) => { const e = o[x.jour] || (o[x.jour] = { envoyees: 0, echecs: 0, silencieuses: 0 }); const k = x.etat === 'envoyee' || x.etat === 'groupee' ? 'envoyees' : x.etat === 'echec' ? 'echecs' : 'silencieuses'; e[k] += ent(x.n) || 0; });
    return jours.map((j) => ({ jour: j, ...(m[j] || { envoyees: 0, echecs: 0, silencieuses: 0 }) }));
  })() : null;
  if (!notifications) raisons.notifications = raisons.base || 'base';
  const lectures = t && Array.isArray(t.lectures) ? (() => {
    const m = parJour(t.lectures, (o, x) => { const e = o[x.jour] || (o[x.jour] = { vinted: 0, lbc: 0, ebay: 0, vc: 0 }); if (e[x.site] != null) e[x.site] += ent(x.n) || 0; });
    return jours.map((j) => ({ jour: j, ...(m[j] || { vinted: 0, lbc: 0, ebay: 0, vc: 0 }) }));
  })() : null;
  const activite = t && Array.isArray(t.activite) ? (() => {
    const cles = ['ecritures', 'vendeurs', 'ordinateur', 'iphone', 'android', 'autre', 'serveur'];
    const m = parJour(t.activite, (o, x) => { o[x.jour] = Object.fromEntries(cles.map((k) => [k, ent(x[k]) || 0])); });
    return jours.map((j) => ({ jour: j, ...(m[j] || Object.fromEntries(cles.map((k) => [k, 0]))) }));
  })() : null;
  if (!activite) raisons.activite = t ? (t.journal_erreur ? 'base' : 'journal-absent') : (raisons.base || 'base');

  // E-mails (la santé de l'administration : 14 jours).
  const emails = Array.isArray(lu.emails) ? lu.emails.map((e) => ({ jour: e.jour, recus: ent(e.recus) || 0, ranges: ent(e.ranges) || 0, aVerifier: ent(e.aVerifier) || 0, erreurs: ent(e.erreurs) || 0, misDeCote: ent(e.misDeCote) || 0 })) : null;
  if (!emails) raisons.emails = 'base';

  // Plantages de l'app : des NOMBRES par jour (jamais le message d'erreur).
  const plantages = Array.isArray(lu.plantages) ? (() => {
    const m = {}; for (const p of lu.plantages) if (p && JOUR.test(p.jour)) m[p.jour] = { n: (p.types || []).reduce((s, x) => s + (ent(x.n) || 0), 0), ecranTombe: (p.types || []).reduce((s, x) => s + (ent(x.garde) || 0), 0), sortes: (p.types || []).length };
    return jours.map((j) => ({ jour: j, ...(m[j] || { n: 0, ecranTombe: 0, sortes: 0 }) }));
  })() : null;
  if (!plantages) raisons.plantages = 'base';

  // Les comptes (la liste d'administration, même identification) + leurs nombres d'usage.
  const usageDe = new Map((t && Array.isArray(t.comptes) ? t.comptes : []).filter((c) => UUID.test(String(c.owner || ''))).map((c) => [String(c.owner).toLowerCase(), c]));
  const ecrDe = new Map((t && Array.isArray(t.ecritures_comptes) ? t.ecritures_comptes : []).filter((c) => UUID.test(String(c.owner || ''))).map((c) => [String(c.owner).toLowerCase(), c]));
  const comptes = Array.isArray(lu.comptes) ? lu.comptes.map((c) => {
    const u = t ? usageDe.get(c.id) || {} : null, e = t && activite ? ecrDe.get(c.id) || {} : null;
    return {
      id: c.id, email: c.email, proprietaire: !!c.proprietaire, cree: c.cree, connecte: c.connecte, derniereVisite: c.derniereVisite || null,
      pseudos: Array.isArray(c.pseudos) ? c.pseudos.length : null,
      abonnement: c.abonnement === null ? null : c.abonnement ? { statut: mot(c.abonnement.statut), plan: mot(c.abonnement.plan), test: !!c.abonnement.test } : false,
      sites: { vinted: c.vinted, lbc: c.lbc, ebay: c.ebay, vc: c.vc },
      extension: c.extension === null ? null : c.extension ? { version: /^\d{1,3}(\.\d{1,4}){1,3}$/.test(String(c.extension.version || '')) ? c.extension.version : null, vu: c.extension.vu } : false,
      lignes: u ? ent(u.lignes) || 0 : null, octets: u ? ent(u.octets) || 0 : null, lectures30: u ? ent(u.lectures) || 0 : null,
      notifs30: u ? ent(u.notifs) || 0 : null, notifsEchec30: u ? ent(u.notifs_echec) || 0 : null, emails30: u ? ent(u.emails) || 0 : null,
      actionsJour: u ? ent(u.actions_jour) || 0 : null, actionsHeure: u ? ent(u.actions_heure) || 0 : null, lecturesHeure: u ? ent(u.lectures_heure) || 0 : null,
      ecritures30: e ? ent(e.ecritures) || 0 : null, joursActifs30: e ? ent(e.jours) || 0 : null,
      courbe: e ? (Array.isArray(e.courbe) ? e.courbe.slice(0, 14).map((v) => ent(v) || 0) : new Array(14).fill(0)) : null,
    };
  }) : null;
  if (!comptes) raisons.comptes = lu.raisonComptes || 'comptes-illisibles';
  const fiabilite = assemblerFiabilite(lu.fiabilite, { maintenant, comptesConnus: comptes ? new Set(comptes.map((c) => String(c.id).toLowerCase())) : null });
  if (!fiabilite) raisons.fiabilite = 'base';
  else if (!fiabilite.mesures) raisons.fiabilite = 'fiabilite-absente';
  if (comptes) for (const c of comptes) { const f = fiabilite && fiabilite.comptes[String(c.id).toLowerCase()]; c.fiabilite = f ? f.score : null; c.fiabiliteFaibles = f ? f.faibles : null; }
  if (fiabilite) delete fiabilite.comptes;
  // (24 déc.) + les lectures Vinted en panne chez 2 vendeurs ou plus sur la dernière heure (la même règle que la notification
  // du propriétaire, api/_lib/lectures-panne.js). Une des deux lectures ratée ⇒ « pas su » pour tout le bloc (jamais une demi-liste).
  const pannesFraicheur = assemblerPannesSite(lu.fraicheur, { comptesConnus: comptes ? new Set(comptes.map((c) => String(c.id).toLowerCase())) : null });
  const enPanne = lecturesEnPanne(lu.appareilsPl, { maintenant });
  const pannesSite = pannesFraicheur && enPanne ? [...pannesLecture(enPanne), ...pannesFraicheur].slice(0, 20) : null;
  if (!pannesSite) raisons.pannesSite = 'base';

  // L'extension : versions (sur les comptes), budgets de l'heure (somme des comptes).
  const extension = comptes ? {
    versions: (() => { const m = {}; for (const c of comptes) { const v = c.extension === null ? null : c.extension ? c.extension.version || 'inconnue' : 'aucune'; if (v) m[v] = (m[v] || 0) + 1; } return Object.entries(m).map(([version, n2]) => ({ version, comptes: n2 })).sort((a, b) => b.comptes - a.comptes); })(),
    budgets: t ? { actionsHeure: comptes.reduce((s, c) => s + (c.actionsHeure || 0), 0), lecturesHeure: comptes.reduce((s, c) => s + (c.lecturesHeure || 0), 0), actionsJour: comptes.reduce((s, c) => s + (c.actionsJour || 0), 0) } : null,
    lectures,
  } : null;

  // Le produit.
  const en = t && t.entonnoir ? Object.fromEntries(['inscrits', 'extension', 'compte_relie', 'lecture', 'action', 'payant'].map((k) => [k, ent(t.entonnoir[k])])) : null;
  const co = t && t.cohortes ? {
    semaines: (Array.isArray(t.cohortes.semaines) ? t.cohortes.semaines : []).filter((s) => JOUR.test(String(s.semaine))).map((s) => ({ semaine: s.semaine, taille: ent(s.taille) || 0, actifs: (Array.isArray(s.actifs) ? s.actifs : []).slice(0, 13).map((v) => ent(v) || 0) })).slice(-12),
    j1: t.cohortes.j1 ? { eligibles: ent(t.cohortes.j1.eligibles), retenus: ent(t.cohortes.j1.retenus) } : null,
    j7: t.cohortes.j7 ? { eligibles: ent(t.cohortes.j7.eligibles), retenus: ent(t.cohortes.j7.retenus) } : null,
    j30: t.cohortes.j30 ? { eligibles: ent(t.cohortes.j30.eligibles), retenus: ent(t.cohortes.j30.retenus) } : null,
    depuis: JOUR.test(String(t.cohortes.depuis || '')) ? t.cohortes.depuis : null,
  } : null;
  if (!co) raisons.cohortes = raisons.activite || 'base';
  const produit = {
    entonnoir: en, cohortes: co,
    ecrit: t && Array.isArray(t.ecrit) ? t.ecrit.map((f) => ({ famille: mot(f.famille) || 'autres', ecritures: ent(f.ecritures), vendeurs: ent(f.vendeurs) })).slice(0, 20) : null,
    ecrans: Array.isArray(lu.ecrans) ? lu.ecrans.slice(0, 20).map((x) => ({ ecran: mot(x.ecran) || 'autre', ouvertures: ent(x.ouvertures), medianeMs: ent(x.medianeMs) })) : null,
    gestes: Array.isArray(lu.boutons) ? lu.boutons.slice(0, 20).map((x) => ({ geste: /^[a-z0-9_.:-]{1,60}$/i.test(String(x.geste)) ? x.geste : 'autre', n: ent(x.n) })) : null,
    desinscrits: lu.desinscrits || null,
    argent: lu.argent || null,
  };
  if (!en) raisons.entonnoir = raisons.base || 'base';

  // Les vendeurs ACTIFS (une écriture connectée en 30 jours ; sinon : un compte qui porte des lignes).
  // Sans la base (069 pas appliquée), « actifs » n'est PAS SU : null, jamais 0.
  const actifs = comptes && t ? comptes.filter((c) => (c.joursActifs30 != null ? c.joursActifs30 > 0 : (c.lignes || 0) > 3)).length : null;
  const mau = comptes ? comptes.filter((c) => c.connecte && maintenant - Date.parse(c.connecte) < 30 * JOUR_MS).length : null;

  // LES LIMITES : actuel, par vendeur actif, projection, point de rupture.
  const sp = lu.supabase || null, vc = lu.vercel || null;
  const emails14 = emails ? emails.reduce((s, e) => s + e.recus, 0) / Math.max(1, emails.length) : null;
  const vInv = vc && vc.services && vc.services.invocations ? Math.round((vc.services.invocations.quantite / vc.jourDuMois) * 30) : null;
  const vTr = vc && vc.services && vc.services.transfert ? (() => { const s = vc.services.transfert; const go = /^GB$|^Gigabytes?$/i.test(s.unite || '') ? s.quantite * 1024 ** 3 : s.quantite; return Math.round((go / vc.jourDuMois) * 30); })() : null;
  const ligne = (cle, actuel, plafondCle, { croit = true, raison = null } = {}) => {
    const p = PLAFONDS[plafondCle];
    const parVendeur = croit && actuel != null && actifs ? actuel / actifs : null;
    const casseA = parVendeur && parVendeur > 0 ? Math.max(1, Math.floor(p.plafond / parVendeur)) : null;
    return { cle, actuel, plafond: p.plafond, sorte: p.sorte, source: p.source, croit, parVendeur: parVendeur == null ? null : Math.round(parVendeur * 100) / 100,
      projection: PALIERS.map((N) => ({ vendeurs: N, valeur: parVendeur == null ? null : Math.round(parVendeur * N) })), casseA, part: actuel == null ? null : Math.round((actuel / p.plafond) * 1000) / 10, raison: actuel == null ? raison : null };
  };
  const limites = [
    ligne('supabaseDisque', base ? base.octets : null, 'supabaseDisque', { raison: raisons.base }),
    ligne('supabaseEgress', sp ? sp.egressMois : null, 'supabaseEgress', { raison: sp ? 'supabase-journaux' : lu.raisonSupabase }),
    ligne('supabaseMau', mau, 'supabaseMau', { raison: raisons.comptes }),
    ligne('supabaseConnexions', base && base.connexions ? base.connexions.total : null, 'supabaseConnexions', { croit: false, raison: raisons.base }),
    ligne('supabaseStockage', base && base.stockage ? base.stockage.octets : null, 'supabaseStockage', { raison: raisons.base }),
    ligne('vercelDeploiements', vc && vc.deploiements ? vc.deploiements.h24 : null, 'vercelDeploiements', { croit: false, raison: lu.raisonVercel }),
    ligne('vercelFonctions', lu.fonctions, 'vercelFonctions', { croit: false }),
    ligne('vercelInvocations', vInv, 'vercelInvocations', { raison: vc ? 'vercel-facturation' : lu.raisonVercel }),
    ligne('vercelTransfert', vTr, 'vercelTransfert', { raison: vc ? 'vercel-facturation' : lu.raisonVercel }),
    ligne('emailsEntrants', emails14 == null ? null : Math.round(emails14), 'emailsEntrants', { raison: raisons.emails }),
  ];
  const etudies = SEUILS_ETUDIES.map((s) => ({ ...s }));
  // La première qui casse : la plus petite, parmi celles qu'on CONNAÎT (une limite pas lue n'est jamais « tient »).
  const candidats = [...limites.filter((l) => l.casseA != null).map((l) => ({ cle: l.cle, casseA: l.casseA, sorte: l.sorte })), ...etudies.map((s) => ({ cle: s.cle, casseA: s.casseA, sorte: s.sorte }))].sort((a, b) => a.casseA - b.casseA);
  const premiere = candidats[0] || null;
  const premiereTechnique = candidats.find((c) => c.sorte !== 'contrat') || null;
  const inconnues = limites.filter((l) => l.actuel == null).map((l) => l.cle);

  return {
    base, supabase: sp, vercel: vc, emails, notifications, extension, plantages, activite, produit, comptes, fiabilite, pannesSite,
    vendeursActifs: actifs, mau, limites, etudies, premiere, premiereTechnique, inconnues, fonctions: lu.fonctions, paliers: PALIERS, raisons,
  };
}

// ── LES LECTURES (toutes à la fois) ──
// L'argent (le calcul de « Ton entreprise », api/_lib/pilotage.js, sans rien noter) : des totaux seulement.
export function resumeArgent(p) {
  if (!p || p.ok !== true) return null;
  const rv = p.revenus || {}, es = p.essais, mv = p.mouvements, ab = p.abonnes, ds = p.desabonnements;
  return {
    mensuelCentimes: rv.etat === 'ok' || rv.etat === 'base' ? ent(rv.mensuelCentimes) : null, source: ['ok', 'base', 'stripe-absent', 'pas-su'].includes(rv.etat) ? rv.etat : 'pas-su',
    abonnes: ab ? ent(ab.total) : null, impayes: ab ? ent(ab.impayes) : null,
    essais: es ? { enCours: ent(es.enCours), finis: ent(es.finis), convertis: ent(es.convertis), taux: n(es.taux) } : null,
    passages30: mv && mv.passages ? ent(mv.passages.j30) : null, departs30: mv && mv.departs ? ent(mv.departs.j30) : null,
    desabonnementsMois: ds ? ent(ds.n) : null,
    courbe: p.historique && Array.isArray(p.historique.mensuelCentimes) ? p.historique.mensuelCentimes.slice(-90).map((x) => ({ jour: x.jour, n: ent(x.n) })) : null,
  };
}
export async function calculerTechnique({ proprio, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), fonctions = 12, argent = null, prix = null }) {
  const [b, admin, sp, vc, plantages, suppressions, arg, fiab, fraich, appPl] = await Promise.all([
    lireTechniqueBase({ env, fetcher }),
    calculerAdmin({ proprio, env, fetcher, maintenant }).catch(() => null),
    lireSupabase({ env, fetcher, maintenant }).catch(() => ({ valeur: null, raison: 'supabase-muet' })),
    lireVercel({ env, fetcher, maintenant }).catch(() => ({ valeur: null, raison: 'vercel-muet' })),
    listerPlantagesTerrain({ proprio, env, fetcher }).catch(() => null),
    lireTout(env, fetcher, `app_data?owner=eq.${NEUTRE}&id=like.vrm_suppression_*&select=at:meta->>at,issue:meta->>issue`),
    (argent || ((pr) => calculerPilotage({ proprio: pr, env, fetcher, maintenant, noter: false, prix })))(proprio).then(resumeArgent).catch(() => null),
    lireTout(env, fetcher, 'app_data?id=eq.vrm_fiabilite&select=owner,jours:data->jours'),
    lireTout(env, fetcher, 'app_data?id=eq.vrm_fraicheur&select=owner,incidents:data->incidents'),   // 24 déc. : les cassures sans geste
    lireTout(env, fetcher, REQ_APPAREILS_PL),                                                          // 24 déc. : les lectures en panne
  ]);
  const lu = {
    base: b.valeur, raisonBase: b.raison,
    comptes: admin && Array.isArray(admin.comptes) ? admin.comptes : null, raisonComptes: admin && admin.raisons ? admin.raisons.comptes : 'base',
    emails: admin && admin.sante ? admin.sante.emails : null,
    ecrans: admin && admin.usage ? admin.usage.ecrans : null, boutons: admin && admin.usage ? admin.usage.boutons : null,
    supabase: sp.valeur, raisonSupabase: sp.raison, vercel: vc.valeur, raisonVercel: vc.raison,
    plantages, desinscrits: assemblerDesinscrits(suppressions, { maintenant }), argent: arg, fonctions, fiabilite: fiab, fraicheur: fraich, appareilsPl: appPl,
  };
  const raisons = {};
  if (!sp.valeur) raisons.supabase = sp.raison;
  if (!vc.valeur) raisons.vercel = vc.raison;
  if (!arg) raisons.argent = 'base';
  if (!lu.desinscrits) raisons.desinscrits = 'base';
  lu.raisons = raisons;
  return { ok: true, at: new Date(maintenant).toISOString(), ...assemblerTechnique(lu, { maintenant }) };
}

// ── LA ROUTE (la porte d'abord, puis la mémoire de 5 minutes) ──
const memoire = new Map();
export function viderMemoireTechnique() { memoire.clear(); }
export async function routeTechniqueAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), frais = false, fonctions = 12, argent = null, prix = null }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const m = memoire.get(proprio);
  if (!frais && m && maintenant - m.t >= 0 && maintenant - m.t < CACHE_MS) return { code: 200, corps: { ...m.corps, memoire: true } };
  const corps = await calculerTechnique({ proprio, env, fetcher, maintenant, fonctions, argent, prix });
  memoire.set(proprio, { t: maintenant, corps });
  return { code: 200, corps: { ...corps, memoire: false } };
}
