#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « PREMIERS PAS ANIMÉS » (20 déc. 2026, Julien : « la personne ne saura peut-être même pas
//  que VRM propose ces 4 sites-là », « il faut des animations qui permettent de beaucoup mieux comprendre »).
//  EXÉCUTE la vraie règle `src/premiersPas/accueilSites.js` (aucune recopie) et la MUTE :
//   R1 « pas su » (undefined) ⇒ rien ne s'ouvre ; mode exemple ⇒ rien ; force ⇒ toujours ;
//   R2 un moment vu (ou passé) ne revient jamais ; sa première date est gardée ;
//   R3 « Ajouter {site} » : seulement un site dont on SAIT qu'il n'a aucun compte (0) — null/undefined jamais ;
//      les sites choisis d'abord ;
//   R4 comment brancher : eBay par sa connexion officielle (jamais l'extension), les 3 autres par l'extension ;
//   R5 le robot reste DANS la fenêtre, au-dessus d'une barre du bas, à droite d'une colonne ;
//   S  le câblage : la clé est synchronisée (ligne `main`), la visite est chargée à la demande, chaque moment
//      est passable (« Passer », Échap) et rejouable depuis Réglages ; mouvement réduit = fondus seuls ;
//      la marque des sites est MarqueSite (monochrome, jamais une couleur de marque inventée).
//  `--mutation` : chaque règle réaffaiblie doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RAC = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RAC, f), 'utf8');
const SRC_REGLE = lire('src/premiersPas/accueilSites.js');

