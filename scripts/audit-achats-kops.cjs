#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — ACHATS « COMME KOPS » (2 déc., lot achats-kops) : onglets de statut, délai de retrait, frise du colis
//  (node scripts/audit-achats-kops.cjs [--racine <arbre>] [--prouve])
//  Juge la RÈGLE (src/achatsKops.js, exécuté) et son branchement (AchatsTableau compte et montre par la MÊME fonction) :
//    O1 le compteur d'un onglet = la longueur de la liste qu'il ouvre ; « Toutes » = la somme ;
//    O2 « pas su » (statut inconnu) dans « À vérifier », jamais dans un autre onglet ; une ligne sans onglet aussi ;
//    O3 arrivé non finalisé ⇒ « À valider » ; finalisé ⇒ « Terminées » ; retour / reparti ⇒ « Litige » ; annulé ⇒ « Annulées » ;
//    D1 « Dépassé » seulement sur une date LUE passée ; D2 une estimation ne dit jamais « Dépassé » ; D3 rien de lu ⇒ null ;
//    F1 la frise : les événements rangés, du plus récent au plus ancien ; un événement sans date n'est pas montré ; doublon ⇒ un ;
//       rien de rangé ⇒ aucun événement ;
//    B1 AchatsTableau : les compteurs et la liste viennent de `compterOnglets` / `lignesDeLOnglet`.
//  `--racine` : la preuve sur l'arbre d'AVANT (§6.1) ; `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };

const MUTATIONS = {
  'pas-su-ailleurs': { 'src/achatsKops.js': [["  if (etape && etape.inconnu) return 'averifier';\n", '']] },
  'compte-faux': { 'src/achatsKops.js': [['c[o] += 1; if (!HORS_TOUTES.has(o)) c.toutes += 1;', 'c[o] += 1; if (!HORS_TOUTES.has(o)) c.toutes += 2;']] },
  'annules-dans-toutes': { 'src/achatsKops.js': [["const HORS_TOUTES = new Set(['annulees']);", 'const HORS_TOUTES = new Set([]);']] },
  'valider-terminees': { 'src/achatsKops.js': [["? 'terminees' : 'valider'", "? 'terminees' : 'terminees'"]] },
  'estimee-depasse': { 'src/achatsKops.js': [["return j < 0 ? { estimee: true, passee: true, jour: e.jour } : { jours: j, estimee: true, jour: e.jour };", "return j < 0 ? { estimee: true, depasse: true, sure: true, jour: e.jour } : { jours: j, estimee: true, jour: e.jour };"]] },
  'lue-jamais-depasse': { 'src/achatsKops.js': [['depasse: fin != null ? maintenant > fin : j < 0, jour: limite', 'depasse: false, jour: limite']] },
  'frise-ordre': { 'src/achatsKops.js': [['return out.sort((a, b) => b.ms - a.ms ||', 'return out.sort((a, b) => a.ms - b.ms ||']] },
  'frise-sans-date': { 'src/achatsKops.js': [['const ms = msDe(e.at); if (ms == null) continue;', 'const ms = msDe(e.at) ?? Date.now();']] },
  'frise-doublon': { 'src/achatsKops.js': [['if (vus.has(cle)) continue; vus.add(cle);', 'vus.add(cle);']] },
  'liste-autre': { 'src/natif/ecrans/AchatsTableau.jsx': [['lignesDeLOnglet(rangees, onglet)', 'rangees']] },
};

async function charger(mut = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-achats-kops-'));
  for (const f of ['src/achatsKops.js', 'api/_lib/retrait-colis.js', 'api/_lib/entites-html.js', 'api/_lib/limite-envoi.js']) {
    let t = lire(f);
    for (const [a, b] of (mut[f] || [])) { if (!t.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); t = t.split(a).join(b); }
    fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
    fs.writeFileSync(path.join(tmp, f), t);
  }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  try { return await import(pathToFileURL(path.join(tmp, 'src', 'achatsKops.js')).href); } catch (_) { return null; }
}

