#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « N° 12 RECONNU » ET « L'ANCIENNE ANNONCE EST ENCORE EN LIGNE » (16 déc. 2026, ext. 5.667 `reconnurepub`)
//  Julien : « Pour les repu ça doit être bien fait et je veux que quand l'extension reconnaît un numéro elle dit qu'elle a
//  reconnu et elle dit si tu as oublié de supprimer l'annonce originale. » — « ce n'est pas l'extension qui republie, c'est
//  également dans l'application ».
//  Règle : src/reconnu/ancienne.js <ancienne-regle>. Tout est INVENTÉ (le dépôt est public).
//   A  l'APP, la VRAIE numérotation (Comptabilite.jsx, <numerotation-passage>, EXÉCUTÉE) : 50 paires IDENTIQUES (titre, marque,
//      taille, photo) republiées à la main, chacune reconnue par SA marque ; l'ancienne de la N° 117 SEULE est encore en ligne
//      (lecture complète, fraîche) ⇒ UN avertissement, sur elle, qui nomme SON ancienne ; les 49 autres : « N° X reconnu ».
//      L'ancienne d'un compte dont la lecture est PARTIELLE ⇒ aucun avertissement (pas su). Une fois : le même passage redit rien.
//   E  l'EXTENSION, le VRAI background.js (vm) : `reconnuApresMarque` après la lecture d'une marque ⇒ `robotDit` « reconnu »
//      (« ancienne » seulement pour la vraie, PROUVÉE par la lecture complète < 24 h de son compte) ; lecture vieille de 30 h ⇒
//      aucun avertissement ; deux dossiers sous la même marque ⇒ rien ; l'ancienne lue elle-même ⇒ rien ; une fois par annonce ;
//      un autre compte de destination ; `main` illisible ⇒ rien ; rien n'est jamais supprimé (aucune écriture vers Vinted).
//   P  « N° 117 · relié par … » (src/reconnu/pourquoi.js <pourquoi-regle>) : chaque identité SA raison ; la VRAIE numérotation
//      l'ÉCRIT sur la fiche où elle pose le N° (marque ⇒ filigrane, vente ⇒ annonce, rien ⇒ nouveau numéro) ; « Recharge la page
//      pour confirmer » seulement si la lecture complète a > 24 h ou si le lien ne vient QUE de l'e-mail ; E10 : le robot de la
//      page (`pourquoiIci`) une fois par annonce, jamais pour l'annonce d'un autre vendeur.
//   R  la copie de l'extension EST celle de l'app (`recopier-gardes-extension.cjs --verifie`).
//  `--src <arbre>` : le code d'avant (rouge). `--mutation=toutes` : chaque règle affaiblie ROUGIT l'audit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const MUTATIONS = {
  // « pas su » vaut « en ligne » : une annonce présente d'une lecture partielle avertirait.
  pasSu: ['src/ecrans/Comptabilite.jsx', 'if (x) return lectureCompleteAnnonce(x, listings) ? true : null;', 'if (x) return true;'],
  // deux dossiers sous la même marque : on en prendrait un.
  collision: ['src/reconnu/ancienne.js', 'if (ouverts.length + fichesX.length !== 1) return null;', 'if (!ouverts.length && !fichesX.length) return null;'],
  // la fraîcheur de la lecture de l'extension oubliée.
  frais: ['vinted-sync-extension/background.js', "if (!r || !isFinite(r.lu) || !(Date.now() - r.lu <= ENLIGNE_FRAIS_MS) || (r.aConfirmer && r.aConfirmer.length) || r.pubPasSu) return null;", 'if (!r) return null; r.enLigne = r.enLigne.concat(r.aConfirmer || []);'],
  // une fois par annonce oublié.
  unefois: ['vinted-sync-extension/background.js', 'if (vus[dit.id]) return false;                                         // une fois par annonce', ''],
  // le compte de destination oublié.
  compte: ['src/reconnu/ancienne.js', "if (!uidOk(u) || destDe(s) !== u || !idAnnonceOk(anc)) return null;", 'if (!idAnnonceOk(anc)) return null;'],
  // (relié par) le conseil sur chaque page, même quand tout est frais.
  conseilPartout: ['src/reconnu/pourquoi.js', 'if (vieille || emailSeul) conseil = \'recharger\';', "conseil = 'recharger';"],
  // (relié par) l'e-mail jamais confirmé par une lecture.
  emailOublie: ['src/reconnu/pourquoi.js', 'if (vieille || emailSeul) conseil = \'recharger\';', "if (vieille) conseil = 'recharger';"],
  // (relié par) la raison re-devinée au lieu d'être écrite : tout devient « photo ».
  raisonDevinee: ['src/ecrans/Comptabilite.jsx', "const tRC = (par) => (typeof traceRC === 'function' && par ? traceRC(par) : {});", "const tRC = (par) => (typeof traceRC === 'function' && par ? traceRC('photo') : {});"],
  // (relié par) une fois par annonce oublié côté extension.
  pourquoiUneFois: ['vinted-sync-extension/background.js', 'if (dits[p.id]) return { ok: true, dire: false, id: p.id };', ''],
  // (relié par) l'annonce d'un autre vendeur.
  pourquoiSienne: ['vinted-sync-extension/background.js', 'if (!sienne) return { ok: true, dire: false };', ''],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let attrapees = 0;
  for (const nom of noms) {
    const m = MUTATIONS[nom]; if (!m) { console.log(`❌ mutation inconnue : ${nom}`); continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-rr-'));
    for (const d of ['src', 'api/_lib', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true, filter: (f) => !/node_modules|\.zip$|\.png$|\.webp$|\.woff2?$|captures/.test(f) });
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(t, 'node_modules')); } catch (_) {}
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, m[0]); const src = fs.readFileSync(p, 'utf8');
    if (!src.includes(m[1])) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${m[0]}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, src.replace(m[1], m[2]));
    // La règle de l'app est recopiée dans l'extension : la mutation de la règle vaut des deux côtés.
    if (m[0] === 'src/reconnu/ancienne.js' || m[0] === 'src/reconnu/pourquoi.js') spawnSync(process.execPath, [path.join(t, 'scripts', 'recopier-gardes-extension.cjs')], { encoding: 'utf8' });
    const r = spawnSync(process.execPath, [__filename, '--src', t], { encoding: 'utf8', maxBuffer: 1 << 26 });
    fs.rmSync(t, { recursive: true, force: true });
    const rouge = r.status !== 0;
    if (rouge) attrapees++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'ROUGIT l’audit' : 'passe : l’audit ne la voit pas'}`);
    if (!rouge) console.log((r.stdout || '').split('\n').slice(-12).join('\n'));
  }
  console.log(`${attrapees}/${noms.length} mutation(s) attrapée(s)`);
  process.exit(attrapees === noms.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return null; } };
function constante(app, nom) {
  const i = app.indexOf(`\nconst ${nom} = `); if (i < 0) return null;
  const lignes = app.slice(i + 1).split('\n');
  if (/;\s*$/.test(lignes[0]) && (lignes[0].match(/\{/g) || []).length === (lignes[0].match(/\}/g) || []).length) return lignes[0];
  const out = []; for (const l of lignes) { out.push(l); if (l === '};') break; } return out.join('\n');
}
const MAINTENANT = Date.now();
const iso0 = (t) => new Date(t).toISOString();
const N = 50, VRAIE = 17;                 // la N° 117 : la seule dont l'ancienne est encore en ligne
const ANC = (i) => String(20000 + i), NV = (i) => String(30000 + i), MID = (i) => 400000 + i * 131, NUM = (i) => String(100 + i);
const TITRE = 'Nike Air Max 90 blanche 42';

(async () => {
  // ══ A · L'APP ═════════════════════════════════════════════════════════════
  console.log('— A · l’app : la VRAIE numérotation (Comptabilite.jsx) exécutée');
  const RM = await imp('src/republierMain.js'), AA = await imp('src/annoncesActions.js'), R = await imp('src/repriseNumero.js');
  const EA = await imp('src/enAttente.js'), NN = await imp('src/numerosNouvelles.js'), E = await imp('src/numeroEcrit.js'), C = await imp('src/accueilReste/cartonsNumeros.js');
  const RT = await imp('src/republieTelephone.js'), RP = await imp('src/enAttente/reprise.js'), RG = await imp('src/reconnu/regle.js'), P = await imp('src/numeroPartout.js');
  const RC = await imp('src/reconnu/ancienne.js'), PQ = await imp('src/reconnu/pourquoi.js');
  const APP = lire('src/App.jsx'), COMPTA = lire('src/ecrans/Comptabilite.jsx');
  const fin = COMPTA.indexOf('// </numerotation-passage>');
  let debut = COMPTA.lastIndexOf('const reconnuRefus = ', fin); if (debut < 0) debut = COMPTA.lastIndexOf('const decisionAnnonceEA = ', fin);
  const corps = debut > 0 && fin > debut ? COMPTA.slice(debut, fin) : '';
  const aidesN = ['cleNum', 'NUM_OK', 'entreePool', 'prochainLibre', 'photoKey', 'ficheEcrite'].map((n) => [n, constante(APP, n)]);
  dit(!!corps && aidesN.every(([, t]) => t) && RM && AA && R && EA, 'A · la numérotation et ses fonctions sont trouvées');
  const aCtx = vm.createContext({}); vm.runInContext(aidesN.map(([, t]) => t).join('\n') + '\n;globalThis.__a = { cleNum, entreePool, prochainLibre, photoKey, ficheEcrite };', aCtx);
  const A = aCtx.__a;
  const reprenable = (n) => { const s = String(n == null ? '' : n).trim(); return s && !/^B\d/i.test(s) ? s : null; };
  const passage = ({ items, presentes, fiches = {}, pool = [], complets, marques = {}, suivis = {}, plus = {} }) => {
    const uidDe = new Map(items.map((it) => [String(it.id), String(it._acc.vinted_user_id)]));
    const lM = RM.liensParMarque(suivis, { marques, compteDe: (id) => uidDe.get(String(id)) || '', fiches: {} });
    const eff = RM.suivisAvecMarques(suivis, lM);
    const recrees = AA.fusionLiensRecrees({}, AA.liensRepubMain(eff, { presentes: new Set(presentes || []), dejaRecrees: {} }));
    const nextNum = JSON.parse(JSON.stringify(fiches));
    const nextUsed = new Set(pool), taken = new Set(pool), takenK = new Set(pool.map(String));
    const eaOuvertes = EA.fichesOuvertes({});
    const ctx = {
      recreesEff: recrees, repriseNumerosRecreation: R.repriseNumerosRecreation, fichesAnciennesAnnulees: () => ({}), repubMain: suivis, repubMainEff: eff, saleOv: {},
      numeroReprenable: reprenable, numVentesParIdentite: { parItem: {}, parPhoto: {} }, items, dateMiseEnLigneMs: (it) => it.t || 0, listingDates: {},
      numeroEcritActif: () => false, lectureEcriteVinted: (it) => E.lireNumeroEcrit({ titre: it && it.title, description: '' }), annonceNumerotable: () => true, retenirNumerosNeufs: C.retenirNumerosNeufs,
      load: (k, d) => (k === 'vrm_numero_ecrit' ? { actif: false, choisi: '2026-11-01T00:00:00.000Z' } : d), CLE_NUMERO_ECRIT: 'vrm_numero_ecrit', CLE_FICHES_EA: 'vrm_fiches_neuves', clesLuesEnDouble: C.clesLuesEnDouble,
      nextNum, nextUsed, taken, takenK, byPhoto: {}, byPhotoDup: new Set(), reservesNum: { parItem: {}, cles: new Set() }, horsLigneMaintenant: () => false, prefNum: '',
      decisionEcrite: E.decisionEcrite, numeroNeufPermis: NN.numeroNeufPermis, lectureCompleteDe: NN.lectureCompleteDe, lectureCompleteAnnonce: NN.lectureCompleteAnnonce, marquerNouveau: NN.marquerNouveau,
      listings: { items, complets, ko: [] }, changed: false, ...A,
      lireObjet: () => ({}), VUS_EN_LIGNE: 'v', CYCLE_DECISIONS: 'c', CLE_PHOTOS_VRM: 'p', CLE_EMPREINTES_FICHES: 'e', CLE_REPUB_REPONSES: 'r', CLE_REPUB_ATTENTE: 'a',
      empreintesVinted: {}, venduesVinted: new Set(), annonceDeclareePartie: () => false, pairsLost: {},
      disparuesDuCompte: RT && RT.disparuesDuCompte, decisionRepublie: RT && RT.decisionRepublie, empreintesDe: RT ? RT.empreintesDe : () => [],
      eaOuvertes, eaReponses: {}, eaOrigines: RP ? RP.originesReprise(eaOuvertes, A.cleNum) : {}, eaEnDouble: new Set(), eaPrises: new Set(),
      identiteEnAttente: EA.identiteEnAttente, candidatsEnAttente: EA.candidatsEnAttente, decisionEnAttente: EA.decisionEnAttente, attendLectureEA: EA.attendLecture,
      cibleAnnonceEA: EA.cibleAnnonce, eaMarques: marques, eaMarquesSans: new Set(), empRep: () => null,
      refuseePourRC: RG && RG.refuseePour, republiablesRC: RG && RG.republiables, reprenableParMarqueRC: RG && RG.reprenableParMarque, CLE_REFUS_RC: 'vrm_reconnu_refus',
      decisionSansFiligrane: () => ({ action: 'neuf' }),
      ...(P ? { questionEchue: (t) => P.questionEchue(t, MAINTENANT) } : {}),
      ...(RM.attenteRepubMain ? { attenteRepubMain: (o) => RM.attenteRepubMain({ ...o, maintenant: MAINTENANT }) } : {}),
      ...(RC ? { aDireRC: RC.aDire, idReconnuRC: RC.idReconnu } : {}),
      ...(PQ ? { traceRC: PQ.trace } : {}),
      ...plus,
    };
    vm.createContext(ctx);
    try { return vm.runInContext(`(() => { with (this) { ${corps}\n return { nextNum, dits: typeof repubReconnus !== 'undefined' ? repubReconnus : null }; } }).call(this)`, ctx); }
    catch (e) { return { erreur: String(e && e.message || e), dits: null, nextNum: {} }; }
  };
  const acc = (uid) => ({ vinted_user_id: String(uid) });
  const annonce = (id, uid = '111', o = {}) => ({ id, title: TITRE, brand: 'Nike', size: '42', photo: 'https://images1.vinted.net/t/01_x/f800/meme.jpeg', _acc: acc(uid), t: MAINTENANT - 3600e3, ...o });
  const suivi = (i, o = {}) => ({ uid: '111', num: NUM(i), titre: TITRE, at: new Date(MAINTENANT - 5 * 3600e3).toISOString(), marqueId: MID(i), marquees: true, marqueesAt: new Date(MAINTENANT - 5 * 3600e3).toISOString(), photosAt: new Date(MAINTENANT - 5 * 3600e3).toISOString(), ...o });
  const pool = Array.from({ length: 280 }, (_, i) => i + 1);
  const suivis = {}, fiches = {}, marques = {}, items = [];
  for (let i = 0; i < N; i++) {
    suivis[ANC(i)] = suivi(i); fiches[ANC(i)] = { numero: NUM(i), auto: true, accountId: '111' }; marques[NV(i)] = 'k' + MID(i);
    items.push(annonce(NV(i)));
  }
  items.push(annonce(ANC(VRAIE)));       // SEULE l'ancienne de la N° 117 est encore en ligne
  // A1 · 50 paires identiques, une seule ancienne encore en ligne, lecture complète et fraîche.
  const r1 = passage({ items, presentes: items.map((x) => x.id), fiches, pool, complets: { 111: true }, marques, suivis });
  const d1 = Array.isArray(r1.dits) ? r1.dits : [];
  const av = d1.filter((x) => x.ancien);
  dit(!r1.erreur && av.length === 1 && av[0].item === NV(VRAIE) && av[0].numero === NUM(VRAIE) && av[0].ancien === ANC(VRAIE),
    `A1 · ${N} paires IDENTIQUES : UN seul avertissement « l’ancienne est encore en ligne », sur la N° ${NUM(VRAIE)}, qui nomme SON ancienne (${ANC(VRAIE)})`, r1.erreur || av);
  const rec = d1.filter((x) => !x.ancien);
  const justes = rec.filter((x) => { const i = Number(x.item) - 30000; return i >= 0 && i < N && i !== VRAIE && x.numero === NUM(i); }).length;
  dit(rec.length === N - 1 && justes === N - 1, `A1 · les ${N - 1} autres : « N° X reconnu », chacune SON N° (${justes}/${N - 1}), aucune autre alerte`, rec.slice(0, 3));
  dit(Object.entries(r1.nextNum || {}).filter(([id]) => id.startsWith('3')).every(([id, e]) => id === NV(VRAIE) ? !(e && String(e.numero || '').trim()) : e && e.numero === NUM(Number(id) - 30000)),
    'A1 · les N° posés restent ceux d’avant : la N° 117 attend (l’ancienne encore là), les autres reprennent LE leur');
  // A2 · la lecture du compte de l'ancienne est PARTIELLE ⇒ pas su ⇒ aucun avertissement.
  const r2 = passage({ items, presentes: items.map((x) => x.id), fiches, pool, complets: {}, marques, suivis });
  dit(!r2.erreur && Array.isArray(r2.dits) && !r2.dits.some((x) => x.ancien), 'A2 · lecture PARTIELLE du compte de l’ancienne ⇒ aucun avertissement (pas su ne vaut pas « en ligne »)', r2.erreur || (r2.dits || []).filter((x) => x.ancien));
  // A3 · l'ancienne n'est PAS dans la lecture (supprimée) ⇒ la reprise lui rend SON N°, « N° 117 reconnu », aucun avertissement.
  const r3 = passage({ items: items.filter((x) => x.id !== ANC(VRAIE)), presentes: items.filter((x) => x.id !== ANC(VRAIE)).map((x) => x.id), fiches, pool, complets: { 111: true }, marques, suivis });
  const d3 = (r3.dits || []).find((x) => x.item === NV(VRAIE));
  dit(!r3.erreur && d3 && !d3.ancien && d3.numero === NUM(VRAIE) && r3.nextNum[NV(VRAIE)] && r3.nextNum[NV(VRAIE)].numero === NUM(VRAIE), 'A3 · l’ancienne supprimée ⇒ la nouvelle reprend 117 et l’app dit « N° 117 reconnu », sans avertissement', r3.erreur || d3);
  // A4 · l'île : une fois (l'historique) ; l'avertissement dit aussi « reconnu » (il ne se redit pas ensuite), l'inverse non.
  if (RG) {
    const ev = (d) => ({ id: d.id, ...(d.ancien ? { vus: [d.idReconnu] } : {}), sorte: d.ancien ? 'ancienne' : 'repub', numero: d.numero, item: d.item });
    const h1 = RG.ajouterHistorique([], d1.map(ev));
    const h2 = RG.ajouterHistorique(h1.liste, d1.map(ev));
    const h3 = RG.ajouterHistorique(h1.liste, (r3.dits || []).map(ev));
    dit(h1.neufs.length === N && h2.neufs.length === 0 && !h3.neufs.some((x) => x.item === NV(VRAIE)), 'A4 · une fois : redonné ⇒ rien ; « reconnu » après l’avertissement ⇒ rien de plus', { a: h1.neufs.length, b: h2.neufs.length, c: h3.neufs.map((x) => x.id) });
  }

  // ══ P · « N° 117 · RELIÉ PAR … » (<pourquoi-regle>) ═══════════════════════
  console.log('— P · ce qui a relié l’annonce à son N° : écrit où le N° est posé, dit tel quel');
  dit(!!(PQ && PQ.pourquoiAnnonce && PQ.clesPourquoi && PQ.trace), 'P · la règle src/reconnu/pourquoi.js existe');
  if (PQ) {
    const H = 3600e3, F = (par, o = {}) => ({ numero: '117', accountId: '111', numberedAt: iso0(MAINTENANT - 72 * H), ...(par ? { relie: { par, at: iso0(MAINTENANT - 72 * H) } } : {}), ...o });
    // P1 · chaque identité : SA phrase ; lecture complète fraîche ⇒ aucun conseil.
    const raisons = ['filigrane', 'photo', 'annonce', 'reprise', 'toi', 'email', 'reference', 'ecrit', 'neuf'];
    const p1 = raisons.map((r) => [r, PQ.pourquoiAnnonce({ item: '30017', fiche: F(r), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT })]);
    dit(p1.every(([r, x]) => x.raison === r && x.numero === '117' && x.conseil === null && PQ.clesPourquoi(x).t0 === 'rel.' + r && PQ.clesPourquoi(x).t1 === ''),
      'P1 · chaque identité dit SA raison (filigrane, photo, annonce, reprise, toi, e-mail, référence, N° écrit, neuf) ; lecture fraîche ⇒ aucun conseil', p1.map(([r, x]) => [r, x.raison, x.conseil]));
    // P2 · N° d'avant (aucune trace) : le N° seul ; posé à la main (manuelAt) : « par toi » ; sans N° : « pas encore relié », rien d'autre.
    const av = PQ.pourquoiAnnonce({ item: '1', fiche: F(null), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT });
    const ma = PQ.pourquoiAnnonce({ item: '1', fiche: F(null, { manuelAt: iso0(MAINTENANT - H) }), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT });
    const sans = PQ.pourquoiAnnonce({ item: '1', fiche: null, lueMs: 0, maintenant: MAINTENANT, majDue: true });
    dit(av.raison === '' && PQ.clesPourquoi(av).t0 === 'rel.numero' && ma.raison === 'toi' && sans.numero === '' && sans.conseil === null && PQ.clesPourquoi(sans).t0 === 'rel.pasRelie' && PQ.clesPourquoi(sans).t1 === '',
      'P2 · N° d’avant : le N° seul (aucune raison inventée) ; à la main : « par toi » ; sans N° : « N° pas encore relié » et rien d’autre', { av, ma, sans });
    // P3 · le conseil : lecture de 30 h ⇒ recharger (toutes les raisons) ; jamais lue (0) ⇒ recharger ; pas sue (null) ⇒ rien ;
    //      e-mail SEUL sans lecture après ⇒ recharger, confirmé par une lecture faite après ⇒ rien ; extension en retard ⇒ « à jour ».
    const vieux = raisons.map((r) => PQ.pourquoiAnnonce({ item: '1', fiche: F(r), lueMs: MAINTENANT - 30 * H, maintenant: MAINTENANT }).conseil);
    const jamais = PQ.pourquoiAnnonce({ item: '1', fiche: F('photo'), lueMs: 0, maintenant: MAINTENANT }).conseil;
    const pasSu = PQ.pourquoiAnnonce({ item: '1', fiche: F('photo'), lueMs: null, maintenant: MAINTENANT }).conseil;
    const emSeul = PQ.pourquoiAnnonce({ item: '1', fiche: F('email', { relie: { par: 'email', at: iso0(MAINTENANT - 60e3) } }), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT }).conseil;
    const emConf = PQ.pourquoiAnnonce({ item: '1', fiche: F('email', { relie: { par: 'email', at: iso0(MAINTENANT - H) } }), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT }).conseil;
    const maj = PQ.pourquoiAnnonce({ item: '1', fiche: F('photo'), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT, majDue: true });
    dit(vieux.every((c) => c === 'recharger') && jamais === 'recharger' && pasSu === null && emSeul === 'recharger' && emConf === null && maj.conseil === 'maj' && PQ.clesPourquoi(maj).t1 === 'rel.maj',
      'P3 · « Recharge la page » seulement si la lecture a > 24 h, n’a jamais eu lieu, ou si le lien ne vient QUE de l’e-mail ; pas su ⇒ rien ; retard ⇒ « Mets l’extension à jour »', { vieux, jamais, pasSu, emSeul, emConf, maj: maj.conseil });
    // P4 · une fois par annonce : l'identifiant change avec le N° ou la raison, pas avec la lecture.
    const i1 = PQ.pourquoiAnnonce({ item: '9', fiche: F('photo'), lueMs: MAINTENANT - 30 * H, maintenant: MAINTENANT }).id;
    const i2 = PQ.pourquoiAnnonce({ item: '9', fiche: F('photo'), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT }).id;
    const i3 = PQ.pourquoiAnnonce({ item: '9', fiche: F('filigrane'), lueMs: MAINTENANT - 600e3, maintenant: MAINTENANT }).id;
    dit(i1 === i2 && i1 !== i3, 'P4 · une fois par annonce (l’identifiant = annonce, N°, raison)', { i1, i2, i3 });
  }
  // P5 · la VRAIE numérotation ÉCRIT la raison sur la fiche, par l'identité qui a posé le N° (A1 : la marque de chaque paire ; A3 aussi).
  { const parDe = (nn, id) => nn && nn[id] && nn[id].relie && nn[id].relie.par;
    const fil = Array.from({ length: N }, (_, i) => i).filter((i) => i !== VRAIE).map((i) => parDe(r1.nextNum, NV(i)));
    dit(fil.length === N - 1 && fil.every((p) => p === 'filigrane') && parDe(r3.nextNum, NV(VRAIE)) === 'filigrane',
      `P5 · la numérotation écrit « relié par le filigrane » sur les ${N - 1} paires reprises par LEUR marque (et la N° 117 une fois l’ancienne partie)`, fil.slice(0, 4).concat([parDe(r3.nextNum, NV(VRAIE))]));
    // Une annonce SANS identité (autre photo, aucune marque, aucune fiche) reçoit un N° neuf : « nouveau numéro ».
    const seule = annonce('39999', '111', { photo: 'https://images1.vinted.net/t/01_x/f800/autre.jpeg' });
    const r5 = passage({ items: [seule], presentes: ['39999'], fiches: {}, pool, complets: { 111: true }, marques: {}, suivis: {} });
    const f5 = r5.nextNum && r5.nextNum['39999'];
    dit(!r5.erreur && f5 && String(f5.numero || '') && parDe(r5.nextNum, '39999') === 'neuf', 'P5 · une annonce sans aucune identité : N° neuf, « nouveau numéro » écrit sur sa fiche', r5.erreur || f5);
    // Le N° d'une VENTE relié par son annonce (identifiant de la transaction) : « par l'annonce Vinted ».
    const ctxV = { numVentesParIdentite: { parItem: { 39998: '233' }, parPhoto: {}, parItemPar: { 39998: 'annonce' }, parPhotoPar: {} } };
    const r6 = passage({ items: [annonce('39998', '111', { photo: 'https://images1.vinted.net/t/01_x/f800/vente.jpeg' })], presentes: ['39998'], fiches: {}, pool, complets: { 111: true }, marques: {}, suivis: {}, plus: ctxV });
    dit(!r6.erreur && r6.nextNum['39998'] && r6.nextNum['39998'].numero === '233' && parDe(r6.nextNum, '39998') === 'annonce', 'P5 · le N° d’une vente repris par l’identifiant de son annonce : « relié par l’annonce Vinted »', r6.erreur || r6.nextNum['39998']); }

  // ══ E · L'EXTENSION ═══════════════════════════════════════════════════════
  console.log('— E · l’extension : le VRAI background.js');
  const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
  const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
  const iso = (t) => new Date(t).toISOString();
  const lignesDe = ({ cap = MAINTENANT - 600e3, ouvertes = [ANC(VRAIE)], suivisX = suivis, enplus = {} } = {}) => Object.assign({
    main: { vrm_repub_main: suivisX, vrm_fiches_neuves: {}, vinted_annonce_numeros: fiches },
    harvest_111_listings: { uid: '111', capturedAt: iso(cap), payload: { items: [...ouvertes.map((id) => ({ id: Number(id), title: TITRE, is_closed: false })), ...Array.from({ length: N }, (_, i) => ({ id: Number(NV(i)), title: TITRE, is_closed: false }))] } },
    harvest_111_supprimees: { ids: {} },
  }, enplus);
  const fond = (lignes) => {
    const f = faireFond({ src: BG, lignes });
    f.dits = []; const r0 = f.ctx.robotDit;
    if (typeof r0 === 'function') f.ctx.robotDit = async (d) => { f.dits.push(JSON.parse(JSON.stringify(d))); return r0(d); };
    f.ecritsVinted = () => f.j.vinted.filter((x) => String(x.methode || x.method || 'GET').toUpperCase() !== 'GET').length;
    return f;
  };
  const tous = async (f, ids = Array.from({ length: N }, (_, i) => i)) => { for (const i of ids) if (typeof f.ctx.reconnuApresMarque === 'function') await f.ctx.reconnuApresMarque({ id: NV(i), uid: '111', code: 'k' + MID(i) }); };
  // E1 · 50 identiques, lecture complète de 10 min : un seul avertissement.
  { const f = fond(lignesDe()); await tous(f);
    const anc = f.dits.filter((d) => d.issue === 'ancienne');
    dit(typeof f.ctx.reconnuApresMarque === 'function' && anc.length === 1 && anc[0].num === NUM(VRAIE) && anc[0].ancien === ANC(VRAIE) && anc[0].quoi === 'reconnu' && anc[0].compte === '111',
      `E1 · ${N} paires IDENTIQUES : le robot avertit UNE fois, pour la N° ${NUM(VRAIE)}, avec SON ancienne (${ANC(VRAIE)})`, anc);
    const oks = f.dits.filter((d) => d.issue === 'ok');
    dit(oks.length === N - 1 && oks.every((d) => d.num === NUM(Number(d.num) - 100) && Number(d.num) - 100 !== VRAIE), `E1 · les ${N - 1} autres : « N° X reconnu », chacune SON N°`, oks.length);
    const st = (f.store.vrmRobotDits || []);
    dit(st.some((d) => d.quoi === 'reconnu' && d.issue === 'ancienne' && d.ancien === ANC(VRAIE) && d.num === NUM(VRAIE)), 'E1 · rangé pour la page (`vrmRobotDits`, quoi « reconnu », l’ancienne nommée)', st.slice(-2));
    dit(f.ecritsVinted() === 0, 'E1 · aucune écriture vers Vinted (rien n’est supprimé : le bouton ouvre l’ancienne, la suppression reste SON clic)', f.j.vinted.slice(0, 3));
    // E2 · une fois par annonce.
    const avant = f.dits.length; await tous(f, [VRAIE, 3]);
    dit(f.dits.length === avant, 'E2 · relue encore : rien de redit (une fois par annonce)', f.dits.slice(avant)); }
  // E3 · lecture du compte vieille de 30 h ⇒ pas su ⇒ aucun avertissement (« N° reconnu » reste dit).
  { const f = fond(lignesDe({ cap: MAINTENANT - 30 * 3600e3 })); await tous(f, [VRAIE]);
    dit(f.dits.length === 1 && f.dits[0].issue === 'ok' && f.dits[0].num === NUM(VRAIE), 'E3 · lecture de son compte vieille de 30 h ⇒ « N° 117 reconnu » sans avertissement (pas su)', f.dits); }
  // E4 · l'ancienne PAS dans la lecture complète ⇒ aucun avertissement.
  { const f = fond(lignesDe({ ouvertes: [] })); await tous(f, [VRAIE]);
    dit(f.dits.length === 1 && f.dits[0].issue === 'ok', 'E4 · l’ancienne n’est plus en ligne ⇒ « N° 117 reconnu » seulement', f.dits); }
  // E5 · deux dossiers sous la même marque ⇒ rien (jamais l'un des deux deviné).
  { const sx = { ...suivis, 29999: suivi(VRAIE, { num: '999' }) };
    const f = fond(lignesDe({ suivisX: sx })); await tous(f, [VRAIE]);
    dit(f.dits.length === 0, 'E5 · deux suivis ouverts sous la même marque ⇒ rien n’est dit', f.dits); }
  // E6 · l'ANCIENNE elle-même porte la marque (marque reprise d'une republication à l'autre) ⇒ jamais un avertissement sur elle.
  { const f = fond(lignesDe()); if (typeof f.ctx.reconnuApresMarque === 'function') await f.ctx.reconnuApresMarque({ id: ANC(VRAIE), uid: '111', code: 'k' + MID(VRAIE) });
    dit(f.dits.length === 0, 'E6 · l’ancienne lue elle-même (même marque) ⇒ rien (jamais « supprime-toi »)', f.dits); }
  // E7 · republiée sur un AUTRE compte (destination 222) : l'ancienne (compte 111) encore en ligne ⇒ avertie, sur le compte 222.
  { const sx = { [ANC(VRAIE)]: suivi(VRAIE, { dest: '222' }) };
    const f = fond(lignesDe({ suivisX: sx }));
    if (typeof f.ctx.reconnuApresMarque === 'function') { await f.ctx.reconnuApresMarque({ id: NV(VRAIE), uid: '111', code: 'k' + MID(VRAIE) }); await f.ctx.reconnuApresMarque({ id: NV(VRAIE), uid: '222', code: 'k' + MID(VRAIE) }); }
    dit(f.dits.length === 1 && f.dits[0].issue === 'ancienne' && f.dits[0].compte === '222' && f.dits[0].ancien === ANC(VRAIE), 'E7 · republiée sur SON autre compte : avertie sur ce compte-là seulement (identité = marque ET compte de destination)', f.dits); }
  // E8 · `main` illisible ⇒ rien.
  { const f = faireFond({ src: BG, lignes: lignesDe(), lectureKO: (u) => /id=eq\.main|main/.test(String(u)) });
    f.dits = []; const r0 = f.ctx.robotDit; if (typeof r0 === 'function') f.ctx.robotDit = async (d) => { f.dits.push(d); return r0(d); };
    if (typeof f.ctx.reconnuApresMarque === 'function') await f.ctx.reconnuApresMarque({ id: NV(VRAIE), uid: '111', code: 'k' + MID(VRAIE) });
    dit(typeof f.ctx.reconnuApresMarque === 'function' && f.dits.length === 0, 'E8 · `main` illisible ⇒ rien n’est dit', f.dits); }
  // E9 · la page : le robot garde l'entrée 30 min (une entrée « bordereau » 2 min) ; « ancienne » sans identifiant ⇒ refusée.
  { const f = fond(lignesDe());
    const okR = typeof f.ctx.robotDit === 'function' && await f.ctx.robotDit({ p: 'vinted', compte: '111', quoi: 'reconnu', issue: 'ancienne', num: '117' });
    dit(okR === false, 'E9 · « ancienne » sans l’identifiant de l’ancienne annonce ⇒ refusée (jamais un bouton vers nulle part)');
    const capte = lire('vinted-sync-extension/vrm-capte.js');
    dit(/d\.quoi === 'reconnu'/.test(capte) && /T\('ancienne_en_ligne'/.test(capte) && /location\.origin \+ '\/items\/' \+ anc/.test(capte) && !/supprimer\w*\(|sbDelete|method: 'DELETE'/.test(((capte.match(/if \(reconnu\) \{[\s\S]*?continue;\n        \}/) || [''])[0]).replace(/\/\/[^\n]*/g, '')),
      'E9 · la page dit « N° X reconnu », l’avertissement, et son bouton OUVRE l’ancienne (aucune suppression dans ce geste)'); }

  // E10 · « N° 117 · relié par … » sur la page de l'annonce (`pourquoiIci`, action `capteRelie`) : la raison ÉCRITE par l'app,
  //       le conseil seulement s'il est vrai, une fois par annonce, jamais pour l'annonce d'un autre vendeur ; `main` illisible ⇒ rien.
  { const fichesP = { ...fiches };
    for (let i = 0; i < N; i++) fichesP[NV(i)] = { numero: NUM(i), auto: true, accountId: '111', numberedAt: iso(MAINTENANT - 72 * 3600e3), relie: { par: i === 5 ? 'email' : 'filigrane', at: iso(i === 5 ? MAINTENANT - 60e3 : MAINTENANT - 72 * 3600e3) } };
    fichesP['88888'] = { numero: '900', auto: true, accountId: '222', relie: { par: 'photo', at: iso(MAINTENANT - 3600e3) } };
    const lignesP = (cap) => { const l = lignesDe({ cap }); l.main = { ...l.main, vinted_annonce_numeros: fichesP }; return l; };
    const ici = async (f, id) => (typeof f.ctx.pourquoiIci === 'function' ? f.ctx.pourquoiIci(`https://www.vinted.fr/items/${id}-nike-air-max`, 7) : null);
    const avec = (l, ko) => { const f = faireFond({ src: BG, lignes: l, ...(ko ? { lectureKO: ko } : {}) }); f.ctx.compteConnecte = async () => '111'; return f; };
    { const f = avec(lignesP(MAINTENANT - 600e3));
      const a = await ici(f, NV(VRAIE)), b = await ici(f, NV(VRAIE)), e = await ici(f, NV(5)), x = await ici(f, '88888'), s0 = await ici(f, ANC(VRAIE));
      dit(a && a.dire && a.num === NUM(VRAIE) && a.raison === 'filigrane' && a.t0 === 'rel.filigrane' && a.t1 === '', 'E10 · lecture fraîche : « N° 117 · relié par le filigrane de la photo », aucun conseil', a);
      dit(b && b.dire === false, 'E10 · la même annonce rouverte : rien de redit (une fois par annonce)', b);
      dit(e && e.dire && e.raison === 'email' && e.t1 === 'rel.recharger', 'E10 · lien venu de l’e-mail SEUL, aucune lecture depuis : « Recharge la page pour confirmer »', e);
      dit(x && x.dire === false, 'E10 · l’annonce d’un autre vendeur : rien', x);
      dit(s0 && s0.dire && s0.t0 === 'rel.numero' && s0.t1 === '', 'E10 · une fiche d’avant ce lot (aucune raison écrite) : le N° seul, aucune raison inventée', s0); }
    { const f = avec(lignesP(MAINTENANT - 30 * 3600e3)); const a = await ici(f, NV(VRAIE));
      dit(a && a.dire && a.t0 === 'rel.filigrane' && a.t1 === 'rel.recharger', 'E10 · lecture de son compte vieille de 30 h : la raison, puis « Recharge la page pour confirmer »', a); }
    { const l = lignesP(MAINTENANT - 600e3); l.harvest_111_listings.payload.items.push({ id: 77777, title: TITRE, is_closed: false });
      const f = avec(l); const a = await ici(f, '77777');
      dit(a && a.dire && a.t0 === 'rel.pasRelie' && a.t1 === '', 'E10 · une annonce de SON dressing sans N° : « N° pas encore relié », rien d’autre', a); }
    { const f = avec(lignesP(MAINTENANT - 600e3), (u) => /id=eq\.main|main/.test(String(u))); const a = await ici(f, NV(VRAIE));
      dit(typeof f.ctx.pourquoiIci === 'function' && a && a.dire === false, '`main` illisible ⇒ rien n’est dit (pas su)', a); }
    const capte = lire('vinted-sync-extension/vrm-capte.js');
    dit(/envoyer\('capteRelie'\)/.test(capte) && /location\.reload\(\)/.test(capte) && /action === 'capteRelie'/.test(lire('vinted-sync-extension/background.js')), 'E10 · la page demande `capteRelie` et son bouton « Recharger » recharge la page'); }

  // ══ R · LA COPIE ══════════════════════════════════════════════════════════
  const v = spawnSync(process.execPath, [path.join(RACINE, 'scripts', 'recopier-gardes-extension.cjs'), '--verifie'], { encoding: 'utf8', cwd: RACINE });
  dit(v.status === 0 && /dossierReconnu/.test(lire('vinted-sync-extension/background.js')) && /pourquoiAnnonce/.test(lire('vinted-sync-extension/background.js')), 'R · la règle de l’extension est la copie de celle de l’app', (v.stdout || '') + (v.stderr || ''));

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
