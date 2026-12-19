// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « RETOURS ET LITIGES », UN CAS PAR VENTE (17 déc., choix de Julien)
// Exécute la VRAIE règle (src/retoursLitigesCas.js) sur un jeu INVENTÉ, dans la FORME des deux résultats qu'elle assemble
// (`litigesDesVentes` : { etat, cartes, anciennes, plateformes, manques } ; `retoursEnCours` : { etat, lignes }) :
//   C1 IDENTITÉ : un litige et un retour de la MÊME transaction = UN cas ; 50 ventes au MÊME titre = 50 cas, chacun SON N° ;
//      eBay : par SON n° de retour (`ebay:{id}`) ; jamais par le titre ;
//   C2 « À vérifier » : état « à confirmer » ; aucune identité (ni transaction, ni retour) ; revenu SANS N° — visibles,
//      jamais cachés, jamais « Remettre en stock » ;
//   C3 « Remettre en stock » seulement pour un revenu PROUVÉ (`recu`) AVEC son N° ; arrivé / remboursé pas noté reçu ⇒
//      « Reçu » ; initié / en route ⇒ attendre (aucun geste) ;
//   C4 la date limite est celle LUE (jamais inventée) ; les pressées d'abord, puis la plus proche ;
//   C5 anciens : repliés à part, jamais perdus ; trois états (en cours · pas su · lu) ;
//   C6 le N° d'un cas : celui de la carte, sinon celui résolu PAR IDENTITÉ par le retour — jamais écrasé.
// `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.RLC_RACINE || path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'retoursLitigesCas.js');

const MUTATIONS = {
  identite_par_titre: (s) => s.replace("return str(c.tx) ? 'vinted:' + str(c.tx) : '';", "return str(c.tx) ? 'vinted:' + str(c.tx) : str(c.titre) ? 'vinted:' + str(c.titre) : '';"),
  fusion_ebay_titre: (s) => s.replace("if (l.plateforme === 'ebay') return str(l.returnId) ? 'ebay:' + str(l.returnId) : '';", "if (l.plateforme === 'ebay') return 'ebay:' + str(l.titre);"),
  stock_sans_preuve: (s) => s.replace('if (l.recu) return l.num ?', 'if (l.recu || l.etape === \'en-route\') return l.num ?'),
  stock_sans_numero: (s) => s.replace("? { groupe: 'agir', etape: 'recu', prochain: 'stock', geste: 'stock' } : { groupe: 'averifier', etape: 'recu', prochain: 'sansNumero', geste: '' }", "? { groupe: 'agir', etape: 'recu', prochain: 'stock', geste: 'stock' } : { groupe: 'agir', etape: 'recu', prochain: 'stock', geste: 'stock' }"),
  aconfirmer_cache: (s) => s.replace("if (cas.aConfirmer && !cas.recu) { cas.groupe = 'averifier';", "if (cas.aConfirmer && !cas.recu) { cas.groupe = 'anciens';"),
  sans_id_jete: (s) => s.replace('  for (const cas of sansId) ranger(cas);', ''),
  num_ecrase: (s) => s.replace('if (!cas.num && str(l.num)) cas.num = str(l.num);', 'if (str(l.num)) cas.num = str(l.num);'),
  tri_limite: (s) => s.replace('|| t(a) - t(b) ||', '|| t(b) - t(a) ||'),
  presse_endormie: (s) => s.replace("if (cas.groupe === 'attente' && (cas.presse || cas.depassee)) cas.groupe = 'agir';", ''),
  passu_lu: (s) => s.replace("if (etatL !== 'lu' && etatR !== 'lu') return { etat: 'passu'", "if (false) return { etat: 'passu'"),
};

