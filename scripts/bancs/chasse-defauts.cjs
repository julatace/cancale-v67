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
//    V1 le même mot pour le même geste : la rangée d'Aujourd'hui qui OUVRE les ventes à envoyer dit le mot du groupe qu'elle
//       ouvre dans Ventes (« À envoyer »), jamais « À expédier » d'un côté et « À envoyer » de l'autre ;
//    P1 Prix du marché : un montant de 1 000 € ou plus sépare ses milliers comme partout (« 21 634,60 € », jamais « 21634,60 ») ;
//    A1 Connexions de l'extension : le titre (et chaque texte de l'écran) porte l'apostrophe typographique « ’ », comme le reste.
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
      // ── V1 le même mot : Aujourd'hui ⇒ Ventes ──
      { const o = await ouvrir(nav, W); await aller(o, 'journee');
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
        await cap(o, `${W}-prix-marche`); await o.ctx.close().catch(() => {}); }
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
