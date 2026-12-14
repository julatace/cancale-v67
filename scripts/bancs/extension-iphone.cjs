// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'EXTENSION SUR L'IPHONE ET « ICI, JE PEUX » (10 déc. soir, lot « Extension magnifique »)
//
//  Julien, sur les captures du 10 déc. : à l'ordinateur « c'est bien » ; sur l'iPhone « je veux comme d'hab, juste que tu
//  améliores le design, pas que tu fasses les onglets comme VRM », « tu ne peux pas faire les favoris sur l'extension
//  iPhone », « à chaque fois on doit voir ce qu'on est capable de faire », « trop d'écriture ».
//  Le VRAI panneau (vrm-badge.js + vrm-accueil.js) relié au VRAI fond (`_pont-panneau.cjs`), base inventée ; `telephone`
//  pose le drapeau du paquet Orion (VRM_UI.telephone). On juge les data-* et les nombres, jamais un libellé seul :
//   I1  iPhone : la barre garde les noms d'origine (Accueil · Favoris · Commandes · Messagerie · Plus) ;
//   I2  iPhone, Accueil : « Ici, je peux » (appareil = téléphone) — lire et répondre ✓, favoris / republier / imprimer
//       « depuis l'ordinateur », jamais un bouton ; rien qui lance une série (republier, publier ailleurs, la file) ;
//   I3  iPhone, Favoris : la liste LUE (les 8 favoris de la base), AUCUNE case, AUCUN « Envoyer », aucun interrupteur
//       automatique ; la ligne « depuis ton ordinateur » et le lien vers VRM (?tab=favoris) qui met l'envoi en file ;
//   I4  ordinateur 1512 : « Ici, je peux » (appareil = ordinateur), chaque geste ✓ ; les Favoris gardent leurs cases ;
//   I5  aucun texte visible de plus de 12 mots (hors feuille « ? » / « Pourquoi ? » repliée), aux deux tailles ;
//   I6  aucune erreur de page.
//  `--prouve` : sur une copie mutée (l'iPhone vu comme un ordinateur ; les favoris cochables sur l'iPhone ; « Ici, je
//  peux » sans le tiret), le banc doit rougir. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'extension-iphone');
const PROUVE = process.argv.includes('--prouve');

if (PROUVE) {
  const SRC = path.join(__dirname, '..', '..', 'vinted-sync-extension');
  const MUT = [
    ['vrm-ui.js', "return globalThis.__vrmOrionCompat === true || globalThis.__vrmTelephone === true;", 'return false;', 'l’iPhone vu comme un ordinateur'],
    ['vrm-badge.js', "if (tel10() && e && e.plateforme === 'vinted' && e.site && e.site.id) return favorisTelHtml(e);", '', 'les favoris cochables sur l’iPhone'],
    ['vrm-accueil.js', "ici: !(long && telephone)", 'ici: true', '« Ici, je peux » sans le tiret de l’ordinateur'],
    ['vrm-badge.js', "const PAGES_TEL10 = { annonces: 'v6t_articles', ventes: 'v6t_commandes', messages: 'v6t_messagerie' };", 'const PAGES_TEL10 = {};', 'les onglets de VRM sur l’iPhone'],
  ];
  let rouges = 0;
  for (const [f, a, b, nom] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'iphone-mut-'));
    fs.cpSync(SRC, d, { recursive: true });
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`  ❌ mutation introuvable : ${nom}`); rouges = -999; continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--sans-photos'], { env: Object.assign({}, process.env, { BANC_EXT: d }), encoding: 'utf8', timeout: 600000 });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le banc ne la voit pas)'}`);
    if (rouge) rouges++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations rougissent`);
  process.exit(rouges === MUT.length ? 0 : 1);
}

const P = require('./_pont-panneau.cjs');
const PHOTOS = !process.argv.includes('--sans-photos');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
const H = 3600000, MIN = 60000;