async function charger(src) {
  const f = path.join(path.dirname(SRC), `.rlc-audit-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(f, src);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
const carte = (tx, o = {}) => ({ cle: o.cle || 'v:' + tx, plateforme: 'vinted', genre: 'probleme', tx: String(tx), num: '', titre: 'Nike Air Max 1 bleu marine 42', limite: null, limiteTexte: '',
  presse: false, depassee: false, aConfirmer: false, preuves: { photo: { etat: 'ok', src: '/p/' + tx + '.jpg' } }, geste: { url: 'https://www.vinted.fr/inbox/' + tx }, ...o });
const ligne = (tx, o = {}) => ({ cle: String(tx), plateforme: 'vinted', tx: String(tx), num: null, titre: 'Nike Air Max 1 bleu marine 42', etape: 'initie', recu: false, ancien: false, ...o });
const aRecep = (l) => !!(l && l.num && !l.recu && !l.ancien && (l.etape === 'en-route' || l.etape === 'rembourse' || l.livreeSelonVinted));
const L = (cartes = [], anciennes = []) => ({ etat: 'lu', cartes, anciennes, plateformes: [{ site: 'vinted', etat: 'lu' }, { site: 'leboncoin', etat: 'jamais-vu' }], manques: ['Leboncoin'] });

async function audit(src, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
  let M; try { M = await charger(src); } catch (e) { dit(false, 'la règle se charge', e.message); return ko || 1; }
  const C = (litiges, retours) => M.casRetoursLitiges({ litiges, retours, aReceptionner: aRecep });
  const tous = (r) => M.GROUPES_RLC.flatMap((g) => r.groupes[g]);
  const de = (r, cle) => tous(r).find((c) => c.cle === cle);

  // ── C1 IDENTITÉ ──
  const r1 = C(L([carte('100', { genre: 'retour', num: '12' })]), { etat: 'lu', lignes: [ligne('100', { num: '12', etape: 'en-route' })] });
  dit(tous(r1).length === 1 && de(r1, 'vinted:100') && de(r1, 'vinted:100').ligne && de(r1, 'vinted:100').carte, 'C1 litige + retour de la même transaction ⇒ UN cas (carte et colis réunis)', tous(r1).map((c) => c.cle));
  const cinquante = [], lignes50 = [];
  for (let i = 0; i < 50; i++) { cinquante.push(carte(String(2000 + i), { num: String(i + 1) })); if (i % 2) lignes50.push(ligne(String(5000 + i), { num: String(100 + i), recu: true })); }
  const r50 = C(L(cinquante), { etat: 'lu', lignes: lignes50 });
  dit(r50.n === 75 && new Set(tous(r50).map((c) => c.cle)).size === 75, '50 ventes au MÊME titre + 25 retours au même titre ⇒ 75 cas distincts (jamais fusionnés par le titre)', r50.n);
  dit(tous(r50).filter((c) => c.carte).every((c) => c.num === String(Number(c.tx) - 2000 + 1)), 'C1 chaque cas garde SON N° (jamais celui d’une jumelle)');
  const rE = C(L([carte('', { cle: 'ebay:R9', plateforme: 'ebay', genre: 'retour', num: '40' })]), { etat: 'lu', lignes: [ligne('', { cle: 'ebay:R9', plateforme: 'ebay', returnId: 'R9', num: '40', etape: 'rembourse' }), ligne('', { cle: 'ebay:R8', plateforme: 'ebay', returnId: 'R8', num: '41', etape: 'initie' })] });
  dit(tous(rE).length === 2 && de(rE, 'ebay:R9') && de(rE, 'ebay:R9').carte && de(rE, 'ebay:R9').ligne && de(rE, 'ebay:R8') && de(rE, 'ebay:R9').site === 'ebay', 'C1 eBay : par SON n° de retour (R9 réuni, R8 à part)', tous(rE).map((c) => c.cle));

  // ── C2 À VÉRIFIER ──
  const r2 = C(L([carte('300', { aConfirmer: true }), carte('', { cle: 'mail:x' }), carte('301')]), { etat: 'lu', lignes: [ligne('302', { recu: true, num: null })] });
  const v = r2.groupes.averifier.map((c) => c.cle).sort();
  dit(v.join(',') === 'sans:mail:x,vinted:300,vinted:302', 'C2 « À vérifier » : à confirmer, sans identité, revenu sans N° — tous visibles', v);
  dit(r2.groupes.averifier.every((c) => c.geste !== 'stock'), 'C2 rien de « À vérifier » n’a « Remettre en stock »');
  dit(de(r2, 'vinted:301').groupe === 'agir' && de(r2, 'vinted:301').geste === 'site' && de(r2, 'vinted:301').prochain === 'repondre', 'C2 un litige sûr : « À faire », Ouvrir sur le site, « Réponds sur le site »');

  // ── C3 LES GESTES ──
  const r3 = C(L(), { etat: 'lu', lignes: [ligne('400', { recu: true, num: '7' }), ligne('401', { etape: 'rembourse', num: '8' }), ligne('402', { etape: 'en-route', num: '9' }), ligne('403', { etape: 'initie', num: '10' }), ligne('405', { etape: 'en-route', num: null }), ligne('404', { etape: 'en-route', livreeSelonVinted: true, num: '11' })] });
  const g = (cle) => { const c = de(r3, cle); return c && c.groupe + '/' + c.geste + '/' + c.prochain; };
  dit(g('vinted:400') === 'agir/stock/stock', 'C3 revenu PROUVÉ avec son N° ⇒ « Remettre en stock »', g('vinted:400'));
  dit(g('vinted:401') === 'agir/recu/recu' && g('vinted:404') === 'agir/recu/recu', 'C3 remboursé / livré selon Vinted, pas noté reçu ⇒ « Reçu » (jamais en stock tout seul)', [g('vinted:401'), g('vinted:404')]);
  dit(g('vinted:402') === 'attente/recu/recu', 'C3 en route avec SON N° ⇒ « En attente », « Reçu » à portée (comme Ventes)', g('vinted:402'));
  dit(g('vinted:403') === 'attente//attendre' && g('vinted:405') === 'attente//attendre', 'C3 initié / en route sans N° ⇒ « En attente », aucun geste', [g('vinted:403'), g('vinted:405')]);

  // ── C4 DATE LIMITE ──
  const r4 = C(L([carte('500', { limite: '2026-12-30', limiteTexte: '30 déc.' }), carte('501', { limite: '2026-12-20', limiteTexte: '20 déc.' }), carte('502'), carte('503', { limite: '2026-12-25', limiteTexte: '25 déc.', presse: true })]), { etat: 'lu', lignes: [] });
  dit(r4.groupes.agir.map((c) => c.tx).join(',') === '503,501,500,502', 'C4 pressée d’abord, puis la date limite la plus proche, sans date à la fin', r4.groupes.agir.map((c) => c.tx));
  dit(de(r4, 'vinted:502').limiteTexte === '' && de(r4, 'vinted:502').limite === null, 'C4 date limite pas lue ⇒ vide (jamais inventée)');

  const r4b = C(L([carte('510', { genre: 'retour', num: '70', limite: '2026-12-19', limiteTexte: '19 déc.', presse: true }), carte('511', { genre: 'retour', num: '71' })]), { etat: 'lu', lignes: [ligne('510', { num: '70', etape: 'en-route' }), ligne('511', { num: '71', etape: 'en-route' })] });
  dit(de(r4b, 'vinted:510').groupe === 'agir' && de(r4b, 'vinted:511').groupe === 'attente', 'C4 retour en route MAIS date limite lue pressée ⇒ « À faire », jamais endormi dans « En attente »', [de(r4b, 'vinted:510').groupe, de(r4b, 'vinted:511').groupe]);

  // ── C5 ANCIENS, ÉTATS ──
  const r5 = C(L([carte('600')], [carte('601')]), { etat: 'lu', lignes: [ligne('602', { etape: 'rembourse', ancien: true, num: '3' })] });
  dit(r5.groupes.anciens.map((c) => c.tx).sort().join(',') === '601,602' && r5.n === 3, 'C5 anciens repliés à part, jamais perdus (comptés)', r5.groupes.anciens.map((c) => c.tx));
  dit(C(undefined, undefined).etat === 'encours' && C({ etat: 'passu', cartes: [], anciennes: [], plateformes: [], manques: [] }, null).etat === 'passu', 'C5 trois états : en cours · pas su (jamais « aucun litige »)');
  const r5b = C(L([carte('700')]), null);
  dit(r5b.etat === 'lu' && r5b.partiel === true && r5b.manques.includes('retours'), 'C5 retours pas lus ⇒ les litiges restent, dits « partiels »', r5b);

  // ── C6 LE N° ──
  const r6 = C(L([carte('800', { num: '55' }), carte('801', { num: '' })]), { etat: 'lu', lignes: [ligne('800', { num: '99', etape: 'initie' }), ligne('801', { num: '66', etape: 'initie' })] });
  dit(de(r6, 'vinted:800').num === '55' && de(r6, 'vinted:801').num === '66', 'C6 le N° de la carte n’est jamais écrasé ; absent ⇒ celui résolu par identité', [de(r6, 'vinted:800').num, de(r6, 'vinted:801').num]);
  return ko;
}

function branchement(bavard) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m); };
  const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\/[^\n]*/g, ''); } catch (_) { return ''; } };
  const V = lire('src/natif/ecrans/CasRetours.jsx'), E = lire('src/ecrans/Comptabilite.jsx'), Lv = lire('src/LitigesEnCours.jsx');
  dit(V && !/fetch\(|envoyerGeste|withOwner|modifierCle/.test(V), 'B1 la vue n’écrit rien (ni lecture, ni écriture)');
  dit(/const CasRetours = aLaDemande\(\(\) => import\('\.\.\/natif\/ecrans\/CasRetours\.jsx'\)\)/.test(E), 'B2 l’écran est chargé à la demande (budget-vitesse)');
  dit(/onStock=\{remettreEnStock\}/.test(E) && /retourAReceptionner\(l\) \? remettreDepuisCarte\(l\) : basculerRetourRecu\(l\.cle\)/.test(E), 'B3 « Remettre en stock » et « Reçu » : les fonctions d’avant (le N° gardé par `remiseEnStock`)');
  dit(/\{cas\}/.test(Lv) && /!v4 && !cas && r\.anciennes\.length/.test(Lv), 'B4 la liste unique remplace les cartes (jamais deux fois le même litige)');
  return ko;
}

(async () => {
  const src = fs.readFileSync(SRC, 'utf8');
  if (process.argv.includes('--prouve')) {
    let tenues = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      const mut = m(src);
      if (mut === src) { console.log('❌ mutation ' + nom + ' : ne s’applique pas'); process.exitCode = 1; continue; }
      let k; try { k = await audit(mut, false); } catch (e) { k = 1; }
      if (k > 0) { tenues++; console.log('✅ mutation ' + nom + ' ⇒ rouge (' + k + ')'); } else { console.log('❌ mutation ' + nom + ' ⇒ resté VERT'); process.exitCode = 1; }
    }
    console.log(`\n${tenues}/${Object.keys(MUTATIONS).length} mutations rougissent`);
    return;
  }
  const k = (await audit(src, true)) + branchement(true);
  console.log(k ? `\n❌ ${k} contrôle(s) rouge(s)` : '\n✅ audit-retours-litiges-cas : tout est vert');
  process.exitCode = k ? 1 : 0;
})();
