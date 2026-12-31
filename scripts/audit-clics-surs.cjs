// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CHAQUE CLIC FAIT CE QU'IL DIT, UNE FOIS » (28 déc., lot v18-clics-app) — src/clicsSurs.js
//  EXÉCUTE la vraie garde (posée sur une fenêtre de banc, des éléments de banc) et juge :
//   G1  posée par src/main.jsx AVANT l'app (import + appel, avant `ReactDOM`) ;
//   D1  souris : le second clic d'un double clic (`detail` 2) est arrêté AVANT l'app ; le premier passe ; le clavier (`detail` 0) passe ;
//   D2  doigt : un second toucher ≤ 350 ms et ≤ 24 px est arrêté ; à 500 ms ou à 40 px, il passe ;
//   D3  un champ, une case, un contrôle `data-repete`, un pas « − » ne sont jamais arrêtés ;
//   D5  l'instant d'un geste est son `timeStamp` (le geste), pas l'heure où la page occupée l'a traité ;
//   D4  le second APPUI d'un double clic (≤ 500 ms, ≤ 6 px après un clic sur un contrôle) est arrêté : un menu fermé « au toucher dehors » ne
//       se referme plus ; à 20 px, sur du texte (un mot à sélectionner), dans un champ : il passe ;
//   D6  doigt : un toucher qui agit AU RELÂCHÉ sans qu'aucun clic ne suive (la poignée d'une feuille) compte : le second toucher, 90 ms
//       après, est arrêté (appui et clic) ; le clic d'un toucher ordinaire (même `pointerId` que son relâché) passe ;
//   R1  souris appuyée sur un bouton REMPLACÉ pendant l'appui (même signature sous la souris) ⇒ refait UNE fois sur le neuf ;
//   R2  le clic du navigateur arrivé sur le bouton ⇒ rien n'est refait (jamais deux fois) ;
//   R3  la souris a glissé (> 8 px) ⇒ rien ; un bouton neuf d'une AUTRE signature ⇒ rien ; un bouton grisé ⇒ rien ;
//   R4  le doigt n'est pas rattrapé (src/toucherJuste.js garde le toucher juste).
//  `node scripts/audit-clics-surs.cjs --mutation=double|rattrape|second|glisse|appui|instant|relache|meme` : la règle réaffaiblie dans une copie ⇒ doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let ko = 0;
const dit = (ok, quoi) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}`); };

function copie() {
  const MUTS = {
    double: (t) => t.replace("if (e.pointerType !== 'touch' && e.detail >= 2) return true;", ''),
    second: (t) => t.replace('now - dernier.t <= DOUBLE_DOIGT_MS', 'false'),
    rattrape: (t) => t.replace('try { r.click(); } catch (_) { /* rien */ }', ''),
    appui: (t) => t.replace('e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();\n        appui = null;', 'appui = null;'),
    instant: (t) => t.replace(/const quand = \(e\) => \([^\n]*\);/, 'const quand = () => now();'),
    relache: (t) => t.replace("dernierClic = { t, x: e.clientX, y: e.clientY, type: 'touch', pid: e.pointerId };\n    }", '}').replace("dernierDoigt = { t, x: e.clientX, y: e.clientY, pid: e.pointerId };\n      }", '}'),
    meme: (t) => t.replace("if (e.pointerType === 'touch' && dernier && dernier.pid != null && e.pointerId === dernier.pid) return false;", ''),
    glisse: (t) => t.replace('if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > BOUGE_MAX_PX) return;', ''),
  };
  if (!MUT) return path.join(R, 'src');
  if (!MUTS[MUT]) { console.error('mutation inconnue'); process.exit(2); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'clics-surs-'));
  process.on('exit', () => fs.rmSync(d, { recursive: true, force: true }));
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  const t = fs.readFileSync(path.join(R, 'src', 'clicsSurs.js'), 'utf8'), m = MUTS[MUT](t);
  if (m === t) { console.error('❌ la mutation ne trouve pas sa règle'); process.exit(1); }
  fs.writeFileSync(path.join(d, 'clicsSurs.js'), m);
  fs.copyFileSync(path.join(R, 'src', 'toucherJuste.js'), path.join(d, 'toucherJuste.js'));
  return d;
}

// ── Un monde de banc : des éléments, une fenêtre, des écouteurs en capture ──
const SEL = /^(button|a|summary|input|select|textarea|label)$/;
function el(tag, { attrs = {}, texte = '', parent = null } = {}) {
  const e = { localName: tag, tagName: tag.toUpperCase(), textContent: texte, isConnected: true, disabled: false, clics: 0, parentElement: parent,
    attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })),
    getAttribute(n) { const a = this.attributes.find((x) => x.name === n); return a ? a.value : null; },
    hasAttribute(n) { return !!this.attributes.find((x) => x.name === n); },
    closest(sel) {
      for (let p = this; p; p = p.parentElement) {
        if (/data-repete/.test(sel) && (p.hasAttribute('data-repete') || p.hasAttribute('data-cp-touche'))) return p;
        if (/^\[data-repete\]/.test(sel)) continue;
        if (/\[inert\]/.test(sel) && sel.trim() === '[inert]') { if (p.hasAttribute('inert')) return p; continue; }
        if (/^(input|select|textarea|label|option)/.test(sel) && /^(input|select|textarea|label|option)$/.test(p.localName)) return p;
        if (/^button/.test(sel) && SEL.test(p.localName)) return p;
      }
      return null;
    },
    contains(x) { for (let p = x; p; p = p.parentElement) if (p === this) return true; return false; },
    click() { this.clics++; } };
  return e;
}
// (31 déc., rouge en CI) Un module NEUF par monde : `?Date.now()` rendait le même module à deux mondes créés dans la même milliseconde, et sa garde,
// déjà posée (`pose`), ne s'accrochait pas au second — aucun toucher arrêté. Un compteur ne se répète jamais.
let nMonde = 0;
async function monde(dossier) {
  const { poserClicsSurs, secondClic } = await import(path.join(dossier, 'clicsSurs.js') + '?m=' + (++nMonde));
  const ec = {};
  let sous = null;
  const win = { addEventListener: (t, f) => { (ec[t] ||= []).push(f); }, dispatchEvent() {}, document: { elementFromPoint: () => sous } };
  global.CustomEvent = class { constructor(n) { this.type = n; } };
  const oldWin = global.window; global.window = win;
  poserClicsSurs(win);
  global.window = oldWin;
  const ev = (type, o) => { const e = { type, isTrusted: true, button: 0, pointerType: 'mouse', detail: 1, clientX: 100, clientY: 100, arrete: false, preventDefault() {}, stopImmediatePropagation() { this.arrete = true; }, stopPropagation() {}, ...o }; for (const f of ec[type] || []) f(e); return e; };
  const attendre = () => new Promise((ok) => setTimeout(ok, 5));
  return { win, ev, poser: (x) => { sous = x; }, attendre, secondClic, etat: () => win.__vrmClicsSurs };
}

(async () => {
  const dossier = copie();
  // G1
  const main = fs.readFileSync(path.join(R, 'src', 'main.jsx'), 'utf8');
  const iImp = main.indexOf("import { poserClicsSurs } from './clicsSurs.js'"), iApp = main.indexOf('poserClicsSurs();'), iDom = main.indexOf("from 'react-dom/client'");
  dit(iImp >= 0 && iApp > iImp && iApp < iDom, 'G1 src/main.jsx pose la garde avant l’app (import + appel avant ReactDOM)');

  // D1–D3
  { const M = await monde(dossier); const b = el('button', { texte: 'Ouvrir' }); M.poser(b);
    const e1 = M.ev('click', { target: b, detail: 1 }); const e2 = M.ev('click', { target: b, detail: 2 }); const e0 = M.ev('click', { target: b, detail: 0 });
    dit(!e1.arrete, 'D1 souris : le premier clic passe');
    dit(e2.arrete, 'D1 souris : le second clic d’un double clic est arrêté avant l’app');
    dit(!e0.arrete, 'D1 le clavier (detail 0) passe');
    const t1 = M.ev('click', { target: b, pointerType: 'touch', detail: 1, clientX: 50, clientY: 50 });
    const t2 = M.ev('click', { target: b, pointerType: 'touch', detail: 1, clientX: 60, clientY: 55 });
    dit(!t1.arrete && t2.arrete, 'D2 doigt : un second toucher à 10 px, aussitôt, est arrêté');
    const now = 1000;
    dit(!M.secondClic({ pointerType: 'touch', detail: 1, clientX: 50, clientY: 50 }, { t: now - 500, x: 50, y: 50 }, now), 'D2 doigt : à 500 ms, le toucher passe');
    dit(!M.secondClic({ pointerType: 'touch', detail: 1, clientX: 90, clientY: 50 }, { t: now - 100, x: 50, y: 50 }, now), 'D2 doigt : à 40 px, le toucher passe');
    const champ = el('input'); const c2 = M.ev('click', { target: champ, detail: 2 });
    const rep = el('button', { attrs: { 'data-repete': '' }, texte: '+' }); const r2 = M.ev('click', { target: rep, detail: 2 });
    const lab = el('label'); const l2 = M.ev('click', { target: lab, detail: 3 });
    const pas = el('button', { texte: ' − ' }); const p2 = M.ev('click', { target: pas, detail: 2 });
    dit(!c2.arrete && !r2.arrete && !l2.arrete && !p2.arrete, 'D3 un champ, une étiquette, un contrôle data-repete, un pas « − » ne sont jamais arrêtés'); }

  // D4 : le second APPUI (un menu qui se ferme « au toucher dehors » se refermait avant même le clic)
  { const M = await monde(dossier); const b = el('button', { texte: 'Statut' }); const fond = el('div');
    M.ev('pointerdown', { target: b }); M.ev('click', { target: b, detail: 1 });
    const p2 = M.ev('pointerdown', { target: fond });
    dit(p2.arrete, 'D4 souris : le second appui d’un double clic (même sous un fond neuf) est arrêté avant l’app');
    const M2 = await monde(dossier); const b2 = el('button', { texte: 'Statut' });
    M2.ev('click', { target: b2, detail: 1 }); const loin = M2.ev('pointerdown', { target: b2, clientX: 120 });
    dit(!loin.arrete, 'D4 souris : un appui à 20 px passe');
    const M3 = await monde(dossier); const txt = el('p'); M3.ev('click', { target: txt, detail: 1 }); const mot = M3.ev('pointerdown', { target: txt });
    dit(!mot.arrete, 'D4 un double clic sur du texte (pas un contrôle) passe : il sélectionne un mot');
    const M4 = await monde(dossier); const b4 = el('button', { texte: 'Statut' }); const ch = el('input');
    M4.ev('click', { target: b4, detail: 1 }); const c4 = M4.ev('pointerdown', { target: ch });
    dit(!c4.arrete, 'D4 un appui dans un champ passe toujours'); }

  // D5 : l'instant d'un geste est celui du GESTE (`timeStamp`), pas celui où la page, occupée à se redessiner, a pu le traiter
  // (banc app-chaque-clic : touchers à 89 ms, traités à 957 ms d'écart — le second passait).
  { const M = await monde(dossier); const b = el('button', { texte: 'Fermer le menu' }); const fond = el('div');
    const base = 5000;
    const t1 = M.ev('click', { target: b, pointerType: 'touch', detail: 1, clientX: 50, clientY: 50, timeStamp: base });
    const vraie = performance.now.bind(performance), t0 = vraie(); performance.now = () => t0 + 420;   // la page occupée : traité 420 ms plus tard (l'horloge POSÉE, jamais un délai)
    const p2 = M.ev('pointerdown', { target: fond, pointerType: 'touch', clientX: 52, clientY: 50, timeStamp: base + 90 });
    const t2 = M.ev('click', { target: b, pointerType: 'touch', detail: 1, clientX: 52, clientY: 50, timeStamp: base + 95 });
    performance.now = vraie;
    dit(!t1.arrete && p2.arrete && t2.arrete, 'D5 doigt : le second toucher, fait 90 ms après mais traité 420 ms après, est arrêté (appui et clic)');
    const M2 = await monde(dossier); const b2 = el('button', { texte: 'Ouvrir' });
    M2.ev('click', { target: b2, pointerType: 'touch', detail: 1, clientX: 50, clientY: 50, timeStamp: base });
    const loin = M2.ev('click', { target: b2, pointerType: 'touch', detail: 1, clientX: 50, clientY: 50, timeStamp: base + 600 });
    dit(!loin.arrete, 'D5 doigt : un toucher FAIT 600 ms après passe, même traité aussitôt'); }

  // D6 : le toucher qui agit au relâché (la poignée d'une feuille la ferme au `pointerup`, aucun clic ne suit)
  { const M = await monde(dossier); const poignee = el('button', { texte: '' }); const dessous = el('button', { texte: 'Aide' }); const base = 8000;
    M.ev('pointerdown', { target: poignee, pointerType: 'touch', pointerId: 5, clientX: 195, clientY: 300, timeStamp: base });
    M.ev('pointerup', { target: poignee, pointerType: 'touch', pointerId: 5, clientX: 195, clientY: 300, timeStamp: base + 40 });
    const p2 = M.ev('pointerdown', { target: dessous, pointerType: 'touch', pointerId: 6, clientX: 196, clientY: 300, timeStamp: base + 90 });
    const c2 = M.ev('click', { target: dessous, pointerType: 'touch', pointerId: 6, detail: 1, clientX: 196, clientY: 300, timeStamp: base + 130 });
    dit(p2.arrete && c2.arrete, 'D6 doigt : après un toucher sans clic (poignée), le second toucher 90 ms après est arrêté (appui et clic)');
    const M2 = await monde(dossier); const b = el('button', { texte: 'Ouvrir' });
    M2.ev('pointerdown', { target: b, pointerType: 'touch', pointerId: 9, clientX: 50, clientY: 50, timeStamp: base });
    M2.ev('pointerup', { target: b, pointerType: 'touch', pointerId: 9, clientX: 50, clientY: 50, timeStamp: base + 60 });
    const c = M2.ev('click', { target: b, pointerType: 'touch', pointerId: 9, detail: 1, clientX: 50, clientY: 50, timeStamp: base + 62 });
    dit(!c.arrete, 'D6 doigt : le clic d’un toucher ordinaire (même pointerId que son relâché) passe');
    const loin = M2.ev('pointerdown', { target: b, pointerType: 'touch', pointerId: 10, clientX: 50, clientY: 50, timeStamp: base + 700 });
    dit(!loin.arrete, 'D6 doigt : un toucher fait 700 ms après passe'); }

  // R1–R4
  { const M = await monde(dossier); const vieux = el('button', { attrs: { 'data-x': 'a' }, texte: 'Disponible' }); const neuf = el('button', { attrs: { 'data-x': 'a' }, texte: 'Disponible' });
    M.poser(vieux); M.ev('pointerdown', { target: vieux }); vieux.isConnected = false; M.poser(neuf); M.ev('pointerup', { target: neuf }); await M.attendre();
    dit(neuf.clics === 1, `R1 bouton remplacé pendant l’appui (même signature) : refait une fois sur le neuf (${neuf.clics})`); }
  { const M = await monde(dossier); const vieux = el('button', { texte: 'Disponible' }); const neuf = el('button', { texte: 'Disponible' });
    M.poser(vieux); M.ev('pointerdown', { target: vieux }); vieux.isConnected = false; M.poser(neuf); M.ev('pointerup', { target: neuf }); M.ev('click', { target: neuf }); await M.attendre();
    dit(neuf.clics === 0, 'R2 le clic du navigateur arrivé sur le bouton : rien n’est refait'); }
  { const M = await monde(dossier); const b = el('button', { texte: 'Stock' });
    M.poser(b); M.ev('pointerdown', { target: b }); const ailleurs = el('div'); M.poser(ailleurs); M.ev('pointerup', { target: ailleurs, clientX: 140, clientY: 100 }); await M.attendre();
    dit(b.clics === 0, 'R3 la souris a glissé hors du bouton (40 px) : rien n’est refait'); }
  { const M = await monde(dossier); const b = el('button', { texte: 'Payer' }); const autre = el('button', { texte: 'Annuler' });
    M.poser(b); M.ev('pointerdown', { target: b }); b.isConnected = false; M.poser(autre); M.ev('pointerup', { target: autre }); await M.attendre();
    dit(autre.clics === 0 && b.clics === 0, 'R3 un bouton neuf d’une autre signature : rien n’est touché'); }
  { const M = await monde(dossier); const b = el('button', { texte: 'Envoyer' }); const neuf = el('button', { texte: 'Envoyer' }); neuf.disabled = true;
    M.poser(b); M.ev('pointerdown', { target: b }); b.isConnected = false; M.poser(neuf); M.ev('pointerup', { target: neuf }); await M.attendre();
    dit(neuf.clics === 0, 'R3 un bouton devenu grisé : rien n’est refait'); }
  { const M = await monde(dossier); const b = el('button', { texte: 'Disponible' }); const ailleurs = el('div');
    M.poser(b); M.ev('pointerdown', { target: b }); M.poser(ailleurs); M.ev('pointerup', { target: ailleurs }); await M.attendre();
    dit(b.clics === 1, `R1 bouton DÉCALÉ sous la souris pendant l’appui (souris immobile) : refait une fois (${b.clics})`); }
  { const M = await monde(dossier); const vieux = el('button', { texte: 'Disponible' }); const neuf = el('button', { texte: 'Disponible' });
    M.poser(vieux); M.ev('pointerdown', { target: vieux, pointerType: 'touch' }); vieux.isConnected = false; M.poser(neuf); M.ev('pointerup', { target: neuf, pointerType: 'touch' }); await M.attendre();
    dit(neuf.clics === 0, 'R4 le doigt n’est pas rattrapé (le navigateur vise au relâché)'); }

  console.log(ko ? `\naudit-clics-surs : ${ko} rouge(s)` : '\naudit-clics-surs : vert');
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 2; });
