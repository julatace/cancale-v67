// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « RELIER » — LA FEUILLE UNIQUE (12 déc. 2026, lot relier-simple)   node scripts/audit-relier-simple.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Pour relier les articles c'est assez compliqué. » Ce que cet audit tient, en EXÉCUTANT src/relier/feuilleRelier.js :
//   R1 ce qui est relié par identité vient en tête et n'est JAMAIS re-proposé (ni en suggestion, ni dans « Tous ») ;
//   R2 50 achats identiques, aucune meilleure (égalité) ⇒ aucune suggestion marquée « meilleure », « à égalité » dit ;
//   R3 une suggestion dont la clé n'est pas un élément reliable n'est pas montrée ; « Pas celui-ci » l'écarte ;
//   R4 la recherche trouve par mots du titre, par N°, par n° de transaction ; ne relie rien ;
//   R5 le module n'écrit rien (aucun appel de stockage, aucune fonction « relier ») ;
//   R6 la feuille (src/relier/FeuilleRelier.jsx) : `onRelier` n'est appelé QUE par le toucher de « Relier » d'une rangée, avec
//      CETTE rangée ; plus d'étape « Oui » ; l'app branche ce toucher sur l'écriture d'avant (`relierAchat` / `relierDepuisArticle`,
//      pilule « Annuler ») et sur un « Délier » annulable (`gesteVrm`).
// `--mutation` : chaque règle affaiblie dans une copie du module doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src/relier/feuilleRelier.js');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

