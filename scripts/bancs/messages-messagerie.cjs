// ════════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES À L'ORDINATEUR = UNE MESSAGERIE » (5 déc., Julien, photo de Messages à l'ordinateur : « Regarde comment
//  c'est mal agencé, je veux que ce soit beaucoup mieux, beaucoup plus beau… là c'est vraiment pas ouf »)
//  Vrai `dist/`, base de lisible-partout (`baseFiches`), 1512 et 1280, sombre et clair :
//   M1 la liste n'est PAS une carte dans la carte : la colonne liste n'a ni fond propre, ni coin arrondi, ni ombre ;
//      elle fait 380–420 px et commence au bord gauche de la messagerie ;
//   M2 les rangées n'ont ni bord ni coin ni fond propre (sauf la choisie) et se suivent sans espace (filets fins) ;
//   M3 la conversation partage la même surface (aucune seconde carte arrondie autour) ;
//   M4 chaque rangée a une ligne d'aperçu non vide (dernier message, offre, article, ou « pas encore lu ») ;
//   M5 la messagerie tient dans l'écran (son bas ≤ la hauteur de la fenêtre).
//  Au téléphone (390), rien de cela ne change (rangées en cartes) : vérifié à part (M6).
//  Rapporte, ne meurt pas ; code de sortie 1 au premier rouge.   node scripts/bancs/messages-messagerie.cjs  (BANC_DIST=…)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseFiches } = require('./ecrans-verre-2.cjs');
let ko = 0;
const dit = (ok, m, d = '') => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, th] of [[1512, 'sombre'], [1512, 'clair'], [1280, 'sombre'], [390, 'sombre']]) {
      const o = await P.ouvrir(nav, { W: W < 600 ? 390 : 1512, sombre: th === 'sombre', b: baseFiches(), url: '/manifest.webmanifest', api: B.apiVolume });
      if (W === 1280) await o.pg.setViewportSize({ width: 1280, height: 800 });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
      await o.pg.waitForSelector('[data-fils-tous] [data-fil]', { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      const r = await o.pg.evaluate(() => {
        const ws = document.querySelector('[data-fils-tous] > .vrm-message-workspace');
        const col = ws && ws.querySelector('.vrm-inbox-column');
        const chat = ws && ws.querySelector('.vrm-chat-column');
        const s = (e) => (e ? getComputedStyle(e) : null);
        const vide = (c) => !c || /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor);
        const rangs = [...document.querySelectorAll('[data-fils-tous] .vg-ms-liste > .vg-fil')].filter((b) => b.getClientRects().length).slice(0, 8);
        const R = rangs.map((b) => { const c = getComputedStyle(b); return { r: parseFloat(c.borderTopLeftRadius) || 0, bd: parseFloat(c.borderTopWidth) || 0, choisi: b.classList.contains('is-current'), fond: vide(c), y: b.getBoundingClientRect().top, h: b.getBoundingClientRect().height, ap: ((b.querySelector('.vg-fil-apercu') || {}).textContent || '').trim().length }; });
        const ecarts = R.slice(1).map((x, i) => Math.round(x.y - (R[i].y + R[i].h)));
        const cs = s(col), ch = s(chat);
        return { ws: !!ws, colW: col ? Math.round(col.getBoundingClientRect().width) : 0, colG: col && ws ? Math.round(col.getBoundingClientRect().left - ws.getBoundingClientRect().left) : 99,
          colFond: vide(cs), colR: cs ? parseFloat(cs.borderTopLeftRadius) || 0 : 99, colOmbre: cs ? cs.boxShadow : '',
          chatR: ch ? parseFloat(ch.borderTopLeftRadius) || 0 : 99, chatOmbre: ch ? ch.boxShadow : '',
          R, ecarts, bas: ws ? Math.round(ws.getBoundingClientRect().bottom) : 9999, H: innerHeight };
      });
      const T = `${W} · ${th}`;
      if (W < 600) {
        dit(r.R.length > 0 && r.R.every((x) => x.r >= 8), `M6 ${T} · au téléphone, les rangées restent des cartes (inchangé)`, JSON.stringify(r.R.map((x) => x.r)));
      } else {
        dit(r.ws && r.colFond && r.colR === 0 && (r.colOmbre === 'none' || !r.colOmbre) && r.colW >= 380 && r.colW <= 420 && r.colG <= 1, `M1 ${T} · la liste n'est pas une carte (sans fond, coin ni ombre ; ${r.colW} px, au bord)`, JSON.stringify({ colFond: r.colFond, colR: r.colR, colOmbre: r.colOmbre, colW: r.colW, colG: r.colG }));
        dit(r.R.length >= 4 && r.R.every((x) => x.r === 0 && x.bd === 0 && (x.fond || x.choisi)) && r.ecarts.every((e) => Math.abs(e) <= 1), `M2 ${T} · rangées sans bord ni coin ni fond, sans espace entre elles`, JSON.stringify({ r: r.R.map((x) => x.r), bd: r.R.map((x) => x.bd), ecarts: r.ecarts }));
        dit(r.chatR === 0 && (r.chatOmbre === 'none' || !r.chatOmbre), `M3 ${T} · la conversation partage la surface (aucune seconde carte)`, JSON.stringify({ r: r.chatR, ombre: r.chatOmbre }));
        dit(r.R.length > 0 && r.R.every((x) => x.ap > 0), `M4 ${T} · chaque rangée a sa ligne d'aperçu`, JSON.stringify(r.R.map((x) => x.ap)));
        dit(r.bas <= r.H, `M5 ${T} · la messagerie tient dans l'écran`, `${r.bas} / ${r.H}`);
      }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} messages-messagerie : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
