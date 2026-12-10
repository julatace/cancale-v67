// ════════════════════════════════════════════════════════════════════════════
//  audit-jetons-ebay-sql — la migration 058 exécutée sur un PostgreSQL JETABLE
//  (10 déc. 2026, lot securite-milliers ; faille H2 de
//  docs/passation/2026-12-10-securite-milliers.md). Jamais la production.
//
//  Deux vendeurs inventés (A, B). Chacun a ses lignes `ebay_tokens` (jeton
//  inventé) et des lignes ordinaires. On vérifie, AU NOM de chaque rôle :
//   · avant la 058 : A lit SON `ebay_tokens` (le défaut, constaté : le banc sert
//     bien la forme de la prod) ;
//   · après : A et anon ne voient plus AUCUNE ligne `ebay_tokens*`, ni par l'id
//     exact, ni par préfixe, ni par un balayage ; une mise à jour ne les touche
//     pas ; ses autres lignes restent lisibles et modifiables ;
//   · la clé de service (`service_role`, BYPASSRLS) lit toujours les jetons ;
//   · le cloisonnement A/B reste entier ; la migration se rejoue.
//
//  Mutation : MIGRATION=<fichier> remplace la 058 (ex. un fichier vide ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { demarrer, schemaProd, RACINE } = require('./_pg-jetable.cjs');

const FICHIER = process.env.MIGRATION || path.join(RACINE, 'supabase', 'migrations', '058-jetons-ebay-serveur.sql');
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
let ok = 0, ko = 0;
const dit = (c, n) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${n}`); };
const comme = (u) => `set role authenticated; set "request.jwt.claim.sub" = '${u}';`;

let pg;
try {
  pg = demarrer('vrm-jetons-ebay-');
} catch (e) { console.error(String(e.message || e)); process.exit(1); }
const { Q, run } = pg;
try {
  schemaProd(Q);
  grantServiceSansProblemes();
  for (const [u, nom] of [[A, 'A'], [B, 'B']]) {
    Q(`insert into public.app_data (owner, id, data) values
      ('${u}', 'main', '{"vendeur":"${nom}"}'),
      ('${u}', 'ebay_comptes', '{"comptes":[{"pseudo":"invente-${nom}"}]}'),
      ('${u}', 'ebay_tokens', '{"refresh_token":"v^1.1#JETON-INVENTE-${nom}"}'),
      ('${u}', 'ebay_tokens_acces', '{"access":"v^1.1#ACCES-INVENTE-${nom}"}'),
      ('${u}', 'ebay_tokens_9f86d081884c7d65', '{"refresh_token":"v^1.1#SECOND-COMPTE-${nom}"}');`);
  }

  // ── Avant : le défaut existe bien sur la forme servie (sinon le banc mesure une fiction).
  const avant = Q(comme(A) + `select count(*) from public.app_data where id = 'ebay_tokens'`);
  if (avant !== '1') { console.error('Banc mal servi : A ne lit pas son ebay_tokens AVANT la migration (' + avant + ').'); process.exit(1); }
  console.log('ℹ️  avant la 058 : le vendeur A lit son propre refresh_token eBay (défaut reproduit)');

  // ── La migration, deux fois (rejouable).
  const sql = fs.readFileSync(FICHIER, 'utf8');
  const r1 = run(sql), r2 = run(sql);
  dit(r1.ok && r2.ok, 'migration 058 applicable deux fois' + (r1.ok && r2.ok ? '' : ' — ' + (r1.err || r2.err).slice(0, 200)));

  for (const [u, v, nom] of [[A, B, 'A'], [B, A, 'B']]) {
    const p = comme(u);
    dit(Q(p + `select count(*) from public.app_data where id = 'ebay_tokens'`) === '0', `${nom} : son ebay_tokens (refresh_token) n'est plus lisible par l'id exact`);
    dit(Q(p + `select count(*) from public.app_data where id like 'ebay_tokens%'`) === '0', `${nom} : aucune ligne ebay_tokens* par préfixe`);
    dit(!/JETON-INVENTE|ACCES-INVENTE|SECOND-COMPTE/.test(Q(p + `select coalesce(string_agg(data::text, ' '), '') from public.app_data`)), `${nom} : un balayage complet ne rend aucun jeton`);
    dit(Q(p + `select count(*) from public.app_data where id in ('main', 'ebay_comptes')`) === '2', `${nom} : ses autres lignes (main, ebay_comptes) restent lisibles`);
    dit(Q(p + `with x as (update public.app_data set data = '{}' where id like 'ebay_tokens%' returning 1) select count(*) from x`) === '0', `${nom} : une mise à jour du navigateur ne touche aucun jeton`);
    dit(Q(p + `with x as (delete from public.app_data where id like 'ebay_tokens%' returning 1) select count(*) from x`) === '0', `${nom} : une suppression du navigateur ne touche aucun jeton`);
    dit(run(p + `update public.app_data set data = '{"ok":true}' where id = 'main';`).ok && Q(p + `select data->>'ok' from public.app_data where id = 'main'`) === 'true', `${nom} : il modifie toujours ses propres lignes`);
    dit(Q(p + `select count(*) from public.app_data where owner = '${v}'`) === '0', `${nom} : toujours aucune ligne de l'autre vendeur`);
  }
  dit(Q(`set role anon; select count(*) from public.app_data where id like 'ebay_tokens%'`) === '0', 'anon : aucun jeton');
  dit(Q(`set role service_role; select count(*) from public.app_data where id like 'ebay_tokens%'`) === '6', 'clé de service : lit toujours les 6 lignes de jetons (routes serveur inchangées)');
  dit(Q(`set role service_role; select data->>'refresh_token' from public.app_data where owner = '${A}' and id = 'ebay_tokens'`) === 'v^1.1#JETON-INVENTE-A', 'clé de service : le jeton de A est intact');
} catch (e) {
  ko++;
  console.log('❌ exception : ' + String(e.message || e).slice(0, 400));
}
console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);

// `service_role` (BYPASSRLS) doit pouvoir lire comme sur Supabase.
function grantServiceSansProblemes() {
  Q(`grant usage on schema public to anon, authenticated, service_role; grant select on public.app_data to anon;`);
}
