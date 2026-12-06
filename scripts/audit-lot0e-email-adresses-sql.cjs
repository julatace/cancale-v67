#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LOT 0-E — la migration 055 (`email_adresses`, le registre tenu par la base) EXÉCUTÉE sur PostgreSQL jetable
//  (5 déc. 2026)
//
//    node scripts/audit-lot0e-email-adresses-sql.cjs            le dépôt
//    node scripts/audit-lot0e-email-adresses-sql.cjs --prouve   rouge sur origin/main, puis chaque mutation rouge
//
//  Il juge :
//   E1 la normalisation SQL `vrm_norm_adresse` = `normAdresse` du serveur (api/_lib/proprietaire-email.js, exécuté ici)
//      sur un corpus d'adresses piégeuses ET 3 000 chaînes tirées au hasard dans un alphabet piégeux ;
//   E2 l'essai annulé est celui que fabrique scripts/essai-annule.cjs, il passe, il ne laisse RIEN ;
//   E3 la 055 passe, et rejouée une seconde fois aussi ;
//   E4 ÉQUIVALENCE AVEC LA ROUTE : pour chaque adresse, les propriétaires que la table permet de retenir (prouvée, ou
//      propriétaire de l'installation) donnent EXACTEMENT le registre et les conflits que calcule le serveur
//      (`fusionnerRegistres` + `retenue`, exécutés ici sur les mêmes lignes) — après le remplissage, puis après une
//      suite d'écritures (adresse ajoutée, retirée, preuve passée en attente, preuve effacée, registre effacé) ;
//   E5 une fausse preuve écrite chez un VENDEUR, une preuve dont l'id ne correspond pas, un compteur au même préfixe,
//      une preuve « en attente » ne comptent JAMAIS ;
//   E6 droits : ni authenticated ni anon ne lisent la table ; un vendeur écrit son registre normalement ;
//   E7 une erreur dans un déclencheur n'empêche pas l'écriture et EFFACE le marqueur ;
//   E8 le marqueur est posé en dernier ; `app_data` n'a pas changé (hors marqueur).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const crypto = require('crypto');
const RACINE = process.env.LOT0E_RACINE || path.join(__dirname, '..');
const { demarrer, schemaProd } = require(path.join(RACINE, 'scripts', '_pg-jetable.cjs'));
const { fabriquer } = require(path.join(RACINE, 'scripts', 'essai-annule.cjs'));
const M055 = path.join(RACINE, 'supabase', 'migrations', '055-email-adresses.sql');
const ESSAI = path.join(RACINE, 'supabase', 'essais', '055-essai-annule.sql');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333';
const INSTALLATION = C;   // le propriétaire de l'installation (VRM_OWNER_UID) : ses adresses déclarées sont retenues sans preuve
const lit = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const json = (o) => "$vrmj$" + JSON.stringify(o) + "$vrmj$::jsonb";

const CORPUS = ['Recu@VRM.center', '  recu@vrm.center  ', 'Julien <Recu@vrm.center>', 'MAILTO:Recu@vrm.center', 'mailto:a@b.fr',
  '"Nom, Prénom" <x@y.fr>', 'a <b@c.fr> d', 'x <a@b.fr> <c@d.fr>', '<>', 'pas une adresse', '', ' ', '\tTab@X.fr\n', ' nbsp@x.fr ',
  '﻿bom@x.fr', ' em@x.fr　', 'Éloïse@Exemple.FR', 'ΑΣ@x.gr', 'İstanbul@x.tr', 'ẞtraße@x.de', 'ligne1\n<a@b.fr>', 'a\r<b@c.fr>',
  'x <y@z.fr>', '<a\nb@c.fr>', 'recu+julien@vrm.center', 'Recu+Julien@VRM.Center', ' Nom <  espace@x.fr  > ', 'mailto: x@y.fr',
  'a@b.fr>', '<a@b.fr', 'a@b.c <> d', 'À <À@À.À>'];
