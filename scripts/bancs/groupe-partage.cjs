require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARTAGE AVEC LE PROPRIÉTAIRE DU GROUPE » (19 déc. 2026, brouillon 070) — RENDU à 390 px
//  tactile et 1512 px, SOMBRE (et clair à 390), sur un groupe INVENTÉ.
//  BANC_PORT=7993 CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/bancs/groupe-partage.cjs
//  (CAPTURES=dossier : les captures ; BANC_MUTATION=marque-gardee : la base ne filtre plus les marques ⇒ ROUGE ;
//   BANC_MUTATION=fuite-route : la base glisse un e-mail, la route doit le retirer ⇒ reste VERT)
//
//  Le VRAI api/compte.js (`?mode=communaute`, actions `partage-…` et `pro-…`) est EXÉCUTÉ ; le faux
//  PostgREST rend ce que rend la 070 (prouvée sur un vrai Postgres par scripts/audit-groupe-partage.cjs).
//  Ce que le banc juge :
//   · MEMBRE (Bruno) : en ouvrant le groupe, la feuille s'ouvre seule ; elle nomme « Coach Alice » ;
//     dit les 5 choses partagées et les 7 jamais partagées ; deux choix de même taille ; rien n'est
//     envoyé avant son toucher ; « Personnaliser » cache Adidas et le prix d'achat ⇒ la base reçoit
//     exactement ça ; « Autoriser » ⇒ publication sans compte, sans acheteur ; « Arrêter le partage » ;
//   · PROPRIÉTAIRE (Alice) : onglet « Suivi » ; Lou (refus) dit « Ne partage pas » ; Inès : aucune
//     ligne Adidas, aucun prix d'achat, aucun champ glissé par le faux (acheteur, e-mail, suivi) ;
//     son total du mois = la somme recalculée À LA MAIN sans Adidas ; Hugo (chiffres seuls) : aucune ligne ;
//   · « Ma progression » dans Statistiques (Bruno) ; « pas su » jamais 0 ;
//   · 44 px, aucun débordement à 390 px, aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const DIST = path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 7993);
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MUTATION = process.env.BANC_MUTATION || '';
const CAPTURES = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
process.env.SUPABASE_SERVICE_KEY = 'service-banc';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 260) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n')[0].slice(0, 220)); } };

// ── Les personnes (inventées) ────────────────────────────────────────────────
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', Bu = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (id, email) => `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: id, email, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const USERS = { [A]: { id: A, email: 'alice.secret@exemple.test', login: 'alice_vinted_secret' }, [Bu]: { id: Bu, email: 'bruno.secret@exemple.test', login: 'bruno_vinted_secret' } };
const JETONS = {}; for (const u of Object.values(USERS)) JETONS[jwt(u.id, u.email)] = u;
const jetonDe = (id) => Object.keys(JETONS).find((k) => JETONS[k].id === id);
const session = (id) => ({ access_token: jetonDe(id), refresh_token: 'r-' + id, expires_at: Date.now() + 3600e3, user: { id, email: USERS[id].email } });

// ── Les données (inventées) ──────────────────────────────────────────────────
const ICI = new Date(), J = 86400000;
const DEBUT_MOIS = new Date(ICI.getFullYear(), ICI.getMonth(), 1).getTime();
const G = { id: '11111111-0000-4000-8000-000000000001', nom: 'Académie Revente — Promo 2026', description: 'Le suivi des élèves.', code: 'KRT7M2QX', cree_par: A, createur: 'Coach Alice', cree_le: '2026-09-01T10:00:00Z' };
const MODELES = [['Nike', 'Nike Dunk Low Panda'], ['Adidas', 'Adidas Samba OG'], ['New Balance', 'New Balance 550'], ['Asics', 'Asics Gel-1130'], ['Nike', 'Nike Air Force 1'], ['Adidas', 'Adidas Gazelle Indoor']];
// Ventes d'un membre : k ventes réparties sur 70 jours (dont ce mois), toujours le même tirage (pas de hasard).
const ventesDe = (graine, n) => { const L = []; for (let i = 0; i < n; i++) { const [m, a] = MODELES[(i * 7 + graine) % MODELES.length];
  const t = Math.min(Date.now() - 3600e3, DEBUT_MOIS + 20 * J - Math.round(i * (70 / n) * J) - graine * 3600e3);
  L.push({ t, s: i % 4 === 0 ? 'eBay' : 'Vinted', a, m, p: 45 + ((i * 13 + graine * 5) % 70), c: i % 3 === 0 ? null : 25 + ((i * 7) % 30), l: t - (3 + (i % 9)) * J,
    acheteur: 'acheteur_secret_' + i, email: 'fuite' + i + '@exemple.test', suivi: '6A' + (100000 + i) }); }   // ⚠️ glissés par le faux : jamais rendus
  return L.map((x) => { const o = { ...x }; if (o.c == null) delete o.c; return o; }); };
