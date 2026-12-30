#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  VRM PROPOSE LE N°, IL ACCEPTE — OU « TOUJOURS ACCEPTER » (30 déc. 2026, décision de Julien)
//  « L'extension doit proposer le numéro. Et après, on choisit si on accepte tout le temps que VRM a attribué un numéro ou pas. »
//  Règle : src/numerosAccord.js ; réglage `vrm_numeros_accord` (ligne `vrm_reglages_auto`, src/reglagesAutoLigne.js) ;
//  passage de l'app (<numeros-accord> dans <numerotation-passage>, EXÉCUTÉ par _numerotation-vm.cjs) ; serveur et extension :
//  scripts/audit-v18-numeros.cjs (J, K).
//   A. la règle pure : défaut = proposer ; « toujours » ⇒ donner ; SON acceptation de CE N° ⇒ donner ; d'un autre N° ⇒ proposer.
//   B. la même règle dans la ligne des réglages (app = extension) : `reglageAutoNormalise` rend la même valeur que `accordAvec`.
//   C. le passage de l'app : par défaut rien n'est écrit ; « toujours » ⇒ comme avant ; une acceptation ⇒ CE N° ; un N° d'identité
//      (réservé à la publication) se pose sans accord ; le pool ne brûle pas un N° seulement proposé.
//   D. textes : 5 langues, « article » jamais « paire », aucune invitation à ÉCRIRE un N°.
//  `node scripts/audit-numeros-accord.cjs [racine]` (racine : un arbre d'avant, §6.1) · `--mutations`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const f = (x) => path.join(RACINE, x);
require('./_source-app.cjs').brancher();   // la lecture d'App.jsx rend le texte recollé (Comptabilite vit dans src/ecrans/)
let rouges = [], verts = 0, muet = false;
const dit = (c, m, d) => { if (c) verts++; else rouges.push(m); if (!muet) console.log(`${c ? '  ✓' : '  ✗'} ${m}${!c && d ? '  → ' + String(d).slice(0, 400) : ''}`); };

async function regle(chemin) {
  let R = null; try { R = await import('file://' + chemin); } catch (_) { R = null; }
  if (!R || typeof R.decisionNeufAccord !== 'function') { dit(false, 'A la règle « VRM propose, il accepte » existe (src/numerosAccord.js)'); return null; }
  const d = (accord, id, numero) => R.decisionNeufAccord({ accord, id, numero });
  dit(d(null, '3001', '8') === 'proposer' && d({}, '3001', '8') === 'proposer' && d('n’importe quoi', '3001', '8') === 'proposer', 'A1 par défaut (rien, illisible) ⇒ VRM PROPOSE');
  dit(d({ toujours: true }, '3001', '8') === 'donner', 'A2 « Toujours accepter » ⇒ donné');
  dit(d({ acceptes: { 3001: { n: '8', at: 1 } } }, '3001', '8') === 'donner' && d({ acceptes: { 3001: { n: '008', at: 1 } } }, '3001', '8') === 'donner', 'A3 SON acceptation de CE N° (« 008 » = « 8 ») ⇒ donné');
  dit(d({ acceptes: { 3001: { n: '9', at: 1 } } }, '3001', '8') === 'proposer' && d({ acceptes: { 3002: { n: '8', at: 1 } } }, '3001', '8') === 'proposer', 'A4 accepté un autre N°, ou pour une autre annonce ⇒ proposé (jamais un N° qu’il n’a pas vu)');
  const a = R.accordAvec(null, { accepter: { 3001: '8' } }, 100);
  dit(a.ok && a.valeur.toujours === false && a.valeur.acceptes[3001].n === '8', 'A5 accepter garde « Toujours » éteint', JSON.stringify(a));
  const b = R.accordAvec(a.valeur, { toujours: true }, 200);
  dit(b.ok && b.valeur.toujours === true && b.valeur.acceptes[3001].n === '8' && R.accordAvec(b.valeur, { toujours: false }, 300).valeur.toujours === false, 'A6 « Toujours » se règle dans les deux sens, les acceptations restent');
  dit(!R.accordAvec(null, { accepter: { 'abc': '8' } }).ok && !R.accordAvec(null, { accepter: { 3001: 'huit' } }).ok && !R.accordAvec(null, { toujours: 'oui' }).ok, 'A7 une forme inconnue est refusée (rien d’écrit)');
  let gros = null; for (let i = 0; i < 260; i++) gros = R.accordAvec(gros ? gros.valeur : null, { accepter: { [String(4000 + i)]: String(i + 1) } }, 1000 + i);
  dit(Object.keys(gros.valeur.acceptes).length === R.ACCEPTES_MAX && gros.valeur.acceptes[4259] && !gros.valeur.acceptes[4000], 'A8 les acceptations restent bornées (les plus récentes)');
  return R;
}

