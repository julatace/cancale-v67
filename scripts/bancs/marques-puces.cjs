// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA MARQUE DE CHAQUE SITE SE VOIT, CHOISIE OU NON » (17 déc., places-fixes)
//
//  Julien (17 déc., vidéo iPhone) : « pour les icônes, pour les comptes, c'est pas beau » — la pilule d'un site CHOISI peignait un
//  RECTANGLE NOIR à la place du logo (sombre) ; l'audit visuel du même jour a vu le cas inverse, un BLOC BLANC (clair). Même cause :
//  un `background: currentColor !important` de la couche vrm-v3 (src/natif/visuel/inventaire.css) sur une marque devenue SVG en ligne.
//
//  Base INVENTÉE à quatre sites (Vinted, Leboncoin, Vestiaire, eBay), garde réseau. Pour chaque écran à pilules de sites (Ventes,
//  Annonces), en SOMBRE et en CLAIR, à 390 et 1512 px, et pour CHAQUE marque des quatre :
//    M1 · non choisie (rien touché) puis choisie (Vinted + Leboncoin + Vestiaire touchées, puis eBay seule) ;
//    M2 · la marque n'a aucun fond peint (couleur de fond transparente, aucune image ni masque de fond) ;
//    M3 · ses PIXELS (capture de sa boîte) portent un dessin : contraste entre l'encre et le fond de la boîte ≥ 2,5:1, et l'encre ne
//         couvre jamais plus de 80 % de la boîte (un bloc plein, noir ou blanc, ne passe pas ; un logo invisible non plus).
//
//    node scripts/bancs/marques-puces.cjs   (BANC_DIST=<dist> · LARGEURS=390,1512 · THEMES=sombre,clair · SHOTS=<dossier>)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');

const SITES = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
function base() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  b.main[0].data.vrm_plateformes_affichees = { sites: SITES.slice(), at: new Date().toISOString() };
  return b;
}
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const THEMES = (process.env.THEMES || 'sombre,clair').split(',');
const ECRANS = (process.env.ECRANS || 'ventes,annonces').split(',');
const SHOTS = process.env.SHOTS || '';

// Contraste et couverture d'encre, calculés DANS la page sur la capture PNG de la boîte de la marque.
async function pixels(pg, png) {
  return pg.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = [];
    for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
    // le fond de la boîte = la luminance des 4 coins (la marque est centrée dans sa boîte, ses coins sont du fond)
    const w = c.width, h = c.height, coins = [L[0], L[w - 1], L[(h - 1) * w], L[h * w - 1]].sort((a, b) => a - b);
    const fond = (coins[1] + coins[2]) / 2;
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    let encre = 0, max = 1;
    for (const l of L) { const r = ratio(l, fond); if (r > max) max = r; if (r >= 1.6) encre++; }
    return { contraste: max, couverture: encre / L.length, coinsEgaux: ratio(coins[0], coins[3]) < 1.15 };
  }, png.toString('base64'));
}

async function juger(pg, etiquette, fautes, lignes) {
  const marques = await pg.$$('[data-fp-site] [data-marque-site]');
  for (const h of marques) {
    const info = await h.evaluate((m) => {
      const p = m.closest('[data-fp-site]'); const cs = getComputedStyle(m);
      return { site: p.getAttribute('data-fp-site'), choisi: p.getAttribute('aria-pressed') === 'true', bg: cs.backgroundColor, img: cs.backgroundImage, masque: cs.maskImage || cs.webkitMaskImage || 'none', forme: m.getAttribute('data-ms-forme') || '', visible: !!(m.getBoundingClientRect().width && m.getBoundingClientRect().height) };
    });
    if (!info.visible || !SITES.includes(info.site)) continue;
    const ou = `${etiquette} · ${info.site} ${info.choisi ? 'choisie' : 'non choisie'}`;
    const transparent = /rgba\(\d+, \d+, \d+, 0\)|transparent/.test(info.bg);
    if (info.forme !== 'tuile' && (!transparent || info.img !== 'none' || (info.masque && info.masque !== 'none'))) fautes.push(`M2 ${ou} : fond peint (${info.bg}, image ${info.img}, masque ${info.masque})`);
    const png = await h.screenshot();
    const px = await pixels(pg, png);
    lignes.push(`${ou} : contraste ${px.contraste.toFixed(1)}:1, encre ${(px.couverture * 100).toFixed(0)} %`);
    if (px.contraste < 2.5) fautes.push(`M3 ${ou} : dessin invisible (contraste ${px.contraste.toFixed(2)}:1 dans sa boîte)`);
    if (px.couverture > 0.8) fautes.push(`M3 ${ou} : bloc plein (encre sur ${(px.couverture * 100).toFixed(0)} % de la boîte)`);
  }
  return marques.length;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = [], lignes = [];
  const vus = new Set();
  for (const ecran of ECRANS) for (const W of LARGEURS) for (const theme of THEMES) {
    const o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '/?tab=' + ecran, api: B.apiVolume, ls: { vrm_design_v2: '1' } });
    try {
      await P.pret(o.pg); await o.pg.waitForTimeout(2600);
      const et = `${ecran} ${W} ${theme}`;
      const clic = async (s) => { const el = await o.pg.$(`[data-fp-site="${s}"]`); if (el) { await el.click(); await o.pg.waitForTimeout(450); } return !!el; };
      const n0 = await juger(o.pg, et + ' (rien touché)', fautes, lignes);
      if (!n0) { fautes.push(`${et} : aucune marque dans les pilules de sites (écran pas monté ?)`); continue; }
      for (const s of ['vinted', 'leboncoin', 'vestiaire']) await clic(s);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `marques-${ecran}-${W}-${theme}-trois.png`) });
      await juger(o.pg, et + ' (trois choisies)', fautes, lignes);
      for (const s of ['vinted', 'leboncoin', 'vestiaire']) await clic(s);
      await clic('ebay');
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `marques-${ecran}-${W}-${theme}-ebay.png`) });
      await juger(o.pg, et + ' (eBay choisie)', fautes, lignes);
    } catch (e) { fautes.push(`${ecran} ${W} ${theme} : ${String(e && e.message || e).slice(0, 160)}`); }
    finally { await o.ctx.close(); }
  }
  // M1 · chaque marque vue choisie ET non choisie, dans chaque thème
  for (const l of lignes) { const m = /^(\S+) \d+ (\S+) .*? · (\S+) (choisie|non choisie) :/.exec(l); if (m) vus.add(`${m[2]}|${m[3]}|${m[4]}`); }
  for (const t of THEMES) for (const s of SITES) for (const c of ['choisie', 'non choisie']) if (!vus.has(`${t}|${s}|${c}`)) fautes.push(`M1 ${s} ${c} jamais vue en ${t}`);
  if (process.env.DETAIL) for (const l of lignes) console.log('   ' + l);
  for (const f of fautes) console.log('❌ ' + f);
  console.log(`${fautes.length ? '❌' : '✅'} marques-puces : ${lignes.length} marques jugées, ${fautes.length} défaut(s)`);
  await nav.close(); P.srv.close(); process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
