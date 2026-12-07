#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « TOUT SUPPRIMER » UN COMPTE VINTED (1er déc.) — LA RÈGLE ET SES ÉCRITURES, EXÉCUTÉES
//
//  On EXÉCUTE le vrai src/compteToutSupprimer.js, la vraie `apiToutSupprimer` de
//  src/ecrans/Reglages.jsx, le vrai `lireTout` et la vraie `purgerComptesSupprimes`
//  d'App.jsx (dans un `vm`), contre une base INVENTÉE à la forme de PostgREST :
//  `like` avec le `_` joker et `\` qui échappe, `in.(…)`, `owner=eq.`, plafond
//  silencieux de 1 000 lignes + `Range`, projections `data->>x`, DELETE qui rend les
//  lignes effacées (`return=representation`) — ou RIEN (droit absent), au choix.
//
//  Deux vendeurs, trois comptes Vinted du même vendeur : « 35 » (supprimé), « 352 » et
//  « 3500 » (le piège du préfixe), plus un AUTRE vendeur qui a aussi un « 35 ».
//   1. Supprimer « 35 » efface SES lignes et seulement les siennes : tout le reste de la
//      base est identique OCTET POUR OCTET (comptes 352/3500, autre vendeur, main hors
//      ses entrées, N° et fiches, déclarations URSSAF, factures émises, lignes de l'extension) ;
//   2. le pool de N° et les fiches ne bougent pas (aucun N° libéré ni redonné) ;
//   3. ses ventes / achats / versements GARDÉS par défaut (et le registre le note :
//      la purge du démarrage ne les vide pas) ; décochés ⇒ partis aussi ;
//   4. ses entrées des cartes de `main` retirées, celles des autres comptes intactes ;
//   5. écarté AVANT l'effacement (vrm_blocked_accounts) — liste illisible ⇒ RIEN effacé ;
//   6. une lecture d'inventaire ratée ⇒ rien effacé ; un DELETE refusé ⇒ « pas tout
//      supprimé », le reste NOMMÉ, et « Réessayer » finit le travail ;
//   7. DELETE sans droit (0 ligne rendue) ⇒ le repli VIDE les lignes, et le dit juste ;
//   8. le nom tapé : la casse et les espaces ignorés, un autre nom refusé.
//  `--prouve` : chaque mutation de la règle ⇒ au moins un rouge.
//  Aucune donnée réelle : tout est inventé.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), os = require('node:os');
const { reLike } = require('./bancs/_base-ecritures.cjs');
const RACINE = path.join(__dirname, '..');
const { sourceAppDe } = require('./_source-app.cjs');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');

const extraire = (src, debut, fin = '\n};') => { const i = src.indexOf(debut); if (i < 0) throw new Error('introuvable : ' + debut); const j = src.indexOf(fin, i); return src.slice(i, j + fin.length); };

