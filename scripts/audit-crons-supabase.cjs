// ════════════════════════════════════════════════════════════════════════════
//  LES TÂCHES PLANIFIÉES DANS LA BASE (12 déc. 2026, lot « crons-supabase »).
//  Mesuré le 12 déc. : les « schedule » de GitHub Actions ne passaient qu'UNE fois par jour, à des heures
//  fausses. Elles passent à pg_cron (supabase/migrations/061-crons-supabase.sql, PAS appliquée) ; les
//  workflows restent en garde, une fois par jour. Cet audit :
//   A. chaque ancienne cadence GitHub qui appelle `/api/ship-reminders?…` a SA jumelle pg_cron : même
//      chemin, même `moment`, même cadence UTC ; aucun workflow qui appelle la route n'en est privé ;
//      les workflows ne tournent plus qu'une fois par jour (la surveillance : une fois par heure) ;
//   B. aucun secret dans la migration ni dans les workflows (le secret est lu dans le Vault, par son nom) ;
//   C. la migration EXÉCUTÉE sur un PostgreSQL jetable (pg_cron, pg_net et le Vault remplacés par des
//      doublures qui notent ce qu'on leur demande) : rejouable, 12 tâches, l'appel construit, le secret
//      absent ⇒ rien ne part, un chemin étranger refusé, la fonction fermée à anon / vendeur / clé de service ;
//   D. les fenêtres d'heure des routes du soir, du matin (relance) et du réveil : le VRAI `handler` de
//      api/ship-reminders.js EXÉCUTÉ à une horloge simulée, contre une fausse base.
//  `--prouve` : chaque mutation rougit.   Lancer : node scripts/audit-crons-supabase.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const MIG = 'supabase/migrations/061-crons-supabase.sql';
const WF = '.github/workflows';

// Les cadences des workflows AVANT ce lot (origin/main du 12 déc.) : la jumelle pg_cron doit les reprendre.
const ANCIENS = {
  'colis-frais.yml': { cron: '6,21,36,51 5-21 * * *', job: 'vrm-colis' },
  'notifs-groupees.yml': { cron: '4,19,34,49 * * * *', job: 'vrm-groupe' },
  'ebay-veille-rapide.yml': { cron: '8,38,53 * * * *', job: 'vrm-ebayveille' },
  'factures-auto.yml': { cron: '13,43 5-21 * * *', job: 'vrm-factures' },
  'alertes-ebay.yml': { cron: '41 * * * *', job: 'vrm-alertes' },
  'ebay-automatismes.yml': { cron: '23 * * * *', job: 'vrm-ebayauto' },
  'sondes-statut.yml': { cron: '3,13,23,33,43,53 * * * *', job: 'vrm-sondes' },
  'relances-matin.yml': { cron: '7,37 3-7 * * *', job: 'vrm-relances-matin' },
  'relances-soir.yml': { cron: '7,37 16-19 * * *', job: 'vrm-relances-soir' },
  'resume-soir-heure.yml': { cron: '13 16-21 * * *', job: 'vrm-soir-heure' },
  'reveil-notifs.yml': { cron: '7,37 3-11 * * *', job: 'vrm-reveil' },
};
const RESTENT_SUR_GITHUB = new Set(['sauvegarde.yml']);
// (18 déc., décision de Julien) Les tâches RETIRÉES : plus aucune cadence, ni pg_cron ni GitHub — jamais replanifiées.
// `vrm-factures` envoyait seule des factures d'anciennes ventes (supabase/NOTE-2026-12-18-vrm-factures-desactive.md).
const RETIRES = new Set(['factures-auto.yml']);   // `?moment=sauvegarde` : la copie chiffrée a besoin de GitHub

