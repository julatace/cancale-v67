// ═════════════════════════════════════════════════════════════════════════════
//  « −10 % CE WEEK-END SUR TOUT » (23 déc. 2026, lot idees-dix), EXÉCUTÉ.  node scripts/audit-soldes-weekend.cjs
//  Le VRAI module (src/ebay/soldes.js) : « ce week-end » va du samedi 0 h au dimanche 23 h 59 (heure de l'appareil),
//  jamais dans le passé, toujours sous les 30 jours d'eBay ; « Tout » coche toutes les annonces SOLDABLES (jamais une
//  exclue : sans plancher, sous plancher, à confirmer), 200 au plus ; le plancher reste celui de `ligneSolde`. Aucune
//  cible d'acheteurs : une promotion « prix barré » est publique (le corps envoyé n'a aucun champ d'acheteur).
//  Mutations : week-end qui commence vendredi · « Tout » qui prend une exclue · plafond de 200 oublié ⇒ ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os');
const { spawnSync } = require('child_process'); const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
(async () => {
  const S = await import(pathToFileURL(path.join(RACINE, 'src/ebay/soldes.js')).href);
  const R = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-remises.js')).href);
  let bon = true; const vus = [];
  for (let j = 0; j < 14; j++) for (const h of [0, 9, 23]) {
    const t = new Date(2026, 11, 21 + j, h, 30).getTime();
    const f = S.fenetreWeekend(t);
    const d = new Date(f.debut), e = new Date(f.fin);
    const okJour = (d.getDay() === 6 && (d.getHours() === 0 || f.debut === t + 60000)) || (d.getDay() === 0 && f.debut === t + 60000);
    if (!(okJour && e.getDay() === 0 && e.getHours() === 23 && f.debut >= t && f.fin > f.debut && f.fin - f.debut <= 2 * 864e5)) { bon = false; vus.push({ t: new Date(t).toString(), d: d.toString(), e: e.toString() }); }
  }
  dit(bon, 'A. « ce week-end » : du samedi 0 h (ou maintenant si on y est) au dimanche 23 h 59, jamais dans le passé', JSON.stringify(vus.slice(0, 3)));
  const lun = new Date(2026, 11, 21, 10).getTime();
  const fw = S.fenetreSoldes('we', lun), f7 = S.fenetreSoldes('7', lun);
  dit(fw && new Date(fw.debut).getDate() === 26 && f7 && f7.fin - f7.debut === 7 * 864e5 && S.fenetreSoldes('99', lun) === null, 'A. la durée choisie donne ses dates ; une durée inconnue ⇒ rien', JSON.stringify({ fw, f7 }));
  const lignes = [
    { itemId: '1', ok: true }, { itemId: '2', ok: false, raison: 'sans-plancher' }, { itemId: '3', ok: false, raison: 'a-confirmer' }, { itemId: '4', ok: true },
  ];
  const t1 = S.toutesSoldables(lignes);
  dit(JSON.stringify(t1.ids) === '["1","4"]' && t1.laissees === 0, 'B. « Tout » coche toutes les soldables, jamais une exclue (sans plancher, à confirmer)', JSON.stringify(t1));
  const t2 = S.toutesSoldables(Array.from({ length: 250 }, (_, i) => ({ itemId: String(i), ok: true })));
  dit(t2.ids.length === 200 && t2.laissees === 50, 'B. 200 au plus par promotion (la limite d\'eBay), le reste DIT', JSON.stringify({ n: t2.ids.length, l: t2.laissees }));
  const l = S.ligneSolde({ prixC: 5000, pct: 10, plancher: { c: 4600 } });
  dit(!l.ok && l.raison === 'sous-plancher', 'C. le plancher reste intouchable (−10 % sous le prix mini ⇒ exclue)', JSON.stringify(l));
  const corps = R.corpsRemise ? R.corpsRemise({ type: 'periode', ids: ['1'], debut: fw.debut, fin: fw.fin, nom: 'x', remise: 10 }, 'EBAY_FR') : null;
  const src = fs.readFileSync(path.join(RACINE, 'api/_lib/ebay-remises.js'), 'utf8');
  dit(!/buyer|acheteur[s]?Cibl|customerSegment|audience/i.test(corps ? JSON.stringify(corps) : src.replace(/\/\/.*$/gm, '')), 'C. aucune cible d\'acheteurs dans la promotion (publique, jamais d\'anciens acheteurs)');
  const jsx = fs.readFileSync(path.join(RACINE, 'src/ebay/SoldesEbay.jsx'), 'utf8');
  dit(/fenetreSoldes\(jours\)/.test(jsx) && /data-soldes-tout/.test(jsx) && /DUREE_WEEKEND/.test(jsx), 'D. l\'écran Soldes propose « Ce week-end » et « Tout cocher », et envoie les dates de la règle');
  if (!process.argv.includes('--sans-mutation')) {
    const mut = (nom, de, vers) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-we-'));
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src'));
      for (const e of fs.readdirSync(path.join(RACINE, 'src'))) { if (e === 'ebay') fs.cpSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e), { recursive: true }); else fs.symlinkSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); }
      try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
      if (fs.existsSync(path.join(RACINE, 'package.json'))) fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
      const f = path.join(tmp, 'src/ebay/soldes.js'); const s = fs.readFileSync(f, 'utf8');
      if (!s.includes(de)) return -1;
      fs.writeFileSync(f, s.replace(de, vers));
      const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-mutation'], { encoding: 'utf8', timeout: 60000 });
      fs.rmSync(tmp, { recursive: true, force: true });
      return ((r.stdout || '').match(/^❌/gm) || []).length;
    };
    for (const [nom, de, vers] of [
      ['week-end qui commence vendredi', 's.setDate(d.getDate() + (6 - jour));', 's.setDate(d.getDate() + (5 - jour));'],
      ['« Tout » qui prend une exclue', '.filter((l) => l && l.ok && l.itemId);', '.filter((l) => l && l.itemId);'],
      ['plafond de 200 oublié', 'ok.slice(0, SOLDES_MAX)', 'ok'],
    ]) { const n = mut(nom, de, vers); dit(n > 0, `M. mutation « ${nom} » ⇒ l'audit passe au rouge — ${n} contrôle(s) rouge(s)`); }
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
