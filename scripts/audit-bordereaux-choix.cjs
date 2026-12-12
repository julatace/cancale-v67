// AUDIT · choisir les bordereaux à imprimer + bordereaux relus au retour sur l'app (11 déc., Julien, iPhone, Ventes).
// « D'ici, je ne peux pas sélectionner mes bordereaux que je n'ai pas imprimés. Je veux pouvoir sélectionner ce que je vais
// imprimer. » — puis : « reçu par e-mail, la vente ne se met pas à jour et je ne peux pas l'imprimer ».
// Récit et mesures : docs/passation/2026-12-11-choisir-bordereaux.md. Cet audit EXÉCUTE les règles :
//   J  l'écran de Julien (4 ventes : N°300 et N°280 imprimés, N°297 prêt, N°250 sans bordereau) : « Imprimer 1 » d'office ;
//      les imprimés ont un rond DÉCOCHÉ et disent « imprimé » ; N°250 n'a pas de rond et dit pourquoi ;
//   S  la sélection change N (cocher un imprimé ⇒ 2, décocher le prêt ⇒ 1, tout décocher ⇒ 0 + sa raison) ;
//   A  le bordereau de N°250 arrive ⇒ rond coché d'office, N = 2 ;
//   B  eBay sans étiquette ⇒ pas de rond, « étiquette dans eBay » ; avec l'étiquette reçue ⇒ rond ; lecture en cours ⇒ rien dit ;
//   E  une estimation n'est JAMAIS « en retard » (le « 2 j de retard » de N°300 est une date LUE) ;
//   R  la liste des bordereaux est relue au retour sur l'app (≥ 20 s caché ; écran gardé caché ⇒ plus tard) ;
//   W  le câblage : l'écran Ventes passe `g` et le rond à chaque rangée d'« À envoyer » ; Comptabilite branche la relecture ;
//   G  les gestes retirés (Préparer mes colis, Je dépose, la tournée, Emballer) ne reviennent pas par ce lot.
// `--prouve` : chaque garde est réaffaiblie dans une copie ⇒ l'audit doit ROUGIR (preuve par mutation, §6).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const SRC = path.join(__dirname, '..', 'src');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

