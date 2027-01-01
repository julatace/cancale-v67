// ══ AUDIT — LA CROIX QUI NE FERMAIT PAS (26 déc.) ══ Deux feuilles empilées (« Créer une annonce » + l'appareil photo) démontées ENSEMBLE.
// Exécute le VRAI bloc « feuilles et retour » d'App.jsx sur un historique de navigateur fidèle : `back()` ASYNCHRONE (popstate après),
// `state` inchangé tant que le retour n'a pas eu lieu. `--src <App.jsx>` : le code d'avant. Mutation intégrée : la règle retirée ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const i = process.argv.indexOf('--src'); const F = i > 0 ? process.argv[i + 1] : path.join(__dirname, '..', 'src', 'App.jsx');
const src = fs.readFileSync(F, 'utf8');
const de = src.indexOf('const _histoOnglet = '), a = src.indexOf('poserFermeAuRetour(FermeAuRetour);');
const bloc = src.slice(de, a);
function monter(code) {
  const ec = {}, pile = [{ vrmTab: 'journee' }, { vrmTab: 'annonces' }]; let pos = 1, onglets = 0, effets = [];
  const file = []; const setT = (f, ms) => { if ((ms || 0) < 1000) file.push(f); return file.length; };
  const history = { get state() { return pile[pos]; }, pushState(s) { pile.length = ++pos; pile[pos] = s; }, replaceState(s) { pile[pos] = s; },
    back() { file.push(() => { if (pos > 0) { pos--; const e = { state: pile[pos] }; for (const f of ec.popstate || []) f(e); } }); } };
  const window = { history, addEventListener: (t, f) => { (ec[t] = ec[t] || []).push(f); } };
  const ctx = vm.createContext({ window, console, setTimeout: setT, clearTimeout() {}, Date, React: { useRef: (v) => ({ current: v }), useEffect: (f) => effets.push(f) } });
  vm.runInContext(`let _idFeuille = 0; const _feuillesOuvertes = []; const _notifierFeuilles = () => {}; const adopterFeuille = () => () => {};   /* (1er janv.) le tirer vers le bas : jugé par le banc des feuilles */\n${code}\nglobalThis.FAR = FermeAuRetour; globalThis.vivantes = () => _feuillesOuvertes.length;`, ctx);
  (ec.popstate = ec.popstate || []);
  const ouvrir = (fermer) => { effets = []; ctx.FAR({ fermer }); return effets.map((f) => f())[0]; };
  // la coque : un retour qui n'est pas celui d'une feuille change d'onglet
  const coque = () => ec.popstate.push((e) => { if (window.__vrmPopFeuille === e) return; if (e.state && e.state.vrmFeuille) return; if (e.state && e.state.vrmTab !== 'annonces') onglets++; });
  const vide = () => { let n = 0; while (file.length && n++ < 200) file.shift()(); };
  return { ctx, ouvrir, coque, vide, etat: () => pile[pos], pos: () => pos, onglets: () => onglets, retour: () => { history.back(); vide(); } };
}
let ko = 0; const dit = (b, q, d, muet) => { if (!b) ko++; if (!muet) console.log(`  ${b ? '✅' : '❌'} ${q}${!b && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
function juger(code, muet) {
  ko = 0;
  { const m = monter(code); const f1 = m.ouvrir(() => {}); m.coque(); f1(); m.vide(); dit(m.pos() === 1 && !m.etat().vrmFeuille, 'X1. une feuille fermée retire SON entrée, et elle seule', [m.pos(), m.etat()], muet); }
  for (const [nom, ordre] of [['l’appareil puis la feuille', [1, 0]], ['la feuille puis l’appareil', [0, 1]]]) {
    const m = monter(code); const f = [m.ouvrir(() => {}), m.ouvrir(() => {})]; m.coque(); f[ordre[0]](); f[ordre[1]](); m.vide();
    dit(m.pos() === 1 && !m.etat().vrmFeuille && m.onglets() === 0, `X2. deux feuilles fermées ensemble (${nom}) : aucune entrée orpheline, l’onglet ne change pas`, { pos: m.pos(), etat: m.etat(), onglets: m.onglets() }, muet);
    let fermee = 0; const g = m.ouvrir(() => { fermee++; }); m.retour(); g(); m.vide();
    dit(fermee === 1 && m.pos() === 1 && m.onglets() === 0, `X3. … puis on rouvre : le retour ferme du premier coup, on reste sur Annonces (${nom})`, { fermee, pos: m.pos(), onglets: m.onglets() }, muet); }
  { const m = monter(code); let ferme = 0; const f1 = m.ouvrir(() => { ferme++; }); const f2 = m.ouvrir(() => {}); m.coque(); f2(); m.vide();
    dit(ferme === 0 && m.ctx.vivantes() === 1 && !!m.etat().vrmFeuille && m.pos() === 2, 'X4. seule celle du dessus se ferme : celle du dessous reste ouverte, avec son entrée', [ferme, m.pos()], muet); f1(); m.vide(); }
  return ko;
}
const n = juger(bloc, false);
console.log(`\n${n ? '❌' : '✅'} audit-croix-feuilles : ${n} rouge(s)`);
process.exit(n ? 1 : 0);
