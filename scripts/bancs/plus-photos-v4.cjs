// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE + ET LES PHOTOS EN v4 » (10 déc., lot v4-suite-plus-photos)
//  Julien : « Fais un meilleur design pour le plus, quand on ajoute des photos par exemple. »
//
//    node scripts/bancs/plus-photos-v4.cjs     (BANC_DIST=<dist> · VUES=390-sombre,390-clair,1512-sombre)
//
//  Vrai `dist/`, base INVENTÉE (design-passe), photos INVENTÉES fabriquées ici (aucune photo réelle). On juge des repères data-*
//  et la géométrie, jamais un libellé :
//    P1 · la feuille du « + » : les six gestes (photos, galerie, publier, scanner, relier, en attente), UN seul plein (le geste
//         Photos), chaque cible ≥ 44 × 44, la liste et le haut à la gouttière de 22 (téléphone) ;
//    P2 · l'atelier vide dit quoi faire (`data-atv-vide` avec un texte) ; la grande photo garde SA taille quand la 1re photo arrive ;
//    P3 · une photo illisible : « pas lue » À SA PLACE dans la bande (`data-atv-etat="erreur"`) et « Réessayer » sur la grande ;
//         le toucher la relance (elle repasse en préparation ou ratée, jamais perdue) ;
//    P4 · « Reprendre » remplace la photo montrée À SON RANG (le nombre ne change pas, la couverture reste la 1re place) ;
//    P5 · « Retirer » sur la grande retire la photo montrée (2 ⇒ 1) ;
//    P6 · aucune erreur de page.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), zlib = require('zlib');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre').split(',').filter(Boolean);
let ko = 0, ok = 0;
const dit = (bon, quoi, det = '') => { if (bon) ok++; else ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };

