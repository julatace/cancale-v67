// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  banc filigrane-panneau (30 déc. 2026, lot v18-filigrane) — « Filigrane des photos » du panneau, RENDU dans Chromium
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Les vrais vrm-ui.js et vrm-filigrane.js de l'extension, un faux fond (aucun réseau) :
//   V1 lu ⇒ l'interrupteur, l'aperçu (toile), texte, logo, place, taille, opacité, couleur ; cibles ≥ 44 px ;
//   V2 chaque geste redessine l'aperçu (pixels de la toile changés) SANS rien envoyer ;
//   V3 « Enregistrer » envoie UNE écriture `reglageAuto` / `vrm_filigrane_visible` pour le compte lu, la règle normalisée ;
//   V4 « pas su » ⇒ « — » et « Réessayer », jamais un réglage inventé ; allumé sans texte ni logo ⇒ dit, rien n'est envoyé ;
//   V5 les textes dans les 5 langues (aucune clé brute « fg9_… » affichée).
//  `--sortie dossier` : captures 390 px et 1100 px, sombre et clair.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const EXT = path.join(__dirname, '..', '..', 'vinted-sync-extension');
const iS = process.argv.indexOf('--sortie'); const SORTIE = iS > 0 ? path.resolve(process.argv[iS + 1]) : '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const THEMES = { sombre: '--n-encre:#F4F4F5;--n-encre-2:#A1A1AA;--n-fond:#0B0B0D;background:#17171A;color:#F4F4F5', clair: '--n-encre:#16181D;--n-encre-2:#6E6E76;--n-fond:#FFFFFF;background:#FFFFFF;color:#16181D' };

