// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CHARGEMENT SANS ÉCRAN VIDE » (1er déc. — Julien : « jamais d'écran blanc ni de Chargement… nu ; des
//  squelettes à la forme exacte ; la copie locale tout de suite, avec Vu à hh:mm »).
//  Récit : docs/passation/2026-12-01-chargement-sans-vide.md. Le banc qui MESURE l'écran : scripts/bancs/chargement-sans-vide.cjs.
//
//    node scripts/audit-chargement-sans-vide.cjs
//
//  Ce que les RÈGLES doivent faire, exécutées (aucun libellé jugé) :
//   D1–D7 · public/demarrage-theme.js (exécuté dans un bac à sable) ne pose PLUS `data-vrm-boot-forme`, avec ou sans
//           session, quel que soit le lien (8 déc., décision de Julien : l'écran de démarrage est le mot VRM et sa barre
//           pour tous — scripts/audit-chargement-barre.cjs ; remplace « la forme de la coque » du 1er déc.) ;
//   H1–H3 · index.html ne porte plus le squelette de la coque (`data-boot-squelette`), ni ses styles ; l'écran de
//           démarrage reste muet de tout chiffre INVENTÉ (seul le pourcentage écrit par src/demarrage.js) ;
//   S1–S3 · src/demarrage.js `pageEnAttente` (la VRAIE règle, avec un faux DOM qui applique ses sélecteurs) : le squelette
//           d'un écran dans la coque ne retient plus l'écran de démarrage ; une racine vide, un morceau en route, la
//           vérification de confidentialité le retiennent toujours ;
//   C1–C2 · `heureCopie` (« Vu à hh:mm ») : l'heure locale, « » si l'instant n'est pas su — jamais une heure inventée.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };

// ── D : le script de thème, exécuté ──
const theme = fs.readFileSync(path.join(R, 'public', 'demarrage-theme.js'), 'utf8');
function poser({ ls = {}, chemin = '/', search = '' } = {}) {
  const attrs = {};
  const racine = { setAttribute: (k, v) => { attrs[k] = String(v); }, removeAttribute: (k) => { delete attrs[k]; }, getAttribute: (k) => attrs[k] };
  const store = { ...ls };
  const ctx = {
    window: {}, document: { documentElement: racine, querySelector: () => null, addEventListener: () => {} },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    location: { pathname: chemin, search }, URLSearchParams, Date, JSON, matchMedia: () => ({ matches: false }),
  };
  ctx.window = ctx; ctx.window.localStorage = ctx.localStorage; ctx.window.matchMedia = ctx.matchMedia;
  vm.runInNewContext(theme, ctx);
  return attrs['data-vrm-boot-forme'];
}
const session = { vrm_session: '{"x":1}' };
// (8 déc., décision de Julien : « on fait une barre de progression ») le squelette de la coque peint avant le JavaScript
// est RETIRÉ : plus aucune forme posée, pour personne (l'écran de démarrage est le mot VRM et sa barre). Les squelettes
// de la coque montée (src/Squelette.jsx) restent, S1 ci-dessous.
dit(poser({ ls: session }) === undefined, 'D1 session, sans lien ⇒ aucune forme (le mot VRM et sa barre)', poser({ ls: session }));
dit(poser({ ls: { vrm_acces_direct: '1' }, search: '?tab=ventes' }) === undefined, 'D2 ?tab=ventes ⇒ aucune forme', poser({ ls: { vrm_acces_direct: '1' }, search: '?tab=ventes' }));
dit(poser({ ls: session, search: '?tab=compta' }) === undefined, 'D3 ?tab=compta ⇒ aucune forme');
dit(poser({}) === undefined, 'D4 aucune session ⇒ rien', poser({}));
dit(poser({ ls: session, search: '?connexion=1' }) === undefined, 'D5 un lien d’un autre écran (connexion) ⇒ rien');
dit(poser({ ls: session, chemin: '/tarifs' }) === undefined, 'D6 une autre page que l’app ⇒ rien');
dit(poser({ ls: session, search: '?tab=settings' }) === undefined, 'D7 un écran sans forme connue ⇒ rien');

// ── H : plus de squelette dans index.html ──
const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const sansCommentaires = html.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
dit(!/data-boot-squelette/.test(sansCommentaires), 'H1 index.html ne porte plus le squelette de la coque (`data-boot-squelette`)');
dit(!/\.vrm-boot-sq\b|data-vrm-boot-forme/.test(sansCommentaires), 'H2 ni ses styles (`.vrm-boot-sq`, `data-vrm-boot-forme`)');
const boot = (/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
const sansPc = boot.replace(/<span class="vrm-boot-pc"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ');
dit(!!boot && !/\d/.test(sansPc), 'H3 l’écran de démarrage n’écrit aucun chiffre hors du pourcentage (rien n’est inventé)', sansPc.match(/\S*\d\S*/g));

// ── S : la règle de l'écran de démarrage, exécutée avec un faux DOM ──
(async () => {
  const { pageEnAttente } = await import(path.join(R, 'src', 'demarrage.js'));
  // Un faux nœud : ses attributs ; `querySelector` applique les sélecteurs simples de la règle ([a], [a="v"], :not([a])).
  const simple = (el, sel) => {
    const nots = [...sel.matchAll(/:not\(\[([\w-]+)(?:="([^"]*)")?\]\)/g)];
    const base = sel.replace(/:not\([^)]*\)/g, '');
    const m2 = base.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); if (!m2) throw new Error('sélecteur inconnu du banc : ' + sel);
    const a = (k, v) => (k in el.attrs) && (v === undefined || el.attrs[k] === v);
    return a(m2[1], m2[2]) && nots.every((n) => !a(n[1], n[2]));
  };
  const racine = (enfants) => ({ childElementCount: enfants.length, querySelector: (sel) => enfants.find((el) => sel.split(',').some((s) => simple(el, s.trim()))) || null });
  const squelette = { attrs: { 'data-squelette': 'journee', 'data-demarrage-attente': '' } };
  dit(pageEnAttente(racine([squelette])) === false, 'S1 le squelette d’un écran dans la coque ne retient plus l’écran de démarrage (la coque se montre)');
  dit(pageEnAttente(racine([])) === true && pageEnAttente(racine([{ attrs: { 'data-demarrage-attente': '' } }])) === true, 'S2 une racine vide, une attente sans forme (session pas lue) le retiennent');
  dit(pageEnAttente(racine([{ attrs: { 'data-demarrage-vrm': '' } }])) === true && pageEnAttente(racine([{ attrs: { 'data-confidentialite': 'verification' } }])) === true, 'S3 un morceau en route, la vérification de confidentialité le retiennent');

  // ── C : l'heure d'une copie ──
  // (absente sur le code d'avant : rapportée en rouge, pas un plantage)
  const { heureCopie: hc } = await import(path.join(R, 'src', 'copieEcran.js'));
  const heureCopie = typeof hc === 'function' ? hc : () => null;
  const t = new Date(2026, 11, 1, 9, 5).getTime();
  dit(heureCopie(t) === '09:05', 'C1 « Vu à 09:05 » : l’heure locale de la copie', heureCopie(t));
  dit(heureCopie(0) === '' && heureCopie(undefined) === '' && heureCopie('x') === '', 'C2 instant pas su ⇒ « » (la mention garde l’âge), jamais une heure inventée');

  console.log(`\n${rouges ? '❌' : '✅'} audit-chargement-sans-vide : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
