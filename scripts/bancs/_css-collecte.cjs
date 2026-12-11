// ════════════════════════════════════════════════════════════════════════════
//  COLLECTE DES SÉLECTEURS QUI SERVENT (10 déc. 2026, lot chargement-rapide — retrait du CSS mort)
//
//  Préchargé devant N'IMPORTE QUEL banc (`node -r ./scripts/bancs/_css-collecte.cjs scripts/bancs/<banc>.cjs`) : chaque page
//  que le banc ouvre (Chromium ou WebKit) reçoit la liste des sélecteurs ÉLARGIS pas encore vus (scripts/_css-selecteurs.cjs) ;
//  après chaque changement du DOM (au plus toutes les 250 ms), la page essaie ceux qui restent et rapporte ceux qui trouvent un
//  élément. L'union est gardée dans CSS_VUS (JSON, relue au départ : plusieurs bancs s'additionnent). Un sélecteur que le
//  navigateur refuse compte « vu » (prudence : sa règle est gardée).
//    CSS_SELS=<liste.json> CSS_VUS=<vus.json> node -r ./scripts/bancs/_css-collecte.cjs scripts/bancs/chaque-bouton.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const SELS = process.env.CSS_SELS, VUS = process.env.CSS_VUS;
if (SELS && VUS) {
  const tous = JSON.parse(fs.readFileSync(SELS, 'utf8'));
  const vus = new Set(fs.existsSync(VUS) ? JSON.parse(fs.readFileSync(VUS, 'utf8')) : []);
  let sale = false;
  const ecrire = () => { if (!sale) return; sale = false; const t = VUS + '.tmp'; fs.writeFileSync(t, JSON.stringify([...vus])); fs.renameSync(t, VUS); };
  setInterval(ecrire, 2000).unref();
  process.on('exit', ecrire);
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { ecrire(); process.exit(130); });
  const reste = () => tous.filter((s) => !vus.has(s));
  const SCRIPT = (liste) => `(() => {
    if (window.__vrmCssCol) return; window.__vrmCssCol = 1;
    const st = window.setTimeout.bind(window), maint = () => (window.performance && performance.now ? performance.now() : 0);
    let S = ${JSON.stringify(liste)};
    let prevu = 0, dernier = -1e9;
    const passe = () => { prevu = 0; dernier = maint(); if (!document.documentElement) return; const vus = [], r = [];
      for (const s of S) { let ok; try { ok = !!document.querySelector(s); } catch (_) { ok = true; } (ok ? vus : r).push(s); }
      S = r; if (vus.length) { try { window.__vrmCssVu(vus); } catch (_) {} } };
    const planifier = () => { if (prevu || !S.length) return; prevu = 1; st(passe, Math.max(30, 250 - (maint() - dernier))); };
    try { new MutationObserver(planifier).observe(document, { subtree: true, childList: true, attributes: true }); } catch (_) {}
    document.addEventListener('DOMContentLoaded', planifier); window.addEventListener('load', planifier); planifier();
  })();`;
  const surContexte = async (ctx) => {
    try { await ctx.exposeBinding('__vrmCssVu', (_src, l) => { for (const s of l || []) if (!vus.has(s)) { vus.add(s); sale = true; } }); } catch (_) {}
    try { await ctx.addInitScript(SCRIPT(reste())); } catch (_) {}
    return ctx;
  };
  const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
  for (const nom of ['chromium', 'webkit', 'firefox']) {
    const t = pw[nom]; if (!t) continue;
    const l0 = t.launch.bind(t);
    t.launch = async (...a) => {
      const b = await l0(...a);
      const nc = b.newContext.bind(b);
      b.newContext = async (...x) => surContexte(await nc(...x));
      b.newPage = async (...x) => { const c = await b.newContext(...x); const p = await c.newPage(); const cl = p.close.bind(p); p.close = async (...y) => { await cl(...y); await c.close().catch(() => {}); }; return p; };
      return b;
    };
    const lp = t.launchPersistentContext.bind(t);
    t.launchPersistentContext = async (...a) => surContexte(await lp(...a));
  }
  console.log(`[css-collecte] ${tous.length} sélecteurs élargis, ${vus.size} déjà vus`);
}
