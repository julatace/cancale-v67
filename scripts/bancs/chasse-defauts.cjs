process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  CHASSE AUX DÉFAUTS (18 déc., Julien : « un bouton pas beau, des bugs visuels, des incohérences, deux boutons qui font
//  la même chose avec des noms différents ») — les défauts SÛRS corrigés, jugés sur l'app RENDUE : réglage « comme
//  Julien » (_comme-julien.cjs : sa barre, sombre, trois comptes Vinted, données inventées), vrai `dist/`, 390 tactile
//  et 1512 ; `BANC_DIST` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`. Récit : docs/passation/2026-12-18-chasse-defauts.md.
//
//    F1 Favoris PAS LUS (aucune extension) : la phrase du vide « Favoris pas lus », et AUCUN « 0 favori · 0 à écrire » à côté
//       (« rien lu ne vaut pas rien », §5) — avant : les deux à la fois, l'un contredisant l'autre ;
//    V1 (390) le même mot pour le même geste : la rangée d'Aujourd'hui qui OUVRE les ventes à envoyer dit le mot du groupe qu'elle
//       ouvre dans Ventes (« À envoyer »), jamais « À expédier » d'un côté et « À envoyer » de l'autre ;
//    P1 Prix du marché : un montant de 1 000 € ou plus sépare ses milliers comme partout (« 21 634,60 € », jamais « 21634,60 »),
//       sur UNE ligne avec son « € » (jamais « € » seul dessous), sans déborder de la carte ;
//    A1 Connexions de l'extension : le titre (et chaque texte de l'écran) porte l'apostrophe typographique « ’ », comme le reste ;
//    L1 la pilule Vinted ALLUMÉE de la rangée des sites (Ventes, Annonces) : le V se dessine — la boîte de la marque sans fond, et
//       dans sa capture l'encre couvre moins de 85 % de la boîte (le V mesuré : 64 %) ; avant : un rectangle plein « ▮ 30 » (100 %).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
// Échelle 1 (la machine des bancs est partagée) : la même mise en page que l'iPhone, moins de mémoire.
const ouvrir = (nav, W) => { const cx = J.contexte(W); if (cx) cx.deviceScaleFactor = 1; return P.ouvrir(nav, { W, sombre: true, dsf: 1, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: cx }); };
const aller = async (o, tab) => { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg); };
const texte = (o, sel) => o.pg.evaluate((s) => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      // ── F1 Favoris pas lus ──
      { const o = await ouvrir(nav, W); await aller(o, 'favoris');
        await o.pg.waitForFunction(() => /Favoris pas lus/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-fc-compte]'); return { pasLu: /Favoris pas lus/.test(document.body.innerText), compte: c && c.getClientRects().length ? c.innerText.trim() : null }; });
        dire(r.pasLu && !(r.compte && /\b0 favori/.test(r.compte)), `${v} · F1 Favoris pas lus : aucun « 0 favori » à côté (${JSON.stringify(r)})`);
        await cap(o, `${W}-favoris`); await o.ctx.close().catch(() => {}); }
      // ── V1 le même mot : Aujourd'hui ⇒ Ventes (au téléphone : à 1512, Ventes est un tableau, sans titre de groupe) ──
      if (W < 600) { const o = await ouvrir(nav, W); await aller(o, 'journee');
        await o.pg.waitForSelector('[data-v4-info="expedier"]', { timeout: 20000 }).catch(() => {});
        const lib = await texte(o, '[data-v4-info="expedier"]');
        await aller(o, 'ventes');
        await o.pg.waitForFunction(() => /À (envoyer|expédier) ·/.test(document.querySelector('.vrm-main') ? document.querySelector('.vrm-main').innerText : ''), null, { timeout: 20000 }).catch(() => {});
        const grp = await o.pg.evaluate(() => { const m = /(À (?:envoyer|expédier)) ·/.exec((document.querySelector('.vrm-main') || document.body).innerText); return m ? m[1] : null; });
        const mot = lib ? lib.replace(/\s*[\d\s]+$/, '').trim() : null;
        dire(!!mot && !!grp && mot === grp, `${v} · V1 Aujourd'hui « ${mot} » ouvre Ventes « ${grp} » : le même mot`);
        await o.ctx.close().catch(() => {}); }
      // ── P1 Prix du marché ──
      { const o = await ouvrir(nav, W); await aller(o, 'prixmarche');
        await o.pg.waitForSelector('[data-pm-chiffre]', { timeout: 20000 }).catch(() => {});
        const t = await texte(o, '[data-pm-chiffre]');
        const val = await o.pg.evaluate(() => { const c = document.querySelector('[data-pm-valeur]'); return c ? Number(c.getAttribute('data-pm-valeur')) / 100 : null; });
        dire(t != null && val != null && val >= 1000 && !/\d{4}/.test(t) && /\d{1,3}[\s\u00a0\u202f]\d{3}/.test(t), `${v} · P1 Prix du marché : milliers séparés (« ${t} », valeur ${val})`);
        // … et le montant ne se casse pas : « € » jamais seul sur sa ligne, rien ne déborde de la carte.
        const g = await o.pg.evaluate(() => { const c = document.querySelector('[data-pm-chiffre]'); if (!c) return null; const r = document.createRange(); r.selectNodeContents(c); const lignes = new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top))); const carte = c.closest('[data-pm-valeur]'); const rc = c.getBoundingClientRect(), rk = carte ? carte.getBoundingClientRect() : rc;
          const nb = c.querySelector('.n-pm-nb'); const ligneNb = nb ? new Set([...nb.getClientRects()].map((q) => Math.round(q.top))).size : null; return { lignes: lignes.size, ligneNb, deborde: rc.right > rk.right + 1 || c.scrollWidth > c.clientWidth + 1 }; });
        dire(!!g && !g.deborde && (g.ligneNb === 1 || (g.ligneNb == null && g.lignes === 1)), `${v} · P1 le montant et son € sur une ligne, sans déborder (${JSON.stringify(g)})`);
        await cap(o, `${W}-prix-marche`); await o.ctx.close().catch(() => {}); }
      // ── L1 la pilule Vinted allumée ──
      let vusL1 = 0;
      for (const tab of ['ventes', 'annonces']) {
        const o = await ouvrir(nav, W); await aller(o, tab);
        await o.pg.waitForSelector('[data-fsc-site="vinted"][aria-pressed="true"] .vrm-marque-site', { timeout: 20000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const m = document.querySelector('[data-fsc-site="vinted"][aria-pressed="true"] .vrm-marque-site'); if (!m) return null; const b = m.getBoundingClientRect(); return { fond: getComputedStyle(m).backgroundColor, x: b.left, y: b.top, w: b.width, h: b.height }; });
        let encre = null;
        if (r && r.w > 2) {
          const png = await o.pg.screenshot({ clip: { x: r.x - 3, y: r.y, width: r.w + 3, height: r.h } }).catch(() => null);
          if (png) encre = await o.pg.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
            // la référence : le fond de la pilule, 3 px à GAUCHE de la boîte ; l'encre : les pixels de la boîte loin de ce fond
            const o0 = Math.floor(c.height / 2) * c.width * 4; const ref = [d[o0], d[o0 + 1], d[o0 + 2]]; let n = 0, t = 0;
            for (let y = 0; y < c.height; y++) for (let xx = 3; xx < c.width; xx++) { const i = (y * c.width + xx) * 4; t++; if (Math.abs(d[i] - ref[0]) + Math.abs(d[i + 1] - ref[1]) + Math.abs(d[i + 2] - ref[2]) > 120) n++; }
            return t ? Math.round((n / t) * 100) : null; }, 'data:image/png;base64,' + png.toString('base64'));
        }
        if (!r) { console.log(`·  ${v} · L1 ${tab} : aucune pilule Vinted allumée sur cet écran (rien à juger)`); await o.ctx.close().catch(() => {}); continue; }
        vusL1++;
        dire(!!r && /rgba\(0, 0, 0, 0\)|transparent/.test(r.fond) && encre != null && encre < 85, `${v} · L1 ${tab} : la pilule Vinted allumée dessine son V (fond ${r && r.fond}, encre ${encre} %)`);
        await cap(o, `${W}-${tab}-pilule`); await o.ctx.close().catch(() => {});
      }
      dire(vusL1 > 0, `${v} · L1 au moins un écran montre la pilule Vinted allumée (${vusL1})`);
      // ── A1 Connexions de l'extension ──
      { const o = await ouvrir(nav, W); await aller(o, 'connexions');
        await o.pg.waitForFunction(() => /Connexions de l/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const m = document.querySelector('.vrm-main') || document.body; const droites = (m.innerText.match(/\p{L}'\p{L}/gu) || []); return { titre: /Connexions de l’extension/.test(m.innerText), droites }; });
        dire(r.titre && !r.droites.length, `${v} · A1 Connexions : « ’ » partout (${JSON.stringify(r)})`);
        await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ chasse-defauts : ${ko} rouge(s)` : '\n✅ chasse-defauts : tout est vert');
  process.exit(ko ? 1 : 0);
})();
