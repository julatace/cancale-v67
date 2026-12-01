#!/usr/bin/env node
// scripts/mails-neuf/rendre.cjs — les images des e-mails « neuf » (1er déc., lot mails-neuf).
// Photographie chaque [data-scene] de scenes.html à 2x, puis compresse (compresser.py, PIL) dans
// public/mails/neuf/<scène>.jpg (ou .png pour les petites illustrations plates), < 150 Ko chacune.
//   node scripts/mails-neuf/rendre.cjs [scène…]
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ICI = __dirname;
const RACINE = path.join(ICI, '..', '..');
const SORTIE = path.join(RACINE, 'public/mails/neuf');
const TMP = path.join(require('os').tmpdir(), `mails-neuf-${process.pid}`);
const PNG = new Set(['a-plateformes', 'b-ventes', 'b-colis', 'b-numeros', 'b-compta']);

(async () => {
  fs.mkdirSync(TMP, { recursive: true });
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
  const nav = await chromium.launch({ ...exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--allow-file-access-from-files'] });
  const page = await nav.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 900 } });
  await page.goto('file://' + path.join(ICI, 'scenes.html'));
  const marques = Object.fromEntries(['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((m) => [m, fs.readFileSync(path.join(RACINE, 'public/brands', `${m}.svg`), 'utf8')]));
  await page.evaluate(({ noir, blanc, marques }) => {
    document.querySelectorAll('img[data-mot]').forEach((i) => { i.src = i.dataset.mot === 'blanc' ? blanc : noir; });
    const p = document.getElementById('plateformes');
    if (p) p.innerHTML = Object.entries(marques).map(([k, s]) => `<div style="height:44px;display:flex;align-items:center">${s.replace('<svg', `<svg style="height:${k === 'vinted' ? 52 : k === 'ebay' ? 64 : 48}px;width:auto"`)}</div>`).join('');
  }, { noir: 'file://' + path.join(SORTIE, 'vrm-mot-noir.png'), blanc: 'file://' + path.join(SORTIE, 'vrm-mot-blanc.png'), marques });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const voulu = process.argv.slice(2);
  const scenes = await page.$$eval('[data-scene]', (l) => l.map((e) => e.dataset.scene));
  for (const s of scenes) {
    if (voulu.length && !voulu.includes(s)) continue;
    const brut = path.join(TMP, `${s}.png`);
    await (await page.$(`[data-scene="${s}"]`)).screenshot({ path: brut });
    const fin = path.join(/^(v|ch)-/.test(s) ? path.join(RACINE, 'public/mails') : SORTIE, `${s}.${PNG.has(s) ? 'png' : 'jpg'}`);
    const r = execFileSync('python3', ['-I', path.join(ICI, 'compresser.py'), brut, fin], { encoding: 'utf8' }).trim();
    console.log(r);
  }
  await nav.close();
  fs.rmSync(TMP, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
