#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ACCÈS OFFERT AUX TESTEURS (12 déc.)
//  node scripts/audit-acces-offerts.cjs            (l'audit)
//  node scripts/audit-acces-offerts.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
//
//  A. LA BASE (migration 062) sur un PostgreSQL JETABLE (scripts/_pg-jetable.cjs, jamais Supabase), après 005,
//     006 et 027 telles quelles, avec les droits par défaut de Supabase (tout table / fonction neuve est ouverte
//     à anon et authenticated tant qu'on ne la ferme pas) :
//     A1 abonnement obligatoire : un testeur offert (date à venir) a l'accès — il ÉCRIT ses lignes ; un vendeur
//        sans rien reste à l'aperçu (lit, n'écrit pas) ; échu ⇒ l'aperçu ; retiré ⇒ l'aperçu ;
//     A2 le navigateur du testeur (authenticated, SA session) ne lit ni n'écrit `acces_offerts`, ne peut appeler
//        ni offrir, ni retirer, ni lister — anon non plus ; `vrm_acces_pour` reste au serveur ;
//     A3 la clé de service : adresse inconnue ⇒ « inconnu », propriétaire ⇒ refusé, date passée ou à plus de
//        400 jours ⇒ refusée, prolonger, rendre après un retrait ; la liste ;
//     A4 rien ne change pour les autres : abonnement facultatif ⇒ tout le monde entre ; propriétaire ⇒ entre ;
//        un abonné Stripe actif ⇒ entre ; `vrm_acces()` ne dit la date qu'au testeur lui-même ;
//     A5 la 062 se rejoue sans erreur.
//  B. LA ROUTE (api/compte.js `mode=acces-offerts`, EXÉCUTÉE avec un faux PostgREST) : un vendeur ⇒ 403 et
//     AUCUN appel à la base ; propriétaire pas su ⇒ 503 ; Julien ⇒ la fonction, par la clé de service ;
//     062 absente ⇒ « pas installé », rien ne casse ; `mode=abonnement` rend `offert` et le niveau Pro au
//     testeur, sans essai gratuit, même avec editeur.js vide ; un vendeur ordinaire : rien de changé.
//  C. L'ÉCRAN (src/abonnement/etatAbonnement.js) : offert ⇒ état « offert », jamais en lecture seule ; base
//     fermée (échu, retiré) ⇒ l'aperçu comme tout le monde, même si `offert` traîne dans la réponse.
//  Aucune donnée réelle (dépôt PUBLIC) : des comptes inventés.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE_DEPOT = path.join(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE || RACINE_DEPOT;
const args = process.argv.slice(2);

