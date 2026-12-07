// (7 déc.) Stock : l'écran ouvert AVANT le nuage adopte les cases du nuage — elles deviennent la base de la fusion
// par case (`relire`). Une case libérée ensuite ailleurs (sortie automatique) ne doit pas revenir à l'écran.
// Le vrai code d'src/ecrans/Stock.jsx est EXTRAIT et exécuté (rattrapage nuage + `relire`).
// node --test scripts/tests/stock-slots-rattrapage.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = fs.readFileSync(path.join(R, 'src/ecrans/Stock.jsx'), 'utf8');

function extrait() {
  const i = src.indexOf('React.useEffect(() => onCloudReady(() => {');
  assert.ok(i > 0, 'rattrapage nuage introuvable');
  const l = src.slice(i).split('\n').find((x) => x.trim().startsWith('setSlots('));
  const a = src.indexOf('const relire = () => {'), b = src.indexOf("window.addEventListener('vrm:stock-slots', relire);");
  assert.ok(a > 0 && b > a, 'relire introuvable');
  return { rattrapage: l.trim(), relire: src.slice(a, b) };
}

test('nuage arrivé après l’ouverture, puis une case libérée ailleurs ⇒ elle ne revient pas', () => {
  const { rattrapage, relire } = extrait();
  const appareil = { vrm_slots: { 42: { m: 'etag1', i: 3 }, 57: { m: 'etag1', i: 4 } } };
  const ctx = vm.createContext({
    load: (k, d) => (k in appareil ? JSON.parse(JSON.stringify(appareil[k])) : d),
    baseSlotsRef: { current: {} },     // figée au 1er rendu, écran vide
    slotsRef: { current: {} },
    etat: {},
    setJournal: () => {},
  });
  ctx.setSlots = (f) => { ctx.etat = typeof f === 'function' ? f(ctx.etat) : f; ctx.slotsRef.current = ctx.etat; };
  vm.runInContext(rattrapage, ctx);                              // le nuage arrive
  assert.deepEqual(Object.keys(ctx.etat).sort(), ['42', '57']);
  delete appareil.vrm_slots['42'];                               // sortie automatique : la N°42 part
  vm.runInContext(relire + '\nrelire();', ctx);                  // l'écran relit (`vrm:stock-slots`)
  assert.deepEqual(Object.keys(ctx.etat).sort(), ['57'], 'la case de la paire expédiée est revenue à l’écran');
});
