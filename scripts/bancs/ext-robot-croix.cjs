// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA « × » DE LA BULLE DU ROBOT FERME VRAIMENT (30 déc., <croix-bulle-regle>)
//  Julien : « quand je clique sur la croix du robot, quand il parle, ça veut pas quitter son message ».
//  Mesuré : pendant qu'il TAPE, la bulle s'élargit lettre après lettre et la « × » (en haut à droite) glissait d'environ 60 px ;
//  le doigt appuyait sur la « × », relâchait à côté — le clic tombait sur la bulle, rien ne se fermait. Et seules 2 phrases sur
//  toutes portaient une « × » ; la fermeture était sèche (aucune animation).
//  Le VRAI vrm-capte.js + vrm-ui.js sur une page vinted.fr de banc (chrome.* simulé, stockage et onChanged réels).
//   X1  la bulle qui parle (bonjour, phrase longue) porte « × » de 44 px au moins ;
//   X2  la « × » ne bouge pas pendant qu'il tape (≤ 1 px) ;
//   X3  appui réel (souris : appui, 120 ms, relâché) au centre ⇒ la bulle part EN ANIMATION (data-part) et a disparu en 400 ms ;
//   X4  la MÊME phrase reposée ne revient pas ; X5 une AUTRE phrase se dit ;
//   X6  à 390 px (doigt) : un toucher sur la « × » ferme aussi ; X7 la carte d'un retour (pop-up) : « × » 44 px, un clic réel la ferme ;
//   X8  la carte d'un retour arrivée PENDANT qu'il parle : sa « × » ferme, et la phrase d'en dessous ne ressort pas (avant : elle revenait).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge). Captures : `BANC_CAPTURE_NOM=<préfixe>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const NOM = process.env.BANC_CAPTURE_NOM || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const LONG_ = 'Trois articles attendent ton accord dans VRM avant de partir sur Vinted.';
const LONG = LONG_;
const RETOUR = { v: 1, id: 'r1', action: 'republier', issue: 'echec', cible: '9101', cause: 'sans_reponse', etat: 'intact', phrase: 'intact_rien', geste: 'reessayer', origine: 'clic', uid: '111', titre: 'N°269 · Adidas Handball', vars: { site: 'vinted' } };

function monter(pg, ui, capte, opts) {
  return pg.evaluate(({ ui, capte, opts }) => {
    const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o2) { return orig.call(this, Object.assign({}, o2, { mode: 'open' })); };
    const st = { vrmRobot: 'tout' }; if (opts.retour) st.vrmRetours = [Object.assign({}, opts.retour, { at: Date.now(), vu: false })];
    const ecout = [];
    const set = (x) => { const ch = {}; for (const k of Object.keys(x)) ch[k] = { newValue: x[k] }; Object.assign(st, x); setTimeout(() => ecout.forEach((f) => f(ch, 'local')), 0); };
    window.__banc = { st, set, relie: 'rel.recharger' };
    const rep = (m) => {
      if (m.action === 'capteIci') return { ok: true, site: 'vinted', relie: true, compte: '111', premier: !opts.retour };
      if (m.action === 'robotEtat') return { ok: true, maintenant: { ton: 'geste', cle: 'm_banc', texte: opts.long } };
      if (m.action === 'capteRelie') return { ok: true, dire: true, t0: 'rel.pasRelie', t1: window.__banc.relie, conseil: '', num: '' };
      if (m.action === 'retourVu') { set({ vrmRetours: (st.vrmRetours || []).map((x) => (x.id === m.id ? Object.assign({}, x, { vu: true }) : x)) }); }
      return { ok: true };
    };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, lastError: null, sendMessage: (m, f) => { setTimeout(() => f && f(rep(m)), 5); }, onMessage: { addListener() {} } },
      storage: { local: { get: (k, f) => { const r = typeof k === 'string' ? { [k]: st[k] } : Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, st[x]])) : Object.assign({}, st); if (f) setTimeout(() => f(r), 0); return Promise.resolve(r); }, set: (x, f) => { set(x); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener(f) { ecout.push(f); } } } };
    const a = document.createElement('script'); a.textContent = ui; document.documentElement.appendChild(a);
    const b = document.createElement('script'); b.textContent = capte; document.documentElement.appendChild(b);
  }, { ui, capte, opts });
}
const LIRE = () => { const s = document.querySelector('vrm-robot') && document.querySelector('vrm-robot').shadowRoot; if (!s) return null;
  const c = s.querySelector('[data-coin]'), f = s.querySelector('[data-fermer]'), r = f.getBoundingClientRect(), vis = getComputedStyle(f).display !== 'none' && r.width > 0;
  const h = vis ? s.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
  return { parle: c.hasAttribute('data-parle'), part: c.hasAttribute('data-part'), dit: s.querySelector('[data-dit]').textContent, vis, r: [r.left, r.top, r.width, r.height], touche: !!h && (h === f || f.contains(h)) }; };

