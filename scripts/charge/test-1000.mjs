#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// TEST DE CHARGE « 1 000 VENDEURS » (24 déc. 2026, prop. 41 « charge ») — PRÊT, JAMAIS LANCÉ CONTRE LA PRODUCTION
// ═══════════════════════════════════════════════════════════════════════════
// Plan complet : docs/passation/2026-12-24-charge.md. Node 18+ seul (aucun k6 à installer).
//
// ⛔ JAMAIS LA PRODUCTION. Le script REFUSE de partir si une cible vise le projet Supabase de production
//    (lgonxzrzjcqthjtbdpzo) ou vrm.center, et exige `CONFIRME_PROJET_TEST=oui`. Les vendeurs sont INVENTÉS
//    (scripts/charge/k6-preparer.mjs les crée dans le projet de TEST et écrit le fichier des jetons, HORS du dépôt).
//
// Ce que joue un vendeur simulé — le trafic MESURÉ sur le vrai code (scripts/mesure-charge-extension.cjs, 24 déc.) :
//   • l'EXTENSION au repos, APRÈS le recul des relectures (prop. 40) : chaque forme de requête à SON débit horaire mesuré
//     (versions des lignes de travail, vacances, prix de référence, comptes bloqués, dressing, projections de `main`, …),
//     tirée au hasard (loi exponentielle) — jamais en rafale synchronisée ; `--avant` rejoue le débit d'AVANT (539 req/h) ;
//   • l'APP ouverte chez `PART_APP` des vendeurs connectés (25 % par défaut) : versions toutes les 25 s, `main` projetée,
//     comptes, une page de ventes ; un comparer-et-échanger sur `main` une fois sur dix ;
//   • si `VRM_API` (une PRÉVISUALISATION de la branche, jamais vrm.center) : les routes Vercel de l'extension
//     (`mode=permis` vérifier, `mode=favoris`, `mode=config-extension`, `mode=abonnement`) à leur débit mesuré ;
//   • le BOUCLEUR (prop. 43) : au milieu du palier, UN vendeur appelle `mode=abonnement` 10 fois par seconde pendant
//     2 min. Attendu : il reçoit des 429 qui disent quand réessayer, et la latence des AUTRES ne bouge pas.
//
// Lancer (sur une machine HORS du conteneur de session) :
//   SUPABASE_URL=https://<projet-de-test>.supabase.co SUPABASE_ANON_KEY=<clé publique du TEST> \
//   JETONS=/tmp/jetons-test.json CONFIRME_PROJET_TEST=oui [VRM_API=https://<prévisualisation>.vercel.app] \
//   [VENDEURS=1000] [SIMULTANES=200] [DUREE_MIN=20] [EN_VOL=200] node scripts/charge/test-1000.mjs [--avant] [--json sortie.json]
// À blanc (contre la fausse base locale de scripts/charge, rien ne sort de la machine) :
//   node scripts/charge/test-1000.mjs --a-blanc
//
// Seuils (ROUGE au-delà, code de sortie 1) : p95 lectures < 400 ms · p95 écritures < 800 ms · erreurs < 1 % ·
//   aucun 5xx · aucune ligne d'un AUTRE vendeur · boucleur : ≥ 1 refus 429 propre ET p95 des autres pendant la boucle
//   ≤ 1,25 × p95 avant la boucle (+ 50 ms).
// ═══════════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const val = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const A_BLANC = argv.includes('--a-blanc');
const AVANT = argv.includes('--avant');
const PROD = ['lgonxzrzjcqthjtbdpzo', 'vrm.center'];

