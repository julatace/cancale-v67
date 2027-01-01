// ═══════════════════════════════════════════════════════════════════════════
//  audit-automatismes-serveur — l'écran Automatismes du Gratuit et de l'Extension, réglages rangés PAR LE SERVEUR
//  (21 déc.), et le quota d'offres acceptées du Gratuit (2 par jour), EXÉCUTÉS :
//   S  la 063 sur un PostgreSQL JETABLE (jamais la production) : `vrm_main_automatismes` fusionne UNE clé de la liste
//      fermée dans `main` (les autres clés intactes, `rev` + 1), refuse une clé hors liste, une fiche changée hors de
//      `min`/`refuse`, une version périmée ; le navigateur ne l'exécute pas ; `quotas_gratuits` compte « offre » au jour ;
//   R  la VRAIE route (api/_lib/automatismes.js) branchée sur ce PostgreSQL : Gratuit et Extension enregistrent, rien
//      d'autre ne bouge dans `main`, la ligne de l'extension (`vrm_reglages_auto`) suit ; une clé hors liste 400 ; une
//      offre complète 409 ; une lecture ratée n'écrit rien (503) ; sans session 401 ;
//   A  l'app (src/abonnement/automatismesServeur.js) : seule une clé de la liste part, seulement au Gratuit / à
//      l'Extension, les fiches réduites à `min`/`refuse` changés ; `save` (App.jsx) passe par `save.serveur` ;
//   X  le VRAI background.js (vm) : la ligne `vrm_reglages_auto` refusée (403) repart par la route, clé par clé ; une clé
//      hors liste ne part pas ; la liste de l'extension = celle du serveur.
//   X4 « Filtres des favoris » et « Dressing amélioré » allumés au Gratuit : rangés par la route.
//  Preuve : `--prouve` rejoue des mutations (dans une copie) qui doivent toutes rendre ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.join(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE || RACINE_DEPOT;

const MUTATIONS = [
  ['SQL : toute clé acceptée', 'supabase/migrations/063-offres-gratuit-extension.sql', "    raise exception 'automatismes: clé hors liste';", '    null;'],
  ['SQL : fiche changée en entier', 'supabase/migrations/063-offres-gratuit-extension.sql', "      raise exception 'automatismes: fiche changée hors du prix mini';", '      null;'],
  ['SQL : version ignorée', 'supabase/migrations/063-offres-gratuit-extension.sql', "  if not found or rev_lu is distinct from p_rev then return 0; end if;", "  if not found then return 0; end if;"],
  ['SQL : quota « offre » refusé', 'supabase/migrations/063-offres-gratuit-extension.sql', "check (action in ('republication', 'offre', 'favori'))", "check (action in ('republication', 'achat', 'favori'))"],
  ['route : toute clé', 'api/_lib/automatismes.js', "  if (!CLES_AUTOMATISMES.includes(cle)) return { ok: false, status: 400, raison: 'cle' };", ''],
  ['route : offre complète écrit', 'api/_lib/automatismes.js', "  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };", ''],
  ['route : fiche recopiée', 'api/_lib/automatismes.js', "    const n = { ...b };", "    const n = { ...b, ...f };"],
  ['route : lecture ratée écrit quand même', 'api/_lib/automatismes.js', "        if (!r || !r.ok) return repondre(503, { ok: false, raison: 'pas-su' });\n        rows = await r.json();", "        rows = r && r.ok ? await r.json() : [{ rev: null }];"],
  ['route : ligne de l’extension oubliée', 'api/_lib/automatismes.js', "  if (CLES_LIGNE.includes(cle)) {", "  if (false) {"],
  // (1er janv. 2027) depuis le 22 déc. au soir, 9,99 € écrit en direct : l'ancienne mutation était devenue la règle. Celle-ci la renverse.
  ['app : 9,99 € repasse par le serveur', 'src/abonnement/automatismesServeur.js', "  return PLANS_APERCU.includes(abo.plan) &&", "  return [...PLANS_APERCU, 'extension'].includes(abo.plan) &&"],
  ['app : fiche entière', 'src/abonnement/automatismesServeur.js', "      for (const c of CHAMPS_FICHE) if (f[c] != null && f[c] !== '') r[c] = f[c];", "      Object.assign(r, f);"],
  ['app : save sans le serveur', 'src/App.jsx', "    if (owner && !r.conflit && typeof save.serveur === 'function') save.serveur(owner, k, _lireJson(avantTxt), r.v);", ''],
  ['extension : pas de route', 'vinted-sync-extension/background.js', "      if (w && w.status === 403 && id === 'vrm_reglages_auto') return await reglagesAutoParServeur(d, data);", ''],
  ['extension : toute clé part', 'vinted-sync-extension/background.js', "  if (changees.some((k) => !CLES_AUTOMATISMES_SERVEUR.includes(k) || !Object.prototype.hasOwnProperty.call(b, k))) return null;", ''],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-serveur-'));
    for (const x of ['api', 'scripts', 'src', 'vinted-sync-extension', 'supabase']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(d, 'package.json'));
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-automatismes-serveur.cjs')], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe', timeout: 240000 }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert'}`);
    if (rouge) attrapees++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const { demarrer, schemaProd } = require(path.join(RACINE_DEPOT, 'scripts', '_pg-jetable.cjs'));