// ── LA BASE INVENTÉE ────────────────────────────────────────────────────────
const O = 'vendeur-moi', X = 'vendeur-autre';
function fabriquer() {
  const L = [];
  const a = (id, data, owner = O) => L.push({ id, owner, data });
  for (const u of ['35', '352', '3500']) {
    a(`harvest_${u}_listings`, { nItems: 95, payload: { items: [{ id: 1, title: 'x' }] }, uid: u });
    a(`harvest_${u}_orders_sold`, { nItems: 412, payload: { my_orders: [] } });
    a(`harvest_${u}_orders_purchased`, { nItems: 380, payload: { my_orders: [] } });
    a(`harvest_${u}_billing`, { payload: {} });
    a(`harvest_${u}_releve_2026-11`, { payload: {} });
    a(`harvest_${u}_inbox`, { nItems: 30 });
    a(`harvest_${u}_label_123456789`, { pdfB64: 'JVBERi0x' });
    a(`harvest_${u}_suivi_99`, { x: 1 });
    a(`harvest_${u}_wreq_api_v2_photos`, { x: 1 });
    a(`harvest_${u}_seen_urls`, { x: 1 });
    a(`coffre_${u}_7001`, { x: 1 });
    a(`courbes_annonces_${u}_abc`, { uid: u });
    a(`actions_compte_${u}_abc`, { uid: u });
    a(`journal_vrm_${u}_abc`, { uid: u });
    for (const p of ['vrm_frein_relais_', 'photo_emprunte_', 'vinted_suivi_', 'import_vinted_', 'vrm_favoris_reglages_', 'vrm_relances_', 'moderation_vinted_']) a(p + u, { uid: u });
  }
  // « 35 » : 1 200 transactions et 40 conversations (au-delà de la page de 1 000).
  for (let i = 0; i < 1200; i++) a(`harvest_35_txn_${100000 + i}`, { t: i });
  for (let i = 0; i < 40; i++) a(`harvest_35_conv_${500 + i}`, { c: i });
  for (let i = 0; i < 5; i++) a(`harvest_352_txn_${200000 + i}`, { t: i });
  a('harvest_35x_bizarre', { garde: 1 });
  a('vinted_brouillon_1', { uid: '35', titre: 'b' });
  a('vinted_brouillon_2', { uid: '352', titre: 'b' });
  // L'AUTRE vendeur a aussi un compte « 35 » : jamais touché.
  a('harvest_35_listings', { nItems: 3 }, X);
  // Les lignes partagées.
  a('main', {
    vinted_used_numeros: ['1', '2', '3', 'B125'],
    vinted_annonce_numeros: { '1': { numero: '1', accountId: '35' }, '9': { numero: '2', accountId: '352' } },
    vrm_urssaf_declare: { '2026-10': { ids: ['vinted:77'], n: 1, ca: 120, at: 'x' } },
    vinted_account_labels: { '35': 'Boutique A', '352': 'Boutique B' },
    vinted_account_emails: { '35': 'a@x', '352': 'b@x' },
    vinted_account_phones: { '35': '06', '352': '07' },
    vrm_roles_comptes: { '35': 'achats', '352': 'perso' },
    vinted_accounts_hidden: ['35', '352'],
    vrm_annonces_retirees: { '35': { at: 1 }, '3500': { at: 2 } },
    vrm_messages_retires: { '352': { at: 1 } },
    vrm_comptes_bloques: { '35': { choix: 'garder' } },
  });
  a('email_invoice_42', { number: 'F-1', transaction: '77', type: 'facture_pro' });
  a('panel_comptes_etat', { comptes: { '35': { etat: 'actif' }, '352': { etat: 'actif' } } });
  a('panel_accounts_off', {});
  a('vrm_blocked_accounts', { uids: ['999'], logins: ['vieux'] });
  return { lignes: L, comptes: [{ vinted_user_id: '35', owner: O, login: 'a_login' }, { vinted_user_id: '352', owner: O, login: 'b_login' }, { vinted_user_id: '3500', owner: O, login: 'c_login' }, { vinted_user_id: '35', owner: X, login: 'autre' }] };
}

