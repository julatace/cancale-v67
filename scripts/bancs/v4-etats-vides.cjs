// ═══════════════════════════════════════════════════════════════════════════
// BANC · LES ÉTATS VIDES v4 DES ÉCRANS DU MENU (10 déc. 2026, lot v4-suite-masques)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « trop d'écriture », « applique le design à tout ». Masqués vide disait « 0 achat masqué » au-dessus d'une carte
// encadrée qui redisait « Aucun achat masqué. L'icône « œil barré » d'un achat, sur l'écran Achats, le range ici. »
// (2 lignes). Vrai `dist/`, base INVENTÉE (design-passe, aucun achat masqué), 390 tactile et 1512, sombre et clair.
//   V1 l'état vide v4 (`.n-vide` de src/natif/Vide.jsx) est visible dans l'écran ;
//   V2 aucun compteur « 0 … » au-dessus (le nombre n'est dit que s'il y en a) ; Organisation : ni boîte d'erreur ni onglets morts ;
//   V3 chaque phrase visible de l'état vide fait 12 mots au plus ;
//   V4 aucune erreur de page.
// Rouge sur claude/train-10dec-b d'avant les lots (Masqués × V1, V2, V3 ; Organisation pas lue × V1, V2). `ECRANS=`, `VUES=`, `SHOTS=`.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
// [nom, onglet, racine de l'écran, compteur au-dessus]
const ECRANS = [['masques', 'masques', '[data-ecran-masques]', '[data-masques-n]'],
  // (lot v4-suite-paslu) Organisation pas lue : plus de phrase longue encadrée (`.ops-erreur`) sous des onglets qui ne mènent à rien.
  ['organisation', 'organisation', 'section.vrm-operations', '.ops-erreur, .ops-onglets']];
const VOULUS = String(process.env.ECRANS || '').split(',').filter(Boolean);
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';

function juger([racineSel, compteurSel]) {
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2; };
  const racine = document.querySelector(racineSel);
  const out = { v1: [], v2: [], v3: [] };
  if (!racine) { out.v1.push('écran absent'); return out; }
  const vide = [...racine.querySelectorAll('.n-vide')].find(vis);
  if (!vide) out.v1.push('pas d’état vide v4 (.n-vide)');
  const c = [...racine.querySelectorAll(compteurSel)].filter(vis);
  if (c.length) out.v2.push(`« ${c[0].textContent.trim().slice(0, 40)} »`);
  // Les phrases de l'état vide (ou, à défaut, de tout bloc de texte de l'écran sous la tête).
  const blocs = vide ? [...vide.querySelectorAll('p')] : [...racine.querySelectorAll('div, p')].filter((d) => !d.children.length);
  for (const b of blocs.filter(vis)) {
    const n = b.textContent.trim().split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length;
    if (n > 12) out.v3.push(`${n} mots : « ${b.textContent.trim().slice(0, 50)}… »`);
  }
  return out;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let rouges = 0, juges = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) rouges++; };
  try {
    for (const vue of VUES) {
      const [Ws, th] = vue.split('-'); const W = Number(Ws); const sombre = th !== 'clair';
      for (const [nom, tab, racine, compteur] of ECRANS) {
        if (VOULUS.length && !VOULUS.includes(nom)) continue;
        const o = await P.ouvrir(nav, { W, sombre, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: W < 760 ? 2 : 1,
          contexte: { viewport: { width: W, height: W >= 1400 ? 945 : 844 } },
          ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg);
        await o.pg.waitForSelector(racine, { timeout: 15000 }).catch(() => {});
        await o.pg.waitForTimeout(1500);
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${vue}-${nom}.png`) }).catch(() => {}); }
        const r = await o.pg.evaluate(juger, [racine, compteur]);
        juges++;
        dire(!r.v1.length, `${nom} · ${vue} · V1 état vide v4${r.v1.length ? ' — ' + r.v1.join(' ; ') : ''}`);
        dire(!r.v2.length, `${nom} · ${vue} · V2 aucun compteur à zéro${r.v2.length ? ' — ' + r.v2.join(' ; ') : ''}`);
        dire(!r.v3.length, `${nom} · ${vue} · V3 12 mots au plus${r.v3.length ? ' — ' + r.v3.join(' ; ') : ''}`);
        dire(!o.erreurs.length, `${nom} · ${vue} · V4 aucune erreur de page${o.erreurs.length ? ' — ' + o.erreurs[0] : ''}`);
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges || !juges ? '❌' : '✅'} v4-etats-vides : ${juges} écrans jugés, ${rouges} rouge(s)`);
  process.exit(rouges || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
