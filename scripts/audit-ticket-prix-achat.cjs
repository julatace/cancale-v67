// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « PHOTO DU TICKET » ⇒ PRIX D'ACHAT PROPOSÉS (22 déc. 2026, lot ticket-achat)
//         node scripts/audit-ticket-prix-achat.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE les vraies règles (src/ticketPrixAchat.js, src/ticketPrixRegles.js) et la vraie lecture
// (src/ticketLecture.js, avec src/iaNavigateur.js et src/depensesTicket.js), sur des tickets INVENTÉS :
//   A. lecture : lignes, total, date, magasin relus ; un prix illisible n'est pas proposé ; une ligne de lot est vue ;
//   B. le total : la somme des lignes contre le total lu, un écart SIGNALÉ ;
//   C. la suggestion : ressemblance permise (libellé, date proche), jamais un article déjà chez lui avant le ticket ;
//   D. les écritures : AUCUNE sans liaison (son toucher) ; une saisie jamais écrasée (fiche, table par N°, relue à
//      l'écriture) ; un achat relié pas touché ; un lot JAMAIS divisé ; la source notée ;
//   E. AUCUN appel réseau pour la lecture (fetch, XHR, beacon piégés ; source sans URL, sans Tesseract, sans IA serveur) ;
//   F. le branchement : le bouton dans la saisie en série, l'écriture seulement sur « Enregistrer », la garde relue.
// `--prouve` rejoue l'audit sur des copies réaffaiblies : chacune doit rougir.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

