// ═══════════════════════════════════════════════════════════
//  AUDIT — LA PAGE TUÉE SE COMPTE, ET RIEN DE BLANC AU DÉMARRAGE (31 déc. 2026, écran blanc de Julien)
//   M  src/pageMorte.js EXÉCUTÉ : coupée à l'écran ⇒ comptée une fois ; rechargée, fermée, ou coupée en arrière-plan ⇒ jamais ; coupée
//      pendant un sélecteur de photos ⇒ comptée ; un onglet (pas installée) ⇒ rien d'écrit ; aucun contenu personnel ;
//   P  src/plantages.js : `silencieux` ne réveille pas le propriétaire ;
//   D  index.html : un fond sombre AVANT le premier script ; la forme de la coque ne cache plus « Recharger » pour toujours.
//  `--prouve` : chaque règle réaffaiblie ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'); const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), PROUVE = process.argv.includes('--prouve'); const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
async function charger(s) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-morte-')); const f = path.join(d, 'm.mjs'); fs.writeFileSync(f, s); try { return await import(pathToFileURL(f).href); } finally { fs.rmSync(d, { recursive: true, force: true }); } }
const cible = () => { const e = {}; return { e, addEventListener: (n, f) => { (e[n] = e[n] || []).push(f); }, removeEventListener: () => {}, tirer: (n, x) => (e[n] || []).forEach((f) => f(x || {})) }; };
function appareil() { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; }
function ouvrir(M, stock, o = {}) {
  const doc = Object.assign(cible(), { visibilityState: 'visible', querySelector: () => null, getElementsByTagName: () => ({ length: 1200 }), images: { length: 9 } }); const notes = []; let battre = null;
  const win = Object.assign(cible(), { setInterval: (f) => { battre = f; return 1; }, clearInterval: () => {} });
  M.suivrePage({ installee: o.installee !== false, ecran: () => o.ecran || 'annonces', noter: (e, c) => notes.push({ m: e.message, pile: e.stack, c }), win, doc, stock });
  const fichier = { target: { matches: (s) => /file/.test(s) } };
  return { notes, doc, win, battre: () => battre && battre(), cacher: () => { doc.visibilityState = 'hidden'; doc.tirer('visibilitychange'); }, montrer: () => { doc.visibilityState = 'visible'; doc.tirer('visibilitychange'); }, partir: () => win.tirer('pagehide'), choisir: () => doc.tirer('click', fichier), choisi: () => doc.tirer('change', fichier) };
}
async function verifier(src, ecrire) {
  let rouges = 0; const dit = (ok, q, d) => { if (!ok) rouges++; if (ecrire) console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok || d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 300))); };
  const M = await charger(src.page);
  const apres = (geste) => { const s = appareil(); const p = ouvrir(M, s, { ecran: 'annonces' }); geste(p); return { n: ouvrir(M, s).notes, s }; };
  const t = apres((p) => p.battre()); dit(t.n.length === 1 && t.n[0].c.origine === 'page-morte' && t.n[0].c.ecran === 'annonces' && t.n[0].c.silencieux === true && /1200 éléments · 9 photos/.test(t.n[0].pile), 'M coupée à l’écran ⇒ comptée au démarrage suivant, avec l’écran et la charge', t.n);
  { const s = appareil(); ouvrir(M, s).battre(); const b = ouvrir(M, s); b.partir(); dit(b.notes.length === 1 && ouvrir(M, s).notes.length === 0, 'M comptée UNE fois'); }
  dit(apres((p) => p.partir()).n.length === 0, 'M rechargée ou fermée proprement ⇒ rien'); dit(apres((p) => p.cacher()).n.length === 0, 'M coupée en arrière-plan ⇒ rien (la vie normale d’iOS)');
  dit(apres((p) => { p.choisir(); p.cacher(); }).n.length === 1, 'M coupée pendant un sélecteur de photos ⇒ comptée'); dit(apres((p) => { p.choisir(); p.cacher(); p.montrer(); p.choisi(); p.cacher(); }).n.length === 0, 'M photo choisie, puis arrière-plan ⇒ rien');
  { const s = appareil(); ouvrir(M, s, { installee: false }).battre(); dit(s.m.size === 0, 'M un onglet (pas installée) ⇒ rien d’écrit'); }
  dit(M.pageMorte({ etat: 'visible', at: Date.now() - 3 * 86400000, debut: 1 }) === null && M.pageMorte(null) === null && M.pageMorte({ etat: 'visible', at: 'x' }) === null, 'M trop vieux ou illisible ⇒ rien');
  { const x = M.pageMorte({ etat: 'visible', at: Date.now(), debut: Date.now() - 5000, ecran: 'ventes <b>Jeanne Exemple</b> 12,00 €' }); dit(x && !/[<> €,]/.test(x.ecran), 'M l’écran : un nom de code, jamais une phrase', x); }
  dit(/if \(!dExtension && !contexte\.silencieux\) passerAlerte\(/.test(src.plantages), 'P « silencieux » ne réveille pas le propriétaire'); dit(/suivrePage\(\{ installee: installeeIci\(\)/.test(src.main), 'P posé au démarrage, installée seulement');
  const iStyle = src.html.indexOf('<style>html[data-vrm-avant]{background:#0B0B0D}</style>'), iScript = src.html.search(/<script src=/);
  dit(/<html[^>]*data-vrm-avant=""/.test(src.html) && iStyle > 0 && iStyle < iScript, 'D un fond sombre AVANT le premier script'); dit(/removeAttribute\('data-vrm-avant'\)/.test(src.theme), 'D retiré quand le thème est posé');
  dit(!/html\[data-vrm-boot-forme\] #vrm-demarrage > \.vrm-boot-lent\{display:none\}/.test(src.html) && /html\[data-vrm-boot-forme\] #vrm-demarrage > \.vrm-boot-lent\{animation-delay:15s!important/.test(src.html), 'D « Recharger » revient sous la forme de la coque (15 s)');
  return rouges;
}
(async () => {
  const src = { page: lire('src/pageMorte.js'), plantages: lire('src/plantages.js'), main: lire('src/main.jsx'), html: lire('index.html'), theme: lire('public/demarrage-theme.js') };
  if (!PROUVE) { console.log('Audit — la page tuée se compte, rien de blanc au démarrage'); const r = await verifier(src, true); console.log(r ? `❌ ${r} rouge(s)` : '✅ tout tient'); process.exit(r ? 1 : 0); }
  const rep = (k, a, b) => { if (!src[k].includes(a)) throw new Error('mutation non appliquée : ' + a); return { ...src, [k]: src[k].split(a).join(b) }; }; let ok = true;
  for (const [n, m] of [['fermeture pas notée', rep('page', "ecrire('propre')", "voir()")], ['arrière-plan compté', rep('page', "if (!alEcran && !enPhoto) return null;", '')], ['à l’écran pas compté', rep('page', "x.etat === 'visible'", 'false')], ['sélecteur oublié', rep('page', 'fichier = Date.now(); voir();', '')],
    ['onglet compté', rep('page', 'if (!installee) return () => {};', '')], ['écran pas nettoyé', rep('page', ".replace(/[^a-z0-9_:.-]/gi, '')", '')], ['alerte bruyante', rep('plantages', ' && !contexte.silencieux', '')], ['blanc avant les scripts', rep('html', '<style>html[data-vrm-avant]{background:#0B0B0D}</style>', '')],
    ['Recharger caché', rep('html', '#vrm-demarrage > .vrm-boot-lent{animation-delay:15s!important;', '#vrm-demarrage > .vrm-boot-lent{display:none}x{')]]) { const r = await verifier(m, false); console.log(`${r ? '  ✅' : '  ❌'} mutation « ${n} » : ${r} rouge(s)`); if (!r) ok = false; }
  process.exit(ok ? 0 : 1);
})();