// ── --prouve : chaque mutation dans une COPIE doit rougir ────────────────────
const MUTATIONS = {
  'sql-sans-echeance': ['supabase/migrations/062-acces-offerts.sql', "              where o.owner = u and o.revoque_le is null and o.jusqu_au > now())\n$$;", "              where o.owner = u and o.revoque_le is null)\n$$;"],
  'sql-sans-retrait': ['supabase/migrations/062-acces-offerts.sql', "              where o.owner = u and o.revoque_le is null and o.jusqu_au > now())\n$$;", "              where o.owner = u and o.jusqu_au > now())\n$$;"],
  'sql-offrir-au-navigateur': ['supabase/migrations/062-acces-offerts.sql', "grant execute on function public.vrm_offrir_acces(text, timestamptz, text) to service_role;", "grant execute on function public.vrm_offrir_acces(text, timestamptz, text) to service_role, authenticated;"],
  'sql-table-ouverte': ['supabase/migrations/062-acces-offerts.sql', "alter table public.acces_offerts enable row level security;\nalter table public.acces_offerts force row level security;\nrevoke all on public.acces_offerts from public, anon, authenticated;", ''],
  'sql-proprietaire-offert': ['supabase/migrations/062-acces-offerts.sql', "    return json_build_object('ok', false, 'raison', 'proprietaire');\n", "    null;\n"],
  'route-sans-proprietaire': ['api/_lib/acces-offerts.js', "  if (String(proprietaire).toLowerCase() !== String(utilisateur.id || '').toLowerCase()) return { http: 403, corps: { ok: false, raison: 'proprietaire' } };\n", ''],
  'route-pas-su-ouvre': ['api/_lib/acces-offerts.js', "  if (!proprietaire) return { http: 503, corps: { ok: false, raison: 'pas-su' } };\n  if (String(proprietaire)", "  if (proprietaire && String(proprietaire)"],
  'ecran-offert-meme-ferme': ['src/abonnement/etatAbonnement.js', "typeof x.offert.jusquAu === 'string' && x.acces === true && !x.peutGerer", "typeof x.offert.jusquAu === 'string' && !x.peutGerer"],
  'abonnement-sans-offert': ['api/compte.js', "    offert: offert ? { jusquAu: offert } : null,\n", ''],
};
if (args.includes('--prouve')) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-acces-offerts-'));
  let rouges = 0;
  try {
    for (const d of ['api', 'src', 'public/legal', 'supabase/migrations']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(base, d), { recursive: true, filter: (s) => !/node_modules|\.png$|\.jpe?g$|\.woff2?$|\.mp4$|\.zip$/.test(s) });
    fs.mkdirSync(path.join(base, 'scripts'), { recursive: true });
    for (const f of ['_pg-jetable.cjs']) fs.copyFileSync(path.join(RACINE_DEPOT, 'scripts', f), path.join(base, 'scripts', f));
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(base, 'package.json'));
    fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(base, 'node_modules'), 'dir');
    const lancer = () => spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base }, maxBuffer: 64 << 20 });
    const temoin = lancer();
    const rt = (temoin.stdout.match(/^❌ /gm) || []).length;
    console.log(`${temoin.status === 0 && !rt ? '✅' : '❌'} témoin : la copie non mutée est verte (${rt} rouge(s))`);
    if (temoin.status !== 0 || rt) { console.log(temoin.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 5).join('\n') + temoin.stderr.slice(0, 600)); process.exit(1); }
    for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
      const cible = path.join(base, fichier);
      const origine = fs.readFileSync(cible, 'utf8');
      const n = origine.split(a).length - 1;
      if (n !== 1) { console.log(`❌ mutation « ${nom} » → ancre introuvable (${n})`); continue; }
      fs.writeFileSync(cible, origine.split(a).join(b));
      const r = lancer();
      fs.writeFileSync(cible, origine);
      const k = (r.stdout.match(/^❌ /gm) || []).length;
      const bon = r.status !== 0 && k > 0;
      if (bon) rouges++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? k + ' rouge(s)' : 'RESTE VERTE'}`);
      if (bon) for (const l of r.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 2)) console.log('      ' + l.slice(0, 200));
    }
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).slice(0, 260) : '')); };
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} audit-acces-offerts : ${ok} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0); };

const MIG = path.join(RACINE, 'supabase', 'migrations', '062-acces-offerts.sql');
const LIB = path.join(RACINE, 'api', '_lib', 'acces-offerts.js');
const presents = fs.existsSync(MIG) && fs.existsSync(LIB);
dit(fs.existsSync(MIG), 'la migration 062 (acces_offerts) existe');
dit(fs.existsSync(LIB), 'la route api/_lib/acces-offerts.js existe');
if (!presents) fin();

// Comptes INVENTÉS.
const JULIEN = 'aaaaaaaa-1111-4111-8111-000000000001';
const TESTEUR = 'bbbbbbbb-2222-4222-8222-000000000002';
const ECHU = 'cccccccc-3333-4333-8333-000000000003';
const RETIRE = 'dddddddd-4444-4444-8444-000000000004';
const VENDEUR = 'eeeeeeee-5555-4555-8555-000000000005';
const ABONNE = 'ffffffff-6666-4666-8666-000000000006';
const NOUVEAU = '12121212-7777-4777-8777-000000000007';
const MAIL = { [JULIEN]: 'proprio@exemple.test', [TESTEUR]: 'testeur@exemple.test', [ECHU]: 'echu@exemple.test', [RETIRE]: 'retire@exemple.test', [VENDEUR]: 'vendeur@exemple.test', [ABONNE]: 'abonne@exemple.test', [NOUVEAU]: 'Nouveau@Exemple.test' };

// ════════════════════════════════════════════════════════════════════════════
// A. LA BASE
// ════════════════════════════════════════════════════════════════════════════
function partieSql() {
  const { demarrer, schemaProd } = require(path.join(RACINE, 'scripts', '_pg-jetable.cjs'));
  let pg;
  try { pg = demarrer('vrm-acces-offerts-'); } catch (e) { dit(false, 'PostgreSQL jetable démarre', e.message); return; }
  const { Q, run } = pg;
  const lire = (f) => fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', f), 'utf8');
  try {
    schemaProd(Q);
    Q(`create table auth.users (id uuid primary key, email text);
       create table public.vinted_accounts (owner uuid not null, vinted_user_id text, primary key (owner, vinted_user_id));
       alter table public.vinted_accounts enable row level security;
       create policy tout on public.vinted_accounts for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
       grant select, insert, update, delete on public.vinted_accounts to authenticated, service_role;
       -- Les droits PAR DÉFAUT de Supabase : toute table ou fonction neuve est ouverte à anon et authenticated.
       alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
       alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
       insert into auth.users (id, email) values ${Object.entries(MAIL).map(([id, e]) => `('${id}', '${e}')`).join(', ')};`);
    for (const f of ['005-abonnements.sql', '006-acces-abonnement.sql', '027-abonnement-apercu-et-parrainage.sql']) {
      const r = run(lire(f));
      if (!r.ok) { dit(false, `${f} s'applique (base de départ)`, r.err.slice(0, 300)); return; }
    }
    Q(`update public.vrm_reglages set valeur = '${JULIEN}' where cle = 'proprietaire';
       insert into public.abonnements (owner, statut) values ('${ABONNE}', 'active');`);
    const r62 = run(fs.readFileSync(MIG, 'utf8'));
    dit(r62.ok, 'A0 la 062 s’applique après 005, 006, 027', r62.ok ? '' : r62.err.slice(0, 400));
    if (!r62.ok) return;
    const r62b = run(fs.readFileSync(MIG, 'utf8'));
    dit(r62b.ok, 'A5 la 062 se rejoue sans erreur', r62b.ok ? '' : r62b.err.slice(0, 300));

    // Comme vendeur connecté (le navigateur) : rôle authenticated + SA session.
    const commeVendeur = (uid, sql) => run(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);\n${sql}`);
    const commeAnon = (sql) => run(`set role anon;\n${sql}`);
    const commeService = (sql) => run(`set role service_role;\n${sql}`);
    const json = (r) => { try { return JSON.parse(r.out.split('\n').filter(Boolean).pop()); } catch (_) { return null; } };
    const offrir = (email, quand, note = null) => json(commeService(`select public.vrm_offrir_acces(${email === null ? 'null' : `'${email}'`}, ${quand}, ${note === null ? 'null' : `'${note}'`});`));

    // ── A3 les gestes de Julien (clé de service) ──
    const ok1 = offrir('Testeur@Exemple.test ', "now() + interval '30 days'", 'bêta');
    dit(ok1 && ok1.ok === true && ok1.owner === TESTEUR, 'A3 offrir : l’adresse d’un compte existant (casse et espaces ignorés) ⇒ CE compte', JSON.stringify(ok1));
    const inc = offrir('personne@exemple.test', "now() + interval '30 days'");
    dit(inc && inc.ok === false && inc.raison === 'inconnu', 'A3 adresse sans compte VRM ⇒ « inconnu », rien d’écrit', JSON.stringify(inc));
    const pro = offrir(MAIL[JULIEN], "now() + interval '30 days'");
    dit(pro && pro.ok === false && pro.raison === 'proprietaire', 'A3 le compte propriétaire ⇒ refusé', JSON.stringify(pro));
    const passe = offrir(MAIL[ECHU], "now() - interval '1 day'");
    const loin = offrir(MAIL[ECHU], "now() + interval '500 days'");
    dit(passe && passe.raison === 'date' && loin && loin.raison === 'date', 'A3 date passée ou à plus de 400 jours ⇒ refusée', JSON.stringify([passe, loin]));
    const adr = offrir('pas-une-adresse', "now() + interval '30 days'");
    dit(adr && adr.raison === 'adresse', 'A3 adresse illisible ⇒ refusée', JSON.stringify(adr));
    // L'échu : posé directement (la fonction refuse une date passée), puis le retiré, puis l'arrivée tardive.
    Q(`insert into public.acces_offerts (owner, jusqu_au) values ('${ECHU}', now() - interval '1 hour');`);
    offrir(MAIL[RETIRE], "now() + interval '30 days'");
    const ret = json(commeService(`select public.vrm_retirer_acces('${RETIRE}');`));
    dit(ret && ret.ok === true && ret.retire === 1, 'A3 retirer ⇒ une ligne marquée retirée (gardée)', JSON.stringify(ret));
    const ret2 = json(commeService(`select public.vrm_retirer_acces('${RETIRE}');`));
    dit(ret2 && ret2.retire === 0, 'A3 retirer deux fois ⇒ rien de plus', JSON.stringify(ret2));
    const nRet = Q(`select count(*) from public.acces_offerts where owner = '${RETIRE}' and revoque_le is not null`);
    dit(nRet === '1', 'A3 la ligne retirée reste (rien n’est effacé)', nRet);
    const liste = commeService(`select owner || '|' || coalesce(email,'') || '|' || actif from public.vrm_acces_offerts_liste();`);
    dit(liste.ok && liste.out.includes(`${TESTEUR}|testeur@exemple.test|true`) && liste.out.includes(`${ECHU}|echu@exemple.test|false`) && liste.out.includes(`${RETIRE}|retire@exemple.test|false`),
      'A3 la liste : chaque testeur, son adresse, actif ou non', liste.out.replace(/\n/g, ' ; '));

    // ── A1 abonnement OBLIGATOIRE ──
    Q(`update public.vrm_reglages set valeur = '1' where cle = 'abonnement_obligatoire';`);
    const acces = (u) => commeService(`select public.vrm_acces_pour('${u}');`).out;
    dit(acces(TESTEUR) === 't', 'A1 testeur offert (date à venir) ⇒ accès');
    dit(acces(ECHU) === 'f', 'A1 testeur échu ⇒ plus d’accès (l’aperçu)');
    dit(acces(RETIRE) === 'f', 'A1 testeur retiré ⇒ plus d’accès (l’aperçu)');
    dit(acces(VENDEUR) === 'f', 'A1 vendeur sans abonnement ni offre ⇒ pas d’accès (inchangé)');
    const ecrit = (u) => commeVendeur(u, `insert into public.app_data (owner, id, data) values ('${u}', 'banc_${u.slice(0, 4)}', '{}'::jsonb);`);
    const eT = ecrit(TESTEUR);
    dit(eT.ok, 'A1 le testeur ÉCRIT ses lignes (la base le laisse agir)', eT.err.slice(0, 160));
    const eV = ecrit(VENDEUR), eE = ecrit(ECHU), eR = ecrit(RETIRE);
    dit(!eV.ok && !eE.ok && !eR.ok, 'A1 vendeur, échu, retiré : AUCUNE écriture (RLS)', [eV, eE, eR].map((x) => x.ok ? 'écrit !' : 'refusé').join(', '));
    Q(`insert into public.app_data (owner, id, data) values ('${ECHU}', 'deja', '{}'::jsonb);`);
    const lu = commeVendeur(ECHU, `select count(*) from public.app_data;`);
    dit(lu.ok && lu.out.split('\n').pop() === '1', 'A1 l’échu LIT toujours ses lignes (l’aperçu, 027)', lu.out + lu.err.slice(0, 120));
    const aT = json(commeVendeur(TESTEUR, `select public.vrm_acces();`));
    dit(aT && aT.acces === true && typeof aT.offert_jusqu_au === 'string', 'A1 vrm_acces() du testeur : acces = true et SA date', JSON.stringify(aT));
    const aE = json(commeVendeur(ECHU, `select public.vrm_acces();`));
    dit(aE && aE.acces === false && aE.lecture === true && aE.offert_jusqu_au === null, 'A1 vrm_acces() de l’échu : fermé, lecture, aucune date', JSON.stringify(aE));
    // Rendre l'accès après un retrait.
    offrir(MAIL[RETIRE], "now() + interval '10 days'");
    dit(acces(RETIRE) === 't', 'A3 « Rendre l’accès » après un retrait ⇒ accès de nouveau');
    // Prolonger.
    offrir(MAIL[TESTEUR], "now() + interval '200 days'");
    const n200 = Q(`select (jusqu_au > now() + interval '199 days')::text from public.acces_offerts where owner = '${TESTEUR}'`);
    dit(n200 === 'true', 'A3 prolonger : la nouvelle date remplace l’ancienne', n200);

    // ── A2 le navigateur ne peut RIEN sur la table ni les gestes ──
    const tentatives = {
      'lire la table': `select count(*) from public.acces_offerts;`,
      's’offrir une ligne': `insert into public.acces_offerts (owner, jusqu_au) values ('${VENDEUR}', now() + interval '300 days');`,
      'prolonger la sienne': `update public.acces_offerts set jusqu_au = now() + interval '300 days';`,
      'appeler vrm_offrir_acces': `select public.vrm_offrir_acces('${MAIL[VENDEUR]}', now() + interval '30 days', null);`,
      'appeler vrm_retirer_acces': `select public.vrm_retirer_acces('${TESTEUR}');`,
      'appeler la liste': `select * from public.vrm_acces_offerts_liste();`,
      'appeler vrm_acces_pour': `select public.vrm_acces_pour('${VENDEUR}');`,
    };
    for (const [quoi, sql] of Object.entries(tentatives)) {
      const v = commeVendeur(VENDEUR, sql), a = commeAnon(sql);
      // « lire la table » : refusé, ou 0 ligne (aucune politique) — jamais une ligne.
      const vOk = !v.ok || (quoi === 'lire la table' && v.out.split('\n').pop() === '0');
      dit(vOk && !a.ok, `A2 navigateur (vendeur avec SA session, et anon) ne peut pas ${quoi}`, `vendeur ${v.ok ? 'PASSE ' + v.out.split('\n').pop() : 'refusé'} · anon ${a.ok ? 'PASSE' : 'refusé'}`);
    }
    dit(acces(VENDEUR) === 'f', 'A2 après ces tentatives, le vendeur n’a toujours pas d’accès');
    const nV = Q(`select count(*) from public.acces_offerts where owner = '${VENDEUR}'`);
    dit(nV === '0', 'A2 aucune ligne offerte au vendeur', nV);
    const aV = json(commeVendeur(VENDEUR, `select public.vrm_acces();`));
    dit(aV && aV.offert_jusqu_au === null && aV.acces === false, 'A4 vrm_acces() d’un autre vendeur ne dit RIEN des testeurs', JSON.stringify(aV));

    // ── A4 rien ne change pour les autres ──
    dit(acces(ABONNE) === 't', 'A4 abonné Stripe actif ⇒ accès (inchangé)');
    dit(acces(JULIEN) === 't', 'A4 propriétaire ⇒ accès (inchangé)');
    Q(`update public.vrm_reglages set valeur = '0' where cle = 'abonnement_obligatoire';`);
    dit([TESTEUR, ECHU, VENDEUR, ABONNE, JULIEN, NOUVEAU].every((u) => acces(u) === 't'), 'A4 abonnement facultatif (aujourd’hui) ⇒ tout le monde entre, comme avant');
  } finally { try { pg.arreter(); } catch (_) {} }
}

// ════════════════════════════════════════════════════════════════════════════
// B. LA ROUTE, EXÉCUTÉE
// ════════════════════════════════════════════════════════════════════════════
async function partieRoute() {
  const jetonDe = (id) => 'jt.x.' + id;
  const etat = { fn: new Set(['vrm_acces_offerts_liste', 'vrm_offrir_acces', 'vrm_retirer_acces']), appels: [], proprio: JULIEN, offertA: { [TESTEUR]: '2027-01-31T22:59:59.000Z' } };
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url), h = opts.headers || {};
    const bearer = String(h.Authorization || '').replace('Bearer ', '');
    const service = String(h.apikey || '') === 'sb_secret_banc';
    if (u.includes('/auth/v1/user')) { const id = bearer.startsWith('jt.x.') ? bearer.slice(5) : ''; return MAIL[id] ? rep({ id, email: MAIL[id] }) : rep({ msg: 'invalid' }, 401); }
    if (u.includes('/rest/v1/rpc/vrm_acces') && !/vrm_acces_/.test(u)) {
      const id = bearer.slice(5);
      if (!MAIL[id]) return rep({}, 401);
      const offert = etat.offertA[id] || null;
      return rep({ obligatoire: true, proprietaire: id === JULIEN, acces: id === JULIEN || !!offert, lecture: true, ...(etat.sans062 ? {} : { offert_jusqu_au: offert }) });
    }
    const m = /\/rest\/v1\/rpc\/(vrm_acces_offerts_liste|vrm_offrir_acces|vrm_retirer_acces)/.exec(u);
    if (m) {
      etat.appels.push({ fn: m[1], service, corps: opts.body || '' });
      if (!service) return rep({ code: '42501', message: 'permission denied' }, 403);
      if (!etat.fn.has(m[1])) return rep({ code: 'PGRST202', message: 'Could not find the function' }, 404);
      if (m[1] === 'vrm_acces_offerts_liste') return rep([{ owner: TESTEUR, email: MAIL[TESTEUR], jusqu_au: '2027-01-31T22:59:59Z', note: 'bêta', offert_le: '2026-12-12T10:00:00Z', revoque_le: null, actif: true }]);
      if (m[1] === 'vrm_offrir_acces') { const b = JSON.parse(opts.body || '{}'); return rep(b.p_email === 'personne@exemple.test' ? { ok: false, raison: 'inconnu' } : { ok: true, owner: NOUVEAU }); }
      return rep({ ok: true, retire: 1 });
    }
    if (u.includes('/rest/v1/vrm_reglages')) { etat.appels.push({ fn: 'vrm_reglages', service }); return service && etat.proprio ? rep([{ valeur: etat.proprio }]) : rep([]); }
    if (u.includes('/rest/v1/abonnements')) return rep([]);
    if (u.includes('/rest/v1/vinted_accounts')) return rep([]);
    if (u.includes('/rest/v1/essais_gratuits')) return rep([]);
    if (u.includes('/rest/v1/')) return rep([]);
    return rep({}, 404);
  };
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.VRM_OWNER_UID; delete process.env.STRIPE_SECRET_KEY;
  let compte;
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { dit(false, 'B api/compte.js se charge', e.message); return; }
  const faireRes = () => { const r = { code: null, corps: null, entetes: {} }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = (k, v) => { r.entetes[k.toLowerCase()] = v; }; r.end = () => r; return r; };
  const req = ({ method = 'GET', mode, id, corps = null }) => {
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps), 'utf8');
    return { method, query: { mode }, headers: id ? { authorization: 'Bearer ' + jetonDe(id), Authorization: 'Bearer ' + jetonDe(id) } : {}, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
  };
  const appel = async (o) => { const r = faireRes(); await compte(req(o), r); return r; };
  const dans30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);

  // Un vendeur (même le testeur lui-même) : 403, aucune fonction appelée.
  for (const qui of [VENDEUR, TESTEUR]) {
    etat.appels = [];
    const r = await appel({ method: 'POST', mode: 'acces-offerts', id: qui, corps: { action: 'offrir', email: MAIL[qui], jusquAu: dans30 } });
    const fnAppelee = etat.appels.some((a) => a.fn !== 'vrm_reglages');
    dit(r.code === 403 && !fnAppelee, `B ${qui === TESTEUR ? 'le testeur' : 'un vendeur'} essaie de s'offrir l'accès ⇒ 403, aucune écriture tentée`, `${r.code} ${JSON.stringify(r.corps)} appels=${etat.appels.map((a) => a.fn).join(',')}`);
    const g = await appel({ method: 'GET', mode: 'acces-offerts', id: qui });
    dit(g.code === 403, `B ${qui === TESTEUR ? 'le testeur' : 'un vendeur'} ne lit pas la liste ⇒ 403`, g.code);
  }
  const sans = await appel({ method: 'GET', mode: 'acces-offerts' });
  dit(sans.code === 401, 'B sans session ⇒ 401', sans.code);
  // Propriétaire pas su ⇒ 503, rien n'est écrit.
  etat.proprio = null; etat.appels = [];
  const ps = await appel({ method: 'POST', mode: 'acces-offerts', id: VENDEUR, corps: { action: 'offrir', email: MAIL[VENDEUR], jusquAu: dans30 } });
  dit(ps.code === 503 && !etat.appels.some((a) => a.fn !== 'vrm_reglages'), 'B propriétaire pas su ⇒ 503, aucune écriture', `${ps.code} ${etat.appels.map((a) => a.fn).join(',')}`);
  etat.proprio = JULIEN;
  // Julien.
  etat.appels = [];
  const lst = await appel({ method: 'GET', mode: 'acces-offerts', id: JULIEN });
  dit(lst.code === 200 && lst.corps.installe === true && lst.corps.testeurs.length === 1 && lst.corps.testeurs[0].email === MAIL[TESTEUR] && lst.corps.testeurs[0].actif === true, 'B Julien lit la liste', JSON.stringify(lst.corps).slice(0, 200));
  dit(etat.appels.filter((a) => a.fn !== 'vrm_reglages').every((a) => a.service), 'B chaque appel part avec la clé de service');
  const off = await appel({ method: 'POST', mode: 'acces-offerts', id: JULIEN, corps: { action: 'offrir', email: ' Nouveau@Exemple.test', jusquAu: dans30, note: 'bêta' } });
  const envoye = etat.appels.find((a) => a.fn === 'vrm_offrir_acces');
  let b = {}; try { b = JSON.parse(envoye && envoye.corps || '{}'); } catch (_) {}
  dit(off.code === 200 && off.corps.ok === true && b.p_email === 'nouveau@exemple.test' && /T2[12]:59:59/.test(b.p_jusqu_au || ''), 'B Julien offre : adresse en minuscules, fin du jour de Paris', `${off.code} ${JSON.stringify(b)}`);
  const inc = await appel({ method: 'POST', mode: 'acces-offerts', id: JULIEN, corps: { action: 'offrir', email: 'personne@exemple.test', jusquAu: dans30 } });
  dit(inc.code === 400 && inc.corps.raison === 'inconnu', 'B adresse sans compte ⇒ « inconnu » dit à Julien', JSON.stringify(inc.corps));
  const mauvaiseDate = await appel({ method: 'POST', mode: 'acces-offerts', id: JULIEN, corps: { action: 'offrir', email: MAIL[VENDEUR], jusquAu: '2020-01-01' } });
  dit(mauvaiseDate.code === 400 && mauvaiseDate.corps.raison === 'date', 'B date passée ⇒ refusée avant la base', JSON.stringify(mauvaiseDate.corps));
  const re = await appel({ method: 'POST', mode: 'acces-offerts', id: JULIEN, corps: { action: 'retirer', owner: TESTEUR } });
  dit(re.code === 200 && re.corps.ok === true, 'B Julien retire', JSON.stringify(re.corps));
  // 062 absente.
  etat.fn = new Set();
  const abs = await appel({ method: 'GET', mode: 'acces-offerts', id: JULIEN });
  dit(abs.code === 200 && abs.corps.installe === false, 'B 062 pas appliquée ⇒ « pas installé », rien ne casse', JSON.stringify(abs.corps));
  const absP = await appel({ method: 'POST', mode: 'acces-offerts', id: JULIEN, corps: { action: 'offrir', email: MAIL[VENDEUR], jusquAu: dans30 } });
  dit(absP.code === 409 && absP.corps.raison === 'non-installe', 'B offrir sans la 062 ⇒ « pas installé »', JSON.stringify(absP.corps));

  // `mode=abonnement` : le testeur, avec editeur.js tel qu'il est dans le dépôt (vide aujourd'hui).
  const t = await appel({ method: 'GET', mode: 'abonnement', id: TESTEUR });
  dit(t.code === 200 && t.corps.acces === true && t.corps.offert && t.corps.offert.jusquAu === etat.offertA[TESTEUR], 'B abonnement du testeur : accès et `offert` (sa date)', `${t.code} offert=${JSON.stringify(t.corps && t.corps.offert)} acces=${t.corps && t.corps.acces}`);
  dit(t.corps && t.corps.plan === 'pro' && t.corps.essaiDispo === false && t.corps.lectureSeule === false, 'B testeur : niveau Pro, pas d’essai proposé, pas en lecture seule', JSON.stringify({ plan: t.corps && t.corps.plan, essai: t.corps && t.corps.essaiDispo, ls: t.corps && t.corps.lectureSeule }));
  const v = await appel({ method: 'GET', mode: 'abonnement', id: VENDEUR });
  dit(v.code === 200 && v.corps.acces === false && v.corps.offert === null && v.corps.plan === null && v.corps.lectureSeule === true, 'B vendeur ordinaire (abonnement obligatoire) : aperçu, rien d’offert (inchangé)', JSON.stringify({ c: v.code, acces: v.corps && v.corps.acces, offert: v.corps && v.corps.offert, plan: v.corps && v.corps.plan, ls: v.corps && v.corps.lectureSeule }));
  etat.sans062 = true;
  const t0 = await appel({ method: 'GET', mode: 'abonnement', id: VENDEUR });
  dit(t0.code === 200 && t0.corps.offert === null, 'B sans la 062 (vrm_acces sans le champ) : `offert` null, la route répond', `${t0.code} ${JSON.stringify(t0.corps && t0.corps.offert)}`);
  etat.sans062 = false;
  return { etatAbonnement: null };
}

// ════════════════════════════════════════════════════════════════════════════
// C. L'ÉCRAN
// ════════════════════════════════════════════════════════════════════════════
async function partieEcran() {
  let E;
  try { E = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'etatAbonnement.js')); } catch (e) { dit(false, 'C etatAbonnement se charge', e.message); return; }
  const base = { ok: true, configure: false, obligatoire: true, proprietaire: false, statut: null, peutGerer: false, lecture: true };
  const fin = new Date(Date.now() + 20 * 864e5).toISOString();
  const o = E.etatAbonnement({ ...base, acces: true, offert: { jusquAu: fin } });
  dit(o.etat === 'offert' && o.lectureSeule === false && o.finIso === fin && Number.isInteger(o.jours), 'C offert ⇒ état « offert », pas en lecture seule', JSON.stringify(o).slice(0, 160));
  const ferme = E.etatAbonnement({ ...base, acces: false, offert: { jusquAu: fin } });
  dit(ferme.etat !== 'offert' && ferme.lectureSeule === true, 'C base fermée (échu, retiré) ⇒ l’aperçu, même si `offert` traîne', JSON.stringify(ferme).slice(0, 160));
  const sans = E.etatAbonnement({ ...base, acces: false, offert: null });
  dit(sans.etat === 'sans' && sans.lectureSeule === true, 'C vendeur sans rien ⇒ inchangé (nouveau, aperçu)', JSON.stringify(sans).slice(0, 120));
  const stripe = E.etatAbonnement({ ...base, configure: true, acces: true, statut: 'active', peutGerer: true, offert: { jusquAu: fin } });
  dit(stripe.etat === 'actif', 'C un testeur qui paie aussi chez Stripe garde sa carte d’abonné (il doit pouvoir résilier)', stripe.etat);
}

(async () => {
  partieSql();
  await partieRoute();
  await partieEcran();
  fin();
})();
