// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : L'OUTIL DE DÉCOUPE DU RENDU EST SÛR (lot C0, 5 déc.)
//        node scripts/audit-decouper-rendu.cjs [--prouve]
//
//  scripts/decouper-rendu.cjs sort le rendu d'un rôle de Comptabilite (docs/passation/2026-12-05-decoupe-comptabilite.md).
//  Sur une COPIE de src/App.jsx et src/ecrans/ (rien n'est écrit dans le dépôt) :
//   R1. les rôles achats, annonces, ventes se découpent (aucun refus) ;
//   R2. après les trois coupes, le texte de l'app recollé pour les audits (scripts/_source-app.cjs, `sourceAppCode`)
//       est IDENTIQUE, octet pour octet, à celui d'avant : les ≈ 530 audits qui lisent l'app voient le même code ;
//   R3. chaque module écrit et le Comptabilite retouché se lisent (Babel) ; chaque RenduX est rendu une fois, chargé
//       à la demande, et reçoit exactement les liaisons que son enfant lisait ;
//   R4. le rôle bordereaux est REFUSÉ (il réaffecte des liaisons du composant pendant le rendu) ;
//   R5. un enfant qui appelle un hook, qui réaffecte une liaison, qui lit une liaison réaffectée dans un geste, ou qui
//       n'est pas `{curSub==='rôle' && …}` est refusé (composants inventés) ;
//   R6. src/ecrans/Comptabilite.jsx du dépôt n'est pas touché.
//  `--prouve` : chaque mutation de l'outil (en copie) doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(RACINE, 'node_modules', '@babel') + '/';
const parser = require(NM + 'parser');

const MUTATIONS = {
  'hook-permis': ["if (c.type === 'Identifier' && /^use[A-Z]/.test(c.name)) refus.push(", "if (false) refus.push("],
  'reaffectation-permise': ["if (b && !dansCont(b.identifier) && dansComp(b.scope)) refus.push(`réaffecte", "if (false) refus.push(`réaffecte"],
  'geste-permis': ["if (cv.getFunctionParent() !== comp) refus.push(", "if (false) refus.push("],
  'role-ignore': ["if (!roleOk || cont.node.expression.type !== 'LogicalExpression') refus.push(", "if (false) refus.push("],
  'liaison-oubliee': ["return { ast, comp, cont, refus: [...new Set(refus)], libres: [...libres.keys()].sort(),", "return { ast, comp, cont, refus: [...new Set(refus)], libres: [...libres.keys()].sort().slice(1),"],
  'enfant-modifie': ["const texteEnfant = src.slice(a.cont.node.start, a.cont.node.end);", "const texteEnfant = src.slice(a.cont.node.start, a.cont.node.end).replace('className=', 'class=');"],
};

if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const [nom, [de, vers]] of Object.entries(MUTATIONS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rendu-mut-'));
    fs.mkdirSync(path.join(tmp, 'scripts'));
    for (const f of ['decouper-rendu.cjs', '_source-app.cjs', 'audit-decouper-rendu.cjs']) fs.copyFileSync(path.join(RACINE, 'scripts', f), path.join(tmp, 'scripts', f));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
    const p = path.join(tmp, 'scripts', 'decouper-rendu.cjs'); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(de, vers));
    const r = spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-decouper-rendu.cjs')], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: tmp } });
    const rouge = r.status !== 0;
    if (rouge) n++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const tous = Object.keys(MUTATIONS).length;
  console.log(n === tous ? `\n✅ audit-decouper-rendu --prouve : ${n}/${tous} mutations rouges` : `\n❌ audit-decouper-rendu --prouve : ${tous - n} mutation(s) verte(s)`);
  process.exit(n === tous ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 400) : '')); };
let outil, SA;
try { outil = require(path.join(RACINE, 'scripts', 'decouper-rendu.cjs')); SA = require(path.join(RACINE, 'scripts', '_source-app.cjs')); } catch (e) { dit(false, 'l’outil scripts/decouper-rendu.cjs existe', e.message); }
if (!outil || !SA || typeof SA.recollerRendus !== 'function') { if (outil) dit(false, '_source-app.cjs sait recoller un rendu découpé (recollerRendus)'); console.log(`\n❌ audit-decouper-rendu : ${ko} rouge(s)`); process.exit(1); }

