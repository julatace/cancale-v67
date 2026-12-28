// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES LECTURES PAR FAMILLE PORTENT LEURS BORNES (<bornes-like-regle>, 28 déc., charge)
//      node scripts/audit-v18-bornes-like.cjs [racine] [--mutations]
//  Mesuré en production (pg_stat_statements, 28 déc.) : les lectures `id=like.…` faisaient 19 % des appels et 60 % du temps de la
//  base, 3 088 blocs chacune — sous la RLS, `like` n'est pas étanche (leakproof) et PostgreSQL ne s'en sert jamais pour l'index :
//  il relit toutes les lignes du vendeur. `>=` / `<` le sont. Sur un PostgreSQL jetable en collation ICU en-US (celle de la base),
//  rôle `authenticated`, RLS, requête PRÉPARÉE comme PostgREST (plan générique) :
//   B1 les deux copies de la règle (app, extension) sont identiques ;
//   B2 chaque lecture par famille du code reçoit ses bornes (sauf dans `or=(…)`, ou si elle en a déjà) ;
//   B3 la MÊME réponse qu'avec `like` seul, pour chaque motif, sur des identifiants piégés (`_` joker, majuscules, accents, `-`, `.`) ;
//   B4 la lecture des plafonds de l'extension ne touche plus que ses lignes (blocs ÷ 10 au moins), par l'index (owner, id).
//  `--mutations` : chaque morceau de la règle ôté ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2), RACINE = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));
const APP = process.env.AUDIT_APP || path.join(RACINE, 'src/baseDouce.js'), EXT = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension/background.js');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };
const fonction = (f) => /function motifIdExact[\s\S]*?\n\}/.exec(fs.readFileSync(f, 'utf8'))[0];
const B = 'https://base.test/rest/v1/';
// Les formes des lectures par famille du code (préfixes réels, numéros inventés).
const MOTIFS = ['actions_compte_424242_*', 'harvest_424242_conv_*', 'harvest\\_424242\\_txn\\_*', 'harvest_*_txn_*', 'harvest_*_label_*', 'coffre\\_424242\\_*', 'email_inconnu_*',
  'email_bord_*', 'email_track_colissimo_*', 'journal_vrm_424242_%', 'favoris\\_reponses\\_424242\\_*', 'photo_marque_*', 'photo_emprunte_*', 'ebay_retraits_auto*', 'capte_journal_*', 'lbc_*', 'vrm_*'];