// ── Le trafic d'UN vendeur, par heure (mesuré : scripts/mesure-charge-extension.cjs --heures 3, 24 déc.) ──────────────
// `q` : la requête PostgREST (sans `owner=eq.`, ajouté) ; `n` : par heure APRÈS le recul ; `avant` : par heure AVANT.
const EXTENSION = [
  { nom: 'ext_versions', q: 'app_data?id=in.(main,vrm_repub_programme,vrm_reglages_auto)&select=id,owner,r:data->>rev,u:updated_at,a:data->>at', n: 29, avant: 120 },
  { nom: 'ext_vacances', q: 'app_data?id=eq.vrm_vacances_vrm&select=owner,data', n: 27, avant: 60 },
  { nom: 'ext_prix_ref', q: 'app_data?id=eq.vrm_prix_ref&select=owner,data', n: 12, avant: 120 },
  { nom: 'ext_bloques', q: 'app_data?id=eq.vrm_blocked_accounts&select=owner,data', n: 12, avant: 12 },
  { nom: 'ext_dressing_date', q: 'app_data?id=like.harvest_*_listings&select=id,owner,c:data->>capturedAt', n: 15, avant: 80 },
  { nom: 'ext_dressing', q: 'app_data?id=like.harvest_*_listings&select=id,owner,cap:data->>capturedAt&limit=3', n: 12, avant: 12 },
  { nom: 'ext_repub', q: 'app_data?id=eq.vrm_repub_programme&select=owner,a:data->attentes', n: 10, avant: 8 },
  { nom: 'ext_main_reglages', q: 'app_data?id=eq.main&select=owner,vinted_offres_auto:data->vinted_offres_auto,vinted_discretion:data->vinted_discretion,vinted_bleam:data->vinted_bleam,vinted_cadence:data->vinted_cadence', n: 23, avant: 24 },
  { nom: 'ext_main_numeros', q: 'app_data?id=eq.main&select=owner,vinted_annonce_numeros:data->vinted_annonce_numeros', n: 6, avant: 6 },
  { nom: 'ext_reglages_auto', q: 'app_data?id=eq.vrm_reglages_auto&select=owner,cles:data->cles', n: 6, avant: 6 },
  { nom: 'ext_actions', q: 'app_data?id=like.actions_compte_*&select=id,owner,ts:data->ts', n: 8, avant: 8 },
  { nom: 'ext_divers', q: 'app_data?id=eq.vrm_reglages_ext&select=owner,data', n: 30, avant: 30 },
];
const EXTENSION_ECRITURES_H = 17;   // upserts de ses propres lignes (diagnostic, présence, journal)
const API_EXTENSION = [
  { nom: 'api_permis', mode: 'permis', methode: 'POST', corps: { sorte: 'offre', site: 'vinted', verifier: true }, n: 27, avant: 60 },
  { nom: 'api_favoris', mode: 'favoris', methode: 'GET', n: 17, avant: 16 },
  { nom: 'api_config', mode: 'config-extension', methode: 'GET', n: 2, avant: 2 },
  { nom: 'api_abonnement', mode: 'abonnement', methode: 'GET', n: 1, avant: 1 },
];
const APP_PERIODE_S = 25;
const APP = [
  { nom: 'app_versions', q: 'app_data?id=in.(main,vrm_repub_programme,vrm_reglages_auto)&select=id,owner,r:data->>rev,u:updated_at' },
  { nom: 'app_main', q: 'app_data?id=eq.main&select=owner,vinted_annonce_numeros:data->vinted_annonce_numeros' },
  { nom: 'app_comptes', q: 'vinted_accounts?select=vinted_user_id,login,owner' },
  { nom: 'app_ventes', q: 'app_data?id=like.harvest_*_orders_sold*&select=id,owner,cap:data->>capturedAt&order=id.asc&limit=50' },
];

// ── Les mesures ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const mesures = new Map();   // nom → { ms: [], n, err, s5xx, s429, octets }
const noter = (nom, ms, status, octets, phase) => {
  const k = nom + (phase ? '@' + phase : '');
  const m = mesures.get(k) || { ms: [], n: 0, err: 0, s5xx: 0, s429: 0, octets: 0 };
  m.n++; m.ms.push(ms); m.octets += octets || 0;
  if (!(status >= 200 && status < 400) && status !== 429) m.err++;
  if (status >= 500 || status === 0) m.s5xx++;
  if (status === 429) m.s429++;
  mesures.set(k, m);
};
const pct = (l, p) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
let fuites = 0, refus429Propres = 0, refus429Sales = 0;

// ── Le limiteur d'envols (la machine qui joue le test ne doit pas devenir le goulot) ───────────────────────────────────
function limiteur(max) {
  let enVol = 0; const file = [];
  const suivant = () => { if (enVol >= max || !file.length) return; enVol++; const { f, ok, ko } = file.shift(); f().then(ok, ko).finally(() => { enVol--; suivant(); }); };
  return (f) => new Promise((ok, ko) => { file.push({ f, ok, ko }); suivant(); });
}

