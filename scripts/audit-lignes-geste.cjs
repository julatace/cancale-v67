// ════════════════════════════════════════════════════════════════════════════
//  audit-lignes-geste — la route `POST /api/compte?mode=lignes-geste` (api/_lib/lignes-geste.js) EXÉCUTÉE, avec un
//  faux serveur en mémoire (aucune base, aucune clé réelle), et la liste de l'extension comparée à celle du serveur.
//   G1 abonnement pas obligatoire, offre complète, propriétaire, « pas su » : rien n'est écrit (409 / 503) ;
//   G2 Gratuit et Extension : seules les lignes de travail d'un geste (coffre, brouillon, trace, catégorie, ce que
//      relit la file des favoris, présence) et les VENTES Vinted sont rangées ; achats, `main` refusés ;
//   G7 (21 déc., décision de Julien, « 1 oui » : un compte Gratuit GARDE l'enregistrement de ses nouvelles ventes Vinted)
//      la liste des ventes et le détail d'une transaction VENDEUR (même n°) sont rangés ; un détail acheteur, sans côté,
//      d'un autre n°, la liste des achats : refusés — ROUGE sur le code d'avant (qui refusait toute vente) ;
//   G3 le propriétaire de la ligne est TOUJOURS le vendeur de la session (jamais un champ du corps) ;
//   G4 bornes : sans session 401, trop de lignes 400, trop gros 413, écriture ratée 503 (jamais 200) ;
//   G5 l'extension (`LIGNES_GESTE_RE`, background.js) n'envoie que ce que le serveur accepterait ;
//   G6 le VRAI background.js (vm) : refus de la base (403) ⇒ un coffre, la liste des ventes, un détail vendeur passent par
//      la route ; un détail acheteur, la liste des achats non ; 409 retenu.
//   G12 plus de 40 lignes : par paquets de 40, une part de l'heure gardée pour ses gestes, le reste dit puis repris.
//  Preuve : `--prouve` rejoue 12 mutations (dans une copie) qui doivent toutes rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.join(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE || RACINE_DEPOT;

