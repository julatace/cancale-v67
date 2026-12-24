// ════════════════════════════════════════════════════════════════════════════
//  audit-acces-serveur-sql — la règle d'accès (006, 027, puis 063) exécutée sur un PostgreSQL JETABLE.
//  Jamais la production : aucune clé, aucune URL.
//
//  On rejoue l'état de la base (005 abonnements, 006 la règle et les restrictives, 027 lecture libre / écriture
//  gardée), puis la 063 telle qu'elle est dans le dépôt, et on juge AU NOM d'un vendeur connecté :
//   · réglage `abonnement_obligatoire` à '0' ⇒ tout le monde écrit (comme aujourd'hui) ;
//   · réglage à '1' ⇒ écrit (INSERT, UPDATE, DELETE) seulement : le propriétaire de l'installation, un abonnement
//     actif / en essai Stripe / impayé depuis moins de 14 jours HORS offre Extension, un essai sans carte en cours (borné à 3 jours par
//     la base, même si la `fin` rangée est plus loin) ;
//   · un compte connecté SANS rien de tout ça : lit SES lignes (aperçu, 027), n'écrit rien, n'efface rien ;
//     résilié, impayé depuis 20 jours, essai fini, essai pas commencé : pareil ;
//   · `vrm_acces()` (ce que l'app lit) dit la même chose que la RLS ;
//   · le navigateur ne lit ni n'écrit `essais_sans_carte`, ni les quotas ; anon n'exécute pas `vrm_acces_ok`.
//
//  Preuve : MIGRATION=<fichier> remplace la 063 ; `--prouve` rejoue quatre mutations (l'accès « connecté »,
//  l'essai non borné, l'essai sans début, l'offre Extension qui écrit) qui doivent toutes rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { demarrer, schemaProd, lireMigration, RACINE } = require('./_pg-jetable.cjs');

const F063 = path.join(RACINE, 'supabase', 'migrations', '063-offres-gratuit-extension.sql');

if (process.argv.includes('--prouve')) {
  const base = fs.readFileSync(F063, 'utf8');
  const mutations = {
    'acces-connecte': base + `\ncreate or replace function public.vrm_acces_ok() returns boolean language sql stable security definer set search_path = '' as $$ select auth.uid() is not null $$;\n`,
    'essai-non-borne': base.replace("least(e.fin, e.debut + interval '3 days')", 'e.fin'),
    'essai-sans-debut': base.replace('e.debut <= now() and now() <', 'now() <'),
    'extension-ecrit': base.replace("and coalesce((select a.plan from public.abonnements a where a.owner = u), '') = 'extension'", "and false"),
  };
  let tous = true;
  for (const [nom, sql] of Object.entries(mutations)) {
    if (sql === base) { console.log(`❌ mutation ${nom} : le texte visé est introuvable dans la 063`); tous = false; continue; }
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-acces-mut-')), '063.sql');
    fs.writeFileSync(f, sql);
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MIGRATION: f }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert (le contrôle ne la voit pas)'}`);
    if (!rouge) tous = false;
  }
  process.exit(tous ? 0 : 1);
}

