#!/usr/bin/env node
// ══ LA BARRE D'ONGLETS AU CHOIX (9 déc., Julien : « laisser le choix, comme les apps iPhone, de mettre les onglets qu'on veut ») ══
// ⚠️ (24 déc., train 7 — un seul catalogue) La barre au choix est celle des espaces : src/navigation/espaces.js (`vrm_barres`, 3 à 5
// places, téléphone et ordinateur séparés, « Rétablir »). L'ancienne barre du 9 déc. (src/ongletsChoix.js `vrm_onglets_barre`, « Plus »,
// src/onglets/ModifierBarre.jsx, src/onglets/edition.js) est RETIRÉE ; ses règles de catalogue sont jugées par scripts/audit-espaces.cjs
// (A1–A11, dont « un seul catalogue »). Cet audit garde ce qui reste à lui, sur la VRAIE règle (copies posées à côté) :
//   E · SA barre est un réglage du COMPTE : `vrm_barres` dans SYNC_KEYS, relue au chargement du nuage, un choix reçu plus ancien
//       n'écrase pas le plus récent ;
//   H · le SITE EN COURS (src/ongletsChoix.js) : pris par le prochain écran (4 s), effacé par un autre écran, allumé dans la barre ;
//   F · « Modifier la barre » s'ouvre du Menu ET des Réglages (la feuille des espaces), plus jamais l'ancienne.
// `--mutation=<nom>` réaffaiblit une règle : l'audit doit virer au rouge (`--mutation` seul : toutes, une à une).
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const R0 = path.join(__dirname, '..');
const arg = process.argv.find((a) => a.startsWith('--mutation'));
const MUTATIONS = {
  'ancien-ecrase': ['src/navigation/espaces.js', 'if (ra !== rb) return ra > rb ? a : b;', 'if (ra !== rb) return b;'],
  'site-jamais-pris': ['src/ongletsChoix.js', 'if (!s.groupe) { siteEnCours = maintenant - s.at < 4000 && groupe ?', 'if (!s.groupe) { siteEnCours = false && groupe ?'],
  'site-jamais-efface': ['src/ongletsChoix.js', 'if (s.groupe !== groupe) { siteEnCours = null; direSite(); }', 'if (false) { siteEnCours = null; direSite(); }'],
  'site-trop-tard': ['src/ongletsChoix.js', 'maintenant - s.at < 4000', 'maintenant - s.at < 4000000'],
};
if (arg === '--mutation') {
  let ok = true;
  for (const m of Object.keys(MUTATIONS)) {
    // seul un contrôle ROUGE (code 1) attrape une mutation : une ancre perdue (code 2) n'est pas comptée comme attrapée.
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'vire au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
    if (!rouge) ok = false;
  }
  process.exit(ok ? 0 : 1);
}
const mut = arg ? arg.slice('--mutation='.length) : '';
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R0, f), 'utf8'); } catch (_) { return null; } };
const sans = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

