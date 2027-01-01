// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE BOUTON DE LA FICHE (1er janv. 2027, v20-stock) — données INVENTÉES, vrai `dist/`, mille articles.
//  Ouvre la fiche d'un article, relève TOUT ce qui se touche, puis touche chacun sur une fiche neuve : il doit se passer
//  quelque chose (feuille, écran, page, texte, état du bouton, fenêtre, copie), sans erreur de page ni garde-fou. Un bouton
//  éteint (`disabled`, `aria-disabled`) n'est pas touché : il doit dire pourquoi. Les suites se LISENT dans la sortie.
//    NUM=1204,1210  LARGEURS=390,1512  THEMES=sombre,clair  BANC_DIST=<dist>  SHOTS=<dossier>
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut'; process.env.BANC_PORT = process.env.BANC_PORT || String(5200 + (process.pid % 700));
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs'), V = require('./stock-verification.cjs');
const liste = (v, d) => (process.env[v] || d).split(',').filter(Boolean);
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const FICHE = '[data-fiche-paire]';
const RELEVE = (sel) => {
  const r = [...document.querySelectorAll(sel)].pop(); if (!r) return null;
  const vis = (e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return b.width > 1 && b.height > 1 && c.visibility !== 'hidden' && Number(c.opacity) > 0.05 && !e.closest('[aria-hidden=true],[inert]'); };
  const L = [...r.querySelectorAll('button, a[href], [role=button], summary, select, input, textarea')].filter(vis);
  return L.map((e, i) => { e.setAttribute('data-b-i', i); const b = e.getBoundingClientRect(); return { i, tag: e.tagName.toLowerCase(), nom: (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 60),
    attr: [...e.attributes].map((a) => a.name).filter((n) => /^data-/.test(n) && n !== 'data-b-i').slice(0, 2).join(' '), eteint: !!e.disabled || e.getAttribute('aria-disabled') === 'true', raison: e.title || (e.getAttribute('aria-describedby') ? 'décrit' : ''), h: Math.round(b.height), href: e.getAttribute('href') || '' }; });
};
const PHOTO = () => ({ url: location.search + location.hash, txt: document.body.innerText, dia: document.querySelectorAll('[role=dialog], .n-feuille, .vrm-fs').length, garde: /n.a pas pu s.afficher/.test(document.body.innerText),
  act: [...document.querySelectorAll('[aria-expanded], [aria-pressed], [aria-checked], [aria-selected], [data-ouvert]')].map((e) => ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'data-ouvert'].map((a) => e.getAttribute(a)).join('')).join('|'), html: document.body.innerHTML.length,
  y: [...document.querySelectorAll('*')].reduce((n, e) => n + (e.scrollTop || 0), 0), foyer: document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) ? document.activeElement.outerHTML.slice(0, 80) : '' });

(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let ko = 0;
  for (const W of liste('LARGEURS', '390,1512').map(Number)) for (const theme of liste('THEMES', 'sombre')) for (const NUM of liste('NUM', '1204')) {
    let o = null; const neuve = async () => { if (o) await o.ctx.close().catch(() => {});
      o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', dsf: 1, b: V.base('plein'), url: '/?tab=garage', api: B.api, vignette: J.vignette, contexte: W < 600 ? { ...J.contexte(W), deviceScaleFactor: 1 } : null, ls: J.ls({ vrm_stock_bulles_vues: '1', vrm_stock_installation_vue: '1' }) });
      await o.pg.addInitScript(() => { window.__ouvert = []; });
      await o.pg.evaluate(() => { window.__ouvert = []; window.open = (u) => { window.__ouvert.push(String(u)); return null; }; window.print = () => window.__ouvert.push('print'); try { navigator.clipboard.writeText = async (t) => { window.__ouvert.push('copie ' + String(t).slice(0, 40)); }; } catch (_) {} });
      await P.pret(o.pg); };
    const fiche = async () => { await o.pg.evaluate((n) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })), NUM); await o.pg.waitForSelector(FICHE, { timeout: 15000 }); await o.pg.waitForTimeout(1100); return o.pg.evaluate(RELEVE, FICHE); };
    await neuve(); const L = await fiche(); if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `fb-${W}-${theme}-${NUM}.png`) });
    console.log(`\n— N°${NUM} · ${W} · ${theme} : ${L.length} choses à toucher`);
    let propre = true;
    for (const c of L) {
      const nom = `${String(c.i).padStart(2)} ${c.tag} « ${c.nom} » ${c.attr}`;
      if (c.eteint) { const ok = !!c.raison && c.raison !== c.nom;   // le nom répété n'est pas une raison
        if (!ok) ko++; console.log(`${ok ? '·' : '✗'} ${nom} — éteint${ok ? ' : ' + c.raison : ' SANS raison'}`); continue; }
      try {
        if (!propre) { await neuve(); await fiche(); }
        await o.pg.evaluate(() => { window.__ouvert = []; });
        const av = await o.pg.evaluate(PHOTO); const n0 = o.erreurs.length; const l = o.pg.locator(`[data-b-i="${c.i}"]`).first();
        await (o.tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })); await o.pg.waitForTimeout(1000);
        const ap = await o.pg.evaluate(PHOTO), ouv = await o.pg.evaluate(() => window.__ouvert || []).catch(() => []);
        const quoi = []; if (ap.url !== av.url) quoi.push('écran ' + ap.url); if (ap.dia !== av.dia) quoi.push('feuilles ' + av.dia + '→' + ap.dia); if (ouv.length) quoi.push(ouv.join(' ').slice(0, 90)); if (o.ctx.pages().length > 1) quoi.push('nouvelle page ' + o.ctx.pages().pop().url().slice(0, 70));
        if (ap.txt !== av.txt) { const A = new Set(av.txt.split('\n')); quoi.push('texte + ' + ap.txt.split('\n').filter((x) => x.trim() && !A.has(x)).slice(0, 5).join(' / ').slice(0, 150)); } if (ap.act !== av.act) quoi.push('état'); if (ap.foyer !== av.foyer) quoi.push('champ actif'); if (!quoi.length && Math.abs(ap.y - av.y) > 20) quoi.push('défile'); if (!quoi.length && ap.html !== av.html) quoi.push('dessin');
        const err = o.erreurs.slice(n0), petit = o.tel && c.h < 43.5; const mal = !quoi.length || err.length || ap.garde || petit; if (mal) ko++;
        console.log(`${mal ? '✗' : '✓'} ${nom}${petit ? ' ' + c.h + 'px' : ''} ⇒ ${quoi.join(' · ') || 'RIEN'}${err.length ? ' · ERREUR ' + err[0].slice(0, 140) : ''}${ap.garde ? ' · GARDE-FOU' : ''}`);
        if (SHOTS && ap.dia !== av.dia) await o.pg.screenshot({ path: path.join(SHOTS, `fb-${W}-${theme}-${NUM}-${c.i}.png`) });
        propre = false;
      } catch (e) { ko++; propre = false; console.log(`✗ ${nom} ⇒ ${String(e.message).split('\n')[0].slice(0, 120)}`); }
    }
    await o.ctx.close().catch(() => {});
  }
  await nav.close(); P.srv.close(); console.log(ko ? `\n❌ ${ko} à regarder` : '\n✅ chaque bouton fait quelque chose'); process.exit(ko ? 1 : 0);
})();
