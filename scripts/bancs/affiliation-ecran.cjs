// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — L'AFFILIATION À L'ÉCRAN (23 déc. 2026) : Administration → Affiliation et la page publique /createurs
//  Base INVENTÉE. A : totaux, liste, recherche (le serveur cherche), fiche avec lien par canal, virements du mois (IBAN
//  masqué, jamais en entier à l'écran), candidatures ; rien ne déborde ; aucune clé brute ; aucune erreur JS.
//  B : /createurs : simulateur sur les vrais prix (20 %, palier 25 % à 50), 5 langues, candidature (règlement, piège, temps).
//  `SHOTS=dossier` range les captures (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10987;
const PUBLIC = path.join(__dirname, '..', '..', 'public');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000ee';
const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
const jour = (j) => iso(j).slice(0, 10);


// ── LES FORMES SERVIES : celles que rend api/_lib/affiliation-route.js (tableauDepuis, ficheDepuis, virementsDuMois),
// sur des créateurs et parrains INVENTÉS (aucune donnée réelle). Les règles elles-mêmes sont EXÉCUTÉES par
// scripts/bancs/affiliation-serveur.cjs ; ici on juge l'ÉCRAN : chiffres posés, recherche, IBAN masqué, rien ne déborde.
const LIGNES = [
  { sorte: 'createur', id: 'c1', nom: 'Léa Martin — Sneakers & Revente', code: 'LEAKICKS', inscrits: 412, payants: 188, genereCentimes: 2873400, acquisCentimes: 498200, attenteCentimes: 76300, verseCentimes: 420000, actif: true },
  { sorte: 'createur', id: 'c2', nom: 'Coco', code: 'COCO', inscrits: 96, payants: 41, genereCentimes: 612300, acquisCentimes: 102400, attenteCentimes: 20100, verseCentimes: 80000, actif: true },
  { sorte: 'parrain', id: 'p1', email: 'jules.revente@exemple.test', code: 'JULES24', inscrits: 7, payants: 5, genereCentimes: 49950, acquisCentimes: 8990, attenteCentimes: 1000, verseCentimes: 0, actif: true },
  { sorte: 'createur', id: 'c3', nom: 'Thrift Max', code: 'MAXTHRIFT', inscrits: 3, payants: 0, genereCentimes: 0, acquisCentimes: 0, attenteCentimes: 0, verseCentimes: 0, actif: false },
];
const TABLEAU = (q) => {
  const l = LIGNES.filter((x) => !q || [x.nom, x.email, x.code].some((v) => v && v.toLowerCase().includes(q.toLowerCase())));
  return { ok: true, role: 'proprietaire', installe: { v072: true }, totaux: { inscrits: 518, actifs: 234, genereCentimes: 3535650, acquisCentimes: 609590, attenteCentimes: 97400, verseCentimes: 500000 },
    mois: [{ mois: '2026-12', inscrits: 61, payants: 230, genereCentimes: 452000, commissionsCentimes: 90400 }, { mois: '2026-11', inscrits: 88, payants: 201, genereCentimes: 401800, commissionsCentimes: 80360 }],
    lignes: l, classement: LIGNES.slice(0, 3).map((x, i) => ({ ...x, rang: i + 1 })) };
};
const CANDIDATURES = [{ id: 'k1', etat: 'nouvelle', nom: 'Inès Vintage', reseaux: 'tiktok.com/@ines.vintage · youtube.com/@inesvintage', audience: '10k-50k', langue: 'fr' }];
const VIREMENTS = { ok: true, mois: '2026-12', ibanOuvert: true, seuilCentimes: 5000, totalCentimes: 98410, sansIban: 0,
  aPayer: [{ beneficiaire: 'pt-c1', sorte: 'partenaire', id: 'c1', nom: 'Léa Martin — Sneakers & Revente', code: 'LEAKICKS', centimes: 78200, reference: 'VRM C-LEAKICKS-202612', iban: { masque: 'FR•• •••• 0189' } },
    { beneficiaire: 'pr-p9', sorte: 'parrain', id: 'p9', nom: null, code: 'MARIE50', centimes: 20210, reference: 'VRM P-MARIE50-202612', iban: { masque: 'BE•• •••• 7731' } }],
  sousSeuil: [{ beneficiaire: 'pt-c2' }], aReprendre: [] };