const MUTATIONS = [
  ['plus de 40 lignes : tout abandonné (avant le 1er janv.)', 'vinted-sync-extension/background.js', "if (!Array.isArray(list) || list.length <= LOT_GESTE) return", "if (true) return"],
  ['l’envoi en masse prend toute l’heure', 'vinted-sync-extension/background.js', "if (h.n + lot.length > max)", "if (false)"],
  ['« tout gardé » dit alors qu’il en reste', 'vinted-sync-extension/background.js', "return _lotsGesteReste ? {", "return _lotsGesteReste ? { ok: true, n: items.length } : false ? {"],
  ['écrit sans abonnement obligatoire', 'api/_lib/lignes-geste.js', "  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };", ''],
  ['écrit pour une offre complète', 'api/_lib/lignes-geste.js', "  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };", ''],
  ['tout passe (main, achats)', 'api/_lib/lignes-geste.js', "{ nom: 'presence', re: new RegExp(`^presence_${NAV}$`) },", "{ nom: 'presence', re: new RegExp(`^presence_${NAV}$`) }, { nom: 'tout', re: /^(main|harvest_.*)$/ },"],
  ['extension : pas de route', 'vinted-sync-extension/background.js', "if (table === 'app_data' && res.status === 403 && await lignesGesteParServeur(list)) {", "if (false) {"],
  ['extension : tout part', 'vinted-sync-extension/background.js', "  const lignes = list.filter((r) => r && (LIGNES_GESTE_RE.test(String(r.id || '')) || detailVenteGeste(r))).map(", "  const lignes = list.filter((r) => r).map("],
  // (21 déc.) Le code d'avant : aucune vente ne passait.
  ['serveur : ventes refusées (avant le 21 déc.)', 'api/_lib/lignes-geste.js', "  { nom: 'ventes', re: new RegExp(`^harvest_${UID}_orders_sold$`) },", ''],
  ['serveur : un achat passe pour une vente', 'api/_lib/lignes-geste.js', "t.user_side === 'seller' && String(t.id) === m[1]);\n};", "t.user_side);\n};"],
  ['extension : le détail d’une vente ne part pas', 'vinted-sync-extension/background.js', "LIGNES_GESTE_RE.test(String(r.id || '')) || detailVenteGeste(r))", "LIGNES_GESTE_RE.test(String(r.id || '')))"],
  // (21 déc., décision finale) les places de comptes Vinted et les achats de l'Extension.
  ['un brouillon pris pour un compte', 'api/_lib/lignes-geste.js', "|^vrm_favoris_reglages_(${UID})$`);", "|^(?:vinted_brouillon|vrm_favoris_reglages)_(${UID})$`);"],
  ['registre des places muet = écrit', 'api/_lib/lignes-geste.js', "    if ([...verdict.values()].includes('pas-su')) return repondre(503, { ok: false, raison: 'pas-su' });\n", ''],
  ['comptes illimités au Gratuit', 'api/_lib/lignes-geste.js', "  const max = droitsDuPlan(p.plan).comptesVinted;", "  const max = null;"],
  ['Extension sans ses achats', 'api/_lib/lignes-geste.js', "  { nom: 'achats', re: new RegExp(`^harvest_${UID}_orders_purchased$`) },", ''],
  ['propriétaire lu du corps', 'api/_lib/lignes-geste.js', "map((l) => ({ owner: u.id, id: String(l.id), data: l.data }))", "map((l) => ({ owner: l.owner || u.id, id: String(l.id), data: l.data }))"],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lignes-geste-'));
    for (const x of ['api', 'scripts', 'src', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(d, 'package.json'));
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-lignes-geste.cjs')], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe', timeout: 120000 }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert'}`);
    if (rouge) attrapees++;
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const MOI = '11111111-2222-4333-8444-555555555555';
const AUTRE = '99999999-2222-4333-8444-555555555555';
const GESTE = ['harvest_123_label_4400001', 'harvest_123_label_latest', 'coffre_123_456', 'vinted_brouillon_789',   // 789 : le n° d'un BROUILLON, pas un compte Vinted
  'repub_trace_123_nav-1', 'vinted_champs_1231', 'vinted_tailles_77',
  'harvest_123_notifications', 'harvest_123_favoris_archive', 'harvest_123_wreq_api_v2_conversations', 'harvest_123_inbox',
  'harvest_123_listings', 'harvest_123_conv_9876', 'vrm_favoris_reglages_123', 'presence_abc-DEF_1'];
const DONNEES = ['main', 'harvest_123_sales', 'harvest_123_orders', 'harvest_123_purchases', 'harvest_123_txn_55', 'vinted_accounts', 'harvest_123_orders_purchased', 'harvest_123_orders_sold_x',
  'coffre_123', 'coffre_abc_456', 'harvest_x_listings', 'vrm_urssaf_declare', 'vrm_operations_v1', 'harvest_123_listings_extra', 'presence_', 'import_vinted_123', 'harvest_123_label_', 'harvest_123_label_abc'];

(async () => {
  const L = await import('file://' + path.join(RACINE, 'api', '_lib', 'lignes-geste.js'));
  process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
  // (21 déc.) les places de comptes Vinted (064) : `places` = les comptes déjà placés, dans l'ordre ; 'PAS_SU' = registre muet.
  const appel = async ({ u = { id: MOI }, acc = { obligatoire: true, proprietaire: false }, plan = 'gratuit', corps, ecrire, places = [] } = {}) => {
    const ecrits = [];
    let code = 0, rendu = null;
    const res = { status(c) { code = c; return this; }, json(j) { rendu = j; return this; }, setHeader() {} };
    await L.routeLignesGeste({ headers: {} }, res, corps, {
      utilisateurDe: async () => u, accesDe: async () => (acc === 'PAS_SU' ? undefined : acc), planDe: async () => (plan === 'PAS_SU' ? { plan: undefined } : { plan }),
      ecrire: ecrire || (async (l) => { ecrits.push(...l); return true; }),
      // (22 déc., QA D3) la route LIT la place (`placeLue`), jamais ne la prend : 0 = une place libre l'attend (rien n'est posé).
      // (23 déc., train app 6) la fenêtre du Gratuit et le compteur d'écritures (migration 068, pas appliquée) : « pas su » ici,
      // comme une base sans la 068 — la route ne joint JAMAIS la base réelle depuis l'audit (garde réseau en CI).
      lireFenetre: async () => undefined, compterEcritures: async () => undefined,
      placeLue: async (o, pf, c, max) => { if (places === 'PAS_SU') return null; const i = places.indexOf(c); if (i >= 0) return i + 1 <= max ? i + 1 : -1; return places.length >= max ? -1 : 0; },
    });
    return { code, rendu, ecrits };
  };
  const tout = [...GESTE, ...DONNEES].map((id) => ({ id, data: { v: 1 }, owner: AUTRE }));

  // G1
  for (const [nom, o] of [['pas obligatoire', { acc: { obligatoire: false } }], ['offre Une plateforme', { plan: 'solo' }], ['offre Toutes', { plan: 'pro' }],
    ['plan pas su (null)', { plan: null }]]) {
    const r = await appel({ ...o, corps: { lignes: tout.slice(0, 5) } });
    dit(r.code === 409 && r.ecrits.length === 0, `G1 ${nom} : 409, rien d’écrit`, `${r.code} ${r.ecrits.length}`);
  }
  { const r = await appel({ acc: 'PAS_SU', corps: { lignes: tout.slice(0, 2) } }); dit(r.code === 503 && !r.ecrits.length, 'G1 accès pas su : 503, rien d’écrit'); }
  { const r = await appel({ plan: 'PAS_SU', corps: { lignes: tout.slice(0, 2) } }); dit(r.code === 503 && !r.ecrits.length, 'G1 plan illisible : 503, rien d’écrit'); }

  // G2 + G3 (par lots de 40 au plus)
  for (const plan of ['gratuit', 'extension']) {
    const r1 = await appel({ plan, corps: { lignes: tout.slice(0, 40) } });
    const ids = new Set(r1.ecrits.map((x) => x.id));
    // (21 déc.) l'Extension range aussi la liste de SES achats (`harvest_{uid}_orders_purchased`) ; le Gratuit non.
    const DONNEES_P = plan === 'extension' ? DONNEES.filter((id) => id !== 'harvest_123_orders_purchased') : DONNEES;
    const geste = GESTE.every((id) => ids.has(id)), aucune = DONNEES_P.every((id) => !ids.has(id));
    dit(r1.code === 200 && geste && aucune, `G2 ${plan} : les ${GESTE.length} lignes de geste rangées, aucune donnée de VRM`, JSON.stringify([...ids].filter((i) => !GESTE.includes(i))));
    dit(r1.rendu && DONNEES_P.every((id) => r1.rendu.refusees.includes(id)), `G2 ${plan} : chaque ligne refusée est NOMMÉE dans la réponse`);
    dit(r1.ecrits.length > 0 && r1.ecrits.every((x) => x.owner === MOI), `G3 ${plan} : le propriétaire est le vendeur de la session, jamais celui du corps`);
  }
  { const r = await appel({ corps: { lignes: [{ id: 'coffre_1_2', data: [1, 2] }, { id: 'coffre_1_3', data: null }] } }); dit(r.code === 200 && !r.ecrits.length, 'G2 une donnée qui n’est pas un objet : refusée'); }

  // G7 (21 déc., « 1 oui ») : les ventes Vinted du Gratuit (et de l'Extension) se rangent ; les achats non.
  const tx = (id, side, n = id.split('_').pop()) => ({ id, data: { capturedAt: 1, payload: { transaction: side === undefined ? { id: Number(n) } : { id: Number(n), user_side: side } } } });
  for (const plan of ['gratuit', 'extension']) {
    const ext = plan === 'extension';
    const lignes = [{ id: 'harvest_123_orders_sold', data: { payload: { my_orders: [] } } }, tx('harvest_123_txn_55', 'seller'),
      tx('harvest_123_txn_56', 'buyer'), tx('harvest_123_txn_57', undefined), tx('harvest_123_txn_58', 'seller', '59'),
      { id: 'harvest_123_txn_60', data: { v: 1 } }, { id: 'harvest_123_orders_purchased', data: { payload: {} } }];
    const r = await appel({ plan, corps: { lignes } });
    const ids = r.ecrits.map((x) => x.id).sort();
    // (21 déc., décision finale) L'Extension a aussi SES ACHATS dans VRM : la liste des achats et le détail ACHETEUR (même n°).
    // (22 déc., « gratuits légers », Julien — remplace le « 1 oui » du 21 déc. pour le Gratuit) : le Gratuit ne garde AUCUN
    // historique (ni ventes, ni achats) ; ses annonces actuelles seulement, lues à l'ouverture. L'offre à 10 € garde tout.
    const attendu = ext ? ['harvest_123_orders_purchased', 'harvest_123_orders_sold', 'harvest_123_txn_55', 'harvest_123_txn_56'] : [];
    dit(r.code === 200 && JSON.stringify(ids) === JSON.stringify(attendu) && r.ecrits.every((x) => x.owner === MOI),
      ext ? `G7 extension : ventes ET achats (liste, détail vendeur ou acheteur) rangés ; sans côté, autre n° refusés` : `G7 gratuit (22 déc.) : aucun historique — ventes, détails et achats refusés`, JSON.stringify(ids));
  }
  // G8 (21 déc.) les comptes Vinted de l'offre : Gratuit 1, Extension 5 ; un compte au-delà ⇒ ses lignes refusées ; registre muet ⇒ 503.
  {
    // Le 1er compte a pris SA place par un vrai geste (porte `permis`) : ici, aucune ligne n'en prend.
    const places = ['111'];
    const r1 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'coffre_111_1', data: {} }] } });
    const r2 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'coffre_222_1', data: {} }, { id: 'vinted_champs_9', data: {} }] } });
    const r3 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'vinted_brouillon_55501', data: {} }, { id: 'vinted_brouillon_55502', data: {} }] } });
    dit(r1.code === 200 && r1.ecrits.length === 1 && r2.code === 200 && r2.ecrits.map((x) => x.id).join() === 'vinted_champs_9' && r2.rendu.refusees.includes('coffre_222_1') && r3.ecrits.length === 2 && places.length === 1,
      'G8 Gratuit : le compte qui a SA place range ses lignes ; un 2e compte est refusé ; une ligne d’aucun compte (catégorie, brouillon) passe', JSON.stringify([r1.ecrits.map((x) => x.id), r2.ecrits.map((x) => x.id), r2.rendu]));
    // (22 déc., QA D3) Une ligne captée d'un 2e compte, AVANT tout geste : rangée (une place est libre) mais AUCUNE place prise —
    // le compte principal garde la sienne pour son premier geste.
    const vides = [];
    const rv = await appel({ plan: 'gratuit', places: vides, corps: { lignes: [{ id: 'harvest_70009_listings', data: { payload: {} } }] } });
    dit(rv.code === 200 && rv.ecrits.length === 1 && vides.length === 0, 'G8b une ligne captée ne prend JAMAIS de place (seul un vrai geste en prend une)', JSON.stringify([rv.code, rv.ecrits.length, vides]));
    // (22 déc., QA D2/D4) Le BORDEREAU capté passe pour toutes les offres, même pour un compte au-delà des places.
    for (const plan of ['gratuit', 'extension']) {
      const pb = plan === 'gratuit' ? ['111'] : ['1', '2', '3', '4', '5'];
      const rb = await appel({ plan, places: pb, corps: { lignes: [{ id: 'harvest_70009_label_4400001', data: { pdfB64: 'JVBERi0=' } }, { id: 'harvest_70009_label_latest', data: { pdfB64: 'JVBERi0=' } }] } });
      dit(rb.code === 200 && rb.ecrits.map((x) => x.id).sort().join() === 'harvest_70009_label_4400001,harvest_70009_label_latest', `G9 ${plan} : le bordereau d’un compte au-delà des places est rangé (obligation d’envoi)`, JSON.stringify([rb.code, rb.rendu]));
    }
    { const rb = await appel({ plan: 'gratuit', places: 'PAS_SU', corps: { lignes: [{ id: 'harvest_70009_label_4400001', data: {} }] } }); dit(rb.code === 200 && rb.ecrits.length === 1, 'G9 registre des places muet : le bordereau passe quand même', JSON.stringify([rb.code, rb.rendu])); }
    const pl = ['901', '902', '903', '904', '905'];
    const rs = [];
    for (let i = 1; i <= 6; i++) rs.push(await appel({ plan: 'extension', places: pl, corps: { lignes: [{ id: `harvest_${900 + i}_listings`, data: {} }] } }));
    dit(rs.slice(0, 5).every((r) => r.ecrits.length === 1) && rs[5].ecrits.length === 0 && rs[5].rendu.comptes && rs[5].rendu.comptes.plafond === 5, 'G8 Extension : 5 comptes Vinted rangent, le 6e est refusé', JSON.stringify(rs.map((r) => r.ecrits.length)));
    const rp = await appel({ plan: 'gratuit', places: 'PAS_SU', corps: { lignes: [{ id: 'coffre_111_1', data: {} }] } });
    dit(rp.code === 503 && !rp.ecrits.length, 'G8 registre des places muet : 503, rien d’écrit (jamais une place offerte)', JSON.stringify([rp.code, rp.rendu]));
  }
  { const r = await appel({ plan: 'pro', corps: { lignes: [tx('harvest_123_txn_55', 'seller')] } }); dit(r.code === 409 && !r.ecrits.length, 'G7 offre complète : elle écrit elle-même (409), rien par la route'); }

  // G4
  { const r = await appel({ u: null, corps: { lignes: tout.slice(0, 1) } }); dit(r.code === 401 && !r.ecrits.length, 'G4 sans session : 401'); }
  { const r = await appel({ corps: { lignes: Array.from({ length: 41 }, (_, i) => ({ id: `coffre_1_${i + 1}`, data: {} })) } }); dit(r.code === 400 && !r.ecrits.length, 'G4 41 lignes : 400'); }
  { const r = await appel({ corps: { lignes: [{ id: 'harvest_1_listings', data: { x: 'a'.repeat(L.OCTETS_MAX + 10) } }] } }); dit(r.code === 413 && !r.ecrits.length, 'G4 plus de 4 Mo : 413'); }
  { const r = await appel({ corps: { lignes: [{ id: 'coffre_1_2', data: {} }] }, ecrire: async () => false }); dit(r.code === 503 && r.rendu && r.rendu.ok === false, 'G4 écriture ratée : 503, jamais 200'); }

  // G5 : l'extension n'envoie que ce que le serveur accepte.
  const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const m = /const LIGNES_GESTE_RE = (\/.+\/);\n/.exec(bg);
  dit(!!m, 'G5 la liste de l’extension est là');
  if (m) {
    const re = eval(m[1]);   // eslint-disable-line no-eval — un littéral d'expression régulière du dépôt
    const echant = [...GESTE, ...DONNEES, 'coffre_0_1', 'harvest_123_conv_', 'repub_trace_1_' + 'x'.repeat(65), 'vinted_champs_12345678901'];
    // (21 déc.) l'extension envoie aussi ce que l'offre Extension accepte (ses achats) : la route juge selon le plan.
    const ecarts = echant.filter((id) => re.test(id) !== !!(L.familleGeste(id) || L.familleDuPlan('extension', id)));
    dit(ecarts.length === 0, 'G5 extension = serveur sur chaque identifiant essayé', ecarts.join(', '));
  }
  // G6 : le VRAI background.js (vm) — la base refuse (403) ⇒ les lignes de geste passent par la route ; le reste non.
  const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
  const fondRefus = (reponse) => {
    const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), vrm: async (e) => (e.mode === 'lignes-geste' ? reponse(e) : null) });
    const fetch0 = f.ctx.fetch;
    f.ctx.fetch = async (url, opts = {}) => {
      if (/\/rest\/v1\/app_data\?on_conflict=/.test(String(url)) && String(opts.method || '').toUpperCase() === 'POST')
        return { ok: false, status: 403, headers: { get: () => 'application/json' }, json: async () => ({ code: '42501' }), text: async () => '{"code":"42501"}' };
      return fetch0(url, opts);
    };
    f.routes = () => f.j.vrmApi.filter((e) => e.mode === 'lignes-geste');
    return f;
  };
  const OUI = (e) => ({ status: 200, body: { ok: true, acceptees: (e.corps.lignes || []).map((l) => l.id), refusees: [] } });
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: { title: 'inventé' } }], 'id');
    const rt = f.routes();
    dit(r === true && rt.length === 1 && rt[0].corps.lignes[0].id === 'coffre_111_222' && /^Bearer /.test(String(rt[0].headers.Authorization || '')),
      'G6 extension : coffre refusé par la base ⇒ rangé par la route (session du vendeur), l’écriture réussit', JSON.stringify({ r, n: rt.length }));
  }
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'harvest_111_sales', data: {} }], 'id');
    dit(r === false && f.routes().length === 0, 'G6 extension : une ligne inconnue (« harvest_…_sales ») refusée ne part pas vers la route', JSON.stringify({ r, n: f.routes().length }));
  }
  // (21 déc., « 1 oui ») Les ventes Vinted captées, refusées par la base (Gratuit, abonnement exigé) ⇒ rangées par la route.
  for (const [id, data, attendu, nom] of [
    ['harvest_111_orders_sold', { payload: { my_orders: [{ transaction_id: 9 }] } }, true, 'la liste des ventes'],
    ['harvest_111_txn_9', { payload: { transaction: { id: 9, user_side: 'seller', status: 230 } } }, true, 'le détail d’une vente (côté vendeur)'],
    // (21 déc., décision finale) les achats partent aussi (l'offre Extension les range ; au Gratuit, la route les refuse).
    ['harvest_111_txn_8', { payload: { transaction: { id: 8, user_side: 'buyer', status: 230 } } }, true, 'le détail d’un achat (côté acheteur)'],
    ['harvest_111_orders_purchased', { payload: { my_orders: [] } }, true, 'la liste des achats'],
    ['harvest_111_txn_7', { payload: { transaction: { id: 7, status: 230 } } }, false, 'un détail sans côté'],
  ]) {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id, data }], 'id');
    const n = f.routes().length;
    dit(attendu ? (r === true && n === 1 && f.routes()[0].corps.lignes[0].id === id) : (r === false && n === 0),
      `G6 extension : ${nom} refusé par la base ⇒ ${attendu ? 'rangé par la route' : 'ne part pas vers la route'}`, JSON.stringify({ r, n }));
  }
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }, { id: 'main', data: {} }], 'id');
    dit(r === false && f.routes().length === 0, 'G6 extension : un envoi mêlé (geste + main) ne part pas', JSON.stringify({ r, n: f.routes().length }));
  }
  // G12 (1er janv. 2027) PLUS DE 40 LIGNES : « Tout enregistrer » et le coffre de tout le dressing, au Gratuit (et à Starter si la base refuse), jugés par la VRAIE règle du serveur.
  {
    const S = await import(require('url').pathToFileURL(path.join(RACINE, 'api/_lib/lignes-geste.js')).href);
    for (const [plan, n, attendu] of [['gratuit', 41, 41], ['gratuit', 200, 80], ['extension', 200, 200]]) {
      const ranges = new Map(); let plusGros = 0;
      const f = fondRefus((e) => {
        const l = e.corps.lignes || []; plusGros = Math.max(plusGros, l.length);
        const d = S.decisionLignesGeste({ acc: { obligatoire: true }, plan, lignes: l, fenetreJusqua: Date.now() + 60000, owner: 'inventé' });
        if (!d.ok) return { status: d.status, body: { ok: false, raison: d.raison } };
        for (const x of l) if (d.acceptees.includes(String(x.id))) ranges.set(String(x.id), x.data);
        return { status: 200, body: { ok: true, acceptees: d.acceptees, refusees: d.refusees } };
      });
      const items = Array.from({ length: n }, (_, i) => ({ id: 900000 + i, title: 'inventé ' + i, price: { amount: '10.0', currency_code: 'EUR' }, photos: [{ url: 'https://images1.vinted.net/t/x' + i + '/f800/1.jpeg' }] }));
      f.ctx.offrePanneau = async () => ({ etat: 'lu', plan });
      f.ctx.cloudCompte = async () => ({ uid: '111' }); f.ctx.donneesInfosPage = async () => ({ parId: Object.fromEntries(items.map((x) => [x.id, x])) });
      const vraiTout = f.ctx.sbGetTout; f.ctx.sbGetTout = async (q) => (/coffre/.test(q) ? JSON.parse(JSON.stringify([...ranges].map(([id, data]) => ({ id, data })))) : vraiTout(q));
      const r = await f.ctx.cloudTout({}, {}), d = { r, ranges: ranges.size, plusGros, appels: f.routes().length };
      dit(ranges.size === attendu && plusGros <= S.LIGNES_MAX, `G12 ${plan}, ${n} annonces : ${attendu} rangées par le serveur, 40 au plus par envoi`, JSON.stringify(d));
      dit(attendu === n ? r.ok === true && r.n === n : r.ok === false && r.code === 'partiel' && r.reste === n - attendu, `G12 ${plan}, ${n} annonces : l’écran dit ${attendu === n ? 'tout gardé' : `ce qui reste (${n - attendu})`}`, JSON.stringify(d));
      if (attendu < n) {
        const avant = f.routes().length, c1 = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }], 'id'), encore = await f.ctx.cloudTout({}, {});
        dit(c1 === true && f.routes().length === avant + 1 && encore.code === 'partiel', `G12 ${plan} : il reste de la place dans l’heure pour le coffre d’une republication, l’envoi en masse attend`, JSON.stringify({ c1, encore }));
        await f.ctx.chrome.storage.local.set({ vrm_lots_geste: { t: Date.now() - 3700000, n: 80 } });
        await f.ctx.cloudTout({}, {}); dit(ranges.size === attendu * 2 + 1, `G12 ${plan} : l’heure suivante reprend où il en était, sans renvoyer ce qui est gardé`, String(ranges.size));
      }
    }
  }
  {
    const f = fondRefus(() => ({ status: 409, body: { ok: false, raison: 'ecriture-directe' } }));
    const r1 = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }], 'id');
    const r2 = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_333', data: {} }], 'id');
    dit(r1 === false && r2 === false && f.routes().length === 1, 'G6 extension : « écris toi-même » (409) retenu, la route n’est pas rappelée aussitôt', JSON.stringify({ r1, r2, n: f.routes().length }));
  }
  {
    const f = fondRefus((e) => ({ status: 200, body: { ok: true, acceptees: [], refusees: (e.corps.lignes || []).map((l) => l.id) } }));
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }], 'id');
    dit(r === false, 'G6 extension : le serveur refuse la ligne ⇒ l’écriture est un échec (le coffre manquant arrête la republication)', JSON.stringify({ r }));
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
