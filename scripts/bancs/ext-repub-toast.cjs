// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE POP-UP DU ROBOT APRÈS UNE REPUBLICATION SUR UNE PAUSE DE VINTED (30 déc.)
//  Julien (photo) : « La republication n'a pas abouti. Le site demande de ralentir. Rien n'est parti. Rien n'a changé.
//  [Réessayer] » — alors que le brouillon était créé. Le retour est CALCULÉ par le vrai background.js (scripts/_fond-vm.cjs :
//  un brouillon créé, la suppression reçoit 429), puis dessiné par le vrai vrm-capte.js + vrm-ui.js sur une page vinted.fr.
//   T1  l'article est nommé (photo, N°, titre) ; T2 jamais « Rien n'est parti » ni « Réessayer » ; T3 « l'ancienne est toujours
//   en ligne, le brouillon est gardé » ; T4 « reprend tout seul à HH:MM » ; T5 la série comptée (« 5 republiés, 1 en pause »).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge). `BANC_CAPTURE_NOM=<préfixe>` : <préfixe>.png, -clair, -390.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (30 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const NOM = process.env.BANC_CAPTURE_NOM || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const PHOTO = 'https://images1.vinted.net/t/banc/269.jpeg';

// Le retour tel que le fond le calcule : la série (6 articles, 5 faits), l'article N°269 dont la suppression reçoit 429.
async function retourDuFond() {
  const MODELE = { item: { id: 9101, title: 'Adidas Handball Spezial chulky Brown Taille 35,5', description: 'Très bon état', price: '48.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
  const ids = ['9001', '9002', '9003', '9004', '9005', '9101'];
  const paires = Object.fromEntries(ids.slice(0, 5).map((x) => [x, { etape: 'fait', at: Date.now() - 600000 }]));
  const f = faireFond({ src: path.join(EXT, 'background.js'), store: { __repubRequetes: true, vrmAtelierRepub: { v: 1, uid: '111', ids, i: 5, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 3600000, paires } },
    lignes: { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: { '9101': { numero: '269', title: MODELE.item.title } } }, vinted_item_details: {},
      coffre_111_9101: { id: '9101', uid: '111', title: MODELE.item.title, price: 48, desc: 'Très bon état', photos: [PHOTO] }, vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: new Date().toISOString(), uid: '111' } } },
    cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return { status: 200, body: MODELE };
      if (e.methode === 'POST' && /attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: 701, orientation: 0, ai_detected: false, c2pa_read_error: false, digital_source_type: null } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 429, body: {} };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=x', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-banc-0123456789' } : null), scripts: [] };
  f.ctx.atelierVerifAvantSuite = async () => null;
  await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
  for (let k = 0; k < 40 && !(f.store.vrmRetours || []).length; k++) await new Promise((o) => setTimeout(o, 50));
  return (f.store.vrmRetours || []).slice(-1)[0] || null;
}

(async () => {
  const ret = await retourDuFond();
  dit(!!ret, 'le fond a rangé un retour pour cet article', JSON.stringify(ret));
  if (!ret) { console.log(`\n❌ banc ext-repub-toast : ${ok} vert(s), ${ko + 1} rouge(s)`); process.exit(1); }
  ret.at = Date.now(); ret.vu = false;
  const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), CAPTE = fs.readFileSync(path.join(EXT, 'vrm-capte.js'), 'utf8');
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const jeux = [['1440', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }, '', '#121212'], ['1440-clair', { viewport: { width: 1440, height: 900 }, colorScheme: 'light' }, '-clair', '#ffffff'], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'dark' }, '-390', '#121212']];
  try {
    for (const [T, o, suf, fond] of jeux) {
      const ctx = await nav.newContext(Object.assign({ reducedMotion: 'reduce' }, o)); const pg = await ctx.newPage();
      const err = []; pg.on('pageerror', (e) => err.push(String(e).slice(0, 200)));
      await pg.route('**/*', (r) => { const u = r.request().url(); if (/vinted\.net\/t\/banc/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#a0703f"/><rect x="10" y="30" width="40" height="14" rx="6" fill="#5b3a1e"/></svg>' });
        return r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:${fond};font:16px sans-serif;color:#888"><main style="padding:40px">vinted.fr (page de banc)</main></body></html>` }); });
      await pg.goto('https://www.vinted.fr/member/111');
      await pg.evaluate(({ ui, capte, ret }) => {
        const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o2) { return orig.call(this, Object.assign({}, o2, { mode: 'open' })); };
        const st = { vrmRetours: [ret], vrmRobot: 'oui' };
        window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, lastError: null, sendMessage: (m, f) => { setTimeout(() => f && f({ ok: true }), 0); }, onMessage: { addListener() {} } },
          storage: { local: { get: (k, f) => { const r = typeof k === 'string' ? { [k]: st[k] } : Object.assign({}, st); if (f) setTimeout(() => f(r), 0); return Promise.resolve(r); }, set: (x, f) => { Object.assign(st, x); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
        const a = document.createElement('script'); a.textContent = ui; document.documentElement.appendChild(a);
        const b = document.createElement('script'); b.textContent = capte; document.documentElement.appendChild(b);
      }, { ui: UI, capte: CAPTE, ret });
      await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => { const h = document.querySelector('vrm-retour'), s = h && h.shadowRoot, b = s && s.querySelector('[data-retour-bulle]'); if (!b) return null;
        return { t: b.innerText, gestes: [...b.querySelectorAll('[data-retour-geste]')].map((x) => x.textContent), photo: !!b.querySelector('[data-retour-article] img'), larg: Math.round(b.getBoundingClientRect().width), deb: b.scrollWidth > b.clientWidth + 1 }; });
      const X = T;
      dit(!!r, `${X} · la bulle du robot est dessinée`);
      if (r) {
        dit(r.photo && /N°269/.test(r.t) && /Adidas Handball Spezial/.test(r.t), `${X} · T1 l’article nommé : photo, N°269, titre`, r.t);
        dit(!/Rien n’est parti/.test(r.t) && !r.gestes.some((g) => /Réessayer/.test(g)), `${X} · T2 jamais « Rien n’est parti » ni « Réessayer » (le brouillon existe)`, JSON.stringify(r));
        dit(/toujours en ligne/.test(r.t) && /brouillon est gardé/.test(r.t), `${X} · T3 « l’ancienne est toujours en ligne, le brouillon est gardé »`, r.t);
        dit(/Reprend tout seul à \d\d:\d\d/.test(r.t) && /ralentir/.test(r.t), `${X} · T4 la vraie cause et « reprend tout seul à HH:MM »`, r.t);
        dit(/5 republiés, 1 en pause/.test(r.t), `${X} · T5 la série : « 5 republiés, 1 en pause »`, r.t);
        dit(!r.deb, `${X} · aucun débordement`);
      }
      dit(!err.length, `${X} · aucune erreur de page`, err.join(' | '));
      if (NOM) await pg.screenshot({ path: NOM + suf + '.png' });
      await ctx.close();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc ext-repub-toast : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
