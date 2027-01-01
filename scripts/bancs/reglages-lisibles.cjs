/* RÉGLAGES LISIBLES (1er janv. 2027, demande : « trop de texte petit et gris »).
   Sur chaque écran de la zone : L1 rien de visible sous 14 px · L2 aucune explication en gris moyen (contraste ≥ 6:1 sur le fond de
   l'écran) · L3 un titre de rangée n'est jamais plus petit que son explication · L4 (État des actions) le nom d'une ligne ne se coupe
   pas au milieu d'un mot. Données inventées. Lancer : node scripts/bancs/reglages-lisibles.cjs (BANC_LARGEUR=390|1512 pour une seule). */
process.env.BANC_DESIGN_V2 = 'defaut';
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs');
const ECRANS = (process.env.ECRANS || 'reg:liens,reg:mes-plateformes,reg:discretion,reg:vacances,reg:securite-comptes,reg:imprimante,reg:choix-notifs,reg:push,reg:export,reg:tes-donnees,tab:connexions,tab:ia,tab:automatisations,feuille:etat').split(',');
const LARGEURS = process.env.BANC_LARGEUR ? [+process.env.BANC_LARGEUR] : [390, 1512];
let ok = 0, ko = 0; const dire = (b, t, d) => { b ? ok++ : ko++; console.log((b ? '  ✓ ' : '  ✗ ') + t + (b ? '' : ' — ' + d)); };
const mesurer = () => {
  const rac = document.querySelector('[data-etat-feuille]') || document.querySelector('.vrm-main');
  const rgb = (c) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const ct = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const fond = (e) => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c !== 'transparent' && !/, 0\)$|\/ 0?\.?\d*\)$|rgba\(.*0?\.\d+\)$/.test(c)) return rgb(c); } return rgb(getComputedStyle(document.body).backgroundColor); };
  const vu = (e) => e.checkVisibility && e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const HORS = 'nav, [aria-hidden=true], .vrm-sr-seul, .vrm-sr, .vrm-bandeau-abo, [data-px-maj], .vrm-copie, button:disabled, [data-tampons-vignette] svg';
  const petits = [], gris = [], inverses = []; let n, total = 0;
  const w = document.createTreeWalker(rac, NodeFilter.SHOW_TEXT);
  while ((n = w.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (t.length < 2 || e.closest(HORS) || !vu(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (q.width < 3 || q.height < 3) continue;
    const c = getComputedStyle(e); total++; if (parseFloat(c.fontSize) < 14) petits.push(parseFloat(c.fontSize) + ' « ' + t.slice(0, 30) + ' »');
    if (t.split(/\s+/).length >= 3 && !e.closest('button, a') ) { const k = ct(rgb(c.color), fond(e)); if (k < 6) gris.push(k.toFixed(1) + ' « ' + t.slice(0, 30) + ' »'); } }
  rac.querySelectorAll('.n-rangee-bloc, .n-rangee-corps').forEach((b) => { const t = b.querySelector('.n-rangee-titre'), s = b.querySelector('.n-rangee-sous-texte'); if (t && s && vu(t) && vu(s) && parseFloat(getComputedStyle(t).fontSize) < parseFloat(getComputedStyle(s).fontSize)) inverses.push(t.textContent.slice(0, 24)); });
  const coupes = [...rac.querySelectorAll('.vrm-etat-maillon-texte > b')].filter((b) => !/\s/.test(b.textContent.trim()) && b.getClientRects().length > 1 || b.getBoundingClientRect().height > 2 * parseFloat(getComputedStyle(b).lineHeight) ).map((b) => b.textContent);
  return { total, petits, gris, inverses, coupes, maillons: rac.querySelectorAll('.vrm-etat-maillon-texte > b').length };
};
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const sombre of [true, false]) {
    const b = J.base(); b.garderEcritures = true;
    const o = await P.ouvrir(nav, { W, sombre, dsf: 1, b, ls: J.ls(), vignette: J.vignette, contexte: W < 600 ? { ...J.contexte(W), deviceScaleFactor: 1 } : null, api: B.apiVolume, url: '/manifest.webmanifest' });
    const pg = o.pg; console.log(`\n— ${W} px, ${sombre ? 'sombre' : 'clair'}`);
    for (const id of ECRANS) { const [k, v] = id.split(':'); const nom = `${v} (${W}, ${sombre ? 'sombre' : 'clair'})`;
      try {
        await pg.goto('http://localhost:' + P.PORT + '/?tab=' + (k === 'tab' ? v : k === 'feuille' ? 'journal' : 'settings&reglage=' + v), { waitUntil: 'domcontentloaded', timeout: 60000 });
        await pg.waitForFunction(() => { const e = document.querySelector('.vrm-main'); return e && e.innerText.split('\n').filter(Boolean).length > 6; }, null, { timeout: 40000 }).catch(() => {});
        await pg.waitForTimeout(1800);
        if (k === 'feuille') { await pg.evaluate(() => window.dispatchEvent(new Event('vrm:etat-actions-ouvrir'))); await pg.waitForSelector('[data-etat-feuille]', { timeout: 20000 }); await pg.waitForTimeout(900); }
        const r = await pg.evaluate(mesurer);
        dire(r.total >= 4, `${nom} L0 l'écran est rendu (${r.total} textes)`, 'écran vide');
        dire(!r.petits.length, `${nom} L1 rien sous 14 px`, r.petits.slice(0, 4).join(' · '));
        dire(!r.gris.length, `${nom} L2 explications ≥ 6:1`, r.gris.slice(0, 4).join(' · '));
        dire(!r.inverses.length, `${nom} L3 titre ≥ explication`, r.inverses.slice(0, 4).join(' · '));
        if (k === 'feuille') dire(r.maillons > 0 && !r.coupes.length, `${nom} L4 le nom ne se coupe pas`, `${r.maillons} lignes · ${r.coupes.join()}`);
      } catch (e) { dire(false, `${nom} ouvert`, String(e.message).slice(0, 120)); } }
    await pg.context().close();
  }
  console.log(`\nreglages-lisibles : ${ok} ✓ · ${ko} ✗`); process.exit(ko ? 1 : 0);
})();