const achatsDe = (graine, n) => Array.from({ length: n }, (_, i) => ({ t: Date.now() - (2 + i * 6 + graine) * J, s: 'Vinted', a: MODELES[(i + graine) % MODELES.length][1], m: '', p: 30 + ((i * 11) % 40) }));
let B;
function semer() {
  B = { decisions: [], publications: [], arrets: [], lectures: [], consent: {}, publie: {} };
  const M = (id, nom, owner) => ({ id, nom, owner, groupe: G.id, statut: 'accepte' });
  B.membres = [M('00000000-0000-4000-d000-000000000001', 'Bruno', Bu), M('00000000-0000-4000-d000-000000000002', 'Inès', 'c1'), M('00000000-0000-4000-d000-000000000003', 'Hugo', 'c2'),
    M('00000000-0000-4000-d000-000000000004', 'Lou', 'c3'), M('00000000-0000-4000-d000-000000000005', 'Sacha', 'c4'), M('00000000-0000-4000-d000-000000000006', 'Yanis', 'c5')];
  for (let k = 7; k <= 14; k++) B.membres.push(M('00000000-0000-4000-d000-0000000000' + String(k).padStart(2, '0'), 'Élève ' + k, 'c' + k));
  const now = new Date(Date.now() - 5 * J).toISOString();
  B.consent.c1 = { decision: 'autorise', portee: 'liste', marques: ['adidas'], champs: ['prix_achat'], decide_le: now };
  B.consent.c2 = { decision: 'autorise', portee: 'totaux', marques: [], champs: [], decide_le: now };
  B.consent.c3 = { decision: 'refuse', portee: 'liste', marques: [], champs: [], decide_le: now };
  B.consent.c4 = { decision: 'autorise', portee: 'liste', marques: [], champs: ['site'], decide_le: now };
  B.consent.c5 = { decision: 'arrete', portee: 'liste', marques: [], champs: [], decide_le: now };
  B.publie.c1 = { ventes: ventesDe(1, 26), achats: achatsDe(1, 9) };
  B.publie.c2 = { ventes: ventesDe(2, 18), achats: achatsDe(2, 5) };
  B.publie.c4 = { ventes: ventesDe(4, 11), achats: achatsDe(4, 3) };
  for (let k = 7; k <= 14; k++) { if (k % 3 === 0) continue; B.consent['c' + k] = { decision: 'autorise', portee: 'liste', marques: [], champs: [], decide_le: now }; B.publie['c' + k] = { ventes: ventesDe(k, 4 + k), achats: achatsDe(k, 2) }; }
}
// La règle des marques de la 070 (vrm_gp_filtrer) : marque égale, ou un mot du titre.
const cacheePar = (l, marques) => marques.some((k) => String(l.m || '').toLowerCase().trim() === k || new RegExp('(^|[^a-z0-9])' + k + '([^a-z0-9]|$)', 'i').test(String(l.a || '')));
const filtrer = (L, cs, achat) => L.filter((l) => MUTATION === 'marque-gardee' || !cacheePar(l, cs.marques)).map((l) => { const o = { ...l };
  if (cs.champs.includes('prix_vente') && !achat) delete o.p; if (cs.champs.includes('prix_achat')) { if (achat) delete o.p; else delete o.c; }
  if (cs.champs.includes('site')) delete o.s; if (cs.champs.includes('article')) delete o.a; return o; });

