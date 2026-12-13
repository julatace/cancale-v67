#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT « LE PARCOURS D'UN ARTICLE EN ATTENTE » (3 déc. 2026, lot photos-parcours) — EXÉCUTE
// src/enAttente/parcours.js sur des fiches INVENTÉES (aucun réseau), puis lit le câblage.
// Julien (3 déc.) : « un meilleur accompagnement, un meilleur suivi » ; « Le plus en bas […] il est même pas centré ».
//   P1  cinq étapes, dans l'ordre Photos → N° → Infos → Achat → Publier ; la 1re pas faite est « en cours » ;
//   P2  l'achat n'est « fait » que par SON lien (`buyFromId`) ou un prix SAISI — jamais par ressemblance (titre, marque) ;
//   P3  « Publier » n'est « fait » que sur une annonce RECONNUE par identité ; « J'ai posté » seul = « en cours » ;
//   P4  photos : rien de connu ⇒ « à faire » (jamais « fait » sur une supposition) ;
//   P5  50 fiches au MÊME titre et à la même marque, sans lien : aucune n'a l'achat « fait » ;
//   C1  le câblage : la frise et les pastilles sont rendues ; l'étape « Achat » ouvre le MÊME relier que la rangée du bloc ;
//   (7 déc.) C2 — le « + » dans la barre — retiré : depuis le 4 déc. (Julien : « mets le + en haut de la page à côté du Scan »)
//       la barre du bas est 5 onglets égaux, sans « + ».
// Lancer : node scripts/audit-photos-parcours.cjs [--prouve] (--prouve : chaque mutation doit rougir).
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');

