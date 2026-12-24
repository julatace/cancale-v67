// ════════════════════════════════════════════════════════════════════════════
//  audit-extension-vue-sql — la preuve SERVEUR « l'extension a déjà écrit pour ce compte » (migration 077, 24 déc. 2026,
//  revue sécurité). Exécutée sur un PostgreSQL JETABLE (scripts/_pg-jetable.cjs), jamais la production.
//
//  Pourquoi : la prolongation d'un essai (`prolonger-essai`, api/_lib/montee-offre.js) n'est permise que si l'extension n'a
//  encore rien lu. Une ligne `harvest_*` absente ne le prouve pas : le client peut effacer SES lignes (RLS). La 077 pose
//  donc l'owner dans `extension_vue` (table du serveur seul) à la 1re ligne `harvest_*` / `ext_appareil_*`, par un
//  déclencheur, avec un rattrapage des comptes déjà lus.
//  Vérifié, au nom de chaque rôle :
//   · une ligne harvest_* écrite par le client ⇒ son owner est dans extension_vue ; un autre compte non ;
//   · le client EFFACE ses harvest_* ⇒ extension_vue garde son owner ;
//   · ni authenticated ni anon ne lisent, n'écrivent ni n'effacent extension_vue ; service_role la lit ;
//   · une ligne ordinaire (main) ne marque rien ; les comptes déjà lus avant la 077 sont rattrapés ; rejouable.
//  Mutation : MIGRATION=<fichier> remplace la 077 (le fichier d'avant ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { demarrer, schemaProd, RACINE } = require('./_pg-jetable.cjs');

const FICHIER = process.env.MIGRATION || path.join(RACINE, 'supabase', 'migrations', '077-essai-prolonge.sql');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', ANCIEN = '33333333-3333-4333-8333-333333333333';
let ok = 0, ko = 0;
const dit = (c, n, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${n}${!c && d ? ' — ' + d : ''}`); };
const comme = (u) => `set role authenticated; set "request.jwt.claim.sub" = '${u}';`;

let pg;
try { pg = demarrer('vrm-ext-vue-'); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
const { Q, run } = pg;
try {
  schemaProd(Q);
  // Ce que la 077 remplace sans le définir ici (vrm_acces_pour s'appuie sur des fonctions de la prod) : corps non vérifiés.
  Q(`create table public.essais_sans_carte (owner uuid, debut timestamptz, fin timestamptz, plan text);
     create table public.abonnements (owner uuid, statut text, plan text, impaye_depuis timestamptz);
     create table public.vrm_reglages (cle text, valeur text);`);
  // Un compte déjà lu AVANT la 077 (rattrapage).
  Q(`insert into public.app_data (owner, id, data) values ('${ANCIEN}', 'harvest_7_listings', '{}'), ('${ANCIEN}', 'main', '{}');`);
  const sql = 'set check_function_bodies = off;\n' + fs.readFileSync(FICHIER, 'utf8');
  const r1 = run(sql), r2 = run(sql);
  dit(r1.ok && r2.ok, 'migration 077 applicable deux fois', (r1.err || r2.err).slice(0, 300));
  const vue = (u) => run(`select count(*) from public.extension_vue where owner = '${u}'`).out;
  dit(vue(ANCIEN) === '1', 'rattrapage : un compte déjà lu avant la 077 est dans extension_vue', vue(ANCIEN));
  Q(comme(B) + `insert into public.app_data (owner, id, data) values ('${B}', 'main', '{}');`);
  dit(vue(B) === '0', 'une ligne ordinaire (main) ne marque rien', vue(B));
  Q(comme(A) + `insert into public.app_data (owner, id, data) values ('${A}', 'harvest_9_orders_sold', '{"x":1}');`);
  dit(vue(A) === '1' && vue(B) === '0', 'la 1re ligne harvest_* du client ⇒ son owner est dans extension_vue (pas celui d’un autre)', `${vue(A)} ${vue(B)}`);
  Q(comme(B) + `insert into public.app_data (owner, id, data) values ('${B}', 'ext_appareil_abc', '{}');`);
  dit(vue(B) === '1', 'une ligne ext_appareil_* marque aussi', vue(B));
  Q(comme(A) + `delete from public.app_data where owner = '${A}' and id like 'harvest_%';`);
  dit(run(`select count(*) from public.app_data where owner = '${A}' and id like 'harvest_%'`).out === '0' && vue(A) === '1', 'le client EFFACE ses harvest_* : extension_vue garde la preuve', vue(A));
  for (const role of ['authenticated', 'anon']) {
    const p = role === 'authenticated' ? comme(A) : 'set role anon;';
    dit(!run(p + `select count(*) from public.extension_vue`).ok, `${role} ne lit pas extension_vue`);
    dit(!run(p + `delete from public.extension_vue where owner = '${A}'`).ok && vue(A) === '1', `${role} n’efface pas extension_vue`);
    dit(!run(p + `insert into public.extension_vue (owner) values ('${B}')`).ok || role === 'anon', `${role} n’écrit pas extension_vue`);
  }
  dit(run(`set role service_role; select count(*) from public.extension_vue`).ok, 'service_role lit extension_vue');
} catch (e) { dit(false, 'banc', String(e.message || e).slice(0, 400)); }
console.log(`\n${ko ? '❌' : '✅'} audit-extension-vue-sql : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
