// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « OÙ EST LA PAIRE ? » (1er déc., lot ou-est-la-paire) — src/ouEstLaPaire.js
//
//  Exécute le VRAI module (importé, pas recopié) et juge ce qu'il REND :
//   · « même avec 50 paires identiques » (§2.4) : 50 fiches au MÊME titre, 50 N°, 50 cases — chaque N° rend SA case,
//     jamais celle d'une autre (le titre n'est lu nulle part) ; « 007 » = « 7 » (l'identité `cleNum`) ;
//   · « pas su » se dit : sans N° ⇒ 'sansNumero' ; N° sans case ⇒ 'pasRange' ; aucun meuble ⇒ 'rienRange' ; meuble
//     disparu ⇒ 'meubleAbsent' ; case hors du meuble ⇒ 'horsMeuble' ; N° porté par deux paires ⇒ 'doublon' (aucune case) ;
//   · le mini-plan allume la BONNE case (et une seule) ;
//   · les écrans appellent `demanderOuEst` avec un N° trouvé par identité (r.num, num, e.numero, p.num) — jamais un titre ;
//     l'app lit les cases, les meubles et les N° en double (la lecture de « la paire à sortir »).
//  `--prouve` : réaffaiblit chaque règle tour à tour (copie du module) et exige le rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'ouEstLaPaire.js');

const MUTATIONS = {
  'doublon-ignore': ["const e = emplacementDe(n, { slots: estObjet(slots) ? slots : {}, meubles: ms, doublons, cle });", "const e = emplacementDe(n, { slots: estObjet(slots) ? slots : {}, meubles: ms, doublons: null, cle });"],
  'sans-numero-devine': ["if (!k) return { num: '', cle: '', lieu: null, raison: 'sansNumero', plan: null, aide: null };", "if (!k) return ouEstLaPaire('1', { slots, meubles, doublons, cle });"],
  'rien-range-confondu': ["!ms.length && e.raison !== 'doublon' ? 'rienRange' : e.raison", "e.raison"],
  'sans-plan': ["plan: planAutour(e.lieu, slots, { max: 6 })", "plan: null"],
};

async function verifier(fichier) {
  let ko = 0; const out = [];
  const dit = (bon, quoi, d) => { if (!bon) ko++; out.push(`${bon ? 'OK  ' : 'KO  '}${quoi}${d ? ' — ' + d : ''}`); };
  // Le module importe src/paireASortir.js en relatif : la copie mutée vit À CÔTÉ de lui (même dossier).
  const M = await import(pathToFileURL(fichier).href + '?t=' + Date.now() + Math.random());
  // Deux meubles : une étagère 5 × 10 (50 cases) et un meuble vide. 50 paires au MÊME titre, N° 1…50, case i = N° − 1.
  const meubles = [{ id: 'm1', name: 'Étagère A', type: 'etagere', cols: 10, rows: 5 }, { id: 'm2', name: 'Bac', type: 'etagere', cols: 2, rows: 2 }];
  const slots = {};
  for (let n = 1; n <= 50; n++) slots[String(n)] = { m: 'm1', i: 50 - n };   // ordre inversé : la case ne se devine pas du rang
  let bons = 0;
  for (let n = 1; n <= 50; n++) {
    const r = M.ouEstLaPaire(String(n), { slots, meubles });
    const i = 50 - n;
    if (r.lieu && r.lieu.meubleId === 'm1' && r.lieu.rangee === Math.floor(i / 10) + 1 && r.lieu.colonne === (i % 10) + 1) bons++;
  }
  dit(bons === 50, '50 paires identiques : chaque N° rend SA case', `${bons}/50`);
  const z = M.ouEstLaPaire('007', { slots, meubles });
  dit(!!z.lieu && z.lieu.i === 43, '« 007 » = « 7 » (identité cleNum)', z.lieu ? 'case ' + z.lieu.i : z.raison);
  dit(M.ouEstLaPaire('', { slots, meubles }).raison === 'sansNumero' && M.ouEstLaPaire(null, { slots, meubles }).lieu === null, 'sans N° ⇒ « sansNumero », aucune case');
  dit(M.ouEstLaPaire('77', { slots, meubles }).raison === 'pasRange', 'N° sans case ⇒ « pasRange »');
  dit(M.ouEstLaPaire('3', { slots, meubles: [] }).raison === 'rienRange', 'aucun meuble ⇒ « rienRange » (pas « jamais rangé »)');
  dit(M.ouEstLaPaire('3', { slots: { 3: { m: 'mX', i: 0 } }, meubles }).raison === 'meubleAbsent', 'meuble disparu ⇒ « meubleAbsent »');
  dit(M.ouEstLaPaire('3', { slots: { 3: { m: 'm2', i: 9 } }, meubles }).raison === 'horsMeuble', 'case hors du meuble ⇒ « horsMeuble »');
  const d = M.ouEstLaPaire('12', { slots, meubles, doublons: M.doublonsDe({ nums: ['012'] }) });
  dit(d.lieu === null && d.raison === 'doublon', 'N° en double ⇒ aucune case montrée (« doublon »)', d.raison || 'case montrée');
  const p = M.ouEstLaPaire('5', { slots, meubles });
  const cibles = p.plan ? p.plan.lignes.flatMap((l) => l.cases.filter((c) => c.etat === 'cible').map((c) => [c.r, c.c])) : [];
  dit(cibles.length === 1 && p.lieu && cibles[0][0] === p.lieu.rangee && cibles[0][1] === p.lieu.colonne, 'le mini-plan allume UNE case, la bonne', JSON.stringify(cibles));
  dit(!!p.aide && /^sortir\.aide\./.test(p.aide.cle), 'la phrase courte vient de `aideLieu` (clés sortir.aide.*)');
  return { ko, out };
}

