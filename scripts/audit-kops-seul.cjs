#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « KOPS · ACHATS » (11 déc., ext. 5.615 `kopsbilan` — Julien : un compte connu SEULEMENT par Kops doit le dire,
//  « capté via Kops seulement », un compte d'ACHAT). Juge la RÈGLE de src/comptesKopsSeul.js (exécutée) et ses branchements :
//    S1 vu par Kops, aucun compte relié de cet identifiant ni de ce pseudo ⇒ 'kops' (VTools ⇒ 'vtools') ;
//    S2 même identifiant qu'un compte relié ⇒ false (pas « Kops seulement ») ;
//    S3 pseudo seul égal au pseudo d'un compte relié ⇒ null (ambigu : aucune étiquette plutôt qu'une fausse) ;
//    S4 une des deux listes pas lue ⇒ null ; un compte absent de l'outil ⇒ null ;
//    S5 l'app pose les listes LUES seulement ; les sélecteurs (ChoixCompte) et « Mes comptes » lisent la règle.
//  `--prouve` : chaque affaiblissement de la règle doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MOD = path.join(R, 'src', 'comptesKopsSeul.js');

async function juger(fichier, muet = false) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (!muet) console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  let M = null; try { M = await import(pathToFileURL(fichier).href + '?t=' + Date.now()); } catch (e) { M = null; }
  dit(!!(M && M.sourcesComptes && M.kopsSeul), 'S0 la règle existe (src/comptesKopsSeul.js)');
  if (!M || !M.sourcesComptes) return ko + 1;
  const directs = [{ vinted_user_id: '4001', login: 'boutique_a' }, { vinted_user_id: '4002', login: 'atelier_b' }];
  const tiers = [{ id: '7101', pseudo: 'achat_lea', via: 'kops' }, { id: '4001', pseudo: 'boutique_a', via: 'kops' }, { id: '', pseudo: 'atelier_b', via: 'kops' }, { id: '7202', pseudo: 'achat_vt', via: 'vtools' }, { id: '', pseudo: 'achat_seul', via: 'kops' }];
  const s = M.sourcesComptes(directs, tiers);
  const k = (q) => M.kopsSeul(s, q);
  dit(k({ id: '7101', nom: 'achat_lea' }) === 'kops' && k({ id: '7101' }) === 'kops' && k({ nom: 'achat_lea' }) === 'kops', 'S1 vu par Kops seulement ⇒ « Kops · achats »');
  dit(k({ id: '7202' }) === 'vtools', 'S1 vu par VTools seulement ⇒ « VTools · achats »');
  dit(k({ nom: 'achat_seul' }) === 'kops', 'S1 un pseudo seul que AUCUN compte relié ne porte ⇒ « Kops · achats »');
  dit(k({ id: '4001', nom: 'boutique_a' }) === false && k({ nom: 'boutique_a' }) === false, 'S2 même identifiant qu’un compte relié ⇒ pas « Kops seulement »');
  dit(k({ nom: 'atelier_b' }) === null, 'S3 pseudo seul égal à un compte relié ⇒ pas su (aucune étiquette)');
  dit(M.kopsSeul(M.sourcesComptes(null, tiers), { id: '7101' }) === null && M.kopsSeul(M.sourcesComptes(directs, null), { id: '7101' }) === null, 'S4 une liste pas lue ⇒ pas su');
  dit(k({ id: '9999', nom: 'inconnu' }) === null && k({}) === null, 'S4 un compte absent de l’outil ⇒ pas su');
  dit(M.kopsSeulDe({ id: '7101' }) === null, 'S4 rien de posé dans la page ⇒ aucune étiquette');
  M.poserComptesDirects(directs); dit(M.kopsSeulDe({ id: '7101' }) === null, 'S4 une seule liste posée ⇒ toujours rien');
  M.poserComptesTiers(tiers); dit(M.kopsSeulDe({ id: '7101' }) === 'kops', 'S5 les deux listes posées ⇒ la page sait');
  // Les branchements (sources, commentaires retirés).
  const sans = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\/[^\n]*/g, '');
  const app = sans('src/App.jsx'), cc = sans('src/natif/ChoixCompte.jsx'), ad = sans('src/aDistance/EcranADistance.jsx');
  const iL = app.indexOf('memoriserComptesLies(owner, list);'), iCopie = app.indexOf('return comptesCopieHorsLigne(owner); }', iL);
  dit(iL > 0 && app.slice(iL, iL + 400).includes('poserComptesDirects(list)') && !app.slice(app.indexOf('function comptesCopieHorsLigne'), app.indexOf('function comptesCopieHorsLigne') + 600).includes('poserComptesDirects'), 'S5 l’app pose les comptes reliés d’une liste LUE (jamais la copie hors ligne)');
  dit(/if \(c != null\) poserComptesTiers\(out\)/.test(app), 'S5 l’app pose les comptes de l’outil seulement s’ils ont été lus');
  dit(/kopsSeulDe\(\{ id: c\.id, nom: c\.titre \}\)/.test(cc) && /'kseul\.etiq'/.test(cc), 'S5 chaque sélecteur de compte (ChoixCompte) porte « Kops · achats »');
  dit(/kopsSeul\(sourcesKs, \{ id: r\.id, nom: r\.nom \}\)/.test(ad) && /r\.statut === 'attente'/.test(ad) && /'kseul\.pourquoi'/.test(ad), '« Mes comptes » : l’étiquette sur un compte pas connecté seulement, et son « Pourquoi ? »');
  return ko;
}

(async () => {
  console.log('Kops · achats — src/comptesKopsSeul.js');
  const ko = await juger(MOD);
  if (process.argv.includes('--prouve')) {
    const texte = fs.readFileSync(MOD, 'utf8');
    const muts = [
      ['id-relie-ignore', "  if (e.id && s.directs.ids.has(String(e.id))) return false;\n  if (i && s.directs.ids.has(i)) return false;\n", ''],
      ['pseudo-ambigu-etiquete', "  if (bas(e.pseudo) && s.directs.noms.has(bas(e.pseudo))) return null;", ''],
      ['pas-su-vaut-oui', "  if (!s.directs || !Array.isArray(s.tiers)) return null;", "  if (!Array.isArray(s.tiers)) return null;"],
      ['nom-devine', "if (l.length === 1) e = l[0];", "if (l.length) e = l[0]; else e = s.tiers[0];"],
    ];
    let rouge = 0;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-seul-'));
    for (const [nom, a, b] of muts) {
      if (!texte.includes(a)) { console.log(`❌ mutation introuvable : ${nom}`); process.exit(1); }
      const f = path.join(tmp, nom + '.js'); fs.writeFileSync(f, texte.replace(a, b));
      let k; try { k = await juger(f, true); } catch (_) { k = 1; }   // une règle qui lève est rouge aussi
      console.log(`  ${k ? '🔴' : '⚪'} mutation ${nom} : ${k} rouge(s)`); if (k) rouge++;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(rouge === muts.length ? `✅ ${rouge}/${muts.length} mutations rouges` : `❌ ${muts.length - rouge} mutation(s) restée(s) verte(s)`);
    if (rouge !== muts.length) process.exit(1);
  }
  console.log(ko ? `❌ audit-kops-seul : ${ko} rouge(s)` : '✅ audit-kops-seul : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
