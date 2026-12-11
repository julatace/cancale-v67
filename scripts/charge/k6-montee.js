// ═══════════════════════════════════════════════════════════════════════════
// TEST DE CHARGE « DES MILLIERS DE VENDEURS » — k6 (https://k6.io), PRÊT, PAS LANCÉ (10 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// ⛔ JAMAIS CONTRE LA PRODUCTION. Le script REFUSE de partir si l'URL vise le projet Supabase de production
//    (lgonxzrzjcqthjtbdpzo) ou vrm.center. Il faut un PROJET SUPABASE DE TEST (même plan et même taille de serveur que
//    celle qu'on veut mesurer), les migrations du dépôt appliquées, et des vendeurs INVENTÉS créés par
//    scripts/charge/k6-preparer.mjs (qui écrit le fichier des jetons). Récit : docs/passation/2026-12-10-echelle-base-serveur.md §6.
//
// Ce que fait un « vendeur virtuel » (VU) — la forme EXACTE des requêtes vues dans les journaux de la base le 10 déc. :
//   • l'EXTENSION au repos (≈ 70 % du trafic mesuré) : toutes les 30 à 60 s, les files de commandes
//     (`cmd_*`, `meta->>etat=eq.attente`), les réglages (`vrm_reglages_auto`), la file « aussi » et la programmation de
//     republication, deux projections de `main` ; une écriture (upsert) une fois sur quatre ;
//   • l'APP ouverte (≈ 25 %) : la marque de version de trois lignes, `main` projetée, les comptes, une page de ventes
//     (`harvest_*_orders_sold`) ; une écriture comparer-et-échanger sur `main` une fois sur dix (`data->>rev=eq.`) ;
//   • aucune route Vercel n'est appelée par défaut (elles ont leurs propres bancs : scripts/charge/banc-milliers.cjs) ;
//     `VRM_API=https://<préproduction>` ajoute le widget (1 appel sur 20 ouvertures).
//
// Paliers (VUs simultanés ≈ vendeurs connectés EN MÊME TEMPS ; mesuré aujourd'hui : ≈ 15-20 % des inscrits à l'heure
// de pointe) : 1 000 inscrits ≈ 200 VUs, 5 000 ≈ 1 000 VUs, 20 000 ≈ 4 000 VUs. `PALIER=1000|5000|20000`.
//
// Lancer (sur une machine HORS du conteneur de session, avec k6 installé) :
//   SUPABASE_URL=https://<projet-de-test>.supabase.co SUPABASE_ANON_KEY=<clé publique du projet de TEST> \
//   JETONS=./jetons-test.json PALIER=1000 k6 run scripts/charge/k6-montee.js
// Seuils (le test est ROUGE au-delà) : p95 des lectures < 400 ms, p95 des écritures < 800 ms, erreurs < 1 %,
// aucun 5xx de PostgREST, aucune lecture d'une ligne d'un AUTRE vendeur (contrôle de cloisonnement à chaque lecture).
// ═══════════════════════════════════════════════════════════════════════════
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';
import { SharedArray } from 'k6/data';

const URL = (__ENV.SUPABASE_URL || '').replace(/\/+$/, '');
const CLE = __ENV.SUPABASE_ANON_KEY || '';
const PALIER = String(__ENV.PALIER || '1000');
const API = (__ENV.VRM_API || '').replace(/\/+$/, '');

const PROD = ['lgonxzrzjcqthjtbdpzo', 'vrm.center'];
if (!URL || !CLE || !__ENV.JETONS) throw new Error('SUPABASE_URL, SUPABASE_ANON_KEY et JETONS (fichier de k6-preparer.mjs) sont requis');
if (PROD.some((p) => URL.includes(p) || API.includes(p))) throw new Error('⛔ cible de PRODUCTION refusée : ce test ne se lance que contre un projet de TEST');

// [{ owner, jeton }] — vendeurs INVENTÉS du projet de test (k6-preparer.mjs).
const VENDEURS = new SharedArray('vendeurs', () => JSON.parse(open(__ENV.JETONS)));

const PALIERS = {
  1000: [{ duration: '2m', target: 50 }, { duration: '5m', target: 200 }, { duration: '10m', target: 200 }, { duration: '2m', target: 0 }],
  5000: [{ duration: '3m', target: 200 }, { duration: '5m', target: 1000 }, { duration: '10m', target: 1000 }, { duration: '2m', target: 0 }],
  20000: [{ duration: '5m', target: 1000 }, { duration: '10m', target: 4000 }, { duration: '10m', target: 4000 }, { duration: '3m', target: 0 }],
};
if (!PALIERS[PALIER]) throw new Error('PALIER = 1000, 5000 ou 20000');

export const options = {
  scenarios: { vendeurs: { executor: 'ramping-vus', startVUs: 0, stages: PALIERS[PALIER], gracefulRampDown: '30s' } },
  thresholds: {
    'lecture_ms': ['p(95)<400'],
    'ecriture_ms': ['p(95)<800'],
    'http_req_failed': ['rate<0.01'],
    'erreurs_5xx': ['count<1'],
    'fuite_cloisonnement': ['count<1'],
  },
  discardResponseBodies: false,
};

