process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ══════════════════════════════════════════════════════════════════════════════
//  L'ARRIVÉE EN MOUVEMENT DES LIGNES « NOUVEAU » (22 déc. 2026, src/vu/arrivee.js) — l'app RENDUE (vrai `dist/`), données
//  inventées « comme Julien », Achats · Annonces · Ventes, 390 tactile et 1512, sombre et clair, puis mouvement réduit.
//    R1 à l'ouverture, les lignes « Nouveau » visibles arrivent en mouvement (animation `vrm-arrivee` sur leur rangée) ;
//    R2 translate et opacité seulement ; décalage ≤ 120 ms ; au plus 12 rangées animées ; chaque ligne une seule fois ;
//    R3 une seule marque par ligne : chaque rangée teintée porte UNE marque `[data-nouveau]`, aucun autre « Nouveau » ;
//    R4 un seul système : ni la couche ni les mémoires des PR #2342/#2384 (`vrm_nonvus`, `.vrm-arr-*`) ;
//    R5 en direct (le registre change pendant que l'écran est ouvert) : les lignes qui s'allument arrivent, et le MOUVEMENT
//       n'ajoute aucun décalage de mise en page : CLS pendant l'arrivée ≤ celui du même geste en mouvement réduit (où rien ne
//       bouge). Un `translate` ne compte jamais dans le CLS ; ce qui reste vient de l'écran lui-même (une marque insérée, la
//       ligne « N nouveaux »), dit avec ses sources ;
//    R6 mouvement réduit : aucune rangée ne bouge, seule la marque apparaît en fondu.
//  `SHOTS=<dossier>` : les captures (ouverture, pendant l'arrivée en direct, après).
// ══════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
// [onglet, genres, rangées de la liste (attendues avant le geste « en direct » : la liste est chargée, pas un squelette)]
const ECRANS = [['achats', ['achats', 'retraits'], '[data-av-tuile], .n-rp-colis'], ['annonces', ['annonces'], '.n-ad-titre, .n-ar-titre'], ['ventes', ['ventes', 'expedier'], '[data-vn-rang], .n-rangee']];
const SEULS = process.env.SEULS ? process.env.SEULS.split(',') : null;   // SEULS=annonces,ventes : quelques écrans seulement
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

const IL_Y_A = Date.now() - 60 * 86400e3;
const GENRES = ['achats', 'retraits', 'annonces', 'ventes', 'expedier', 'emails', 'messages', 'favoris'];
const registre = (depuis) => ({ v: 1, depuis: Object.fromEntries(GENRES.map((g) => [g, depuis])), vus: {} });
const baseAvec = (r) => { const b = J.base(); b.garderEcritures = true; b.main[0].data.vrm_captes_vus = r; return b; };

// Le journal des arrivées : chaque `Element.animate` d'id `vrm-arrivee` ; et le CLS, compté sur une fenêtre choisie.
const ESPION = () => {
  window.__arr = []; window.__cls = 0;
  const orig = Element.prototype.animate;
  Element.prototype.animate = function (k, o) {
    try {
      if (o && o.id === 'vrm-arrivee') {
        const props = [...new Set((Array.isArray(k) ? k : []).flatMap((x) => Object.keys(x || {})))].filter((p) => p !== 'offset');
        const marque = this.classList && this.classList.contains('vrm-nouveau') ? this : this.querySelector && this.querySelector('[data-nouveau]');
        window.__arr.push({ hote: this.hasAttribute('data-vrm-nouveau'), marque: !!(this.classList && this.classList.contains('vrm-nouveau')), props, delai: Number(o.delay) || 0,
          cle: marque ? marque.getAttribute('data-nouveau') + ':' + marque.getAttribute('data-nouveau-id') : '?' });
      }
    } catch (_) { /* rien */ }
    return orig.call(this, k, o);
  };
  window.__clsSrc = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value;
    for (const s of e.sources || []) { const n = s.node; if (n && n.nodeType === 1) window.__clsSrc.push((n.className && String(n.className).slice(0, 40)) || n.tagName); } } }).observe({ type: 'layout-shift', buffered: false }); } catch (_) { /* rien */ }
};

