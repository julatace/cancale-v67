// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « RECONNU PAR VRM » (14 déc., filigrane-dossiers) — la marque suit l'article d'un compte à l'autre
//  Julien : « Il va pouvoir reconnaître, même si on publie sur un autre compte, qu'on a supprimé une annonce mais qu'on l'a
//  republiée sur un autre. Grâce au filigrane, ça va attribuer un numéro et tout reconnaître. »
//
//  EXÉCUTE la vraie numérotation (src/ecrans/Comptabilite.jsx, de `const reconnuRefus` à `</numerotation-passage>` : la
//  décision de l'article en attente ET le bloc des N°) avec les vraies règles (src/enAttente.js, src/reconnu/regle.js,
//  src/numerosNouvelles.js, src/repriseNumero.js…) et les vraies fonctions d'App.jsx (`prochainLibre`, `cleNum`, `entreePool`…).
//  La marque LUE est la forme que l'extension publie (`photo_marque_{uid}.payload.marques = { [id]: 'k…' }`, rendue par
//  src/enAttente/marquesLues.js) — la lecture elle-même est jugée par audit-marque-cle-lue / audit-marque-lue sur le vrai
//  background.js (scripts/_fond-vm.cjs).
//   R1 publiée sur A (photos marquées) ⇒ le N° du dossier, « par la marque », dite ;
//   R2 supprimée sur A, republiée sur B (autre compte) SANS prévenir l'app ⇒ le même N°, jamais un neuf ; « republiée de A vers B » ;
//   R3 la marque PAS ENCORE LUE quand l'annonce de B arrive ⇒ aucun N° neuf (attente), puis le N° du dossier une fois lue ;
//   R4 le filet : un N° neuf automatique déjà donné (pas écrit sur le carton) ⇒ repris par la marque, le neuf reste brûlé ;
//      écrit sur le carton (« C'est écrit ») ou posé à la main ⇒ rien ne bouge ;
//   R5 deux annonces ACTIVES de la même marque ⇒ conflit DIT, ni le N° (deux articles sous un N°) ni un neuf ;
//   R6 « Pas le même article » ⇒ un N° neuf pour l'annonce (à écrire), le N° du dossier n'est donné à personne ;
//   R7 marque illisible (toutes les photos lues, rien) ⇒ un N° neuf, rien deviné ; un dossier VENDU n'attend rien ;
//   R8 50 dossiers identiques (même titre, même marque, même taille) republiés sur B ⇒ chacun SON N°, par SA marque ;
//   R9 l'île : une fois par événement (historique), « +N » pour plusieurs, jamais redite.
//  `--src <arbre>` : juge une autre copie (preuve sur le code d'avant). `--mutation=toutes` : chaque garde réaffaiblie ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const MUTATIONS = {
  attente: ['src/enAttente.js', "if (republiables instanceof Set && republiables.size && ", "if (false && "],
  filet: ['src/reconnu/regle.js', "if (cur.nouveau && cur.nouveau.ecrit) return false;", ''],
  conflit: ['src/ecrans/Comptabilite.jsx', "if (!num && eaDec && eaDec.conflit && eaDec.porte) {", "if (false) {"],
  refus: ['src/ecrans/Comptabilite.jsx', "if (identite && identite.fiche && refuseePourRC(reconnuRefus, it.id, identite.fiche.id)) identite = null;", ''],
  vendu: ['src/reconnu/regle.js', "if (porte(k) || vendu(k)) continue;", "if (porte(k)) continue;"],
  classe: ['src/reconnu/regle.js', ".filter(([x, e]) => x !== id && e && cle(e.numero) === k && !presents.has(String(x)))", ".filter(([x, e]) => x !== id && e && cle(e.numero) === k)"],
  unefois: ['src/reconnu/regle.js', "!vus.has(String(x.id)) && (vus.add(String(x.id)), true)", "true"],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let attrapees = 0;
  for (const nom of noms) {
    const m = MUTATIONS[nom]; if (!m) { console.log(`❌ mutation inconnue : ${nom}`); continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-rc-'));
    for (const d of ['src', 'api/_lib']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true, filter: (f) => !/node_modules|\.zip$|\.png$|\.webp$|\.woff2?$/.test(f) });
    const p = path.join(t, m[0]); const src = fs.readFileSync(p, 'utf8');
    if (!src.includes(m[1])) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${m[0]}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, src.replace(m[1], m[2]));
    const r = spawnSync(process.execPath, [__filename, '--src', t], { encoding: 'utf8', timeout: 120000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0; if (ok) attrapees++;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${ok ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(attrapees === noms.length ? `\n✅ ${attrapees}/${noms.length} mutations attrapées` : `\n❌ ${noms.length - attrapees} mutation(s) non attrapée(s)`);
  process.exit(attrapees === noms.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return null; } };
function constante(app, nom) {
  const i = app.indexOf(`\nconst ${nom} = `); if (i < 0) return null;
  const lignes = app.slice(i + 1).split('\n');
  if (/;\s*$/.test(lignes[0]) && (lignes[0].match(/\{/g) || []).length === (lignes[0].match(/\}/g) || []).length) return lignes[0];
  const out = []; for (const l of lignes) { out.push(l); if (l === '};') break; } return out.join('\n');
}

(async () => {
  const APP = lire('src/App.jsx'), COMPTA = lire('src/ecrans/Comptabilite.jsx');
  // La tranche exécutée : la décision de l'article en attente (et ce qu'elle lit) jusqu'à la fin du bloc des N°.
  const fin = COMPTA.indexOf('// </numerotation-passage>');
  let debut = COMPTA.lastIndexOf('const reconnuRefus = ', fin);
  if (debut < 0) debut = COMPTA.lastIndexOf('const decisionAnnonceEA = ', fin);   // l'arbre d'avant : la décision seule
  const corps = debut > 0 && fin > debut ? COMPTA.slice(debut, fin) : '';
  dit(!!corps, 'Comptabilite.jsx porte la décision de l’article en attente et le bloc <numerotation-passage>');
  const aides = ['cleNum', 'NUM_OK', 'entreePool', 'prochainLibre', 'photoKey', 'ficheEcrite'].map((n) => [n, constante(APP, n)]);
  dit(aides.every(([, t]) => t), 'les fonctions d’App.jsx que le bloc appelle sont trouvées');
  const EA = await imp('src/enAttente.js'), RG = await imp('src/reconnu/regle.js'), N = await imp('src/numerosNouvelles.js'), R = await imp('src/repriseNumero.js');
  const E = await imp('src/numeroEcrit.js'), C = await imp('src/accueilReste/cartonsNumeros.js'), RT = await imp('src/republieTelephone.js'), RP = await imp('src/enAttente/reprise.js');
  if (!corps || !EA || !N || !R || !E || !C) { console.log(`\n❌ Reconnu par VRM : ${ko + 1} rouge(s)`); process.exit(1); }
  const aCtx = vm.createContext({}); vm.runInContext(aides.map(([, t]) => t).join('\n') + '\n;globalThis.__a = { cleNum, entreePool, prochainLibre, photoKey, ficheEcrite };', aCtx);
  const A = aCtx.__a;
  const reprenable = (n) => { const s = String(n == null ? '' : n).trim(); return s && !/^B\d/i.test(s) ? s : null; };
  const lecture = (it) => E.lireNumeroEcrit({ titre: it && it.title, description: it && it.desc });
  const MAINTENANT = Date.now();

  // Un passage de l'appareil qui numérote. `marques` : ce que l'extension a lu ({ id: 'k…' }) ; `sans` : annonces lues en entier sans marque.
  const passage = ({ items, fiches = {}, pool = [], complets = {}, dossiers = {}, marques = {}, sans = [], refus = {}, ventes = {} }) => {
    const nextNum = JSON.parse(JSON.stringify(fiches));
    const nextUsed = new Set(pool), taken = new Set(pool), takenK = new Set(pool.map(String));
    const objets = { vrm_reconnu_refus: refus };
    const eaOuvertes = EA.fichesOuvertes(dossiers);
    const eaPrises = new Set(Object.values(nextNum).map((e) => e && e.enAttente && e.enAttente.fiche).filter(Boolean).map(String));
    const ctx = {
      recreesEff: null, repriseNumerosRecreation: R.repriseNumerosRecreation, fichesAnciennesAnnulees: () => ({}), repubMain: {}, saleOv: ventes,
      numeroReprenable: reprenable, numVentesParIdentite: { parItem: {}, parPhoto: {} }, items, dateMiseEnLigneMs: (it) => it.t || 0, listingDates: {},
      numeroEcritActif: () => false, lectureEcriteVinted: lecture, annonceNumerotable: () => true, retenirNumerosNeufs: C.retenirNumerosNeufs,
      load: (k, d) => (k === 'vrm_numero_ecrit' ? { actif: false, choisi: '2026-11-01T00:00:00.000Z' } : d), CLE_NUMERO_ECRIT: 'vrm_numero_ecrit', clesLuesEnDouble: C.clesLuesEnDouble,
      nextNum, nextUsed, taken, takenK, byPhoto: {}, byPhotoDup: new Set(), reservesNum: { parItem: {} }, horsLigneMaintenant: () => false, prefNum: '',
      decisionEcrite: E.decisionEcrite, numeroNeufPermis: N.numeroNeufPermis, lectureCompleteDe: N.lectureCompleteDe, lectureCompleteAnnonce: N.lectureCompleteAnnonce, marquerNouveau: N.marquerNouveau,
      listings: { items, complets, ko: [] }, changed: false, ...A,
      lireObjet: (k) => objets[k] || {}, VUS_EN_LIGNE: 'vrm_vus_en_ligne', CYCLE_DECISIONS: 'vrm_cycle_decisions', CLE_PHOTOS_VRM: 'vrm_photos_vrm', CLE_EMPREINTES_FICHES: 'vrm_empreintes_fiches',
      CLE_REPUB_REPONSES: 'vrm_republie_reponses', CLE_REPUB_ATTENTE: 'vrm_republie_attente', empreintesVinted: {}, venduesVinted: new Set(), annonceDeclareePartie: () => false, pairsLost: {},
      disparuesDuCompte: RT && RT.disparuesDuCompte, decisionRepublie: RT && RT.decisionRepublie, empreintesDe: RT ? RT.empreintesDe : () => [],
      // La décision de l'article en attente, telle quelle (les mêmes noms que dans l'écran).
      eaOuvertes, eaReponses: {}, eaOrigines: RP ? RP.originesReprise(eaOuvertes, A.cleNum) : {}, eaEnDouble: new Set(), eaPrises,
      identiteEnAttente: EA.identiteEnAttente, candidatsEnAttente: EA.candidatsEnAttente, decisionEnAttente: EA.decisionEnAttente, attendLectureEA: EA.attendLecture,
      cibleAnnonceEA: EA.cibleAnnonce, eaMarques: marques, eaMarquesSans: new Set(sans), empRep: () => null,
      refuseePourRC: RG && RG.refuseePour, republiablesRC: RG && RG.republiables, reprenableParMarqueRC: RG && RG.reprenableParMarque, CLE_REFUS_RC: 'vrm_reconnu_refus',
      decisionSansFiligrane: () => ({ action: 'aucune' }),
    };
    vm.createContext(ctx);
    const r = vm.runInContext(`(() => { with (this) { ${corps}\n return { nouveauxNum, eaReconnues, eaConflits: typeof eaConflits === 'undefined' ? [] : eaConflits, eaAttente, presentsRep }; } }).call(this)`, ctx);
    return { fiches: nextNum, pool: [...nextUsed], nouveaux: r.nouveauxNum, reconnues: r.eaReconnues, conflits: r.eaConflits, attente: r.eaAttente, presents: r.presentsRep };
  };
  const A1 = { vinted_user_id: '111' }, B2 = { vinted_user_id: '222' };
  const ann = (id, acc, o = {}) => ({ id, title: 'Nike Air Max 90 blanche 42', brand: 'Nike', size: '42', photo: `https://images1.vinted.net/t/01_${id}/f800/${id}.jpeg`, _acc: acc, t: MAINTENANT - 3600e3, ...o });
  const dossier = (n, id, o = {}) => ({ id: 'f' + n, numero: String(n), origine: 'en-attente', marquees: true, marqueId: id, creeAt: new Date(MAINTENANT - 5 * 86400e3).toISOString(), ...o });
  const pool231 = Array.from({ length: 231 }, (_, i) => i + 1);
  const D = { f231: dossier(231, 601572) };

  console.log('— R1 · publiée sur le compte A, photos marquées');
  const r1 = passage({ items: [ann(7001, A1)], dossiers: D, pool: pool231, complets: { 111: true }, marques: { 7001: 'k601572' } });
  dit(r1.fiches[7001] && r1.fiches[7001].numero === '231' && r1.fiches[7001].enAttente && r1.fiches[7001].enAttente.par === 'marque' && !r1.fiches[7001].nouveau, 'l’annonce de A reçoit le N° 231 de SON dossier, par la marque (pas « neuf »)', JSON.stringify(r1.fiches[7001]));
  dit(r1.reconnues.length === 1 && r1.reconnues[0].par === 'marque', '… et la reconnaissance est notée pour être dite');

  console.log('— R2 · supprimée sur A, republiée sur B sans prévenir l’app');
  const r2 = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 111: true, 222: true }, marques: { 7002: 'k601572' } });
  dit(r2.fiches[7002] && r2.fiches[7002].numero === '231' && r2.nouveaux.length === 0, 'l’annonce de B (autre compte) reçoit le MÊME N° 231 — aucun N° neuf', JSON.stringify(r2.fiches[7002]) + ' ' + JSON.stringify(r2.nouveaux));
  dit(!r2.pool.includes(232), '… aucun N° brûlé (232 jamais servi)');
  const c2 = RG && RG.classerReconnue({ itemId: '7002', uid: '222', numero: '231', numeros: r2.fiches, presents: r2.presents, cle: A.cleNum });
  dit(!!c2 && c2.sorte === 'republiee' && c2.de === '111' && c2.vers === '222' && c2.ancien === '7001', 'dit « Republiée sur B, N° 231 gardé » (de A vers B, l’ancienne 7001 vue remplacée)', JSON.stringify(c2));

  const c2b = RG && RG.classerReconnue({ itemId: '7002', uid: '222', numero: '231', numeros: { 7001: { numero: '231', accountId: '111', numberedAt: '2026-12-01' }, 7002: { numero: '231', accountId: '222' } }, presents: new Set(['7001', '7002']), cle: A.cleNum });
  dit(!!c2b && c2b.sorte === 'publiee', 'une ancienne annonce ENCORE présente n’est pas « remplacée » (jamais « republiée » sur une absence non prouvée)', JSON.stringify(c2b));

  console.log('— R3 · la marque de B n’est pas encore lue quand son annonce arrive');
  const r3 = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 111: true, 222: true }, marques: {} });
  dit(!r3.fiches[7002] && r3.nouveaux.length === 0, 'aucun N° neuf tant que ses photos ne sont pas lues (un dossier marqué a perdu son annonce)', JSON.stringify(r3.fiches[7002]));
  const r3b = passage({ items: [ann(7002, B2)], fiches: r3.fiches, dossiers: D, pool: r3.pool, complets: { 111: true, 222: true }, marques: { 7002: 'k601572' } });
  dit(r3b.fiches[7002] && r3b.fiches[7002].numero === '231', '… puis la marque lue ⇒ le N° 231', JSON.stringify(r3b.fiches[7002]));
  const vieux = passage({ items: [ann(7003, B2, { t: MAINTENANT - 5 * 86400e3 })], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 222: true }, marques: {} });
  dit(vieux.fiches[7003] && vieux.fiches[7003].numero === '232', 'une annonce jamais lue au-delà de 72 h reçoit son N° neuf (l’attente est bornée)', JSON.stringify(vieux.fiches[7003]));

  const Dc = { f231: dossier(231, 601572, { compte: '111' }) };   // le compte choisi à la création : A
  const r3c = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: Dc, pool: r1.pool, complets: { 222: true }, marques: {} });
  dit(!r3c.fiches[7002], 'même si le dossier a été créé « pour le compte A », B attend la lecture (la republication vient de n’importe quel compte)', JSON.stringify(r3c.fiches[7002]));
  const r3d = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: Dc, pool: r1.pool, complets: { 222: true }, marques: { 7002: 'k601572' } });
  dit(r3d.fiches[7002] && r3d.fiches[7002].numero === '231', '… et reçoit 231 une fois sa marque lue', JSON.stringify(r3d.fiches[7002]));

  console.log('— R4 · le filet : un N° neuf donné avant la lecture');
  const avecNeuf = { ...r1.fiches, 7002: { numero: '232', auto: true, accountId: '222', numberedAt: new Date().toISOString(), nouveau: { at: new Date().toISOString() } } };
  const r4 = passage({ items: [ann(7002, B2)], fiches: avecNeuf, dossiers: D, pool: [...r1.pool, 232], complets: { 222: true }, marques: { 7002: 'k601572' } });
  dit(r4.fiches[7002].numero === '231' && r4.fiches[7002].numeroRendu && r4.fiches[7002].numeroRendu.de === '232' && !r4.fiches[7002].nouveau, 'N° 232 automatique, pas écrit ⇒ repris : 231 (232 noté rendu, plus « à écrire »)', JSON.stringify(r4.fiches[7002]));
  dit(r4.pool.includes(232) && r4.reconnues.some((x) => String(x.id) === '7002'), '… 232 reste brûlé au pool (jamais redonné), la reconnaissance est dite');
  const ecrit = { ...avecNeuf, 7002: { ...avecNeuf[7002], nouveau: { at: avecNeuf[7002].nouveau.at, ecrit: new Date().toISOString() } } };
  const r4b = passage({ items: [ann(7002, B2)], fiches: ecrit, dossiers: D, pool: [...r1.pool, 232], complets: { 222: true }, marques: { 7002: 'k601572' } });
  dit(r4b.fiches[7002].numero === '232', 'déjà écrit sur le carton (« C’est écrit ») ⇒ 232 ne bouge pas', JSON.stringify(r4b.fiches[7002]));
  const main = { ...avecNeuf, 7002: { numero: '232', auto: false, manuelAt: new Date().toISOString(), accountId: '222' } };
  const r4c = passage({ items: [ann(7002, B2)], fiches: main, dossiers: D, pool: [...r1.pool, 232], complets: { 222: true }, marques: { 7002: 'k601572' } });
  dit(r4c.fiches[7002].numero === '232', 'posé à la main ⇒ ne bouge pas', JSON.stringify(r4c.fiches[7002]));

  console.log('— R5 · deux annonces ACTIVES de la même marque');
  const r5 = passage({ items: [ann(7001, A1), ann(7002, B2)], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 111: true, 222: true }, marques: { 7001: 'k601572', 7002: 'k601572' } });
  dit(r5.fiches[7001].numero === '231' && !r5.fiches[7002], 'B ne reçoit NI le 231 (deux articles sous un N°) NI un N° neuf (le même article sous deux N°)', JSON.stringify(r5.fiches[7002]));
  dit(r5.conflits.length === 1 && String(r5.conflits[0].id) === '7002' && r5.conflits[0].numero === '231', '… le conflit est DIT (N° 231)', JSON.stringify(r5.conflits));

  console.log('— R6 · « Pas le même article »');
  const r6 = passage({ items: [ann(7002, B2)], fiches: r2.fiches, dossiers: D, pool: r2.pool, complets: { 222: true }, marques: { 7002: 'k601572' }, refus: { 7002: { fiche: 'f231', numero: '231', at: 'x' } } });
  dit(r6.fiches[7002].numero === '232' && r6.fiches[7002].nouveau && !r6.fiches[7002].enAttente, 'l’annonce reçoit un N° NEUF (232, à écrire sur son carton), le lien est défait', JSON.stringify(r6.fiches[7002]));
  dit(!Object.entries(r6.fiches).some(([id, e]) => id !== '7001' && e && e.numero === '231'), '… le 231 n’est donné à personne d’autre');
  const r6b = passage({ items: [ann(7002, B2)], fiches: r6.fiches, dossiers: D, pool: r6.pool, complets: { 222: true }, marques: { 7002: 'k601572' }, refus: { 7002: { fiche: 'f231', numero: '231', at: 'x' } } });
  dit(r6b.fiches[7002].numero === '232', '… et la marque ne le relie plus au passage suivant', JSON.stringify(r6b.fiches[7002]));

  console.log('— R7 · marque illisible, dossier vendu');
  const r7 = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 222: true }, marques: {}, sans: ['7002'] });
  dit(r7.fiches[7002] && r7.fiches[7002].numero === '232', 'toutes ses photos lues sans marque (recadrée, recompressée) ⇒ N° neuf 232, rien deviné', JSON.stringify(r7.fiches[7002]));
  const r7b = passage({ items: [ann(7002, B2)], fiches: r1.fiches, dossiers: D, pool: r1.pool, complets: { 222: true }, marques: {}, ventes: { t1: { numero: '231' } } });
  dit(r7b.fiches[7002] && r7b.fiches[7002].numero === '232', 'le dossier 231 est VENDU ⇒ une annonce neuve n’attend pas sa marque', JSON.stringify(r7b.fiches[7002]));

  console.log('— R8 · 50 dossiers identiques republiés sur B');
  {
    const dos = {}, avant = {}, items = [], marques = {};
    const pool = Array.from({ length: 300 }, (_, i) => i + 1);
    for (let i = 0; i < 50; i++) {
      const n = 201 + i, id = 100000 + i * 7;
      dos['f' + n] = dossier(n, id);
      avant[String(8000 + i)] = { numero: String(n), accountId: '111', enAttente: { fiche: 'f' + n, par: 'marque' }, numberedAt: new Date(MAINTENANT - 86400e3).toISOString() };
      items.push(ann(9000 + i, B2));
      marques[String(9000 + (49 - i))] = 'k' + id;   // l'ordre des annonces n'est PAS celui des dossiers
    }
    const r8 = passage({ items, fiches: avant, dossiers: dos, pool, complets: { 222: true }, marques });
    const bons = items.every((it, j) => r8.fiches[it.id] && r8.fiches[it.id].numero === String(201 + (49 - j)));
    dit(bons && r8.nouveaux.length === 0, '50 articles identiques (titre, marque, taille) ⇒ chacun SON N°, par SA marque, aucun neuf', items.slice(0, 3).map((it) => it.id + '→' + (r8.fiches[it.id] || {}).numero).join(' '));
    const deux = passage({ items: [ann(9100, B2), ann(9101, B2)], fiches: avant, dossiers: dos, pool, complets: { 222: true }, marques: { 9100: 'k100000', 9101: 'k100000' } });
    const n0 = (deux.fiches[9100] || {}).numero, n1 = (deux.fiches[9101] || {}).numero;
    dit([n0, n1].filter((x) => x === '201').length === 1 && [n0, n1].filter(Boolean).length === 1 && deux.conflits.length === 1, 'une marque ⇒ un article : la même marque sur deux annonces actives ⇒ une seule reçoit 201, l’autre est un conflit dit', `${n0} ${n1} ${JSON.stringify(deux.conflits)}`);
  }

  console.log('— R9 · l’île : une fois par événement');
  if (RG) {
    const e = [{ id: RG.idEvenement('republiee', '7002', '231') }];
    const h1 = RG.ajouterHistorique([], e), h2 = RG.ajouterHistorique(h1.liste, e);
    dit(h1.neufs.length === 1 && h2.neufs.length === 0, 'le même événement n’est jamais redit (historique synchronisé)');
    const AN = await imp('src/reconnu/annoncer.js');
    dit(!AN || typeof AN.evenementsDe === 'function', 'src/reconnu/annoncer.js construit les événements');
  } else dit(false, 'src/reconnu/regle.js existe');
  const src = (lire('src/ecrans/Comptabilite.jsx') || '').replace(/\/\/[^\n]*/g, '');
  dit(/import\('\.\.\/reconnu\/annoncer\.js'\)\.then\(\(m\) => m\.annoncerReconnus\(/.test(src), 'la numérotation appelle l’île de reconnaissance');

  console.log(ko ? `\n❌ Reconnu par VRM : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ Reconnu par VRM : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