async function monter(page, { lecture, langue = 'fr', theme = 'sombre' }) {
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;font:14px system-ui,sans-serif"><div id="R" style="${THEMES[theme]};min-height:100vh"></div></body>`);
  await page.addScriptTag({ content: `window.chrome = { i18n: { getUILanguage: () => ${JSON.stringify(langue)} } };` });
  await page.addScriptTag({ path: path.join(EXT, 'vrm-ui.js') });
  await page.addScriptTag({ path: path.join(EXT, 'vrm-filigrane.js') });
  await page.evaluate((lecture) => {
    window.envois = [];
    const R = document.getElementById('R');
    let V;
    const demander = (m, cb) => {
      if (m.action === 'filigraneVisibleLire') { setTimeout(() => cb(lecture), 20); return; }
      window.envois.push(m);
      if (m.action === 'reglageAuto') { const v = { v: 1, comptes: { [m.valeur.uid]: m.valeur.reglage } }; setTimeout(() => cb({ ok: true, relu: true, valeur: v }), 20); return; }
      cb(null);
    };
    const rendre = () => { R.innerHTML = V.html(); V.lier(R); };
    V = window.VRM_FILIGRANE.creer({ demander, rendre, compte: () => ({ id: '111', nom: 'atelier_sneak' }), photo: () => '' });
    rendre();
  }, lecture);
  await page.waitForTimeout(150);
}
const pixels = (page) => page.evaluate(() => { const c = document.querySelector('[data-fg9-toile]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; });

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu'] });
  try {
    const LU = { ok: true, uid: '111', reglage: { actif: false, texte: '', logo: '', position: 'bas-droite', opacite: 70, taille: 10, couleur: 'blanc' } };
    for (const [w, theme] of [[1100, 'sombre'], [390, 'sombre'], [390, 'clair']]) {
      const page = await nav.newPage({ viewport: { width: w, height: 900 }, hasTouch: w < 500, isMobile: w < 500 });
      await monter(page, { lecture: LU, theme });
      if (w === 1100 && theme === 'sombre') {
        const etat = await page.evaluate(() => ({ page: document.querySelector('[data-fg9-page]').getAttribute('data-fg9-page'), sw: document.querySelector('[data-fg9-actif]').getAttribute('aria-checked'), toile: !!document.querySelector('[data-fg9-toile]'), pos: document.querySelectorAll('[data-fg9-pos]').length, desactive: document.querySelector('.fg9-c').getAttribute('aria-disabled'), enr: document.querySelector('[data-fg9-enregistrer]').disabled }));
        dit(etat.page === 'lu' && etat.sw === 'false' && etat.toile && etat.pos === 5 && etat.desactive === 'true' && etat.enr === true, 'V1 lu : éteint (comme lu), aperçu, 5 places ; réglages grisés tant qu\'éteint ; rien à enregistrer', etat);
        const p0 = await pixels(page);
        await page.click('[data-fg9-actif]'); await page.waitForTimeout(50);
        await page.fill('[data-fg9-texte]', 'Julien Sneakers'); await page.waitForTimeout(50);
        const p1 = await pixels(page);
        await page.click('[data-fg9-pos="haut-gauche"]'); await page.waitForTimeout(50);
        const p2 = await pixels(page);
        await page.evaluate(() => { const i = document.querySelector('[data-fg9-taille]'); i.value = '20'; i.dispatchEvent(new Event('input')); }); await page.waitForTimeout(50);
        const p3 = await pixels(page);
        await page.click('[data-fg9-couleur="noir"]'); await page.waitForTimeout(50);
        const p4 = await pixels(page);
        const envoisAvant = await page.evaluate(() => window.envois.length);
        dit(new Set([p0, p1, p2, p3, p4]).size === 5 && envoisAvant === 0, 'V2 allumer, taper, placer, agrandir, changer de couleur : l\'aperçu se redessine à chaque geste, rien n\'est envoyé', { p: [p0, p1, p2, p3, p4], envoisAvant });
        const cibles = await page.evaluate(() => [...document.querySelectorAll('.fg9 button:not([hidden]), .fg9 input[type="text"], .fg9 input[type="range"]')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.getAttribute('data-fg9-pos') || e.textContent.trim().slice(0, 20) || e.type, h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
        dit(cibles.length === 0, 'V1 cibles au doigt ≥ 44 px', cibles);
        if (SORTIE) { fs.mkdirSync(SORTIE, { recursive: true }); await page.screenshot({ path: path.join(SORTIE, 'panneau-1100-sombre.png'), fullPage: true }); }
        await page.click('[data-fg9-enregistrer]'); await page.waitForTimeout(150);
        const e = await page.evaluate(() => ({ envois: window.envois, dit: document.querySelector('[data-fg9-dit]').getAttribute('data-fg9-dit'), texte: document.querySelector('[data-fg9-dit]').textContent }));
        const m = e.envois[0];
        dit(e.envois.length === 1 && m.action === 'reglageAuto' && m.cle === 'vrm_filigrane_visible' && m.valeur.uid === '111' && m.valeur.reglage.actif === true && m.valeur.reglage.texte === 'Julien Sneakers' && m.valeur.reglage.position === 'haut-gauche' && m.valeur.reglage.taille === 20 && m.valeur.reglage.couleur === 'noir' && e.dit === 'ok', 'V3 « Enregistrer » : UNE écriture vrm_filigrane_visible pour le compte lu, le réglage normalisé, « Enregistré » dit', e);
      } else {
        await page.click('[data-fg9-actif]'); await page.fill('[data-fg9-texte]', 'Julien Sneakers'); await page.waitForTimeout(80);
        const deborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        dit(!deborde, `V1 ${w} px ${theme} : rien ne déborde à l'horizontale`);
        if (SORTIE) await page.screenshot({ path: path.join(SORTIE, `panneau-${w}-${theme}.png`), fullPage: true });
      }
      await page.close();
    }
    {
      const page = await nav.newPage({ viewport: { width: 900, height: 700 } });
      await monter(page, { lecture: { ok: false, code: 'lecture' } });
      const e = await page.evaluate(() => ({ page: document.querySelector('[data-fg9-page]').getAttribute('data-fg9-page'), ko: !!document.querySelector('[data-fg9-ko]'), relire: !!document.querySelector('[data-fg9-relire]'), sw: !!document.querySelector('[data-fg9-actif]') }));
      dit(e.page === 'pas-su' && e.ko && e.relire && !e.sw, 'V4 pas lu : « — » et « Réessayer », aucun interrupteur ni réglage inventé', e);
      await monter(page, { lecture: LU });
      await page.click('[data-fg9-actif]'); await page.waitForTimeout(50); await page.click('[data-fg9-enregistrer]'); await page.waitForTimeout(80);
      const v = await page.evaluate(() => ({ n: window.envois.length, dit: document.querySelector('[data-fg9-dit]').getAttribute('data-fg9-dit') }));
      dit(v.n === 0 && v.dit === 'ko', 'V4 allumé sans texte ni logo : dit (« Écris un texte ou choisis un logo »), rien n\'est envoyé', v);
      await page.close();
    }
    for (const langue of ['en', 'es', 'it', 'de']) {
      const page = await nav.newPage({ viewport: { width: 900, height: 700 } });
      await monter(page, { lecture: LU, langue });
      const t = await page.evaluate(() => document.querySelector('[data-fg9-page]').innerText);
      dit(!/fg9_/.test(t) && !/Ajouter le filigrane/.test(t) && t.length > 40, `V5 ${langue} : textes traduits, aucune clé brute`, t.slice(0, 120));
      await page.close();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc filigrane-panneau : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc planté : ' + (e && e.stack || e)); process.exit(1); });