const MUTS = {
  'achat-par-titre': ['src/enAttente/parcours.js', "achat: a.relie === true || a.etat === 'saisi',", "achat: a.relie === true || a.etat === 'saisi' || String(x.titre || '').length > 0,"],
  'poste-vaut-publie': ['src/enAttente/parcours.js', 'publier: reconnue === true,', 'publier: reconnue === true || !!x.posteAt,'],
  'photos-supposees': ['src/enAttente/parcours.js', 'photos: photosConnues(x, nPhotos) > 0 || reconnue === true || !!x.posteAt,', 'photos: true,'],
  'ordre-change': ['src/enAttente/parcours.js', "export const ETAPES = Object.freeze(['photos', 'numero', 'infos', 'achat', 'publier']);", "export const ETAPES = Object.freeze(['numero', 'photos', 'infos', 'achat', 'publier']);"],
  'frise-pas-rendue': ['src/enAttente/EnAttente.jsx', "<Frise parcours={parcours} onEtape={onEtape} attrs={{ 'data-ea-parcours': f.numero }}/>", ''],
  'achat-autre-chemin': ['src/enAttente/EnAttente.jsx', 'onMini={onMini} onRelier={() => ouvrirRelier(f)} onDelier={onDelier}/>', 'onMini={onMini} onRelier={null} onDelier={onDelier}/>'],
  // (8 déc., lot G) l'étape Achat qui ne mène plus au chemin de la rangée (`ouvrirRelier(f)`) doit rougir aussi.
  'frise-autre-chemin': ['src/enAttente/EnAttente.jsx', 'const relierAchat = () => ouvrirRelier(f);', 'const relierAchat = () => {};'],
};

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-'));
    try {
      for (const x of ['src', 'package.json']) fs.cpSync(path.join(R, x), path.join(d, x), { recursive: true });
      fs.mkdirSync(path.join(d, 'scripts')); fs.copyFileSync(__filename, path.join(d, 'scripts', 'audit-photos-parcours.cjs'));
      const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log(`  ⚠️  mutation ${nom} : texte introuvable`); continue; }
      fs.writeFileSync(p, s.replace(de, vers));
      let rouge = false; try { execFileSync('node', [path.join(d, 'scripts', 'audit-photos-parcours.cjs')], { stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log(`  ${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
      if (rouge) rouges++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(`\n${rouges}/${Object.keys(MUTS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTS).length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

(async () => {
  let P = null;
  try { P = await import(pathToFileURL(path.join(R, 'src/enAttente/parcours.js')).href); } catch (e) { dit(false, 'src/enAttente/parcours.js se charge', e.message); }
  if (P) {
    const etats = (p) => p.etapes.map((e) => e.etat[0]).join('');
    const vide = P.parcoursArticle({ numero: '41' });
    dit(JSON.stringify(vide.etapes.map((e) => e.cle)) === JSON.stringify(['photos', 'numero', 'infos', 'achat', 'publier']), 'P1 cinq étapes dans l\'ordre', vide.etapes.map((e) => e.cle));
    dit(vide.courante === 'photos' && vide.etapes[0].etat === 'en-cours' && vide.etapes[1].etat === 'fait', 'P1 rien de connu : Photos en cours, le N° fait', etats(vide));
    const base = { numero: '41', titre: 'Baskets montantes', prix: 45, depot: { photos: ['a', 'b'] } };
    const p1 = P.parcoursArticle(base);
    dit(p1.courante === 'achat' && p1.faites === 3, 'P1 photos + N° + infos ⇒ l\'achat est l\'étape en cours (3/5)', JSON.stringify(p1));
    dit(P.parcoursArticle({ ...base, buyFromId: '5551234567' }).etapes[3].etat === 'fait', 'P2 relié par SON achat ⇒ Achat fait');
    dit(P.parcoursArticle({ ...base, buyPrice: '22' }).etapes[3].etat === 'fait', 'P2 prix d\'achat SAISI ⇒ Achat fait');
    dit(P.parcoursArticle({ ...base, buyFrom: { title: 'Baskets montantes' } }).etapes[3].etat !== 'fait', 'P2 un instantané sans identité d\'achat ne vaut pas un lien');
    dit(P.parcoursArticle({ ...base, buyFromId: '12' }).etapes[3].etat !== 'fait', 'P2 un identifiant d\'achat illisible ne vaut pas un lien');
    const poste = P.parcoursArticle({ ...base, buyPrice: '22', posteAt: '2026-12-03T10:00:00Z' });
    dit(poste.etapes[4].etat === 'en-cours' && poste.faites === 4, 'P3 « J\'ai posté » sans annonce reconnue ⇒ Publier en cours, pas fait', etats(poste));
    dit(P.parcoursArticle({ ...base, buyPrice: '22' }, { reconnue: true }).faites === 5, 'P3 reconnue par identité ⇒ 5/5');
    dit(P.parcoursArticle({ numero: '41', titre: 'x', prix: 9 }).etapes[0].etat !== 'fait', 'P4 aucune photo connue ⇒ Photos pas fait');
    dit(P.parcoursArticle({ numero: '41' }, { nPhotos: 1 }).etapes[0].etat === 'fait', 'P4 une couverture lue ⇒ Photos fait');
    dit(P.parcoursArticle({ numero: '41' }, { reconnue: true }).etapes[0].etat === 'fait' && P.parcoursArticle({ numero: '41', posteAt: 'x' }).etapes[0].etat === 'fait', 'P4 posté ou reconnu ⇒ les photos ont été faites');
    dit(P.parcoursArticle({ numero: '41', titre: 'x' }).etapes[2].etat !== 'fait', 'P1 sans prix de vente ⇒ Infos pas fait');
    const cinquante = Array.from({ length: 50 }, (_, i) => P.parcoursArticle({ numero: String(100 + i), titre: 'Nike Dunk Low panda 42', marque: 'Nike', prix: 80, depot: { photos: ['p'] } }));
    dit(cinquante.every((p) => p.etapes[3].etat !== 'fait'), 'P5 50 fiches identiques sans lien : aucun achat coché seul');
  }
  const ea = sansCommentaires(lire('src/enAttente/EnAttente.jsx'));
  dit(/<Frise parcours=\{parcours\} onEtape=\{onEtape\}/.test(ea), 'C1 la frise est rendue dans la fiche');
  dit(/pastilleSous=\{<Pastilles parcours=\{parcoursDe\(f\)\}\/>\}/.test(ea), 'C1 les pastilles sont rendues sur chaque rangée du dossier');
  // (8 déc., lot G) La règle, pas l'orthographe : la rangée du bloc ET l'étape Achat passent par `ouvrirRelier(f)` (le câblage
  // direct de la rangée est celui qu'exige aussi audit-relier-attente D1).
  dit(/const relierAchat = \(\) => ouvrirRelier\(f\);/.test(ea) && /onRelier=\{(?:relierAchat|\(\) => ouvrirRelier\(f\))\}/.test(ea) && /cle === 'achat' && relierAchat/.test(ea), 'C1 l\'étape Achat ouvre le même relier que la rangée du bloc');
  dit(/<Apercu /.test(ea), 'C1 l\'aperçu de l\'annonce est rendu');
  console.log(`\n${ok} ✅  ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