const FICHE = { ligne: { ...LIGNES[0], lien: 'https://vrm.center/?p=LEAKICKS', taux: 25, connect: 'aucun' }, codes: [{ code: 'LEAKICKS', principal: true, canal: null, clics: 5120, inscrits: 300 }, { code: 'LEAKICKS-TIKTOK', principal: false, canal: 'TIKTOK', clics: 2210, inscrits: 112 }],
  mois: [{ mois: '2026-12', inscrits: 40, payants: 180, commissionsCentimes: 71800, annulees: 1 }] };

let ko = 0, VUES = [];
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, { W, sombre, tab, proprio, creeIlYa = 30, lignes = [] }) {
  const tel = W < 600;
  const user = { id: UID, email: 'proprio.banc@exemple.test', created_at: iso(creeIlYa), totp: [] };
  const SESSION = { access_token: 'jeton-banc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], ecrits: [], affiliation: [] };
  const base = { lignes: [{ id: 'main', owner: UID, data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_guide_masque: { at: iso(0) } } }, ...lignes] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  journal.console = []; pg.on('console', (m) => { if (m.type() === 'error') journal.console.push(m.text().slice(0, 1200)); });   // le diagnostic d'un écran tombé (GardeEcran)
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
        localStorage.setItem('vrm_nouveautes_vues', JSON.stringify({ vues: Object.fromEntries(s.vues.map((id) => [id, 'banc'])) }));
        localStorage.setItem('vrm_admin_onglet', 'affiliation');   // (22 déc., admin-visible fusionné) l'Administration rouvre sur « Stats »
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [{ ...SESSION, vues: VUES }, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json([{ id: 1, vinted_user_id: '9001', login: 'compte_banc', domain: 'www.vinted.fr', owner: UID, updated_at: iso(0), created_at: iso(30) }]);
    if (!/\/rest\/v1\/app_data/.test(u)) return json([]);
    if (m === 'POST' || m === 'PATCH') {
      const rendu = [];
      try {
        const b = JSON.parse(req.postData() || 'null');
        for (const r of (Array.isArray(b) ? b : b && b.id ? [b] : [])) { if (!r || !r.id) continue; journal.ecrits.push(r); const l = { id: r.id, owner: UID, updated_at: iso(0), data: r.data }; const i = base.lignes.findIndex((x) => x.id === r.id); if (i >= 0) base.lignes[i] = l; else base.lignes.push(l); rendu.push(l); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main' }] : rendu, m === 'POST' ? 201 : 200);
    }
    if (m === 'DELETE') return json([]);
    const r = servir(base.lignes.map((l) => ({ owner: UID, updated_at: iso(0), ...l })), u, req.headers());
    return json(r.body, 200, r.range);
  });
  const ok = (r, corps, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(corps) });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (/mode=proprietaire\b/.test(u)) return ok(r, { ok: true, proprietaire: proprio });
    if (/mode=abonnement/.test(u)) return ok(r, { ok: true, proprietaire: proprio, actif: true, acces: true, configure: false, statut: proprio ? null : 'active', finPeriode: null });
    if (/mode=affiliation/.test(u)) {
      journal.affiliation.push(m + ' ' + u.split('?')[1] + (m === 'POST' ? ' ' + (r.request().postData() || '') : ''));
      if (!proprio) return ok(r, { ok: false, raison: 'role' }, 403);
      if (/quoi=tableau/.test(u)) return ok(r, TABLEAU(new URL(u).searchParams.get('q') || ''));
      if (/quoi=candidatures/.test(u)) return ok(r, { ok: true, candidatures: CANDIDATURES });
      if (/quoi=virements/.test(u)) return ok(r, VIREMENTS);
      if (/quoi=journal/.test(u)) return ok(r, { ok: true, delegues: [{ owner: 'd0e1e9a1-0000-4000-8000-000000000001', ajoute_le: iso(5), revoque_le: null }], journal: [{ le: iso(0), role: 'delegue', action: 'tableau', cible: null }, { le: iso(1), role: 'proprietaire', action: 'iban-voir', cible: 'pt-…' }] });
      if (/quoi=fiche/.test(u)) return ok(r, { ok: true, role: 'proprietaire', fiche: FICHE });
      if (m === 'POST') { const c = JSON.parse(r.request().postData() || '{}'); if (c.action === 'iban-voir') return ok(r, { ok: true, iban: 'FR7630006000011234567890189', titulaire: 'Léa Martin' }); return ok(r, { ok: true, mailEnvoye: true, lienPrive: 'https://vrm.center/pa/xxx' }); }
      return ok(r, { ok: false }, 404);
    }
    return ok(r, {});
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 60000 }).catch(() => {});
  return { ctx, pg, journal, base };
}
async function capture(pg, nom, plein = false) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }); }
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(250); } return false; };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);