async function controles(mut = {}) {
  const res = []; const dit = (ok, quoi) => res.push({ ok: !!ok, quoi });
  const k = await charger(mut);
  const essai = (quoi, f) => { try { dit(k && f(), quoi); } catch (e) { dit(false, quoi + ' (' + String(e && e.message || e).slice(0, 80) + ')'); } };
  const L = [
    { cle: 'a', statut: 'paye' }, { cle: 'b', statut: 'route' }, { cle: 'c', statut: 'retirer' }, { cle: 'd', statut: 'retirer' },
    { cle: 'e', statut: 'arrive', statutVinted: 'Commande livrée ! Vérifie que tout va bien.', tus: 'needs_action' },
    { cle: 'f', statut: 'arrive', statutVinted: "Transaction finalisée - L'acheteur a validé la commande", tus: 'completed' },
    { cle: 'g', statut: 'arrive', statutVinted: 'Colis livré', tus: 'completed' },
    { cle: 'h', statut: 'renvoyer' }, { cle: 'i', statut: 'retourne' }, { cle: 'j', statut: 'annule' },
    { cle: 'x', statut: 'paye', etape: { step: 1, inconnu: true } },
  ];
  const lignes = () => L.map((l) => ({ ...l, onglet: k.ongletAchat({ statut: l.statut, etape: l.etape || { step: 1 }, statutVinted: l.statutVinted || '', tus: l.tus || '' }) }));
  // (2 déc., main-vert) « Toutes » = la somme des onglets SAUF « Annulées » (Julien, 17 nov. : « je veux pas voir les achats
  // annulés sauf si je les sélectionne ») ; l'annulé est sous « Annulées » et nulle part ailleurs, compté.
  essai('O1 chaque compteur = la liste de son onglet ; « Toutes » = la somme, sans les annulés', () => {
    const ls = lignes(); const c = k.compterOnglets(ls);
    return k.ONGLETS_ACHAT.every((o) => k.lignesDeLOnglet(ls, o).length === c[o]) && c.toutes === ls.length - 1 && c.annulees === 1
      && c.toutes === k.ONGLETS_ACHAT.filter((o) => o !== 'toutes' && o !== 'annulees').reduce((s, o) => s + c[o], 0)
      && !k.lignesDeLOnglet(ls, 'toutes').some((l) => l.cle === 'j') && k.lignesDeLOnglet(ls, 'annulees').map((l) => l.cle).join() === 'j';
  });
  essai('O2 le statut inconnu est dans « À vérifier » seulement', () => {
    const ls = lignes(); return k.ONGLETS_ACHAT.filter((o) => o !== 'toutes' && k.lignesDeLOnglet(ls, o).some((l) => l.cle === 'x')).join() === 'averifier';
  });
  essai('O2 une ligne sans onglet est comptée « À vérifier », jamais perdue', () => { const ls = [{ cle: 'z' }]; return k.compterOnglets(ls).averifier === 1 && k.lignesDeLOnglet(ls, 'averifier').length === 1; });
  essai('O3 livré non finalisé ⇒ À valider ; finalisé ⇒ Terminées ; retour ⇒ Litige ; annulé ⇒ Annulées', () => {
    const o = Object.fromEntries(lignes().map((l) => [l.cle, l.onglet]));
    return o.a === 'preparation' && o.b === 'livraison' && o.c === 'retirer' && o.e === 'valider' && o.f === 'terminees' && o.g === 'terminees' && o.h === 'litige' && o.i === 'litige' && o.j === 'annulees';
  });
  const NOW = Date.parse('2026-12-02T12:00:00Z');
  essai('D1 date LUE passée ⇒ Dépassé ; date lue à venir ⇒ jours restants', () => {
    const a = k.delaiRetrait({ limite: '2026-12-01' }, NOW), b = k.delaiRetrait({ limite: '2026-12-05' }, NOW);
    return a && a.sure && a.depasse === true && b && b.sure && b.depasse === false && b.jours === 3;
  });
  essai('D2 estimation (garde du transporteur) ⇒ « est. », jamais Dépassé, même passée', () => {
    const a = k.delaiRetrait({ arriveeMs: Date.parse('2026-12-01T10:00:00Z'), transporteur: 'mondialrelay' }, NOW);
    const b = k.delaiRetrait({ arriveeMs: Date.parse('2026-11-10T10:00:00Z'), transporteur: 'mondialrelay' }, NOW);
    return a && a.estimee && !a.depasse && Number.isFinite(a.jours) && b && b.estimee && b.passee && !b.depasse;
  });
  essai('D3 rien de lu (ni date, ni arrivée, ou transporteur inconnu) ⇒ null', () => k.delaiRetrait({}, NOW) === null && k.delaiRetrait({ arriveeMs: NOW, transporteur: 'inconnu' }, NOW) === null);
  essai('F1 la frise : du plus récent au plus ancien, deux sources, sans date ⇒ écarté, doublon ⇒ un', () => {
    const f = k.friseSuivi({ vinted: [{ at: '2026-11-30T10:00:00Z', code: 'shipped', t: 'Expédié' }, { at: '2026-11-30T10:00:00Z', code: 'shipped', t: 'Expédié' }, { at: '', code: 'x', t: 'Sans date' }, { at: '2026-12-01T08:00:00Z', code: 'in_depot', t: 'Au centre de tri' }],
      transporteur: [{ at: '2026-12-01T20:30:00Z', code: '', libelle: 'Livré', lieu: 'Tabac', cp: '99002' }] });
    return f.length === 3 && f[0].libelle === 'Livré' && f[0].source === 'transporteur' && f[2].libelle === 'Expédié' && f.every((e, i) => i === 0 || f[i - 1].ms >= e.ms) && !f.some((e) => e.libelle === 'Sans date');
  });
  essai('F1 rien de rangé ⇒ aucun événement', () => k.friseSuivi({ vinted: null, transporteur: [] }).length === 0 && k.friseSuivi({}).length === 0);
  let tab = lire('src/natif/ecrans/AchatsTableau.jsx');
  for (const [a, b] of (mut['src/natif/ecrans/AchatsTableau.jsx'] || [])) { if (!tab.includes(a)) throw new Error('mutation introuvable : ' + a); tab = tab.split(a).join(b); }
  dit(/compterOnglets\(/.test(tab) && /lignesDeLOnglet\(rangees, onglet\)/.test(tab) && /lignes=\{dansOnglet\}/.test(tab), 'B1 AchatsTableau compte et montre par la MÊME règle (compterOnglets / lignesDeLOnglet)');
  return res;
}

(async () => {
  if (args.includes('--prouve')) {
    let rate = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      let r; try { r = await controles(m); } catch (e) { console.log(`❌ mutation « ${nom} » : ${e.message}`); rate++; continue; }
      const rouge = r.some((x) => !x.ok);
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
      if (!rouge) rate++;
    }
    console.log(rate ? `\n❌ ${rate} mutation(s) pas vue(s)` : `\n✅ --prouve : ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations rouges`);
    process.exit(rate ? 1 : 0);
  }
  const r = await controles();
  for (const x of r) console.log(`${x.ok ? '✅' : '❌'} ${x.quoi}`);
  const ko = r.filter((x) => !x.ok).length;
  console.log(`\n${ko ? '❌' : '✅'} audit-achats-kops : ${r.length - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