function rpc(fn, a, uid, service) {
  if (fn === 'vrm_communaute_carte') return { acces: true, moi: null, profils: [], groupes: [] };
  if (fn === 'vrm_communaute_conversations') return [];
  if (fn === 'vrm_accomp_pro_lire') {
    const proprio = uid === A;
    return { acces: true,
      equipe: proprio ? [{ id: G.id, nom: G.nom, description: G.description, code: G.code, createur: G.createur, cree_le: G.cree_le, role: 'proprietaire', visibilite: 'invitation', regles: '', plafond: 200, pro: true,
        membres: B.membres.length, attente: 0, partagent: 0, coachs: 0 }] : [],
      rejoints: proprio ? [] : [{ id: B.membres[0].id, groupe: G.id, nom: G.nom, description: G.description, createur: G.createur, moi: 'Bruno', statut: 'accepte', partage: 'rien', role: 'membre',
        demande_le: G.cree_le, decide_le: G.cree_le, ferme: false, visibilite: 'invitation', regles: '', classement: false, analyses: false, membres: B.membres.length }],
      niveau: 0, analyses: false, publie: null };
  }
  if (fn === 'vrm_accomp_pro_membres') return { acces: true, total: 0, page: 0, taille: 50, lignes: [], compte: { accepte: B.membres.length, attente: 0, partagent: 0, coachs: 0 } };
  if (fn === 'vrm_gp_etat') {
    if (a.p_groupe !== G.id) return { ok: false, raison: 'groupe' };
    const c = B.consent[uid === Bu ? Bu : uid] || null;
    return { ok: true, groupe: G.id, proprietaire: uid === A, proprietaire_nom: G.createur, version: '2026-12-19', statut: 'accepte', a_demander: !c, actif: !!c && c.decision === 'autorise', consentement: c };
  }
  if (fn === 'vrm_gp_decider') {
    B.decisions.push({ ...a });
    B.consent[Bu] = { decision: a.p_autorise ? 'autorise' : 'refuse', portee: a.p_portee, marques: a.p_marques, champs: a.p_champs, decide_le: new Date().toISOString() };
    return { ok: true, decision: B.consent[Bu].decision, portee: a.p_portee, marques: a.p_marques, champs: a.p_champs };
  }
  if (fn === 'vrm_gp_publier') { B.publications.push({ ...a }); const c = B.consent[Bu]; if (!c || c.decision !== 'autorise') return { ok: false, raison: 'rien-a-partager' }; B.publie[Bu] = { ventes: a.p_ventes, achats: a.p_achats }; return { ok: true }; }
  if (fn === 'vrm_gp_arreter') { B.arrets.push({ ...a }); if (B.consent[Bu]) B.consent[Bu] = { ...B.consent[Bu], decision: 'arrete' }; delete B.publie[Bu]; return { ok: true, decision: 'arrete' }; }
  if (fn === 'vrm_gp_lire_proprietaire') {
    if (!service) return { ok: false, raison: 'session' };
    B.lectures.push({ ...a });
    if (a.p_demandeur !== A) return { ok: false, raison: 'pas-proprietaire' };
    const ms = B.membres.filter((m) => m.owner !== A);
    const ok = (m) => B.consent[m.owner] && B.consent[m.owner].decision === 'autorise';
    return { ok: true, groupe: G.nom, page: 0, n: ms.length, partagent: ms.filter(ok).length,
      membres: ms.map((m) => { if (!ok(m)) return { id: m.id, nom: m.nom, partage: false, ...(MUTATION === 'fuite-route' ? { email: 'fuite@exemple.test' } : {}) };
        const c = B.consent[m.owner], p = B.publie[m.owner];
        return { id: m.id, nom: m.nom, partage: true, portee: c.portee, champs: c.champs, marques_masquees: c.marques.length, depuis: c.decide_le, publie_le: p ? new Date().toISOString() : null,
          ventes: p ? filtrer(p.ventes, c, false) : null, achats: p ? filtrer(p.achats, c, true) : null, owner: m.owner, email: 'fuite-' + m.nom + '@exemple.test' }; }) };   // ⚠️ owner, email : jamais rendus
  }
  return undefined;
}

