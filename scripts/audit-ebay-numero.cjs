// ════════════════════════════════════════════════════════════════════════════
//  LE N° D'UNE ANNONCE eBAY : GARDÉ, RECONNU PAR LE FILIGRANE, NEUF, PUIS RELIÉ (23 déc. 2026, 22 h 30)
//
//  Décisions de Julien (par le coordinateur) : B1 une annonce publiée DEPUIS un article garde son N° ; B2 le filigrane VRM
//  d'un article connu ⇒ le N° de cet article ; B3 sans lien connu ⇒ un N° NEUF (`prochainLibre`) et le SKU VRM-{n°} ;
//  B4 relier deux annonces (SON clic) : le N° gardé est celui de l'annonce qui a l'ACHAT relié, sinon il choisit ; le N°
//  abandonné n'est jamais redonné. C : N° VRM et filigrane dès 19,99 € seulement.
//  EXÉCUTE les vrais modules : src/ebay/numeroEbay.js, src/articles/numerosSites.js, src/liaisonSites.js,
//  src/publier/aussi.js (`sourceAussi`), api/_lib/plan-regle.js (`droitsDuPlan`), le VRAI `prochainLibre` d'App.jsx et
//  `skuDe` d'api/ebay.js. Données inventées (dépôt public).
//    E  la décision par annonce · S  le routage · I  50 articles IDENTIQUES (aucune ressemblance ne désigne) ·
//    N  jamais un trou, jamais un N° servi ni abandonné · L  la liaison (achat relié proposé, jamais tranché seul) ·
//    P  le plan · B1 la source garde son N°, SKU « VRM-{n°} » · W le câblage
//  `--src chemin` : un autre arbre (rouge sur le code d'avant, §6.1). `--mutation=<nom>|toutes` ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const NE = 'src/ebay/numeroEbay.js', LS = 'src/liaisonSites.js', NS = 'src/articles/numerosSites.js', PO = 'api/_lib/plan-offres.js';
const MUTATIONS = {
  marqueDeuxNumeros: [NE, "      if (ns.size > 1) return { sorte: 'rien', raison: 'marque-deux-numeros' };\n", ''],
  marqueDejaEbay: [NE, "      if (portesEbay instanceof Set && portesEbay.has(cle(n))) return { sorte: 'rien', raison: 'deja-sur-ebay', numero: n };\n", ''],
  sansAttente: [NE, "      if (maintenant - depuis < fen) return", "      if (false) return"],
  attentePasSue: [NE, "      const fen = extLit === 'ok' ? ATTENTE_MARQUE_MS : ATTENTE_MARQUE_PAS_SU_MS;", "      const fen = ATTENTE_MARQUE_MS;"],
  neufAvantDecision: [NE, "  if (depuis != null && depuis >= DEPUIS_AUTO_EBAY) return { sorte: 'neuf' };", "  return { sorte: 'neuf' };"],
  coupureDeplacee: [NE, "export const DEPUIS_AUTO_EBAY = Date.parse('2026-12-24T00:00:00+01:00');", "export const DEPUIS_AUTO_EBAY = Date.parse('2026-12-01T00:00:00+01:00');"],
  coupureIncluseAvant: [NE, "  if (depuis != null && depuis >= DEPUIS_AUTO_EBAY) return { sorte: 'neuf' };", "  if (depuis != null && depuis >= DEPUIS_AUTO_EBAY - 86400e3) return { sorte: 'neuf' };"],
  planIgnore: [NE, "  if (filigrane === true) {", "  if (true) {"],
  sourcesSuivi: [NE, "    const fa = objet(fichesVinted[String(anc)]);\n    if (fa) poser(id, fa.numero);\n", ''],
  marqueEcraseLien: [NE, "  if (deja != null && (typeof deja !== 'object' ? str(deja) : (deja.pairId || str(deja.numero)))) return { refus: 'deja' };\n", ''],
  routageMarque: [NS, "      else if (d.sorte === 'neuf') ids.push({ site: a.site, id: String(a.id) });", "      else if (d.sorte === 'neuf' || d.sorte === 'attendre') ids.push({ site: a.site, id: String(a.id) });"],
  achatTranche: [LS, "    if (g !== n && g !== a) {", "    if (g !== n && g !== a && !(annonce.achatRelie === true && paire.achatRelie === false)) {"],
  achatPropose: [LS, "      const propose = raison !== 'achat' ? '' : achA === true ? a : n;", "      const propose = raison !== 'achat' ? '' : n;"],
  ficheVintedSuit: [LS, "    ops.push({ k: 'vinted_annonce_numeros', type: 'cle', id: vid,", "    if (false) ops.push({ k: 'vinted_annonce_numeros', type: 'cle', id: vid,"],
  numerosA999: [PO, "compta: false, app: 'complete', numerosVrm: false, achatsRelies: true, filigrane: false,", "compta: false, app: 'complete', numerosVrm: true, achatsRelies: true, filigrane: true,"],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : MUT.split(',');
  let rouges = 0;
  for (const nom of noms) {
    const [f, avant, apres] = MUTATIONS[nom] || [];
    if (!f) { console.log(`❓ mutation inconnue : ${nom}`); continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ebaynum-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'api'), { recursive: true }); fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api', '_lib'), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'api', 'ebay.js'), path.join(tmp, 'api', 'ebay.js'));
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
    const cible = path.join(tmp, f); const t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(avant)) { console.log(`❓ ${nom} : texte introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(cible, t.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE' : 'reste vert'}${rouge ? ' — ' + (r.stdout.split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 140) : ''}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${rouges}/${noms.length} mutations rouges`);
  process.exit(rouges === noms.length ? 0 : 1);
}