(async () => {
  const tmp = [];
  try {
    const src = { 'src/navigation/espaces.js': lire('src/navigation/espaces.js'), 'src/ongletsChoix.js': lire('src/ongletsChoix.js') };
    for (const [f, t] of Object.entries(src)) if (t == null) { dit(false, f + ' existe'); return; }
    if (mut) {
      const [f, a, b] = MUTATIONS[mut] || [];
      if (!f || !src[f].includes(a)) { console.error('mutation inconnue ou ancre absente :', mut); process.exit(2); }
      src[f] = src[f].replace(a, b);
    }
    // Les copies vivent dans src/ (React se résout depuis node_modules), sous un nom à part, effacées à la fin.
    const poser = (f) => { const p = path.join(R0, path.dirname(f), `.audit-oc-${process.pid}-${path.basename(f, '.js')}.mjs`); fs.writeFileSync(p, src[f]); tmp.push(p); return p; };
    const E = await import('file://' + poser('src/navigation/espaces.js'));
    const O = await import('file://' + poser('src/ongletsChoix.js'));
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : son texte entier, chaque morceau recollé à sa place (tel qu'écrit, `tr()` gardés).
    const app = sans(require('./_source-app.cjs').sourceAppCode(R0));
    const hooks = sans(lire('src/navigation/hooks.js'));
    const reglages = sans(lire('src/ecrans/Reglages.jsx'));

    // E · le réglage du compte
    const vieux = { v: E.VERSION_BARRES, tel: { n1: { ids: ['journee', 'compta', 'garage'] } }, rev: 1, at: 100 };
    const neuf = { v: E.VERSION_BARRES, tel: { n1: { ids: ['journee', 'garage', 'compta'] } }, rev: 2, at: 50 };
    dit(E.barresPlusRecentes(neuf, vieux) === neuf && E.barresPlusRecentes(vieux, neuf) === neuf, 'E1 un choix reçu plus ancien (rev) n’écrase pas le plus récent');
    const p1 = E.poserBarre(vieux, { appareil: 'tel', barre: 'n1', ids: ['journee', 'garage', 'compta'], maintenant: 200 });
    dit(p1.rev === 2 && E.barresPlusRecentes(p1, vieux) === p1, 'E1 poser la barre monte la révision (le geste gagne sur ce qui était rangé)', p1);
    const sk = (/const SYNC_KEYS\s*=\s*\[([\s\S]*?)\];/.exec(app) || [])[1] || '';
    dit(E.CLE_BARRES === 'vrm_barres' && sk.includes("'vrm_barres'"), 'E2 `vrm_barres` est dans SYNC_KEYS (synchronisé entre ses appareils)', E.CLE_BARRES);
    dit(/OUTILS_BARRES = \{ load, save, onCloudReady, cle: CLE_BARRES \}/.test(app) && /useBarres\(OUTILS_BARRES\)/.test(app) && /o\.onCloudReady\(relire\)/.test(hooks), 'E3 relue au chargement du nuage (`onCloudReady`), lue par la coque (`useBarres`)');

    // H · le site en cours
    O.annoncerSiteEnCours('vestiaire', 1000); O.suivreSiteEnCours('paires', 2000);
    dit(O.siteAllumePour(O.lireSiteEnCours(), 'paires') === 'vestiaire', 'H1 la rubrique touchée : le prochain écran (dans les 4 s) prend le site, il reste allumé', O.lireSiteEnCours());
    O.suivreSiteEnCours('ventes', 3000);
    dit(O.lireSiteEnCours() === null, 'H2 un autre écran posé efface le site en cours', O.lireSiteEnCours());
    O.annoncerSiteEnCours('vinted', 1000); O.suivreSiteEnCours('paires', 9000);
    dit(O.lireSiteEnCours() === null, 'H3 un site annoncé trop tôt (> 4 s) n’est pris par personne', O.lireSiteEnCours());
    dit(/annoncerSiteEnCours\(/.test(app) && /suivreSiteEnCours\(groupeBarre\(tab,BAR_GROUPE\)\)/.test(app) && /siteAllumePour\(siteEnCoursLat, groupeBarre\(tab, BAR_GROUPE\)\)/.test(app), 'H4 l’app annonce, suit et allume le site en cours (colonne de l’ordinateur)');

    // F · « Modifier la barre »
    dit(!/vrm:onglets-modifier/.test(app + reglages) && /new CustomEvent\('vrm:barre-modifier', \{ detail: \{ barre: 'n1' \} \}\)/.test(reglages) && /onClick=\{ouvrirModifierOnglets\}/.test(app), 'F1 « Modifier la barre » s’ouvre du Menu et des Réglages : la feuille des espaces (`vrm:barre-modifier`), plus l’ancienne');
    dit(!fs.existsSync(path.join(R0, 'src', 'onglets', 'ModifierBarre.jsx')) && !fs.existsSync(path.join(R0, 'src', 'onglets', 'edition.js')) && !/HoteModifierOnglets/.test(app), 'F2 l’ancienne feuille « Modifier » (et son hôte) n’existe plus : rien ne peut rouvrir l’autre catalogue');
  } finally {
    for (const p of tmp) { try { fs.unlinkSync(p); } catch (_) { /* rien */ } }
    console.log(`\n${ko ? '❌' : '✅'} audit-onglets-choix : ${n - ko}/${n}`);
    process.exit(ko ? 1 : 0);
  }
})();