const lireMig = (f) => fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', f), 'utf8');

const G = '20000000-0000-4000-8000-000000000001';   // Gratuit
const E = '20000000-0000-4000-8000-000000000002';   // Extension
const P = '20000000-0000-4000-8000-000000000003';   // Toutes les plateformes
const X = '20000000-0000-4000-8000-000000000004';   // pour les essais SQL directs
const MAIN = {
  rev: 3, vinted_offres_auto: false, vinted_offre_accepte_msg: { v: 1, texte: '' },
  vinted_sale_overrides: { tx1: { prix: 80 } }, vinted_buyprice_by_num: { 12: 40 }, vinted_used_numeros: [12, 13],
  vinted_annonce_numeros: { 111: { numero: '12', buyPrice: 40, min: '60' }, 222: { numero: '13' } },
  vrm_urssaf_declare: { '2026-11': true },
};
const lit = (s) => '$j$' + s + '$j$';

(async () => {
  let pg;
  try { pg = demarrer('vrm-auto-'); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
  const { Q, run } = pg;
  schemaProd(Q);
  Q(`create table auth.users (id uuid primary key);
     create table public.vinted_accounts (owner uuid not null, vinted_user_id text not null, data jsonb, primary key (owner, vinted_user_id));
     alter table public.vinted_accounts enable row level security;
     grant select, insert, update, delete on public.vinted_accounts to authenticated, service_role;`);
  for (const f of ['005-abonnements.sql', '006-acces-abonnement.sql', '027-abonnement-apercu-et-parrainage.sql', '028-plans-solo-pro.sql', '030-solo-plateformes.sql']) {
    const r = run(lireMig(f));
    if (!r.ok) { console.error(`Banc mal servi : ${f} — ${r.err.slice(0, 300)}`); process.exit(1); }
  }
  const r063 = run(lireMig('063-offres-gratuit-extension.sql'));
  dit(r063.ok, '063 s’applique' + (r063.ok ? '' : ' — ' + r063.err.slice(0, 300)));
  if (!r063.ok) { console.log(`\n${ko} rouge(s)`); process.exit(1); }
  for (const u of [G, E, P, X]) Q(`insert into public.app_data (owner, id, data) values ('${u}', 'main', ${lit(JSON.stringify(MAIN))}::jsonb);`);
  const mainDe = (u) => JSON.parse(Q(`select data::text from public.app_data where owner = '${u}' and id = 'main'`));
  const stable = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}') : JSON.stringify(v));
  const sansCles = (d, ...ks) => { const c = { ...d }; for (const k of ['rev', ...ks]) delete c[k]; return stable(c); };
  const rpc = (u, rev, cles) => run(`set role service_role; select public.vrm_main_automatismes('${u}', ${rev === null ? 'null' : lit(JSON.stringify(rev)) + '::jsonb'}, ${lit(JSON.stringify(cles))}::jsonb);`);

  // ── S · la fonction SQL
  console.log('── S · vrm_main_automatismes (063 §6) et le quota du jour');
  {
    const r = rpc(X, 3, { vinted_offres_auto: true });
    const m = mainDe(X);
    dit(r.ok && r.out.endsWith('1') && m.vinted_offres_auto === true && m.rev === 4 && sansCles(m, 'vinted_offres_auto') === sansCles(MAIN, 'vinted_offres_auto'),
      'S1 une clé de la liste : fusionnée, `rev` 3 → 4, toutes les autres clés de `main` intactes', r.err.slice(0, 200));
    const r2 = rpc(X, 3, { vinted_offres_auto: false });
    dit(r2.ok && r2.out.endsWith('0') && mainDe(X).vinted_offres_auto === true, 'S2 version périmée (3, la base est à 4) : rien d’écrit, rend 0', r2.out);
    const r3 = rpc(X, 4, { vinted_sale_overrides: {} });
    const r3b = rpc(X, 4, { vinted_offres_auto: false, vrm_urssaf_declare: {} });
    dit(!r3.ok && !r3b.ok && JSON.stringify(mainDe(X).vinted_sale_overrides) === JSON.stringify(MAIN.vinted_sale_overrides) && mainDe(X).vinted_offres_auto === true,
      'S3 une clé hors liste (seule ou glissée avec une bonne) : refusée, rien d’écrit');
    const r4 = rpc(X, 4, { vinted_annonce_numeros: { ...MAIN.vinted_annonce_numeros, 111: { ...MAIN.vinted_annonce_numeros[111], numero: '99' } } });
    const r4b = rpc(X, 4, { vinted_annonce_numeros: { ...MAIN.vinted_annonce_numeros, 333: { min: '5' } } });
    const r4c = rpc(X, 4, { vinted_annonce_numeros: { 111: MAIN.vinted_annonce_numeros[111] } });
    dit(!r4.ok && !r4b.ok && !r4c.ok && mainDe(X).vinted_annonce_numeros[111].numero === '12' && Object.keys(mainDe(X).vinted_annonce_numeros).length === 2,
      'S4 fiches : un N° changé, une fiche ajoutée, une fiche retirée ⇒ refusés, rien d’écrit');
    const r5 = rpc(X, 4, { vinted_annonce_numeros: { 111: { ...MAIN.vinted_annonce_numeros[111], min: '70' }, 222: { numero: '13', refuse: '30' } } });
    const m5 = mainDe(X);
    dit(r5.ok && r5.out.endsWith('1') && m5.vinted_annonce_numeros[111].min === '70' && m5.vinted_annonce_numeros[111].numero === '12' && m5.vinted_annonce_numeros[222].refuse === '30',
      'S5 fiches : seuls `min` et `refuse` changés ⇒ écrit', r5.err.slice(0, 200));
    const r6 = run(`set role authenticated; set "request.jwt.claim.sub" = '${X}'; select public.vrm_main_automatismes('${X}', '5'::jsonb, '{"vinted_offres_auto":false}'::jsonb);`);
    dit(!r6.ok && /permission denied/.test(r6.err), 'S6 le navigateur (authenticated) ne l’exécute pas', r6.err.slice(0, 120));
    const q = [1, 2, 3].map((i) => run(`set role service_role; select public.vrm_quota_prendre('${X}', 'offre', 'D2026-12-21', 2, 'accepte:${i}');`).out);
    const qBis = run(`set role service_role; select public.vrm_quota_prendre('${X}', 'offre', 'D2026-12-21', 2, 'accepte:1');`).out;
    const qDemain = run(`set role service_role; select public.vrm_quota_prendre('${X}', 'offre', 'D2026-12-22', 2, 'accepte:4');`).out;
    const qAchat = run(`set role service_role; select public.vrm_quota_prendre('${X}', 'achat', 'M2026-12', 5, 'a:1');`);
    dit(q.join() === '1,2,-1' && qBis === '2' && qDemain === '1' && !qAchat.ok,
      'S7 quota « offre » au JOUR : 1, 2, puis refusé (-1) ; la même offre ne recompte pas ; le lendemain repart ; « achat » n’existe plus', `${q.join()} · ${qBis} · ${qDemain} · ${qAchat.ok}`);
  }

  // ── R · la vraie route, branchée sur ce PostgreSQL
  console.log('── R · la route `automatismes`');
  const A = await import('file://' + path.join(RACINE, 'api', '_lib', 'automatismes.js'));
  const pannes = { lecture: false };
  const appelsRpc = [];
  const reponse = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetcher = async (url, opts = {}) => {
    const u = new URL(url);
    const m = String(opts.method || 'GET').toUpperCase();
    const prm = u.searchParams;
    const owner = (prm.get('owner') || '').replace(/^eq\./, '');
    const id = (prm.get('id') || '').replace(/^eq\./, '');
    if (u.pathname === '/rest/v1/rpc/vrm_main_automatismes') {
      const b = JSON.parse(opts.body); appelsRpc.push(b);
      const r = rpc(b.p_owner, b.p_rev, b.p_cles);
      return r.ok ? reponse(200, Number(r.out.split('\n').pop())) : reponse(400, { message: r.err.slice(0, 200) });
    }
    if (u.pathname !== '/rest/v1/app_data') return reponse(404, {});
    if (m === 'GET' && id === 'main') {
      if (pannes.lecture) return reponse(500, {});
      const sel = prm.get('select') || '';
      const avecF = /f:data->vinted_annonce_numeros/.test(sel);
      const out = Q(`select coalesce(json_agg(json_build_object('rev', data->'rev'${avecF ? ", 'f', data->'vinted_annonce_numeros'" : ''})), '[]')::text from public.app_data where owner = '${owner}' and id = 'main'`);
      return reponse(200, JSON.parse(out));
    }
    if (id && id !== 'main' && m === 'GET') return reponse(200, JSON.parse(Q(`select coalesce(json_agg(json_build_object('data', data)), '[]')::text from public.app_data where owner = '${owner}' and id = '${id}'`)));
    if (m === 'POST') {
      const rows = JSON.parse(opts.body);
      for (const l of rows) { const r = run(`insert into public.app_data (owner, id, data) values ('${l.owner}', '${l.id}', ${lit(JSON.stringify(l.data))}::jsonb)`); if (!r.ok) return reponse(409, {}); }
      return reponse(201, null);
    }
    if (m === 'PATCH') {
      const cond = [...prm.entries()].find(([k]) => k.startsWith('data->'));
      const revSql = cond && /^is\.null$/.test(cond[1]) ? "data->>'rev' is null" : `data->>'rev' = '${String(cond && cond[1] || '').replace(/^eq\./, '')}'`;
      const b = JSON.parse(opts.body);
      const out = Q(`with w as (update public.app_data set data = ${lit(JSON.stringify(b.data))}::jsonb where owner = '${owner}' and id = '${id}' and ${revSql} returning id) select coalesce(json_agg(json_build_object('id', id)), '[]')::text from w`);
      return reponse(200, JSON.parse(out));
    }
    return reponse(405, {});
  };
  const appel = async ({ u = G, plan = 'gratuit', acc = { obligatoire: true }, corps, session = true } = {}) => {
    const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader() {} };
    await A.routeAutomatismes({ headers: {} }, res, corps, {
      utilisateurDe: async () => (session ? { id: u } : null), accesDe: async () => acc, planDe: async () => ({ plan }),
      fetcher, url: 'http://pg.local', cleService: 'cle-de-banc',
    });
    return res;
  };
  const ligneAuto = (u) => { const t = Q(`select data::text from public.app_data where owner = '${u}' and id = 'vrm_reglages_auto'`); return t ? JSON.parse(t) : null; };
  {
    const r = await appel({ u: G, plan: 'gratuit', corps: { cle: 'vinted_offres_auto', valeur: true } });
    const m = mainDe(G), l = ligneAuto(G);
    dit(r.code === 200 && m.vinted_offres_auto === true && m.rev === 4 && sansCles(m, 'vinted_offres_auto') === sansCles(MAIN, 'vinted_offres_auto') && l && l.cles && l.cles.vinted_offres_auto === true,
      'R1 Gratuit : « Accepter les offres » enregistré (main + ligne de l’extension), aucune autre clé de main touchée', JSON.stringify([r.code, r.body]));
    // (24 déc., « 9,99 € = l'extension seule ») à 9,99 € Vinted, ce réglage vient du panneau de l'EXTENSION (`par: 'extension'`) ;
    // depuis l'app, la route refuse (403 offre-extension, R2b).
    const r2b = await appel({ u: E, plan: 'extension', corps: { cle: 'vinted_offre_accepte_msg', valeur: { v: 1, texte: 'Merci !' } } });
    dit(r2b.code === 403 && r2b.body && r2b.body.raison === 'offre-extension' && !(mainDe(E).vinted_offre_accepte_msg && mainDe(E).vinted_offre_accepte_msg.texte === 'Merci !'), 'R2b 9,99 € Vinted depuis l’app : 403 offre-extension, rien d’écrit', JSON.stringify([r2b.code, r2b.body]));
    const r2 = await appel({ u: E, plan: 'extension', corps: { cle: 'vinted_offre_accepte_msg', valeur: { v: 1, texte: 'Merci !' }, par: 'extension' } });
    const m2 = mainDe(E), l2 = ligneAuto(E);
    dit(r2.code === 200 && m2.vinted_offre_accepte_msg.texte === 'Merci !' && sansCles(m2, 'vinted_offre_accepte_msg') === sansCles(MAIN, 'vinted_offre_accepte_msg') && l2 && l2.cles.vinted_offre_accepte_msg.texte === 'Merci !',
      'R2 Extension : le message d’acceptation enregistré, aucune autre clé de main touchée', JSON.stringify([r2.code, r2.body]));
    const r3 = await appel({ u: G, corps: { cle: CLE_F(), valeur: { 111: { numero: '99', buyPrice: 1, min: '65' }, 222: { refuse: '30' }, 333: { min: '5' } } } });
    const f3 = mainDe(G).vinted_annonce_numeros;
    dit(r3.code === 200 && f3[111].numero === '12' && f3[111].buyPrice === 40 && f3[111].min === '65' && f3[222].refuse === '30' && f3[222].numero === '13' && !f3[333]
        && JSON.stringify(r3.body.ignorees) === '["333"]' && sansCles(mainDe(G), 'vinted_offres_auto', 'vinted_annonce_numeros') === sansCles(MAIN, 'vinted_offres_auto', 'vinted_annonce_numeros'),
      'R3 prix mini : seuls `min`/`refuse` des fiches existantes changent (N°, prix d’achat intacts, fiche inconnue ignorée)', JSON.stringify([r3.code, r3.body, f3]));
    const avant = stable(mainDe(G));
    const r4 = await appel({ u: G, corps: { cle: 'vinted_sale_overrides', valeur: {} } });
    const r4b = await appel({ u: G, corps: { cle: 'main', valeur: {} } });
    dit(r4.code === 400 && r4b.code === 400 && stable(mainDe(G)) === avant, 'R4 une clé hors liste (ventes, main) : 400, rien d’écrit', JSON.stringify([r4.code, r4b.code]));
    const n0 = appelsRpc.length;
    const r5 = await appel({ u: P, plan: 'pro', corps: { cle: 'vinted_offres_auto', valeur: true } });
    const r5b = await appel({ u: G, acc: { obligatoire: false }, corps: { cle: 'vinted_offres_auto', valeur: false } });
    dit(r5.code === 409 && r5b.code === 409 && appelsRpc.length === n0 && mainDe(P).vinted_offres_auto === false, 'R5 offre complète, ou abonnement pas obligatoire : 409 (ils écrivent eux-mêmes), rien d’écrit', JSON.stringify([r5.code, r5b.code]));
    pannes.lecture = true;
    const r6 = await appel({ u: E, plan: 'extension', corps: { cle: 'vinted_offres_auto', valeur: true, par: 'extension' } });
    pannes.lecture = false;
    dit(r6.code === 503 && appelsRpc.length === n0 && mainDe(E).vinted_offres_auto === false, 'R6 lecture de main ratée : 503, RIEN d’écrit', JSON.stringify([r6.code, r6.body]));
    const r7 = await appel({ session: false, corps: { cle: 'vinted_offres_auto', valeur: true } });
    dit(r7.code === 401, 'R7 sans session : 401');
  }

  // ── A · l'app
  console.log('── A · l’app (src/abonnement/automatismesServeur.js, App.jsx)');
  {
    const M = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'automatismesServeur.js'));
    const abo = (plan, extra = {}) => ({ ok: true, obligatoire: true, proprietaire: false, plan, ...extra });
    dit(M.parLeServeur('vinted_offres_auto', abo('gratuit')) && !M.parLeServeur('vinted_baisse_regle', abo('extension')) && !M.parLeServeur('vinted_offres_auto', abo('pro'))
        && !M.parLeServeur('vinted_offres_auto', abo('gratuit', { proprietaire: true })) && !M.parLeServeur('vinted_offres_auto', abo('gratuit', { obligatoire: false }))
        && !M.parLeServeur('vinted_sale_overrides', abo('gratuit')) && !M.parLeServeur('vinted_offres_auto', null),
      'A1 par le serveur : une clé de la liste, au Gratuit seulement (ni 9,99 € qui écrit en direct depuis le 22 déc. soir, ni offre complète, ni propriétaire, ni « pas su »)');
    const av = { 111: { numero: '12', buyPrice: 40, min: '60' }, 222: { numero: '13' } };
    const ap = { 111: { numero: '12', buyPrice: 40, min: '65' }, 222: { numero: '14' } };
    const d = M.demandeAutomatisme('vinted_annonce_numeros', av, ap);
    dit(d && JSON.stringify(d.valeur) === JSON.stringify({ 111: { min: '65' } }) && M.demandeAutomatisme('vinted_annonce_numeros', av, { ...av }) === null && M.demandeAutomatisme('vinted_sale_overrides', {}, { a: 1 }) === null,
      'A2 fiches : seule la fiche au prix mini changé part, réduite à `min`/`refuse` (un N° changé ne part pas)', JSON.stringify(d));
    let vu = null;
    const r = await M.envoyerAutomatisme({ cle: 'vinted_offres_auto', valeur: true }, { fetcher: async (u, o) => { vu = [u, JSON.parse(o.body)]; return { ok: true, json: async () => ({ ok: true }) }; }, entetes: { Authorization: 'Bearer x' } });
    const rKo = await M.envoyerAutomatisme({ cle: 'vinted_offres_auto', valeur: true }, { fetcher: async () => ({ ok: false, status: 503, json: async () => ({ ok: false, raison: 'pas-su' }) }) });
    dit(r.ok && vu[0] === '/api/compte?mode=automatismes' && vu[1].cle === 'vinted_offres_auto' && rKo.ok === false && rKo.raison === 'pas-su', 'A3 l’envoi : la route `automatismes` ; un refus est rendu (jamais « fait »)');
    const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    const iSave = app.indexOf('const save = (k,v,quand) => {'), iFin = app.indexOf('_saveTimers[k] = setTimeout(executer, 500);', iSave);
    const corpsSave = iSave >= 0 && iFin > iSave ? app.slice(iSave, iFin) : '';
    dit(/save\.serveur\(owner, k, _lireJson\(avantTxt\), r\.v\)/.test(corpsSave) && /save\.serveur = \(owner, k, avant, v\) => \{[\s\S]{0,400}demandeAutomatisme\(k, avant, v\)[\s\S]{0,300}parLeServeur\(k, abo\)[\s\S]{0,200}envoyerAutomatisme\(/.test(app),
      'A4 `save` (App.jsx) passe chaque réglage rangé à `save.serveur`, qui lit l’offre puis envoie par la route');
  }

  // ── X · l'extension
  console.log('── X · l’extension (background.js)');
  {
    const K = await import('file://' + path.join(RACINE, 'api', '_lib', 'automatismes-cles.js'));
    const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
    const mm = bg.match(/const CLES_AUTOMATISMES_SERVEUR = (\[[^\]]*\]);/);
    const liste = mm ? JSON.parse(mm[1].replace(/'/g, '"').replace(/\s+/g, ' ')) : null;
    dit(liste && JSON.stringify(liste) === JSON.stringify(K.CLES_LIGNE), 'X1 la liste de l’extension = celle du serveur (`CLES_LIGNE`)', JSON.stringify(liste));
    const { faireFond } = require(path.join(RACINE_DEPOT, 'scripts', '_fond-vm.cjs'));
    const fond = () => {
      const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), vrm: async (e) => (e.mode === 'automatismes' ? { status: 200, body: { ok: true } } : null) });
      const fetch0 = f.ctx.fetch;
      f.ctx.fetch = async (url, opts = {}) => {
        const s = String(url), m = String(opts.method || 'GET').toUpperCase();
        if (/\/rest\/v1\/app_data\?id=eq\.vrm_reglages_auto&select=data/.test(s) && m === 'GET') return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => [{ data: { v: 1, rev: 2, cles: { vinted_offres_auto: false } } }], text: async () => '' };
        if (/\/rest\/v1\/app_data/.test(s) && (m === 'PATCH' || m === 'POST')) return { ok: false, status: 403, headers: { get: () => 'application/json' }, json: async () => ({ code: '42501' }), text: async () => '{"code":"42501"}' };
        return fetch0(url, opts);
      };
      f.routes = () => f.j.vrmApi.filter((e) => e.mode === 'automatismes');
      return f;
    };
    {
      const f = fond();
      let r = 'erreur';
      try { r = await f.ctx.modifierLigneCas('vrm_reglages_auto', (d) => ({ v: 1, cles: { ...(d && d.cles), vinted_offres_auto: true } })); } catch (e) { r = 'erreur:' + e.message; }
      const rt = f.routes();
      dit(r === true && rt.length === 1 && rt[0].corps.cle === 'vinted_offres_auto' && rt[0].corps.valeur === true && rt[0].corps.par === 'extension',
        'X2 panneau : la ligne refusée par la base (403) ⇒ le réglage part par la route, l’écriture réussit', JSON.stringify({ r, rt: rt.map((e) => e.corps) }));
    }
    {
      const f = fond();
      let r = 'erreur';
      try { r = await f.ctx.modifierLigneCas('vrm_reglages_auto', (d) => ({ v: 1, cles: { ...(d && d.cles), vrm_reponses_rapides: { a: 1 } } })); } catch (e) { r = 'erreur:' + e.message; }
      dit(r === null && f.routes().length === 0, 'X3 une clé hors liste ne part pas (l’écriture reste un échec)', JSON.stringify({ r, n: f.routes().length }));
    }
    // X4 (1er janv. 2027) « Filtres des favoris » et « Dressing amélioré », allumés AU GRATUIT depuis le panneau : rangés par la route, pour CE compte, relus.
    for (const [section, nom] of [['favoris', 'Filtres des favoris'], ['dressing', 'Dressing amélioré']]) {
      const f = fond(), range = {}, f1 = f.ctx.fetch, oui = (j) => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => j, text: async () => JSON.stringify(j) });
      f.ctx.fetch = async (url, opts = {}) => {
        const u = String(url), m = String(opts.method || 'GET').toUpperCase();
        if (/mode=automatismes/.test(u)) { const c = JSON.parse(opts.body); range[c.cle] = c.valeur; }
        if (/app_data\?id=eq\.main/.test(u) && m === 'GET') return oui([{}]);
        if (/app_data\?id=eq\.vrm_reglages_auto/.test(u) && m === 'GET') return oui([/select=data(&|$)/.test(u) ? { data: { v: 1, rev: 2, cles: { ...range } } } : { cles: { ...range } }]);
        return f1(url, opts);
      };
      f.ctx.offrePanneau = async () => ({ etat: 'lu', plan: 'gratuit' });
      let r; try { r = await f.ctx.reglageAutoCarte({ cle: 'vinted_bleam', valeur: { uid: '111', section, valeur: { actif: true } }, confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0, id: f.ctx.chrome.runtime.id }); } catch (e) { r = { erreur: e.message }; }
      const v = range.vinted_bleam && range.vinted_bleam.comptes && range.vinted_bleam.comptes['111'];
      dit(!!(r && r.ok === true && r.relu === true && v && v[section] && v[section].actif === true) && f.routes().length === 1, `X4 Gratuit : « ${nom} » allumé dans le panneau ⇒ rangé par le serveur pour CE compte, puis relu`, JSON.stringify({ r, v, n: f.routes().length }));
    }
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-automatismes-serveur : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
function CLE_F() { return 'vinted_annonce_numeros'; }
