// (27 déc.) « L'ÉTAT DE L'ARTICLE, C'EST LUI QUI DÉCIDE » DANS L'APP — photos en vrac : le choix AVANT (vue du tri), le lot qui
//  change après l'analyse, UN article à part, le repère, la carte « Garder / Retirer », « Garder pour la suite » qui échoue le DIT.
//  La page de photos-en-vrac.cjs (le VRAI Serie.jsx, photos et IA INVENTÉES : elle voit une tache nette sur la 1re photo).
//  node scripts/bancs/etat-choisi-app.cjs      SHOTS=<dossier>
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const SRC = fs.readFileSync(path.join(__dirname, 'photos-en-vrac.cjs'), 'utf8');
process.env.BANC_PORT = process.env.BANC_PORT || '8993';
const B = new Function('require', '__dirname', 'process', 'console', SRC.slice(SRC.indexOf('const path ='), SRC.indexOf('async function parcours('))
  .replace("for (const el of box.querySelectorAll('button,", "for (const el of (matchMedia('(pointer: coarse)').matches || innerWidth < 700 ? box : document.querySelector('.ceia')).querySelectorAll('button,")   /* 44 px, c'est AU DOIGT : à la souris on ne juge que NOTRE bloc (champs et croix à 36 = le dessin de l'ordinateur) */
  + '\nreturn { construire, servir, fichiersDuJeu, visuels, capture, toucher, dit, chromium, PORT, DOSSIER, poserSeg: (s) => { SEG = s; }, bilan: () => ({ verts, rouges }) };')(require, __dirname, process, console);