function base({ deleteDroit = true, panne = null } = {}) {
  const { lignes, comptes } = fabriquer();
  const m = new Map(lignes.map((l) => [l.owner + '|' + l.id, l]));
  let vinted = comptes.slice();
  const journal = [];
  const params = (u) => { const q = String(u).split('?')[1] || ''; return q.split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [decodeURIComponent(kv.slice(0, i)), decodeURIComponent(kv.slice(i + 1))]; }); };
  const filtreId = (v) => {
    let mm;
    if ((mm = /^eq\.(.*)$/.exec(v))) return (id) => id === mm[1];
    if ((mm = /^like\.(.*)$/.exec(v))) { const re = reLike(mm[1]); return (id) => re.test(id); }
    if ((mm = /^in\.\((.*)\)$/.exec(v))) { const s = new Set(mm[1].split(',').map((x) => x.replace(/^"|"$/g, ''))); return (id) => s.has(id); }
    return () => true;
  };
  const choisir = (ps, owner0) => {
    let L = [...m.values()];
    for (const [k, v] of ps) {
      if (k === 'id') { const f = filtreId(v); L = L.filter((r) => f(r.id)); }
      if (k === 'owner') { const o = v.replace(/^eq\./, ''); L = L.filter((r) => r.owner === o); }
    }
    // La RLS : un vendeur ne voit que ses lignes.
    return L.filter((r) => r.owner === owner0).sort((a, b) => (a.id < b.id ? -1 : 1));
  };
  const proj = (r, sel) => {
    const o = {};
    for (const part of String(sel || 'id').split(',')) {
      const mm = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); const src = mm[2], alias = mm[1] || src.split(/->>|->/).pop();
      if (src === 'id') { o[alias] = r.id; continue; }
      if (src === 'data') { o[alias] = r.data; continue; }
      if (src === 'updated_at') { o[alias] = null; continue; }
      if (src === 'meta') { o[alias] = null; continue; }
      let v = r.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
      o[alias] = v == null ? null : (src.includes('->>') && typeof v !== 'string' ? String(v) : v);
    }
    return o;
  };
  const rep = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: (h) => headers[h.toLowerCase()] || null }, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url, init = {}) => {
    const u = String(url), meth = String(init.method || 'GET').toUpperCase();
    const ps = params(u);
    journal.push(meth + ' ' + u);
    if (panne && panne(u, meth, init)) return rep(500, {});
    if (/\/rest\/v1\/vinted_accounts/.test(u)) {
      if (meth === 'DELETE') { const uid = (ps.find(([k]) => k === 'vinted_user_id') || [])[1].replace(/^eq\./, ''); const ow = ((ps.find(([k]) => k === 'owner') || [])[1] || '').replace(/^eq\./, ''); vinted = vinted.filter((a) => !(a.vinted_user_id === uid && a.owner === O && (!ow || ow === O))); return rep(204, null); }
      return rep(200, vinted.filter((a) => a.owner === O));
    }
    if (meth === 'POST') {
      for (const r of JSON.parse(init.body || '[]')) { const ow = r.owner || O; if (ow !== O) return rep(403, {}); m.set(ow + '|' + r.id, { id: r.id, owner: ow, data: r.data }); }
      return rep(201, []);
    }
    if (meth === 'DELETE') {
      const L = choisir(ps, O);
      if (!deleteDroit) return rep(200, []);
      for (const r of L) m.delete(r.owner + '|' + r.id);
      return rep(200, L.map((r) => ({ id: r.id })));
    }
    const L = choisir(ps, O);
    const range = (init.headers && (init.headers.Range || init.headers.range)) || '';
    // Comme PostgREST : la page par l'en-tête `Range` OU par l'adresse (`limit=`/`offset=`, lireTout du 5 déc.) ; plafond 1 000.
    const mr = /^(\d+)-(\d+)$/.exec(range);
    const off = (ps.find(([k]) => k === 'offset') || [])[1], lim = (ps.find(([k]) => k === 'limit') || [])[1];
    const from = mr ? Number(mr[1]) : off != null ? Number(off) || 0 : 0;
    const taille = Math.min(1000, lim != null ? Number(lim) || 1000 : 1000);
    if ((mr || off != null) && from > 0 && from >= L.length) return rep(416, {}, { 'content-range': `*/${L.length}` });
    const sel = (ps.find(([k]) => k === 'select') || [])[1];
    return rep(200, L.slice(from, from + taille).map((r) => proj(r, sel)));
  };
  const instantane = () => new Map([...m.entries()].map(([k, v]) => [k, JSON.stringify(v)]));
  return { m, fetch, journal, vinted: () => vinted, instantane };
}