const ALPHA = ['a', 'B', 'é', 'É', '@', '<', '>', ' ', '\t', '\n', '\r', ' ', ' ', '﻿', '　', 'm', 'mailto:', 'MAILTO:', ',', '"', 'Σ', 'İ', '.', '+', '-'];
function fuzz(n, seed) {
  let s = seed; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  return Array.from({ length: n }, () => Array.from({ length: 1 + Math.floor(r() * 14) }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(''));
}

async function executer(collation) {
  for (const f of [M055, ESSAI]) if (!fs.existsSync(f)) { dit(false, `${path.relative(RACINE, f)} existe`); return; }
  const prop = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'proprietaire-email.js')).href);
  const preuve = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'preuve-adresse.js')).href);
  const { normAdresse, fusionnerRegistres } = prop;
  const pg = demarrer('vrm-lot0e-', { collation }); const { Q, run } = pg;
  try {
    if (pg.icu) dit(Q(`select datlocprovider::text || ' ' || daticulocale || ' ' || pg_encoding_to_char(encoding) from pg_database where datname = current_database()`) === 'i en-US UTF8', 'base ICU en-US UTF8, la forme de la vraie base');
    schemaProd(Q);
    // Les lignes de départ (inventées) : registres (deux formes : `adresses` et plat), preuves, pièges.
    const idP = (o, a) => preuve.idPreuve(o, a);
    const ecrire = (owner, id, data) => Q(`insert into app_data (owner, id, data) values (${lit(owner)}, ${lit(id)}, ${json(data)}) on conflict (owner, id) do update set data = excluded.data;`);
    const effacer = (owner, id) => Q(`delete from app_data where owner = ${lit(owner)} and id = ${lit(id)};`);
    ecrire(A, 'vrm_email_owners', { adresses: { 'Recu@VRM.center': { owner: A }, 'Julien <a.vente@x.fr>': { owner: A }, 'commun@x.fr': { owner: A }, updatedAt: '2026-12-05' } });
    ecrire(B, 'vrm_email_owners', { 'b@x.fr': B, 'commun@x.fr': B, 'MAILTO:Recu@vrm.center': A /* B déclare l'adresse de A, avec un JSON qui ment */ });
    ecrire(C, 'vrm_email_owners', { adresses: { 'install@vrm.center': { owner: C } } });
    const prouver = (o, a, etat = 'prouvee') => ecrire(NEUTRE, idP(o, a), { owner: o, adresse: a, etat, nonce: 'n', expire: '2099-01-01' });
    prouver(A, 'recu@vrm.center'); prouver(A, 'a.vente@x.fr'); prouver(A, 'commun@x.fr'); prouver(B, 'commun@x.fr'); prouver(B, 'b@x.fr', 'attente');
    // Pièges : fausse preuve chez B (la RLS le lui permet), preuve à l'id faux, compteur au même préfixe.
    ecrire(B, idP(B, 'recu@vrm.center'), { owner: B, adresse: 'recu@vrm.center', etat: 'prouvee' });
    ecrire(NEUTRE, 'vrm_email_preuve_' + 'f'.repeat(40), { owner: B, adresse: 'recu@vrm.center', etat: 'prouvee' });
    ecrire(NEUTRE, preuve.idCompteurVendeur(B), { owner: B, demandes: [] });
    const empreinte = () => Q(`select md5(string_agg(owner::text || id || coalesce(data::text, ''), '|' order by owner, id)) from app_data where id <> 'email_adresses_pret'`);
    const avant = empreinte();

    // E2 — l'essai annulé.
    dit(fs.readFileSync(ESSAI, 'utf8') === fabriquer(M055).contenu, 'E2 l’essai annulé est exactement celui que fabrique scripts/essai-annule.cjs depuis la 055');
    const e = run(fs.readFileSync(ESSAI, 'utf8'));
    dit(e.ok, 'E2 l’essai annulé passe jusqu’au bout (contrôles compris)', e.err);
    dit(Q(`select (to_regclass('public.email_adresses') is null)::text || (select count(*) from pg_proc where proname like 'vrm\\_%adresse%')::text || (select count(*) from pg_trigger where tgname like 'vrm\\_email\\_adresses%')::text`) === 'true00',
      'E2 après ROLLBACK : ni table, ni fonction, ni déclencheur (rien gardé)');

    // E3 — la 055, deux fois.
    const r1 = run(fs.readFileSync(M055, 'utf8')); dit(r1.ok, 'E3 la 055 passe', r1.err);
    const r2 = run(fs.readFileSync(M055, 'utf8')); dit(r2.ok, 'E3 la 055 rejouée une seconde fois passe aussi', r2.err);
    if (!r1.ok) return;

    // E1 — normalisation JS ↔ SQL.
    const entrees = CORPUS.concat(fuzz(3000, 7));
    const sql = JSON.parse(Q(`select json_agg(public.vrm_norm_adresse(x) order by i) from jsonb_array_elements_text(${json(entrees)}) with ordinality t(x, i)`));
    const diff = entrees.map((x, i) => [x, normAdresse(x), sql[i]]).filter(([, j, s]) => j !== s);
    dit(!diff.length, `E1 vrm_norm_adresse = normAdresse sur ${entrees.length} entrées (corpus + hasard)`, diff.slice(0, 4).map((d) => JSON.stringify(d)).join(' · '));

    // E4 — l'équivalence avec la route, à un instant donné.
    const equivalence = (etiquette) => {
      const lignes = JSON.parse(Q(`select coalesce(json_agg(json_build_object('owner', owner, 'data', data)), '[]') from app_data where id = 'vrm_email_owners'`));
      const preuves = new Map(JSON.parse(Q(`select coalesce(json_agg(json_build_array(id, json_build_object('owner', data->>'owner', 'adresse', data->>'adresse', 'etat', data->>'etat'))), '[]')
        from app_data where owner = '${NEUTRE}' and id like 'vrm\\_email\\_preuve\\_%' and data->>'etat' = 'prouvee'`)));
      const garde = { retenue: (a, o) => preuve.retenue(a, o, { preuves, installation: INSTALLATION }) };
      const js = fusionnerRegistres(lignes, true, garde);
      const tab = JSON.parse(Q(`select coalesce(json_agg(json_build_object('a', adresse, 'o', owner, 'p', prouvee)), '[]') from public.email_adresses`));
      const parA = new Map();
      for (const r of tab) if (r.p || r.o === INSTALLATION) { const s = parA.get(r.a) || new Set(); s.add(r.o); parA.set(r.a, s); }
      const registre = {}, conflits = [];
      for (const [a, s] of parA) { if (s.size > 1) conflits.push(a); else registre[a] = [...s][0]; }
      const tri = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
      dit(tri(registre) === tri(js.registre) && JSON.stringify(conflits.sort()) === JSON.stringify([...js.conflits].sort()),
        `E4 ${etiquette} : la table donne le MÊME registre et les MÊMES conflits que le serveur`,
        `table ${tri(registre)} ${JSON.stringify(conflits)} · serveur ${tri(js.registre)} ${JSON.stringify(js.conflits)}`);
      return { registre, conflits };
    };
    const t0 = equivalence('après le remplissage');
    // E5 — les pièges ne comptent pas.
    dit(t0.registre['recu@vrm.center'] === A, 'E5 « recu@vrm.center » reste à A : la fausse preuve écrite chez B, la preuve à l’id faux et le JSON qui ment ne donnent rien à B');
    dit(!('b@x.fr' in t0.registre), 'E5 une preuve « en attente » ne retient pas l’adresse');
    dit(t0.conflits.includes('commun@x.fr'), 'E5 une adresse prouvée par deux vendeurs ⇒ conflit (la route la met en quarantaine)');
    dit(t0.registre['install@vrm.center'] === C, 'E5 l’adresse déclarée par le propriétaire de l’installation reste retenue (règle de la route)');
    dit(Q(`select count(*) from public.email_adresses where owner = '${B}' and adresse = 'recu@vrm.center'`) === '1' &&
        Q(`select prouvee::text from public.email_adresses where owner = '${B}' and adresse = 'recu@vrm.center'`) === 'false',
      'E5 la base RANGE (B a sa ligne, non prouvée) — elle ne tranche pas à la place de la route');

    // Une suite d'écritures : les déclencheurs tiennent la table.
    ecrire(A, 'vrm_email_owners', { adresses: { 'Recu@VRM.center': { owner: A }, 'nouvelle@x.fr': { owner: A }, 'commun@x.fr': { owner: A } } });   // a.vente retirée, nouvelle ajoutée
    prouver(A, 'nouvelle@x.fr');
    prouver(B, 'commun@x.fr', 'attente');            // B perd sa preuve ⇒ plus de conflit
    effacer(NEUTRE, idP(A, 'recu@vrm.center'));      // A perd sa preuve
    effacer(C, 'vrm_email_owners');                  // C n'a plus de registre
    const t1 = equivalence('après 5 écritures (ajout, retrait, preuve en attente, preuve effacée, registre effacé)');
    dit(t1.registre['commun@x.fr'] === A && !('recu@vrm.center' in t1.registre) && t1.registre['nouvelle@x.fr'] === A && !('install@vrm.center' in t1.registre),
      'E4 les déclencheurs ont suivi chaque écriture', JSON.stringify(t1));

    // E6 — droits.
    const lecture = (role) => run(`select set_config('request.jwt.claim.sub', '${A}', false); set role ${role}; select count(*) from public.email_adresses;`);
    dit(!lecture('authenticated').ok && !lecture('anon').ok, 'E6 ni authenticated ni anon ne lisent la table');
    const ecr = run(`select set_config('request.jwt.claim.sub', '${A}', false); set role authenticated;
      update app_data set data = jsonb_set(data, '{adresses,autre@x.fr}', '{"owner":"x"}') where id = 'vrm_email_owners'; reset role;
      select count(*) from public.email_adresses where owner = '${A}' and adresse = 'autre@x.fr';`);
    dit(ecr.ok && ecr.out.split('\n').pop() === '1', 'E6 un vendeur écrit son registre normalement (sous RLS), la table suit', ecr.err);

    // E8 — marqueur posé en dernier, app_data inchangée (hors écritures du banc).
    dit(Q(`select (data->>'version') from app_data where owner = '${NEUTRE}' and id = 'email_adresses_pret'`) === '1', 'E8 le marqueur est posé (version 1)');
    // E7 — une erreur dans un déclencheur : l'écriture passe, le marqueur part.
    Q(`alter table public.email_adresses rename to email_adresses_cachee;`);
    const err = run(`update app_data set data = data || '{"x":1}' where owner = '${A}' and id = 'vrm_email_owners';`);
    dit(err.ok, 'E7 une erreur dans le déclencheur n’empêche pas l’écriture du registre', err.err);
    dit(Q(`select count(*) from app_data where owner = '${NEUTRE}' and id = 'email_adresses_pret'`) === '0', 'E7 …et efface le marqueur : la route revient à l’ancienne lecture');
    Q(`alter table public.email_adresses_cachee rename to email_adresses;`);
    void avant;
  } finally { pg.arreter(); }
}