async function ouvrirSur(nav, W, theme, b, tab, reduit = false) {
  const o = theme === 'sombre' ? await J.ouvrir(P, nav, { W, b })
    : await P.ouvrir(nav, { W, sombre: false, dsf: 2, b, url: '/manifest.webmanifest', ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
  if (reduit) await o.pg.emulateMedia({ reducedMotion: 'reduce' });
  await o.pg.addInitScript(ESPION);
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return o;
}
const journal = (o) => o.pg.evaluate(() => window.__arr || []);
const lignes = (o, genres) => o.pg.evaluate((gs) => {
  const hotes = [...document.querySelectorAll('[data-vrm-nouveau]')];
  const marques = [...document.querySelectorAll('[data-nouveau]')].filter((m) => gs.includes(m.getAttribute('data-nouveau')));
  const parHote = hotes.map((h) => {
    const ms = h.querySelectorAll('[data-nouveau]').length;
    // un autre « Nouveau » écrit dans la rangée, hors de la marque partagée
    const autres = [...h.querySelectorAll('*')].filter((e) => !e.closest('.vrm-nouveau') && e.children.length === 0 && /^\s*nouveau\s*$/i.test(e.textContent || '')).length;
    return { ms, autres };
  });
  let second = [];
  try { second = Object.keys(localStorage).filter((k) => /vrm_nonvus|vrm_arrivees_(vu|onglets|kops|listes)$/.test(k)); } catch (_) { /* rien */ }
  return { n: marques.length, hotes: hotes.length, parHote, second, couche: document.querySelectorAll('.vrm-arr-couche, .vrm-arr-n, .vrm-nouveau-voile, .vrm-nouveau-tag').length };
}, genres);

function juger(v, arr, { reduit = false, attendu = true } = {}) {
  const hotes = arr.filter((a) => a.hote), marques = arr.filter((a) => a.marque);
  if (attendu) dire(reduit ? marques.length > 0 : hotes.length > 0, `${v} · R1 des lignes « Nouveau » arrivent (${hotes.length} rangée(s), ${marques.length} marque(s))`);
  dire(arr.every((a) => a.props.every((p) => p === 'translate' || p === 'opacity')), `${v} · R2 translate et opacité seulement : ${JSON.stringify([...new Set(arr.flatMap((a) => a.props))])}`);
  dire(hotes.every((a) => a.delai <= 120), `${v} · R2 décalage ≤ 120 ms (max ${Math.max(0, ...hotes.map((a) => a.delai))})`);
  dire(hotes.length <= 12, `${v} · R2 au plus 12 rangées animées (${hotes.length})`);
  const cles = hotes.map((a) => a.cle);
  dire(new Set(cles).size === cles.length, `${v} · R2 chaque ligne n'arrive qu'une fois`);
  if (reduit) dire(hotes.length === 0 && marques.every((a) => !a.props.includes('translate')), `${v} · R6 mouvement réduit : aucune rangée ne bouge, la marque en fondu (${marques.length})`);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) for (const [tab, genres, rangees] of ECRANS.filter(([t]) => !SEULS || SEULS.includes(t))) {
      const v = `${W} ${theme} · ${tab}`;
      // ── à l'ouverture ──
      {
        const o = await ouvrirSur(nav, W, theme, baseAvec(registre(IL_Y_A)), tab);
        await o.pg.waitForSelector(genres.map((g) => `[data-nouveau="${g}"]`).join(','), { timeout: 20000 }).catch(() => {});
        await o.pg.waitForTimeout(500);
        await cap(o, `arrivees-${tab}-${W}-${theme}-ouverture`);
        const l = await lignes(o, genres);
        dire(l.n > 0, `${v} · R0 des lignes portent « Nouveau » (${l.n})`);
        juger(v + ' · ouverture', await journal(o));
        dire(l.parHote.every((h) => h.ms === 1 && h.autres === 0), `${v} · R3 une seule marque par ligne (${l.hotes} rangées : ${JSON.stringify(l.parHote.filter((h) => h.ms !== 1 || h.autres).slice(0, 3))})`);
        dire(l.second.length === 0 && l.couche === 0, `${v} · R4 un seul système (mémoires ${JSON.stringify(l.second)}, couche ${l.couche})`);
        if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
      // ── en direct (sombre seulement) : rien de neuf à l'ouverture, puis le registre change ──
      if (theme !== 'sombre') continue;
      const clsPar = {};
      for (const reduit of [false, true]) {
        const vv = `${v}${reduit ? ' · réduit' : ''} · direct`;
        const o = await ouvrirSur(nav, W, theme, baseAvec(registre(Date.now() + 3600e3)), tab, reduit);
        await P.pret(o.pg);
        await o.pg.waitForSelector(rangees, { timeout: 30000 }).catch(() => {});
        await o.pg.waitForTimeout(1500);
        const avant = await journal(o);
        dire(avant.length === 0, `${vv} · rien n'arrive avant que le registre change (${avant.length})`);
        await o.pg.evaluate((r) => {
          window.__arr = []; window.__cls = 0;
          localStorage.setItem('vrm_captes_vus', JSON.stringify(r));
          window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_captes_vus', distant: true } }));
        }, registre(IL_Y_A));
        await o.pg.waitForTimeout(110);
        if (!reduit) await cap(o, `arrivees-${tab}-${W}-direct-pendant`);
        await o.pg.waitForTimeout(700);
        const arr = await journal(o);
        const { cls, src } = await o.pg.evaluate(() => ({ cls: window.__cls, src: [...new Set(window.__clsSrc || [])].slice(0, 4) }));
        clsPar[reduit ? 'reduit' : 'normal'] = cls;
        juger(vv, arr, { reduit });
        console.log(`   ${vv} · CLS pendant l'arrivée ${cls.toFixed(4)}${src.length ? ' (sources : ' + src.join(', ') + ')' : ''}`);
        if (reduit) dire(clsPar.normal <= cls + 0.001, `${v} · R5 le mouvement n'ajoute aucun décalage (CLS ${clsPar.normal.toFixed(4)} ≤ réduit ${cls.toFixed(4)})`);
        if (!reduit) await cap(o, `arrivees-${tab}-${W}-direct-apres`);
        if (o.erreurs.length) dire(false, `${vv} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `❌ arrivees-vu : ${ko} rouge(s)` : '✅ arrivees-vu : tout est vert');
  process.exit(ko ? 1 : 0);
})();