// Des photos INVENTÉES : un PNG uni par couleur (aucune image réelle), et un fichier .jpg illisible.
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xFFFFFFFF; for (const v of b) x = t[(x ^ v) & 0xFF] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; };
const bloc = (typ, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(typ), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const png = (r, g, b, n = 320) => {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(n, 0); ih.writeUInt32BE(n, 4); ih[8] = 8; ih[9] = 2;
  const ligne = Buffer.concat([Buffer.from([0]), Buffer.alloc(n * 3).fill(Buffer.from([r, g, b]))]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(Buffer.concat(Array(n).fill(ligne)))), bloc('IEND', Buffer.alloc(0))]);
};
const DOS = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-plus-photos-'));
const photo = (i) => { const f = path.join(DOS, `p${i}.png`); fs.writeFileSync(f, png((i * 70) % 255, 120, 200 - i * 30)); return f; };
const illisible = path.join(DOS, 'abime.jpg'); fs.writeFileSync(illisible, Buffer.from('pas une image'));

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const vue of VUES) {
    const [w, th] = vue.split('-'); const W = Number(w), tel = W < 600;
    console.log(`\n▶ ${vue}`);
    const ouvrir = async () => { const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: P.base(), url: '/?tab=journee' }); await P.pret(o.pg); await o.pg.waitForTimeout(1200); return o; };
    // P1
    let o = await ouvrir();
    await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm:nouveau')));
    await o.pg.waitForSelector('[data-nv-feuille]', { timeout: 6000 }).catch(() => {});
    await o.pg.waitForTimeout(700);
    const f = await o.pg.evaluate((tel) => {
      const x = document.querySelector('[data-nv-feuille]'); if (!x) return null;
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
      const actions = [...x.querySelectorAll('[data-nv-action]')].filter(vis).map((e) => e.getAttribute('data-nv-action'));
      const lum = (c) => { const m = String(c).match(/[\d.]+/g) || []; const [r, g, b, a] = m.map(Number); if (a === 0) return null; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
      const fond = lum(getComputedStyle(x.closest('[role="dialog"]') || x).backgroundColor);
      // un « plein » : un grand geste dont le fond tranche sur la feuille (≥ 0,6 d'écart de luminance : le blanc la nuit, le noir le jour)
      const pleins = [...x.querySelectorAll('button, label')].filter(vis).filter((e) => { const l = lum(getComputedStyle(e).backgroundColor); return l != null && fond != null && Math.abs(l - fond) >= 0.6 && e.getBoundingClientRect().width > 120; }).map((e) => e.getAttribute('data-nv-action') || e.className);
      const petits = [...x.querySelectorAll('button, label, [role="button"]')].filter(vis).map((e) => e.getBoundingClientRect()).filter((r) => r.width < 43.5 || r.height < 43.5).map((r) => `${Math.round(r.width)}x${Math.round(r.height)}`);
      const haut = x.querySelector('.nv-v4-plein'), liste = x.querySelector('.nv-v4-liste .n-groupe-carte, .nv-v4-liste');
      const g = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right)]; };
      return { actions, pleins, petits, haut: g(haut), liste: g(liste), tel, fond };
    }, tel);
    dit(!!f, `${vue} P1 la feuille du « + » s'ouvre`);
    if (f) {
      for (const a of ['photos', 'galerie', 'publier', 'scanner', 'relier', 'en-attente']) dit(f.actions.includes(a), `${vue} P1 le geste « ${a} » est là`, JSON.stringify(f.actions));
      dit(f.pleins.length === 1 && f.pleins[0] === 'photos', `${vue} P1 UN seul plein, le geste Photos`, JSON.stringify(f.pleins));
      dit(!f.petits.length, `${vue} P1 chaque cible ≥ 44 × 44`, f.petits.join(' '));
      if (tel) dit(f.haut && f.liste && f.haut[0] === 22 && f.haut[1] === 22 && f.liste[0] === 22 && f.liste[1] === 22, `${vue} P1 le haut et la liste à la gouttière de 22`, JSON.stringify({ haut: f.haut, liste: f.liste }));
    }
    await o.ctx.close();
    // P2 – P5 : l'atelier
    o = await ouvrir();
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:atelier-vente', { detail: {} })));
    await o.pg.waitForSelector('[data-atv-grande]', { timeout: 8000 }).catch(() => {});
    await o.pg.waitForTimeout(600);
    const rect = () => o.pg.evaluate(() => { const g = document.querySelector('[data-atv-grande]'); if (!g) return null; const r = g.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)].join(','); });
    const vide = await o.pg.evaluate(() => { const v = document.querySelector('[data-atv-vide]'); return v ? (v.innerText || '').trim().length : -1; });
    const avant = await rect();
    if (tel) dit(vide > 10, `${vue} P2 l'atelier vide dit quoi faire`, String(vide));
    const ajout = o.pg.locator('input[type="file"][multiple]').first();
    await ajout.setInputFiles([photo(1)]).catch(() => {});
    await o.pg.waitForSelector('[data-atv-photo]', { timeout: 8000 }).catch(() => {});
    await o.pg.waitForTimeout(1500);
    if (tel) dit(avant && avant === await rect(), `${vue} P2 la grande photo garde sa taille quand la 1re photo arrive`, `${avant} → ${await rect()}`);
    // P3 : une photo illisible
    await o.pg.locator('[data-atv-plus]').first().click().catch(() => {});
    await o.pg.waitForTimeout(500);
    const imp = o.pg.locator('[data-atv-imp="galerie"] input[type="file"]').first();
    await imp.setInputFiles([illisible]).catch((e) => dit(false, `${vue} P3 ajout d'un fichier illisible`, String(e.message).split('\n')[0]));
    const rate = await o.pg.waitForSelector('[data-atv-etat="erreur"]', { timeout: 8000 }).then(() => true).catch(() => false);
    dit(rate, `${vue} P3 la photo illisible dit « pas lue » à sa place dans la bande`);
    const n2 = await o.pg.evaluate(() => document.querySelectorAll('[data-atv-photo]').length);
    dit(n2 === 2, `${vue} P3 elle reste dans la bande (rien n'est perdu)`, String(n2));
    if (rate) {
      await o.pg.locator('[data-atv-photo]').nth(1).click().catch(() => {});
      await o.pg.waitForTimeout(400);
      const relance = await o.pg.evaluate(() => { const b = document.querySelectorAll('[data-atv-photo]')[1]; return b ? b.getAttribute('data-etat') : null; });
      dit(relance === 'file' || relance === 'erreur', `${vue} P3 la toucher la relance (en préparation, ou ratée de nouveau)`, String(relance));
      await o.pg.waitForSelector('[data-atv-reessayer]', { timeout: 8000 }).catch(() => {});
      dit(await o.pg.locator('[data-atv-reessayer]').count() === 1, `${vue} P3 « Réessayer » sur la grande photo quand elle est montrée`);
      // P5 : la retirer depuis la grande
      await o.pg.locator('[data-atv-retirer-grande]').first().click().catch(() => {});
      await o.pg.waitForTimeout(500);
      dit(await o.pg.evaluate(() => document.querySelectorAll('[data-atv-photo]').length) === 1, `${vue} P5 « Retirer » sur la grande retire la photo montrée (2 ⇒ 1)`);
    }
    // P4 : reprendre la couverture
    await o.pg.locator('[data-atv-photo]').first().click().catch(() => {});
    await o.pg.waitForTimeout(300);
    const cle0 = await o.pg.evaluate(() => { const b = document.querySelector('[data-atv-photo]'); return b && b.getAttribute('data-atv-photo'); });
    // (31 déc.) « Reprendre » ouvre la caméra de VRM pour UNE photo ; sans caméra ici, la photo vient de sa photothèque.
    await o.pg.locator('[data-atv-reprendre]').first().click().catch((e) => dit(false, `${vue} P4 « Reprendre » présent`, String(e.message).split('\n')[0]));
    await o.pg.locator('[data-stu-galerie-input]').first().setInputFiles([photo(2)]).catch((e) => dit(false, `${vue} P4 « Reprendre » ouvre le viseur`, String(e.message).split('\n')[0]));
    await o.pg.waitForSelector('[data-stu-viseur][data-stu-prises="1"]', { timeout: 5000 }).catch(() => {}); await o.pg.locator('[data-stu-terminer]').first().click().catch(() => {});
    await o.pg.waitForTimeout(1500);
    const apres = await o.pg.evaluate(() => [...document.querySelectorAll('[data-atv-photo]')].map((b) => b.getAttribute('data-atv-photo')));
    dit(apres.length === 1 && apres[0] && apres[0] !== cle0, `${vue} P4 « Reprendre » remplace la photo à son rang (le nombre ne change pas)`, JSON.stringify({ cle0, apres }));
    dit(!o.erreurs.length, `${vue} P6 aucune erreur de page`, o.erreurs.join(' | '));
    await o.ctx.close();
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} plus-photos-v4 : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
