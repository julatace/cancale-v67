// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'EXTENSION SUR L'IPHONE ET « ICI, JE PEUX » (10 déc. soir, lot « Extension magnifique »)
//
//  Julien, sur les captures du 10 déc. : à l'ordinateur « c'est bien » ; sur l'iPhone « je veux comme d'hab, juste que tu
//  améliores le design, pas que tu fasses les onglets comme VRM », « tu ne peux pas faire les favoris sur l'extension
//  iPhone », « à chaque fois on doit voir ce qu'on est capable de faire », « trop d'écriture ».
//  Le VRAI panneau (vrm-badge.js + vrm-accueil.js) relié au VRAI fond (`_pont-panneau.cjs`), base inventée ; `telephone`
//  pose le drapeau du paquet Orion (VRM_UI.telephone). On juge les data-* et les nombres, jamais un libellé seul :
//  ⚠️ 15 déc. (Julien : « sur iPhone on n'a pas accès à toutes les infos comme sur ordi : juste le logo de l'extension, le
//     robot et ce que l'extension a capté, toujours dans le style de l'app ») — I1 à I3 REMPLACÉS :
//   I1  iPhone : AUCUNE barre ni page (ni Favoris, ni Commandes, ni Messagerie, ni Plus, ni Paramètres) ; le logo VRM en tête ;
//   I2  iPhone : le robot (le dessin des pages) dit ce qu'il a capté — content, « 2 » dans sa phrase (le journal sert 2 ventes
//       depuis la dernière visite) — et la ligne « Tout est dans VRM · envoyé à … » ;
//   I3  iPhone : « Depuis ta dernière visite » : la tuile Ventes = 2 (le journal), et RIEN d'autre (ni « Ici, je peux », ni
//       sites, ni « Reste à capter », ni Aujourd'hui, ni case, ni « Envoyer ») ;
//   I4  ordinateur 1512 : le panneau complet (barre, pages, lien avec VRM), jamais celui de l'iPhone ; les Favoris gardent leurs cases ;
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
    ['vrm-badge.js', "if (tel10()) { ongletListe = 'accueil'; compteVu = null; poserHtml(contenu, telPanneauHtml()); }\n      else {", '{', 'le panneau complet sur l’iPhone'],
    ['vrm-accueil.js', "else if (Number(d.total) > 0) { dit = T('tr_capte', { n: nb(d.total) }); humeur = 'content'; }", '', 'le robot muet sur ce qu’il a capté'],
    ['vrm-accueil.js', "${robotTel(e)}${relie ? depuisHtml(e, avant && avant.depuis) : ''}", "${robotTel(e)}${sitesHtml(e)}${relie ? depuisHtml(e, avant && avant.depuis) : ''}", 'les sites en plus sur l’iPhone'],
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
    tel15: !!q('[data-tel15]'),
    logo: !!(q('.tel15-t img') && /logo-vrm-96\.png$/.test(q('.tel15-t img').getAttribute('src') || '')),
    navs: qa('.nav6, .plusb6, .side6, [data-onglet-b]').filter(vis).length,
    humeur: (q('.act-robot') || { getAttribute: () => null }).getAttribute('data-act-humeur'),
    robotDit: (q('[data-act-dit]') || { textContent: '' }).textContent,
    robotEnvoi: !!q('[data-act-envoi]'),
    tuiles: qa('[data-ac-sorte]').filter(vis).map((x) => [x.getAttribute('data-ac-sorte'), Number(x.getAttribute('data-ac-n'))]),
    autres: qa('[data-ac-peux], [data-ac-sites], [data-ac-reste], [data-ac-lien], .tuiles6, [data-accueil-retraits], [data-tel10-fav]').filter(vis).length,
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
      let e = await attendre(t.pg, (x) => x.tel15 && !!x.humeur && x.tuiles.length > 0);
      dit(e && e.tel15 && e.logo, `${theme} 390 · I1 l'iPhone a SON panneau, le logo VRM en tête`, e && JSON.stringify([e.tel15, e.logo]));
      dit(e && e.navs === 0 && !e.tel, `${theme} 390 · I1 aucune barre ni page (Favoris, Commandes, Messagerie, Plus)`, e && e.navs);
      dit(e && e.humeur === 'content' && /\b2\b/.test(e.robotDit) && e.robotEnvoi, `${theme} 390 · I2 le robot dit ce qu'il a capté (2) et que c'est dans VRM`, e && JSON.stringify([e.humeur, e.robotDit, e.robotEnvoi]));
      dit(e && JSON.stringify(e.tuiles) === JSON.stringify([['ventes', 2]]), `${theme} 390 · I3 « Depuis ta dernière visite » : Ventes = 2 (le journal)`, e && JSON.stringify(e.tuiles));
      dit(e && e.autres === 0 && e.cases === 0 && e.envoyer.length === 0 && e.series === 0, `${theme} 390 · I3 rien d'autre (ni « Ici, je peux », ni sites, ni reste, ni favoris, ni case, ni « Envoyer »)`, e && JSON.stringify([e.autres, e.cases, e.envoyer, e.series]));
      dit(e && e.longs.length === 0, `${theme} 390 · I5 aucun texte de plus de 12 mots`, e && e.longs.join(' | '));
      await PHOTO(t.pg, `390-${theme}-iphone`);
      dit(t.erreurs.length === 0, `${theme} 390 · I6 aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
      // ── L'ordinateur
      m = await P.monde({ store: STORE(T0, theme) });
      t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme });
      await t.montrer();
      e = await attendre(t.pg, (x) => x.lien === 'connecte' && x.navs > 0);
      // 12 déc. (panneau simple) : « Ici, je peux » est retiré de l'ordinateur ; 15 déc. : l'ordinateur garde TOUT (barre, pages).
      dit(e && !e.tel && !e.tel15 && !e.humeur && e.navs >= 5 && e.lien === 'connecte', `${theme} 1512 · I4 l'ordinateur garde le panneau complet (barre, pages, lien avec VRM), sans le panneau de l'iPhone`, e && JSON.stringify([e.tel, e.tel15, e.humeur, e.navs, e.lien]));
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