const { construire, servir, fichiersDuJeu, visuels, capture, toucher, dit, chromium, PORT } = B;
(async () => {
  await construire(null); const s = await servir();
  B.poserSeg((await import(path.join(__dirname, '..', '..', 'src', 'serie', 'vrac', 'exif.js'))).segmentExif);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const { nom, largeur, tactile, sombre } of [{ nom: '390', largeur: 390, tactile: true, sombre: true }, { nom: '1512', largeur: 1512, tactile: false, sombre: true }]) {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, hasTouch: tactile, isMobile: false, colorScheme: 'dark', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    const page = await ctx.newPage(); const err = []; page.on('pageerror', (e) => err.push(String(e.message || e)));
    try {
      await page.goto(`http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=60&masque=forme&theme=dark&defaut=1`); await page.waitForSelector('[data-se]');
      const J = await fichiersDuJeu(page, { seed: 3, n: 3, intercalaires: true });
      await page.evaluate((l) => window.__monterFichiers(l), J.fichiers);
      await page.waitForSelector('[data-se-etat-ia="vrac"]', { timeout: 30000 });
      dit(await page.getAttribute('[data-se-etat-ia="vrac"]', 'data-etat-ia') === 'normal', `${nom} A1 le choix est là AVANT l'analyse, « Normal » par défaut`);
      await page.waitForSelector('[data-vrac="groupes"]', { timeout: 200000, state: 'attached' }); await page.waitForTimeout(400);
      await toucher(page, tactile, '[data-se-etat-ia="vrac"] [data-etat-ia-mode="toujours"]'); await page.waitForTimeout(250);
      dit(await page.locator('[data-se-etat-ia="vrac"] [data-etat-ia-choix]').count() === 5 && (await page.locator('.ceia-tete small').first().innerText()).trim().split(/\s+/).length <= 8, `${nom} A2 « Toujours » : cinq états, une phrase de 8 mots au plus`);
      await page.evaluate(() => document.querySelector('[data-se-etat-ia="vrac"]').scrollIntoView({ block: 'center' })); await capture(page, `etat-${nom}-1-avant.png`, { animations: 'disabled' }); await visuels(page, nom, 'choix du lot');
      await toucher(page, tactile, '[data-etat-ia-garder]'); await page.waitForTimeout(500);
      dit(await page.getAttribute('[data-etat-ia-garder]', 'data-etat-ia-garder') === 'ko', `${nom} A3 « Garder » refusé (base muette) ⇒ c'est DIT, jamais « Gardé »`);
      for (let k = 0; k < 6 && await page.locator('[data-vrac-ok]').count(); k++) await toucher(page, tactile, '[data-vrac-ok]');
      await toucher(page, tactile, '[data-vrac-valider]'); await page.waitForSelector('[data-se-vue="grille"]', { timeout: 20000 });
      await page.waitForFunction(() => { const l = [...document.querySelectorAll('[data-se-art]')]; return l.length && l.every((x) => !['attente', 'traitement', 'analyse'].includes(x.getAttribute('data-se-etat'))); }, null, { timeout: 200000 });
      const appels = await page.evaluate(() => window.__iaAppels);
      dit(!(await page.locator('[data-se-question="defaut"]').count()), `${nom} A4 « Toujours » : la tache vue ne pose aucune question dans la grille`);
      await page.evaluate(() => document.querySelector('[data-se-etat-ia="grille"]').scrollIntoView({ block: 'center' })); dit(await page.locator('[data-se-etat-ia="grille"] [data-etat-ia-mode]').count() === 0 && /Très bon état/.test(await page.locator('[data-se-etat-ia="grille"]').innerText()), `${nom} A4 la grille d'abord : le choix tient en une rangée qui le dit`); await capture(page, `etat-${nom}-2-grille.png`, { animations: 'disabled' });
      await toucher(page, tactile, '[data-se-ouvrir="0"]'); await page.waitForSelector('[data-se-relu="0"]'); await page.waitForTimeout(400);
      const vu = () => page.evaluate(() => ({ texte: document.querySelector('[data-se-relu]').innerText, champs: [...document.querySelectorAll('[data-se-relu] textarea, [data-se-relu] input')].map((x) => x.value).join(' | '), etat: (document.querySelector('[data-se-relu] [data-na-champ="etat"]') || {}).innerText || '' }));
      let v = await vu();
      dit(await page.getAttribute('[data-etat-ia-regarder]', 'data-etat-ia-regarder').catch(() => '') === '1' && !(await page.locator('[data-na-defauts]').count()), `${nom} A5 un petit repère « À regarder · photo 1 », aucune carte`);
      dit(/Très bon état/.test(v.etat + v.champs + v.texte) && !/tache/i.test(v.champs + v.texte), `${nom} A5 SON état, l'annonce ne parle d'aucun défaut`, v.etat);
      await toucher(page, tactile, '[data-se-etat-ouvrir]'); await page.waitForTimeout(150); await toucher(page, tactile, '[data-se-etat-ia="article"] [data-etat-ia-mode="critique"]'); await page.waitForTimeout(300);
      dit(await page.locator('[data-na-defauts="1"]').count() === 1 && !(await page.locator('[data-etat-ia-regarder]').count()) && (await page.evaluate(() => window.__iaAppels)) === appels, `${nom} A6 CET article en « Critique » : le défaut est proposé, sans nouvel appel à l'IA`);
      dit(await page.evaluate(() => { const i = document.querySelector('.na-defaut-vignette img'); return !!i && i.complete && i.naturalWidth > 0; }), `${nom} A6 la photo du défaut s'affiche vraiment`);
      await page.evaluate(() => document.querySelector('[data-se-etat-ia="article"]').scrollIntoView({ block: 'start' })); await capture(page, `etat-${nom}-3-article.png`, { animations: 'disabled' }); await visuels(page, nom, 'article');
      await toucher(page, tactile, '[data-na-defaut-garder]'); await page.waitForTimeout(300); v = await vu();
      dit(/tache nette sur le talon/i.test(v.champs + v.texte), `${nom} A7 « Garder » : SON accord ⇒ la phrase entre dans l'annonce`);
      await toucher(page, tactile, '[data-etat-ia-comme]'); await page.waitForTimeout(200); dit(!(await page.locator('[data-se-etat-ia="article"]').count()), `${nom} A8 « Comme le lot » : le choix du lot revient`);
      dit(!err.length, `${nom} aucune erreur de page`, err);
    } catch (e) { dit(false, `${nom} le parcours s'est arrêté : ${String(e.message || e).split('\n')[0]}`, err); await capture(page, `etat-${nom}-arret.png`); }
    await ctx.close();
  }
  await nav.close(); s.close(); try { fs.rmSync(B.DOSSIER, { recursive: true, force: true }); } catch (_) {}
  const b = B.bilan(); console.log(`\n${b.rouges ? '❌' : '✅'} etat-choisi-app : ${b.verts} vert(s), ${b.rouges} rouge(s)`); process.exit(b.rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