const FICHIER = process.env.MIGRATION || F063;
let ok = 0, ko = 0;
const dit = (c, n) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${n}`); };

let pg;
try { pg = demarrer('vrm-acces-'); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
const { Q, run } = pg;

// (24 déc., nettoyage du 12 déc. reporté) 006 ne porte plus l'identifiant réel du propriétaire mais `<UID_JULIEN>` (dépôt public) :
// le banc y pose un UUID inventé, le même que `vrm_reglages.proprietaire` qu'il range.
const PROPRIO = '0e000000-0000-4000-8000-00000000000f';
const U = {
  rien:        '10000000-0000-4000-8000-000000000001',
  actif:       '10000000-0000-4000-8000-000000000002',
  essaiStripe: '10000000-0000-4000-8000-000000000003',
  impayeFrais: '10000000-0000-4000-8000-000000000004',
  impayeVieux: '10000000-0000-4000-8000-000000000005',
  resilie:     '10000000-0000-4000-8000-000000000006',
  essaiEnCours:'10000000-0000-4000-8000-000000000007',
  essaiFini:   '10000000-0000-4000-8000-000000000008',
  essaiLong:   '10000000-0000-4000-8000-000000000009',   // fin rangée à +30 j, commencé il y a 4 j
  essaiFutur:  '10000000-0000-4000-8000-00000000000a',
  extActif:    '10000000-0000-4000-8000-00000000000b',   // offre Extension (10 €) : l'extension seule, VRM en aperçu
  extImpaye:   '10000000-0000-4000-8000-00000000000c',
  soloActif:   '10000000-0000-4000-8000-00000000000d',
  proActif:    '10000000-0000-4000-8000-00000000000e',
  proprio:     PROPRIO,
};
const ATTENDU_OUVERT = { rien: false, actif: true, essaiStripe: true, impayeFrais: true, impayeVieux: false, resilie: false,
  essaiEnCours: true, essaiFini: false, essaiLong: false, essaiFutur: false, extActif: false, extImpaye: false, soloActif: true, proActif: true, proprio: true };

const comme = (u) => `set role authenticated; set "request.jwt.claim.sub" = '${u}';`;
const essaie = (u, sql) => run(comme(u) + sql);

try {
  schemaProd(Q);
  Q(`create table auth.users (id uuid primary key);
     create table public.vinted_accounts (owner uuid not null, vinted_user_id text not null, data jsonb, primary key (owner, vinted_user_id));
     alter table public.vinted_accounts enable row level security;
     create policy tout on public.vinted_accounts for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
     grant select, insert, update, delete on public.vinted_accounts to authenticated, service_role;`);
  for (const f of ['005-abonnements.sql', '006-acces-abonnement.sql', '027-abonnement-apercu-et-parrainage.sql', '028-plans-solo-pro.sql', '030-solo-plateformes.sql']) {
    const r = run(lireMigration(f).replace(/<UID_JULIEN>/g, PROPRIO));
    if (!r.ok) { console.error(`Banc mal servi : ${f} ne s'applique pas — ${r.err.slice(0, 400)}`); process.exit(1); }
  }
  const r063 = run(fs.readFileSync(FICHIER, 'utf8'));
  dit(r063.ok, '063 s\'applique' + (r063.ok ? '' : ' — ' + r063.err.slice(0, 300)));
  const r063b = run(fs.readFileSync(FICHIER, 'utf8'));
  dit(r063b.ok, '063 se rejoue');

  Q(`insert into auth.users (id) values ${Object.values(U).map((u) => `('${u}')`).join(',')};
     insert into public.abonnements (owner, statut, impaye_depuis) values
       ('${U.actif}', 'active', null), ('${U.essaiStripe}', 'trialing', null),
       ('${U.impayeFrais}', 'past_due', now() - interval '2 days'), ('${U.impayeVieux}', 'past_due', now() - interval '20 days'),
       ('${U.resilie}', 'canceled', null);
     insert into public.abonnements (owner, statut, impaye_depuis, plan) values
       ('${U.extActif}', 'active', null, 'extension'), ('${U.extImpaye}', 'past_due', now() - interval '2 days', 'extension'),
       ('${U.soloActif}', 'active', null, 'solo'), ('${U.proActif}', 'active', null, 'pro'),
       ('${PROPRIO}', 'active', null, 'extension');
     insert into public.essais_sans_carte (owner, plan, debut, fin) values
       ('${U.essaiEnCours}', 'pro', now() - interval '1 day', now() + interval '2 days'),
       ('${U.essaiFini}', 'solo', now() - interval '5 days', now() - interval '2 days'),
       ('${U.essaiLong}', 'pro', now() - interval '4 days', now() + interval '26 days'),
       ('${U.essaiFutur}', 'pro', now() + interval '1 day', now() + interval '4 days');
     insert into public.app_data (owner, id, data) select u, 'ligne', '{"v":1}'::jsonb from unnest(array[${Object.values(U).map((u) => `'${u}'::uuid`).join(',')}]) u;
     insert into public.app_data (owner, id, data) select u, 'a_effacer', '{}'::jsonb from unnest(array[${Object.values(U).map((u) => `'${u}'::uuid`).join(',')}]) u;`);

  // ── Réglage à '0' (aujourd'hui) : tout le monde écrit.
  Q(`update public.vrm_reglages set valeur = '0' where cle = 'abonnement_obligatoire'`);
  for (const nom of ['rien', 'resilie', 'essaiFini', 'extActif']) {
    dit(essaie(U[nom], `insert into public.app_data (owner, id, data) values ('${U[nom]}', 'avant_ouverture', '{}');`).ok,
      `réglage à 0 : « ${nom} » écrit (personne n'est bridé avant l'ouverture)`);
  }
  dit(Q(comme(U.rien) + `select public.vrm_acces_ok()`) === 't', 'réglage à 0 : vrm_acces_ok() vrai pour un compte sans abonnement');

  // ── Réglage à '1' (paiements ouverts).
  Q(`update public.vrm_reglages set valeur = '1' where cle = 'abonnement_obligatoire'`);
  for (const [nom, u] of Object.entries(U)) {
    const attendu = ATTENDU_OUVERT[nom];
    const acc = Q(comme(u) + `select public.vrm_acces_ok()`) === 't';
    dit(acc === attendu, `réglage à 1 : vrm_acces_ok() de « ${nom} » = ${attendu}`);
    const app = Q(comme(u) + `select (public.vrm_acces()->>'acces')`) === 'true';
    dit(app === acc, `réglage à 1 : vrm_acces().acces de « ${nom} » = vrm_acces_ok()`);
    const ins = essaie(u, `insert into public.app_data (owner, id, data) values ('${u}', 'apres_ouverture', '{}');`).ok;
    dit(ins === attendu, `réglage à 1 : « ${nom} » ${attendu ? 'écrit' : "n'écrit pas"} (INSERT app_data)`);
    const maj = essaie(u, `update public.app_data set data = '{"v":2}' where owner = '${u}' and id = 'ligne' returning 1;`);
    const majFaite = maj.ok && maj.out.split('\n').includes('1');
    dit(majFaite === attendu, `réglage à 1 : « ${nom} » ${attendu ? 'modifie' : 'ne modifie pas'} SA ligne (UPDATE)`);
    const eff = essaie(u, `delete from public.app_data where owner = '${u}' and id = 'a_effacer' returning 1;`);
    const effFait = eff.ok && eff.out.split('\n').includes('1');
    dit(effFait === attendu, `réglage à 1 : « ${nom} » ${attendu ? 'efface' : "n'efface pas"} (DELETE)`);
    const va = essaie(u, `insert into public.vinted_accounts (owner, vinted_user_id, data) values ('${u}', 'v-${nom}', '{}');`).ok;
    dit(va === attendu, `réglage à 1 : « ${nom} » ${attendu ? 'écrit' : "n'écrit pas"} vinted_accounts`);
    dit(Q(comme(u) + `select count(*) from public.app_data where owner = '${u}' and id = 'ligne'`) === '1', `réglage à 1 : « ${nom} » lit SA ligne (aperçu)`);
  }
  // Le cloisonnement reste entier : un abonné ne lit pas les lignes d'un autre.
  dit(Q(comme(U.actif) + `select count(*) from public.app_data where owner <> '${U.actif}'`) === '0', 'un abonné ne lit que ses lignes');

  // ── Ce que le navigateur ne touche pas.
  dit(!essaie(U.rien, `select * from public.essais_sans_carte;`).ok, 'le navigateur ne lit pas essais_sans_carte');
  dit(!essaie(U.rien, `insert into public.essais_sans_carte (owner, plan, fin) values ('${U.rien}', 'pro', now() + interval '3 days');`).ok, 'le navigateur ne se pose pas d\'essai');
  dit(!essaie(U.rien, `insert into public.abonnements (owner, statut) values ('${U.rien}', 'active');`).ok, 'le navigateur ne se pose pas d\'abonnement');
  dit(!essaie(U.rien, `select * from public.quotas_gratuits;`).ok, 'le navigateur ne lit pas les quotas');
  dit(!essaie(U.rien, `select public.vrm_acces_pour('${U.actif}');`).ok, 'le navigateur ne demande pas l\'accès d\'un autre');
  dit(!run(`set role anon; select public.vrm_acces_ok();`).ok, 'anon n\'exécute pas vrm_acces_ok');
} catch (e) {
  dit(false, 'exception : ' + String(e.message || e).slice(0, 400));
}
console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
