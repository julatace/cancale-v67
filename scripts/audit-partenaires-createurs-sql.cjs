#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DE LA MIGRATION 069 — LES CRÉATEURS PARTENAIRES (22 déc.)
//  node scripts/audit-partenaires-createurs-sql.cjs            (le contrôle)
//  node scripts/audit-partenaires-createurs-sql.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  La 069 est EXÉCUTÉE pour de vrai, par-dessus la 043, sur un Postgres JETABLE qui imite la production
//  (scripts/agent-sql/supabase-min.sql). Aucune donnée réelle, aucune connexion à la vraie base ; la 069 n'est PAS
//  appliquée en production par ce script (geste de Julien). Ce qu'il prouve :
//    · elle s'installe et se rejoue ; aucun DELETE / TRUNCATE ; les seuls DROP sont des contraintes remplacées ;
//    · RLS activée ET forcée sur les trois tables neuves ; ni un visiteur ni un vendeur connecté ne les lit ni ne les
//      écrit ; le serveur lit, écrit, ne supprime pas ; `vrm_partenaire_acces` réservée au serveur ;
//    · la commission = floor(payé × taux / 100), taux 0 à 50, 0 € seulement à taux 0 ; « soi-même » accepté ;
//    · un code interne n'a ni accès ni compte de versement ; un compte VRM = un accès créateur au plus ;
//      fermé ⇔ raison ; un versement en suspens au plus par bénéficiaire ; « envoyé » ⇔ un `tr_…` ; la forme des clés ;
//    · `vrm_partenaire_acces(u)` rend EXACTEMENT ce que dit `etatAcces` (api/_lib/partenaires-suivi.js) sur 9 cas ;
//      `vrm_acces_pour(u)` ouvre VRM au créateur quand l'abonnement est obligatoire, et la 063 reste vraie sinon.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const M043 = path.join(RACINE, 'supabase/migrations/043-partenaires.sql');
const M069 = path.join(RACINE, 'supabase/migrations/069-partenaires-createurs.sql');
const M006 = path.join(RACINE, 'supabase/migrations/006-acces-abonnement.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, a, b, nom) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ')'); return s.split(a).join(b); };
const MUTATIONS = {
  'acces-pour-sans-createur': { sql: (s) => remplace(s, '  or public.vrm_partenaire_acces(u)\n', '', 'a') },
  'payant-apres-echeance': { sql: (s) => remplace(s, ' and c.paye_le < p.acces_echeance', '', 'b') },
  'annulee-compte': { sql: (s) => remplace(s, 'where c.partenaire = p.id and c.annulee_le is null and', 'where c.partenaire = p.id and', 'c') },
  'net-nul-compte': { sql: (s) => remplace(s, "                          and c.rembourse_centimes < c.facture_centimes\n                          and floor(c.montant_centimes::numeric * (c.facture_centimes - c.rembourse_centimes) / c.facture_centimes) > 0)))", ')))', 'd') },
  'ferme-ignore': { sql: (s) => remplace(s, ' and p.acces_ferme_le is null\n', '\n', 'e') },
  'interne-libre': { sql: (s) => remplace(remplace(s, "where p.acces_compte = u and p.type = 'createur' and", 'where p.acces_compte = u and', 'f'), "check (type = 'createur' or (acces_compte is null and acces_echeance is null and connect_compte is null))", 'check (true)', 'f2') },
  'transferts-lisibles': { apres: 'alter table public.partenaire_transferts no force row level security; alter table public.partenaire_transferts disable row level security; grant select on public.partenaire_transferts to authenticated;' },
  'connect-ecrit': { apres: 'grant insert on public.parrainage_connect to authenticated; create policy tout on public.parrainage_connect for all to authenticated using (true) with check (true);' },
  'fonction-ouverte': { apres: 'grant execute on function public.vrm_partenaire_acces(uuid) to authenticated;' },
  'deux-en-suspens': { sql: (s) => remplace(s, "create unique index if not exists partenaire_transferts_un_en_suspens on public.partenaire_transferts (partenaire) where etat in ('prepare', 'refuse', 'a-verifier');\n", '', 'g') },
  'montant-libre': { sql: (s) => remplace(s, "check (taux_pourcent is null or montant_centimes = floor(facture_centimes::numeric * taux_pourcent / 100))", 'check (true)', 'h') },
  'taux-sans-borne': { sql: (s) => remplace(s, 'check (taux_pourcent is null or taux_pourcent between 0 and 50)', 'check (true)', 'i') },
  'interne-avec-acces': { sql: (s) => remplace(s, "check (type = 'createur' or (acces_compte is null and acces_echeance is null and connect_compte is null))", 'check (true)', 'j') },
  'deux-acces-par-compte': { sql: (s) => remplace(s, 'create unique index if not exists partenaires_acces_compte_un on public.partenaires (acces_compte) where acces_compte is not null;\n', '', 'k') },
  'envoye-sans-transfert': { sql: (s) => remplace(s, "  check ((etat = 'envoye') = (transfert is not null))\n);\ncreate index if not exists partenaire_transferts_partenaire", "  check (true)\n);\ncreate index if not exists partenaire_transferts_partenaire", 'l') },
  'serveur-supprime': { apres: 'grant delete on public.partenaire_transferts to service_role;' },
};
if (args.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', maxBuffer: 64 << 20 });
    const n = (r.stdout.match(/^❌ /gm) || []).length;
    const saute = /NON exécuté|ancre introuvable/.test(r.stdout + r.stderr);
    const bon = r.status !== 0 && n > 0 && !saute;
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? n + ' rouge(s)' : saute ? 'non exécutée' : 'RESTE VERTE'}`);
    if (bon) for (const l of r.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 1)) console.log('      ' + l.slice(0, 180));
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

function trouverBin() {
  const avec = (d) => d && fs.existsSync(path.join(d, 'initdb')) && fs.existsSync(path.join(d, 'pg_ctl')) && fs.existsSync(path.join(d, 'postgres'));
  if (avec(process.env.PG_BIN)) return process.env.PG_BIN;
  try { const v = fs.readdirSync('/usr/lib/postgresql').filter((x) => avec(path.join('/usr/lib/postgresql', x, 'bin'))).sort((a, b) => Number(b) - Number(a)); if (v.length) return path.join('/usr/lib/postgresql', v[0], 'bin'); } catch (_) {}
  try { const d = execFileSync('pg_config', ['--bindir'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); if (avec(d)) return d; } catch (_) {}
  return null;
}
const BIN = trouverBin();
const PSQL = BIN && fs.existsSync(path.join(BIN, 'psql')) ? path.join(BIN, 'psql') : null;
if (!BIN || !PSQL) { console.log('❌ Postgres introuvable — audit NON exécuté. Installe postgresql (16+), ou donne PG_BIN=/chemin/vers/bin.'); process.exit(1); }
const ROOT = typeof process.getuid === 'function' && process.getuid() === 0;
let UIDG = null;
if (ROOT) {
  try { UIDG = { uid: Number(execFileSync('id', ['-u', 'postgres']).toString().trim()), gid: Number(execFileSync('id', ['-g', 'postgres']).toString().trim()) }; }
  catch (_) { console.log('❌ lancé en root sans utilisateur système « postgres » — audit NON exécuté.'); process.exit(1); }
}
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-createurs-sql-'));
if (ROOT) fs.chownSync(DIR, UIDG.uid, UIDG.gid);
const PORT = String(55432 + (process.pid % 3000));
const serveur = (cmd, a) => spawnSync(path.join(BIN, cmd), a, { encoding: 'utf8', ...(UIDG || {}) });
let demarre = false;
const arreter = () => { if (demarre) { serveur('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); demarre = false; } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (_) {} };
process.on('exit', arreter);
process.on('SIGINT', () => { arreter(); process.exit(1); });
{
  const r = serveur('initdb', ['-D', DIR + '/data', '-U', 'supabase_admin', '--auth=trust', '-E', 'UTF8', '--locale=C', '--no-sync']);
  if (r.status !== 0) { console.log('❌ initdb a échoué — audit NON exécuté : ' + (r.stderr || r.stdout).slice(0, 300)); process.exit(1); }
  const s = serveur('pg_ctl', ['-D', DIR + '/data', '-o', `-p ${PORT} -k ${DIR} -c listen_addresses='' -c fsync=off -c timezone=UTC`, '-l', DIR + '/journal', '-w', 'start']);
  if (s.status !== 0) { console.log('❌ Postgres ne démarre pas — audit NON exécuté : ' + (s.stderr || s.stdout).slice(0, 300)); process.exit(1); }
  demarre = true;
}
let DB = 'postgres';
const run = (sql, o = {}) => {
  const r = spawnSync(PSQL, ['-h', DIR, '-p', PORT, '-U', o.role || 'postgres', '-d', o.db || DB, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 64 << 20 });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
};
const Q = (sql, o = {}) => { const r = run(sql, o); if (!r.ok) throw new Error(r.err.slice(0, 400)); return r.out; };
const ADM = (sql) => Q(sql, { role: 'supabase_admin' });
const comme = (u) => `set role authenticated; set "request.jwt.claims" = '{"sub":"${u}","role":"authenticated"}';\n`;
const ANON = `set role anon; set "request.jwt.claims" = '{"role":"anon"}';\n`;
const SERV = `set role service_role; set "request.jwt.claims" = '{"role":"service_role"}';\n`;
const refuse = (sql) => { const r = run(sql); return !r.ok; };

const U = (i) => `11111111-0000-4000-8000-${String(i).padStart(12, '0')}`;
const P = (i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`;
const J = 86400000;