// Un `main` de la taille de celui du plus gros vendeur mesuré (≈ 240 Ko : `vinted_annonce_numeros` en fait la moitié) :
// l'app réécrit `main` ENTIER à chaque comparer-et-échanger — c'est ce coût-là que le palier doit mesurer.
const GROS_MAIN = new SharedArray('main', () => {
  const numeros = {};
  for (let i = 0; i < 3000; i++) numeros[String(9000000000 + i)] = String(i + 1);
  const jours = {};
  for (let i = 0; i < 400; i++) jours['2026-' + String(1 + (i % 12)).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0') + '-' + i] = { ventes: i % 7, benefice: (i * 13) % 200 };
  return [JSON.stringify({ vinted_annonce_numeros: numeros, vrm_benefice_jours: jours })];
});

const lectureMs = new Trend('lecture_ms', true);
const ecritureMs = new Trend('ecriture_ms', true);
const erreurs5xx = new Counter('erreurs_5xx');
const fuite = new Counter('fuite_cloisonnement');
const conflits = new Counter('cas_conflits');

const entetes = (v, extra) => ({ headers: Object.assign({ apikey: CLE, Authorization: `Bearer ${v.jeton}`, Accept: 'application/json' }, extra || {}) });

function lire(v, chemin, nom) {
  const r = http.get(`${URL}/rest/v1/${chemin}`, Object.assign(entetes(v), { tags: { nom } }));
  lectureMs.add(r.timings.duration, { nom });
  if (r.status >= 500) erreurs5xx.add(1, { nom });
  check(r, { [`${nom} 200`]: (x) => x.status === 200 });
  // Cloisonnement : toute ligne rendue qui porte un `owner` doit être celle du vendeur.
  if (r.status === 200 && r.body && r.body.indexOf('"owner"') >= 0) {
    try { for (const l of JSON.parse(r.body)) if (l && l.owner && l.owner !== v.owner) fuite.add(1, { nom }); } catch (_) {}
  }
  return r;
}

function ecrire(v, id, data) {
  const r = http.post(`${URL}/rest/v1/app_data?on_conflict=owner,id`, JSON.stringify([{ owner: v.owner, id, data }]),
    Object.assign(entetes(v, { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), { tags: { nom: 'upsert' } }));
  ecritureMs.add(r.timings.duration, { nom: 'upsert' });
  if (r.status >= 500) erreurs5xx.add(1, { nom: 'upsert' });
  check(r, { 'upsert 2xx': (x) => x.status >= 200 && x.status < 300 });
}

// Comparer-et-échanger sur `main` : lire `rev`, réécrire seulement si personne n'a écrit entre-temps (comme `modifierDonnee`).
function casMain(v) {
  const r = lire(v, `app_data?id=eq.main&owner=eq.${v.owner}&select=rev:data->>rev`, 'main_rev');
  let rev = null; try { rev = (JSON.parse(r.body)[0] || {}).rev || null; } catch (_) {}
  const neuve = `${Date.now()}-${__VU}-${__ITER}`;
  const filtre = rev ? `data->>rev=eq.${encodeURIComponent(rev)}` : 'data->>rev=is.null';
  const data = JSON.parse(GROS_MAIN[0]); data.rev = neuve; data.vrm_k6 = { at: new Date().toISOString(), vu: __VU };
  const corps = JSON.stringify({ data });
  const p = http.patch(`${URL}/rest/v1/app_data?id=eq.main&owner=eq.${v.owner}&${filtre}`, corps,
    Object.assign(entetes(v, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), { tags: { nom: 'cas_main' } }));
  ecritureMs.add(p.timings.duration, { nom: 'cas_main' });
  if (p.status >= 500) erreurs5xx.add(1, { nom: 'cas_main' });
  if (p.status === 200 && p.body === '[]') conflits.add(1);
}

function extensionAuRepos(v) {
  const o = `owner=eq.${v.owner}`;
  lire(v, `app_data?id=eq.vrm_reglages_auto&select=cles:data->cles&${o}`, 'ext_reglages');
  for (const f of ['cmd_dist', 'cmd_relais', 'cmd_prix']) lire(v, `app_data?id=like.${f}_*&meta->>etat=eq.attente&select=id,owner,data&order=id.asc&limit=30&${o}`, 'ext_files');
  lire(v, `app_data?id=eq.vrm_repub_programme&select=a:data->attentes&${o}`, 'ext_repub');
  lire(v, `app_data?id=eq.vrm_aussi_file&select=jobs:data->jobs&${o}`, 'ext_aussi');
  lire(v, `app_data?id=eq.main&select=vinted_baisse_regle:data->vinted_baisse_regle,vrm_vc_liens:data->vrm_vc_liens&${o}`, 'ext_main');
  if (Math.random() < 0.25) ecrire(v, `actions_k6_${__VU % 8}`, { n: __ITER, at: new Date().toISOString() });
}

function appOuverte(v) {
  const o = `owner=eq.${v.owner}`;
  lire(v, `app_data?id=in.(main,vrm_repub_programme,vrm_reglages_auto)&select=id,owner,r:data->>rev,u:updated_at&${o}`, 'app_versions');
  lire(v, `app_data?id=eq.main&select=vinted_annonce_numeros:data->vinted_annonce_numeros,vrm_je_vends:data->vrm_je_vends&${o}`, 'app_main');
  lire(v, `vinted_accounts?select=vinted_user_id,login,owner&${o}`, 'app_comptes');
  lire(v, `app_data?id=like.harvest_*_orders_sold*&select=id,owner,cap:data->>capturedAt&order=id.asc&limit=50&${o}`, 'app_ventes');
  if (Math.random() < 0.10) casMain(v);
  if (API && Math.random() < 0.05) {
    const w = http.get(`${API}/api/widget`, Object.assign(entetes(v), { tags: { nom: 'widget' } }));
    lectureMs.add(w.timings.duration, { nom: 'widget' });
    if (w.status >= 500) erreurs5xx.add(1, { nom: 'widget' });
  }
}

export default function () {
  const v = VENDEURS[(__VU - 1) % VENDEURS.length];
  if (Math.random() < 0.72) { extensionAuRepos(v); sleep(30 + Math.random() * 30); }
  else { appOuverte(v); sleep(5 + Math.random() * 20); }
}
