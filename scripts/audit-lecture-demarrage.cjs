// ════════════════════════════════════════════════════════════════════════════
//  LA LECTURE GROUPÉE DU DÉMARRAGE (30 nov., lot S4) — LA ROUTE EST EXÉCUTÉE (§4.10)
//      node scripts/audit-lecture-demarrage.cjs            (vérifie, puis rejoue chaque mutation : chacune doit rougir)
//
//  La VRAIE route (`api/_lib/demarrage.js`, et une fois par le VRAI aiguillage `api/compte.js?mode=demarrage`) et le VRAI
//  magasin (`src/magasin/servir.js`) tournent contre une fausse base qui parle comme PostgREST, applique la RLS
//  (`owner = sub du jeton`, la clé de service voit tout) et COMPTE chaque requête.
//   R  la route : lit AU NOM DE L'APPELANT (son jeton, jamais une clé de service) ⇒ jamais la ligne d'un autre vendeur
//      portant le même id ; rend pour chaque groupe EXACTEMENT ce que la lecture large du navigateur aurait rendu ;
//      jamais `select=data` sur un groupe qui n'est pas « léger » ; page par page (> 1 000 lignes) ; un groupe en panne
//      ⇒ `{ erreur }`, jamais `[]` ; jeton refusé ⇒ 401 ; tout en panne ⇒ 503 ; id hors magasin ⇒ 400 sans rien lire ;
//      autre méthode ⇒ 405 ; sans jeton ⇒ 401 ; aucune écriture.
//   C  le magasin : après la lecture groupée, toutes les lectures de ces lignes sont servies SANS requête du navigateur
//      vers la base, identiques à la base ; un lecteur arrivé pendant le vol l'attend (aucune lecture en double) ;
//      réponse ratée / autre forme / groupe en erreur / péremption pendant le vol ⇒ CE groupe relu comme avant, rien
//      posé de la réponse ratée ; deux sessions ne se mélangent pas.
//  Rouge = code 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

const MUTATIONS = [
  ['clé de service au lieu du jeton', 'api/_lib/demarrage.js', "Authorization: `Bearer ${jeton}`", "Authorization: `Bearer ${'SERVICE'}`"],
  ['select=data partout', 'src/magasin/projection.js', "if (groupe.entiere) return 'id,owner,data';", "return 'id,owner,data';"],
  ['une seule page', 'api/_lib/demarrage.js', 'if (page.length < PAGE) return { rows };', 'return { rows };'],
  ['sans ordre', 'api/_lib/demarrage.js', 'r = await chercher(ordreStable(`${base}/rest/v1/${cheminLarge(groupe)}`)', 'r = await chercher((`${base}/rest/v1/${cheminLarge(groupe)}`)'],
  ['416 de frontière = panne', 'api/_lib/demarrage.js', 'if (finALaFrontiere(r, debut)) return { rows };', ''],
  ['groupe en panne rendu vide', 'api/_lib/demarrage.js', "out[g.nom] = lus[i].erreur ? { erreur: lus[i].erreur } : { rows: lus[i].rows };", "out[g.nom] = { rows: lus[i].rows || [] };"],
  ['jeton refusé ignoré', 'api/_lib/demarrage.js', "if (lus.some((x) => x.erreur === 401 || x.erreur === 403)) return", "if (false) return"],
  ['ids hors magasin acceptés', 'api/_lib/demarrage.js', "if (!groupes) return repondre(400, { ok: false, erreur: 'ids hors magasin' });", "if (!groupes) return repondre(200, { ok: true, forme: FORME_DEMARRAGE, groupes: {} });"],
  ['forme non vérifiée', 'src/magasin/servir.js', 'j.ok === true && j.forme === FORME_DEMARRAGE && j.groupes', 'j.groupes'],
  ['pas de relecture', 'src/magasin/servir.js', "return Promise.resolve().then(() => relire(g)).then((r) => r, (err) => ({ ok: false, err }));", "return { ok: false, err: new Error('x') };"],
  ['péremption ignorée', 'src/magasin/servir.js', "if (x && Array.isArray(x.rows) && e.gen === monGen && poserLarge", "if (x && Array.isArray(x.rows) && poserLarge"],
  ['pas « en vol »', 'src/magasin/servir.js', "      e.vol = { p, gen: monGen };\n      p.then(() => { if (e.vol && e.vol.p === p) e.vol = null; });\n    }\n    return aLire.length;", "    }\n    return aLire.length;"],
];