(async () => {
  console.log(`(Postgres jetable dans ${DIR}${MUTATION ? ' · MUTATION « ' + MUTATION + ' »' : ''})\n`);
  let SQL = fs.readFileSync(M069, 'utf8');
  const mut = MUTATION ? MUTATIONS[MUTATION] : null;
  if (MUTATION && !mut) { console.log('❌ mutation inconnue — audit NON exécuté'); process.exit(1); }
  try { if (mut && mut.sql) SQL = mut.sql(SQL); } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); }
  const S = await import(pathToFileURL(path.join(RACINE, 'api/_lib/partenaires-suivi.js')).href);

  await essaie('le fichier', () => {
    const sansComm = fs.readFileSync(M069, 'utf8').replace(/--[^\n]*/g, '');
    dit(!/\bdelete\b/i.test(sansComm) && !/\btruncate\b/i.test(sansComm), 'la 069 ne contient aucun DELETE ni TRUNCATE');
    const drops = sansComm.match(/\bdrop\b[^;]*/gi) || [];
    dit(drops.length === 2 && drops.every((d) => /^drop constraint if exists partenaire_commissions_(montant_centimes|annulee_raison)_check$/i.test(d.trim())), 'ses seuls DROP : deux contraintes de la 043 remplacées (montant fixe, raisons)', drops.join(' | '));
    dit(!/app_data|vinted_accounts|harvest_/i.test(sansComm), 'la 069 ne lit aucune donnée de vendeur');
  });
  const socle = await essaie('socle', () => {
    Q(`do $$ begin if not exists (select 1 from pg_roles where rolname = 'postgres') then create role postgres login nosuperuser bypassrls inherit; end if; end $$;\ncreate database socle owner postgres;`, { role: 'supabase_admin', db: 'postgres' });
    DB = 'socle';
    ADM(fs.readFileSync(MIN, 'utf8'));
    // Ce que la 069 lit de l'existant (006 · 063) : réduit à ses colonnes, la règle pure de la 006 telle quelle.
    const t006 = fs.readFileSync(M006, 'utf8');
    const regle = /create or replace function public\.vrm_regle_acces[\s\S]*?\n\$\$;/.exec(t006);
    if (!regle) throw new Error('vrm_regle_acces introuvable dans la 006');
    Q(`create table public.vrm_reglages (cle text primary key, valeur text);
create table public.abonnements (owner uuid primary key, statut text, impaye_depuis timestamptz, plan text);
create table public.essais_sans_carte (owner uuid primary key, debut timestamptz, fin timestamptz);
${regle[0]}`);
    const r = run(fs.readFileSync(M043, 'utf8'));
    if (!r.ok) throw new Error('043 : ' + r.err);
    return true;
  });
  if (!socle) { console.log('\n❌ socle impossible — audit NON exécuté'); process.exit(1); }
  const installe = await essaie('installation', () => {
    const r = run(SQL);
    if (!r.ok) throw new Error(r.err);
    const r2 = run(SQL);
    dit(r2.ok, 'la 069 se rejoue sans erreur', r2.err);
    if (mut && mut.apres) ADM(mut.apres);
    return true;
  });
  if (!installe) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }

  const NOW = Date.parse(Q('select extract(epoch from now()) * 1000')) || Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  let nJ = 0;
  const partenaire = (o) => Q(SERV + `insert into public.partenaires (id, code, nom, jeton_empreinte, type, acces_compte, acces_echeance, acces_ferme_le, acces_raison)
    values ('${o.id}', '${o.code}', '${o.code}', '${(++nJ).toString(16).padStart(64, '0')}', '${o.type || 'createur'}', ${o.compte ? `'${o.compte}'` : 'null'}, ${o.ech != null ? `'${iso(o.ech)}'` : 'null'}, ${o.ferme ? `'${iso(o.ferme)}', 'proprietaire'` : 'null, null'});`);
  let nF = 0;
  const commission = (o) => {
    const f = o.facture || 2000, taux = o.taux === undefined ? 20 : o.taux;
    const m = o.montant === undefined ? Math.floor(f * taux / 100) : o.montant;
    const paye = o.paye;
    return SERV + `insert into public.partenaire_commissions (facture, partenaire, filleul, montant_centimes, facture_centimes, rembourse_centimes, paye_le, mois, due_le, taux_pourcent${o.annulee ? ', annulee_le, annulee_raison' : ''})
      values ('in_s${++nF}', '${o.p}', '${o.filleul || U(500 + nF)}', ${m}, ${f}, ${o.rembourse || 0}, '${iso(paye)}', '${new Date(paye).toISOString().slice(0, 7)}', '${iso(paye + 14 * J)}', ${taux === null ? 'null' : taux}${o.annulee ? `, '${iso(paye + J)}', '${o.annulee}'` : ''});`;
  };

  await essaie('RLS et droits', () => {
    for (const t of ['partenaire_transferts', 'parrainage_connect', 'parrainage_transferts']) {
      const r = Q(`select relrowsecurity::text || relforcerowsecurity::text from pg_class where oid = 'public.${t}'::regclass`);
      dit(r === 'truetrue', `${t} : RLS activée et forcée`, r);
      dit(refuse(ANON + `select count(*) from public.${t}`) && refuse(comme(U(1)) + `select count(*) from public.${t}`), `${t} : ni un visiteur ni un vendeur connecté ne la lit`);
    }
    dit(refuse(comme(U(1)) + `insert into public.parrainage_connect (parrain, connect_compte) values ('${U(1)}', 'acct_X1')`), 'un vendeur connecté n’écrit pas son propre compte de versement (seul le serveur)');
    dit(refuse(comme(U(1)) + `select public.vrm_partenaire_acces('${U(1)}')`) && refuse(ANON + `select public.vrm_partenaire_acces('${U(1)}')`), '`vrm_partenaire_acces` : serveur seul');
    dit(!refuse(SERV + `select public.vrm_partenaire_acces('${U(1)}')`), 'le serveur l’appelle');
  });

  await essaie('les règles des lignes', () => {
    partenaire({ id: P(1), code: 'NINA', compte: U(1), ech: NOW + 10 * J });
    dit(!refuse(commission({ p: P(1), facture: 2499, taux: 20, paye: NOW - J })), '20 % de 24,99 € = 4,99 € : accepté');
    dit(refuse(commission({ p: P(1), facture: 2499, taux: 20, montant: 500, paye: NOW - J })), '5,00 € pour 20 % de 24,99 € : refusé (jamais au-dessus du taux, centime inférieur)');
    dit(refuse(commission({ p: P(1), facture: 2000, taux: 51, paye: NOW - J })), 'un taux de 51 % : refusé');
    dit(refuse(commission({ p: P(1), facture: 2000, taux: 20, montant: 0, paye: NOW - J })), '0 € à 20 % : refusé');
    dit(!refuse(commission({ p: P(1), facture: 2000, taux: 0, montant: 0, paye: NOW - J })), '0 € à 0 % (code interne) : accepté');
    dit(!refuse(commission({ p: P(1), facture: 2000, taux: 20, paye: NOW - J, annulee: 'soi-meme' })), 'une commission annulée « soi-même » : acceptée');
    dit(refuse(SERV + `insert into public.partenaires (id, code, nom, jeton_empreinte, type, acces_echeance) values ('${P(9)}', 'INT9', 'Interne neuf', '${'f'.repeat(64)}', 'interne', now())`), 'un code interne avec un accès gratuit : refusé');
    dit(refuse(SERV + `insert into public.partenaires (id, code, nom, jeton_empreinte, acces_compte) values ('${P(8)}', 'BIS8', 'Bis huit', '${'e'.repeat(64)}', '${U(1)}')`), 'un compte VRM qui a déjà un accès créateur n’en prend pas un second');
    dit(refuse(SERV + `update public.partenaires set acces_ferme_le = now() where id = '${P(1)}'`), 'fermé sans raison : refusé');
    const tr = (cle, etat, transfert = null) => SERV + `insert into public.partenaire_transferts (cle, partenaire, centimes, mois, etat, transfert) values ('${cle}', '${P(1)}', 5600, '[]', '${etat}', ${transfert ? `'${transfert}'` : 'null'})`;
    dit(!refuse(tr('vrm-pt-a1-1-5600', 'prepare')), 'un versement préparé : accepté');
    dit(refuse(tr('vrm-pt-a1-2-5600', 'refuse')), 'un second versement en suspens pour le même créateur : refusé');
    dit(refuse(tr('vrm-pt-a1-3-5600', 'envoye')), '« envoyé » sans transfert Stripe : refusé');
    dit(refuse(tr('autre-cle', 'abandonne')), 'une clé d’une autre forme : refusée');
    dit(refuse(SERV + `delete from public.partenaire_transferts`), 'le serveur ne supprime pas un versement');
  });

  await essaie('LA règle de l’accès = etatAcces', () => {
    // [nom, partenaire, commissions] — la base et la règle JS jugent les mêmes lignes.
    const cas = [
      ['avant l’échéance, aucun payant', { ech: NOW + 5 * J }, []],
      ['échéance passée, aucun payant', { ech: NOW - J }, []],
      ['payant AVANT l’échéance', { ech: NOW - J }, [{ paye: NOW - 3 * J }]],
      ['payant APRÈS l’échéance', { ech: NOW - 5 * J }, [{ paye: NOW - 2 * J }]],
      ['seul payant remboursé en entier', { ech: NOW - J }, [{ paye: NOW - 3 * J, annulee: 'remboursement' }]],
      ['seul payant « soi-même »', { ech: NOW - J }, [{ paye: NOW - 3 * J, annulee: 'soi-meme' }]],
      ['remboursement partiel', { ech: NOW - J }, [{ paye: NOW - 3 * J, rembourse: 500 }]],
      ['rendu presque en entier (commission nette 0 €)', { ech: NOW - J }, [{ paye: NOW - 3 * J, rembourse: 1996 }]],
      ['fermé par Julien', { ech: NOW + 5 * J, ferme: NOW - J }, []],
      ['code interne (même s’il portait un compte et une échéance)', { ech: NOW + 5 * J, type: 'interne' }, []],
    ];
    cas.forEach(([nom, p, coms], i) => {
      const id = P(100 + i), compte = U(100 + i);
      // Un interne avec compte et échéance est refusé par la base (contrainte) : on essaie quand même, la règle doit dire non.
      try { partenaire({ id, code: 'CAS' + i, compte, ech: p.ech, ferme: p.ferme, type: p.type }); } catch (e) { if (p.type !== 'interne') throw e; }
      const lignes = coms.map((c) => ({ partenaire: id, facture_centimes: 2000, montant_centimes: 400, rembourse_centimes: c.rembourse || 0, paye_le: iso(c.paye), annulee_le: c.annulee ? iso(c.paye + J) : null, annulee_raison: c.annulee || null }));
      for (const c of coms) Q(commission({ p: id, paye: c.paye, rembourse: c.rembourse, annulee: c.annulee }));
      const base = Q(SERV + `select public.vrm_partenaire_acces('${compte}')`) === 't';
      const js = ['ouvert', 'confirme'].includes(S.etatAcces({ id, type: p.type || 'createur', acces_compte: compte, acces_echeance: p.ech != null ? iso(p.ech) : null, acces_ferme_le: p.ferme ? iso(p.ferme) : null }, lignes, NOW).etat);
      const attendu = [true, false, true, false, false, false, true, false, false, false][i];
      dit(base === js && base === attendu, `${nom} : la base dit ${base ? 'oui' : 'non'}, etatAcces dit ${js ? 'oui' : 'non'}`);
    });
  });

  await essaie('vrm_acces_pour', () => {
    Q(SERV + `insert into public.vrm_reglages (cle, valeur) values ('abonnement_obligatoire', '1'), ('proprietaire', '${U(999)}')`, { role: 'postgres' });
    dit(Q(SERV + `select public.vrm_acces_pour('${U(100)}')`) === 't', 'abonnement obligatoire : le créateur avant l’échéance a accès à VRM (sans abonnement)');
    dit(Q(SERV + `select public.vrm_acces_pour('${U(101)}')`) === 'f', 'échéance passée sans payant : plus d’accès');
    dit(Q(SERV + `select public.vrm_acces_pour('${U(777)}')`) === 'f', 'un compte quelconque : pas d’accès');
    Q(`insert into public.abonnements (owner, statut, plan) values ('${U(778)}', 'active', 'pro')`);
    dit(Q(SERV + `select public.vrm_acces_pour('${U(778)}')`) === 't' && Q(SERV + `select public.vrm_acces_pour('${U(999)}')`) === 't', 'la 063 reste vraie : un abonné actif, le propriétaire');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