async function juger(dir, muet) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) ok++; else { ko++; rouges.push(m); } if (!muet) console.log((c ? '✅ ' : '❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d))); };
  const imp = (f) => import(path.join(dir, f) + '?' + Date.now() + Math.random());
  const M = await imp('ventes/modeleVentes.js');
  const V = await imp('ventesVerre.js');
  const L = await imp('lotSelection.js');
  const C = await imp('ventes/choixBordereaux.js');
  const R = await imp('relireBordereauxRetour.js');

  // Les lignes du lot (celles qui ONT un PDF) et les rangées, servies par les règles de l'écran.
  const lot = (avec250) => [
    { cle: '24850184129', cochable: true, pdf: true, imprime: '2026-12-08T10:00:00Z', num: '300' },
    { cle: '24671030233', cochable: true, pdf: true, imprime: '2026-12-10T10:00:00Z', num: '280' },
    { cle: '25174453248', cochable: true, pdf: true, imprime: null, num: '297' },
    ...(avec250 ? [{ cle: '25090145006', cochable: true, pdf: true, imprime: null, num: '250' }] : []),
  ];
  const rangees = (Ltous, coches) => [
    M.rangeeEnvoyer({ cle: '24850184129', num: '300', pdf: true, imprime: true, ligneLot: Ltous[0], coches, echeance: { code: 'retard', texte: '2 j de retard', ecart: -2 }, presse: true }),
    M.rangeeEnvoyer({ cle: '24671030233', num: '280', pdf: true, imprime: true, ligneLot: Ltous[1], coches, echeance: { code: 'date', texte: '17 déc.', ecart: 6 } }),
    M.rangeeEnvoyer({ cle: '25174453248', num: '297', pdf: true, ligneLot: Ltous[2], coches, echeance: { code: 'date', texte: '18 déc.', ecart: 7 } }),
    M.rangeeEnvoyer({ cle: '25090145006', num: '250', pdf: !!Ltous[3], ligneLot: Ltous[3] || null, coches, echeance: Ltous[3] ? { code: 'date', texte: '15 déc.', ecart: 4 } : { code: 'date', texte: '15 déc.', ecart: 4 }, limiteEstimee: !Ltous[3] }),
  ];
  const N = (Ltous, choix) => M.pleinImprimer({ nC: L.resumeLot(Ltous, V.cochesEffectives(Ltous, choix)).partent, total: Ltous.length }).n;

  // J — l'écran de Julien
  const L4 = lot(false);
  const d0 = V.cochesEffectives(L4, null);
  const R4 = rangees(L4, d0);
  dit(N(L4, null) === 1, 'J d’office : « Imprimer 1 bordereau » (N°297 seul : prêt et pas imprimé)', N(L4, null));
  const s300 = C.rondSelection(R4[0]), s280 = C.rondSelection(R4[1]), s297 = C.rondSelection(R4[2]), s250 = C.rondSelection(R4[3]);
  dit(s300.rond && !s300.on && s280.rond && !s280.on, 'J les déjà imprimés ont un rond, DÉCOCHÉ par défaut', { s300, s280 });
  dit(C.motChoix(R4[0]) === 'bc.imprime' && C.motChoix(R4[1]) === 'bc.imprime', 'J un imprimé le dit, discret (« imprimé ») — il reste dans « À envoyer »', [C.motChoix(R4[0]), C.motChoix(R4[1])]);
  dit(s297.rond && s297.on && C.motChoix(R4[2]) === '', 'J le prêt pas imprimé : rond COCHÉ d’office, aucun mot', s297);
  dit(!s250.rond && s250.raison === 'attente' && C.motChoix(R4[3]) === 'bc.sans.attente', 'J sans bordereau : AUCUN rond, la rangée dit pourquoi', { s250, mot: C.motChoix(R4[3]) });

  // S — la sélection change N
  const c1 = V.basculerCoche(L4, null, '24671030233');
  dit(N(L4, c1) === 2, 'S cocher N°280 (imprimé) ⇒ « Imprimer 2 bordereaux »', N(L4, c1));
  const c2 = V.basculerCoche(L4, c1, '25174453248');
  dit(N(L4, c2) === 1 && C.rondSelection(rangees(L4, V.cochesEffectives(L4, c2))[2]).on === false, 'S décocher N°297 ⇒ 1, son rond se vide', N(L4, c2));
  const c3 = V.basculerCoche(L4, c2, '24671030233');
  const p3 = M.pleinImprimer({ nC: L.resumeLot(L4, V.cochesEffectives(L4, c3)).partent, total: L4.length });
  dit(p3.n === 0 && p3.dispo === false && p3.raison === 'rien-coche', 'S rien de coché ⇒ le bouton dit sa raison, jamais un bouton mort', p3);
  const c4 = V.basculerCoche(L4, null, '25090145006');
  dit(N(L4, c4) === 1, 'S une vente sans bordereau ne se coche pas (elle n’est pas dans le lot)', N(L4, c4));

  // A — le bordereau de N°250 arrive (e-mail rangé, relu au retour)
  const L5 = lot(true);
  const R5 = rangees(L5, V.cochesEffectives(L5, null));
  dit(N(L5, null) === 2 && C.rondSelection(R5[3]).rond && C.rondSelection(R5[3]).on, 'A bordereau arrivé ⇒ N°250 coché d’office, « Imprimer 2 bordereaux »', N(L5, null));
  dit(R5[3].echeance && R5[3].echeance.sorte === 'lue', 'A sa date devient LUE (« avant le 15 déc. »)', R5[3].echeance);

  const c5 = V.basculerCoche(L4, V.basculerCoche(L4, null, '24671030233'), '24671030233');
  dit(N(L5, c5) === 2 && V.cochesEffectives(L5, c5).has('25090145006'), 'A arrivé APRÈS ses touchers : coché d’office quand même (son choix ne vaut que pour ce qu’il a vu)', [...V.cochesEffectives(L5, c5)]);
  const c6 = V.basculerCoche(L5, c5, '25090145006');
  dit(!V.cochesEffectives(L5, c6).has('25090145006') && N(L5, c6) === 1, 'A une fois vu et décoché, il le reste', [...V.cochesEffectives(L5, c6)]);

  // B — eBay et lecture
  const eb = M.rangeeEnvoyer({ cle: 'e:1', site: 'ebay', autreSite: true, ligneLot: L.ligneLotAutre({ __autre: 'eb', key: 'e:1', x: { orderId: '1' } }, 0), coches: new Set() });
  dit(!C.rondSelection(eb).rond && C.rondSelection(eb).raison === 'ebay' && C.motChoix(eb) === 'bc.sans.ebay', 'B eBay sans étiquette : pas de rond, « étiquette dans eBay » (jamais achetée, §2.8)', C.rondSelection(eb));
  const ligneEb = L.ligneLotAutre({ __autre: 'eb', key: 'e:2', x: { orderId: '2' }, etiquette: true, etiquetteId: 'email_bordebay_2' }, 0);
  const eb2 = M.rangeeEnvoyer({ cle: 'e:2', site: 'ebay', autreSite: true, ligneLot: ligneEb, coches: L.cochesParDefaut([ligneEb]) });
  dit(C.rondSelection(eb2).rond && C.rondSelection(eb2).on, 'B eBay avec l’étiquette prépayée reçue : rond coché', C.rondSelection(eb2));
  const enLecture = M.rangeeEnvoyer({ cle: 'x', ligneLot: null, lotEnLecture: true });
  dit(!C.rondSelection(enLecture).rond && C.rondSelection(enLecture).raison === 'lecture' && C.motChoix(enLecture) === '', 'B bordereaux encore en lecture : pas de rond, rien dit (pas su ≠ sans bordereau)', C.rondSelection(enLecture));

  // E — une estimation n'est jamais « en retard »
  dit(R4[0].echeance.sorte === 'lue' && R4[0].echeance.code === 'retard', 'E N°300 « 2 j de retard » : une date LUE (celle de l’e-mail du bordereau)', R4[0].echeance);
  const est = M.echeanceRangee({ code: 'retard', texte: '2 j de retard', ecart: -2 }, { estimee: true, presse: true });
  dit(est.code === 'estimee-depassee' && est.ambre === false, 'E une estimation dépassée n’est JAMAIS « en retard »', est);
  dit(R4[3].echeance.sorte === 'estimee', 'E N°250 sans bordereau : « vers le 15 déc. » (estimée)', R4[3].echeance);

  // R — relu au retour sur l'app
  dit(R.relireAuRetour(1000, 1000 + R.RETOUR_MIN_MS) === true && R.relireAuRetour(1000, 1000 + R.RETOUR_MIN_MS - 1) === false && R.relireAuRetour(0, 99999999) === false,
    'R relu après ≥ 20 s caché, pas avant, jamais sans avoir été caché');
  const fauxDoc = () => { const h = {}; return { hidden: false, addEventListener: (e, f) => { h[e] = f; }, removeEventListener: (e) => { delete h[e]; }, fire(e) { if (h[e]) h[e](); }, h }; };
  let t = 0, lus = 0, tard = 0, cacheEcran = false;
  const doc = fauxDoc();
  const off = R.brancherRelectureRetour({ relire: () => { lus++; }, estCache: () => cacheEcran, plusTard: () => { tard++; }, doc, horloge: () => t });
  doc.hidden = true; t = 1000; doc.fire('visibilitychange'); doc.hidden = false; t = 1000 + 67 * 60000; doc.fire('visibilitychange');
  dit(lus === 1, 'R l’app revient après 67 min en arrière-plan ⇒ les bordereaux sont relus', lus);
  doc.hidden = true; t += 1000; doc.fire('visibilitychange'); doc.hidden = false; t += 5000; doc.fire('visibilitychange');
  dit(lus === 1, 'R un passage de 5 s ne relit rien', lus);
  cacheEcran = true; doc.hidden = true; t += 1000; doc.fire('visibilitychange'); doc.hidden = false; t += 60000; doc.fire('visibilitychange');
  dit(lus === 1 && tard === 1, 'R écran gardé caché ⇒ relu à SON retour (pas maintenant)', { lus, tard });
  off(); dit(!doc.h.visibilitychange, 'R débranché au démontage');

  // W — le câblage (sources, commentaires retirés)
  const ventes = sansCommentaires(fs.readFileSync(path.join(dir, 'natif', 'ecrans', 'Ventes.jsx'), 'utf8'));
  const compta = sansCommentaires(fs.readFileSync(path.join(dir, 'ecrans', 'Comptabilite.jsx'), 'utf8'));
  dit(/const rendreV = \(r\) => <RangeeV3Vente[^>]*\bg=\{g\}/.test(ventes), 'W « À envoyer » au téléphone : chaque rangée reçoit les gestes du lot (`g`)');
  dit(/debut=\{!route && g \? <RondChoix/.test(ventes) && /g\.basculer\(r\.coche\.cle\)/.test(ventes), 'W la rangée porte le rond, qui bascule SA case du lot');
  const eff = (() => { const i = compta.indexOf("fetchEmailBordereaux({ force: true })"); return i < 0 ? '' : compta.slice(i, i + 3500); })();
  dit(/brancherRelectureRetour\(\{\s*relire\b/.test(eff), 'W Comptabilite : la relecture des bordereaux est branchée au retour sur l’app');

  // G — les gestes retirés ne reviennent pas par ce lot
  const choix = sansCommentaires(fs.readFileSync(path.join(dir, 'ventes', 'choixBordereaux.js'), 'utf8'));
  const rang = (() => { const i = ventes.indexOf('function RondChoix'); const j = ventes.indexOf('function RangeeRoute'); return i < 0 || j < 0 ? '' : ventes.slice(i, j); })();
  const RETIRES = /jeDepose|emballer|outils\.preparer|outils\.deposer|tournee|preparerColis/i;
  dit(rang.length > 0 && !RETIRES.test(rang) && !RETIRES.test(choix), 'G ni « Préparer mes colis », ni « Je dépose », ni la tournée, ni « Emballer »');
  return { ok, ko, rouges };
}

const MUTATIONS = [
  ['imprimé coché d’office', 'lotSelection.js', '&& !l.ancienne && !l.imprime)', '&& !l.ancienne)'],
  ['rond pour une vente sans bordereau', 'ventes/choixBordereaux.js', "if (r.coche.possible) return { rond: true, on: !!r.coche.on, raison: '' };", "return { rond: true, on: !!r.coche.on, raison: '' };"],
  ['« imprimé » plus dit', 'ventes/choixBordereaux.js', "r.bordereau === 'imprime' ? 'bc.imprime' : ''", "''"],
  ['raison muette', 'ventes/choixBordereaux.js', "s.raison === 'attente' ? 'bc.sans.attente' : ''", "''"],
  ['eBay sans étiquette dit « pas encore là »', 'ventes/choixBordereaux.js', "if (r.site === 'ebay') return 'ebay';", ''],
  ['estimation « en retard »', 'ventes/modeleVentes.js', "if (estimee && code === 'retard') code = 'estimee-depassee';", ''],
  ['la sélection ne change plus N', 'ventesVerre.js', 'if (s.has(cle)) s.delete(cle); else s.add(cle);', ''],
  ['un bordereau arrivé après le choix n’est pas coché', 'ventesVerre.js', 'if (choix.vues instanceof Set) for (const c of cochesParDefaut(lignes)) if (!choix.vues.has(c)) s.add(c);', ''],
  ['relu même sans délai', 'relireBordereauxRetour.js', 'return b - a >= RETOUR_MIN_MS;', 'return true;'],
  ['écran caché relu tout de suite', 'relireBordereauxRetour.js', "if (estCache()) { if (typeof plusTard === 'function') plusTard(); return; }", ''],
  ['relecture au retour débranchée', 'ecrans/Comptabilite.jsx', "const offVisBord = brancherRelectureRetour({ relire, estCache: cache, plusTard: () => { aRelire = true; } });", 'const offVisBord = () => {};'],
  ['rond retiré de la rangée', 'natif/ecrans/Ventes.jsx', 'debut={!route && g ? <RondChoix r={r} g={g}/> : null}', ''],
  ['g plus passé à la rangée', 'natif/ecrans/Ventes.jsx', '<RangeeV3Vente key={r.cle} r={r} g={g} Photo={Photo} onOuvrir={setChoisie}/>', '<RangeeV3Vente key={r.cle} r={r} Photo={Photo} onOuvrir={setChoisie}/>'],
];

(async () => {
  const base = await juger(SRC, false);
  console.log(base.ko ? `\n❌ audit-bordereaux-choix : ${base.ko} rouge(s), ${base.ok} vert(s)` : `\n✅ audit-bordereaux-choix : ${base.ok} verts`);
  let echec = base.ko > 0;
  if (process.argv.includes('--prouve')) {
    let rougies = 0;
    const FICHIERS = ['ventes/modeleVentes.js', 'ventes/choixBordereaux.js', 'ventesVerre.js', 'lotSelection.js', 'relireBordereauxRetour.js', 'natif/ecrans/Ventes.jsx', 'ecrans/Comptabilite.jsx'];
    for (const [nom, fichier, avant, apres] of MUTATIONS) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-bchoix-'));
      for (const f of FICHIERS) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(SRC, f), path.join(dir, f)); }
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const t = fs.readFileSync(path.join(dir, fichier), 'utf8');
      if (!t.includes(avant)) { console.log(`❌ mutation « ${nom} » : son texte est introuvable`); echec = true; continue; }
      fs.writeFileSync(path.join(dir, fichier), t.replace(avant, apres));
      let r; try { r = await juger(dir, true); } catch (e) { r = { ko: 1, rouges: ['le module ne se charge plus : ' + String(e.message).slice(0, 80)] }; }
      if (r.ko > 0) { rougies++; console.log(`✅ mutation « ${nom} » ⇒ rouge (${r.rouges[0].slice(0, 70)})`); } else { console.log(`❌ mutation « ${nom} » : l'audit reste vert`); echec = true; }
      fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(`\nMutations : ${rougies}/${MUTATIONS.length} rougissent.`);
  }
  process.exit(echec ? 1 : 0);
})();
