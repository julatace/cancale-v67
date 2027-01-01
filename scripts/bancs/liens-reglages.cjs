// BANC « LIENS DE RÉGLAGES » (1er janv. 2027, v22-ecrans) — `?tab=settings&reglage=X` ouvre la PLACE de X, à 390 et 1512, pour chaque
// X de LIENS_PROFONDS : jamais la racine de Paramètres. Une rangée que ce vendeur n'a pas (widget sans clé, pas testeur) ouvre la page qui
// la range ; au téléphone, `zoom` ouvre « Taille du texte ». Et le retour depuis cette place quitte bien la page.
//   Données INVENTÉES (design-passe, clic-partout). `LARGEURS=390` `LIENS=widget,zoom` `DIST=…`
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), C = require('./clic-partout.cjs');
const t = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'parametres', 'categories.js'), 'utf8');
const TOUS = [...new Set([...((/LIENS_PROFONDS = \[([\s\S]*?)\n\];/.exec(t) || [])[1] || '').replace(/\/\/.*$/gm, '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]))];
const LIENS = process.env.LIENS ? process.env.LIENS.split(',') : TOUS, LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const ATTENDU = { 390: { zoom: 'taille-texte', widget: 'raccourcis', 'canal-testeur': 'cat:aide' }, 1512: { zoom: 'zoom', widget: 'raccourcis', 'canal-testeur': 'cat:aide' } };
// Où l'on est : le panneau ouvert, sinon la catégorie, sinon « racine ».
const lieu = () => { const p = document.querySelector('[data-parametres]'); if (!p) return 'ailleurs'; const s = p.getAttribute('data-sous-ecran-ouvert'), c = p.getAttribute('data-categorie-ouverte');
  if (s) return s; if (c) return 'cat:' + c; const a = [...document.querySelectorAll('.vrm-pm-sommaire [aria-current]')].map((e) => e.getAttribute('data-categorie-ouvrir') || e.textContent.trim())[0]; return a ? 'som:' + a : 'racine'; };
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok)); let v = 0, r = 0;
  const dit = (ok, quoi, d) => { if (ok) v++; else { r++; console.log('❌', quoi, '—', d); } };
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  dit(TOUS.length > 40, 'la liste des liens est lue', TOUS.length);
  for (const W of LARGEURS) for (const id of LIENS) {
    let o; try {
      const b = C.base(''); if (id === 'widget' && b.main) { const m = b.main.data || b.main; delete m.vrm_widget_token; }
      o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=settings&reglage=' + id, api: require('./_base-messages-stock.cjs').apiVolume });
      await P.pret(o.pg); await C.attendreCharge(o.pg); await o.pg.waitForTimeout(900);
      const l = await o.pg.evaluate(lieu); if (process.env.VOIR) console.log(W, id, '→', l);
      dit(l !== 'racine' && l !== 'ailleurs', `${W} ${id} : ouvre une place, pas la racine`, l);
      const a = (ATTENDU[W] || {})[id]; if (a) dit(l === a || (id === 'widget' && l === 'widget') || (W > 600 && id === 'canal-testeur' && /^som:/.test(l)), `${W} ${id} ⇒ ${a}`, l);
    } catch (e) { dit(false, `${W} ${id} : l'écran s'ouvre`, String(e.message || e).split('\n')[0]); } finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close(); console.log(`\n${v} ✅ · ${r} ❌`); process.exitCode = r ? 1 : 0;
})();