async function ligne(chemin, R) {
  let L = null; try { L = await import('file://' + chemin); } catch (_) { L = null; }
  if (!L || !L.REGLAGES_AUTO_CLES.includes('vrm_numeros_accord')) { dit(false, 'B le réglage vit dans la ligne des réglages (lu par l’extension et l’app)'); return; }
  if (!R) return;
  const cas = [[null, { accepter: { 3001: '8' } }], [{ v: 1, toujours: false, acceptes: { 3001: { n: '8', at: 5 } } }, { toujours: true }], [{ v: 1, toujours: true, acceptes: {} }, { toujours: false, accepter: { 3002: 'A12' } }], [null, { accepter: { x: '8' } }], [null, { toujours: 'oui' }]];
  let ok = true, faute = '';
  for (const [avant, dem] of cas) { const x = L.reglageAutoNormalise('vrm_numeros_accord', dem, avant, false, 777), y = R.accordAvec(avant, dem, 777);
    if (x.ok !== y.ok || (x.ok && JSON.stringify(x.valeur) !== JSON.stringify(y.valeur))) { ok = false; faute = JSON.stringify([dem, x, y]); } }
  dit(ok, 'B1 la ligne des réglages (app = extension) applique la même règle, sans confirmation à donner', faute);
  const bg = fs.readFileSync(f('vinted-sync-extension/background.js'), 'utf8'), src = fs.readFileSync(chemin, 'utf8');
  const bloc = (t) => { const a = t.indexOf('// <reglages-auto-ligne>'), b = t.indexOf('// </reglages-auto-ligne>'); return a < 0 || b < 0 ? null : t.slice(a, b); };
  dit(bloc(bg) === bloc(src), 'B2 le bloc est le même dans l’extension (audit-reglages-auto --recopie)');
}

async function passage(racine) {
  const { charger, passageAvec } = require('./_numerotation-vm.cjs');
  const L = await charger(racine);
  if (!L.corps) { dit(false, 'C le passage de la numérotation est lisible'); return; }
  let R = null; try { R = await import('file://' + path.join(racine, 'src/numerosAccord.js')); } catch (_) { R = null; }
  const it = (id, t) => ({ id, title: 'Basket blanche ' + id, photo: `https://images1.vinted.net/t/${id}/f800/${id}.jpeg`, t, _acc: { vinted_user_id: '111' } });
  const base = (store, x = {}) => ({ fiches: { 2001: { numero: '7', accountId: '111' } }, pool: [1, 2, 3, 7], items: [it('2001', 1000), it('3001', 2000), it('3002', 3000)], complets: { 111: true },
    store: { vrm_etiquetage_depart: { choix: 'oui', at: '2026-11-01T00:00:00.000Z' }, ...store }, ctx: R ? { decisionNeufAccord: R.decisionNeufAccord, CLE_ACCORD_NUM: R.CLE_ACCORD_NUM } : {}, ...x });
  const p0 = passageAvec(L, base({}));
  dit(!p0.erreur && !(p0.fiches[3001] && p0.fiches[3001].numero) && !(p0.fiches[3002] && p0.fiches[3002].numero) && !p0.nouveaux.length && !p0.pool.map(String).includes('8'),
    'C1 par défaut : aucun N° neuf écrit (VRM propose), aucun N° brûlé', JSON.stringify(p0.erreur || [p0.fiches, p0.pool]));
  const p1 = passageAvec(L, base({ vrm_numeros_accord: { v: 1, toujours: true } }));
  dit((p1.fiches[3001] || {}).numero === '8' && (p1.fiches[3002] || {}).numero === '9' && p1.nouveaux.length === 2, 'C2 « Toujours accepter » ⇒ numérotées seules, comme avant (8 puis 9)', JSON.stringify(p1.erreur || p1.fiches));
  const p2 = passageAvec(L, base({ vrm_numeros_accord: { v: 1, toujours: false, acceptes: { 3002: { n: '9', at: 1 } } } }));
  dit(!(p2.fiches[3001] || {}).numero && (p2.fiches[3002] || {}).numero === '9', 'C3 accepté N°9 pour 3002 seulement ⇒ 3002 reçoit 9, 3001 reste proposé (8 tenu pour lui)', JSON.stringify(p2.erreur || p2.fiches));
  const p3 = passageAvec(L, base({ vrm_numeros_accord: { v: 1, toujours: false, acceptes: { 3001: { n: '12', at: 1 } } } }));
  dit(!(p3.fiches[3001] || {}).numero, 'C4 accepté un N° qui n’est plus le prochain libre ⇒ rien', JSON.stringify(p3.fiches));
  const p4 = passageAvec(L, base({}, { reserves: { 3001: '5' } }));
  dit((p4.fiches[3001] || {}).numero === '5', 'C5 un N° d’IDENTITÉ (réservé pour CETTE annonce) se pose sans accord', JSON.stringify(p4.erreur || p4.fiches));
  const bD = base({ vrm_etiquetage_depart: { choix: 'oui', at: new Date(2600).toISOString(), arrivee: new Date(2500).toISOString() } }); bD.ctx = { ...bD.ctx, CLE_DEPART: 'vrm_etiquetage_depart' };
  const pD = passageAvec(L, bD);
  dit((pD.fiches[3001] || {}).numero === '8' && !(pD.fiches[3002] || {}).numero, 'C7 SON « Oui » au départ (« Numéroter mes articles ») vaut accord pour les articles déjà là ; celui publié après est proposé', JSON.stringify(pD.erreur || pD.fiches));
  const p5 = passageAvec(L, base({}, { moi: true }));
  dit(!p5.erreur && !(p5.fiches[3001] || {}).numero, 'C6 « je numérote moi-même » : inchangé (rien n’est donné)');
}

