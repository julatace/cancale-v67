// ════════════════════════════════════════════════════════════════════════════
//  071 (brouillon, ex-062) — ANTI-ABUS DANS LA BASE, EXÉCUTÉE sur PostgreSQL jetable (18 déc. 2026, lot anti-abus)
//
//  `app_data` de la forme de la prod (scripts/_pg-jetable.cjs) + les tables de l'accompagnement (colonnes relues sur
//  la vraie base le 18 déc.), puis supabase/brouillons/071-anti-abus.sql. Un CLIENT = rôle `authenticated` et le
//  jeton posé comme PostgREST le pose (`request.jwt.claims`, `request.jwt.claim.sub`).
//
//   L1  un client qui écrit une ligne de 21 Mo est refusé (PT413, phrase en français), rien n'est écrit ;
//   L2  … le serveur (clé de service) l'écrit, lui ;
//   L3  un id de 600 signes est refusé au client ;
//   C1  le compteur suit les lignes (exactement) et les octets (à 1 % près) (insertions, mises à jour, suppressions, deux vendeurs) ;
//   P1  un vendeur à 100 000 lignes : une ligne de plus est refusée au client (PT413) ;
//   P2  … il peut toujours en EFFACER, et réduire une ligne ;   P3 un AUTRE vendeur écrit normalement ;
//   F1  créer des groupes d'accompagnement en boucle : 10 par jour, la 11e refusée (PT429) ;
//   F2  publier ses chiffres en boucle : 120 par heure, puis refus ;   F3 le serveur n'est jamais freiné.
//
//  Sans la 071 (`--sans`) ou sous mutation (`--prouve`) : rouge. Lancer : node scripts/audit-anti-abus-base.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const F071 = path.join(RACINE, 'supabase', 'brouillons', '071-anti-abus.sql');

const MUTATIONS = {
  'pas de plafond de ligne': ['if n > p.ligne_octets then', 'if false then'],
  'plafond du vendeur jamais jugé': ['if q.lignes > p.lignes or q.octets > p.octets then', 'if false then'],
  'compteur qui oublie les suppressions': ["update public.vrm_quota_base set lignes = greatest(lignes - 1, 0), octets = greatest(octets - coalesce(pg_catalog.pg_column_size(old.data), 0), 0), maj = pg_catalog.now()\n     where owner = old.owner;\n    return old;", 'return old;'],
  'serveur refusé aussi': ["if public.vrm_role_requete() <> 'authenticated' then return new; end if;\n  select * into p", 'select * into p'],
  'frein qui ne compte pas': ['if n > p_maxi then', 'if false then'],
};

