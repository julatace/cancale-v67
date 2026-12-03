// Le DESIGN de l'app (data-design="v2"), pas le DOM d'échafaudage d'avant le 17 nov. (src/designV2/reglage.js).
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA BARRE DES SITES D'AUJOURD'HUI (3 déc. 2026, Julien : « la pastille ça doit être beau ») — src/aujourdhui/BarreSites.jsx,
//  règle src/aujourdhui/sitesEtat.js. Chaque état est SERVI dans la forme réelle : les lignes sortent de `lignesFraicheur`
//  (src/fraicheurComptes.js) sur des comptes inventés de la forme que lit la coque ({ plateforme, id, nom, lu, … }), puis la
//  fraîcheur publiée ({ etat, comptes: { lignes, passu } }) est posée AVANT le chargement (`__vrmBancFraicheur`).
//    S1 l'ordre est fixe (Vinted · Leboncoin · Vestiaire · eBay) et chaque pilule porte l'état attendu (data-site-etat)
//    S2 frais : « 5 min », point plein ; ancien : âge en GRAS ; pas connecté : point creux ; pas su : « — » ; en cours : respire
//    S3 un site sans compte est caché ; aucun compte nulle part ⇒ les quatre « pas connecté » (aucun = 1) ; hors ligne ⇒ rien
//    S4 chaque pilule fait ≥ 44 px de haut, rien ne déborde de l'écran (390 : 2 × 2)
//    S5 AUCUNE couleur : point, mot et monogramme sont neutres (saturation < 0,2 — ni vert, ni orange, ni bleu, ni rouge)
//    S6 la garde `bords-propres` (texte dans sa pilule, rembourrage, aucun chevauchement) ne trouve rien dans la barre
//    S7 toucher « ancien » ouvre le site à relire (la page de `PAGE_RELIRE`)
//  « Un banc ne meurt pas, il rapporte. » Captures : SHOTS (défaut : tmp/banc-sites-barre).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const { mesurer } = require('./bords-propres.cjs');
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-sites-barre');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };

(async () => {
  const { lignesFraicheur } = await import(path.join(__dirname, '..', '..', 'src', 'fraicheurComptes.js'));
  // Fabriquées au moment d'ouvrir chaque vue (l'âge affiché est celui de CE moment : « 5 min » reste « 5 min »).
  const scenarios = (M) => { const L = (comptes) => lignesFraicheur(comptes, { maintenant: M }); return {
    melange: { f: { etat: 'retard', retards: [], passu: [], comptes: { passu: ['eBay'], lignes: L([
      { plateforme: 'vinted', id: '901', nom: 'vendeur_a', lu: M - 5 * 60e3 },
      { plateforme: 'vinted', id: '902', nom: 'vendeur_b', lu: M - 2 * 60e3 },
      { plateforme: 'leboncoin', id: 'lb1', nom: 'Boutique LB', lu: M - 50 * 3600e3 },
      { plateforme: 'vestiaire', id: 'vc1', nom: 'vc_shop', lu: null },
      { plateforme: 'ebay', id: 'eb1', ref: 'eb1', nom: 'ebay_shop', lu: M - 3600e3 }]) } },
      attendu: 'vinted:frais,leboncoin:ancien,vestiaire:pas-connecte,ebay:passu', mots: { vinted: '5 min', leboncoin: '2 j', vestiaire: 'pas connecté', ebay: '—' } },
    encours: { f: { etat: 'encours', retards: [], passu: [] }, attendu: 'vinted:encours,leboncoin:encours,vestiaire:encours,ebay:encours' },
    aucun: { f: { etat: 'cache', raison: 'rien', retards: [], passu: [], comptes: { lignes: [], passu: [] } }, attendu: 'vinted:pas-connecte,leboncoin:pas-connecte,vestiaire:pas-connecte,ebay:pas-connecte', aucun: true },
    partiel: { f: { etat: 'a-jour', retards: [], passu: [], comptes: { passu: [], lignes: L([
      { plateforme: 'vinted', id: '901', nom: 'vendeur_a', lu: M - 3 * 3600e3 },
      { plateforme: 'ebay', id: 'eb1', ref: 'eb1', nom: 'ebay_shop', lu: M - 20 * 60e3 }]) } },
      attendu: 'vinted:frais,ebay:frais', mots: { vinted: '3 h', ebay: '20 min' } },
    horsligne: { f: { etat: 'cache', raison: 'hors-ligne', retards: [], passu: [] }, attendu: null },
  }; };
  const SC = scenarios(Date.now());
  const VUES = { melange: ['390-sombre', '390-clair', '1512-sombre', '1512-clair'], aucun: ['390-sombre', '1512-clair'], encours: ['390-sombre'], partiel: ['390-sombre'], horsligne: ['390-sombre'] };
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const nom of Object.keys(SC)) for (const v of VUES[nom]) {
      const [W, th] = v.split('-');
      console.log(`\n── ${nom} · ${v}`);
      const { ctx, pg } = await ouvrir(nav, { W: Number(W), sombre: th === 'sombre', b: base(), url: '/?tab=journee' });
      const sc = scenarios(Date.now())[nom];
      await pg.addInitScript((f) => { window.__vrmBancFraicheur = f; }, sc.f);
      const ouverts = []; await pg.exposeFunction('__bancOuvert', (u) => { ouverts.push(u); }).catch(() => {});
      await pg.addInitScript(() => { window.open = (u) => { try { window.__bancOuvert(String(u)); } catch (_) {} return null; }; });
      await pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await pg.waitForSelector('.sj-journee .sj-affiche', { timeout: 60000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      const r = await pg.evaluate(() => {
        const bar = document.querySelector('.vrm-main .n-sites'); if (!bar) return { absent: true };
        bar.scrollIntoView({ block: 'center' });
        const sat = (c) => { const m = String(c).match(/[\d.]+/g) || []; const [r, g, b] = m.slice(0, 3).map(Number); if (m.length < 3) return 0; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
        const W = document.documentElement.clientWidth;
        return { absent: false, barre: bar.getAttribute('data-sites-barre'), pills: [...bar.querySelectorAll('.n-site')].map((b) => { const q = b.getBoundingClientRect(), mot = b.querySelector('.n-site-mot'), pt = b.querySelector('.n-site-point'), mono = b.querySelector('.n-site-mono');
          const cp = getComputedStyle(pt), cm = getComputedStyle(mot);
          return { site: b.dataset.site, etat: b.dataset.siteEtat, aucun: b.dataset.siteAucun || '', mot: mot.textContent, h: Math.round(q.height), l: Math.round(q.left), r: Math.round(q.right), W,
            gras: Number(cm.fontWeight), creux: cp.backgroundColor.replace(/\s/g, '').endsWith(',0)') || cp.backgroundColor === 'transparent', anim: cp.animationName,
            sats: [sat(cp.backgroundColor), sat(cm.color), sat(getComputedStyle(mono).color), sat(cp.boxShadow)].map((x) => Math.round(x * 100) / 100), aria: b.getAttribute('aria-label') }; }) };
      });
      if (sc.attendu === null) { dit(r.absent, `S3 ${nom} ${v} : hors ligne, la barre se tait`, r); await ctx.close(); continue; }
      if (!dit(!r.absent, `S1 ${nom} ${v} : la barre est là`, r)) { await pg.screenshot({ path: path.join(SHOTS, `${nom}-${v}.png`) }); await ctx.close(); continue; }
      const vu = r.pills.map((p) => p.site + ':' + p.etat).join(',');
      dit(vu === sc.attendu, `S1 ${nom} ${v} : ordre et états ${sc.attendu}`, vu);
      if (sc.mots) dit(r.pills.every((p) => !sc.mots[p.site] || p.mot === sc.mots[p.site]), `S2 ${nom} ${v} : les mots (${Object.values(sc.mots).join(' · ')})`, r.pills.map((p) => p.site + '=' + p.mot));
      for (const p of r.pills) {
        if (p.etat === 'ancien') dit(p.gras >= 700, `S2 ${nom} ${v} : ${p.site} ancien en gras`, p.gras);
        if (p.etat === 'frais') dit(!p.creux && p.gras < 700, `S2 ${nom} ${v} : ${p.site} frais, point plein, mot normal`, p);
        if (p.etat === 'pas-connecte' || p.etat === 'passu') dit(p.creux, `S2 ${nom} ${v} : ${p.site} ${p.etat}, point creux`, p);
        if (p.etat === 'encours') dit(p.anim && p.anim !== 'none', `S2 ${nom} ${v} : ${p.site} en cours, le point respire`, p.anim);
      }
      if (sc.aucun) dit(r.pills.every((p) => p.aucun === '1'), `S3 ${nom} ${v} : aucun compte ⇒ « brancher » sur les quatre`, r.pills.map((p) => p.aucun));
      if (nom === 'partiel') dit(!r.pills.some((p) => p.site === 'leboncoin' || p.site === 'vestiaire'), `S3 ${nom} ${v} : les sites sans compte sont cachés`, vu);
      dit(r.pills.every((p) => p.h >= 44), `S4 ${nom} ${v} : chaque pilule ≥ 44 px`, r.pills.map((p) => p.h));
      dit(r.pills.every((p) => p.l >= 0 && p.r <= p.W), `S4 ${nom} ${v} : rien ne sort de l'écran`, r.pills.map((p) => [p.l, p.r, p.W]));
      dit(r.pills.every((p) => p.sats.every((x) => x < 0.2)), `S5 ${nom} ${v} : aucune couleur (point, mot, monogramme)`, r.pills.map((p) => p.site + ':' + p.sats.join('/')));
      const g = await pg.evaluate(mesurer);
      const dansBarre = [...g.b1, ...g.b2].filter((x) => /n-site/.test(JSON.stringify(x)));
      dit(!dansBarre.length, `S6 ${nom} ${v} : garde bords-propres, rien dans la barre`, dansBarre);
      if (nom === 'melange' && v === '390-sombre') {
        await pg.click('.n-site[data-site="leboncoin"]').catch(() => {});
        await pg.waitForTimeout(400);
        dit(ouverts.some((u) => /leboncoin\.fr\/compte\/part\/mes-annonces/.test(u)), `S7 ${nom} ${v} : toucher Leboncoin (ancien) ouvre « Mes annonces »`, ouverts);
      }
      const bar = await pg.$('.vrm-main .n-sites');
      if (bar) await bar.screenshot({ path: path.join(SHOTS, `${nom}-${v}-barre.png`) }).catch(() => {});
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-${v}.png`) }).catch(() => {});
      await ctx.close();
    }
  } catch (x) { dit(false, 'le banc a rencontré une erreur', String(x && x.stack || x)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
