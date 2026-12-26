// ════════════════════════════════════════════════════════════════════════════
//  ACHATS, LA REFONTE DU 21 DÉC. (Julien : « Kops… ça vient exactement du même endroit », « il faut quand même voir ceux qui
//  viennent de Kops », « enlève calculette », « achat hors plateforme… tu l'as mis 2 fois », « je sais pas pourquoi il y a des
//  statistiques dans achat », « le fond est encore gris »)
//
//  Ce que ce banc tient (sources, commentaires retirés ; le tri et le découpage des n° de suivi EXÉCUTÉS) :
//   K1. un achat lu sur Kops est un achat VINTED (site 'vinted') qui porte son outil (`outil`) ; plus de nombre « kops » publié ;
//   K2. la rangée dit « via Kops » (tr) ; le filtre d'ORIGINE « Seulement Kops » existe, avec son nombre, et filtre par `outil` ;
//   K3. les comptes d'achat sont rangés Vinted puis Kops, chacun avec sa photo (l'initiale sinon) ;
//   K4. « Relier un achat » propose aussi les comptes Kops et dit « Kops · compte » ;
//   C1. plus aucune entrée « Calculette » dans Achats (ni App.jsx ni l'écran) ;
//   C2. « Achats hors plateforme » : plus posé sous la liste à l'ordinateur ni dans la feuille du « ⋯ » (une entrée : « + ») ;
//   C3. « Tes meilleures sources » n'est plus rendu dans Achats ;
//   S1. les jetons --rg-* de « Relier » sont posés sur les surfaces de l'app ;
//   T1. tris : date d'achat, finalisés récents, arrivés récemment, plus anciens, prix ;
//   D1. un n° de suivi s'affiche en groupes de 4, la valeur entière reste dans data-av-suivi.
//  `--prouve` : chaque mutation doit rendre le banc rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.resolve(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '');