function sources() {
  let ko = 0; const out = [];
  const dit = (bon, quoi) => { if (!bon) ko++; out.push(`${bon ? 'OK  ' : 'KO  '}${quoi}`); };
  const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const mod = sans(lire('src/ouEstLaPaire.js'));
  dit(!/titre|title/.test(mod.replace(/titre: typeof extra\.titre[^,]*,/, '')), 'le module ne lit aucun titre pour trouver une place');
  const appels = [['src/natif/ecrans/Ventes.jsx', /demanderOuEst\(r\.num\b/g, 2], ['src/natif/PopEvenements.jsx', /demanderOuEst\(e\.numero\b/g, 1],
    ['src/FichePaire.jsx', /demanderOuEst\(p\.num\b/g, 1], ['src/ecrans/Comptabilite.jsx', /demanderOuEst\(num\b/g, 2]];
  for (const [f, re, n] of appels) {
    const t = sans(lire(f)); const vus = (t.match(re) || []).length; const tous = (t.match(/demanderOuEst\(/g) || []).length;
    dit(vus >= n && vus === tous, `${f} : « Où est-elle ? » ouvert par le N° (identité) — ${vus}/${tous}`);
  }
  const app = sans(lire('src/App.jsx'));
  dit(/const lireOuEst = \(\) => \(\{ slots: lireObjet\('vrm_slots'\)/.test(app) && /load\('vrm_meubles'/.test(app) && /doublonsOuEst\(load\('vrm_num_doublons'/.test(app), "l'app lit cases, meubles et N° en double");
  dit(/<OuEstLaPaireHote\b/.test(app), "l'hôte est monté (un composant jamais rendu ne lève rien, §4.11)");
  dit(!/n-oe-aide" data-oe-aide/.test(lire('src/OuEstLaPaire.jsx')) && !/data-oe-case="prise"\]/.test(lire('src/natif/ou-est.css')), 'la feuille ne redit pas les tuiles en phrase ; seule SA case se distingue sur le plan');
  dit(/React\.lazy\(\(\) => import\('\.\/OuEstLaPaire\.jsx'\)\)/.test(lire('src/OuEstLaPaireHote.jsx')), 'la feuille se charge à la demande (rien de plus au démarrage)');
  return { ko, out };
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  const r = await verifier(SRC); const s = sources();
  for (const l of [...r.out, ...s.out]) console.log(l);
  let ko = r.ko + s.ko;
  if (prouve) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, [a, b]] of Object.entries(MUTATIONS)) {
      if (!t0.includes(a)) { console.log(`KO  mutation ${nom} : ancre introuvable`); ko++; continue; }
      const f = path.join(R, 'src', `.ouEstLaPaire-mut-${process.pid}-${nom}.js`);
      fs.writeFileSync(f, t0.replace(a, b));
      try { const m = await verifier(f); console.log(`${m.ko ? 'OK  ' : 'KO  '}mutation ${nom} ⇒ ${m.ko ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`); if (!m.ko) ko++; }
      finally { try { fs.unlinkSync(f); } catch (_) {} }
    }
  }
  console.log(ko ? `❌ audit-ou-est-la-paire : ${ko} rouge(s)` : '✅ audit-ou-est-la-paire : tout est vert');
  process.exit(ko ? 1 : 0);
})();