function preparer(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'demarrage-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  const fichiers = ['api/_lib/demarrage.js', 'api/_lib/fetch-delai.js', 'api/_lib/ordre-stable.js', 'api/_lib/session.js', 'api/_lib/mail-textes.js', 'api/_lib/mail-textes-cycle.js', 'api/_lib/affiliation-mails.js', 'api/_lib/mail-textes-gabarit.js', 'api/_lib/mail-textes-arrivee.js',
    'src/magasin/servir.js', 'src/magasin/projection.js', 'src/magasin/familles.js', 'src/magasin/magasin.js'];
  for (const f of fichiers) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), path.join(dir, f)); }
  if (mutation) {
    const [, f, de, vers] = mutation; const p = path.join(dir, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) throw new Error('mutation introuvable : ' + mutation[0]);
    fs.writeFileSync(p, s.replace(de, vers));
  }
  return dir;
}

// ── La fausse base : PostgREST + RLS ─────────────────────────────────────────
const BASE = 'https://base.exemple.supabase.co';
const ANON = 'anon-cle';
const jwt = (sub) => 'x.' + Buffer.from(JSON.stringify({ sub })).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_') + '.y';
const subDe = (auth) => { const m = /^Bearer\s+[^.]+\.([^.]+)\.[^.]*$/.exec(String(auth || '')); if (!m) return null; try { return JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()).sub || null; } catch (_) { return null; } };
function fausseBase(lignes) {
  const b = { lignes, requetes: [], panne: {}, refuse: false, lent: null };
  b.fetch = async (input, init = {}) => {
    const url = String(input);
    const h = {}; for (const [k, v] of Object.entries(init.headers || {})) h[k.toLowerCase()] = String(v);
    const methode = String(init.method || 'GET').toUpperCase();
    const q = url.slice(url.indexOf('?') + 1);
    let ids = null, sel = null, ordre = null;
    for (const p of q.split('&')) { const i = p.indexOf('='); const k = p.slice(0, i), v = decodeURIComponent(p.slice(i + 1)); if (k === 'id') ids = v.startsWith('eq.') ? [v.slice(3)] : v.slice(4, -1).split(','); else if (k === 'select') sel = v; else if (k === 'order') ordre = v; }
    b.requetes.push({ url, methode, auth: h.authorization || '', sel, ids, ordre, route: !!h.range });   // la route lit page par page (`Range`) ; le navigateur, non
    if (b.lent) await b.lent();
    if (methode !== 'GET') return new Response('{}', { status: 201 });
    if (b.refuse) return new Response('{"message":"JWT expired"}', { status: 401 });
    if (ids && ids.some((id) => b.panne[id] === 'reseau')) throw new TypeError('Failed to fetch');
    if (ids && ids.some((id) => b.panne[id] === 503)) return new Response('{"message":"indisponible"}', { status: 503 });
    const service = h.authorization === 'Bearer SERVICE';
    const sub = subDe(h.authorization);
    if (!service && !sub) return new Response('{"message":"JWT invalide"}', { status: 401 });
    let vues = b.lignes.filter((l) => (!ids || ids.includes(l.id)) && (service || l.owner === sub));
    if (ordre) vues = vues.slice().sort((x, y) => (x.owner + '|' + x.id < y.owner + '|' + y.id ? -1 : 1));
    let out = vues.map((l) => { const r = {}; for (const c of sel.split(',')) { const m = /^(?:(\w+):)?(id|owner|data(?:(->>?)(\w+))?)$/.exec(c); if (!m) throw new Error('select ' + c); const nom = m[1] || (m[4] || m[2]); const v = m[4] ? (l.data[m[4]] === undefined ? null : l.data[m[4]]) : null; r[nom] = m[2] === 'id' ? l.id : m[2] === 'owner' ? l.owner : m[4] ? (m[3] === '->>' && v !== null ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v) : l.data; } return r; });
    const rg = /^(\d+)-(\d+)$/.exec(h.range || '');
    if (rg) out = out.slice(+rg[1], +rg[2] + 1);
    return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return b;
}
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
function lignesDe(owner, tag) {
  return [
    { id: 'vc_listings', owner, data: { items: [{ id: tag + '-1', titre: 'Paire ' + tag }], liens: { a: 1 }, capturedAt: 1000, complet: true, total: 1, lourd: 'X'.repeat(50) } },
    { id: 'vc_ventes', owner, data: { ventes: [{ id: tag + '-v' }], capturedAt: 900 } },
    { id: 'vc_messages', owner, data: { conversations: ['LOURD'], capturedAt: 800 } },
    { id: 'lbc_accounts', owner, data: { accounts: [{ id: tag }], updatedAt: 5 } },
    { id: 'lbc_listings', owner, data: { items: [tag], updatedAt: 6 } },
    { id: 'vinted_lbc_posted', owner, data: { ids: [tag], limit: 3 } },
    { id: 'panel_accounts_off', owner, data: { off: [tag] } },
    { id: 'ebay_orders', owner, data: { orders: [{ id: tag + '-o' }], capturedAt: 7, complet: true } },
    { id: 'ebay_listings', owner, data: { items: [{ id: tag + '-l' }], capturedAt: 8 } },
    { id: 'main', owner, data: { garage: ['NUMEROS'] } },
  ];
}
const IDS_TETE = ['vc_listings', 'vc_ventes', 'vc_messages', 'vc_achats', 'vc_offres', 'vc_session', 'lbc_accounts', 'lbc_listings', 'lbc_ventes', 'lbc_publiees', 'vinted_lbc_posted', 'panel_accounts_off', 'ebay_orders', 'ebay_listings'];

function fauxRes() { const r = { statusCode: 200, h: {}, corps: '' }; r.setHeader = (k, v) => { r.h[k.toLowerCase()] = v; }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (o) => { r.corps = JSON.stringify(o); r.end(); return r; }; r.end = (s) => { if (s != null) r.corps = String(s); r.fini = true; }; return r; }
const appeler = async (route, { methode = 'GET', auth, ids, base }) => {
  const res = fauxRes();
  await route({ method: methode, headers: auth ? { authorization: auth } : {}, query: { mode: 'demarrage', ...(ids ? { ids: ids.join(',') } : {}) } }, res, { base: BASE, anon: ANON, chercher: base.fetch });
  let j = null; try { j = JSON.parse(res.corps); } catch (_) {}
  return { code: res.statusCode, j };
};

async function jouer(dir, dire) {
  let rouges = 0, verts = 0;
  const ok = (c, m) => { if (c) verts++; else { rouges++; if (dire) console.log('  ✗ ' + m); } };
  const u = (f) => pathToFileURL(path.join(dir, f)).href;
  const D = await import(u('api/_lib/demarrage.js'));
  const S = await import(u('src/magasin/servir.js'));
  const P = await import(u('src/magasin/projection.js'));
  const F = await import(u('src/magasin/familles.js'));
  const MG = await import(u('src/magasin/magasin.js'));
  const route = D.routeDemarrage;

  // ── R. la route ──────────────────────────────────────────────────────────
  {
    const base = fausseBase([...lignesDe(A, 'A'), ...lignesDe(B, 'B')]);
    const r = await appeler(route, { auth: 'Bearer ' + jwt(A), ids: IDS_TETE, base });
    ok(r.code === 200 && r.j && r.j.ok === true && r.j.forme === S.FORME_DEMARRAGE, 'R1 la route répond 200, forme ' + S.FORME_DEMARRAGE + ' — ' + r.code);
    const tout = JSON.stringify(r.j || {});
    ok(!/"B-|"owner":"2222/.test(tout), 'R2 aucune ligne d’un AUTRE vendeur (même id) dans la réponse');
    ok(base.requetes.length > 0 && base.requetes.every((q) => q.auth === 'Bearer ' + jwt(A)), 'R3 chaque lecture part avec le JETON de l’appelant (jamais une clé de service)');
    ok(base.requetes.every((q) => q.methode === 'GET'), 'R4 aucune écriture');
    // R5 : chaque groupe = exactement la lecture large du navigateur.
    const groupes = P.groupesDe(IDS_TETE, F.FAMILLES);
    let pareils = true;
    for (const g of groupes) {
      const direct = await (await fausseBase([...lignesDe(A, 'A'), ...lignesDe(B, 'B')]).fetch(`${BASE}/rest/v1/${P.cheminLarge(g)}`, { headers: { apikey: ANON, Authorization: 'Bearer ' + jwt(A) } })).json();
      const x = r.j && r.j.groupes && r.j.groupes[g.nom];
      // Une lecture sans `order=` n'a pas d'ordre promis : les mêmes rangées, à l'ordre près.
      const parId = (rows) => JSON.stringify((rows || []).slice().sort((p, q) => (p.id < q.id ? -1 : 1)));
      if (!x || parId(x.rows) !== parId(direct)) { pareils = false; if (dire) console.log('     groupe ' + g.nom, JSON.stringify(x).slice(0, 120), '≠', JSON.stringify(direct).slice(0, 120)); }
    }
    ok(pareils, 'R5 chaque groupe rend EXACTEMENT la lecture large du navigateur (' + groupes.length + ' groupes)');
    ok(!tout.includes('LOURD') && !tout.includes('XXXXXXXX') && !tout.includes('NUMEROS'), 'R6 rien hors projection (ni `conversations`, ni clé non lue, ni `main`)');
    ok(base.requetes.every((q) => !/^id,owner,data$/.test(q.sel) || q.ids.every((id) => ['lbc_accounts', 'vinted_lbc_posted', 'panel_accounts_off'].includes(id))), 'R7 jamais `select=data` hors des lignes légères');
  }
  {
    const base = fausseBase(lignesDe(A, 'A'));
    const r = await appeler(route, { auth: 'Bearer ' + jwt(A), ids: ['vc_listings', 'main'], base });
    ok(r.code === 400 && base.requetes.length === 0, 'R8 un id hors magasin (`main`) ⇒ 400, rien lu — ' + r.code + ' / ' + base.requetes.length);
    const r2 = await appeler(route, { methode: 'POST', auth: 'Bearer ' + jwt(A), ids: ['vc_listings'], base });
    ok(r2.code === 405, 'R9 POST ⇒ 405');
    const r3 = await appeler(route, { ids: ['vc_listings'], base });
    ok(r3.code === 401 && base.requetes.length === 0, 'R10 sans jeton ⇒ 401, rien lu');
  }
  {
    const base = fausseBase(lignesDe(A, 'A')); base.panne.lbc_listings = 503;
    const r = await appeler(route, { auth: 'Bearer ' + jwt(A), ids: IDS_TETE, base });
    const g = r.j && r.j.groupes && r.j.groupes.leboncoin;
    ok(r.code === 200 && g && g.erreur && !('rows' in g), 'R11 un groupe en panne ⇒ `{ erreur }`, jamais `[]` — ' + JSON.stringify(g));
    ok(r.j && r.j.groupes && Array.isArray((r.j.groupes.vestiaire || {}).rows), 'R12 les autres groupes sont rendus');
    base.refuse = true;
    const r2 = await appeler(route, { auth: 'Bearer ' + jwt(A), ids: IDS_TETE, base });
    ok(r2.code === 401 && !(r2.j && r2.j.groupes), 'R13 jeton refusé par la base ⇒ 401, rien rendu — ' + r2.code);
    base.refuse = false; for (const id of IDS_TETE) base.panne[id] = 'reseau';
    const r3 = await appeler(route, { auth: 'Bearer ' + jwt(A), ids: IDS_TETE, base });
    ok(r3.code === 503, 'R14 tout en panne ⇒ 503 — ' + r3.code);
  }
  {
    // > 1 000 lignes : page par page (§4.5).
    const n = 2345; const rows = Array.from({ length: n }, (_, i) => ({ id: 'r' + i }));
    const chercher = async (url, o) => { const m = /^(\d+)-(\d+)$/.exec(o.headers.Range); return new Response(JSON.stringify(rows.slice(+m[1], +m[2] + 1)), { status: 206 }); };
    const x = await D.lireGroupe(BASE, {}, P.groupesDe(['vc_listings'], F.FAMILLES)[0], chercher);
    ok(x.rows && x.rows.length === n, 'R15 > 1 000 lignes : toutes lues page par page — ' + (x.rows ? x.rows.length : JSON.stringify(x)));
    // Exactement 2 000 lignes : la 3e page répond 416 « */2000 » (frontière) ⇒ fin de liste, pas une panne ; un ordre stable.
    const deuxMille = Array.from({ length: 2000 }, (_, i) => ({ id: 'r' + i })); const urls = [];
    const chercher2 = async (url, o) => { urls.push(url); const m = /^(\d+)-(\d+)$/.exec(o.headers.Range); if (+m[1] >= 2000) return new Response('', { status: 416, headers: { 'content-range': '*/2000' } }); return new Response(JSON.stringify(deuxMille.slice(+m[1], +m[2] + 1)), { status: 206 }); };
    const y = await D.lireGroupe(BASE, {}, P.groupesDe(['vc_listings'], F.FAMILLES)[0], chercher2);
    ok(y.rows && y.rows.length === 2000, 'R16 2 000 lignes pile : le 416 de frontière finit la liste (pas « pas su ») — ' + (y.rows ? y.rows.length : JSON.stringify(y)));
    ok(urls.length > 0 && urls.every((u) => /[?&]order=/.test(u)), 'R17 chaque page porte un ordre stable (`order=`)');
  }

  // ── C. le magasin ────────────────────────────────────────────────────────
  const monter = (base) => {
    const partage = { ecoutes: [] };
    const s = S.creerServeurMagasin(base.fetch, BASE, { magasin: MG.creerMagasin(), abonner: (c, f) => partage.ecoutes.push(f) });
    const entetes = { apikey: ANON, Authorization: 'Bearer ' + jwt(A) };
    const demander = (ids) => appeler(route, { auth: entetes.Authorization, ids, base }).then((r) => (r.code === 200 ? r.j : null));
    const relus = [];
    const relire = (g) => { relus.push(g.nom); return s.fetch(`${BASE}/rest/v1/${P.cheminLarge(g)}`, { headers: entetes }).then((r) => (r.ok ? { ok: true } : { ok: false, r })); };
    return { s, entetes, demander, relire, relus, partage };
  };
  const LECTURES = ['app_data?id=eq.vc_listings&select=liens:data->liens', 'app_data?id=in.(vc_ventes,vc_listings)&select=id,ventes:data->ventes',
    'app_data?id=eq.lbc_accounts&select=data', 'app_data?id=eq.ebay_orders&select=orders:data->orders,cap:data->>capturedAt', 'app_data?id=eq.vinted_lbc_posted&select=data'];
  const lireTout = (m) => Promise.all(LECTURES.map((l) => m.s.fetch(`${BASE}/rest/v1/${l}`, { headers: m.entetes }).then((r) => r.json())));
  const groupes = P.groupesDe(IDS_TETE, F.FAMILLES);
  {
    const base = fausseBase([...lignesDe(A, 'A'), ...lignesDe(B, 'B')]);
    const m = monter(base);
    let lacher; base.lent = () => new Promise((r) => { lacher = r; base.lent = null; });
    const n = m.s.lireGroupes(groupes, m.entetes, m.demander, m.relire);
    const pendant = lireTout(m);              // des lecteurs arrivent PENDANT le vol
    await new Promise((r) => setTimeout(r, 20));
    const avantLacher = base.requetes.filter((q) => !q.route).length;   // les lectures du NAVIGATEUR pendant le vol
    lacher();
    const servies = await pendant;
    const directes = await Promise.all(LECTURES.map((l) => fausseBase([...lignesDe(A, 'A'), ...lignesDe(B, 'B')]).fetch(`${BASE}/rest/v1/${l}`, { headers: m.entetes }).then((r) => r.json())));
    ok(n === groupes.length, 'C1 la lecture groupée couvre les ' + groupes.length + ' groupes — ' + n);
    ok(avantLacher === 0, 'C2 un lecteur arrivé pendant le vol attend (aucune lecture du navigateur) — ' + avantLacher + ' requête(s) avant la réponse');
    ok(JSON.stringify(servies) === JSON.stringify(directes), 'C3 chaque lecture servie est IDENTIQUE à la base');
    const nb = base.requetes.length;
    ok(nb === groupes.length && base.requetes.every((q) => q.route) && m.relus.length === 0, 'C4 aucune requête du navigateur vers la base (seulement celles de la route, une par groupe) — ' + nb + ' requêtes, ' + m.relus.length + ' relue(s)');
    await lireTout(m);
    ok(base.requetes.length === nb, 'C5 relues dans la fenêtre : servies sans requête — ' + (base.requetes.length - nb));
  }
  for (const [nom, prep] of [['réponse ratée', (m) => { m.demander = () => Promise.resolve(null); }], ['autre forme', (m) => { const d = m.demander; m.demander = (ids) => d(ids).then((j) => ({ ...j, forme: 'zz' })); }], ['route rejetée', (m) => { m.demander = () => Promise.reject(new TypeError('Failed to fetch')); }]]) {
    const base = fausseBase(lignesDe(A, 'A'));
    const m = monter(base); prep(m);
    m.s.lireGroupes(groupes, m.entetes, m.demander, m.relire);
    const servies = await lireTout(m);
    ok(m.relus.length === groupes.length, `C6 ${nom} ⇒ chaque groupe relu comme avant — ${m.relus.length}/${groupes.length}`);
    ok(JSON.stringify(servies[0]) === JSON.stringify([{ liens: { a: 1 } }]), `C7 ${nom} ⇒ les lecteurs reçoivent la base — ` + JSON.stringify(servies[0]));
  }
  {
    const base = fausseBase(lignesDe(A, 'A')); base.panne.lbc_listings = 503;
    const m = monter(base);
    m.s.lireGroupes(groupes, m.entetes, m.demander, m.relire);
    await lireTout(m);
    ok(m.relus.length === 1 && m.relus[0] === 'leboncoin', 'C8 un groupe en erreur dans la réponse ⇒ CE groupe seul relu — ' + JSON.stringify(m.relus));
  }
  {
    // Une écriture (péremption) PENDANT le vol : la réponse, partie avant, ne fait pas foi ⇒ relu.
    const base = fausseBase(lignesDe(A, 'A'));
    const m = monter(base);
    let lacher; base.lent = () => new Promise((r) => { lacher = r; base.lent = null; });
    m.s.lireGroupes(groupes, m.entetes, m.demander, m.relire);
    await new Promise((r) => setTimeout(r, 10));
    for (const f of m.partage.ecoutes) f({ ids: ['vc_listings'] });
    base.lignes.find((l) => l.id === 'vc_listings').data.liens = { a: 2 };
    lacher();
    const servies = await lireTout(m);
    ok(m.relus.includes('vestiaire') && JSON.stringify(servies[0]) === JSON.stringify([{ liens: { a: 2 } }]), 'C9 péremption pendant le vol ⇒ le groupe est relu, la valeur écrite est vue — ' + JSON.stringify(servies[0]) + ' relus ' + JSON.stringify(m.relus));
  }
  {
    // Deux sessions : B lit après A ⇒ jamais les lignes de A.
    const base = fausseBase([...lignesDe(A, 'A'), ...lignesDe(B, 'B')]);
    const m = monter(base);
    m.s.lireGroupes(groupes, m.entetes, m.demander, m.relire);
    await lireTout(m);
    const eB = { apikey: ANON, Authorization: 'Bearer ' + jwt(B) };
    const rB = await (await m.s.fetch(`${BASE}/rest/v1/${LECTURES[0]}`, { headers: eB })).json();
    ok(JSON.stringify(rB) === JSON.stringify([{ liens: { a: 1 } }]) && base.requetes.some((q) => q.auth === eB.Authorization), 'C10 une autre session relit pour elle (rien de servi de la session d’avant)');
  }
  // ── Le VRAI aiguillage (api/compte.js) : la route y est branchée et répond. ──
  if (!dire) return { rouges, verts };
  {
    const base = fausseBase(lignesDe(A, 'A'));
    const ancien = globalThis.fetch;
    process.env.SUPABASE_URL = BASE;
    globalThis.fetch = (url, o) => base.fetch(url, o);
    try {
      const C = await import(pathToFileURL(path.join(RACINE, 'api', 'compte.js')).href);
      const res = fauxRes();
      await C.default({ method: 'GET', headers: { authorization: 'Bearer ' + jwt(A) }, query: { mode: 'demarrage', ids: 'vc_listings,ebay_orders' } }, res);
      let j = null; try { j = JSON.parse(res.corps); } catch (_) {}
      ok(res.statusCode === 200 && j && j.groupes && j.groupes.vestiaire && j.groupes.vestiaire.rows.length === 3 && base.requetes.length === 2, 'K1 `api/compte.js?mode=demarrage` (le vrai aiguillage) rend la lecture groupée — ' + res.statusCode + ' ' + base.requetes.length + ' requête(s)');
    } finally { globalThis.fetch = ancien; }
  }
  return { rouges, verts };
}

(async () => {
  const dir = preparer(null);
  let r;
  try { r = await jouer(dir, true); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`${r.rouges ? '✗' : '✓'} lecture groupée du démarrage : ${r.verts} vert(s), ${r.rouges} rouge(s)`);
  let mutRatees = 0;
  for (const mu of MUTATIONS) {
    const d = preparer(mu);
    let x;
    try { x = await jouer(d, false); } catch (e) { x = { rouges: 1, err: e.message }; } finally { fs.rmSync(d, { recursive: true, force: true }); }
    if (!x.rouges) { mutRatees++; console.log('  ✗ mutation NON vue : ' + mu[0]); } else console.log(`  · mutation « ${mu[0]} » ⇒ ${x.rouges} rouge(s)`);
  }
  console.log(`${mutRatees ? '✗' : '✓'} ${MUTATIONS.length - mutRatees}/${MUTATIONS.length} mutations rougissent`);
  process.exit(r.rouges || mutRatees ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