if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, [de, vers]] of Object.entries(MUTATIONS)) {
    const src = fs.readFileSync(F071, 'utf8');
    if (!src.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable`); continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-071-'));
    fs.mkdirSync(path.join(t, 'supabase', 'brouillons'), { recursive: true });
    fs.cpSync(path.join(RACINE, 'supabase', 'migrations'), path.join(t, 'supabase', 'migrations'), { recursive: true });
    fs.writeFileSync(path.join(t, 'supabase', 'brouillons', '071-anti-abus.sql'), src.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 600000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const tombe = r.status !== 0 && rouges > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}

// _pg-jetable lit les migrations de SON dépôt (004) : on le charge depuis le dépôt du script.
const { demarrer, schemaProd } = require(path.join(__dirname, '_pg-jetable.cjs'));
let ko = 0, ok = 0;
const vrai = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m + (d ? ' — ' + d : '')); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const client = (uid, sql) => `begin; set local role authenticated; set local request.jwt.claims = '{"role":"authenticated","sub":"${uid}"}'; set local request.jwt.claim.sub = '${uid}';\n${sql}\ncommit;`;
const serveur = (sql) => `begin; set local role service_role; set local request.jwt.claims = '{"role":"service_role"}';\n${sql}\ncommit;`;

const pg = demarrer('vrm-071-');
const { run, Q } = pg;
schemaProd(Q);
Q(`grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.app_data to service_role;
create table public.vrm_accomp_groupes (id uuid primary key default gen_random_uuid(), nom text, description text, code text, cree_par uuid, createur_nom text, cree_le timestamptz default now(), ferme_le timestamptz);
create table public.vrm_accomp_membres (id uuid primary key default gen_random_uuid(), groupe uuid, owner uuid, nom text, statut text, partage text, demande_le timestamptz default now(), decide_le timestamptz, partage_le timestamptz);
create table public.vrm_accomp_partages (owner uuid primary key, chiffres jsonb, detail jsonb, chiffres_le timestamptz, detail_le timestamptz);
create table public.vrm_accomp_pro_partages (owner uuid primary key, perf jsonb, analyses jsonb, perf_le timestamptz, analyses_le timestamptz);
-- La prod a déjà des lignes avant la 071 : l'état de départ doit les compter.
insert into public.app_data (owner, id, data) values ('${A}', 'main', '{"x":1}'), ('${B}', 'main', '{"y":"deux"}');`);

const sansMigration = process.argv.includes('--sans');
if (!sansMigration) Q(fs.readFileSync(F071, 'utf8'));
const avoir = (sql) => { const x = run(sql); return { ok: x.ok, err: x.err, out: x.out }; };

// ── L1-L3 ────────────────────────────────────────────────────────────────
const gros = `jsonb_build_object('s', repeat('a', 21 * 1048576))`;
const l1 = avoir(client(A, `insert into public.app_data (owner, id, data) values ('${A}', 'studio_gros', ${gros});`));
const l1n = Q(`select count(*) from public.app_data where id = 'studio_gros'`);
vrai(!l1.ok && /trop gros/.test(l1.err) && l1n === '0', 'L1 un client qui écrit 21 Mo dans une ligne est refusé, rien écrit', `${l1.ok ? 'ACCEPTÉ' : (l1.err.match(/ERROR:[^\n]*/) || [''])[0].slice(0, 110)} · lignes=${l1n}`);
const l2 = avoir(serveur(`insert into public.app_data (owner, id, data) values ('${A}', 'studio_gros', ${gros});`));
vrai(l2.ok, 'L2 … le serveur (clé de service) l\'écrit, lui', l2.ok ? 'écrit' : l2.err.slice(0, 120));
const l3 = avoir(client(A, `insert into public.app_data (owner, id, data) values ('${A}', repeat('x', 600), '{}');`));
vrai(!l3.ok && /trop long/.test(l3.err), 'L3 un id de 600 signes est refusé au client', l3.ok ? 'ACCEPTÉ' : 'refusé');

// ── C1 : le compteur suit exactement ─────────────────────────────────────
Q(client(A, `insert into public.app_data (owner, id, data) select '${A}', 'v_' || g, jsonb_build_object('n', g, 't', repeat('z', g)) from generate_series(1, 300) g;
update public.app_data set data = jsonb_build_object('n', 0) where owner = '${A}' and id like 'v_1%';
delete from public.app_data where owner = '${A}' and id like 'v_2%';`));
Q(client(B, `insert into public.app_data (owner, id, data) select '${B}', 'w_' || g, '{"a":1}' from generate_series(1, 40) g;`));
const vrai_ = Q(`select string_agg(owner || ':' || n || ':' || s, ',' order by owner) from (select owner, count(*) n, sum(pg_column_size(data)) s from public.app_data group by owner) x`);
const compte = sansMigration ? '' : Q(`select string_agg(owner || ':' || lignes || ':' || octets, ',' order by owner) from public.vrm_quota_base where lignes > 0`);
// Les lignes exactement ; les octets à 1 % près (en-tête court d'une petite valeur sur le disque, long en mémoire).
const parse = (t) => Object.fromEntries(String(t || '').split(',').filter(Boolean).map((x) => { const [o, n, o2] = x.split(':'); return [o, [Number(n), Number(o2)]]; }));
const R_ = parse(vrai_), C_ = parse(compte);
const suit = Object.keys(R_).length === 2 && Object.keys(R_).every((o) => C_[o] && C_[o][0] === R_[o][0] && Math.abs(C_[o][1] - R_[o][1]) <= R_[o][1] * 0.01);
vrai(suit, 'C1 le compteur suit les lignes (exactement) et les octets (à 1 % près) : insertions, mises à jour, suppressions, deux vendeurs', `${compte || '(pas de compteur)'} / réel ${vrai_}`);

// ── P1-P3 : le plafond par vendeur ──────────────────────────────────────
Q(serveur(`insert into public.app_data (owner, id, data) select '${A}', 'e_' || g, '{}' from generate_series(1, 100000 - (select count(*) from public.app_data where owner = '${A}')) g;`));
const p1 = avoir(client(A, `insert into public.app_data (owner, id, data) values ('${A}', 'une_de_plus', '{}');`));
vrai(!p1.ok && /plein/.test(p1.err), 'P1 un vendeur à 100 000 lignes : une de plus est refusée au client', p1.ok ? 'ACCEPTÉE' : 'refusée');
const p2 = avoir(client(A, `delete from public.app_data where owner = '${A}' and id = 'e_1'; update public.app_data set data = '{}' where owner = '${A}' and id = 'studio_gros';`));
vrai(p2.ok, 'P2 … il peut toujours effacer, et réduire une ligne', p2.ok ? 'fait' : p2.err.slice(0, 160));
const p3 = avoir(client(B, `insert into public.app_data (owner, id, data) values ('${B}', 'normal', '{"ok":true}');`));
vrai(p3.ok, 'P3 … un autre vendeur écrit normalement', p3.ok ? 'écrit' : p3.err.slice(0, 160));

// ── F1-F3 : les freins de l'accompagnement ──────────────────────────────
// (le client passe par les fonctions SECURITY DEFINER : simulé en propriétaire, le jeton du client posé)
const commeFonction = (uid, sql) => `begin; set local request.jwt.claims = '{"role":"authenticated","sub":"${uid}"}'; set local request.jwt.claim.sub = '${uid}';\n${sql}\ncommit;`;
let f1 = 0, f1refus = '';
for (let i = 0; i < 11; i++) { const r = avoir(commeFonction(A, `insert into public.vrm_accomp_groupes (nom, cree_par) values ('G${i}', '${A}');`)); if (r.ok) f1++; else f1refus = r.err; }
vrai(f1 === 10 && /PT429|trop de demandes/i.test(f1refus), 'F1 créer des groupes en boucle : 10 par jour, la 11e refusée', `${f1} créés${f1refus ? ' puis refus' : ''}`);
let f2 = 0;
for (let i = 0; i < 125; i++) { const r = avoir(commeFonction(A, `insert into public.vrm_accomp_partages as s (owner, chiffres) values ('${A}', '{"i":${i}}') on conflict (owner) do update set chiffres = excluded.chiffres;`)); if (r.ok) f2++; }
vrai(f2 === 121, 'F2 publier ses chiffres en boucle : la première, puis 120 mises à jour par heure, puis refus', `${f2} publiés sur 125`);
let f3 = 0;
for (let i = 0; i < 15; i++) { const r = avoir(`begin; set local request.jwt.claims = '{"role":"service_role"}';\ninsert into public.vrm_accomp_groupes (nom, cree_par) values ('S${i}', '${B}');\ncommit;`); if (r.ok) f3++; }
vrai(f3 === 15, 'F3 le serveur n\'est jamais freiné', `${f3}/15`);

console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles${sansMigration ? ' (SANS la 071)' : ''}`);
process.exit(ko ? 1 : 0);
