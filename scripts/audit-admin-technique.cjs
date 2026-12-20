// ════════════════════════════════════════════════════════════════════════════
//  L'ADMINISTRATION « TECHNIQUE ET STATISTIQUES » (19 déc. 2026)
//  `/api/compte?mode=pilotage&quoi=technique` (api/_lib/admin-technique.js) et la fonction
//  `vrm_admin_technique` (supabase/brouillons/069-admin-technique.sql). Données INVENTÉES (dépôt public).
//
//  A. la 069 EXÉCUTÉE sur un PostgreSQL jetable, sur une base qui porte des contenus PIÉGÉS (e-mail, titre,
//     message, commande de tâche, texte de requête, appareil complet) : rejouable, des agrégats justes
//     (entonnoir, rétention, budgets, familles), AUCUN piège ne ressort, fermée à anon et aux vendeurs ;
//  B. la VRAIE route (api/compte.js → handler) EXÉCUTÉE contre un faux Supabase nourri par la sortie RÉELLE
//     de la 069 (A) : un autre compte ⇒ 403 et RIEN n'est lu avec la clé de service ; le propriétaire ⇒ 200,
//     `no-store`, les mêmes pièges absents, l'e-mail seulement dans la liste des comptes (déjà la sienne),
//     aucune ligne entière lue ; sans la 069 ⇒ `base: null`, raison `migration-069` (jamais 0) ;
//  C. avec `SUPABASE_PAT` / `VERCEL_TOKEN` : chaque jeton ne part QUE vers son service, ne ressort jamais ;
//     sans eux ⇒ `null` + `pat-absent` / `jeton-absent` ; les limites et la première qui casse.
//  `--prouve` : chaque mutation (porte retirée, texte de requête, commande, e-mail, jeton renvoyé, 0 pour
//  « pas su », vendeur autorisé…) doit rougir.   Lancer : node scripts/audit-admin-technique.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const SQL = path.join(R, 'supabase/brouillons/069-admin-technique.sql');
const LIB = path.join(R, 'api/_lib/admin-technique.js');
const PROPRIO = 'aaaaaaaa-0000-4000-8000-000000000001';   // le propriétaire = le compte A de la base inventée
const AUTRE = 'bbbbbbbb-0000-4000-8000-000000000002';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const PAT = 'sbp_piege_' + 'x'.repeat(30), JETON_V = 'vercel_piege_' + 'y'.repeat(20);
const PIEGES = ['PIEGE', 'Macintosh', 'pseudo_piege', 'autre_piege', 'Nike', 'nike', 'acheteur', 'COMMANDE', 'RETOUR', 'photo-piege', 'iPhone OS', PAT, JETON_V];