async function charger(source) {
  const f = path.join(os.tmpdir(), `audit-relier-simple-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  // (18 déc.) le module importe src/relier/prochesRelier.js : ses imports relatifs pointent vers le vrai dossier.
  fs.writeFileSync(f, source.replace(/from '\.\/([^']+)'/g, (_, x) => `from '${pathToFileURL(path.join(path.dirname(SRC), x)).href}'`));
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

async function juger(M, { bavard = true } = {}) {
  let ok = 0, ko = 0;
  const dit = (c, m) => { if (c) ok++; else ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m); };
  const { sectionsRelier, correspond, TOUCHERS_POUR_RELIER } = M;
  // 50 achats identiques (même titre, même prix, même jour) + un relié par identité.
  const els = Array.from({ length: 50 }, (_, i) => ({ cle: String(9000 + i), titre: 'Adidas Handball Spezial bleu 42', prix: 25, t: 1700000000000 + i, site: 'Vinted' }));
  const relie = { cle: '8888', titre: 'Adidas Handball Spezial bleu 42', prix: 25, t: 1690000000000, site: 'Vinted' };
  const tous = [...els, relie];
  // R1
  const a = sectionsRelier({ elements: tous, certains: [relie], propositions: { meilleure: { cle: '8888' }, autres: [{ cle: '8888' }, { cle: '9001' }], egalite: false } });
  dit(a.certains.length === 1 && a.certains[0].cle === '8888', 'R1 le relié par identité est en tête (« Relié »)');
  dit(!a.suggestions.some((s) => (s.el && s.el.cle) === '8888') && !a.liste.some((x) => x.cle === '8888'), 'R1 … et n’est jamais re-proposé (ni suggestion, ni « Tous »)');
  dit(a.suggestions.length === 1 && a.suggestions[0].el.cle === '9001', 'R1 les autres suggestions restent');
  // R2
  const b = sectionsRelier({ elements: els, propositions: { meilleure: null, autres: els.slice(0, 3).map((x) => ({ cle: x.cle })), egalite: true } });
  dit(!b.suggestions.some((s) => s.meilleure), 'R2 50 identiques : aucune suggestion « meilleure » (rien n’est tranché par ressemblance)');
  dit(b.egalite === true, 'R2 … « à égalité » est dit');
  dit(b.liste.length === 47 && b.total === 47, `R2 … les 47 autres restent dans « Tous » (${b.liste.length})`);
  // R3
  const c = sectionsRelier({ elements: els.slice(0, 5), propositions: { meilleure: { cle: 'inconnu' }, autres: [{ cle: '9002' }, { cle: '9003' }] }, ecartes: new Set(['9002']) });
  dit(c.suggestions.every((s) => s.el && s.el.cle !== 'inconnu'), 'R3 une proposition hors des éléments reliables n’est pas montrée');
  dit(!c.suggestions.some((s) => (s.el && s.el.cle) === '9002') && c.suggestions.some((s) => (s.el && s.el.cle) === '9003'), 'R3 « Pas celui-ci » l’écarte, les autres restent');
  dit(!c.liste.some((x) => x.cle === '9003'), 'R3 une suggestion n’est pas répétée dans « Tous »');
  // R4
  const d = [{ cle: '111', titre: 'Nike Dunk Low panda', num: '57' }, { cle: '222', titre: 'Asics Gel Kayano 14', num: 'B12' }, { cle: '333', titre: 'Salomon XT-6 noir' }];
  dit(sectionsRelier({ elements: d, q: 'kayano' }).liste.map((x) => x.cle).join() === '222', 'R4 la recherche trouve par mot du titre');
  dit(sectionsRelier({ elements: d, q: 'N°57' }).liste.map((x) => x.cle).join() === '111', 'R4 … par N°');
  dit(sectionsRelier({ elements: d, q: '333' }).liste.map((x) => x.cle).join() === '333', 'R4 … par n° de transaction');
  dit(sectionsRelier({ elements: d, q: 'dunk salomon' }).liste.length === 0 && correspond(d[0], '') === true, 'R4 … tous les mots doivent correspondre ; vide = tout');
  dit(TOUCHERS_POUR_RELIER === 1, 'R4 un lien = UN toucher depuis la feuille ouverte');
  return { ok, ko };
}

(async () => {
  const brut = fs.readFileSync(SRC, 'utf8');
  if (process.argv.includes('--mutation')) {
    const mutations = [
      ['certains re-proposés', "if (!k || pris.has(k) || ec.has(k)", "if (!k || ec.has(k)"],
      ['écartés ignorés', "|| ec.has(k) ||", "||"],
      ['hors éléments montrés', "|| !parCle.has(k) ||", "||"],
      ['égalité tranchée', "meilleure: !!s._meilleure", "meilleure: true"],
      ['recherche ignorée', "restants.filter((x) => correspond(x, q))", "restants.filter(() => true)"],
      ['N° hors recherche', "[el && el.titre, n, n ? 'n' + n : '', n ? 'n°' + n : '', cleDe(el), el && el.site]", "[el && el.titre, el && el.site]"],
      ['deux touchers', 'export const TOUCHERS_POUR_RELIER = 1;', 'export const TOUCHERS_POUR_RELIER = 2;'],
    ];
    let vivantes = 0;
    for (const [nom, a, b] of mutations) {
      if (!brut.includes(a)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); vivantes++; continue; }
      let r; try { r = await juger(await charger(brut.replace(a, b)), { bavard: false }); } catch (e) { r = { ko: 1 }; }
      console.log((r.ko ? '✅ ' : '❌ ') + `mutation « ${nom} » ${r.ko ? 'tuée' : 'SURVIT'} (${r.ko} rouge(s))`);
      if (!r.ko) vivantes++;
    }
    process.exit(vivantes ? 1 : 0);
  }
  const { ok, ko } = await juger(await charger(brut));
  let k2 = 0, v2 = 0;
  const dit = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) k2++; else v2++; };
  // R5 — le module n'écrit rien.
  const mod = sansCommentaires(brut);
  dit(!/localStorage|\bsave\(|gesteVrm|setItem|fetch\(|relierAchat|onRelier/.test(mod), 'R5 le module ne fait que ranger : aucune écriture, aucun lien');
  // R6 — la feuille et son branchement.
  const F = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/relier/FeuilleRelier.jsx'), 'utf8'));
  const appels = F.match(/onRelier\(/g) || [];
  dit(appels.length === 1 && /const relier = async \(el\) => \{[\s\S]{0,500}?await onRelier\(el\)/.test(F) && /data-fr-relier=\{el\.cle\}[^\n]*onClick=\{\(\) => relier\(el\)\}/.test(F),
    'R6 « Relier » d’une rangée est le SEUL chemin vers `onRelier`, avec CETTE rangée');
  dit(!/data-la-oui|la\.oui|confirm/i.test(F), 'R6 plus d’étape « Oui » dans la feuille');
  const A = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  dit(/<FeuilleRelier[^>]*sens="achat"[\s\S]{0,1600}onRelier=\{\(el\)=>relierAchat\(el\.a\)\}/.test(A), 'R6 depuis un article : `relierAchat` (l’écriture d’avant, pilule « Annuler »)');
  dit(/<FeuilleRelier[^>]*sens="article"[\s\S]{0,1600}onRelier=\{\(el\)=>relierDepuisArticle\(el\.x\)\}/.test(A), 'R6 depuis un achat : `relierDepuisArticle`');
  dit(/const delierPickerGeste = \(\) => \{[\s\S]{0,600}gesteVrm\(tr\('rsf\.delie'\)/.test(A) && /const delierDepuisGeste = \(el\) => \{[\s\S]{0,600}gesteVrm\(tr\('rsf\.delie'\)/.test(A), 'R6 « Délier » est un geste annulable');
  dit(/const ok = confirmerLiaison\(a, cible\._saleTx/.test(A), 'R6 `relierAchat` passe toujours par `confirmerLiaison` (geste annulable, bénéfice, reçu)');
  const total = ko + k2;
  console.log(`\n${ok + v2} ✅ · ${total} ❌`);
  process.exit(total ? 1 : 0);
})();