(async () => {
  const sApp = fonction(APP), sExt = fonction(EXT);
  dit(sApp.replace(/^export /, '') === sExt, 'B1 la règle est la même dans l’app et dans l’extension');
  const motifIdExact = (await import(pathToFileURL(APP).href + '?t=' + Date.now())).motifIdExact;
  const parse = (u) => { const q = u.split('?')[1] || '', o = { like: [], gte: [], lt: [] }; for (const kv of q.split('&')) { const m = /^id=(like|gte|lt)\.(.*)$/.exec(kv); if (m) { let v = m[2]; try { v = decodeURIComponent(v); } catch (_) {} o[m[1]].push(v); } } return o; };
  const urls = MOTIFS.map((m) => `${B}app_data?id=like.${encodeURIComponent(m).replace(/%2A/g, '*').replace(/%25/g, '%')}&select=id`);
  const sorties = urls.map((u) => motifIdExact(u));
  const sans = sorties.filter((u) => { const p = parse(u); return !(p.gte.length === 1 && p.lt.length === 1); });
  const ou = motifIdExact(`${B}app_data?or=(id.like.coffre_1_*,id.eq.main)&select=id`), deja = motifIdExact(`${B}app_data?id=like.coffre_1_*&id=gte.coffre_1_5&select=id`);
  dit(!sans.length && !/gte/.test(ou) && (deja.match(/id=gte/g) || []).length === 1, 'B2 chaque lecture par famille reçoit ses bornes (jamais dans or=(…), jamais deux fois)', sans.slice(0, 2).map((u) => u.replace(B, '')));
  // ── PostgreSQL jetable, ICU en-US ──
  const { demarrer, schemaProd } = require('./_pg-jetable.cjs'); const M = require('./mesure-v18-base-sql.cjs');
  const P = demarrer('vrm-bornes-', { collation: 'icu' }); schemaProd(P.Q); M.peupler(P.Q);
  // Des identifiants PIÈGES : ceux que `_` (joker d'un caractère) attrape aussi, majuscules, accents, tirets, points, chiffres.
  const pieges = []; for (const base of ['actions_compte_424242_', 'harvest_424242_conv_', 'harvest_424242_txn_', 'coffre_424242_', 'email_inconnu_', 'journal_vrm_424242_', 'favoris_reponses_424242_', 'photo_marque_', 'ebay_retraits_auto', 'lbc_', 'vrm_', 'capte_journal_', 'email_bord_'])
    for (const fin of ['', 'a', 'Z9', '-x', '.y', 'é', 'Ω', '_', '__z', '~', '{', '0']) { pieges.push(base + fin); pieges.push(base.replace(/_/g, 'X') + fin); pieges.push(base.replace(/_/, '-') + fin); pieges.push(base.toUpperCase() + fin); pieges.push(base.slice(0, -1) + fin); }
  P.Q(`insert into app_data (owner, id, data) select '${M.OWNER}', x, '{}'::jsonb from unnest(array[${pieges.map((x) => `'${x.replace(/'/g, "''")}'`).join(',')}]) x on conflict do nothing; analyze app_data;`);
  const lit = (v) => `'${String(v).replace(/'/g, "''")}'`, likeSql = (v) => lit(v.replace(/\*/g, '%'));
  let diffs = [];
  for (const u of sorties) {
    const p = parse(u); if (!p.like.length) continue;
    const seul = P.Q(`select coalesce(string_agg(id, '|' order by id collate "C"), '') from app_data where id like ${likeSql(p.like[0])}`);
    const borne = P.Q(`select coalesce(string_agg(id, '|' order by id collate "C"), '') from app_data where id like ${likeSql(p.like[0])}${p.gte.map((g) => ` and id >= ${lit(g)}`).join('')}${p.lt.map((g) => ` and id < ${lit(g)}`).join('')}`);
    if (seul !== borne) diffs.push({ motif: p.like[0], manque: seul.split('|').filter((x) => !borne.split('|').includes(x)).slice(0, 4) });
  }
  dit(!diffs.length, `B3 la même réponse qu’avec « like » seul, pour les ${sorties.length} motifs (${pieges.length} identifiants piégés)`, diffs);
  // ── B4 : le plan générique de PostgREST, sous la RLS ──
  const plafonds = parse(sorties[0]);
  const blocs = (bornes) => {
    const params = bornes ? `$1 and id >= $3 and id < $4` : '$1', vals = [lit(plafonds.like[0].replace(/\*/g, '%')), `'${M.OWNER}'`].concat(bornes ? [lit(plafonds.gte[0]), lit(plafonds.lt[0])] : []).join(', ');
    const out = P.Q(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${M.OWNER}', true);
prepare q(text, uuid${bornes ? ', text, text' : ''}) as select id, data->'ts' from public.app_data where id like ${params} and owner = $2 limit 1000;
${Array.from({ length: 6 }, () => `execute q(${vals});`).join('\n')}
explain (analyze, buffers, format json) execute q(${vals}); commit;`).split('\n');
    const j = out.findIndex((l) => l.startsWith('[')); const plan = JSON.parse(out.slice(j).join('\n'))[0].Plan;
    const tout = (n) => (n ? [n, ...(n.Plans || []).flatMap(tout)] : []), noeuds = tout(plan);
    return { blocs: (Number(plan['Shared Hit Blocks']) || 0) + (Number(plan['Shared Read Blocks']) || 0), index: noeuds.map((n) => n['Index Name']).filter(Boolean).join(','), cond: noeuds.map((n) => n['Index Cond']).filter(Boolean).join(' ') };
  };
  const a = blocs(false), b = plafonds.gte.length ? blocs(true) : { blocs: Infinity, index: '', cond: '' };
  dit(b.blocs * 10 <= a.blocs && /id >= /.test(b.cond), 'B4 les plafonds de l’extension (plan générique, RLS) : ses lignes seulement, par l’index (owner, id)', { avant: a, apres: b });
  P.arreter();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ les lectures par famille ne relisent plus tout le vendeur');
  if (args.includes('--mutations') && !ko) {
    const s = fs.readFileSync(APP, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-bornes-mut-')); let mal = 0;
    for (const [nom, x, y, attendu] of [
      ['aucune borne', 'return `${u}&id=gte.', 'return u; `${u}&id=gte.', /❌ B2/],
      ['borne haute sans U+FFFF', '&id=lt.${encodeURIComponent(p)}%EF%BF%BF`', '&id=lt.${encodeURIComponent(p)}`', /❌ B3/],
      ['« _ » pris pour une lettre', "if (c === '*' || c === '%' || c === '_') break;", "if (c === '*' || c === '%') break;", /❌ B3/],
      ['les bornes dans or=(…)', 'const m = /[?&]id=like', 'const m = /[?&(,]id[=.]like', /❌ B2/],
    ]) {
      if (!s.includes(x)) { mal++; console.log('❌ mutation introuvable : ' + nom); continue; }
      const f = path.join(d, 'baseDouce.js'); fs.writeFileSync(f, s.split(x).join(y)); fs.copyFileSync(path.join(path.dirname(APP), 'tranches.js'), path.join(d, 'tranches.js'));
      const e = path.join(d, 'background.js'); fs.writeFileSync(e, fs.readFileSync(EXT, 'utf8').split(x).join(y));
      const r = cp.spawnSync(process.execPath, [__filename, RACINE], { env: { ...process.env, AUDIT_APP: f, AUDIT_BG: e }, encoding: 'utf8', timeout: 600000 });
      const ok = attendu.test(r.stdout); if (!ok) mal++; console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${(r.stdout.match(/❌ B\d/g) || []).join(' ') || 'PASSE'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); ko += mal;
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