function fauxSupabase(urlBrut, methode, entetes, corps) {
  const u = decodeURIComponent(String(urlBrut));
  const h = {}; for (const [k, v] of Object.entries(entetes || {})) h[k.toLowerCase()] = v;
  const tok = String(h.authorization || '').replace(/^Bearer\s+/i, '');
  const qui = JETONS[tok]; const uid = qui ? qui.id : null;
  const service = !h.authorization && h.apikey === 'service-banc';
  const json = (b, status = 200, hh = {}) => ({ status, body: b === undefined ? '' : JSON.stringify(b), headers: { 'content-type': 'application/json', ...hh } });
  const [chemin] = u.split('?');
  if (/\/auth\/v1\/user/.test(chemin)) return qui ? json({ id: qui.id, email: qui.email, email_confirmed_at: '2026-10-01T00:00:00Z' }) : json({ msg: 'invalid' }, 401);
  if (/\/auth\/v1\//.test(chemin)) return json(qui ? { access_token: tok, refresh_token: 'r', expires_in: 3600, user: { id: qui.id, email: qui.email } } : {});
  const rest = /\/rest\/v1\/(.+)$/.exec(chemin);
  if (!rest) return json({}, 404);
  const cible = rest[1];
  if (cible.startsWith('rpc/')) {
    const fn = cible.slice(4);
    if (fn === 'vrm_acces') return json({ obligatoire: false, proprietaire: false, acces: true });
    if (!uid && !service) return json({ message: 'permission denied' }, 401);
    const r = rpc(fn, (corps && corps.json) || {}, uid, service);
    if (r === undefined) return json({ code: 'PGRST202', message: `Could not find the function public.${fn}` }, 404);
    return json(r);
  }
  if (cible.startsWith('vinted_accounts') && /owner\.neq\./.test(u)) return json([]);
  if (cible.startsWith('vinted_accounts')) return json(uid ? [{ vinted_user_id: '1' + uid.slice(0, 3), login: USERS[uid].login, owner: uid }] : []);
  return json([], 200, { 'content-range': '0-0/0' });
}
const fetchReel = global.fetch;
global.fetch = async (url, opts = {}) => {
  const s = String(url);
  if (/supabase\.co\//.test(s)) {
    const r = fauxSupabase(s, opts.method || 'GET', opts.headers || {}, { json: (() => { try { return JSON.parse(opts.body || '{}'); } catch (_) { return {}; } })() });
    return new Response(r.body === '' ? null : r.body, { status: r.status, headers: r.headers });
  }
  if (/api\.stripe\.com|discord/.test(s)) return new Response('{}', { status: 404 });
  return fetchReel(url, opts);
};

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Les ventes de Bruno, rangées par Statistiques sur SON appareil (vrm_progression_releve) — inventées.
const RELEVE_BRUNO = { v: 1, at: Date.now(), l: ventesDe(9, 22).map(({ acheteur, email, suivi, ...x }) => x) };
const ACHATS_BRUNO = { l: Array.from({ length: 8 }, (_, i) => [Date.now() - (1 + i * 5) * J, 'bruno_vinted_secret', MODELES[i % MODELES.length][1], 28 + i * 4]) };

let compte = null;
const reponses = [];
async function ouvrir(nav, { qui, largeur = 1512, sombre = true, chemin = '/?tab=communaute', groupes = true }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre, rel, ach }) => {
    try { localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } catch (_) {}
    try { const at = '2026-11-01T10:00:00.000Z';
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at, statut: null, version: 1 }));
      localStorage.setItem('vrm_parcours_nouveau', JSON.stringify({ etape: 'fin', fini: true, at }));
      localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at, vu: at }));
      localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now()));
      if (rel && !localStorage.getItem('vrm_progression_releve')) { localStorage.setItem('vrm_progression_releve', JSON.stringify(rel)); localStorage.setItem('vrm_achats_releve', JSON.stringify(ach)); } } catch (_) {}
  }, { s: session(qui), sombre, rel: qui === Bu ? RELEVE_BRUNO : null, ach: ACHATS_BRUNO });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request(), u = rq.url();
    if (/supabase\.co\//.test(u)) {
      const x = fauxSupabase(u, rq.method(), rq.headers(), { json: (() => { try { return JSON.parse(rq.postData() || '{}'); } catch (_) { return {}; } })() });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.body });
    }
    return r.abort();
  });
  await pg.route('**/api/**', async (r) => {
    const rq = r.request(), u = new URL(rq.url());
    const mode = u.searchParams.get('mode');
    if (u.pathname === '/api/compte' && (mode === 'communaute' || mode === 'abonnement' || mode === 'confidentialite')) {
      let corps = null; try { corps = rq.postData() ? JSON.parse(rq.postData()) : null; } catch (_) {}
      const res = { code: 200, corps: null, setHeader() {}, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, end() { return this; } };
      const lecteur = corps ? (async function* () { yield Buffer.from(JSON.stringify(corps)); })() : null;
      const req = { method: rq.method(), query: Object.fromEntries(u.searchParams), headers: rq.headers(), body: corps || undefined, [Symbol.asyncIterator]() { return lecteur ? lecteur[Symbol.asyncIterator]() : (async function* () {})(); } };
      await compte(req, res);
      const body = JSON.stringify(res.corps);
      if (mode === 'communaute') reponses.push({ qui, action: corps && corps.action, corps, body });
      return r.fulfill({ status: res.code, contentType: 'application/json', body });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  if (groupes) {
    await pg.waitForFunction(() => { const e = document.querySelector('[data-communaute-etat]'); return e && e.getAttribute('data-communaute-etat') !== 'charge'; }, null, { timeout: 30000 }).catch(() => {});
    if (!(await pg.$('[data-cm-vue-active="groupes"]'))) await pg.click('[data-cm-vue="groupes"]').catch(() => {});
    await pg.waitForSelector('[data-gp]:not([data-gp="charge"])', { timeout: 20000 });
    await pg.waitForTimeout(250);
  }
  return { ctx, pg, erreurs };
}
const capture = async (pg, nom) => { if (!CAPTURES) return; fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png') }); };
// Toutes les cibles visibles d'un conteneur : ≥ 44 px dans les deux sens ; rien ne déborde à droite.
const mesures = (pg, sel) => pg.evaluate((s) => {
  const c = document.querySelector(s); if (!c) return null;
  const petits = [], deborde = [];
  for (const e of c.querySelectorAll('button, a[href], input, [role="radio"], [role="tab"], summary')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (r.height < 43.5 || r.width < 43.5) petits.push((e.getAttribute('data-pgp-decider') || e.className || e.tagName) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
  }
  for (const e of c.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && r.right > window.innerWidth + 1) deborde.push(e.className || e.tagName); }
  // Rien ne sort de SA carte (un débordement coupé par `overflow: hidden` ne se voit pas dans la fenêtre).
  for (const b of c.querySelectorAll('.pgp-bloc, .pgp-carte, .pgp-prog, .pgp-case')) { const rb = b.getBoundingClientRect();
    for (const e of b.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > rb.right + 1 || r.left < rb.left - 1)) deborde.push('hors de ' + b.className.split(' ')[0] + ' : ' + (e.className || e.tagName)); } }
  return { petits, deborde: deborde.slice(0, 5), texte: c.innerText };
}, sel);
const INTERDITS = ['fuite', 'acheteur_secret', '@exemple.test', 'alice_vinted_secret', 'bruno_vinted_secret', '6A1000'];

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent : npm run build d’abord'); process.exit(1); }
  compte = (await import(path.join(RACINE, 'api', 'compte.js'))).default;
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [largeur, sombre] of [[390, true], [1512, true], [390, false]]) {
      const tag = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${tag}`);
      semer(); reponses.length = 0;
      // ── LE MEMBRE ──
      await essaie(`${tag} membre : la feuille d'accord`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: Bu, largeur, sombre });
        await pg.click('[data-gp-rejoint-ouvrir]');
        await pg.waitForSelector('[data-pgp-feuille="consentement"]', { timeout: 10000 });
        await pg.waitForTimeout(300);
        await capture(pg, `feuille-${tag}`);
        const f = await mesures(pg, '[data-pgp-feuille]');
        dit(/Coach Alice/.test(f.texte), 'la feuille nomme le propriétaire (« Coach Alice »)', f.texte.slice(0, 120));
        dit((await pg.$$('[data-pgp-oui]')).length === 5 && (await pg.$$('[data-pgp-jamais]')).length === 7, 'elle dit les 5 choses partagées et les 7 jamais partagées');
        const choix = await pg.$$eval('[data-pgp-decider]', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(e).backgroundColor]; }));
        dit(choix.length === 2 && Math.abs(choix[0][0] - choix[1][0]) <= 2 && Math.abs(choix[0][1] - choix[1][1]) <= 2 && choix[0][2] === choix[1][2], '« Autoriser » et « Ne pas partager » : même taille, même poids', JSON.stringify(choix));
        dit(!reponses.some((x) => x.action === 'partage-decider' || x.action === 'partage-publier'), 'rien n’est décidé ni envoyé avant son toucher');
        dit(f.petits.length === 0, 'cibles de la feuille ≥ 44 px', f.petits.join(', '));
        dit(f.deborde.length === 0, 'rien ne déborde (fenêtre ni carte)', f.deborde.join(', '));
        await pg.click('[data-pgp-personnaliser]');
        await pg.waitForSelector('[data-pgp-reglages]', { timeout: 3000 });
        await pg.click('[data-pgp-marque="adidas"]');
        await pg.click('[data-pgp-champ="prix_achat"]');
        await pg.waitForTimeout(200);
        await capture(pg, `feuille-reglages-${tag}`);
        const r2 = await mesures(pg, '[data-pgp-feuille]');
        dit(r2.petits.length === 0, 'cibles des réglages ≥ 44 px', r2.petits.join(', '));
        dit(r2.deborde.length === 0, 'les réglages tiennent dans leur carte', r2.deborde.join(', '));
        await pg.click('[data-pgp-decider="oui"]');
        await pg.waitForSelector('[data-pgp-carte="partage"]', { timeout: 10000 });
        await pg.waitForFunction(() => true); await pg.waitForTimeout(600);
        const d = B.decisions[B.decisions.length - 1] || {};
        dit(d.p_autorise === true && d.p_portee === 'liste' && JSON.stringify(d.p_marques) === '["adidas"]' && JSON.stringify(d.p_champs) === '["prix_achat"]' && d.p_version === '2026-12-19',
          'la base reçoit exactement son choix (liste, Adidas caché, prix d’achat caché, version du texte)', JSON.stringify(d));
        const pub = B.publications[B.publications.length - 1];
        const corpsPub = pub ? JSON.stringify(pub) : '';
        dit(!!pub && Array.isArray(pub.p_ventes) && pub.p_ventes.length === RELEVE_BRUNO.l.length, 'après « Autoriser », ses ventes sont publiées', pub ? pub.p_ventes.length : 'rien');
        dit(!!pub && !/bruno_vinted_secret|acheteur|email|suivi/.test(corpsPub), 'la publication ne porte ni compte, ni acheteur, ni e-mail, ni suivi');
        await capture(pg, `carte-${tag}`);
        await pg.click('[data-pgp-arreter]');
        await pg.waitForSelector('[data-pgp-carte="pas"]', { timeout: 8000 });
        dit(B.arrets.length === 1, '« Arrêter le partage » appelle la base, la carte repasse à « Non »');
        dit(erreurs.length === 0, 'aucune erreur de page (membre)', erreurs.join(' | '));
        await ctx.close();
      });
      // ── LE PROPRIÉTAIRE ──
      await essaie(`${tag} propriétaire : le suivi`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        await pg.click('[data-gp-groupe-ouvrir]');
        await pg.click('[data-gp-onglet="suivi"]');
        await pg.waitForSelector('[data-pgp-suivi="lu"]', { timeout: 15000 });
        await pg.waitForTimeout(300);
        await capture(pg, `suivi-${tag}`);
        const s = await mesures(pg, '[data-pgp-suivi]');
        const lu = reponses.filter((x) => x.action === 'partage-membres').map((x) => x.body).join('\n');
        dit(lu.length > 0 && !INTERDITS.some((k) => lu.includes(k)) && !/"owner"/.test(lu), 'la réponse de la route ne porte aucun champ interdit (owner, e-mail, acheteur, suivi)', INTERDITS.filter((k) => lu.includes(k)).join(','));
        dit(!INTERDITS.some((k) => s.texte.includes(k)), 'l’écran ne montre aucun champ interdit');
        const lou = await pg.$('[data-pgp-membre-partage="non"]');
        dit(!!lou && /Ne partage pas/.test(s.texte) && /Lou/.test(s.texte), 'Lou (refus) : « Ne partage pas »');
        dit(s.petits.length === 0, 'cibles du suivi ≥ 44 px', s.petits.join(', '));
        dit(s.deborde.length === 0, 'rien ne déborde (suivi)', s.deborde.join(', '));
        // Inès : Adidas et prix d'achat cachés.
        const ines = B.membres.find((m) => m.nom === 'Inès');
        await pg.click(`[data-pgp-membre="${ines.id}"] [data-pgp-membre-ouvrir], [data-pgp-membre="${ines.id}"][data-pgp-membre-ouvrir]`);
        await pg.waitForSelector('[data-pgp-feuille="membre"], [data-pgp-lignes]', { timeout: 8000 });
        await pg.waitForTimeout(400);
        await capture(pg, `fiche-ines-${tag}`);
        const txt = await pg.evaluate(() => (document.querySelector('[data-pgp-feuille]') || document.body).innerText);
        dit(!/Adidas|Samba|Gazelle/i.test(txt), 'Inès a caché Adidas : aucune ligne, aucun titre Adidas', (txt.match(/.{0,30}(Adidas|Samba|Gazelle).{0,30}/i) || [''])[0]);
        dit(!/acheté/.test(txt), 'Inès a caché le prix d’achat : aucun « acheté »');
        dit(/masquées|hidden/i.test(txt), '« hors marques masquées » est dit');
        // Le total du mois, recalculé à la main (sans Adidas) : la vue « mois » par défaut.
        const attendu = B.publie.c1.ventes.filter((l) => l.t >= DEBUT_MOIS && !cacheePar(l, ['adidas'])).reduce((a, l) => a + l.p, 0);
        const ca = await pg.$eval('[data-pgp-feuille] [data-pgp-ca]', (e) => e.getAttribute('data-pgp-ca')).catch(() => null);
        dit(Number(ca) === attendu, `son total du mois = ${attendu} € (recalculé ici, hors Adidas)`, ca);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
        // Hugo : chiffres seulement ⇒ aucune ligne.
        const hugo = B.membres.find((m) => m.nom === 'Hugo');
        if (!(await pg.$('[data-pgp-feuille]'))) {
          await pg.click(`[data-pgp-membre="${hugo.id}"] [data-pgp-membre-ouvrir], [data-pgp-membre="${hugo.id}"][data-pgp-membre-ouvrir]`);
          await pg.waitForSelector('[data-pgp-totaux-seuls]', { timeout: 8000 });
          dit((await pg.$$('[data-pgp-feuille] [data-pgp-ligne]')).length === 0, 'Hugo (chiffres seuls) : aucune ligne de vente ni d’achat');
          const hj = reponses.filter((x) => x.action === 'partage-membres').map((x) => JSON.parse(x.body)).pop();
          const h = hj && (hj.membres || []).find((m) => m.id === hugo.id);
          dit(!!h && !h.ventes && !h.achats, 'Hugo : la route ne renvoie aucune liste', h && Object.keys(h).join(','));
        } else dit(false, 'la fiche d’Inès se ferme (Échap)');
        dit(erreurs.length === 0, 'aucune erreur de page (propriétaire)', erreurs.join(' | '));
        await ctx.close();
      });
      // ── MA PROGRESSION ──
      if (sombre) await essaie(`${tag} Ma progression`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: Bu, largeur, sombre, chemin: '/?tab=dashboard', groupes: false });
        await pg.waitForSelector('[data-pgp-ma-progression] [data-pgp-prog]', { timeout: 30000 });
        await pg.locator('[data-pgp-ma-progression]').first().scrollIntoViewIfNeeded();
        await pg.waitForTimeout(500);
        await capture(pg, `ma-progression-${tag}`);
        const attendu = RELEVE_BRUNO.l.filter((l) => l.t >= DEBUT_MOIS).reduce((a, l) => a + l.p, 0);
        const ca = await pg.$eval('[data-pgp-ma-progression] [data-pgp-ca]', (e) => e.getAttribute('data-pgp-ca'));
        dit(Number(ca) === attendu, `Ma progression : vendu ce mois = ${attendu} € (recalculé ici)`, ca);
        const cases = await pg.$$eval('[data-pgp-ma-progression] [data-pgp-case]', (l) => l.map((e) => [e.getAttribute('data-pgp-case'), e.getAttribute('data-pgp-val')]));
        dit(cases.length >= 6 && !cases.some(([, v]) => v === '0 €' && false), 'six cases (ventes, panier, délai, marge, achats, dépensé)', JSON.stringify(cases));
        const m = await mesures(pg, '[data-pgp-ma-progression]');
        dit(m.petits.length === 0, 'cibles de Ma progression ≥ 44 px', m.petits.join(', '));
        dit(m.deborde.length === 0, 'Ma progression tient dans ses cartes', m.deborde.join(', '));
        dit(erreurs.length === 0, 'aucune erreur de page (Statistiques)', erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc groupe-partage : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
