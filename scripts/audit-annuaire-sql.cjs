#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU BROUILLON 081 — L'ANNUAIRE, LA FICHE ET LA SOMME DES VENTES (26 déc. 2026)
//  node scripts/audit-annuaire-sql.cjs [--prouve | --mutation=nom]
//  La 081 est EXÉCUTÉE sur un Postgres JETABLE (supabase-min + 005-007 + 018-020 + 025 + 051). Identités et chiffres INVENTÉS.
//  Il prouve : rien n'est lisible en direct ; annuaire et accords éteints par défaut ; ni code ni compte rendus ; sans code ⇒ en
//  attente, même groupe « public » ; seul le propriétaire range sa fiche ; https seulement, lien rémunéré signalé d'office ; la
//  somme publique : consentants seulement, rien sous 3, un mois à 1 ou 2 vendeurs caché et hors du total ; la somme du groupe
//  suit l'AUTRE accord ; retirer, ne plus partager, partir ⇒ sorti à l'instant et l'accord ne revient pas seul ; compte fermé.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), M = (f) => path.join(R, 'supabase/migrations', f), lire = (f) => fs.readFileSync(f, 'utf8');
const MIG = path.join(R, 'supabase/brouillons/081-communaute-annuaire.sql');
const args = process.argv.slice(2), MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const essaie = (nom, f) => { try { return f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e.message).slice(0, 300)); return undefined; } };
const rem = (a, b) => (s) => { if (!s.includes(a)) throw new Error('ancre introuvable : ' + a.slice(0, 60)); return s.split(a).join(b); };
const MUTATIONS = {
  'sous-trois': rem('from lus) < 3 then', 'from lus) < 1 then'),
  'mois-seul': rem('not (p_tous and vendeurs in (1, 2))', 'true'),
  'sans-accord': rem('from public.vrm_annuaire_accords a where a.membre = m.id and a.tous)', 'from public.vrm_accomp_membres z where z.id = m.id)'),
  'groupe-tous': rem('v.membre = m.id and v.classement)', 'v.membre = m.id or true)'),
  'annuaire-ouvert': rem('annuaire boolean not null default false', 'annuaire boolean not null default true'),
  'sans-filtre': rem('where f.annuaire and g.ferme_le is null and public.vrm_acces_pour(g.cree_par)\n       and', 'where true and'),
  'accord-revient': rem("if new.statut is distinct from 'accepte' or new.owner is distinct from old.owner or new.partage = 'rien' then", 'if false then'),
  'demande-entre': rem("return public.vrm_accomp_demander(c, p_nom, 'rien');", "return public.vrm_accomp_pro_demander(c, p_nom, 'rien');"),
  'autre-range': rem("is distinct from 'proprietaire' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire')", "is null then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire')"),
  'accord-d-autrui': rem('where y.id = p_adhesion and y.owner = moi;', 'where y.id = p_adhesion;'),
  'partenaire-tu': rem("(coalesce(p_partenaire, false) or l ~*", "(coalesce(p_partenaire, false) and l ~*"),
  'image-ouverte': rem('or (f.annuaire and public.vrm_acces_pour(g.cree_par))))', 'or true))'),
  'image-ecrite': rem('g.id::text = p_dossier and g.cree_par = auth.uid()', 'g.id::text = p_dossier'),
  'http': rem("'^https://(", "'^https?://("),
};
if (args.includes('--prouve')) {
  let r = 0;
  for (const n of Object.keys(MUTATIONS)) { const x = spawnSync(process.execPath, [__filename, '--mutation=' + n], { encoding: 'utf8' }); const k = (x.stdout.match(/^❌ /gm) || []).length; const bon = x.status !== 0 && k > 0 && !/NON exécuté/.test(x.stdout); if (bon) r++; console.log(`${bon ? '✅' : '❌'} mutation « ${n} » → ${bon ? k + ' au rouge' : 'RESTE VERTE ' + x.stdout.slice(-200)}`); }
  console.log(`\n${r}/${Object.keys(MUTATIONS).length} mutations attrapées.`); process.exit(r === Object.keys(MUTATIONS).length ? 0 : 1);
}
const BIN = process.env.PG_BIN || (() => { try { const v = fs.readdirSync('/usr/lib/postgresql').sort((a, b) => b - a)[0]; return path.join('/usr/lib/postgresql', v, 'bin'); } catch (_) { return ''; } })();
if (!BIN || !fs.existsSync(path.join(BIN, 'initdb'))) { console.log('❌ Postgres introuvable — audit NON exécuté'); process.exit(1); }
const ROOT = process.getuid && process.getuid() === 0;
const UG = ROOT ? { uid: Number(execFileSync('id', ['-u', 'postgres'])), gid: Number(execFileSync('id', ['-g', 'postgres'])) } : {};
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-annuaire-sql-')); if (ROOT) fs.chownSync(DIR, UG.uid, UG.gid);
const PORT = String(54432 + (process.pid % 2000)), srv = (c, a) => spawnSync(path.join(BIN, c), a, { encoding: 'utf8', ...UG });
process.on('exit', () => { srv('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (_) {} });
srv('initdb', ['-D', DIR + '/data', '-U', 'supabase_admin', '--auth=trust', '-E', 'UTF8', '--locale=C', '--no-sync']);
if (srv('pg_ctl', ['-D', DIR + '/data', '-o', `-p ${PORT} -k ${DIR} -c listen_addresses='' -c fsync=off -c timezone=UTC`, '-l', DIR + '/journal', '-w', 'start']).status !== 0) { console.log('❌ Postgres ne démarre pas — audit NON exécuté'); process.exit(1); }
const run = (sql, role = 'postgres', db = 'b') => { const r = spawnSync(path.join(BIN, 'psql'), ['-h', DIR, '-p', PORT, '-U', role, '-d', db, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 64 << 20 }); return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() }; };
const Q = (sql, role, db) => { const r = run(sql, role, db); if (!r.ok) throw new Error(r.err.slice(0, 300)); return r.out; };
const lit = (x) => x === null ? 'null' : typeof x === 'boolean' || typeof x === 'number' ? String(x) : "'" + String(typeof x === 'object' ? JSON.stringify(x) : x).replace(/'/g, "''") + "'" + (typeof x === 'object' ? '::jsonb' : '');
const en = (u, sql) => run(`set role authenticated; set "request.jwt.claims" = '{"sub":"${u}","role":"authenticated"}';\n` + sql);
const F = (u, f, ...a) => { const r = en(u, `select public.${f}(${a.map(lit).join(', ')});`); if (!r.ok) throw new Error(r.err.slice(0, 300)); return JSON.parse(r.out.split('\n').pop() || 'null'); };
const U = Object.fromEntries('ABCDEFG'.split('').map((l, i) => [l, `${i + 1}`.repeat(8) + '-' + `${i + 1}`.repeat(4) + '-4' + `${i + 1}`.repeat(3) + '-8' + `${i + 1}`.repeat(3) + '-' + `${i + 1}`.repeat(12)]));

essaie('socle', () => {
  Q("do $$ begin if not exists (select 1 from pg_roles where rolname = 'postgres') then create role postgres login nosuperuser bypassrls inherit; end if; end $$;\ncreate database b owner postgres;", 'supabase_admin', 'postgres');
  Q(lire(path.join(__dirname, 'agent-sql/supabase-min.sql')) + ';\nalter table auth.users add column if not exists email text;\ninsert into auth.users (id) values ' + Object.values(U).map((u) => `('${u}')`).join(',') + ';', 'supabase_admin');
  for (const f of ['005-abonnements.sql', '006-acces-abonnement.sql', '007-droits-minimaux.sql', '018-communaute.sql', '019-communaute-discord-classement.sql', '020-communaute-groupes.sql', '025-communaute-accompagnement.sql', '051-communaute-groupes-pro.sql']) Q(lire(M(f)));
});
let SQL = lire(MIG); if (MUTATION) { try { SQL = MUTATIONS[MUTATION](SQL); } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); } }
const inst = run(SQL); if (!inst.ok) { console.log('❌ installation : ' + inst.err.slice(0, 400)); process.exit(1); }
dit(run(SQL).ok, 'la 081 se rejoue sans erreur');
essaie('droits', () => {
  for (const t of ['vrm_annuaire_fiches', 'vrm_annuaire_accords']) dit(!en(U.A, `select * from public.${t};`).ok, `un navigateur ne lit pas ${t} en direct`);
  dit(!en(U.A, `select public.vrm_annuaire_somme('${U.B}', false);`).ok && !en(U.A, `select public.vrm_annuaire_effacer('${U.B}');`).ok, 'la somme et « effacer » ne sont pas appelables par un navigateur');
  dit(!run(`set role anon; select public.vrm_annuaire_lister('', '', 0);`).ok, 'sans session, aucun annuaire');
});
dit(Q("select string_agg(column_default, ',') from information_schema.columns where table_name in ('vrm_annuaire_fiches', 'vrm_annuaire_accords') and column_name in ('annuaire', 'tous')", 'supabase_admin') === 'false,false', 'visible dans l’annuaire et visible pour tous : FAUX par défaut en base');
const mois = (k) => { const d = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - k, 15)); return d.toISOString().slice(0, 7); };
const pub = (u, m) => F(u, 'vrm_accomp_publier', { v: 1, ventes: true, achats: false, semaines: {}, mois: m, at: 1796000000000 }, null);
let G, code; const adh = {};
essaie('le groupe', () => {
  const g = F(U.A, 'vrm_accomp_pro_creer', 'Atelier banc', 'Vendre mieux', 'Camille', 'public', ''); G = g.id; code = g.code;
  dit(F(U.B, 'vrm_annuaire_lister', '', '', 0).total === 0, 'annuaire : un groupe n’y est PAS tant que son propriétaire ne l’a pas choisi');
  dit(F(U.B, 'vrm_annuaire_fiche', G).erreur === 'introuvable', 'sa fiche n’existe pas pour les autres');
  dit(F(U.B, 'vrm_annuaire_demander', G, 'Bea').raison === 'introuvable', 'et on ne peut pas le demander sans code');
  dit(F(U.B, 'vrm_annuaire_fiche_ranger', G, true, 'formation', '', false, '', '').raison === 'pas-proprietaire', 'un autre ne range pas la fiche');
  const mauvais = ['http://exemple.test/x', 'javascript:alert(1)', 'https://a@exemple.test', 'https://exemple.test/<b>', 'https://localhost'].map((l) => F(U.A, 'vrm_annuaire_fiche_ranger', G, true, 'formation', l, false, '', '').raison);
  dit(mauvais.every((x) => x === 'lien'), 'le lien : https et un vrai domaine, sinon refusé', mauvais);
  dit(F(U.A, 'vrm_annuaire_fiche_ranger', G, true, 'formation', '', false, `${U.B}/photo-0123456789ab.jpg`, '').raison === 'image', 'une image d’un autre dossier est refusée');
  dit(F(U.A, 'vrm_annuaire_fiche_ranger', G, true, 'formation', 'https://www.exemple.test/atelier?ref=cam', false, `${G}/photo-0123456789ab.jpg`, '').partenaire === true, 'un lien rémunéré (?ref=) est « partenaire » même si la case est vide');
  const l = F(U.B, 'vrm_annuaire_lister', 'ATELIER', 'formation', 0);
  dit(l.total === 1 && l.lignes[0].id === G && !JSON.stringify(l).includes(code) && !JSON.stringify(l).includes(U.A), 'visible : trouvé par la recherche, sans son code ni le compte du créateur', l);
  dit(F(U.B, 'vrm_annuaire_lister', '', 'accompagnement', 0).total === 0 && F(U.B, 'vrm_annuaire_lister', '%', '', 0).total === 0, 'le filtre et la recherche trient vraiment (« % » n’est pas un joker)');
});
essaie('images', () => {
  const oui = (u, f, d) => { const r = en(u, `select public.${f}('${d}');`); if (!r.ok) throw new Error(r.err); return r.out.split('\n').pop() === 't'; };
  const vois = (u) => oui(u, 'vrm_annuaire_dossier_visible', G), ecris = (u) => oui(u, 'vrm_annuaire_dossier_a_moi', G);
  dit(vois(U.B) === true && ecris(U.A) === true && ecris(U.B) === false, 'images : un groupe de l’annuaire se voit, seul son propriétaire y écrit');
  F(U.A, 'vrm_annuaire_fiche_ranger', G, false, 'formation', 'https://www.exemple.test/atelier?ref=cam', false, '', '');
  dit(vois(U.B) === false && vois(U.A) === true && oui(U.A, 'vrm_annuaire_dossier_visible', '../' + G) === false, 'images : hors de l’annuaire, plus visibles de personne sauf du groupe');
  F(U.A, 'vrm_annuaire_fiche_ranger', G, true, 'formation', 'https://www.exemple.test/atelier?ref=cam', false, `${G}/photo-0123456789ab.jpg`, '');
});
essaie('demander', () => {
  const d = F(U.B, 'vrm_annuaire_demander', G, 'Bea'); adh.B = d.id;
  dit(d.ok && d.statut === 'attente', 'demander sans code : TOUJOURS en attente, même un groupe « public »', d);
  dit(F(U.A, 'vrm_accomp_pro_lire').equipe[0].attente === 1, 'le propriétaire voit la demande, avec son nombre');
  dit(F(U.B, 'vrm_annuaire_demander', G, 'Bea').deja === true, 'redemander ne crée pas de doublon');
  dit(F(U.B, 'vrm_annuaire_accord', adh.B, true).raison === 'adhesion', 'pas encore accepté : pas d’accord possible');
  dit(F(U.A, 'vrm_accomp_pro_decider', adh.B, true).ok, 'le propriétaire accepte');
  dit(F(U.B, 'vrm_annuaire_fiche_ranger', G, false, 'formation', '', false, '', '').raison === 'pas-proprietaire', 'un MEMBRE ne range pas la fiche non plus');
  for (const [k, n] of [['C', 'Chloe'], ['D', 'Dina'], ['E', 'Elio']]) adh[k] = F(U[k], 'vrm_accomp_pro_demander', code, n, 'rien').id;
});
const fiche = (u) => F(u, 'vrm_annuaire_fiche', G).fiche;
essaie('accords', () => {
  let f = fiche(U.B); dit(f.accord_tous === false && f.somme.portee === 'groupe' && f.somme.assez === false, 'les deux accords sont éteints au départ : personne n’est compté', f);
  dit(F(U.B, 'vrm_annuaire_accord', adh.B, true).raison === 'partage-dabord', 'sans partage de chiffres, « pour tout le monde » est refusé et dit');
  const v = { B: { [mois(0)]: [10, 50000, 0, 0], [mois(1)]: [4, 20000, 0, 0] }, C: { [mois(0)]: [5, 10000, 0, 0] }, D: { [mois(0)]: [7, 70000, 0, 0] }, E: { [mois(0)]: [100, 900000, 0, 0] } };
  for (const k of 'BCDE') { F(U[k], 'vrm_accomp_partage', adh[k], 'chiffres'); pub(U[k], v[k]); }
  dit(fiche(U.F).somme.assez === false, 'partager avec l’équipe ne compte PAS en public');
  F(U.B, 'vrm_annuaire_accord', adh.B, true); F(U.C, 'vrm_annuaire_accord', adh.C, true);
  f = fiche(U.F); dit(f.somme.assez === false && f.somme.comptes === undefined && f.somme.ventes === undefined, '2 consentants : aucun total public, pas même leur nombre', f.somme);
  dit(F(U.G, 'vrm_annuaire_accord', adh.D, true).raison === 'adhesion', 'on ne répond pas à la place d’un autre');
  F(U.D, 'vrm_annuaire_accord', adh.D, true); f = fiche(U.F);
  dit(f.somme.assez && f.somme.comptes === 3 && f.membres === 4, '3 consentants sur 4 membres : la somme se montre avec sa couverture', f);
  dit(f.somme.ventes === 22 && f.somme.ca === 130000, 'la somme ne compte que les consentants (22 ventes, 1 300 €), jamais le 4e', f.somme);
  const m1 = f.somme.mois.find((x) => x[0] === mois(1)); dit(m1 && m1[1] === null && f.somme.caches === 1, 'un mois où une seule personne a vendu est caché, et hors du total', m1);
  dit(fiche(U.B).somme.assez === false, 'la somme DU GROUPE suit l’autre accord : encore personne');
  F(U.E, 'vrm_accomp_pro_vitrine', adh.E, true, false); f = fiche(U.B);
  dit(f.somme.assez && f.somme.comptes === 1 && f.somme.ventes === 100, 'visible dans mon groupe seulement : compté pour le groupe, pas en public', f.somme);
  F(U.C, 'vrm_annuaire_accord', adh.C, false); dit(fiche(U.F).somme.assez === false, 'retirer son accord : sorti du total à l’instant');
  F(U.C, 'vrm_annuaire_accord', adh.C, true); dit(fiche(U.F).somme.assez === true, '(remis)');
  F(U.C, 'vrm_accomp_partage', adh.C, 'rien'); F(U.C, 'vrm_accomp_partage', adh.C, 'chiffres'); pub(U.C, v.C);
  dit(fiche(U.F).somme.assez === false && fiche(U.C).accord_tous === false, 'ne plus partager éteint l’accord : repartager ne le rallume pas');
  F(U.D, 'vrm_accomp_quitter', adh.D); dit(Q(`select tous from public.vrm_annuaire_accords where membre = '${adh.D}'`, 'supabase_admin') === 'f', 'partir éteint l’accord');
});
essaie('fermer', () => {
  const e = JSON.parse(Q(`set role service_role; select public.vrm_annuaire_effacer('${U.A}');`));
  dit(e.dossiers.length === 1 && e.dossiers[0] === G && F(U.F, 'vrm_annuaire_lister', '', '', 0).total === 0, 'compte fermé : le groupe quitte l’annuaire, son dossier d’images est rendu pour être vidé', e);
});
console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(ko ? 1 : 0);