function textes() {
  const lire = (x) => { try { return fs.readFileSync(f(x), 'utf8'); } catch (_) { return ''; } };
  const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/numerosAccord30.js`));
  const cles = (t) => (t.match(/"na\.[a-zA-Z.]+"/g) || []).sort().join();
  dit(langues.every((t) => t && cles(t) === cles(langues[0])), 'D1 les textes de l’app en 5 langues, mêmes clés');
  const ui = lire('vinted-sync-extension/vrm-ui.js');
  const np = (ui.match(/^\s+np_[a-z0-9_]+: \{[^\n]+$/mg) || []);
  dit(np.length >= 10 && np.every((l) => /fr: /.test(l) && /en: /.test(l) && /es: /.test(l) && /it: /.test(l) && /de: /.test(l)), 'D2 les textes du panneau en 5 langues', np.length);
  const fr = langues[0] + np.map((l) => (/fr: ("[^"]*")/.exec(l) || [])[1] || '').join(' ');
  dit(!/paire/i.test(fr) && !/(écri[st]|à écrire|carton)/i.test(fr.replace(/attribu/g, '')), 'D3 « article », jamais « paire » ; aucune invitation à écrire un N° sur un carton');
}

const MUT = [
  ['src/numerosAccord.js', 'if (a.toujours) return \'donner\';', "if (true) return 'donner';", 'défaut = donner'],
  ['src/numerosAccord.js', "return x && k && cle(x.n) === k ? 'donner' : 'proposer';", "return x ? 'donner' : 'proposer';", 'acceptation d’un autre N° vaut'],
  ['src/ecrans/Comptabilite.jsx', "!== 'donner') { propositionsNum.push(", "=== 'jamais') { propositionsNum.push(", 'le passage ignore l’accord'],
  ['src/ecrans/Comptabilite.jsx', "if (!ouiDepart && decisionNeufAccord(", "if (decisionNeufAccord(", 'le « Oui » du départ ignoré'],
  ['src/ecrans/Comptabilite.jsx', "if (!num && !choisiSF && !(eaDec && eaDec.action === 'relier') && typeof decisionNeufAccord === 'function') {", "if (!choisiSF && !(eaDec && eaDec.action === 'relier') && typeof decisionNeufAccord === 'function') {", 'un N° d’identité attend l’accord'],
];

(async () => {
  console.log('règle'); const R = await regle(f('src/numerosAccord.js'));
  console.log('ligne'); await ligne(f('src/reglagesAutoLigne.js'), R);
  console.log('passage'); try { await passage(RACINE); } catch (e) { dit(false, 'passage : ' + e.message); }
  console.log('textes'); textes();
  const r0 = rouges.length; console.log(`\n${verts} verts, ${r0} rouge(s)`);
  let ratees = 0;
  if (process.argv.includes('--mutations')) for (const [fichier, a, b, nom] of MUT) {
    const src = fs.readFileSync(f(fichier), 'utf8'); if (src.split(a).length !== 2) { console.log('  ✗ ancre périmée : ' + nom); ratees++; continue; }
    const tmp = fs.mkdtempSync('/dev/shm/mut-na-'); fs.cpSync(f('src'), path.join(tmp, 'src'), { recursive: true }); fs.cpSync(f('vinted-sync-extension/background.js'), path.join(tmp, 'vinted-sync-extension/background.js'));
    fs.cpSync(f('vinted-sync-extension/vrm-ui.js'), path.join(tmp, 'vinted-sync-extension/vrm-ui.js')); try { fs.symlinkSync(f('node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
    fs.writeFileSync(path.join(tmp, fichier), src.replace(a, () => b));
    rouges = []; muet = true;
    try { const R2 = await regle(path.join(tmp, 'src/numerosAccord.js')); await passage(tmp); void R2; } catch (e) { rouges.push('lève ' + e.message); }
    muet = false; fs.rmSync(tmp, { recursive: true, force: true });
    if (!rouges.length) ratees++; console.log((rouges.length ? '  ✓ attrapée : ' : '  ✗ PASSE : ') + nom + (rouges.length ? '  (' + rouges[0].slice(0, 60) + ')' : ''));
  }
  process.exit(r0 || ratees ? 1 : 0);
})();