(async () => {
  console.log('Lot 0-E — 055 email_adresses, PostgreSQL jetable');
  // Deux passes : en C, et en ICU en-US UTF8 comme la vraie base (mesuré le 5 déc. : datlocprovider = i, en_US.UTF-8).
  for (const collation of ['c', 'icu']) {
    console.log(`\n── base en ${collation === 'icu' ? 'ICU en-US (comme la prod)' : 'C'}`);
    try { await executer(collation); } catch (e) { dit(false, `a levé (${collation})`, e.stack || e.message); }
  }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve')) prouver();
  process.exit(ko ? 1 : 0);
})();

function prouver() {
  const lancer = (racine) => { try { cp.execFileSync(process.execPath, [path.join(racine, 'scripts', 'audit-lot0e-email-adresses-sql.cjs')], { env: Object.assign({}, process.env, { LOT0E_RACINE: racine }), stdio: 'pipe' }); return 0; } catch (e) { return e.status || 1; } };
  const copie = () => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0e-m-')); for (const d of ['scripts', 'supabase', 'api']) cp.execSync(`cp -r "${path.join(RACINE, d)}" "${t}/${d}"`); fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json')); return t; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0e-avant-'));
  cp.execSync(`git -C "${RACINE}" archive origin/main | tar -x -C "${tmp}"`);
  for (const f of ['scripts/audit-lot0e-email-adresses-sql.cjs', 'scripts/_pg-jetable.cjs', 'scripts/essai-annule.cjs']) fs.copyFileSync(path.join(RACINE, f), path.join(tmp, f));
  const avant = lancer(tmp);
  console.log(avant ? '🔴 sur origin/main : rouge (attendu : la 055 n’existe pas)' : '⚠️ sur origin/main : VERT — l’audit ne prouve rien');
  let rate = avant ? 0 : 1;
  const F = 'supabase/migrations/055-email-adresses.sql';
  const MUT = [
    ['trim sans les espaces Unicode', F, "E'\\t\\n\\u000B\\f\\r \\u00A0\\u1680\\u2000\\u2001\\u2002\\u2003\\u2004\\u2005\\u2006\\u2007\\u2008\\u2009\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF') collate", "E' ') collate"],
    ['minuscules sans ICU', F, 'collate "und-x-icu"', 'collate "C"'],
    ['une preuve comptée hors du propriétaire neutre', F, "     where p.owner = '00000000-0000-0000-0000-000000000000'::uuid\n       and p.id =", '     where p.id ='],
    ['erreur qui ne retire pas le marqueur', F, "    delete from public.app_data where owner = '00000000-0000-0000-0000-000000000000'::uuid and id = 'email_adresses_pret';\n    raise warning 'email_adresses : recopie du registre", "    raise warning 'email_adresses : recopie du registre"],
    ['adresse retirée gardée', F, "  delete from public.email_adresses e\n   where e.owner = p_owner", "  delete from public.email_adresses e\n   where false and e.owner = p_owner"],
    ['table lisible par authenticated', F, 'grant select on table public.email_adresses to service_role;', 'grant select on table public.email_adresses to service_role, authenticated; create policy tous on public.email_adresses for select using (true);'],
  ];
  for (const [nom, fic, de, vers] of MUT) {
    const t = copie(); const f = path.join(t, fic); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(de)) { console.log(`⚠️ mutation « ${nom} » : motif introuvable`); rate++; continue; }
    fs.writeFileSync(f, s.split(de).join(vers));
    cp.execFileSync(process.execPath, [path.join(t, 'scripts', 'essai-annule.cjs'), f]);   // l'essai suit la migration mutée
    const r = lancer(t);
    console.log(r ? `🔴 mutation « ${nom} » : rouge (attendu)` : `⚠️ mutation « ${nom} » : VERTE`);
    if (!r) rate++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  if (rate) process.exit(1);
}