function verifier(src) {
  const rouges = [], verts = [];
  const ok = (c, m) => (c ? verts : rouges).push(m);
  const { compta, v3, vit, filtre, achatsJsx, app, css } = src;
  ok(/site: 'vinted', outil: siteAchatDe\(o\) === 'vinted' \? '' : siteAchatDe\(o\)/.test(compta), 'K1 : la ligne d’un achat Kops est un achat Vinted qui porte son outil');
  ok(/publierAchatsSite\('kops', 'liste', null\)/.test(compta) && !/for \(const s of \['vinted', 'kops', 'vtools'\]\) \{ const n = lu \? buysBase\.filter/.test(compta), 'K1 : plus de nombre « Kops » à part (une pilule de plateforme)');
  ok(/tr\('kops\.pastille'\)/.test(v3) && /<MarqueOutil t=\{t\}\/>/.test(v3), 'K2 : la rangée dit « via Kops »');
  // (22 déc., Julien : « c'est marqué seulement Kops… mets ça dans le filtre, mieux ») Plus de touche « Seulement Kops » à part : Kops
  // est UNE tuile de la rangée des sources (son nombre publié par la vitrine, par la marque de lecture), hors de « Toutes ».
  ok(!/tr\('av3\.origineKops'/.test(v3) && /voitSource\(sitesC, t\)/.test(vit) && /publierAchatsSite\('kops', 'vitrine', nKops > 0 \? nKops : null\)/.test(vit) && /t\.outil === 'kops'\)\.length/.test(vit)
    && /sites\.includes\(t\.outil\)/.test(filtre) && /OUTILS_LECTEURS\.has\(s\)/.test(src.nombres || ''), 'K2 : Kops, une tuile de la rangée des sources (son nombre, par la marque de lecture, hors « Toutes »)');
  // (24 déc., barre-sites) dans l'espace d'un site, seuls SES comptes (`comptesDeLEspace`) — toujours rangés Vinted puis Kops.
  ok(/rangerComptesAchats\((?:comptesDeLEspace\()?optionsComptes\(/.test(filtre) && /ORDRE_GROUPE = \['vinted', 'kops', 'vtools'\]/.test(filtre) && /<AvatarCompte /.test(filtre), 'K3 : les comptes rangés Vinted puis Kops, chacun sa photo');
  ok(/a\._via === 'kops' \? 'Kops'/.test(achatsJsx) && /\(accounts\.length>1 \|\| a\._via\)/.test(compta), 'K4 : « Relier » propose les comptes Kops');
  ok(!/data-achats-calculette/.test(app) && !/data-achats-calculette|tr\('achats\.calculette'\)/.test(compta) && !/onCalculette/.test(vit), 'C1 : plus de calculette dans Achats');
  ok(/\(!ordiAchats \|\| cle === 'hors'\)/.test(compta) && !/\['hors', 'box', tr\('achats\.achatsHorsPlateforme'\)\]/.test(app), 'C2 : une seule entrée « Achat hors plateforme »');
  ok(!/<MeilleuresSources /.test(compta), 'C3 : plus de statistiques (« Tes meilleures sources ») dans Achats');
  ok(/\.vrm-rg, \.vrm-rf-voile \{[^}]*--rg-fond: var\(--n-fond/.test(css), 'S1 : « Relier » sur les surfaces de l’app');
  const m = /const tRecent = [\s\S]*?\n\s*const trier = [\s\S]*?parDate\(a, b\)\)\);/.exec(src.v3brut);
  const opts = /\['recent', 'finalise', 'arrive', 'ancien', 'prix-haut', 'prix-bas'\]/.test(v3);
  let triOk = false;
  if (m && opts) {
    const J = 864e5, T0 = Date.parse('2026-12-20T10:00:00Z');
    const mk = (cle, t, arr, fin) => ({ cle, t, ligne: { arriveLeMs: arr, finalise: fin } });
    const L = [mk('a', T0 - 3 * J, 0, true), mk('b', T0 - J, T0, false), mk('c', T0, 0, false), mk('e', T0 - 2 * J, T0 - J, true)];
    // eslint-disable-next-line no-new-func
    const f = (tri) => new Function('tri', m[0] + '\n return trier;')(tri)(L).map((x) => x.cle).join('');
    triOk = f('recent') === 'cbea' && f('ancien') === 'aebc' && f('arrive') === 'beca' && f('finalise') === 'eabc';
  }
  ok(triOk, 'T1 : les quatre tris (date d’achat, finalisés, arrivés, anciens), exécutés');
  const g = /export const groupesDe4 = [^\n]*/.exec(src.v3brut);
  // eslint-disable-next-line no-new-func
  const G = g ? new Function(g[0].replace('export ', '') + '\n return groupesDe4;')() : null;
  ok(!!G && G('6A12345678901234') === '6A12\u20093456\u20097890\u20091234' && G('1234') === '1234' && /data-av-suivi=\{(?:String\(l\.suivi\.n\)|suivi \|\| undefined)\}/.test(v3), 'D1 : n° de suivi en groupes de 4, la valeur entière gardée');
  return { rouges, verts };
}

function sources(racine = R) {
  const l = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
  const v3brut = l('src/natif/ecrans/AchatsV3.jsx') + '\n' + l('src/natif/ecrans/AchatsTel.jsx');   // (26 déc.) les cartes du téléphone
  return { compta: sansCom(l('src/ecrans/Comptabilite.jsx')), v3: sansCom(v3brut), v3brut, vit: sansCom(l('src/natif/ecrans/AchatsVitrine.jsx')),
    filtre: sansCom(l('src/achats/FiltreAchats.jsx')), nombres: sansCom(l('src/achats/nombresAchatsSites.js')), achatsJsx: sansCom(l('src/ecrans/Achats.jsx')), app: sansCom(l('src/App.jsx')), css: l('src/styles-relier-glisser.css') };
}

const S = sources();
const { rouges, verts } = verifier(S);
for (const v of verts) console.log('  ✓ ' + v);
if (process.argv.includes('--prouve')) {
  const mut = [
    ['Kops redevient une plateforme', (s) => ({ ...s, compta: s.compta.replace("site: 'vinted', outil:", 'site: siteAchatDe(o), outil:') })],
    ['plus de filtre d’origine', (s) => ({ ...s, vit: s.vit.replace('(!origine || t.outil === origine)', 'true') })],
    ['la calculette revient', (s) => ({ ...s, app: s.app + " data-achats-calculette='menu'" })],
    ['les sources reviennent', (s) => ({ ...s, compta: s.compta + '<MeilleuresSources owner=""/>' })],
    ['tri des anciens cassé', (s) => ({ ...s, v3brut: s.v3brut.replace("tri === 'ancien' ? ((tLu(a) ?? Infinity) - (tLu(b) ?? Infinity))", "tri === 'ancien' ? 0") })],
    ['suivi non découpé', (s) => ({ ...s, v3brut: s.v3brut.replace("'$1\\u2009'", "'$1'") })],
    ['Relier sur fond gris', (s) => ({ ...s, css: s.css.replace('--rg-fond: var(--n-fond', '--rg-fond: var(--gris') })],
  ];
  let ko = 0;
  for (const [nom, f] of mut) { const r = verifier(f(S)); if (!r.rouges.length) { ko++; console.log('  ✗ mutation restée verte : ' + nom); } else console.log('  ✓ mutation rouge : ' + nom); }
  if (ko) { console.log(`ROUGE — ${ko} mutation(s) pas vue(s)`); process.exit(1); }
}
if (rouges.length) { console.log(`ROUGE — ${rouges.length} :`); for (const r of rouges) console.log('  ✗ ' + r); process.exit(1); }
console.log('VERT — audit-achats-refonte : Kops dans la liste Vinted (et son filtre), comptes rangés, calculette et statistiques hors d’Achats, une entrée hors plateforme, tris, suivi lisible.');