const MUTATIONS = {
  'ecrase-saisie': ['ticketPrixAchat.js', "      if (prixDe(e) != null) { out.refus.push({ n: l.n, key: k, etat: 'deja' }); continue; }\n", ''],
  'garde-relue': ['ticketPrixRegles.js', '  if (!vide(ficheRelue.buyPrice)) return false;\n', ''],
  'relie-touche': ['ticketPrixAchat.js', "      if (!vide(e.buyFromId)) { out.refus.push({ n: l.n, key: k, etat: 'relie' }); continue; }\n", ''],
  'lot-divise': ['ticketPrixAchat.js', "patch: { buyTicket: { ...trace, libelle: l.libelle, lot: true,", "patch: { buyPrice: texteCentimes(Math.round(l.centimes / cles.length)), buyTicket: { ...trace, libelle: l.libelle, lot: true,"],
  'lot-non-vu': ['ticketPrixAchat.js', "  if (n != null && n >= 2) return { lot: true, nombre: n };", "  if (n != null && n >= 99) return { lot: true, nombre: n };"],
  'ecart-muet': ['ticketPrixAchat.js', "  if (somme === total) return { etat: 'juste', somme, total, ecart: 0 };", "  if (Math.abs(somme - total) < 100000) return { etat: 'juste', somme, total, ecart: 0 };"],
  'relier-ecrit': ['composants/TicketPrixAchat.jsx', "const relier = (n, cles) => { setLiaisons(", "const relier = (n, cles) => { onEnregistrer([{ key: cles[0] }]); setLiaisons("],
  'source-muette': ['ticketPrixAchat.js', "buyPriceSource: SOURCE_TICKET, ", ''],
  'suggestion-avant': ['ticketPrixAchat.js', '    if (jours != null && jours < -1) continue;\n', ''],
  'reseau': ['ticketLecture.js', '  let essaye = false, tropLong = false;\n', "  let essaye = false, tropLong = false;\n  try { if (w && typeof w.fetch === 'function') w.fetch('/api/ai', { method: 'POST', body: 'x' }); } catch (_) {}\n"],
  'tesseract': ['ticketLecture.js', "import { SCHEMA_TICKET,", "import { lireTexteTicket } from './depensesTicket.js';\nimport { SCHEMA_TICKET,"],
  'feuille-auto': ['composants/TicketPrixAchat.jsx', "    setEtape(r && r.lecture ? 'lu' : 'impossible');\n", "    setEtape(r && r.lecture ? 'lu' : 'impossible');\n    if (r && r.lecture) onEnregistrer([]);\n"],
  'app-sans-garde': ['ecrans/Comptabilite.jsx', "filter((w) => w && w.patch && ecritureEncorePermise(w, numeros[w.key], prixAchatDe(numeros[w.key], buyByNum)))", "filter((w) => w && w.patch)"],
};

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const [nom, [fic]] of Object.entries(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', env: process.env });
    const rouge = r.status === 1;
    if (rouge) rouges++;
    console.log((rouge ? '  ✅ ' : '  ❌ ') + `mutation ${nom} (${fic}) ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    if (r.status === 2) console.log(r.stdout);
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && !c ? ' — ' + d : '')); };
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} audit-ticket-prix-achat : ${ok} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, 'src', f), 'utf8'); } catch (_) { return ''; } };
const FICHIERS = ['ticketPrixAchat.js', 'ticketPrixRegles.js', 'ticketLecture.js', 'iaNavigateur.js', 'depensesTicket.js', 'composants/TicketPrixAchat.jsx', 'ecrans/Comptabilite.jsx'];
const SRC = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)]));
if (MUT) {
  const m = MUTATIONS[MUT]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
  if (!SRC[m[0]].includes(m[1])) { console.log('❌ motif absent : ' + m[1].slice(0, 90)); process.exit(2); }
  SRC[m[0]] = SRC[m[0]].replace(m[1], m[2]);
}
const sansCommentaires = (t) => String(t).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

(async () => {
  for (const f of ['ticketPrixAchat.js', 'ticketPrixRegles.js', 'ticketLecture.js', 'composants/TicketPrixAchat.jsx']) dit(!!SRC[f], `src/${f} existe`);
  if (!SRC['ticketPrixAchat.js'] || !SRC['ticketPrixRegles.js'] || !SRC['ticketLecture.js']) return fin();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of ['ticketPrixAchat.js', 'ticketPrixRegles.js', 'ticketLecture.js', 'iaNavigateur.js', 'depensesTicket.js']) fs.writeFileSync(path.join(dir, f), SRC[f]);
  // (23 déc., train app 6) Les modules que ces fichiers importent (iaNavigateur ⇒ iaEnLigne ⇒ publier/…, ia/consignes…) sont
  // copiés TELS QUELS de src/ (clôture des imports relatifs statiques) : seuls les fichiers jugés ci-dessus portent une mutation.
  { const vus = new Set(['ticketPrixAchat.js', 'ticketPrixRegles.js', 'ticketLecture.js', 'iaNavigateur.js', 'depensesTicket.js']);
    const file = [...vus];
    while (file.length) {
      const f = file.shift(); const t = vus.has(f) && SRC[f] != null ? SRC[f] : lire(f);
      for (const m of String(t).matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const rel = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1]));
        if (rel.startsWith('..') || vus.has(rel)) continue;
        vus.add(rel); const src = lire(rel); if (!src) continue;
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), src); file.push(rel);
      }
    } }
  // (24 déc.) i18n/index.js lit la liste ouverte chez le serveur (hors de src/) : l'import pointe sur le vrai module.
  if (fs.existsSync(path.join(dir, 'i18n', 'index.js'))) require('./_i18n-copie.cjs').pointerServeurI18n(path.join(dir, 'i18n', 'index.js'));
  const T = await import('file://' + path.join(dir, 'ticketPrixAchat.js'));
  const LEC = await import('file://' + path.join(dir, 'ticketLecture.js'));
  // (23 déc., train app 6) L'IA de Chrome n'est ouverte qu'aux offres qui la portent (`iaPermise`, porte posée par src/abonnement/porteIa.js) :
  // la lecture par IA se juge ici avec la porte OUVERTE (offre à 19,99 €) — la porte elle-même est jugée par audit-ia-offre-extension.
  { const IAN = await import('file://' + path.join(dir, 'iaNavigateur.js')); if (typeof IAN.poserPorteIA === 'function') IAN.poserPorteIA(() => true); }
  const AUJ = new Date('2026-12-22T12:00:00');

  console.log('— A. La lecture (tickets inventés) —');
  const IA = { lignes: [
    { libelle: 'JEAN LEVIS 501', prix: '12,50' },
    { libelle: 'BASKETS NIKE AIR MAX', prix: '25.00 €' },
    { libelle: 'LOT 3 PIECES T-SHIRTS', prix: '15,00' },
    { libelle: 'VESTE', prix: 'env. 5' },
    { libelle: 'TOTAL', prix: '52,50' },
    { libelle: 'Pull laine', prix: '4', quantite: 2 },
  ], total: '56,50', date: '12/12/2026', magasin: 'Friperie du Port inventée' };
  const L = T.normaliserLecture(IA, AUJ);
  dit(L.lignes.length === 4, '4 lignes d’article (la ligne TOTAL écartée, le prix illisible écarté)', JSON.stringify(L.lignes.map((l) => l.libelle)));
  dit(L.illisibles === 1, 'le prix illisible (« env. 5 ») est COMPTÉ, pas deviné', String(L.illisibles));
  dit(L.lignes[0].centimes === 1250 && L.lignes[1].centimes === 2500, '« 12,50 » ⇒ 1 250 c ; « 25.00 € » ⇒ 2 500 c', JSON.stringify(L.lignes.map((l) => l.centimes)));
  dit(L.lignes[2].lot === true && L.lignes[2].nombre === 3, '« LOT 3 PIECES » est un lot de 3', JSON.stringify(L.lignes[2]));
  dit(L.lignes[3].lot === true && L.lignes[3].nombre === 2, 'une quantité lue de 2 fait un lot', JSON.stringify(L.lignes[3]));
  dit(L.lignes[0].lot === false && L.lignes[1].lot === false, 'un article seul n’est pas un lot');
  dit(L.total === 5650 && L.date === '2026-12-12' && L.magasin === 'Friperie du Port inventée', 'total, date, magasin relus', JSON.stringify({ t: L.total, d: L.date, m: L.magasin }));
  dit(T.normaliserLecture({ lignes: [{ libelle: 'Jupe', prix: '3' }], date: '30/12/2026' }, AUJ).date === null, 'une date future n’est pas la date d’achat');
  dit(T.normaliserLecture(null).lignes.length === 0 && T.normaliserLecture({ lignes: 'x' }).lignes.length === 0, 'une réponse sans forme ⇒ aucune ligne');
  const TXT = 'EMMAUS INVENTE\n12/12/2026 10:41\nCHEMISE 4,00\n2 X LACETS 3,00\nREMISE -1,00\nTOTAL 6,00\nESPECES 10,00\nRENDU 4,00';
  const LT = T.lectureDepuisTexte(TXT, AUJ);
  dit(LT.lignes.length === 3 && LT.lignes[1].lot === true && LT.lignes[2].remise === true, 'texte du détecteur : chemise, « 2 X LACETS » (lot), remise ; total/espèces/rendu écartés', JSON.stringify(LT.lignes));
  dit(LT.total === 600 && LT.date === '2026-12-12', 'texte : total 6,00 et date lus par les règles de la boîte à dépenses', JSON.stringify({ t: LT.total, d: LT.date }));
  const blocs = [{ rawValue: '25,00', boundingBox: { x: 300, y: 100, width: 60, height: 20 } }, { rawValue: 'BASKETS', boundingBox: { x: 10, y: 102, width: 120, height: 20 } }, { rawValue: 'TOTAL 25,00', boundingBox: { x: 10, y: 160, width: 200, height: 20 } }];
  dit(LEC.lignesDesBlocs(blocs) === 'BASKETS 25,00\nTOTAL 25,00', 'les blocs du détecteur rangés en lignes (libellé puis prix)', JSON.stringify(LEC.lignesDesBlocs(blocs)));

  console.log('— B. Le total —');
  const c1 = T.comparerTotal(L);
  dit(c1.etat === 'juste' && c1.somme === 5650, 'somme des lignes = total lu ⇒ « juste »', JSON.stringify(c1));
  const c2 = T.comparerTotal({ ...L, total: 6000 });
  dit(c2.etat === 'ecart' && c2.ecart === 350, 'somme ≠ total ⇒ écart SIGNALÉ (3,50 €)', JSON.stringify(c2));
  const c3 = T.comparerTotal({ ...L, total: null });
  dit(c3.etat === 'sansTotal', 'total pas lu ⇒ « sans total », jamais « juste »', JSON.stringify(c3));
  dit(T.comparerTotal(LT).etat === 'juste', 'la remise négative entre dans la somme (4 + 3 − 1 = 6)', JSON.stringify(T.comparerTotal(LT)));

  console.log('— C. La suggestion (une proposition, jamais une écriture) —');
  const ART = [
    { key: 'a1', numero: '1', titre: 'Jean Levis 501 bleu inventé', dateRef: '2026-12-13T10:00:00Z' },
    { key: 'a2', numero: '2', titre: 'Nike Air Max 90 inventée', dateRef: '2026-12-14T10:00:00Z' },
    { key: 'a3', numero: '3', titre: 'Jean Levis 501 ancien inventé', dateRef: '2026-11-01T10:00:00Z' },
    { key: 'a4', numero: '4', titre: 'Robe inventée', dateRef: '2026-12-12T18:00:00Z' },
  ];
  const s1 = T.suggestionsLigne({ ligne: L.lignes[0], articles: ART, dateTicket: L.date });
  dit(s1.length && s1[0].key === 'a1', 'le jean du ticket propose N°1 (libellé commun, date proche)', JSON.stringify(s1));
  dit(!s1.some((x) => x.key === 'a3'), 'un article numéroté un mois AVANT le ticket n’est jamais proposé', JSON.stringify(s1));
  const s2 = T.suggestionsLigne({ ligne: L.lignes[0], articles: ART, dateTicket: L.date, pris: new Set(['a1']) });
  dit(!s2.some((x) => x.key === 'a1'), 'un article déjà relié dans la feuille n’est plus proposé', JSON.stringify(s2));
  dit(T.suggestionsLigne({ ligne: LT.lignes[2], articles: ART, dateTicket: LT.date }).length === 0, 'une remise ne propose rien');
  const NOMBREUX = Array.from({ length: 50 }, (_, i) => ({ key: 'x' + i, numero: String(100 + i), titre: 'Jean Levis 501 bleu inventé', dateRef: '2026-12-13T10:00:00Z' }));
  const sx = T.suggestionsLigne({ ligne: L.lignes[0], articles: NOMBREUX, dateTicket: L.date });
  dit(sx.length <= 3, '50 articles identiques : 3 propositions au plus, rien de relié', String(sx.length));

  console.log('— D. Les écritures —');
  const FICHES = {
    a1: { numero: '1', title: 'Jean' }, a2: { numero: '2', title: 'Nike' }, a4: { numero: '4', title: 'Robe' },
    p1: { numero: '7', title: 'Déjà saisi', buyPrice: '30' }, p2: { numero: '8', title: 'Table par N°' },
    r1: { numero: '9', title: 'Relié', buyFromId: '12345678' },
    t1: { numero: '10' }, t2: { numero: '11' }, t3: { numero: '12' },
  };
  const BYNUM = { 8: '22,00' };
  const ficheDe = (k) => FICHES[k] || null;
  const prixDe = (e) => { const b = e && e.buyPrice != null && String(e.buyPrice).trim() !== '' ? e.buyPrice : (e && BYNUM[e.numero]) || null; if (b == null) return null; const n = parseFloat(String(b).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const W0 = T.ecrituresTicket({ lecture: L, liaisons: {}, ficheDe, prixDe });
  dit(W0.ecritures.length === 0 && W0.refus.length === 0, 'aucune liaison (aucun toucher) ⇒ AUCUNE écriture', JSON.stringify(W0));
  const W1 = T.ecrituresTicket({ lecture: L, liaisons: { 0: ['a1'], 1: ['p1'] }, ficheDe, prixDe });
  const e1 = W1.ecritures.find((w) => w.key === 'a1');
  dit(e1 && e1.etat === 'prix' && e1.patch.buyPrice === '12,50' && e1.patch.buyFromId === null, 'ligne reliée par lui ⇒ 12,50 € posé sur N°1', JSON.stringify(e1));
  dit(e1 && e1.patch.buyPriceSource === 'ticket' && e1.patch.buyTicket && e1.patch.buyTicket.date === '2026-12-12' && e1.patch.buyTicket.magasin === 'Friperie du Port inventée', 'la source est notée (« ticket du 12 déc. », magasin)', JSON.stringify(e1 && e1.patch));
  dit(!W1.ecritures.some((w) => w.key === 'p1') && W1.refus.some((r) => r.key === 'p1' && r.etat === 'deja'), 'une saisie existante (30 €) n’est JAMAIS écrasée', JSON.stringify(W1.refus));
  const W2 = T.ecrituresTicket({ lecture: L, liaisons: { 0: ['p2'] }, ficheDe, prixDe });
  dit(!W2.ecritures.length && W2.refus[0] && W2.refus[0].etat === 'deja', 'un prix dans la table par N° compte aussi comme une saisie', JSON.stringify(W2));
  const W3 = T.ecrituresTicket({ lecture: L, liaisons: { 0: ['r1'] }, ficheDe, prixDe });
  dit(!W3.ecritures.length && W3.refus[0] && W3.refus[0].etat === 'relie', 'un article relié à un achat n’est pas touché', JSON.stringify(W3));
  const W4 = T.ecrituresTicket({ lecture: L, liaisons: { 2: ['t1', 't2', 't3'] }, ficheDe, prixDe });
  dit(W4.ecritures.length === 3 && W4.ecritures.every((w) => w.etat === 'lot' && !('buyPrice' in w.patch)), 'lot relié à 3 articles : AUCUN prix posé (jamais 15 ÷ 3)', JSON.stringify(W4.ecritures.map((w) => w.patch)));
  dit(W4.ecritures.every((w) => w.patch.buyTicket && w.patch.buyTicket.lot === true && w.patch.buyTicket.centimesLot === 1500), 'la trace du lot garde le montant ENTIER (15,00 €)', JSON.stringify(W4.ecritures.map((w) => w.patch.buyTicket)));
  dit(!JSON.stringify(W4).includes('"5,00"') && !JSON.stringify(W4).includes(':500'), 'aucune part divisée (5,00 €) nulle part');
  const W5 = T.ecrituresTicket({ lecture: L, liaisons: { 0: ['a1', 'a2'] }, ficheDe, prixDe });
  dit(!W5.ecritures.length && W5.refus.every((r) => r.etat === 'plusieurs'), 'une ligne d’un article ne se relie pas à deux articles', JSON.stringify(W5));
  const W6 = T.ecrituresTicket({ lecture: L, liaisons: { 0: ['a1'], 1: ['a1'] }, ficheDe, prixDe });
  dit(!W6.ecritures.length && W6.refus.every((r) => r.etat === 'doublon'), 'un article relié à deux lignes : refusé, rien posé', JSON.stringify(W6));
  const W7 = T.ecrituresTicket({ lecture: LT, liaisons: { 2: ['a4'] }, ficheDe, prixDe });
  dit(!W7.ecritures.length && W7.refus[0] && W7.refus[0].etat === 'remise', 'une remise ne pose rien', JSON.stringify(W7));
  dit(T.ecritureEncorePermise(e1, { numero: '1' }, null) === true, 'à l’écriture : fiche relue toujours vide ⇒ permis');
  dit(T.ecritureEncorePermise(e1, { numero: '1', buyPrice: '18' }, 18) === false && T.ecritureEncorePermise(e1, { numero: '1', buyPrice: '18' }, null) === false, 'à l’écriture : un prix tapé ENTRE-TEMPS gagne (relu sur la fiche)');
  dit(T.ecritureEncorePermise(e1, { numero: '1' }, 22) === false, 'à l’écriture : un prix apparu dans la table par N° gagne');
  dit(T.ecritureEncorePermise(e1, { numero: '1', buyFromId: '999999' }, null) === false, 'à l’écriture : un achat relié entre-temps gagne');
  const AS = T.articlesSansPrix([{ key: 'a1', e: FICHES.a1, numero: '1' }, { key: 'p1', e: FICHES.p1, numero: '7' }, { key: 'p2', e: FICHES.p2, numero: '8' }, { key: 'r1', e: FICHES.r1, numero: '9' }], prixDe);
  dit(AS.map((a) => a.key).join(',') === 'a1', 'seuls les articles SANS prix (fiche ni table) ni achat relié sont proposables', JSON.stringify(AS));

  console.log('— E. Aucun appel réseau pour la lecture —');
  const piege = { n: 0 };
  const trap = () => { piege.n++; throw new Error('réseau interdit'); };
  const ancien = { fetch: globalThis.fetch, XHR: globalThis.XMLHttpRequest };
  globalThis.fetch = trap; globalThis.XMLHttpRequest = function () { trap(); };
  const fenetre = (avec) => ({
    fetch: trap, XMLHttpRequest: function () { trap(); }, navigator: { sendBeacon: trap },
    ...(avec.ia ? { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt: async (msgs, opts) => { avec.vu = { msgs, opts }; return JSON.stringify(IA); }, destroy() {} }) } } : {}),
    ...(avec.texte ? { TextDetector: function () { this.detect = async () => blocs; } } : {}),
  });
  const ia = { ia: true }; const r1 = await LEC.lireTicket({ image: 1 }, { w: fenetre(ia), aujourdhui: AUJ });
  dit(r1.moteur === 'ia' && r1.lecture && r1.lecture.lignes.length === 4 && ia.vu && ia.vu.opts && ia.vu.opts.responseConstraint, 'IA de Chrome sur l’appareil, sortie contrainte ⇒ lignes lues', JSON.stringify(r1 && { m: r1.moteur, n: r1.lecture && r1.lecture.lignes.length }));
  const r2 = await LEC.lireTicket({ image: 1 }, { w: fenetre({ texte: true }), aujourdhui: AUJ });
  dit(r2.moteur === 'texte' && r2.lecture && r2.lecture.lignes.length === 1, 'sans IA : le détecteur de texte du navigateur', JSON.stringify(r2 && r2.moteur));
  const r3 = await LEC.lireTicket({ image: 1 }, { w: fenetre({}), aujourdhui: AUJ });
  dit(r3.moteur === null && r3.raison === 'impossible' && r3.lecture === null, 'ni l’un ni l’autre ⇒ « Lecture impossible ici » (aucun repli en ligne)', JSON.stringify(r3));
  dit(piege.n === 0, 'fetch, XHR, sendBeacon : jamais appelés pendant la lecture', String(piege.n));
  globalThis.fetch = ancien.fetch; globalThis.XMLHttpRequest = ancien.XHR;
  for (const f of ['ticketPrixAchat.js', 'ticketPrixRegles.js', 'ticketLecture.js', 'composants/TicketPrixAchat.jsx']) {
    const t = sansCommentaires(SRC[f]);
    const m = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\/|\/api\/|import\s*\(|createElement\s*\(\s*['"]script|lireTexteTicket|texteDuTicket|Tesseract|tesseract/.exec(t);
    dit(!m, `src/${f} : aucun appel réseau, aucune IA serveur, aucun OCR téléchargé`, m && m[0]);
  }

  console.log('— F. Le branchement —');
  const C = sansCommentaires(SRC['ecrans/Comptabilite.jsx']);
  const iFill = C.indexOf("Prix d'achat à compléter"), iBtn = iFill > 0 ? C.indexOf('data-ticket-ouvrir', iFill) : -1;
  dit(iFill > 0 && iBtn > iFill && iBtn - iFill < 1500, '« Photo du ticket » est dans la saisie en série (« Prix d’achat à compléter »)');
  dit(/<TicketPrixAchatFeuille Feuille=\{SheetShellSurSaisie\}/.test(C), 'la feuille du ticket s\'ouvre AU-DESSUS de la saisie en série (Z_SAISIE_SERIE + 100)');
  // (22 déc.) Et dans Achats (« ⋯ ») : la même feuille, ouverte par le même état.
  dit(/achatsOutilsOuverts && dansPlateforme \? <Natif\.Groupe attrs=\{\{ 'data-achats-ticket': '' \}\}>[\s\S]{0,300}onClick=\{\(\) => setTicketOuvert\(true\)\}/.test(C), '« Photo du ticket » est aussi dans Achats (« ⋯ »), la même feuille');
  dit(/const enregistrerTicket = \(ecritures\) => \{[\s\S]{0,400}isCloudReady\(\)/.test(C), 'base pas chargée ⇒ rien n’est écrit');
  dit(/filter\(\(w\) => w && w\.patch && ecritureEncorePermise\(w, numeros\[w\.key\], prixAchatDe\(numeros\[w\.key\], buyByNum\)\)\)/.test(C) && /if \(!ecritureEncorePermise\(w, e, null\)\) continue;/.test(C), 'l’app relit chaque fiche avant d’écrire (et dans la mise à jour)');
  const F = sansCommentaires(SRC['composants/TicketPrixAchat.jsx']);
  const appels = F.match(/onEnregistrer\s*\(/g) || [];
  dit(appels.length === 1 && /const enregistrer = \(\) => \{[\s\S]{0,300}onEnregistrer\(w\.ecritures\)/.test(F) && /onClick=\{enregistrer\}/.test(F), 'la feuille n’écrit QUE sur « Enregistrer » (son clic)', String(appels.length));
  dit(/const relier = \(n, cles\) => \{ setLiaisons/.test(F) && !/useEffect/.test(F), '« Relier » ne fait que poser sa liaison ; aucun effet n’écrit');
  dit(/capture="environment"/.test(F) && !/FileReader|toDataURL|readAsDataURL/.test(F), 'la photo est lue en mémoire (jamais convertie pour être envoyée ni gardée)');
  fin();
})().catch((e) => { dit(false, 'l’audit a pu s’exécuter', String(e && e.stack || e).slice(0, 300)); fin(); });