let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det == null ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 320)}`); };
const imp = (rel) => import(path.join(RACINE, rel));
const essai = (f) => { try { return f(); } catch (e) { return { erreur: e.message }; } };

(async () => {
  let E, S, L, A, P;
  try { S = await imp(NS); L = await imp(LS); A = await imp('src/publier/aussi.js'); P = await imp('api/_lib/plan-regle.js'); E = await imp(NE); }
  catch (e) { dit(false, 'les modules se chargent (src/ebay/numeroEbay.js compris)', e.message); console.log(`\n❌ audit-ebay-numero : ${ko} rouge(s)`); process.exit(1); }
  const APPSRC = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const x = /const prochainLibre = \(prisInt, prisCles, pref\) => \{[\s\S]*?\n\};/.exec(APPSRC);
  const prochainLibre = x ? vm.runInNewContext(x[0] + '\n;prochainLibre', {}) : null;
  dit(typeof prochainLibre === 'function', 'le VRAI prochainLibre est extrait d’App.jsx');
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
  const APRES = E.DEPUIS_AUTO_EBAY + 3600e3, AVANT = E.DEPUIS_AUTO_EBAY - 30 * 86400e3, H = 3600e3;
  const base = { filigrane: true, extLit: 'ok', marquePossibleIci: true, aVinted: true, cle };

  // ── E : la décision ────────────────────────────────────────────────────────────
  const pm = E.numerosParMarque({ fichesStudio: { f1: { marquees: true, marqueId: 5, numero: '12', creeAt: new Date(APRES - 5 * H).toISOString() } },
    suivis: { 4000001: { marquees: true, marqueId: 9, nouvelId: '4000002' }, 4000003: { marquees: true, marqueId: 11 } },
    fichesVinted: { 4000001: { numero: '30' }, 4000002: { numero: '30' }, 4000003: { numero: '41' } }, cle });
  const vu = (id) => (pm && pm.get(id) ? [...pm.get(id)].join() : '');
  dit(vu(5) === '12' && vu(9) === '30' && vu(11) === '41', 'E1 numerosParMarque : fiche du studio (12), republication à la main (ancienne et nouvelle au même N° : 30), suivi ouvert (41)', [vu(5), vu(9), vu(11)]);
  dit(E.numerosParMarque({ fichesStudio: null, suivis: {}, fichesVinted: {} }) === null, 'E1 une carte illisible ⇒ null (pas su)');
  const d1 = E.decisionNumeroEbay({ ...base, annonce: { id: '1100000001', depuis: APRES }, code: 'k9', parMarque: pm, maintenant: APRES + H });
  dit(d1.sorte === 'marque' && d1.numero === '30', 'E2 B2 : le filigrane k9 ⇒ le N° 30 de l’article republié (aucun N° neuf)', d1);
  const pm2 = E.numerosParMarque({ fichesStudio: { a: { marquees: true, marqueId: 7, numero: '50' }, b: { marquees: true, marqueId: 7, numero: '51' } }, suivis: {}, fichesVinted: {}, cle });
  const d2 = E.decisionNumeroEbay({ ...base, annonce: { id: '1100000002', depuis: APRES }, code: 'k7', parMarque: pm2, maintenant: APRES + H });
  dit(d2.sorte === 'rien' && d2.raison === 'marque-deux-numeros', 'E3 une marque qui désigne deux N° ⇒ aucun (jamais deviné), et pas de N° neuf qui recouvrirait l’article', d2);
  const d3 = E.decisionNumeroEbay({ ...base, annonce: { id: '1100000003', depuis: APRES }, code: 'k9', parMarque: pm, portesEbay: new Set(['30']), maintenant: APRES + H });
  dit(d3.sorte === 'rien' && d3.raison === 'deja-sur-ebay', 'E4 le N° est déjà porté par une autre annonce eBay ⇒ rien (un article, une annonce par site ; c’est SON choix)', d3);
  const dd = (o) => E.decisionNumeroEbay({ ...base, annonce: { id: '1100000004', depuis: APRES }, code: '', parMarque: pm, ...o }).sorte;
  const s4 = [dd({ maintenant: APRES + 2 * H }), dd({ maintenant: APRES + 25 * H }), dd({ extLit: 'retard', maintenant: APRES + 25 * H }), dd({ extLit: 'retard', maintenant: APRES + 73 * H }), dd({ lueSans: true, maintenant: APRES + 2 * H })];
  dit(s4.join() === 'attendre,neuf,attendre,neuf,neuf', 'E5 photos pas encore lues ⇒ attendre (24 h si l’extension sait lire eBay, 72 h si pas su) ; lue en entier sans marque ⇒ N° neuf tout de suite', s4);
  const d5 = E.decisionNumeroEbay({ ...base, annonce: { id: '1100000005', depuis: AVANT }, code: '', marquePossibleIci: false, parMarque: pm, maintenant: APRES });
  const d5b = E.decisionNumeroEbay({ ...base, aVinted: false, annonce: { id: '1100000005', depuis: AVANT }, code: '', marquePossibleIci: false, parMarque: pm, maintenant: APRES });
  dit(d5.sorte === 'rien' && d5.raison === 'a-relier' && d5b.sorte === 'neuf', 'E6 une annonce d’AVANT la décision, vendeur avec Vinted ⇒ « à relier » (règle du 19 nov.) ; sans Vinted ⇒ N° neuf', [d5, d5b]);
  // (23 déc., finitions-ebay) La coupure validée par Julien : le 24 déc. 2026 à 0 h, heure de Paris — une annonce mise en ligne
  // à 23 h 59 le 23 reste « à relier » (vendeur avec Vinted), celle de minuit pile reçoit son N°.
  const bord = (depuis) => E.decisionNumeroEbay({ ...base, annonce: { id: '1100000009', depuis }, code: '', marquePossibleIci: false, parMarque: pm, maintenant: Date.UTC(2026, 11, 30) });
  const b0 = bord(Date.UTC(2026, 11, 23, 22, 59)), b1 = bord(Date.UTC(2026, 11, 23, 23, 0));
  dit(E.DEPUIS_AUTO_EBAY === Date.UTC(2026, 11, 23, 23, 0) && b0.sorte === 'rien' && b0.raison === 'a-relier' && b1.sorte === 'neuf',
    'E6b la coupure est le 24 déc. 2026 à 0 h (Paris) : 23 h 59 la veille ⇒ « à relier », minuit pile ⇒ N° neuf', [new Date(E.DEPUIS_AUTO_EBAY).toISOString(), b0, b1]);
  const d6 = E.decisionNumeroEbay({ ...base, filigrane: false, annonce: { id: '1100000006', depuis: APRES }, code: 'k9', parMarque: pm, maintenant: APRES + H });
  dit(d6.sorte === 'neuf', 'E7 offre sans filigrane : le code n’est pas lu et rien n’attend (la numérotation elle-même est fermée à 9,99 €, P)', d6);
  dit(E.marquePossible({ depuisMs: APRES, fichesStudio: {}, suivis: {} }) === false && E.marquePossible({ depuisMs: APRES, fichesStudio: null, suivis: {} }) === true
    && E.marquePossible({ depuisMs: APRES, fichesStudio: { f: { marquees: true, creeAt: new Date(APRES - H).toISOString() } }, suivis: {} }) === true,
    'E8 marque possible : aucune source marquée ⇒ non ; carte illisible ⇒ oui (pas su ⇒ on attend) ; une fiche marquée avant ⇒ oui');
  const op = E.opsNumeroParMarque({ liens: { '1100000007': { numero: '3', propre: true } }, itemId: '1100000007', numero: '30', id: 9, cle });
  const op2 = E.opsNumeroParMarque({ liens: {}, itemId: '1100000008', numero: '30', id: 9, cle });
  dit(op.refus === 'deja' && op2.ops && op2.ops[0].apres.article === true && op2.ops[0].apres.numero === '30' && op2.ops[0].apres.par === 'marque' && E.opsNumeroParMarque({ liens: null, itemId: '1100000008', numero: '30' }).refus === 'pas-su',
    'E9 le N° par la marque : un LIEN vers l’article (lu par numEbayLu) ; jamais sur une annonce déjà numérotée ; carte illisible ⇒ rien', [op, op2]);
  dit(E.skuAPoser({ numero: '30', article: true }) === true && E.skuAPoser({ numero: '30', article: true, sku: { refus: 'x' } }) === false && E.skuAPoser({ numero: '30', propre: true, sku: { pose: 'x' } }) === false && E.skuAPoser({ pairId: '1', numero: '3' }) === false,
    'E10 le SKU VRM-{n°} : posé une fois ; un refus est gardé et dit, jamais réessayé seul');

  // ── S : le routage dans la numérotation des sites ─────────────────────────────────
  const annonces = [
    { site: 'ebay', id: '1200000001', etat: 'enligne', depuis: APRES, numero: '' },
    { site: 'ebay', id: '1200000002', etat: 'enligne', depuis: APRES, numero: '' },
    { site: 'ebay', id: '1200000003', etat: 'enligne', depuis: APRES, numero: '' },
    { site: 'leboncoin', id: '2200000001', etat: 'enligne', depuis: APRES, numero: '', vue: true },
  ];
  const dec = (a) => (a.id === '1200000001' ? { sorte: 'marque', numero: '30', id: 9 } : a.id === '1200000002' ? { sorte: 'attendre', raison: 'lecture' } : { sorte: 'neuf' });
  const rS = S.annoncesSitesANumeroter({ annonces, aVinted: true, cle, decisionEbay: dec });
  dit(JSON.stringify(rS.marques) === JSON.stringify([{ site: 'ebay', id: '1200000001', numero: '30', marque: 9 }]) && rS.ids.map((v) => v.id).join() === '1200000003'
    && rS.attendent.some((v) => v.id === '1200000002' && v.raison === 'marque') && rS.attendent.some((v) => v.id === '2200000001' && v.raison === 'a-relier'),
    'S1 marque ⇒ lien, attendre ⇒ attend (aucun N°), neuf ⇒ N° ; Leboncoin inchangé (« à relier »)', rS);

  // ── I + N : 50 articles identiques, la numérotation ─────────────────────────────
  const id50 = Array.from({ length: 50 }, (_, i) => ({ site: 'ebay', id: String(1300000000 + i), etat: 'enligne', depuis: APRES + i * 60e3, numero: '', titre: 'Veste en jean bleue taille M', marque: 'Levi’s', taille: 'M', prix: 40, photo: 'https://i.ebayimg.com/images/g/IDENTIQUE/s-l1600.jpg' }));
  const fichesStudio50 = Object.fromEntries(id50.slice(0, 25).map((a, i) => ['f' + i, { marquees: true, marqueId: 100 + i, numero: String(500 + i), titre: a.titre, marque: a.marque, creeAt: new Date(APRES - H).toISOString() }]));
  const pm50 = E.numerosParMarque({ fichesStudio: fichesStudio50, suivis: {}, fichesVinted: {}, cle });
  const codes = Object.fromEntries(id50.slice(0, 25).map((a, i) => [a.id, 'k' + (100 + i)]));
  const r50 = S.annoncesSitesANumeroter({ annonces: id50, aVinted: true, cle,
    decisionEbay: (a) => E.decisionNumeroEbay({ ...base, annonce: a, code: codes[a.id] || '', lueSans: !codes[a.id], parMarque: pm50, maintenant: APRES + 49 * H }) });
  const parMarqueOk = (r50.marques || []).length === 25 && r50.marques.every((m) => m.numero === String(500 + (Number(m.id) - 1300000000)));
  dit(parMarqueOk, 'I1 50 articles identiques : les 25 filigranés reçoivent CHACUN le N° de SA marque (jamais celui d’un voisin identique)', (r50.marques || []).slice(0, 3));
  dit(r50.ids.length === 25 && r50.ids.every((v) => !codes[v.id]), 'I2 les 25 sans marque : un N° neuf chacun — aucune ne prend le N° d’une identique par le titre, la marque, la taille, le prix ou la photo', r50.ids.length);
  const rN = S.attribuerNumerosSites({ ids: r50.ids, pris: new Set([1, 2, 3, 7, 500, 524]), prisCles: new Set(['1', '2', '3', '7', '500', '524', 'B230']), pref: '', prochainLibre, cle, cartes: { lbc: {}, ebay: {}, faits: {} } });
  const nums = (rN.nouveaux || []).map((v) => Number(v.numero));
  dit(nums.length === 25 && new Set(nums).size === 25 && nums.every((v) => v > 524) && Math.min(...nums) === 525 && Math.max(...nums) === 549,
    'N1 les N° neufs : après le plus haut (525 → 549), jamais un trou (4, 5, 6 restent libres : peut-être écrits sur un carton), jamais un N° servi', nums.slice(0, 5));
  const r2 = S.attribuerNumerosSites({ ids: [{ site: 'ebay', id: '1400000001' }], pris: new Set([1, 2, 3, 7, 9]), prisCles: new Set(['1', '2', '3', '7', '9']), pref: '', prochainLibre, cle, cartes: { lbc: {}, ebay: {}, faits: {} } });
  dit(r2.nouveaux && r2.nouveaux[0] && r2.nouveaux[0].numero === '10', 'N2 un N° abandonné à la liaison (resté au pool) n’est jamais redonné : le suivant est 10', r2);
  const r3 = S.attribuerNumerosSites({ ids: [{ site: 'ebay', id: '1400000002' }], pris: new Set([1]), prisCles: new Set(['1']), prochainLibre, cle, cartes: { lbc: {}, ebay: { '1400000002': { numero: '77', propre: true } }, faits: {} } });
  dit(r3.ops && r3.ops.length === 0, 'N3 une annonce déjà numérotée (même par un autre appareil, relue à l’instant) n’est jamais renumérotée', r3);

  // ── L : la liaison ─────────────────────────────────────────────────────────────
  const annonce = (achat) => ({ plateforme: 'eBay', id: '1500000001', titre: 'Sac cabas noir', relie: false, numero: '', numeroSite: '601', achatRelie: achat });
  const paire = (achat) => ({ id: '4100000001', numero: '88', titre: 'Sac cabas noir', origine: 'Vinted', vinted: '4100000001', achatRelie: achat });
  const jg = (aa, pp) => essai(() => L.jugerLien({ annonce: annonce(aa), paire: paire(pp), cle }));
  const j1 = jg(true, false), j2 = jg(false, true), j3 = jg(true, true), j4 = jg(false, false), j5 = jg(null, true);
  dit(j1.demander === 'numero' && j1.propose === '601' && j1.raison === 'achat' && j1.numeros[0] === '601' && j1.carton === true, 'L1 l’achat est relié à l’annonce eBay ⇒ SON N° (601) est proposé, en premier — demandé, jamais tranché', j1);
  dit(j2.demander === 'numero' && j2.propose === '88' && j2.raison === 'achat', 'L2 l’achat est relié à l’article Vinted ⇒ son N° (88) est proposé', j2);
  dit(j3.raison === 'les-deux' && !j3.propose && j4.raison === 'aucun' && !j4.propose && j5.raison === 'pas-su' && !j5.propose && [j1, j2, j3, j4, j5].every((j) => j.ok === false),
    'L3 les deux / aucun / pas su ⇒ il choisit, rien n’est proposé ; aucun lien posé sans SON toucher', [j3.raison, j4.raison, j5.raison]);
  const cartes = (fiches) => ({ lbc: {}, ebay: {}, vc: {}, journal: {}, faits: { 'eBay:1500000001': { numero: { valeur: '601', auto: true } } }, ...(fiches === undefined ? {} : { fiches }) });
  const fiche = { numero: '88', title: 'Sac cabas noir', buyFromId: null };
  const rel = (aa, pp, fiches, garder) => essai(() => L.opsRelier({ annonce: annonce(aa), paire: paire(pp), cartes: cartes(fiches), cle, accepte: { garder } }));
  const o1 = rel(true, false, { 4100000001: fiche }, '601');
  const opV = o1.ops ? o1.ops.find((o) => o.k === 'vinted_annonce_numeros') : null;
  dit(o1.ops && opV && opV.apres.numero === '601' && opV.apres.numeroLiaison && opV.apres.numeroLiaison.de === '88' && o1.numero === '601' && o1.barre === '88',
    'L4 SON « Garder N°601 » (achat sur eBay) : la fiche Vinted prend 601, 88 est noté « à barrer » (et reste au pool)', o1);
  const o2 = rel(true, false, undefined, '601'), o3 = rel(false, true, { 4100000001: fiche }, '601'), o4 = rel(true, false, { 4100000001: { ...fiche, numero: '90' } }, '601');
  dit(o2.refus === 'garder-vinted' && o3.refus === 'garder-vinted' && o4.refus === 'pas-su',
    'L5 fiches Vinted pas lues ⇒ refus d’avant ; l’achat est sur l’article Vinted ⇒ son N° ne se change pas ici ; fiche changée depuis la feuille ⇒ rien', [o2.refus, o3.refus, o4.refus]);
  const o5 = rel(false, true, { 4100000001: fiche }, '88');
  dit(o5.ops && !o5.ops.some((o) => o.k === 'vinted_annonce_numeros') && o5.numero === '88' && o5.barre === '601', 'L6 SON « Garder N°88 » : la fiche Vinted ne bouge pas ; 601 « à barrer »', o5);

  // ── P : le plan ────────────────────────────────────────────────────────────────
  const dr = (p) => P.droitsDuPlan(p);
  dit(dr('extension').numerosVrm === false && dr('extension').filigrane === false && dr('pro').numerosVrm === true && dr('pro').filigrane === true && dr('illimite').filigrane === true && dr('gratuit').numerosVrm === false,
    'P1 9,99 € : ni N° VRM ni filigrane ; 19,99 € et 24,99 € : les deux (Vinted comme eBay)', ['gratuit', 'extension', 'pro', 'illimite'].map((p) => [dr(p).numerosVrm, dr(p).filigrane]));

  // ── B1 : la source garde son N° ; le SKU ──────────────────────────────────────────
  const s = A.sourceAussi({ id: '4200000001', titre: 'Montre acier', numero: '0042', photos: ['https://images.example/a.jpg'], prix: 90 });
  dit(s.ok && s.source.numero === '42', 'B1 « Publier ailleurs » depuis une annonce Vinted : l’article garde SON N° (42)', s);
  const api = fs.readFileSync(path.join(RACINE, 'api', 'ebay.js'), 'utf8');
  const sk = /const skuDe = \(numero\) => [^\n]+/.exec(api);
  const skuDe = sk ? essai(() => vm.runInNewContext(`const NUM_OK=/^([A-Z]{1,3})?\\d{1,6}$/; const cleNum=${cle.toString()}; ${sk[0]}; skuDe`, {})) : null;
  dit(typeof skuDe === 'function' && skuDe('42') === 'VRM-42' && skuDe('B007') === 'VRM-B7', 'B1 le SKU envoyé à eBay est VRM-{n°} (cleNum : « B007 » = « B7 »)');
  const D = fs.readFileSync(path.join(RACINE, 'src', 'liaisonDonnees.js'), 'utf8'), AC = fs.readFileSync(path.join(RACINE, 'src', 'liaisonActions.js'), 'utf8');
  dit(/annoncesSitesANumeroter\(\{[^}]*decisionEbay \}\)/.test(APPSRC) && /NE\.opsNumeroParMarque\(/.test(APPSRC) && /async function poserSkuEbayNumerotees\(/.test(APPSRC) && /action: 'sku'/.test(APPSRC)
    && /achatRelie: f\.buyFromId != null/.test(D) && /fiches: lireCarte\('vinted_annonce_numeros'\)/.test(AC) && /achatRelie: faitsE/.test(APPSRC),
    'W le câblage : décision eBay et SKU dans numeroterSites ; achat relié lu des deux côtés ; fiches Vinted passées à la liaison');

  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-numero : ${n - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