async function principal() {
  let URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  let CLE = process.env.SUPABASE_ANON_KEY || '';
  let API = String(process.env.VRM_API || '').replace(/\/+$/, '');
  let vendeurs = null, base = null, TEMPS_X = 1;
  let DUREE_MS = Math.max(1, Number(process.env.DUREE_MIN || 20)) * 60000;
  let N = Math.max(1, Number(process.env.VENDEURS || 1000));
  let SIMULTANES = Math.max(1, Number(process.env.SIMULTANES || Math.round(N * 0.2)));
  const PART_APP = Math.min(1, Math.max(0, Number(process.env.PART_APP || 0.25)));
  const EN_VOL = Math.max(10, Number(process.env.EN_VOL || 200));

  if (A_BLANC) {
    // À BLANC : une mini-base et une mini-API en mémoire sur 127.0.0.1 (RIEN ne sort de la machine). Elle vérifie le SCRIPT
    // (formes, cloisonnement, boucleur, rapport, seuils), pas VRM : la mesure vraie se fait contre le projet de TEST.
    const http = await import('node:http');
    const lignes = new Map();   // owner|id → data
    const parMinute = new Map();
    base = http.createServer((req, res) => {
      const morceaux = []; req.on('data', (c) => morceaux.push(c));
      req.on('end', () => {
        const u = new globalThis.URL(req.url, 'http://x');
        const jeton = String(req.headers.authorization || '').replace(/^Bearer\s+/, '');
        const owner = /^jeton-(.+)$/.exec(jeton) ? /^jeton-(.+)$/.exec(jeton)[1] : '';
        const repondre = (code, corps, h = {}) => { res.writeHead(code, { 'content-type': 'application/json', ...h }); res.end(JSON.stringify(corps)); };
        if (!owner) return repondre(401, { message: 'jeton' });
        if (u.pathname === '/api/compte') {
          // Le frein de la vraie route (api/_lib/debit-vendeur.js, `compte` : 60 / min), imité À 5 / min pour jouer le boucleur
          // même sur une machine lente (à blanc, on vérifie la mécanique du script, pas le chiffre).
          const k = owner + '|' + u.searchParams.get('mode'), t = Date.now();
          const l = (parMinute.get(k) || []).filter((x) => t - x < 60000);
          if (l.length >= 5) { const s = Math.ceil((l[0] + 60000 - t) / 1000); return repondre(429, { ok: false, erreur: 'trop-vite', reessayerDans: s, message: `Trop de demandes de ton compte d'un coup : rien n'est perdu. Réessaie dans ${s} s.` }, { 'retry-after': String(s) }); }
          l.push(t); parMinute.set(k, l);
          return setTimeout(() => repondre(200, { ok: true }), 5 + Math.random() * 20);
        }
        const filtre = u.searchParams.get('owner') || '';
        if (filtre !== 'eq.' + owner && req.method === 'GET') return repondre(200, []);   // la RLS : rien d'un autre
        setTimeout(() => {
          if (req.method === 'GET') { const id = (u.searchParams.get('id') || '').replace(/^(eq|like|in)\./, ''); return repondre(200, [{ id, owner, data: lignes.get(owner + '|' + id) || null }]); }
          if (req.method === 'POST') { try { for (const r of JSON.parse(Buffer.concat(morceaux).toString() || '[]')) lignes.set(owner + '|' + r.id, r.data); } catch (_) {} return repondre(201, []); }
          if (req.method === 'PATCH') return repondre(200, [{ id: 'main' }]);
          return repondre(405, {});
        }, 2 + Math.random() * 15);
      });
    });
    await new Promise((ok) => base.listen(0, '127.0.0.1', ok));
    URL = `http://127.0.0.1:${base.address().port}`; CLE = 'cle-publique-banc'; API = URL;
    vendeurs = Array.from({ length: 5 }, (_, i) => ({ owner: `vendeur-${i}`, jeton: `jeton-vendeur-${i}` }));
    N = vendeurs.length; SIMULTANES = N; DUREE_MS = (Number(process.env.A_BLANC_DUREE_S) || 60) * 1000; TEMPS_X = 10;   // 60 s jouées = 10 min de trafic
  } else {
    if (!URL || !CLE || !process.env.JETONS) { console.error('SUPABASE_URL, SUPABASE_ANON_KEY et JETONS (fichier de k6-preparer.mjs) sont requis'); process.exit(2); }
    if (PROD.some((p) => URL.includes(p) || API.includes(p))) { console.error('⛔ cible de PRODUCTION refusée : ce test ne se lance que contre un projet de TEST'); process.exit(2); }
    if (process.env.CONFIRME_PROJET_TEST !== 'oui') { console.error('⛔ pose CONFIRME_PROJET_TEST=oui : tu confirmes que SUPABASE_URL et VRM_API sont des cibles de TEST'); process.exit(2); }
    vendeurs = JSON.parse(fs.readFileSync(process.env.JETONS, 'utf8')).filter((v) => v && v.owner && v.jeton).slice(0, N);
    if (vendeurs.length < 2) { console.error('il faut au moins 2 vendeurs dans JETONS'); process.exit(2); }
    if (vendeurs.length < N) console.log(`ℹ️  ${vendeurs.length} vendeurs dans JETONS (sur ${N} voulus) : les sessions simulées les réutilisent.`);
  }
  const envoyer = limiteur(EN_VOL);
  const t0 = Date.now();
  const debutBoucle = t0 + DUREE_MS * 0.5, finBoucle = debutBoucle + Math.min(120000, DUREE_MS * 0.2);
  // La phase « boucle » est celle où le boucleur TOURNE (posée par lui : une machine lente peut décaler ses minuteries).
  let enBoucle = false;
  const phase = () => (enBoucle ? 'boucle' : Date.now() < debutBoucle ? 'avant' : 'apres');
  const finTest = t0 + DUREE_MS;
  const entetes = (v, extra) => Object.assign({ apikey: CLE, Authorization: `Bearer ${v.jeton}`, Accept: 'application/json', 'Accept-Encoding': 'gzip' }, extra || {});

  async function appel(nom, url, opts, v, verifierCloison) {
    const d = Date.now();
    let status = 0, texte = '';
    try {
      const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(15000) });
      status = r.status; texte = await r.text();
    } catch (_) { status = 0; }
    noter(nom, Date.now() - d, status, Buffer.byteLength(texte), phase());
    if (verifierCloison && status === 200 && texte.includes('"owner"')) {
      try { for (const l of JSON.parse(texte)) if (l && l.owner && l.owner !== v.owner) fuites++; } catch (_) {}
    }
    return { status, texte };
  }
  const lire = (v, nom, q) => envoyer(() => appel(nom, `${URL}/rest/v1/${q}${q.includes('?') ? '&' : '?'}owner=eq.${v.owner}`, { headers: entetes(v) }, v, true));
  const ecrire = (v, nom, id, data) => envoyer(() => appel(nom, `${URL}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: entetes(v, { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify([{ owner: v.owner, id, data }]) }, v, false));
  const api = (v, x) => envoyer(() => appel(x.nom, `${API}/api/compte?mode=${x.mode}`, { method: x.methode, headers: entetes(v, x.corps ? { 'Content-Type': 'application/json' } : {}), body: x.corps ? JSON.stringify(x.corps) : undefined }, v, false));
  async function casMain(v) {
    const r = await lire(v, 'app_cas_lire', 'app_data?id=eq.main&select=owner,rev:data->>rev');
    let rev = null; try { rev = (JSON.parse(r.texte)[0] || {}).rev || null; } catch (_) {}
    const filtre = rev ? `data->>rev=eq.${encodeURIComponent(rev)}` : 'data->>rev=is.null';
    await envoyer(() => appel('app_cas_ecrire', `${URL}/rest/v1/app_data?id=eq.main&owner=eq.${v.owner}&${filtre}&select=id`, { method: 'PATCH', headers: entetes(v, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ data: { rev: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, vrm_charge: { at: new Date().toISOString() } } }) }, v, false));
  }

  // Un tirage exponentiel : le prochain appel d'une forme à `parHeure` (temps accéléré à blanc).
  const prochain = (parHeure) => (-Math.log(1 - Math.random()) * 3600000 / Math.max(0.01, parHeure)) / TEMPS_X;
  // Une attente ne dépasse jamais la fin du palier (une queue exponentielle peut tirer plusieurs minutes).
  const attendre = (ms) => new Promise((r) => setTimeout(r, Math.max(0, Math.min(ms, finTest - Date.now()))));
  const boucles = [];
  // Les sessions simulées : SIMULTANES vendeurs connectés en même temps (les inscrits tournent : chacun prend un vendeur).
  for (let i = 0; i < SIMULTANES; i++) {
    const v = vendeurs[i % vendeurs.length];
    const appOuverte = Math.random() < PART_APP;
    for (const f of EXTENSION) boucles.push((async () => { const h = AVANT ? f.avant : f.n; await attendre(Math.random() * 3600000 / h / TEMPS_X); while (Date.now() < finTest) { await lire(v, f.nom, f.q); await attendre(prochain(h)); } })());
    boucles.push((async () => { while (Date.now() < finTest) { await attendre(prochain(EXTENSION_ECRITURES_H)); if (Date.now() < finTest) await ecrire(v, 'ext_ecriture', `charge_diag_${i % 8}`, { at: new Date().toISOString() }); } })());
    if (API) for (const x of API_EXTENSION) boucles.push((async () => { const h = AVANT ? x.avant : x.n; await attendre(Math.random() * 3600000 / h / TEMPS_X); while (Date.now() < finTest) { await api(v, x); await attendre(prochain(h)); } })());
    if (appOuverte) boucles.push((async () => { await attendre(Math.random() * APP_PERIODE_S * 1000 / TEMPS_X); while (Date.now() < finTest) { for (const a of APP) lire(v, a.nom, a.q); if (Math.random() < 0.1) casMain(v); await attendre(APP_PERIODE_S * 1000 / TEMPS_X); } })());
  }
  // Le boucleur (prop. 43) : seulement avec VRM_API (le frein vit sur les routes Vercel).
  if (API) boucles.push((async () => {
    const v = vendeurs[vendeurs.length - 1];
    await attendre(Math.max(0, debutBoucle - Date.now()));
    enBoucle = true;
    // Au moins 30 demandes, même si la machine qui joue le test a pris du retard.
    for (let faits = 0; Date.now() < finBoucle || faits < 30; faits++) {
      const r = await appel('boucleur', `${API}/api/compte?mode=abonnement`, { headers: entetes(v) }, v, false);
      if (r.status === 429) { let j = null; try { j = JSON.parse(r.texte); } catch (_) {} if (j && j.erreur === 'trop-vite' && Number(j.reessayerDans) > 0 && /Réessaie dans/.test(j.message || '')) refus429Propres++; else refus429Sales++; }
      await new Promise((r) => setTimeout(r, A_BLANC ? 300 : 100));
    }
    enBoucle = false;
  })());
  const minuteur = setInterval(() => { const n = [...mesures.values()].reduce((s, m) => s + m.n, 0); process.stdout.write(`\r  ${Math.round((Date.now() - t0) / 1000)} s · ${n} requêtes · ${phase()}      `); }, 2000);
  await Promise.all(boucles);
  clearInterval(minuteur); process.stdout.write('\n');
  if (process.env.CHARGE_DEBUG) console.log([...mesures.keys()].join(' '));
  if (base) await new Promise((ok) => base.close(() => ok()));

  // ── Le rapport ─────────────────────────────────────────────────────────────────────────────────────────────────────
  const tous = (filtre) => [...mesures.entries()].filter(([k]) => filtre(k)).map(([, m]) => m);
  const fusion = (l) => l.reduce((a, m) => ({ ms: a.ms.concat(m.ms), n: a.n + m.n, err: a.err + m.err, s5xx: a.s5xx + m.s5xx, s429: a.s429 + m.s429, octets: a.octets + m.octets }), { ms: [], n: 0, err: 0, s5xx: 0, s429: 0, octets: 0 });
  const estEcriture = (k) => /ecriture|cas_ecrire/.test(k);
  const autres = (k) => !k.startsWith('boucleur');
  const lect = fusion(tous((k) => autres(k) && !estEcriture(k) && !k.startsWith('api_')));
  const ecr = fusion(tous((k) => autres(k) && estEcriture(k)));
  const apiF = fusion(tous((k) => k.startsWith('api_')));
  const tout = fusion(tous(autres));
  const autresPhase = (p) => fusion(tous((k) => autres(k) && k.endsWith('@' + p) && !estEcriture(k)));
  const pAvant = pct(autresPhase('avant').ms, 95), pBoucle = pct(autresPhase('boucle').ms, 95);
  const dureeS = (Date.now() - t0) / 1000, dureeJouee = dureeS * TEMPS_X;
  console.log(`\nTest de charge — ${A_BLANC ? 'À BLANC (fausse base locale)' : URL} · ${SIMULTANES} vendeurs connectés · ${Math.round(dureeS)} s${TEMPS_X > 1 ? ` (×${TEMPS_X})` : ''} · trafic ${AVANT ? "d'AVANT le recul" : 'APRÈS le recul'}`);
  const lignes = {};
  for (const [k, m] of [...mesures.entries()].sort()) {
    const nom = k.split('@')[0]; const l = (lignes[nom] = lignes[nom] || { ms: [], n: 0, err: 0, s5xx: 0, s429: 0, octets: 0 });
    l.ms.push(...m.ms); l.n += m.n; l.err += m.err; l.s5xx += m.s5xx; l.s429 += m.s429; l.octets += m.octets;
  }
  for (const [nom, l] of Object.entries(lignes)) console.log(`  ${nom.padEnd(20)} ${String(l.n).padStart(7)} req · p50 ${String(pct(l.ms, 50)).padStart(5)} ms · p95 ${String(pct(l.ms, 95)).padStart(5)} ms · p99 ${String(pct(l.ms, 99)).padStart(5)} ms · err ${l.err} · 5xx ${l.s5xx} · 429 ${l.s429} · ${(l.octets / 1024).toFixed(0)} Ko`);
  const reqS = tout.n / Math.max(1, dureeS);
  const parVendeurH = tout.n / SIMULTANES / Math.max(1e-9, dureeJouee / 3600);
  console.log(`  Débit : ${reqS.toFixed(1)} req/s mesurées · ${parVendeurH.toFixed(0)} req/h par vendeur connecté (temps joué) · égress ${(tout.octets / 1048576).toFixed(1)} Mo`);
  const seuils = [
    ['p95 des lectures < 400 ms', (pct(lect.ms, 95) ?? 0) < 400, `${pct(lect.ms, 95)} ms`],
    ['p95 des écritures < 800 ms', !ecr.n || (pct(ecr.ms, 95) ?? 0) < 800, `${pct(ecr.ms, 95)} ms`],
    ['erreurs < 1 %', tout.err / Math.max(1, tout.n) < 0.01, `${(100 * tout.err / Math.max(1, tout.n)).toFixed(2)} %`],
    ['aucun 5xx (ni coupure réseau)', tout.s5xx === 0, String(tout.s5xx)],
    ['aucune ligne d’un autre vendeur', fuites === 0, String(fuites)],
  ];
  if (API) {
    seuils.push(['boucleur : des 429 propres (quand réessayer, phrase)', refus429Propres > 0 && refus429Sales === 0, `${refus429Propres} propres, ${refus429Sales} autres`]);
    seuils.push(['boucleur : les autres pas ralentis (p95 pendant ≤ 1,25 × avant + 50 ms)', pAvant != null && pBoucle != null && pBoucle <= pAvant * 1.25 + 50, `avant ${pAvant} ms · pendant ${pBoucle} ms`]);
    seuils.push(['routes Vercel des autres : aucun 429', apiF.s429 === 0, String(apiF.s429)]);
  }
  // À blanc, la machine du banc (souvent chargée) ne dit rien des temps de VRM : les seuils de temps et d'erreurs sont
  // MONTRÉS, pas jugés ; seule la MÉCANIQUE décide (chaque famille jouée, cloisonnement contrôlé, boucleur refusé proprement).
  if (A_BLANC) {
    const familles = [...EXTENSION, ...API_EXTENSION].filter((f) => f.n >= 5).map((f) => f.nom).concat(['ext_ecriture']);   // les rares (≤ 2/h) peuvent ne pas tomber en 10 min
    const manquantes = familles.filter((f) => !(lignes[f] && lignes[f].n > 0));
    for (const x of seuils) if (/ms|erreurs|5xx|ralentis/.test(x[0])) { x[0] = '(non jugé à blanc) ' + x[0]; x[1] = true; }
    seuils.push(['à blanc : chaque famille de requêtes a été jouée', !manquantes.length, manquantes.join(', ') || 'toutes']);
  }
  for (const [q, b, d] of seuils) console.log(`  ${b ? '✅' : '❌'} ${q} — ${d}`);
  const j = val('--json', ''); if (j) fs.writeFileSync(j, JSON.stringify({ a_blanc: A_BLANC, avant: AVANT, simultanes: SIMULTANES, dureeS, tempsX: TEMPS_X, reqS, parVendeurH, seuils: seuils.map(([q, b, d]) => ({ q, ok: b, d })), lignes: Object.fromEntries(Object.entries(lignes).map(([k, l]) => [k, { n: l.n, p50: pct(l.ms, 50), p95: pct(l.ms, 95), p99: pct(l.ms, 99), err: l.err, s5xx: l.s5xx, s429: l.s429, octets: l.octets }])) }, null, 2));
  process.exit(seuils.every(([, b]) => b) ? 0 : 1);
}
principal().catch((e) => { console.error(e && e.stack); process.exit(1); });