const LIRE = () => {
  const r = document.getElementById('vrm-badge').shadowRoot;
  const q = (s) => r.querySelector(s), qa = (s) => Array.from(r.querySelectorAll(s));
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  // Les textes VISIBLES, hors feuille repliée (« ? », « Pourquoi ? ») : chaque nœud texte compté avec son bloc.
  const blocs = [];
  const marche = (el) => {
    if (!vis(el)) return;
    if (el.tagName === 'DETAILS' && !el.open) { const s = el.querySelector('summary'); if (s) blocs.push(s.textContent); return; }
    if (['STYLE', 'SCRIPT', 'svg', 'SVG'].includes(el.tagName)) return;
    let propre = '';
    for (const n of el.childNodes) if (n.nodeType === 3) propre += n.textContent;
    if (propre.trim() && ['P', 'SPAN', 'SMALL', 'B', 'LI', 'LABEL', 'H1', 'H2', 'H3', 'A', 'BUTTON', 'DIV', 'STRONG', 'EM', 'I'].includes(el.tagName)) blocs.push(el.textContent);
    for (const c of el.children) marche(c);
  };
  const carte = q('.carte'); if (carte) marche(carte);
  const longs = [...new Set(blocs.map((t) => t.replace(/\s+/g, ' ').trim()))].filter((t) => t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 12);
  return {
    tel: !!q('.vx6[data-tel10]'),
    page: (q('.vx6') || { getAttribute: () => '' }).getAttribute('data-page'),
    barre: qa('.side6 > .nav6, .side6 > .plusb6').filter(vis).map((x) => (x.querySelector('span') || x).textContent.trim()),
    peux: (q('[data-ac-peux]') || { getAttribute: () => null }).getAttribute('data-ac-peux'),
    appareil: (q('[data-ac-peux]') || { getAttribute: () => null }).getAttribute('data-ac-appareil'),
    gestes: qa('[data-ac-peut]').map((x) => [x.getAttribute('data-ac-peut'), x.getAttribute('data-ici'), !!x.querySelector('button,a,input')]),
    lien: (q('[data-ac-lien]') || { getAttribute: () => null }).getAttribute('data-ac-lien'),
    series: qa('[data-aussi-ici], [data-prog-verif], [data-file-accueil], [data-accueil-jauge]').filter(vis).length,
    favListe: (q('[data-tel10-fav]') || { getAttribute: () => null }).getAttribute('data-tel10-fav'),
    favRangs: qa('.tel10-r').length,
    cases: qa('input[type="checkbox"]').filter(vis).length,
    envoyer: qa('button').filter(vis).filter((b) => /Envoyer|Envoi/i.test(b.textContent) && !b.disabled).map((b) => b.textContent.trim()),
    auto: qa('[data-fav-auto], [data-auto-fav], .auto6-l').filter(vis).length,
    ordi: !!q('[data-tel10-ordi]'),
    ordiLien: (q('[data-tel10-vrm]') || { getAttribute: () => '' }).getAttribute('href'),
    favCases: qa('[data-fav-coche]').length,
    longs,
  };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(100); }
  return e;
}
async function aller(pg, page) {
  return pg.evaluate((p) => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length);
    if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); }
    if (!b) return false; b.click(); return true;
  }, page).catch(() => false);
}
const STORE = (T0, theme) => ({ vrmApparence: theme, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - 864e5 } },
  vrmAccueilVu: { precedent: T0 - 26 * H, courant: T0 - 2 * H }, vrmFlux: { vinted: { okAt: T0 - 4 * MIN } },
  vrmCapteJournal: [1, 2].map((i) => ({ p: 'vinted', c: P.UID, s: 'ventes', id: '9910' + i, t: T0 - 30 * MIN + i })) });
