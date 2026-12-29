// ════════════════════════════════════════════════════════════════════════════
//  BANC « UN BOUTON QUI TRAVAILLE NE CHANGE PAS DE TAILLE » (28 déc., lot v18-visuel)
//
//  Julien, 28 déc. : « il y a énormément de bugs visuels sur les boutons. Ça prend du temps à charger. »
//  Mesuré dans le code : `Bouton` (src/natif/Bouton.jsx) et `BoutonBase` en lien (src/composants/Bouton.jsx) — les 300 et
//  quelques boutons des écrans — REMPLAÇAIENT l'icône par la roue quand ils travaillaient (icône 20 px ⇒ roue 16 px : le
//  bouton rétrécit de 4 px) et, sans icône, AJOUTAIENT la roue devant le libellé (+16 px et l'écart de 8 : le bouton grandit
//  de 24 px, ses voisins de la rangée sautent, le libellé centré glisse) — à chaque toucher qui attend une réponse.
//
//  Le banc ne refait pas le dessin à la main : il REND les vrais composants (esbuild ⇒ react-dom/server, comme
//  audit-composants) au repos ET occupés, pose ce balisage dans l'app RENDUE (le vrai `dist/` ou un serveur de
//  développement BANC_URL, base INVENTÉE de design-passe, garde réseau), DANS le parent d'un vrai bouton de l'écran (les mêmes
//  règles de cascade s'appliquent), et compare les boîtes :
//    O1 · chaque bouton occupé a EXACTEMENT la boîte (largeur, hauteur, à 0,5 px) du même bouton au repos ;
//    O2 · la roue est visible (≥ 12 px, animée sauf « mouvement réduit ») et tient DANS la boîte du bouton ;
//    O3 · occupé, le bouton reste nommé pour le lecteur d'écran (son libellé n'est pas retiré de l'arbre d'accessibilité) ;
//    O4 · un bouton DESTRUCTIF armé (1er toucher : « Confirmer la suppression ») garde la boîte du bouton au repos, et ne
//         montre QUE la phrase de confirmation (l'autre libellé, posé dessous, est invisible).
//  Variantes : plein, teinte, texte, destructif × avec et sans icône, plus le lien (`BoutonBase href`) ; 390 tactile et 1512,
//  clair et sombre, sur Ventes (un écran riche en boutons) et Aujourd'hui.
//
//    node scripts/bancs/bouton-occupe-immobile.cjs   (BANC_DIST=<dist> · BANC_URL=<serveur de dév> · LARGEURS · THEMES · ECRANS)
//    CSS_SOURCE=1 : les règles du lot (natif.css) posées dans leur couche sur un build d'avant (machine qui ne peut pas construire).
//    MUTATION=avant : le balisage d'AVANT (roue à la place de l'icône, ajoutée sans icône) — le banc doit rougir.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const R = path.join(__dirname, '..', '..');
const NM = [path.join(R, 'node_modules'), path.join(R, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
const esbuild = require(path.join(NM, 'esbuild'));
const P = require('./design-passe.cjs');
const E = require('./ecrans-verre-2.cjs');

const ESSAIS = Number(process.env.ESSAIS || 5);   // un onglet tué par une machine saturée (mémoire) est rejoué, jamais compté vert
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const ECRANS = liste('ECRANS', 'ventes,journee');
const MUT = process.env.MUTATION || '';
const CSS_SOURCE = (() => {
  if (process.env.CSS_SOURCE !== '1') return '';
  const t = fs.readFileSync(path.join(R, 'src', 'natif', 'natif.css'), 'utf8');
  const a = t.indexOf('/* (28 déc., v18-visuel'), b = t.indexOf('\n  .n-bouton-icone-seule {', a);
  if (a < 0 || b < 0) throw new Error('CSS_SOURCE : règles du lot introuvables dans natif.css');
  // et la règle de l'armé de v3.css, dans SA couche (`vrm-v3`)
  const v = fs.readFileSync(path.join(R, 'src', 'natif', 'v3.css'), 'utf8');
  const c = v.indexOf('/* (28 déc., v18-visuel) armé'), d = c < 0 ? -1 : v.indexOf('}', v.indexOf('[data-n-arme]', c));
  if (c < 0 || d < 0) throw new Error('CSS_SOURCE : règle de l’armé introuvable dans v3.css');
  return { natif: t.slice(a, b), v3: v.slice(c, d + 1) };
})();

// Le balisage d'AVANT, mot pour mot (la mutation le remet).
const AVANT = [
  ['src/natif/Bouton.jsx', /\{icone \? <span className="n-bouton-icone" aria-hidden="true" data-n-occupe=\{occupe \? '' : undefined\}>\{icone\}\{occupe \? <span className="n-roue"\/> : null\}<\/span>\s*: \(occupe \? <span className="n-roue" data-n-roue-seule="" aria-hidden="true"\/> : null\)\}/,
    '{occupe ? <span className="n-roue" aria-hidden="true"/> : (icone ? <span className="n-bouton-icone" aria-hidden="true">{icone}</span> : null)}'],
  ['src/natif/Bouton.jsx', /\{destructif\s*\? <span className="n-bouton-deux">.*?<\/span><\/span>\s*: libelle\}/s, '{libelle}'],
  ['src/natif/Bouton.jsx', "\n        data-n-roue-seule={occupe && !icone ? '' : undefined}", ''],
  ['src/composants/Bouton.jsx', " 'data-n-roue-seule': occupe && !ic ? '' : undefined,", ''],
  ['src/composants/Bouton.jsx', /\{ic \? <span className="n-bouton-icone" aria-hidden="true" data-n-occupe=\{occupe \? '' : undefined\}>\{ic\}\{occupe \? <span className="n-roue"\/> : null\}<\/span> : occupe \? <span className="n-roue" data-n-roue-seule="" aria-hidden="true"\/> : null\}/,
    '{occupe ? <span className="n-bouton-icone" aria-hidden="true"><span className="n-roue"/></span> : ic ? <span className="n-bouton-icone" aria-hidden="true">{ic}</span> : null}'],
];

async function construire() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-occupe-'));
  const src = (f) => JSON.stringify(path.join(R, 'src', f));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
export { Bouton } from ${src('natif/Bouton.jsx')};
export { BoutonBase } from ${src('composants/Bouton.jsx')};
import frApp from ${src('i18n/langues/fr.js')};
import { ajouterSourceApp } from ${src('i18n/index.js')};
ajouterSourceApp(frApp);
export const rendre = (el) => renderToStaticMarkup(el);
export { React };
`);
  let poses = 0;
  const plugins = [{ name: 'css-vide', setup(b) { b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'css' })); } }];
  if (MUT === 'avant') plugins.push({ name: 'avant', setup(b) {
    b.onLoad({ filter: /Bouton\.jsx$/ }, (a) => {
      const ms = AVANT.filter(([f]) => path.resolve(R, f) === path.resolve(a.path)); if (!ms.length) return undefined;
      let u = fs.readFileSync(a.path, 'utf8');
      for (const m of ms) { const v = u.replace(m[1], m[2]); if (v !== u) poses++; u = v; }
      return { contents: u, loader: 'jsx' };
    });
  } });
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outfile: path.join(dir, 'sortie.cjs'), format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.js': 'jsx' }, nodePaths: [NM], logLevel: 'silent', plugins, define: { 'process.env.NODE_ENV': '"production"' } });
  const M = require(path.join(dir, 'sortie.cjs'));
  fs.rmSync(dir, { recursive: true, force: true });
  if (MUT === 'avant' && poses < AVANT.length) throw new Error(`MUTATION=avant : ${poses}/${AVANT.length} balisages remis — le motif a changé, la mutation ne prouve rien`);
  return M;
}

// Les cas : [nom, élément au repos, élément occupé].
function cas(M) {
  const h = M.React.createElement;
  const ic = h('svg', { width: 20, height: 20, viewBox: '0 0 20 20' }, h('rect', { x: 3, y: 3, width: 14, height: 14, rx: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }));
  const l = [];
  for (const variante of ['plein', 'teinte', 'texte', 'destructif']) for (const avecIcone of [true, false]) {
    const p = { variante, icone: avecIcone ? ic : null, ajuste: true };
    l.push([`Bouton ${variante}${avecIcone ? ' + icône' : ''}`, h(M.Bouton, p, 'Imprimer les bordereaux'), h(M.Bouton, { ...p, chargement: true }, 'Imprimer les bordereaux')]);
  }
  for (const icone of ['printer', null]) {
    const p = { variante: 'secondaire', href: 'https://vrm.center/aide', icone };
    l.push([`BoutonBase lien${icone ? ' + icône' : ''}`, h(M.BoutonBase, p, 'Ouvrir le bordereau'), h(M.BoutonBase, { ...p, occupe: true }, 'Ouvrir le bordereau')]);
  }
  const sortie = l.map(([nom, a, b]) => ({ nom, repos: M.rendre(a), occupe: M.rendre(b) }));
  // Destructif ARMÉ (1er toucher : « Confirmer ? ») : React pose `data-n-arme="1"` sur le bouton ; le balisage d'avant
  // remplaçait aussi le libellé par la phrase de confirmation (rendue ici telle que React l'écrivait).
  for (const avecIcone of [true, false]) {
    const p = { variante: 'destructif', icone: avecIcone ? ic : null, ajuste: true, confirmation: 'Confirmer la suppression' };
    const repos = M.rendre(h(M.Bouton, p, 'Supprimer'));
    let arme = repos.replace('<button ', '<button data-n-arme="1" ');
    if (!/n-bouton-deux/.test(repos)) arme = arme.replace('>Supprimer<', '>Confirmer la suppression<');
    sortie.push({ nom: `Bouton destructif armé${avecIcone ? ' + icône' : ''}`, repos, occupe: arme, arme: true });
  }
  return sortie;
}

function mesurerDansPage(CAS) {
  // Le parent d'un vrai bouton visible de l'écran (hors feuille, hors barre fixe) : les règles de l'écran s'appliquent.
  const vrai = [...document.querySelectorAll('.vrm-main .n-bouton')].find((e) => e.getClientRects().length && !e.closest('.n-feuille, [role="dialog"], .n-barre-titre, .n-onglets'));
  const hote = (vrai && (vrai.closest('.n-bouton-bloc') || vrai).parentElement) || document.querySelector('.vrm-main') || document.body;
  const res = [];
  for (const c of CAS) {
    const boite = (html) => {
      const d = document.createElement('div'); d.setAttribute('data-banc-occupe', ''); d.style.cssText = 'display:block;width:100%;';
      d.innerHTML = html; hote.appendChild(d);
      const b = d.querySelector('button, a'); const r = b.getBoundingClientRect();
      const roue = b.querySelector('.n-roue'); let rr = null;
      if (roue) { const x = roue.getBoundingClientRect(); const cs = getComputedStyle(roue); rr = { w: x.width, h: x.height, dedans: x.left >= r.left - 0.5 && x.right <= r.right + 0.5 && x.top >= r.top - 0.5 && x.bottom <= r.bottom + 0.5, anim: cs.animationName, vis: cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.5 }; }
      const lib = b.querySelector('.n-bouton-libelle'); const cl = lib && getComputedStyle(lib);
      const nomme = !!(b.getAttribute('aria-label') || (lib && cl.display !== 'none' && cl.visibility !== 'hidden' && (lib.textContent || '').trim()));
      const o = { w: r.width, h: r.height, roue: rr, nomme, txt: (b.innerText || '').replace(/\s+/g, ' ').trim() };
      d.remove(); return o;
    };
    res.push({ nom: c.nom, arme: !!c.arme, repos: boite(c.repos), occupe: boite(c.occupe) });
  }
  return { hote: hote.className && String(hote.className).split(' ')[0], res };
}

(async () => {
  const M = await construire();
  const CAS = cas(M);
  // BALISAGE=1 : montre le balisage rendu de chaque cas (repos ⇒ occupé) et s'arrête, sans navigateur.
  if (process.env.BALISAGE === '1') { for (const c of CAS) console.log(`— ${c.nom}\n  ${c.repos}\n  ${c.occupe}`); return; }
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer();
  const ko = []; let n = 0;
  const dit = (ok, m) => { n++; if (!ok) { ko.push(m); console.log('❌ ' + m); } };
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const ec of ECRANS) {
      const nomCas = `${ec} ${W} ${th}`;
      for (let essai = 0; essai < ESSAIS; essai++) {
        let o;
        try {
          o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: E.baseFiches(), url: '/?tab=' + ec });
          await P.pret(o.pg).catch(() => {});
          await o.pg.waitForSelector('.vrm-main .n-bouton', { state: 'visible', timeout: 60000 }).catch(() => {});
          // CSS_SOURCE=1 (machine qui ne peut pas reconstruire) : les règles du lot, lues dans src/natif/natif.css, posées dans
          // LEUR couche (`vrm-natif`) par-dessus un build d'avant — la cascade du build d'après, à ces règles près. Dit au rapport.
          if (CSS_SOURCE) await o.pg.addStyleTag({ content: '@layer vrm-natif {\n' + CSS_SOURCE.natif + '\n}\n@layer vrm-v3 {\n' + CSS_SOURCE.v3 + '\n}' });
          const r = await o.pg.evaluate(mesurerDansPage, CAS);
          for (const x of r.res) {
            const a = x.repos, b = x.occupe;
            if (x.arme) dit(/Confirmer la suppression/.test(b.txt) && !/Supprimer/.test(b.txt) && /Supprimer/.test(a.txt) && !/Confirmer/.test(a.txt), `O4 ${nomCas} · ${x.nom} : textes vus « ${a.txt} » ⇒ « ${b.txt} »`);
            dit(Math.abs(a.w - b.w) <= 0.5 && Math.abs(a.h - b.h) <= 0.5, `${x.arme ? 'O4' : 'O1'} ${nomCas} · ${x.nom} : ${x.arme ? 'armé' : 'occupé'} ${b.w.toFixed(1)}×${b.h.toFixed(1)} ≠ repos ${a.w.toFixed(1)}×${a.h.toFixed(1)} (dans .${r.hote})`);
            if (!x.arme) dit(!!b.roue && b.roue.w >= 12 && b.roue.h >= 12 && b.roue.dedans && b.roue.vis && b.roue.anim !== 'none', `O2 ${nomCas} · ${x.nom} : roue ${JSON.stringify(b.roue)}`);
            dit(b.nomme, `O3 ${nomCas} · ${x.nom} : occupé, le bouton n'a plus de nom`);
          }
          console.log(`· ${nomCas} : ${r.res.length} boutons comparés dans .${r.hote}`);
          break;
        } catch (e) {
          if (essai < ESSAIS - 1 && /crash|closed|Target/i.test(String(e.message || e))) { await nav.close().catch(() => {}); nav = await lancer(); continue; }
          dit(false, `${nomCas} · ouverture : ${String(e.message || e).slice(0, 160)}`); break;
        } finally { if (o) await o.ctx.close().catch(() => {}); }
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${n} contrôles · ${ko.length} rouge(s)${MUT ? ' · MUTATION=' + MUT : ''}${CSS_SOURCE ? ' · CSS_SOURCE (règles du lot posées sur ' + (process.env.BANC_DIST || 'dist') + ')' : ''}`);
  if (ko.length) { process.exitCode = 1; console.log('❌ un bouton change de taille, perd sa roue ou son nom quand il travaille.'); }
  else console.log('✅ Un bouton qui travaille garde sa taille exacte, montre sa roue et reste nommé.');
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exitCode = 1; });