async function proprietaire(nav, W, theme) {
  const T = `[${W}px ${theme}]`;
  const o = await ouvrir(nav, { W, sombre: theme === 'sombre', tab: 'administration', proprio: true });
  await attendre(o.pg, () => visible(o.pg, '[data-admin-onglet="affiliation"], [data-aff-tableau]'), 60000);
  if (!(await visible(o.pg, '[data-aff-tableau]'))) await o.pg.click('[data-admin-onglet="affiliation"]').catch(() => {});
  await attendre(o.pg, async () => (await o.pg.$('[data-aff-tableau="lu"]')) !== null, 15000);
  await attendre(o.pg, async () => (await o.pg.$('[data-aff-virements="lu"]')) !== null, 8000);
  const v = await o.pg.evaluate(() => ({
    tuiles: [...document.querySelectorAll('[data-aff-totaux] [data-aff-tuile]')].map((e) => e.querySelector('strong').textContent),
    lignes: document.querySelectorAll('[data-aff-ligne]').length, cles: /\baff[al]\.[a-z]/.test(document.body.innerText),
    ibanEntier: /FR76 ?3000/.test(document.body.innerText), masque: /FR•• •••• 0189/.test(document.body.innerText),
    vir: document.querySelectorAll('[data-aff-v-ligne]').length, cand: (document.querySelector('[data-aff-candidatures]') || {}).getAttribute?.('data-aff-candidatures'),
    deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
  dit(v.tuiles.length === 6 && v.tuiles.includes('518') && v.tuiles.some((t) => /35\s?356,50/.test(t)), `${T} les 6 totaux posés (518 inscrits, 35 356,50 € encaissés)`, v.tuiles.join(' | '));
  dit(v.lignes === 4 && !v.cles, `${T} 4 lignes, aucune clé brute`, JSON.stringify(v));
  dit(v.masque && !v.ibanEntier && v.vir === 2, `${T} virements du mois : 2 lignes, IBAN masqué, jamais en entier à l’écran`, JSON.stringify(v));
  dit(v.cand === '1', `${T} 1 candidature en attente`, v.cand);
  dit(!v.deborde, `${T} rien ne déborde`);
  await capture(o.pg, `affiliation-${W}-${theme}`, true);
  await o.pg.fill('[data-aff-recherche]', 'coco').catch(async () => { const i = await o.pg.$('[data-aff-recherche] input, input[data-aff-recherche]'); if (i) await i.fill('coco'); });
  await attendre(o.pg, async () => (await o.pg.$$('[data-aff-ligne]')).length === 1, 5000);
  dit((await o.pg.$$('[data-aff-ligne]')).length === 1 && o.journal.affiliation.some((x) => /q=coco/.test(x)), `${T} la recherche « coco » demande au serveur et rend 1 ligne`);
  await o.pg.fill('[data-aff-recherche]', '').catch(() => {});
  await attendre(o.pg, async () => (await o.pg.$$('[data-aff-ligne]')).length === 4, 5000);
  await o.pg.click('[data-aff-ligne="LEAKICKS"]').catch(() => {});
  await attendre(o.pg, () => visible(o.pg, '[data-aff-fiche-code="LEAKICKS-TIKTOK"]'), 6000);
  dit(await visible(o.pg, '[data-aff-fiche-code="LEAKICKS-TIKTOK"]'), `${T} la fiche montre le lien par canal LEAKICKS-TIKTOK`);
  await capture(o.pg, `affiliation-fiche-${W}-${theme}`);
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

async function createurs(nav, W) {
  const s = http.createServer((q, r) => {
    let f = q.url.split('?')[0]; if (f === '/') f = '/createurs.html'; else if (!path.extname(f)) f += '.html';   // comme vercel.json (/createurs → /createurs.html)
    const p = path.join(PUBLIC, f); if (!p.startsWith(PUBLIC) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
  });
  await new Promise((ok) => s.listen(PORT + 1, ok));
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), locale: 'fr-FR' });
  const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(String(e)));
  let corps = null;
  await pg.route('**/api/compte**', (r) => { corps = JSON.parse(r.request().postData() || '{}'); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await pg.goto(`http://localhost:${PORT + 1}/createurs`, { waitUntil: 'load' });
  await pg.waitForTimeout(300);
  const total = await pg.textContent('#total');
  dit(/99,95/.test(total), `[createurs ${W}] simulateur : 25 abonnés × 19,99 € × 20 % = 99,95 €`, total);
  await pg.fill('#clients', '60'); await pg.dispatchEvent('#clients', 'input');
  dit(/299,85/.test(await pg.textContent('#total')), `[createurs ${W}] palier : 60 abonnés ⇒ 25 % (299,85 €)`, await pg.textContent('#total'));
  await pg.fill('#clients', '25'); await pg.dispatchEvent('#clients', 'input');
  await pg.selectOption('#langue', 'de');
  dit(/Verdiene 20/.test(await pg.textContent('h1')), `[createurs ${W}] allemand`);
  await pg.selectOption('#langue', 'fr');
  await capture(pg, `createurs-${W}`, true);
  await pg.waitForTimeout(4100);
  await pg.fill('input[name=nom]', 'Inès Vintage'); await pg.fill('input[name=email]', 'ines@exemple.test'); await pg.fill('textarea[name=reseaux]', 'tiktok.com/@ines');
  await pg.check('input[name=reglement]'); await pg.click('#envoyer');
  await attendre(pg, async () => corps !== null, 4000);
  dit(corps && corps.action === 'candidature' && corps.langue === 'fr' && corps.reglement === '2026-12-23' && corps.ouvert_ms >= 4000 && corps.site_web === '', `[createurs ${W}] candidature envoyée (langue, règlement, piège vide, temps)`, JSON.stringify(corps));
  dit(!err.length, `[createurs ${W}] aucune erreur JS`, err.join(' ¦ '));
  await ctx.close(); s.close();
}

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) await createurs(nav, W);
    if (fs.existsSync(path.join(DIST, 'index.html'))) {
      try { VUES = [...fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'nouveautes.js'), 'utf8').matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]); } catch (_) {}
      await new Promise((ok) => srv.listen(PORT, ok));
      for (const W of LARGEURS) for (const th of THEMES) await proprietaire(nav, W, th);
      srv.close();
    } else dit(false, 'dist/ absent : npm run build');
  } finally { await nav.close(); }
  console.log(ko ? `\n${ko} KO` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