async function charger(source) {
  const f = path.join(os.tmpdir(), `pps-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, source);
  try { return await import('file://' + f); } finally { fs.unlinkSync(f); }
}

function verifier(m, sources) {
  const ko = [];
  const t = (bon, quoi) => { if (!bon) ko.push(quoi); };
  // R1
  t(m.aMontrer(undefined, 'accueil') === false, 'R1 pas su ⇒ rien');
  t(m.aMontrer(null, 'accueil') === true, 'R1 jamais vu ⇒ montré');
  t(m.aMontrer({}, 'visite') === true, 'R1 objet vide ⇒ montré');
  t(m.aMontrer(null, 'accueil', { exemple: true }) === false, 'R1 mode exemple ⇒ rien');
  t(m.aMontrer({ accueil: '2026-12-20T10:00:00.000Z' }, 'accueil', { force: true }) === true, 'R1 force ⇒ montré');
  t(m.aMontrer(null, 'inconnu') === false, 'R1 moment inconnu ⇒ rien');
  // R2
  const v1 = m.marquerVu(null, 'accueil', Date.parse('2026-12-20T10:00:00Z'));
  t(m.aMontrer(v1, 'accueil') === false, 'R2 vu ⇒ ne revient pas');
  t(m.aMontrer(v1, 'visite') === true, 'R2 un moment vu ne cache pas l’autre');
  const v2 = m.marquerVu(v1, 'accueil', Date.parse('2026-12-25T10:00:00Z'));
  t(v2.accueil === v1.accueil, 'R2 première date gardée');
  t(m.aMontrer({ accueil: 'pas une date' }, 'accueil') === true, 'R2 date illisible = jamais vu');
  // R3
  t(JSON.stringify(m.sitesAAjouter({ vinted: 2, leboncoin: 0, vestiaire: null, ebay: undefined })) === '["leboncoin"]', 'R3 seul un 0 SU est proposé');
  t(JSON.stringify(m.sitesAAjouter({ vinted: 0, leboncoin: 0, vestiaire: 0, ebay: 0 }, ['ebay'])) === '["ebay","vinted","leboncoin","vestiaire"]', 'R3 choisis d’abord, puis l’ordre');
  t(m.sitesAAjouter({}).length === 0, 'R3 rien lu ⇒ rien proposé');
  // R4
  const e = m.brancherSite('ebay').map((x) => x.cle);
  t(e.length === 1 && e[0] === 'pps.brancher.relier', 'R4 eBay par sa connexion officielle');
  for (const s of ['vinted', 'leboncoin', 'vestiaire']) t(m.brancherSite(s).map((x) => x.cle).join() === 'pps.brancher.extension,pps.brancher.ouvrir', `R4 ${s} par l’extension`);
  t(m.brancherSite('depop').length === 0, 'R4 site refusé ⇒ rien');
  // R5
  const W = 390, H = 844;
  const bas = m.placerRobot({ left: 300, right: 378, top: 790, bottom: 844, width: 78, height: 54 }, W, H, 44, 280, 120);
  t(bas.cote === 'haut' && bas.ry + 44 <= 790 && bas.bx + 280 <= W - 12 && bas.bx >= 12 && bas.by >= 12, 'R5 au-dessus de la barre, dans la fenêtre');
  const col = m.placerRobot({ left: 0, right: 220, top: 200, bottom: 244, width: 220, height: 44 }, 1512, 900, 44, 280, 120);
  t(col.cote === 'droite' && col.rx >= 220 && col.bx + 280 <= 1500, 'R5 à droite de la colonne');
  const coin = m.placerRobot({ left: 0, right: 40, top: 820, bottom: 844, width: 40, height: 24 }, W, H, 44, 280, 120);
  t(coin.rx >= 12 && coin.bx >= 12, 'R5 coin gauche : jamais hors fenêtre');
  // S (câblage)
  const { app, feuilles, regl, css, accueil, visite } = sources;
  t(/'vrm_premiers_pas_anim'/.test(app.slice(app.indexOf("'vrm_visite_vue'") - 400, app.indexOf("'vrm_visite_vue'") + 400)), 'S clé synchronisée à côté de vrm_visite_vue');
  t(/aLaDemandeFeuille\(\s*\(\)\s*=>\s*import\(["']\.\/premiersPas\/VisiteRobot\.jsx["']\)/.test(app), 'S visite chargée à la demande');
  t(!/^import[^\n]*premiersPas\/accueilSites/m.test(app), 'S la règle n’entre pas dans le paquet principal');
  t(/pret && !etapeForcee && aMontrerPPS\(.*'accueil'.*exemple: exempleActifPPS\(\)/.test(feuilles), 'S accueil : jamais en mode exemple ni sur « pas su »');
  t(/data-pps-revoir="accueil"/.test(regl) && /data-pps-revoir="visite"/.test(regl), 'S rejouable depuis Réglages');
  t(/data-pps-passer/.test(accueil) && /Escape/.test(accueil) && /data-pps-visite-passer/.test(visite) && /Escape/.test(visite), 'S chaque moment est passable');
  t(/MarqueSite/.test(accueil), 'S les marques sont MarqueSite');
  const reduit = css.slice(css.indexOf('prefers-reduced-motion'));
  t(css.includes('prefers-reduced-motion') && !/translate|scale\(/.test(reduit.replace(/transform:\s*none/g, '')), 'S mouvement réduit = fondus seuls');
  t(!/transition:[^;]*\b(width|height|top|left)\b/.test(css), 'S on n’anime que transform et opacity');
  return ko;
}

(async () => {
  const sources = {
    app: lire('src/App.jsx'), feuilles: lire('src/ecrans/Feuilles.jsx'), regl: lire('src/ecrans/Reglages.jsx'),
    css: lire('src/premiersPas/accueil-sites.css'), accueil: lire('src/premiersPas/AccueilSites.jsx'), visite: lire('src/premiersPas/VisiteRobot.jsx'),
  };
  const m = await charger(SRC_REGLE);
  const ko = verifier(m, sources);
  ko.forEach((k) => console.log('KO  ' + k));
  if (process.argv.includes('--mutation')) {
    const MUT = [
      ['pas su ⇒ montré', "if (v === undefined || exemple) return false;", 'if (exemple) return false;'],
      ['exemple ignoré', "if (v === undefined || exemple) return false;", 'if (v === undefined) return false;'],
      ['date écrasée', 'a[moment] || new Date', 'new Date'],
      ['null proposé', 'return n === 0;', 'return !n;'],
      ['eBay par extension', "ebay: Object.freeze(['relier'])", "ebay: Object.freeze(['extension', 'ouvrir'])"],
      ['robot hors fenêtre', 'const borne = (v, min, max) => Math.max(min, Math.min(max, v));', 'const borne = (v) => v;'],
    ];
    let tues = 0;
    for (const [nom, de, vers] of MUT) {
      if (!SRC_REGLE.includes(de)) { console.log('KO  mutation introuvable : ' + nom); process.exitCode = 1; continue; }
      const k = verifier(await charger(SRC_REGLE.replace(de, vers)), sources);
      if (k.length) tues++; else { console.log('KO  mutation survivante : ' + nom); process.exitCode = 1; }
    }
    const cssMut = { ...sources, css: sources.css + '\n@media (prefers-reduced-motion: reduce){ .x{ transform: translateY(8px) } }' };
    if (verifier(m, cssMut).length) tues++; else { console.log('KO  mutation survivante : mouvement réduit'); process.exitCode = 1; }
    console.log(`mutations tuées : ${tues}/${MUT.length + 1}`);
  }
  if (ko.length) { console.log(`❌ audit-premiers-pas-sites : ${ko.length} rouge(s)`); process.exit(1); }
  if (!process.exitCode) console.log('✅ audit-premiers-pas-sites : la règle et le câblage tiennent');
})();