let echecs = 0;
const dit = (ok, nom, detail = '') => { if (!ok) echecs++; console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && detail ? ' — ' + String(detail).slice(0, 400) : ''}`); return ok; };

// ── A. LA FONCTION SQL ──
function partieA(sqlTexte) {
  let pg;
  try { pg = require(path.join(__dirname, '_pg-jetable.cjs')).demarrer('vrm-069-'); } catch (e) { dit(false, 'A0 PostgreSQL jetable démarré', e.message); return null; }
  const { schemaProd } = require(path.join(__dirname, '_pg-jetable.cjs'));
  try {
    schemaProd(pg.Q);
    pg.Q(fs.readFileSync(path.join(__dirname, '_admin-technique-seed.sql'), 'utf8'));
    const ap = pg.run(sqlTexte);
    if (!dit(ap.ok && /ESSAI OK/.test(ap.err), 'A1 la 069 s’applique et son essai passe', ap.err)) return null;
    dit(pg.run(sqlTexte).ok, 'A2 rejouable (appliquée deux fois)');
    const brut = pg.Q('select public.vrm_admin_technique(30)::text');
    const t = JSON.parse(brut);
    for (const role of ['anon', 'authenticated']) {
      const r = pg.run(`set role ${role}; select public.vrm_admin_technique(30);`);
      dit(!r.ok && /permission denied/i.test(r.err), `A3 fermée à ${role}`, r.ok ? 'exécutée !' : r.err);
    }
    const fuites = PIEGES.filter((p) => brut.includes(p)).concat(brut.includes('@') ? ['@'] : []);
    dit(fuites.length === 0, 'A4 aucun contenu ne ressort (titre, e-mail, message, commande, requête, appareil)', fuites.join(', '));
    const e = t.entonnoir || {};
    dit(e.inscrits === 3 && e.extension === 2 && e.compte_relie === 2 && e.lecture === 1 && e.action === 1 && e.payant === 1, 'A5 l’entonnoir (3 inscrits, neutre exclu, abonnement d’essai pas payant)', JSON.stringify(e));
    const fam = (t.familles || []).map((f) => f.famille);
    dit(fam.includes('harvest_txn') && fam.includes('autres') && !fam.some((f) => /coffre/.test(f)), 'A6 familles : une famille rare tombe dans « autres »', fam.join(','));
    const rq = t.requetes || [];
    dit(rq.length === 2 && rq.every((q) => Object.keys(q).sort().join() === 'appels,cible,moyenne_ms,op,total_ms') && rq[0].op === 'UPDATE' && rq[0].cible === 'app_data', 'A7 requêtes : opération et table seulement', JSON.stringify(rq));
    const c = t.cohortes || {};
    dit(c.j1 && c.j1.eligibles === 3 && c.j1.retenus === 2 && c.j7 && c.j7.eligibles === 2 && c.j7.retenus === 1, 'A8 rétention J1 / J7', JSON.stringify(c.j1) + JSON.stringify(c.j7));
    const a = (t.comptes || []).find((x) => x.owner === PROPRIO) || {};
    dit(a.actions_jour === 7 && a.actions_heure === 1 && a.lectures_heure === 1 && a.notifs === 2 && a.notifs_echec === 1 && a.emails === 3, 'A9 par compte : actions, lectures, notifications, e-mails', JSON.stringify(a));
    const cr = (t.crons || [])[0] || {};
    dit(cr.nom === 'vrm-colis' && cr.echecs_7j === 1 && !('command' in cr), 'A10 tâches : nom, horaire, échecs — jamais la commande', JSON.stringify(cr));
    const ac = (t.activite || []).reduce((s, x) => ({ o: s.o + x.ordinateur, i: s.i + x.iphone, sv: s.sv + x.serveur }), { o: 0, i: 0, sv: 0 });
    dit(ac.o === 30 && ac.i === 3 && ac.sv === 1, 'A11 écritures par appareil (30 jours)', JSON.stringify(ac));
    return t;
  } finally { pg.arreter(); }
}

// ── B / C. LA ROUTE ──
const jourParisAudit = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(Date.now() - n * 864e5));
function fauxMonde({ moi, base, baseAbsente = false, appels }) {
  const users = [
    { id: PROPRIO, email: 'proprio@exemple.test', created_at: '2026-10-10T10:00:00Z', last_sign_in_at: new Date(Date.now() - 864e5).toISOString(), email_confirmed_at: '2026-10-10T10:00:00Z' },
    { id: AUTRE, email: 'client@exemple.test', created_at: '2026-11-29T10:00:00Z', last_sign_in_at: null },
  ];
  return async (url, opts = {}) => {
    const u = new URL(url);
    const auth = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '');
    appels.push({ hote: u.host, chemin: u.pathname + decodeURIComponent(u.search), auth });
    if (u.host === 'api.supabase.com') {
      if (/usage\.api-counts/.test(u.pathname)) return Response.json({ result: [{ timestamp: new Date().toISOString(), total_rest_requests: 900, total_auth_requests: 10, total_storage_requests: 3, total_realtime_requests: 40 }] });
      if (/logs\.all/.test(u.pathname)) return Response.json({ result: [{ jour: new Date().toISOString().slice(0, 10), octets: 7 * 1024 ** 3, requetes: 1000 }] });
      if (/organizations/.test(u.pathname)) return Response.json({ plan: 'pro' });
      return Response.json({ organization_id: 'org_banc' });
    }
    if (u.host === 'api.vercel.com') {
      if (/deployments/.test(u.pathname)) return Response.json({ deployments: [{ created: Date.now() - 3600e3, state: 'READY' }, { created: Date.now() - 7200e3, state: 'ERROR' }], pagination: { next: null } });
      if (/billing/.test(u.pathname)) return new Response(JSON.stringify({ ServiceName: 'Function Invocations', ConsumedQuantity: '30000', ConsumedUnit: 'Invocations' }) + '\n', { status: 200 });
    }
    if (u.pathname === '/auth/v1/user') return Response.json({ id: moi, email: 'session@exemple.test' });
    if (u.pathname === '/auth/v1/admin/users') return Response.json({ users });
    if (u.pathname === '/rest/v1/rpc/vrm_admin_technique') return baseAbsente ? new Response('{"code":"PGRST202"}', { status: 404 }) : Response.json(base);
    if (u.pathname === '/rest/v1/rpc/vrm_usage_vendeurs') return Response.json([]);
    if (u.pathname === '/rest/v1/app_data' && /id=eq\.vrm_fiabilite/.test(decodeURIComponent(u.search))) {
      // (19 déc.) La fiabilité : la forme v1 servie telle que la route la projette (owner, jours) ; des pièges dedans.
      const j0 = jourParisAudit(0), j1 = jourParisAudit(1);
      return Response.json([
        { owner: PROPRIO, jours: { [j1]: { ventes: { e: 'pas_su', r: 'session' } }, [j0]: { ventes: { e: 'sur' }, benefice: { e: 'partiel', r: 'prix_achat_manquant' }, colis: { e: 'perime', r: 'lecture_ancienne' }, 'Notion PIEGE': { e: 'sur' } } } },
        { owner: AUTRE, jours: { [j0]: { ventes: { e: 'pas_su', r: 'Raison PIEGE libre' }, benefice: { e: 'sur' } } } },
        { owner: '00000000-0000-0000-0000-000000000000', jours: { [j0]: { ventes: { e: 'pas_su', r: 'neutre' } } } },
        { owner: 'cccccccc-0000-4000-8000-000000000099', jours: { [j0]: { ventes: { e: 'pas_su', r: 'inconnu' } } } },
      ]);
    }
    if (u.pathname.startsWith('/rest/v1/')) return Response.json([]);
    return new Response('?', { status: 404 });
  };
}
async function appeler(handler, monde, env) {
  const avant = { fetch: globalThis.fetch, env: { ...process.env } };
  globalThis.fetch = monde;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO }, env);
  for (const k of ['SUPABASE_PAT', 'VERCEL_TOKEN', 'STRIPE_SECRET_KEY']) if (!(k in env)) delete process.env[k];
  const req = { method: 'GET', query: { mode: 'pilotage', quoi: 'technique', frais: '1' }, headers: { authorization: 'Bearer banc.' + Buffer.from('{}').toString('base64url') + '.banc' } };
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; }, send(v) { this.body = v; return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body, headers: res.headers }; }
  finally { globalThis.fetch = avant.fetch; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}
const entiere = (x) => { const sel = (/[?&]select=([^&]*)/.exec(x) || [])[1]; return sel != null && sel.split(',').some((c) => /^(\w+:)?(\*)$/.test(c.trim())); };

async function partieBC(base, handler, lib) {
  const sortie = path.join(os.tmpdir(), 'vrm-admin-technique.json');   // pour le banc de rendu (données inventées, hors du dépôt)
  // B1 un autre compte : 403, rien lu avec la clé de service.
  lib.viderMemoireTechnique();
  let appels = [];
  let r = await appeler(handler, fauxMonde({ moi: AUTRE, base, appels }), { SUPABASE_PAT: PAT, VERCEL_TOKEN: JETON_V });
  const lus = appels.filter((a) => a.chemin.startsWith('/rest/v1/') || a.chemin.startsWith('/auth/v1/admin') || a.hote !== new URL('https://lgonxzrzjcqthjtbdpzo.supabase.co').host);
  dit(r.status === 403 && r.body && r.body.ok === false && r.body.base === undefined, 'B1 un autre compte : 403', JSON.stringify(r.body).slice(0, 200));
  dit(lus.length === 0, 'B2 un autre compte : RIEN n’est lu (base, comptes, Supabase, Vercel)', lus.map((a) => a.hote + a.chemin).join(' ; '));
  // B2 bis la mémoire est DERRIÈRE la porte : le propriétaire a chargé, un autre compte demande ⇒ 403.
  lib.viderMemoireTechnique();
  await appeler(handler, fauxMonde({ moi: PROPRIO, base, appels: [] }), {});
  r = await appeler(handler, fauxMonde({ moi: AUTRE, base, appels: [] }), {});
  r = r.status === 403 ? r : r;
  dit(r.status === 403 && r.body.base === undefined, 'B2b la mémoire de 5 min est derrière la porte', String(r.status));
  // B3 le propriétaire : 200, no-store, aucun piège.
  lib.viderMemoireTechnique();
  appels = [];
  r = await appeler(handler, fauxMonde({ moi: PROPRIO, base, appels }), {});
  dit(r.status === 200 && r.body && r.body.ok === true, 'B3 le propriétaire : 200', JSON.stringify(r.body).slice(0, 300));
  dit(/no-store/.test(String(r.headers['Cache-Control'] || '')), 'B4 jamais gardé par le navigateur (no-store)');
  const corps = r.body || {};
  const sansComptes = JSON.stringify({ ...corps, comptes: undefined });
  const fuites = PIEGES.filter((p) => JSON.stringify(corps).includes(p)).concat(sansComptes.includes('@') ? ['@ hors de la liste des comptes'] : []);
  dit(fuites.length === 0, 'B5 aucun contenu ne sort ; l’e-mail seulement dans la liste des comptes', fuites.join(', '));
  const champsCompte = corps.comptes && corps.comptes[0] ? Object.keys(corps.comptes[0]).sort().join(',') : '';
  dit(champsCompte === 'abonnement,actionsHeure,actionsJour,connecte,courbe,cree,derniereVisite,ecritures30,email,emails30,extension,fiabilite,fiabiliteFaibles,id,joursActifs30,lectures30,lecturesHeure,lignes,notifs30,notifsEchec30,octets,proprietaire,pseudos,sites', 'B6 une rangée par compte : des nombres et l’identification déjà montrée, rien d’autre', champsCompte);
  const a = (corps.comptes || []).find((c) => c.id === PROPRIO) || {};
  dit(a.octets > 0 && a.actionsJour === 7 && a.ecritures30 === 30 && Array.isArray(a.courbe) && a.courbe.length === 14 && typeof a.pseudos === 'number', 'B7 les nombres du propriétaire (poids, actions, écritures, courbe 14 j)', JSON.stringify(a));
  // D la fiabilité des données : par notion, raisons (des CODES), score par compte, tendance 30 j ; neutre et inconnus écartés.
  const fi = corps.fiabilite || {};
  const nv = Object.fromEntries((fi.notions || []).map((o) => [o.notion, o]));
  dit(fi.mesures === 2 && nv.ventes && nv.ventes.utilisateurs === 2 && nv.ventes.sur === 1 && nv.ventes.pas_su === 1 && nv.ventes.partSur === 50 && nv.benefice && nv.benefice.partiel === 1 && !Object.keys(nv).some((k) => /PIEGE/.test(k)), 'D1 par notion : la part des vendeurs aux chiffres sûrs (neutre, inconnu et code illisible écartés)', JSON.stringify(fi.notions));
  dit(Array.isArray(fi.raisons) && fi.raisons.map((x) => x.raison).sort().join(',') === 'lecture_ancienne,prix_achat_manquant', 'D2 les raisons : des codes seulement (une raison libre est écartée)', JSON.stringify(fi.raisons));
  dit(a.fiabilite === 50 && JSON.stringify(a.fiabiliteFaibles) === '["colis","benefice"]', 'D3 le score du compte et ses notions faibles (périmé avant partiel)', JSON.stringify([a.fiabilite, a.fiabiliteFaibles]));
  const tf = fi.tendance || [];
  dit(tf.length === 30 && tf[29].utilisateurs === 2 && tf[29].partSur === 50 && tf[28].utilisateurs === 1 && tf[28].partSur === 0 && tf[0].partSur === null, 'D4 la tendance sur 30 jours (un jour sans mesure = « — », jamais 0)', JSON.stringify(tf.slice(-3)));
  dit(appels.some((x) => /id=eq\.vrm_fiabilite&select=owner,jours:data->jours/.test(x.chemin)), 'D5 la fiabilité est lue en projection (owner, jours), jamais la ligne entière');
  dit(!appels.some((x) => entiere(x.chemin)), 'B8 aucune ligne entière lue (§4.4)', appels.filter((x) => entiere(x.chemin)).map((x) => x.chemin).join(' ; '));
  dit(corps.supabase === null && corps.raisons && corps.raisons.supabase === 'pat-absent' && corps.vercel === null && corps.raisons.vercel === 'jeton-absent', 'C1 sans jetons : « — » et la raison (jamais 0)', JSON.stringify(corps.raisons));
  const egress = (corps.limites || []).find((l) => l.cle === 'supabaseEgress') || {};
  dit(egress.actuel === null && egress.casseA === null, 'C2 une limite pas lue n’est jamais « tient » ni 0', JSON.stringify(egress));
  dit(corps.premiere && corps.premiere.cle === 'vercelHobby' && corps.premiereTechnique && Number.isFinite(corps.premiereTechnique.casseA), 'C3 la première limite qui casse est nommée (contrat, puis technique)', JSON.stringify([corps.premiere, corps.premiereTechnique]));
  try { fs.writeFileSync(sortie, JSON.stringify(corps)); } catch (_) {}
  // C4 avec les jetons : chacun ne part que vers SON service et ne ressort jamais.
  lib.viderMemoireTechnique();
  appels = [];
  r = await appeler(handler, fauxMonde({ moi: PROPRIO, base, appels }), { SUPABASE_PAT: PAT, VERCEL_TOKEN: JETON_V });
  const malEnvoyes = appels.filter((x) => (x.auth.includes(PAT) && x.hote !== 'api.supabase.com') || (x.auth.includes(JETON_V) && x.hote !== 'api.vercel.com'));
  dit(r.status === 200 && malEnvoyes.length === 0 && appels.some((x) => x.hote === 'api.supabase.com' && x.auth.includes(PAT)) && appels.some((x) => x.hote === 'api.vercel.com' && x.auth.includes(JETON_V)), 'C4 chaque jeton ne part que vers son service', malEnvoyes.map((x) => x.hote).join(','));
  const txt = JSON.stringify(r.body || {});
  dit(!txt.includes(PAT) && !txt.includes(JETON_V), 'C5 aucun jeton ne ressort dans la réponse');
  const b = r.body || {};
  dit(b.supabase && b.supabase.plan === 'pro' && b.supabase.egress7j === 7 * 1024 ** 3 && b.vercel && b.vercel.deploiements && b.vercel.deploiements.h24 === 2 && b.vercel.deploiements.erreurs24 === 1 && b.vercel.services.invocations.quantite === 30000, 'C6 Supabase (offre, sortie de données) et Vercel (mises en ligne, invocations) lus', JSON.stringify([b.supabase, b.vercel]).slice(0, 300));
  try { fs.writeFileSync(path.join(os.tmpdir(), 'vrm-admin-technique-jetons.json'), JSON.stringify(b)); } catch (_) {}
  // C7 sans la 069 : base null, raison migration-069.
  lib.viderMemoireTechnique();
  appels = [];
  r = await appeler(handler, fauxMonde({ moi: PROPRIO, base, baseAbsente: true, appels }), {});
  dit(r.status === 200 && r.body.base === null && r.body.raisons.base === 'migration-069' && r.body.entonnoir === undefined && r.body.produit.entonnoir === null, 'C7 sans la 069 : « — », migration à appliquer', JSON.stringify(r.body.raisons));
  const disque = (r.body.limites || []).find((l) => l.cle === 'supabaseDisque') || {};
  dit(disque.actuel === null && disque.raison === 'migration-069', 'C8 la limite du disque dit pourquoi elle manque', JSON.stringify(disque));
  dit(r.body.vendeursActifs === null && (r.body.comptes || []).every((c) => c.octets === null && c.ecritures30 === null), 'C9 sans la 069 : vendeurs actifs et usage par compte « pas su » (null), jamais 0', JSON.stringify([r.body.vendeursActifs, (r.body.comptes || [])[0]]).slice(0, 300));
}

// ── LES MUTATIONS ──
const MUTATIONS = {
  'porte retirée (un vendeur lit tout)': ['lib', "if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403", "if (false) return { code: 403"],
  'mémoire avant la porte': ['lib', "  const proprio = await proprietaireInstallation({ env, fetcher });\n  if (!proprio)", "  if (memoire.size) return { code: 200, corps: [...memoire.values()][0].corps };\n  const proprio = await proprietaireInstallation({ env, fetcher });\n  if (!proprio)"],
  'texte de la requête renvoyé': ['sql', "'moyenne_ms', round(", "'q', max(q.query), 'moyenne_ms', round("],
  'commande de la tâche renvoyée': ['sql', "'horaire', j.schedule,", "'horaire', j.schedule, 'command', j.command,"],
  'appareil complet renvoyé': ['sql', [["'serveur', s) order by d)", "'serveur', s, 'agent', ag) order by d)"], ["count(*) filter (where role in ('service_role', 'postgres')) s\n", "count(*) filter (where role in ('service_role', 'postgres')) s, max(agent) ag\n"]]],
  'famille rare gardée': ['sql', 'select case when n < 3 then \'autres\' else f end f', 'select f f'],
  'fonction ouverte aux vendeurs': ['sql', "revoke all on function public.vrm_admin_technique(int) from anon, authenticated;", "grant execute on function public.vrm_admin_technique(int) to anon, authenticated;"],
  'abonnement d’essai compté payant': ['sql', "and coalesce(mode_test, false) = false", ''],
  'jeton renvoyé': ['lib', "return { valeur: { plan, apiJours", "return { valeur: { pat, plan, apiJours"],
  'e-mail hors de la liste': ['lib', 'vendeursActifs: actifs, mau,', 'vendeursActifs: actifs, contact: Array.isArray(lu.comptes) && lu.comptes[0] ? lu.comptes[0].email : null, mau,'],
  '0 à la place de « pas su »': ['lib', "ligne('supabaseEgress', sp ? sp.egressMois : null,", "ligne('supabaseEgress', sp ? sp.egressMois : 0,"],
  'actifs sans la base devient 0': ['lib', 'const actifs = comptes && t ? comptes', 'const actifs = comptes ? comptes'],
  'raison libre gardée (fiabilité)': ['lib', "r: CODE.test(String(v.r || '')) ? v.r : null", 'r: v.r || null'],
  'compte inconnu compté (fiabilité)': ['lib', "|| (comptesConnus && !comptesConnus.has(owner))) continue;", ') continue;'],
  'la 069 absente devient 0': ['lib', "if (r.status === 404) return { valeur: null, raison: 'migration-069' };", "if (r.status === 404) return { valeur: {}, raison: null };"],
  'jeton Vercel envoyé à Supabase': ['lib', "const h = { headers: { Authorization: 'Bearer ' + pat, Accept: 'application/json' } };", "const h = { headers: { Authorization: 'Bearer ' + pat + ' ' + String(env.VERCEL_TOKEN || ''), Accept: 'application/json' } };"],
};

async function principal() {
  const sqlTexte = fs.readFileSync(SQL, 'utf8');
  const base = partieA(sqlTexte);
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-fictive';
  const { default: handler } = await import(path.join(R, 'api/compte.js'));
  const lib = await import(LIB);
  if (base) await partieBC(base, handler, lib);
  if (!process.argv.includes('--prouve')) return;
  // Chaque mutation : une copie mutée À CÔTÉ de l'original (mêmes imports relatifs), chargée seule, puis effacée.
  console.log('\n— mutations —');
  const libTexte = fs.readFileSync(LIB, 'utf8');
  for (const [nom, [ou, de0, vers0]] of Object.entries(MUTATIONS)) {
    const paires = Array.isArray(de0) ? de0 : [[de0, vers0]];
    const source0 = ou === 'sql' ? sqlTexte : libTexte;
    if (paires.some(([de]) => !source0.includes(de))) { dit(false, `mutation « ${nom} » : motif introuvable`); continue; }
    const mute = paires.reduce((t, [de, vers]) => t.replace(de, vers), source0);
    const avant = echecs;
    const sortieConsole = console.log; console.log = () => {};
    let tmp = null;
    try {
      if (ou === 'sql') { const b2 = partieA(mute); if (b2) await partieBC(b2, handler, lib); }
      else {
        tmp = path.join(path.dirname(LIB), `.mut-${crypto.randomBytes(4).toString('hex')}.mjs`);
        fs.writeFileSync(tmp, mute);
        const m = await import(tmp);
        // Le handler appelle la VRAIE route ; pour la mutation, on appelle la route mutée par le même chemin que lui.
        const handlerMute = async (req, res) => {
          const r = await m.routeTechniqueAdmin({ utilisateur: { id: (await (await globalThis.fetch(`${process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co'}/auth/v1/user`, { headers: {} })).json()).id }, frais: true, fonctions: 12 });
          res.setHeader('Cache-Control', 'no-store'); res.status(r.code).json(r.corps);
        };
        if (base) await partieBC(base, handlerMute, m);
      }
    } catch (e) { echecs++; } finally { console.log = sortieConsole; if (tmp) fs.rmSync(tmp, { force: true }); }
    const rougi = echecs > avant;
    echecs = avant;
    dit(rougi, `mutation « ${nom} » rougit`);
  }
}

principal().then(() => {
  console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert.');
  process.exit(echecs ? 1 : 0);
}).catch((e) => { console.error(e); process.exit(1); });