const PHOTO = async (pg, nom) => { if (!PHOTOS) return; fs.mkdirSync(SORTIE, { recursive: true }); await pg.waitForTimeout(250); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const theme of PHOTOS ? ['sombre', 'clair'] : ['sombre']) {
      const scheme = theme === 'sombre' ? 'dark' : 'light';
      // ── L'iPhone
      const T0 = Date.now();
      let m = await P.monde({ store: STORE(T0, theme) });
      let t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, orion: true, telephone: true, scheme });
      await t.montrer();
      let e = await attendre(t.pg, (x) => x.lien === 'connecte' && !!x.peux);
      dit(e && e.tel, `${theme} 390 · l'iPhone a SA version (data-tel10)`);
      dit(e && JSON.stringify(e.barre) === JSON.stringify(['Accueil', 'Favoris', 'Commandes', 'Messagerie', 'Plus']), `${theme} 390 · I1 la barre d'origine : Accueil · Favoris · Commandes · Messagerie · Plus`, e && JSON.stringify(e.barre));
      const g = Object.fromEntries(((e && e.gestes) || []).map((x) => [x[0], x[1]]));
      dit(e && e.peux === 'vinted' && e.appareil === 'telephone' && g.p_lire === 'oui' && g.p_repondre === 'oui' && g.p_favoris === 'ordi' && g.p_republier === 'ordi' && g.p_imprimer === 'ordi',
        `${theme} 390 · I2 « Ici, je peux » : lire ✓ répondre ✓, favoris / republier / imprimer depuis l'ordinateur`, e && JSON.stringify(e.gestes));
      dit(e && !(e.gestes || []).some((x) => x[2]), `${theme} 390 · I2 « Ici, je peux » n'est jamais un bouton`);
      dit(e && e.series === 0, `${theme} 390 · I2 l'Accueil de l'iPhone ne lance aucune série (publier ailleurs, republier, file, jauge)`, e && e.series);
      dit(e && e.longs.length === 0, `${theme} 390 · I5 Accueil : aucun texte de plus de 12 mots`, e && e.longs.join(' | '));
      await PHOTO(t.pg, `390-${theme}-iphone-accueil`);
      await aller(t.pg, 'favoris');
      e = await attendre(t.pg, (x) => x.page === 'favoris' && x.favListe != null, 12000);
      dit(e && Number(e.favListe) === 8 && e.favRangs === 8, `${theme} 390 · I3 Favoris : la liste lue (8 favoris de la base)`, e && JSON.stringify([e.favListe, e.favRangs]));
      dit(e && e.cases === 0 && e.favCases === 0 && e.envoyer.length === 0 && e.auto === 0, `${theme} 390 · I3 Favoris : aucune case, aucun « Envoyer », aucun envoi automatique`, e && JSON.stringify([e.cases, e.favCases, e.envoyer, e.auto]));
      dit(e && e.ordi && e.ordiLien === 'https://vrm.center/?tab=favoris', `${theme} 390 · I3 Favoris : « depuis ton ordinateur » et le lien de VRM qui met l'envoi en file`, e && JSON.stringify([e.ordi, e.ordiLien]));
      dit(e && e.longs.length === 0, `${theme} 390 · I5 Favoris : aucun texte de plus de 12 mots`, e && e.longs.join(' | '));
      await PHOTO(t.pg, `390-${theme}-iphone-favoris`);
      dit(t.erreurs.length === 0, `${theme} 390 · I6 aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
      // ── L'ordinateur
      m = await P.monde({ store: STORE(T0, theme) });
      t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme });
      await t.montrer();
      e = await attendre(t.pg, (x) => x.lien === 'connecte' && !!x.peux);
      const g2 = ((e && e.gestes) || []);
      dit(e && !e.tel && e.appareil === 'ordinateur' && g2.length === 5 && g2.every((x) => x[1] === 'oui' && !x[2]), `${theme} 1512 · I4 « Ici, je peux » : chaque geste ✓ à l'ordinateur, aucun bouton`, e && JSON.stringify(e.gestes));
      dit(e && e.longs.length === 0, `${theme} 1512 · I5 Accueil : aucun texte de plus de 12 mots`, e && e.longs.join(' | '));
      await PHOTO(t.pg, `1512-${theme}-accueil`);
      await aller(t.pg, 'favoris');
      e = await attendre(t.pg, (x) => x.page === 'favoris' && x.favCases > 0, 12000);
      dit(e && e.favCases > 0 && !e.ordi, `${theme} 1512 · I4 Favoris à l'ordinateur : les cases restent (rien ne change)`, e && JSON.stringify([e.favCases, e.ordi]));
      dit(e && e.longs.length === 0, `${theme} 1512 · I5 Favoris : aucun texte de plus de 12 mots`, e && e.longs.join(' | '));
      await PHOTO(t.pg, `1512-${theme}-favoris`);
      dit(t.erreurs.length === 0, `${theme} 1512 · I6 aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} extension-iphone : ${ok} vert(s), ${ko} rouge(s)${PHOTOS ? ' — images : ' + SORTIE : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