// ── LE CODE RÉEL, CHARGÉ ────────────────────────────────────────────────────
async function charger(racine, mutations = {}) {
  let mod = fs.readFileSync(path.join(racine, 'src', 'compteToutSupprimer.js'), 'utf8');
  let reg = fs.readFileSync(path.join(racine, 'src', 'ecrans', 'Reglages.jsx'), 'utf8');
  let app = sourceAppDe(path.join(racine, 'src', 'App.jsx'));
  for (const [cible, f] of Object.entries(mutations)) { if (cible === 'mod') mod = f(mod); if (cible === 'reg') reg = f(reg); if (cible === 'app') app = f(app); }
  const tmp = path.join(os.tmpdir(), `vrm-tsc-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, mod);
  const M = await import('file://' + tmp); fs.unlinkSync(tmp);
  const code = [
    'const PAGE_SB = 1000;',
    extraire(app, 'const lireTout = async (query, opts = {}) => {'),
    // Les imports à la demande (`import('…compteToutSupprimer.js')`) servent le VRAI module chargé ici (`__tsc`).
    extraire(app, 'const purgerComptesSupprimes = async').split("import('./compteToutSupprimer.js')").join('Promise.resolve(__tsc)'),
    'const regleToutSupprimer = () => Promise.resolve(__tsc);',
    extraire(reg, 'const apiToutSupprimer = (() => {', '\n})();'),
    'globalThis.__f = { lireTout, purgerComptesSupprimes, apiToutSupprimer };',
  ].join('\n');
  return { M, code };
}
function monter(charge, b) {
  const main = b.m.get(O + '|main');
  const local = new Map();
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, SUPABASE_URL: 'https://x.test', AUTH: { user: { id: O } },
    sbAuth: (h) => ({ ...(h || {}) }), withOwner: (o) => ({ ...o, owner: O }), fetch: b.fetch,
    sansComptesSupprimes: (r) => r, encodeURIComponent, decodeURIComponent, Promise, Date, JSON, String, Number, Array, Object, Map, Set, RegExp, Error, Boolean,
    localStorage: { setItem: (k, v) => local.set(k, v), getItem: (k) => (local.has(k) ? local.get(k) : null) },
    CLE_SUPPRIMES: 'vrm_comptes_supprimes',
    load: (k, d) => (main.data[k] === undefined ? d : JSON.parse(JSON.stringify(main.data[k]))),
    save: (k, v, quand) => { main.data = { ...main.data, [k]: v }; if (typeof quand === 'function') quand(true); },
    __tsc: charge.M,
    lireLignesDuCompte: null,
  };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(charge.code, ctx, { filename: 'tout-supprimer.vm' });
  // lireLignesDuCompte (App.jsx) pour la purge : préfixe exact, toutes les pages.
  ctx.lireLignesDuCompte = async (uid, select = 'id') => {
    const out = [];
    for (const p of [`harvest_${uid}_`, `coffre_${uid}_`]) {
      const rows = await ctx.__f.lireTout(`id=like.${encodeURIComponent(p.replace(/[\\%_]/g, (c) => '\\' + c))}*&select=${select}`, { voirSupprimes: true });
      if (!Array.isArray(rows)) return null;
      for (const x of rows) if (String(x.id).startsWith(p)) out.push(x);
    }
    return out;
  };
  return { ctx, api: ctx.__f.apiToutSupprimer, local };
}

// ── LE JUGEMENT ─────────────────────────────────────────────────────────────
const SIENS = (id) => /^(harvest|coffre|actions_compte|courbes_annonces|journal_vrm)_35_/.test(id) || /^(vrm_frein_relais|photo_emprunte|vinted_suivi|import_vinted|vrm_favoris_reglages|vrm_relances|moderation_vinted)_35$/.test(id) || id === 'vinted_brouillon_1';
const COMPTA = (id) => /^harvest_35_(orders_sold|txn_|orders_purchased|billing|releve_)/.test(id);

async function juger(racine, mutations, bavard) {
  let ko = 0;
  const dit = (c, msg, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + msg + (d ? ' — ' + d : '')); };
  const charge = await charger(racine, mutations);
  const M = charge.M;

  // 8. Le nom tapé.
  dit(M.nomConfirme('  boutique   a ', 'Boutique A') && !M.nomConfirme('Boutique B', 'Boutique A') && !M.nomConfirme('', ''), 'le nom tapé : casse et espaces ignorés, un autre nom ou un vide refusés');

  for (const garder of [true, false]) {
    const T = garder ? '[compta gardée]' : '[compta effacée]';
    const b = base(); const { api, ctx } = monter(charge, b);
    const avant = b.instantane();
    const mainAvant = JSON.parse(avant.get(O + '|main'));
    const inv = await M.inventaireCompte('35', api.lire);
    dit(inv && inv.comptes.ventes === 412 && inv.comptes.achats === 380 && inv.comptes.annonces === 95 && inv.comptes.conversations === 40 && inv.comptes.bordereaux === 1, `${T} la feuille compte ses ventes, achats, annonces, conversations, bordereaux (lus)`, inv && JSON.stringify(inv.comptes));
    const r = await M.toutSupprimerCompte({ uid: '35', login: 'a_login', garderCompta: garder, api, at: 'T' });
    dit(r.ok === true && r.restantes === 0, `${T} « tout est supprimé » seulement quand la relecture ne trouve plus rien`, JSON.stringify(r));
    const apres = b.instantane();
    // 1. Le reste de la base, octet pour octet.
    const touches = [];
    for (const [k, v] of avant) { const id = k.split('|')[1]; if (k.startsWith(O + '|') && (SIENS(id) || id === 'main' || id === 'vrm_blocked_accounts')) continue; if (apres.get(k) !== v) touches.push(k); }
    dit(touches.length === 0, `${T} aucune autre ligne touchée (352, 3500, 35x, autre vendeur, factures, lignes de l'extension)`, touches.slice(0, 5).join(', '));
    const restants = [...b.m.values()].filter((l) => l.owner === O && SIENS(l.id)).map((l) => l.id);
    const attendus = garder ? restants.every(COMPTA) && restants.length === 1200 + 4 : restants.length === 0;
    dit(attendus, `${T} ses lignes : ${garder ? 'seules ses ventes, achats et versements restent' : 'toutes parties'}`, `${restants.length} restante(s) ${restants.filter((x) => !COMPTA(x)).slice(0, 3).join(',')}`);
    const mainApres = b.m.get(O + '|main').data;
    // 2. N° et fiches, déclarations.
    dit(JSON.stringify(mainApres.vinted_used_numeros) === JSON.stringify(mainAvant.data.vinted_used_numeros) && JSON.stringify(mainApres.vinted_annonce_numeros) === JSON.stringify(mainAvant.data.vinted_annonce_numeros), `${T} le pool de N° et les fiches ne bougent pas`);
    dit(JSON.stringify(mainApres.vrm_urssaf_declare) === JSON.stringify(mainAvant.data.vrm_urssaf_declare), `${T} le registre « J'ai déclaré » est gardé tel quel`);
    // 4. Les cartes.
    const sansA = ['vinted_account_emails', 'vinted_account_phones', 'vrm_roles_comptes', 'vrm_annonces_retirees', 'vrm_comptes_bloques'].every((k) => !Object.prototype.hasOwnProperty.call(mainApres[k] || {}, '35')) && !mainApres.vinted_accounts_hidden.includes('35');
    const autresIntacts = mainApres.vinted_account_emails['352'] === 'b@x' && mainApres.vrm_roles_comptes['352'] === 'perso' && mainApres.vinted_accounts_hidden.includes('352') && mainApres.vrm_annonces_retirees['3500'] && mainApres.vrm_messages_retires['352'] && mainApres.vinted_account_labels['352'] === 'Boutique B';
    dit(sansA && autresIntacts, `${T} ses entrées des cartes de main retirées, celles des autres comptes intactes`);
    dit(garder ? mainApres.vinted_account_labels['35'] === 'Boutique A' : !('35' in mainApres.vinted_account_labels), `${T} son nom ${garder ? 'gardé (sa compta le nomme)' : 'retiré'}`);
    // 5. Écarté.
    const noire = b.m.get(O + '|vrm_blocked_accounts').data;
    dit(noire.uids.includes('35') && noire.uids.includes('999') && noire.logins.includes('a_login') && M.comptaConservee(noire, '35') === garder, `${T} écarté (l'extension ne le recapte plus), la note « compta gardée » juste, l'ancienne liste gardée`);
    const premierEcrit = b.journal.findIndex((l) => /^(DELETE|POST) /.test(l));
    dit(/^POST /.test(b.journal[premierEcrit]) && /vrm_blocked_accounts|app_data$/.test(b.journal[premierEcrit]) && b.journal.slice(0, premierEcrit).every((l) => /^GET /.test(l)), `${T} la première écriture est l'exclusion (avant tout effacement)`);
    dit(!b.vinted().some((a) => a.owner === O && a.vinted_user_id === '35') && b.vinted().some((a) => a.vinted_user_id === '352') && b.vinted().some((a) => a.owner === X && a.vinted_user_id === '35'), `${T} sa ligne vinted_accounts partie ; 352 et le « 35 » de l'autre vendeur restent`);
    dit(!b.journal.some((l) => /^DELETE .*app_data/.test(l) && !/owner=eq\.vendeur-moi/.test(l)), `${T} chaque DELETE porte owner=eq.<lui>`);
    // 3. La purge du démarrage ne vide pas la compta gardée.
    if (garder) {
      b.m.set(O + '|harvest_35_inbox', { id: 'harvest_35_inbox', owner: O, data: { recapte: 1 } });   // l'extension l'avait réécrit
      await ctx.__f.purgerComptesSupprimes();
      const vides = [...b.m.values()].filter((l) => l.owner === O && COMPTA(l.id) && l.data && l.data.supprime === true).length;
      const inbox = b.m.get(O + '|harvest_35_inbox').data;
      dit(vides === 0 && inbox.supprime === true, 'la purge du démarrage vide ce qui a été recapté, jamais sa compta gardée', `${vides} ligne(s) de compta vidée(s)`);
    }
  }

  // 7. DELETE sans droit : le repli vide les lignes.
  { const b = base({ deleteDroit: false }); const { api } = monter(charge, b);
    const avant = b.instantane();
    const r = await M.toutSupprimerCompte({ uid: '35', login: 'a_login', garderCompta: true, api, at: 'T' });
    const pleines = [...b.m.values()].filter((l) => l.owner === O && SIENS(l.id) && !COMPTA(l.id) && !(l.data && l.data.supprime === true)).length;
    const touches = [...avant].filter(([k, v]) => { const id = k.split('|')[1]; return !(k.startsWith(O + '|') && (SIENS(id) || id === 'main' || id === 'vrm_blocked_accounts')) && b.instantane().get(k) !== v; }).length;
    dit(r.ok && pleines === 0 && touches === 0, 'DELETE sans droit (0 ligne rendue) : ses lignes sont VIDÉES, rien d\'autre ne bouge', JSON.stringify({ ok: r.ok, pleines, touches }));
  }
  // 5. Liste des comptes écartés illisible ⇒ rien.
  { const b = base({ panne: (u, meth) => meth === 'GET' && /vrm_blocked_accounts/.test(u) }); const { api } = monter(charge, b);
    const avant = b.instantane();
    const r = await M.toutSupprimerCompte({ uid: '35', garderCompta: true, api, at: 'T' });
    const change = [...avant].some(([k, v]) => b.instantane().get(k) !== v);
    dit(!r.ok && r.etape === 'exclusion' && !change && b.vinted().some((a) => a.owner === O && a.vinted_user_id === '35'), 'liste des comptes écartés illisible ⇒ RIEN n\'est effacé, et la feuille le dit', JSON.stringify(r));
  }
  // 6. Inventaire raté (2e page) ⇒ rien effacé.
  { const b = base({ panne: (u, meth, init) => meth === 'GET' && /harvest/.test(u) && ((init.headers && /^1000-/.test(init.headers.Range || '')) || /[?&]offset=1000(&|$)/.test(u)) }); const { api } = monter(charge, b);
    const r = await M.toutSupprimerCompte({ uid: '35', garderCompta: true, api, at: 'T' });
    const effaces = b.journal.filter((l) => /^DELETE /.test(l)).length;
    dit(!r.ok && r.etape === 'lecture' && r.exclu && effaces === 0, 'une page d\'inventaire ratée ⇒ écarté mais RIEN effacé (pas de demi-liste)', JSON.stringify(r));
  }
  // 6 bis. Un DELETE refusé et le repli refusé ⇒ le reste NOMMÉ ; « Réessayer » finit.
  { let casse = true;
    const b = base({ panne: (u, meth, init) => casse && ((meth === 'DELETE' && /txn_10005/.test(decodeURIComponent(u))) || (meth === 'POST' && /"supprime":true/.test(init.body || ''))) });
    const { api } = monter(charge, b);
    const r = await M.toutSupprimerCompte({ uid: '35', garderCompta: false, api, at: 'T' });
    dit(!r.ok && r.restantes > 0 && r.etape === 'effacement', 'un lot refusé ⇒ « pas tout supprimé », ce qui reste est compté', JSON.stringify(r));
    casse = false;
    const r2 = await M.toutSupprimerCompte({ uid: '35', garderCompta: false, api, at: 'T' });
    const restants = [...b.m.values()].filter((l) => l.owner === O && SIENS(l.id)).length;
    dit(r2.ok && restants === 0, '« Réessayer » reprend et finit (rien effacé deux fois)', JSON.stringify(r2));
  }
  // Un compte qui n'est pas un identifiant Vinted ⇒ rien.
  { const b = base(); const { api } = monter(charge, b);
    const r = await M.toutSupprimerCompte({ uid: '3_', garderCompta: false, api });
    dit(!r.ok && !b.journal.some((l) => !/^GET /.test(l)), 'un uid qui n\'est pas un identifiant Vinted ⇒ rien n\'est écrit');
  }
  return ko;
}

(async () => {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
  if (process.argv.includes('--prouve')) {
    const muts = [
      ['préfixe sans le « _ » final (35 ⇒ 352)', { mod: (s) => s.replace('PREFIXES_SOUS.some((p) => s.startsWith(`${p}${c}_`))', 'PREFIXES_SOUS.some((p) => s.startsWith(`${p}${c}`))').replace("export const echapperLike = (t) => String(t).replace(/[\\\\%_]/g, (c) => '\\\\' + c);", 'export const echapperLike = (t) => String(t);') }],
      ['DELETE sans owner', { reg: (s) => s.replace('app_data?${parOwner()}&id=in.(${liste})', 'app_data?id=in.(${liste})') }],
      ['« ok » sans relecture', { mod: (s) => s.replace('res.ok = !lotRate && res.restantes === 0 && res.compte && res.cartes;', 'res.ok = true;') }],
      ['effacer avant d\'écarter', { mod: (s) => s.replace("if (noire == null) { res.etape = 'exclusion'; return res; }", "if (noire == null) { noire = {}; }") }],
      ['compta jamais gardée', { mod: (s) => s.replace('export const aEffacer = (l, uid, garderCompta) => !!l && ligneDuCompte(l.id, uid, l.u) && !(garderCompta && estLigneCompta(l.id, uid, l.u));', 'export const aEffacer = (l, uid, garderCompta) => !!l && ligneDuCompte(l.id, uid, l.u);') }],
      ['purge qui ignore « conserver »', { app: (s) => s.replace("!(tsc && tsc.estLigneCompta(x.id, uid))", 'true') }],
      ['cartes : tout le main vidé de ses clés', { mod: (s) => s.replace("const v = { ...valeur }; delete v[c];", "const v = {};") }],
      ['inventaire : une lecture ratée ignorée', { mod: (s) => s.replace('    if (!Array.isArray(rows)) return null;\n    for (const r of rows) {', '    if (!Array.isArray(rows)) continue;\n    for (const r of rows) {') }],
    ];
    let vertes = 0;
    for (const [nom, mut] of muts) {
      const cles = Object.keys(mut);
      const src = { mod: lire('src/compteToutSupprimer.js'), reg: lire('src/ecrans/Reglages.jsx'), app: sourceAppDe(path.join(RACINE, 'src', 'App.jsx')) };
      if (cles.every((k) => mut[k](src[k]) === src[k])) { console.log('❌ mutation sans effet : ' + nom); vertes++; continue; }
      const k = await juger(RACINE, mut, false).catch(() => 1);
      console.log((k ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${k} rouge(s)`);
      if (!k) vertes++;
    }
    console.log(vertes ? `\n❌ ${vertes} mutation(s) passée(s) au vert` : '\n✅ chaque mutation rougit');
    process.exit(vertes ? 1 : 0);
  }
  const racine = arg('--src') ? path.resolve(arg('--src')) : RACINE;
  let ko;
  try { ko = await juger(racine, {}, true); } catch (e) { console.log('❌ la règle n\'a pas pu s\'exécuter — ' + String(e && e.message).split('\n')[0]); ko = 1; }
  console.log(ko ? `\n❌ tout supprimer : ${ko} rouge(s)` : '\n✅ tout supprimer : seulement ce compte, N° et compta gardés, échecs dits');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