(async () => {
  const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), CAPTE = fs.readFileSync(path.join(EXT, 'vrm-capte.js'), 'utf8');
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const page = async (o, url) => { const ctx = await nav.newContext(Object.assign({ locale: 'fr-FR' }, o)); const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(String(e).slice(0, 200)));
    await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#121212;font:16px sans-serif;color:#888"><main style="padding:40px">vinted.fr (page de banc)</main></body></html>' }));
    await pg.goto(url); return { ctx, pg, err }; };
  try {
    // ── X1–X5 à 1440 (souris)
    { const { ctx, pg, err } = await page({ viewport: { width: 1440, height: 900 } }, 'https://www.vinted.fr/items/5550001-air');
      await monter(pg, UI, CAPTE, { long: LONG });
      let e = null; for (let i = 0; i < 80; i++) { e = await pg.evaluate(LIRE); if (e && e.parle && e.dit.length) break; await pg.waitForTimeout(25); }
      await pg.waitForTimeout(280);   // l'entrée de la bulle (260 ms) finie ; il tape encore
      const pos = []; for (let i = 0; i < 12; i++) { const x = await pg.evaluate(LIRE); if (x && x.vis) pos.push(x.r[0] + x.r[2]); await pg.waitForTimeout(30); }
      e = await pg.evaluate(LIRE);
      dit(!!e && e.parle && /attendent ton accord/.test(e.dit), 'X1 le robot parle (phrase du bonjour)', e);
      dit(!!e && e.vis && e.r[2] >= 44 && e.r[3] >= 44 && e.touche, 'X1 sa bulle porte « × » de 44 px, touchable', e);
      if (NOM) await pg.screenshot({ path: NOM + '-parle.png' });
      const derive = pos.length ? Math.max(...pos) - Math.min(...pos) : Infinity;
      dit(pos.length >= 6 && derive <= 1, `X2 la « × » ne bouge pas pendant qu’il tape (dérive ${Math.round(derive)} px)`, pos.map(Math.round));
      if (e && e.vis) { const cx = e.r[0] + e.r[2] / 2, cy = e.r[1] + e.r[3] / 2; await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.waitForTimeout(120); const e2 = await pg.evaluate(LIRE); await pg.mouse.move(e2.vis ? e2.r[0] + e2.r[2] / 2 : cx, e2.vis ? e2.r[1] + e2.r[3] / 2 : cy); await pg.mouse.up(); }
      let anime = false, parti = null; const t0 = Date.now();
      while (Date.now() - t0 < 400) { const x = await pg.evaluate(LIRE); if (x.part) anime = true; if (!x.parle) { parti = Date.now() - t0; break; } await pg.waitForTimeout(15); }
      dit(parti !== null, `X3 appui réel sur « × » : la bulle a disparu (${parti} ms)`);
      dit(anime, 'X3 elle part en animation (fondu + glissé), pas sèchement');
      if (NOM) await pg.screenshot({ path: NOM + '-fermee.png' });
      // X4 : une phrase fermée (celle d'une annonce), l'annonce revisitée ⇒ elle ne revient pas
      const silence = async () => { for (let i = 0; i < 240; i++) { if (!(await pg.evaluate(LIRE)).parle) { await pg.waitForTimeout(500); if (!(await pg.evaluate(LIRE)).parle) return; } await pg.waitForTimeout(50); } };
      await silence();
      await pg.evaluate(() => { history.pushState({}, '', '/items/5550010-air'); });
      let vu = null; for (let i = 0; i < 400; i++) { const x = await pg.evaluate(LIRE); if (x.parle && x.vis) { vu = x; break; } await pg.waitForTimeout(10); }
      // X2 aussi sur une bulle qui portait déjà « × » (« Recharge la page pour confirmer ») : elle ne glisse plus pendant qu'il tape
      if (vu) { await pg.waitForTimeout(270); const p2 = []; for (let i = 0; i < 10; i++) { const x = await pg.evaluate(LIRE); if (x.vis) p2.push(x.r[0] + x.r[2]); await pg.waitForTimeout(20); }
        const d2 = p2.length ? Math.max(...p2) - Math.min(...p2) : Infinity; dit(p2.length >= 5 && d2 <= 1, `X2 la « × » d’une phrase d’annonce ne glisse pas pendant qu’il tape (dérive ${Math.round(d2)} px)`, p2.map(Math.round)); }
      if (vu) { await pg.waitForTimeout(450); vu = await pg.evaluate(LIRE); await pg.mouse.click(vu.r[0] + vu.r[2] / 2, vu.r[1] + vu.r[3] / 2); await pg.waitForTimeout(450); }
      const ferme1 = !(await pg.evaluate(LIRE)).parle;
      // une autre annonce (sans phrase), puis le retour sur celle-ci : la page change sans se recharger, la phrase est redemandée
      await pg.evaluate(() => { window.__banc.relie = ''; history.pushState({}, '', '/items/5550011-air'); }); await pg.waitForTimeout(2200); await silence();
      await pg.evaluate(() => { window.__banc.relie = 'rel.recharger'; history.pushState({}, '', '/items/5550010-air'); });
      const revus = new Set(); const fin = Date.now() + 3500; while (Date.now() < fin) { const x = await pg.evaluate(LIRE); if (x.parle) revus.add(x.dit); await pg.waitForTimeout(60); }
      dit(!!vu && ferme1 && !revus.size, 'X4 la même phrase fermée, reposée, ne revient pas', { vu: !!vu && vu.dit, ferme1, revus: [...revus] });
      await pg.evaluate(() => { window.__banc.relie = 'rel.maj'; history.pushState({}, '', '/items/5550004-air'); });
      let autre = null; const fin2 = Date.now() + 4000; while (Date.now() < fin2) { const x = await pg.evaluate(LIRE); if (x.parle && x.dit) { autre = x.dit; break; } await pg.waitForTimeout(60); }
      dit(!!autre, 'X5 une AUTRE phrase se dit encore', autre);
      dit(!err.length, '1440 · aucune erreur de page', err.join(' | '));
      await ctx.close(); }
    // ── X6 à 390 (doigt)
    { const { ctx, pg, err } = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'https://www.vinted.fr/items/5550001-air');
      await monter(pg, UI, CAPTE, { long: LONG });
      let e = null; for (let i = 0; i < 80; i++) { e = await pg.evaluate(LIRE); if (e && e.parle && e.vis) break; await pg.waitForTimeout(25); }
      await pg.waitForTimeout(300); e = await pg.evaluate(LIRE);
      if (NOM) await pg.screenshot({ path: NOM + '-390.png' });
      dit(!!e && e.vis && e.r[2] >= 44 && e.r[3] >= 44 && e.touche, 'X6 390 · « × » de 44 px sur la bulle qui parle', e);
      if (e && e.vis) await pg.touchscreen.tap(e.r[0] + e.r[2] / 2, e.r[1] + e.r[3] / 2);
      await pg.waitForTimeout(450);
      const x = await pg.evaluate(LIRE);
      dit(!!x && !x.parle, 'X6 390 · un toucher sur « × » ferme la bulle', x);
      dit(!err.length, '390 · aucune erreur de page', err.join(' | '));
      await ctx.close(); }
    // ── X7 la carte d'un retour
    { const { ctx, pg, err } = await page({ viewport: { width: 1440, height: 900 } }, 'https://www.vinted.fr/member/111');
      await monter(pg, UI, CAPTE, { long: LONG, retour: RETOUR });
      await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => { const h0 = document.querySelector('vrm-retour'); if (!h0) return null; const s = h0.shadowRoot, f = s.querySelector('[data-retour-fermer]'); if (!f) return null; const b = f.getBoundingClientRect(), h = s.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { r: [b.left, b.top, b.width, b.height], touche: h === f || f.contains(h) }; });
      dit(!!r && r.r[2] >= 44 && r.r[3] >= 44 && r.touche, 'X7 la carte du retour porte « × » de 44 px, touchable', r);
      if (r) await pg.mouse.click(r.r[0] + r.r[2] / 2, r.r[1] + r.r[3] / 2);
      await pg.waitForTimeout(500);
      const parti = !!r && await pg.evaluate(() => document.querySelector('vrm-retour').shadowRoot.querySelector('[data-retours]').hidden);
      dit(parti, 'X7 un clic réel sur « × » ferme la carte');
      await pg.evaluate((R) => { const l = (window.__banc.st.vrmRetours || []).slice(); l.push(Object.assign({}, R, { id: 'r2', at: Date.now(), vu: false })); window.__banc.set({ vrmRetours: l }); }, RETOUR);
      await pg.waitForTimeout(900);
      const revenu = !r || await pg.evaluate(() => !document.querySelector('vrm-retour').shadowRoot.querySelector('[data-retours]').hidden);
      dit(!revenu, 'X7 le même retour reposé ne revient pas');
      dit(!err.length, 'retour · aucune erreur de page', err.join(' | '));
      await ctx.close(); }
    // ── X8 la carte d'un retour arrive PENDANT qu'il parle : sa « × » ferme tout, la phrase d'en dessous ne ressort pas
    { const { ctx, pg, err } = await page({ viewport: { width: 1440, height: 900 } }, 'https://www.vinted.fr/items/5550001-air');
      await monter(pg, UI, CAPTE, { long: LONG });
      await pg.evaluate(() => { window.__banc.relie = ''; });   // seule la phrase du bonjour parle (aucune autre ne suit)
      for (let i = 0; i < 80; i++) { const e = await pg.evaluate(LIRE); if (e && e.parle && e.dit.length) break; await pg.waitForTimeout(25); }
      await pg.evaluate((R) => { window.__banc.set({ vrmRetours: [Object.assign({}, R, { id: 'r9', at: Date.now(), vu: false })] }); }, RETOUR);
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => { const h0 = document.querySelector('vrm-retour'); if (!h0) return null; const f = h0.shadowRoot.querySelector('[data-retour-fermer]'); if (!f) return null; const b = f.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      dit(!!r, 'X8 la carte du retour s’affiche pendant qu’il parle');
      if (r) await pg.mouse.click(r[0], r[1]);
      await pg.waitForTimeout(300);   // la carte part en fondu (220 ms)
      const vus = new Set(); const fin = Date.now() + 2500;
      while (Date.now() < fin) { const x = await pg.evaluate(() => { const s = document.querySelector('vrm-robot').shadowRoot, c = s.querySelector('[data-coin]'); const carte = document.querySelector('vrm-retour') && !document.querySelector('vrm-retour').shadowRoot.querySelector('[data-retours]').hidden; return { bulle: !c.hidden && c.hasAttribute('data-parle') ? s.querySelector('[data-dit]').textContent : '', carte }; }); if (x.bulle) vus.add('bulle: ' + x.bulle); if (x.carte) vus.add('carte'); await pg.waitForTimeout(60); }
      dit(!!r && !vus.size, 'X8 après « × » : ni la carte ni la phrase d’en dessous ne ressortent', [...vus]);
      dit(!err.length, 'X8 · aucune erreur de page', err.join(' | '));
      await ctx.close(); }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc ext-robot-croix : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