const MUTATIONS = {
  'cadence des colis changée': [[MIG, "'vrm-colis', '6,21,36,51 5-21 * * *'", "'vrm-colis', '*/30 5-21 * * *'"]],
  'moment des colis changé': [[MIG, "'/api/ship-reminders?moment=colis', 150000", "'/api/ship-reminders?moment=coli', 150000"]],
  'tâche du réveil oubliée': [[MIG, "select cron.schedule('vrm-reveil',", "-- select cron.schedule('vrm-reveil',"]],
  'secret écrit en dur': [[MIG, "'Bearer ' || cle", "'Bearer ' || 'Zq8Hk2LmP0vXa9TbC4dE7fGhJ1nR5sWy'"]],
  'fonction ouverte aux vendeurs': [[MIG, 'revoke all on function vrm_cron.appeler(text, integer) from anon, authenticated, service_role;', '']],
  'chemin étranger accepté': [[MIG, "chemin !~ '^/api/ship-reminders\\?[a-z0-9=&]+$'", "chemin !~ '^/'"]],
  'secret absent pas refusé': [[MIG, 'if cle is null or length(cle) < 16 then', 'if false then']],
  'workflow de garde rendu fréquent': [['.github/workflows/colis-frais.yml', "- cron: '6 12 * * *'", "- cron: '6,21,36,51 5-21 * * *'"]],
  'soir sans fin de nuit': [['api/ship-reminders.js', "  if (soirTropTard(maintenant)) return { soir: 'trop tard", "  if (false) return { soir: 'trop tard"]],
  'soir sans heure': [['api/_lib/notif-textes.js', 'return m != null && m >= heure * 60;', 'return m != null;']],
  'relance sans fenêtre': [['api/ship-reminders.js', 'if (relance && !dansFenetreRelance(', 'if (false && !dansFenetreRelance(']],
  'réveil sans fenêtre': [['api/_lib/reveil-calme.js', 'if (depuisFin >= FENETRE_MIN)', 'if (false)']],
  'clé vide de pg_cron acceptée': [['api/ship-reminders.js', 'ok = (jeton.length > 0 && egal) || ok;', 'ok = egal || ok;']],
  'clé de pg_cron comparée à l’empreinte en clair': [['api/ship-reminders.js', 'crypto.timingSafeEqual(h(jeton), Buffer.from(empreintePg, \'hex\'))', 'crypto.timingSafeEqual(h(jeton), h(empreintePg))']],
  'vrm-factures replanifiée en base': [[MIG, "-- Avant : '13,43 5-21 * * *' → /api/ship-reminders?moment=factures.", "select cron.schedule('vrm-factures', '13,43 5-21 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=factures', 150000)$$);"]],
  'factures-auto.yml replanifié': [['.github/workflows/factures-auto.yml', '  workflow_dispatch:', "  schedule:\n    - cron: '13 14 * * *'\n  workflow_dispatch:"]],
  'CRON_SECRET seul': [['api/ship-reminders.js', '  if (pgPret) {\n    const m', '  if (false) {\n    const m']],
};
if (process.argv.includes('--prouve')) {
  // Les MUTATIONS sont appliquées dans une COPIE (api, src, supabase, .github) ; une ancre absente est rouge.
  const { prouver } = require('./_mutations-audit.cjs');
  prouver(__filename, R, MUTATIONS, ['supabase', '.github']);
  return;
}

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 700)); } };
const lire = (f) => { const p = path.join(R, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; };
const sansCommentairesSql = (t) => t.replace(/--[^\n]*/g, '');

// Nombre de passages par jour d'une expression cron à 5 champs (minute, heure ; les autres « * »).
function champ(v, max) {
  const out = new Set();
  for (const part of v.split(',')) {
    const [plage, pas] = part.split('/');
    const [a, b] = plage === '*' ? [0, max - 1] : plage.includes('-') ? plage.split('-').map(Number) : [Number(plage), pas ? max - 1 : Number(plage)];
    for (let i = a; i <= b; i += Number(pas || 1)) out.add(i);
  }
  return out.size;
}
const parJour = (c) => { const [mi, h, dom, mo, dow] = c.trim().split(/\s+/); return (dom === '*' && mo === '*' && dow === '*') ? champ(mi, 60) * champ(h, 24) : 1; };

(async () => {
  const sql = lire(MIG);
  const code = sql ? sansCommentairesSql(sql) : '';
  // Les tâches de la migration : nom, cadence, commande.
  const taches = [...code.matchAll(/select cron\.schedule\('([^']+)',\s*'([^']+)',\s*\$\$([\s\S]*?)\$\$\);/g)].map((m) => ({ nom: m[1], cron: m[2], cmd: m[3] }));
  const appelDe = (t) => { const m = /vrm_cron\.appeler\('([^']+)',\s*(\d+)\)/.exec(t.cmd); return m ? { chemin: m[1], delai: Number(m[2]) } : null; };

  // ── A. LES JUMELLES ────────────────────────────────────────────────────────
  console.log('── A. chaque cadence GitHub a sa jumelle pg_cron');
  await essaie('A', async () => {
    dit(!!sql, `A0 la migration existe (${MIG})`);
    const fichiers = fs.readdirSync(path.join(R, WF)).filter((f) => /\.ya?ml$/.test(f));
    const appelants = [];
    for (const f of fichiers) {
      const y = lire(path.join(WF, f));
      const urls = [...y.matchAll(/https:\/\/vrm\.center(\/api\/ship-reminders\?[^"'\s]+)/g)].map((m) => m[1]);
      if (urls.length) appelants.push({ f, y, urls });
    }
    dit(appelants.length >= 12, `A1 les workflows qui appellent la route sont trouvés (${appelants.length})`, appelants.map((a) => a.f));
    for (const { f, y, urls } of appelants) {
      if (RESTENT_SUR_GITHUB.has(f)) continue;
      if (RETIRES.has(f)) {
        const crons = [...y.matchAll(/- cron:\s*'([^']+)'/g)].map((m) => m[1]);
        const job = ANCIENS[f] && ANCIENS[f].job;
        dit(crons.length === 0 && /workflow_dispatch:/.test(y), `A12 ${f} RETIRÉ : aucun passage planifié sur GitHub (à la main seulement)`, crons);
        dit(!taches.some((t) => t.nom === job), `A12 ${f} RETIRÉ : « ${job} » n'est replanifiée par AUCUNE migration`, taches.map((t) => t.nom));
        continue;
      }
      const ancien = ANCIENS[f];
      dit(!!ancien, `A2 ${f} : sa cadence d'avant est connue de l'audit (un nouveau workflow planifié doit avoir sa jumelle)`);
      if (!ancien) continue;
      const t = taches.find((x) => x.nom === ancien.job);
      const a = t && appelDe(t);
      dit(!!t && t.cron === ancien.cron, `A3 ${f} ⇒ pg_cron « ${ancien.job} » à la MÊME cadence (${ancien.cron})`, t ? t.cron : 'absente');
      dit(!!a && urls.length === 1 && a.chemin === urls[0], `A4 ${f} ⇒ le MÊME chemin et le même moment (${urls[0]})`, a ? a.chemin : 'aucun appel');
      const crons = [...y.matchAll(/- cron:\s*'([^']+)'/g)].map((m) => m[1]);
      const n = crons.reduce((s, c) => s + parJour(c), 0);
      dit(n <= 1 && /workflow_dispatch:/.test(y), `A5 ${f} reste en garde : au plus UN passage par jour, et à la main (${n}/jour)`, crons);
      dit(/CRON_SECRET: \$\{\{ secrets\.CRON_SECRET \}\}/.test(y) && /Authorization: Bearer \$CRON_SECRET/.test(y), `A6 ${f} : même en-tête qu'avant (le secret de GitHub)`);
    }
    for (const [f, x] of Object.entries(ANCIENS)) dit(appelants.some((a) => a.f === f), `A7 ${f} existe encore et appelle la route (garde)`);
    const noms = taches.map((t) => t.nom);
    const nJumelles = Object.keys(ANCIENS).filter((f) => !RETIRES.has(f)).length;
    dit(noms.length === nJumelles + 1 && new Set(noms).size === noms.length && noms.every((n) => /^vrm-/.test(n)), `A8 ${nJumelles} jumelles + la purge de l'historique, noms uniques en « vrm- »`, noms);
    const purge = taches.find((t) => t.nom === 'vrm-purge-historique-cron');
    dit(!!purge && parJour(purge.cron) === 1 && /delete from cron\.job_run_details where end_time < now\(\) - interval '7 days'/.test(purge.cmd), 'A9 l’historique de pg_cron est purgé chaque nuit (7 jours gardés), rien d’autre');
    for (const t of taches) {
      const a = appelDe(t);
      if (!a) continue;
      dit(a.delai >= 5000 && a.delai <= 300000, `A10 ${t.nom} : délai ${a.delai} ms, sous les 300 s de la fonction Vercel`);
    }
    dit(/select cron\.unschedule\(jobname\) from cron\.job where jobname like 'vrm-%';/.test(code) && code.indexOf('cron.unschedule') < code.indexOf('cron.schedule('), 'A11 idempotente : les tâches « vrm- » sont retirées AVANT d’être replanifiées');
    const surv = lire(path.join(WF, 'surveillance.yml')) || '';
    const ns = [...surv.matchAll(/- cron:\s*'([^']+)'/g)].reduce((s, m) => s + parJour(m[1]), 0);
    dit(ns <= 24 && ns >= 1, `A12 la surveillance externe reste sur GitHub, au plus une fois par heure (${ns}/jour)`);
  });

  // ── B. AUCUN SECRET ─────────────────────────────────────────────────────────
  console.log('\n── B. aucun secret dans le dépôt');
  await essaie('B', async () => {
    const litteraux = [...code.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1]);
    const suspects = litteraux.filter((l) => /^[A-Za-z0-9+/=_.-]{24,}$/.test(l) && /[0-9]/.test(l) && /[A-Za-z]/.test(l));
    dit(!!sql && suspects.length === 0, 'B1 aucune chaîne de la forme d’une clé dans le code de la migration', suspects);
    dit(!!sql && !/eyJ[A-Za-z0-9_-]{10,}/.test(sql) && !/create_secret\s*\(/.test(code) && !/update_secret\s*\(/.test(code), 'B2 ni jeton JWT, ni secret créé par le fichier (le Vault se remplit à la main)');
    dit(/'Bearer ' \|\| cle\b/.test(code) && /from vault\.decrypted_secrets s where s\.name = 'vrm_cron_secret'/.test(code), 'B3 l’en-tête vient du Vault, au moment de l’appel (secret « vrm_cron_secret »)');
    dit(!!sql && /vault\.create_secret\(encode\(extensions\.gen_random_bytes\(32\), 'hex'\), 'vrm_cron_secret'/.test(sql) && /CRON_SECRET_PG_SHA256/.test(sql), 'B4 l’en-tête dit le geste : une clé tirée PAR la base (jamais vue), Vercel n’en garde que l’empreinte');
    let fuite = [];
    for (const f of fs.readdirSync(path.join(R, WF))) {
      const y = lire(path.join(WF, f));
      if (/Bearer [A-Za-z0-9]{16,}/.test(y) || /CRON_SECRET:\s*['"]?[A-Za-z0-9]{8,}/.test(y)) fuite.push(f);
    }
    dit(fuite.length === 0, 'B5 aucun workflow n’écrit le secret en clair', fuite);
  });

  // ── C. LA MIGRATION EXÉCUTÉE (PostgreSQL jetable, doublures de pg_cron, pg_net et du Vault) ────────────────
  console.log('\n── C. la migration exécutée sur un PostgreSQL jetable');
  await essaie('C', async () => {
    if (!sql) { dit(false, 'C0 la migration existe'); return; }
    const { demarrer } = require(path.join(__dirname, '_pg-jetable.cjs'));
    let pg;
    try { pg = demarrer('vrm-crons-'); } catch (e) { dit(false, 'C0 PostgreSQL jetable démarré', e.message); return; }
    const { Q, run } = pg;
    Q(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
-- Le pire cas de Supabase : des droits par défaut qui donnent EXECUTE sur toute nouvelle fonction aux rôles de l'API.
alter default privileges grant execute on functions to anon, authenticated, service_role;
create schema extensions;
create schema cron;
create table cron.job (jobid serial primary key, jobname text unique, schedule text, command text);
create table cron.job_run_details (runid serial, jobid int, end_time timestamptz);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$
  insert into cron.job(jobname, schedule, command) values (n, s, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid::bigint $$;
create function cron.unschedule(n text) returns boolean language sql as $$ with d as (delete from cron.job where jobname = n returning 1) select count(*) > 0 from d $$;
create schema net;
create table net.appels (id bigserial primary key, url text, headers jsonb, timeout_ms int);
create function net.http_get(url text, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds integer default 5000) returns bigint
  language sql as $$ insert into net.appels(url, headers, timeout_ms) values (url, headers, timeout_milliseconds) returning id $$;
create schema vault;
create table vault.decrypted_secrets (name text, decrypted_secret text);
`);
    // Les extensions réelles n'existent pas ici : la migration les saute (elle ne les crée que si le serveur les offre) et
    // les doublures ci-dessus tiennent leur place.
    const SQL = sql;
    dit(/create extension if not exists pg_cron with schema pg_catalog;/.test(code) && /create extension if not exists pg_net with schema extensions;/.test(code), 'C1 la migration installe pg_cron et pg_net (si absentes, et si le serveur les offre)');
    const a1 = run(SQL), a2 = run(SQL);
    dit(a1.ok && a2.ok, 'C2 la migration passe, et se rejoue sans erreur', (a1.err || a2.err).slice(0, 400));
    const jobs = Q("select count(*) from cron.job where jobname like 'vrm-%'");
    const nActives = Object.keys(ANCIENS).filter((f) => !RETIRES.has(f)).length;
    dit(jobs === String(nActives + 1), `C3 après deux collages : ${jobs} tâches « vrm- » (pas de doublon)`);
    dit(Q("select count(*) from cron.job where jobname = 'vrm-factures'") === '0', 'C3 (18 déc.) rejouer la migration ne recrée PAS « vrm-factures » (sa décision)');
    Q("insert into cron.job(jobname, schedule, command) values ('vrm-ancienne', '* * * * *', 'select 1'), ('autre-chose', '* * * * *', 'select 1')");
    run(SQL);
    dit(Q("select string_agg(jobname, ',') from cron.job where jobname in ('vrm-ancienne','autre-chose')") === 'autre-chose', 'C4 une tâche « vrm- » d’un collage précédent est retirée ; une tâche étrangère est laissée');
    // Le secret absent : la commande échoue, aucun appel ne part.
    const cmdColis = Q("select command from cron.job where jobname = 'vrm-colis'");
    const sans = run(cmdColis);
    dit(!sans.ok && /vrm_cron_secret absent du Vault/.test(sans.err) && Q('select count(*) from net.appels') === '0', 'C5 sans secret dans le Vault : la tâche échoue en le disant, AUCUN appel', sans.err.slice(0, 200));
    const SECRET = 'secret-de-banc-' + 'x'.repeat(24);
    Q(`insert into vault.decrypted_secrets values ('vrm_cron_secret', '${SECRET}')`);
    const cmds = Q("select string_agg(jobname || '|' || command, E'\\n' order by jobname) from cron.job where jobname like 'vrm-%' and jobname <> 'vrm-purge-historique-cron'").split('\n');
    for (const l of cmds) { const [nom, cmd] = l.split('|'); const r = run(cmd); if (!r.ok) dit(false, `C6 ${nom} s’exécute`, r.err.slice(0, 200)); }
    const appels = Q("select coalesce(json_agg(json_build_object('url', url, 'auth', headers->>'Authorization', 't', timeout_ms) order by id), '[]') from net.appels");
    const L = JSON.parse(appels);
    const attendus = Object.entries(ANCIENS).filter(([f]) => !RETIRES.has(f)).map(([, x]) => x).map((x) => { const t = taches.find((y) => y.nom === x.job); const a = t && appelDe(t); return a ? 'https://vrm.center' + a.chemin : null; });
    dit(L.length === attendus.length && L.every((x) => x.auth === 'Bearer ' + SECRET) && attendus.every((u) => L.some((x) => x.url === u)), `C6 chaque tâche appelle https://vrm.center + SON chemin, « Authorization: Bearer <secret du Vault> » (${L.length} appels)`, L.map((x) => x.url));
    dit(L.every((x) => x.t >= 5000 && x.t <= 300000), 'C7 le délai d’attente est borné (5 s – 300 s)', L.map((x) => x.t));
    dit(!Q("select string_agg(command, ' ') from cron.job").includes(SECRET), 'C8 le secret n’est écrit dans AUCUNE commande de cron.job (lu à chaque appel)');
    const avant = Q('select count(*) from net.appels');
    const etr = [run("select vrm_cron.appeler('/api/compte?mode=x', 5000)"), run("select vrm_cron.appeler('/api/ship-reminders?moment=colis&u=https://ailleurs.example', 5000)"), run("select vrm_cron.appeler('@ailleurs.example/api/ship-reminders?moment=colis', 5000)")];
    dit(etr.every((r) => !r.ok && /chemin refusé/.test(r.err)) && Q('select count(*) from net.appels') === avant, 'C9 un chemin qui n’est pas `/api/ship-reminders?…` est refusé, rien ne part', etr.map((r) => r.err.slice(0, 80)));
    const priv = ['anon', 'authenticated', 'service_role'].map((r) => Q(`select has_function_privilege('${r}', 'vrm_cron.appeler(text, integer)', 'EXECUTE')`) + Q(`select has_schema_privilege('${r}', 'vrm_cron', 'USAGE')`));
    dit(priv.every((p) => p === 'ff'), 'C10 ni anon, ni un vendeur connecté, ni la clé de service ne peuvent l’appeler', priv);
    const parAnon = run("set role anon; select vrm_cron.appeler('/api/ship-reminders?moment=colis', 5000);");
    dit(!parAnon.ok && /permission denied/i.test(parAnon.err), 'C10 anon qui l’appelle : refusé', parAnon.err.slice(0, 120));
    dit(Q("select prosecdef::text || (select string_agg(c, ',') from unnest(proconfig) c) from pg_proc where proname = 'appeler' and pronamespace = 'vrm_cron'::regnamespace") === 'truesearch_path=""', 'C11 security definer, search_path vide');
  });

  // ── D. LES FENÊTRES D'HEURE, ROUTE EXÉCUTÉE ────────────────────────────────
  console.log('\n── D. la route exécutée à une horloge simulée (fenêtres de Paris)');
  await essaie('D', async () => {
    process.env.CRON_SECRET = 'secret-banc-crons';
    process.env.SUPABASE_SERVICE_KEY = 'cle-service-banc';
    delete process.env.VRM_NOTIF_FENETRE;
    const A = '11111111-2222-4333-8444-555555555555';
    const ecrits = [], externes = [];
    const rep = (b, s = 200) => ({ ok: s >= 200 && s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), headers: { get: () => null } });
    global.fetch = async (url, opts = {}) => {
      const u = decodeURIComponent(String(url)), m = String(opts.method || 'GET').toUpperCase();
      if (!u.includes('/rest/v1/')) { externes.push(u); return rep({}, 404); }
      const q = u.split('/rest/v1/')[1];
      if (m !== 'GET' && m !== 'HEAD') { ecrits.push(q); return rep([], 201); }
      if (/^app_data\?select=owner&limit=1/.test(q)) return rep([{ owner: A }]);
      if (/id=eq\.main/.test(q) && /select=owner/.test(q) && !/owner=eq/.test(q)) return rep([{ owner: A }]);
      if (/id=eq\.push_prefs/.test(q)) return rep([{ data: {} }]);
      return rep([]);
    };
    const vraiNow = Date.now;
    const route = (await import('file://' + path.join(R, 'api', 'ship-reminders.js'))).default;
    // Un instant de Paris (heure locale) un mercredi d'hiver (UTC+1) : 9 déc. 2026.
    const paris = (h, mi) => Date.parse(`2026-12-09T${String(h - 1).padStart(2, '0')}:${String(mi).padStart(2, '0')}:00Z`);
    const appel = async (t, query) => {
      Date.now = () => t; process.env.VRM_NOTIF_HORLOGE = new Date(t).toISOString();
      try {
        const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; } };
        await route({ method: 'GET', headers: { authorization: 'Bearer secret-banc-crons' }, query }, res);
        return res;
      } finally { Date.now = vraiNow; delete process.env.VRM_NOTIF_HORLOGE; }
    };
    const bilanA = (r) => ((r.corps && r.corps.bilans) || []).find((b) => b && b.owner === A) || (r.corps && r.corps.bilans && r.corps.bilans[0]) || {};
    const soirDe = (r) => String(bilanA(r).soir || '');

    // Le soir, passage horaire (pg_cron `vrm-soir-heure`) : 23 h 45 ⇒ trop tard ; 9 h 13 (le passage mesuré à 08:13 UTC) ⇒ pas encore.
    let r = await appel(paris(23, 45), { moment: 'soir', passage: 'heure' });
    dit(r.code === 200 && /trop tard/.test(soirDe(r)), 'D1 résumé du soir à 23 h 45 (Paris) : refusé, « trop tard », rien envoyé', JSON.stringify({ code: r.code, soir: soirDe(r) }));
    r = await appel(paris(1, 10), { moment: 'soir', passage: 'heure' });
    dit(r.code === 200 && /pas encore/.test(soirDe(r)), 'D2 résumé du soir à 1 h 10 (Paris) : refusé (la nuit d’après)', JSON.stringify({ code: r.code, soir: soirDe(r) }));
    r = await appel(Date.parse('2026-12-09T08:13:00Z'), { moment: 'soir', passage: 'heure' });
    dit(r.code === 200 && /pas encore 20 h/.test(soirDe(r)), 'D3 résumé du soir à 08:13 UTC (9 h 13 à Paris, le retard mesuré) : refusé', JSON.stringify({ code: r.code, soir: soirDe(r) }));
    r = await appel(paris(20, 13), { moment: 'soir', passage: 'heure' });
    dit(r.code === 200 && soirDe(r) && !/pas encore|trop tard/.test(soirDe(r)), 'D4 témoin : à 20 h 13 (Paris) le résumé passe la garde de l’heure (la fausse base n’a rien à dire)', soirDe(r));
    console.log('     (20 h 13 : « ' + soirDe(r) + ' »)');
    // Le soir, relance (pg_cron `vrm-relances-soir`) : 22 h 37 ⇒ hors fenêtre, rien fait.
    r = await appel(paris(22, 37), { moment: 'soir', relance: '1' });
    dit(r.code === 200 && r.corps && r.corps.saute === 'hors-fenetre' && !r.corps.bilans, 'D5 relance du soir à 22 h 37 (Paris) : hors fenêtre, aucun vendeur visité', JSON.stringify(r.corps));
    // Le matin, relance (pg_cron `vrm-relances-matin`) : 20 h 16 (le passage mesuré à 19:16 UTC) ⇒ rien fait.
    r = await appel(Date.parse('2026-12-09T19:16:00Z'), { relance: '1' });
    dit(r.code === 200 && r.corps && r.corps.saute === 'hors-fenetre' && !r.corps.bilans, 'D6 relance du matin à 19:16 UTC (20 h 16 à Paris, le retard mesuré) : hors fenêtre, rien fait', JSON.stringify(r.corps));
    r = await appel(paris(4, 7), { relance: '1' });
    dit(r.code === 200 && r.corps && r.corps.saute === 'hors-fenetre', 'D7 relance du matin à 4 h 07 (Paris) : trop tôt, rien fait', JSON.stringify(r.corps));
    // Le réveil (pg_cron `vrm-reveil`) : heures calmes par défaut 22 h → 8 h ; à 20 h 19 (le passage mesuré à 19:19 UTC) ⇒ « pas l'heure ».
    r = await appel(Date.parse('2026-12-09T19:19:00Z'), { moment: 'reveil' });
    dit(r.code === 200 && bilanA(r).reveil === 'pas-l-heure', 'D8 réveil à 19:19 UTC (20 h 19 à Paris, le retard mesuré) : aucun récapitulatif, « pas l’heure »', JSON.stringify(bilanA(r)));
    r = await appel(paris(8, 37), { moment: 'reveil' });
    dit(r.code === 200 && bilanA(r).reveil && bilanA(r).reveil !== 'pas-l-heure', 'D9 témoin : à 8 h 37 (Paris) le réveil passe la garde de l’heure', JSON.stringify(bilanA(r)));
    const ailleurs = externes.filter((u) => !/^https:\/\/lgonxzrzjcqthjtbdpzo\.supabase\.co\//.test(u));
    dit(ailleurs.length === 0, 'D10 aucun appel hors de la fausse base (aucune notification réelle)', ailleurs.slice(0, 3));
  });

  // ── E. LES DEUX CLÉS DE LA ROUTE ────────────────────────────────────────────
  console.log('\n── E. la route accepte CRON_SECRET OU la clé de pg_cron (par son empreinte), jamais une clé vide');
  await essaie('E', async () => {
    const crypto = require('crypto');
    const M = await import('file://' + path.join(R, 'api', 'ship-reminders.js'));
    const f = M.cronAutorise;
    dit(typeof f === 'function', 'E0 `cronAutorise` est exportée par la route');
    if (typeof f !== 'function') return;
    const pg = 'cle-pg-de-banc-' + 'z'.repeat(30), emp = crypto.createHash('sha256').update(pg).digest('hex');
    const env = { CRON_SECRET: 'secret-vercel-banc', CRON_SECRET_PG_SHA256: emp };
    dit(f('Bearer secret-vercel-banc', env) === true && f('Bearer ' + pg, env) === true, 'E1 les deux clés ouvrent');
    dit(f('Bearer autre', env) === false && f(pg, env) === false && f('Bearer ' + emp, env) === false && f('Bearer secret-vercel-banc ', env) === false, 'E2 une autre clé, la clé sans « Bearer », l’empreinte elle-même : refusées');
    const vide = crypto.createHash('sha256').update('').digest('hex');
    dit(f('Bearer ', { CRON_SECRET_PG_SHA256: vide }) === false && f('', { CRON_SECRET_PG_SHA256: vide }) === false && f('Bearer ', { CRON_SECRET: '' , CRON_SECRET_PG_SHA256: emp }) === false, 'E3 une clé VIDE n’ouvre jamais (même si l’empreinte posée est celle du vide)');
    dit(f('Bearer x', {}) === null && f('Bearer x', { CRON_SECRET_PG_SHA256: 'pas-une-empreinte' }) === null && f('Bearer ' + pg, { CRON_SECRET_PG_SHA256: emp.toUpperCase() }) === true, 'E4 rien de configuré (ou empreinte mal formée) ⇒ « non configuré » (503) ; majuscules tolérées');
    // La route elle-même : 401 / 503 / passe, clé de pg_cron seule configurée.
    const appelR = async (auth, envR) => {
      const av = { a: process.env.CRON_SECRET, b: process.env.CRON_SECRET_PG_SHA256 };
      delete process.env.CRON_SECRET; delete process.env.CRON_SECRET_PG_SHA256; Object.assign(process.env, envR);
      try { const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; } }; await M.default({ method: 'GET', headers: { authorization: auth }, query: { moment: 'soir', relance: '1' } }, res); return res.code; }
      finally { if (av.a === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = av.a; if (av.b === undefined) delete process.env.CRON_SECRET_PG_SHA256; else process.env.CRON_SECRET_PG_SHA256 = av.b; }
    };
    const c1 = await appelR('Bearer ' + pg, { CRON_SECRET_PG_SHA256: emp }), c2 = await appelR('Bearer mauvaise', { CRON_SECRET_PG_SHA256: emp }), c3 = await appelR('Bearer ', { CRON_SECRET_PG_SHA256: vide }), c4 = await appelR('Bearer x', {});
    dit(c1 !== 401 && c1 !== 503 && c2 === 401 && c3 === 401 && c4 === 503, `E5 route exécutée : clé de pg_cron ⇒ passe (${c1}) ; mauvaise ⇒ 401 (${c2}) ; vide ⇒ 401 (${c3}) ; rien de configuré ⇒ 503 (${c4})`);
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-crons-supabase : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
