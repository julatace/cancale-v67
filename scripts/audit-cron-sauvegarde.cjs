#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — l'export quotidien planifié dans la base (migration 077, 24 déc. 2026) et, pour TOUTE migration,
// « chaque tâche pg_cron appelle une route qui EXISTE » (docs/passation/2026-12-24-sauvegarde-crons.md).
// Pourquoi : api/ship-reminders.js lance le passage du MATIN (rappels à tous les vendeurs) pour une valeur
// de `moment` qu'il ne connaît pas. Une tâche pg_cron vers un `moment` absent de la route enverrait donc les
// rappels du matin toutes les N minutes.
//   node scripts/audit-cron-sauvegarde.cjs            → vert / rouge
//   node scripts/audit-cron-sauvegarde.cjs --prouve   → chaque règle affaiblie doit rendre rouge
// ⚠️ Il lit les fichiers du dépôt : pour la PRODUCTION, vérifier aussi que la route est déployée (main).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.resolve(__dirname, '..');
const DOSSIER = 'supabase/migrations';
const ROUTE = 'api/ship-reminders.js';
const M077 = `${DOSSIER}/077-sauvegarde-cron.sql`;

function lireTout() {
  const f = {};
  for (const n of fs.readdirSync(path.join(R, DOSSIER))) if (n.endsWith('.sql')) f[`${DOSSIER}/${n}`] = fs.readFileSync(path.join(R, DOSSIER, n), 'utf8');
  f[ROUTE] = fs.readFileSync(path.join(R, ROUTE), 'utf8');
  return f;
}
const sansCommentairesSql = (t) => t.split('\n').map((l) => l.replace(/--.*$/, '')).join('\n');
const sansCommentairesJs = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/^\s*\/\/.*$/, '')).join('\n');

function verifier(f) {
  const echecs = [];
  const ok = (c, m) => { if (!c) echecs.push(m); };
  const route = sansCommentairesJs(f[ROUTE] || '');
  const momentsConnus = new Set([...route.matchAll(/moment\s*===\s*'([a-z0-9]+)'/g)].map((m) => m[1]));
  // A. Toute tâche pg_cron de toute migration : un chemin dont le `moment` est connu de la route.
  for (const [nom, texte] of Object.entries(f)) {
    if (!nom.endsWith('.sql')) continue;
    for (const m of sansCommentairesSql(texte).matchAll(/vrm_cron\.appeler\('([^']*)',\s*(\d+)\)/g)) {
      const chemin = m[1], delai = Number(m[2]);
      if (!/^\/api\/ship-reminders\?/.test(chemin)) continue;   // refusé par vrm_cron.appeler de toute façon
      const q = new URLSearchParams(chemin.split('?')[1]);
      const mo = q.get('moment');
      if (mo === null) ok(q.get('relance') === '1', `A ${nom} : ${chemin} sans moment ⇒ passage du MATIN (seul « relance=1 » est voulu)`);
      else ok(momentsConnus.has(mo), `A ${nom} : moment « ${mo} » inconnu de ${ROUTE} ⇒ passage du MATIN à chaque tâche`);
      ok(delai >= 5000 && delai <= 300000, `A ${nom} : délai ${delai} hors 5 000–300 000 ms`);
    }
  }
  // B. La 077 elle-même.
  const t = f[M077];
  ok(!!t, `B ${M077} absente`);
  if (t) {
    const c = sansCommentairesSql(t);
    const planifs = [...c.matchAll(/cron\.schedule\('([^']+)',\s*'([^']+)',\s*\$\$(.*?)\$\$\)/g)];
    ok(planifs.length === 1 && planifs[0][1] === 'vrm-sauvegarde', 'B une seule tâche planifiée, « vrm-sauvegarde »');
    if (planifs[0]) {
      ok(planifs[0][3] === "select vrm_cron.appeler('/api/ship-reminders?moment=sauvegarde', 300000)", 'B la tâche appelle /api/ship-reminders?moment=sauvegarde par vrm_cron.appeler (300 s)');
      const [mi, h] = planifs[0][2].split(/\s+/);
      ok(mi === '29' && h === '1,2', `B heures 01:29 et 02:29 UTC (lu : ${planifs[0][2]})`);
    }
    ok(/to_regprocedure\('vrm_cron\.appeler\(text, integer\)'\) is null/.test(c) && /raise exception/.test(c), 'B sans la 061, rien n’est planifié (arrêt dit)');
    ok(/cron\.unschedule\(jobname\) from cron\.job where jobname = 'vrm-sauvegarde'/.test(c), 'B idempotent : la seule tâche « vrm-sauvegarde » est retirée avant');
    ok(!/\b(delete|update|insert|drop|truncate|alter)\b/i.test(c.replace(/cron\.(un)?schedule/g, '')), 'B aucune écriture de données ni changement de structure');
    ok(!/vault\.create_secret|Bearer\s+[0-9a-f]{16,}/i.test(t), 'B aucun secret dans le fichier');
  }
  return echecs;
}

function mutations(f) {
  const remp = (nom, a, b) => { const g = { ...f }; if (g[nom] === undefined || !g[nom].includes(a)) return null; g[nom] = g[nom].split(a).join(b); return g; };
  return {
    '077 absente': (() => { const g = { ...f }; delete g[M077]; return g; })(),
    'moment mal écrit dans la 077': remp(M077, "moment=sauvegarde', 300000", "moment=sauvegard', 300000"),
    'route sans le chemin sauvegarde': remp(ROUTE, "moment === 'sauvegarde'", "moment === 'sauvegard_'"),
    'chemin sans moment (passage du matin)': remp(M077, "'/api/ship-reminders?moment=sauvegarde', 300000", "'/api/ship-reminders?sauvegarde=1', 300000"),
    'heure changée': remp(M077, "'29 1,2 * * *'", "'23 2 * * *'"),
    'garde de la 061 retirée': remp(M077, "raise exception '077", "raise notice '077"),
    'délai au-delà de la fonction Vercel': remp(M077, "moment=sauvegarde', 300000", "moment=sauvegarde', 900000"),
    'une suppression glissée': remp(M077, "select cron.unschedule(jobname) from cron.job where jobname = 'vrm-sauvegarde';", "select cron.unschedule(jobname) from cron.job where jobname = 'vrm-sauvegarde';\ndelete from cron.job_run_details;"),
  };
}

const f = lireTout();
const echecs = verifier(f);
if (process.argv.includes('--prouve')) {
  let mauvais = 0;
  for (const [nom, g] of Object.entries(mutations(f))) {
    if (!g) { console.log(`✗ mutation « ${nom} » : texte introuvable (l'audit ne la joue pas)`); mauvais++; continue; }
    const e = verifier(g);
    console.log(`${e.length ? '✓' : '✗'} mutation « ${nom} » ⇒ ${e.length ? 'rouge : ' + e[0] : 'VERT (l’audit ne la voit pas)'}`);
    if (!e.length) mauvais++;
  }
  if (echecs.length) { console.log('✗ le dépôt lui-même est rouge :\n  ' + echecs.join('\n  ')); process.exit(1); }
  process.exit(mauvais ? 1 : 0);
}
if (echecs.length) { console.log('✗ audit-cron-sauvegarde :\n  ' + echecs.join('\n  ')); process.exit(1); }
console.log('✓ audit-cron-sauvegarde : chaque tâche pg_cron des migrations appelle un moment connu de la route ; la 077 planifie l’export à 01:29 et 02:29 UTC');