const COMPTA = path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx');
const original = fs.readFileSync(COMPTA, 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rendu-'));
try {
  fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'src', 'App.jsx'), path.join(tmp, 'src', 'App.jsx'));
  fs.cpSync(path.join(RACINE, 'src', 'ecrans'), path.join(tmp, 'src', 'ecrans'), { recursive: true });
  const avant = SA.sourceAppCode(tmp);
  const cible = path.join(tmp, 'src', 'ecrans', 'Comptabilite.jsx');
  const ligneDe = (role) => { const l = fs.readFileSync(cible, 'utf8').split('\n'); const i = l.findIndex((x) => x.startsWith(`      {curSub==='${role}' && (`)); return i + 1; };
  const faits = [];
  for (const [role, mod] of [['achats', 'compta/RenduAchats.jsx'], ['annonces', 'compta/RenduAnnonces.jsx'], ['ventes', 'compta/RenduVentesColis.jsx']]) {
    const ligne = ligneDe(role);
    const lu = outil.analyser(fs.readFileSync(cible, 'utf8'), { composant: 'Comptabilite', role, ligne });
    const r = ligne > 0 ? outil.appliquer(cible, { composant: 'Comptabilite', role, ligne, module: mod }) : { refus: ['enfant introuvable'] };
    dit(!r.refus.length && r.ecrit, `R1 le rôle « ${role} » (ligne ${ligne}) se découpe vers ${mod}`, r.refus.join(' | '));
    if (!r.refus.length) faits.push({ role, mod, nom: r.nomRendu, libres: lu.libres });
  }
  const apres = SA.sourceAppCode(tmp);
  if (avant !== apres) { let i = 0; while (i < avant.length && avant[i] === apres[i]) i++; dit(false, 'R2 le texte recollé pour les audits est identique, octet pour octet', `premier écart à ${i} : «${avant.slice(i, i + 120)}» ≠ «${apres.slice(i, i + 120)}»`); }
  else dit(faits.length === 3, `R2 le texte recollé pour les audits est identique, octet pour octet (${avant.length} caractères, 3 rendus sortis)`);
  const lit = (f) => { try { parser.parse(fs.readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }); return true; } catch (e) { return e.message; } };
  const c2 = fs.readFileSync(cible, 'utf8');
  for (const f of faits) {
    const mAbs = path.join(tmp, 'src', 'ecrans', f.mod);
    const lm = lit(mAbs);
    dit(lm === true, `R3 ${f.mod} se lit (Babel)`, lm);
    const m = fs.readFileSync(mAbs, 'utf8');
    const appels = (c2.match(new RegExp('<' + f.nom + '\\b', 'g')) || []).length;
    const paresseux = c2.includes(`const ${f.nom} = aLaDemande(() => import('./${f.mod}')`);
    const recu = (/const \{ ([^}]*) \} = c;/.exec(m) || [])[1] || '';
    const passe = (new RegExp('<' + f.nom + ' c=\\{\\{ ([^}]*) \\}\\}/>').exec(c2) || [])[1] || '';
    dit(appels === 1 && paresseux && recu === f.libres.join(', ') && passe === recu, `R3 ${f.nom} : rendu une fois, chargé à la demande, reçoit les ${f.libres.length} liaisons que l'enfant lisait`, JSON.stringify({ appels, paresseux, egal: passe === recu }));
  }
  const lc = lit(cible);
  dit(lc === true, 'R3 Comptabilite.jsx retouché se lit (Babel)', lc);
  // R4 : bordereaux refusé (sur l'original).
  const lB = original.split('\n').findIndex((x) => x.startsWith("      {curSub==='bordereaux' && (")) + 1;
  const rb = outil.analyser(original, { composant: 'Comptabilite', role: 'bordereaux', ligne: lB });
  dit(lB > 0 && rb.refus.some((x) => /réaffecte/.test(x)), 'R4 le rôle « bordereaux » est refusé : il réaffecte des liaisons du composant pendant le rendu', rb.refus.join(' | '));
  // R5 : composants inventés.
  const cas = (corpsComp, enfant) => `import React from 'react';\nfunction C({ only }) {\n  const curSub = only;\n${corpsComp}\n  return (<>\n      ${enfant}\n  </>);\n}\n`;
  const juge = (src) => outil.analyser(src, { composant: 'C', role: 'x', ligne: src.split('\n').findIndex((l) => l.startsWith('      {')) + 1 });
  const t1 = juge(cas("  const [a, setA] = React.useState(0);", "{curSub==='x' && <div>{a}</div>}"));
  dit(!t1.refus.length && t1.libres.join(',') === 'a,curSub', 'R5 témoin : un enfant simple se découpe, il reçoit a et curSub', JSON.stringify(t1.refus || t1.libres));
  const t2 = juge(cas('', "{curSub==='x' && (() => { const v = useMemoFaux(1); return <div>{v}</div>; })()}"));
  dit(t2.refus.some((x) => /hook/.test(x)), 'R5 un enfant qui appelle un hook est refusé', JSON.stringify(t2.refus));
  const t3 = juge(cas('  let n = 0;', "{curSub==='x' && <div>{(n = 2)}</div>}"));
  dit(t3.refus.some((x) => /réaffecte n/.test(x)), 'R5 un enfant qui réaffecte une liaison du composant est refusé', JSON.stringify(t3.refus));
  const t4 = juge(cas('  let m = 0;\n  const geste = () => { m = 1; };', "{curSub==='x' && <button onClick={() => alert(m)}>{m}</button>}"));
  dit(t4.refus.some((x) => /m est réaffectée hors du rendu/.test(x)), 'R5 un enfant qui lit une liaison réaffectée dans un geste est refusé', JSON.stringify(t4.refus));
  const t5 = juge(cas('', "{curSub==='y' && <div/>}"));
  const t6 = juge(cas('  const ok = true;', "{ok && curSub==='x' && <div/>}"));
  dit(t5.refus.length > 0 && t6.refus.length > 0, 'R5 un enfant d’un autre rôle, ou dont le rôle n’est pas la première condition, est refusé', JSON.stringify([t5.refus, t6.refus]));
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
dit(fs.readFileSync(COMPTA, 'utf8') === original && !fs.existsSync(path.join(RACINE, 'src', 'ecrans', 'compta', 'RenduAchats.jsx')), 'R6 le dépôt n’est pas touché (l’essai se fait sur une copie)');
console.log(`\n${ko ? '❌' : '✅'} audit-decouper-rendu : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
