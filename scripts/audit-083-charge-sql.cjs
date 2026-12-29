// AUDIT — la migration 083 (charge des lectures), sur un PostgreSQL jetable : elle se pose, se rejoue, sert ses index, date chaque écriture, et
// s'annule sans toucher une ligne. node scripts/audit-083-charge-sql.cjs
'use strict';
const { demarrer, schemaProd, lireMigration } = require('./_pg-jetable.cjs'); const M = require('./mesure-v18-base-sql.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + String(d).slice(0, 300) : ''}`); };
const P = demarrer('vrm-083-', { collation: 'icu' }); schemaProd(P.Q); M.peupler(P.Q);
const SQL = lireMigration('083-charge-lectures.sql'), instr = SQL.replace(/^\s*--.*$/gm, '').split(/;\s*\n(?=\s*\n|$)/).map((x) => x.trim()).filter(Boolean), empreinte = () => P.Q("select md5(string_agg(md5(owner::text || id || data::text || updated_at::text), '' order by owner, id)) from app_data");
const e0 = empreinte(); for (let k = 0; k < 2; k++) for (const s of instr) P.Q(s + ';'); P.Q('analyze app_data;');
dit(empreinte() === e0, 'S1 posée deux fois : aucune ligne changée');
const moi = `set role authenticated; set request.jwt.claim.sub = '${M.OWNER}'; `;
dit(P.Q(moi + 'select public.vrm_maj_par_la_base_prete();') === 't', 'S2 l’app apprend que la base date les écritures');
dit(!P.run('set role anon; select public.vrm_maj_par_la_base_prete();').ok, 'S3 refusée sans compte');
P.Q(moi + `update app_data set data = data || '{"x":1}', updated_at = '2001-01-01' where id = 'vrm_ligne_5';`); dit(Number(P.Q("select extract(epoch from now() - updated_at) from app_data where id = 'vrm_ligne_5'")) < 60, 'S4 l’heure est celle de la base, pas celle du navigateur');
const plan = (nom) => M.mesurer(P, M.REQUETES.find((r) => r[0].startsWith(nom))[2] || '').plan;
dit(/app_data_owner_maj/.test(plan('veille')), 'S5 la veille passe par (owner, updated_at)'); dit(/app_data_txn_owner_tx/.test(plan('40 ventes')), 'S6 les ventes par leur n° passent par l’index'); dit(/app_data_email_sans_sujet/.test(plan('e-mails sans sujet')), 'S7 les e-mails sans sujet aussi');
const e1 = empreinte(); for (const l of SQL.split('\n').map((x) => (/^--\s+(drop .*;)$/.exec(x) || [])[1]).filter(Boolean)) P.Q(l); dit(empreinte() === e1 && !P.run(moi + 'select public.vrm_maj_par_la_base_prete();').ok, 'S8 le retour arrière écrit dans le fichier marche');
P.arreter(); console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ 083 prête (pas appliquée)'); process.exit(ko ? 1 : 0);
