// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « TOUT NOUVEL ARTICLE REÇOIT SON N° » (29 déc.) — src/enAttente.js `dansFenetreFiche`
//  Julien (29 déc.) : « les autres vestes ont eu un numéro attribué automatiquement par VRM, mais pas la veste en jean ».
//  Mesuré en lecture seule : deux fiches « en attente » filigranées (17 et 18 déc.), jamais postées, sans compte, faisaient
//  attendre la lecture de la couverture de TOUTE nouvelle annonce ; une couverture « pas su » ⇒ 24 h sans N°.
//
//  Le passage de numérotation est EXÉCUTÉ tel quel (vm) : la décision de l'article en attente (`decisionAnnonceEA`, écrite
//  juste avant le bloc) ET le bloc <numerotation-passage> de src/ecrans/Comptabilite.jsx, avec les vraies règles
//  (src/enAttente.js, src/repriseNumero.js, src/republieTelephone.js, src/republierMain.js, src/numeroPartout.js…) et les
//  vraies fonctions d'App.jsx (`prochainLibre`, `cleNum`, `entreePool`, `photoKey`, `ficheEcrite`).
//    1. une veste, une paire, un sac, publiés aujourd'hui, à côté de deux fiches en attente vieilles de 11 jours :
//       chacun reçoit un N° (plus haut + 1, jamais un trou), aucun N° partagé ;
//    2. une fiche en attente FRAÎCHE (1 h) : la nouvelle annonce pas encore lue attend toujours (l'identité d'abord) ;
//    3. une annonce republiée (par identité) garde le N° de l'ancienne, rien de neuf ;
//    4. 50 annonces au même titre : 50 N° différents, aucun pris sur une fiche existante au même titre.
//  `--src <arbre>` : juge une autre copie (preuve sur le code d'avant, §6.1).
//  `--mutation=<nom>` / `--mutation=toutes` : réaffaiblit la règle ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const MUTATIONS = {
  fenetre: ['src/enAttente.js', 'return t - ref <= FENETRE_POSTE_MS;', 'return true;'],
  appel: ['src/enAttente.js', '&& dansFenetreFiche(f, t));', ');'],
  fraiche: ['src/enAttente.js', 'return t - ref <= FENETRE_POSTE_MS;', 'return false;'],
  plusHaut: ['src/App.jsx', 'if (Number.isFinite(n) && n >= c) c = n + 1;', 'if (Number.isFinite(n) && n === c) c = n + 1;'],
};

if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let attrapees = 0;
  for (const nom of noms) {
    const m = MUTATIONS[nom]; if (!m) { console.log(`❌ mutation inconnue : ${nom}`); process.exitCode = 1; continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-nat-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(t, 'src'), { recursive: true, filter: (f) => !/node_modules|\.png$|\.jpe?g$|\.woff2?$|\.webp$/.test(f) });
    const p = path.join(t, m[0]); const src = fs.readFileSync(p, 'utf8');
    if (!src.includes(m[1])) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${m[0]}`); process.exitCode = 1; fs.rmSync(t, { recursive: true, force: true }); continue; }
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
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { dit(false, `${f} se charge`, String(e && e.message).slice(0, 140)); return {}; } };
function constante(app, nom) {
  const i = app.indexOf(`\nconst ${nom} = `); if (i < 0) return null;
  const lignes = app.slice(i + 1).split('\n');
  if (/;\s*$/.test(lignes[0]) && (lignes[0].match(/\{/g) || []).length === (lignes[0].match(/\}/g) || []).length) return lignes[0];
  const out = [];
  for (const l of lignes) { out.push(l); if (l === '};') break; }
  return out.join('\n');
}
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} Tout nouvel article reçoit son N° : ${ko} rouge(s), ${ok} vert(s)`); process.exit(ko ? 1 : 0); };

(async () => {
  const APP = lire('src/App.jsx');
  const CPT = lire('src/ecrans/Comptabilite.jsx');
  // Le passage : de la décision de l'article en attente jusqu'à la fin du bloc <numerotation-passage>.
  const d = CPT.indexOf('const eaOuvertes = fichesOuvertesEA('), f = CPT.indexOf('// </numerotation-passage>', d);
  const corps = d > 0 && f > d ? CPT.slice(d, f) : '';
  dit(!!corps, 'Comptabilite.jsx porte la décision de l’article en attente et le bloc <numerotation-passage>');
  const aides = ['cleNum', 'NUM_OK', 'entreePool', 'prochainLibre', 'photoKey', 'ficheEcrite'].map((n) => [n, constante(APP, n) || constante(CPT, n)]);
  const manque = aides.filter(([, t]) => !t).map(([n]) => n);
  dit(!manque.length, 'les fonctions d’App.jsx que le passage appelle sont trouvées', manque.join(', '));
  if (!corps || manque.length) return fin();
  const actx = vm.createContext({});
  vm.runInContext(aides.map(([, t]) => t).join('\n') + '\n;globalThis.__a = { cleNum, entreePool, prochainLibre, photoKey, ficheEcrite };', actx);
  const A = actx.__a;

  const EA = await imp('src/enAttente.js'), EAR = await imp('src/enAttente/reprise.js'), RC = await imp('src/reconnu/regle.js');
  const N = await imp('src/numerosNouvelles.js'), R = await imp('src/repriseNumero.js'), E = await imp('src/numeroEcrit.js');
  const C = await imp('src/accueilReste/cartonsNumeros.js'), RT = await imp('src/republieTelephone.js'), NP = await imp('src/numeroPartout.js');
  const RM = await imp('src/republierMain.js');

  const MAINTENANT = Date.now(), H = 3600e3, J = 24 * H;
  const reprenable = (n) => { const s = String(n == null ? '' : n).trim(); return s && !/^B\d/i.test(s) ? s : null; };
  const lecture = (it) => E.lireNumeroEcrit({ titre: it && it.title, description: it && it.desc });
  const UID = '199';
  const acc = { vinted_user_id: UID };
  const ann = (id, title, o = {}) => ({ id, title, photo: `https://images1.vinted.net/t/01_${id}/f800/${id}.jpeg`, _acc: acc, t: MAINTENANT - 2 * H, ...o });
  // Deux fiches « en attente » filigranées, jamais postées, sans compte (la forme mesurée : id, numero, origine, creeAt, marquees, empreintes).
  const ficheEA = (id, numero, creeAt) => ({ id, numero, origine: 'en-attente', creeAt: new Date(creeAt).toISOString(), marquees: true, titre: '', empreintes: ['0123456789abcdef0123456789abcdef'] });
  const vieilles = { f389: ficheEA('f389', '389', MAINTENANT - 12 * J), f391: ficheEA('f391', '391', MAINTENANT - 11 * J) };

  const passage = ({ items, fiches = {}, pool = [], fichesEA = {}, couv = {}, recrees = null }) => {
    const nextNumInit = JSON.parse(JSON.stringify(fiches));
    const store = { vrm_fiches_neuves: fichesEA, vrm_numero_ecrit: { actif: false, choisi: '2026-11-01T00:00:00.000Z' } };
    const complets = { [UID]: true };
    const ctx = {
      // l'état de l'écran
      items, listings: { items, complets, ko: [], lues: {}, aConfirmer: [], brouillons: [] }, listingDates: {},
      nextNum: nextNumInit, nextUsed: new Set(pool), taken: new Set(pool), takenK: new Set(pool.map(String)), byPhoto: {}, byPhotoDup: new Set(), changed: false,
      saleOv: {}, numVentesParIdentite: { parItem: {}, parPhoto: {} }, reservesNum: { parItem: {} }, recreesEff: recrees, repubMain: {}, repubMainEff: {},
      eaMarques: {}, eaMarquesSans: new Set(), eaCouv: couv, empreintesVinted: {}, venduesVinted: new Set(), pairsLost: {}, prefNum: '',
      // les accès au stockage
      load: (k, dflt) => (k in store ? store[k] : dflt), lireObjet: (k) => (store[k] && typeof store[k] === 'object' ? store[k] : {}),
      CLE_FICHES_EA: 'vrm_fiches_neuves', CLE_REPONSES_EA: 'vrm_en_attente_reponses', CLE_REFUS_RC: 'vrm_reconnu_refus', CLE_NUMERO_ECRIT: 'vrm_numero_ecrit',
      VUS_EN_LIGNE: 'vrm_vus_en_ligne', CYCLE_DECISIONS: 'vrm_cycle_decisions', CLE_PHOTOS_VRM: 'vrm_photos_vrm', CLE_EMPREINTES_FICHES: 'vrm_empreintes_fiches',
      CLE_REPUB_REPONSES: 'vrm_republie_reponses', CLE_REPUB_ATTENTE: 'vrm_republie_attente',
      // l'environnement de l'app
      extSait: () => 'ok', numeroEcritActif: () => false, horsLigneMaintenant: () => false, annonceNumerotable: () => true, archiveNumeros: () => 'B',
      dateMiseEnLigneMs: (it) => it.t || 0, numeroReprenable: reprenable, lectureEcriteVinted: lecture, annonceDeclareePartie: () => false,
      fichesAnciennesAnnulees: () => ({}), familleArticle: () => ({ famille: '' }),
      // les vraies règles
      fichesOuvertesEA: EA.fichesOuvertes, identiteEnAttente: EA.identiteEnAttente, candidatsEnAttente: EA.candidatsEnAttente, decisionEnAttente: EA.decisionEnAttente,
      attendLectureEA: EA.attendLecture, cibleAnnonceEA: EA.cibleAnnonce, originesRepriseEA: EAR.originesReprise,
      republiablesRC: RC.republiables, reprenableParMarqueRC: RC.reprenableParMarque, refuseePourRC: RC.refuseePour,
      clesLuesEnDouble: C.clesLuesEnDouble, retenirNumerosNeufs: C.retenirNumerosNeufs, decisionEcrite: E.decisionEcrite,
      numeroNeufPermis: N.numeroNeufPermis, lectureCompleteAnnonce: N.lectureCompleteAnnonce, marquerNouveau: N.marquerNouveau,
      repriseNumerosRecreation: R.repriseNumerosRecreation, reprisesRecouvertes: R.reprisesRecouvertes,
      disparuesDuCompte: RT.disparuesDuCompte, decisionRepublie: RT.decisionRepublie, empreintesDe: RT.empreintesDe,
      questionEchue: NP.questionEchue, attenteRepubMain: RM.attenteRepubMain, attenteRepubEchue: RM.attenteRepubEchue, marqueTardiveRM: RM.marqueTardive,
      ...A,
    };
    // Un nom que le passage lit sans `typeof` et que le banc ne sert pas ⇒ ReferenceError (jamais un « undefined » silencieux) ;
    // un nom gardé par `typeof` (règle absente d'un arbre plus ancien) se lit « undefined ».
    const cible = new Proxy(ctx, { has: (o, k) => k in o || !(k in globalThis), get: (o, k) => (k in o ? o[k] : undefined) });
    const sandbox = vm.createContext({ __c: cible, Set, Map, Object, Array, String, Number, Date, JSON, Math, Boolean, RegExp, Promise, Error });
    let err = null, nouveaux = [];
    try { nouveaux = vm.runInContext(`(function () { with (__c) { ${corps}\n return nouveauxNum; } })()`, sandbox); } catch (e) { err = e; }
    return { err, fiches: ctx.nextNum, pool: [...ctx.nextUsed], nouveaux: nouveaux || [] };
  };
  const num = (r, id) => String(((r.fiches || {})[id] || {}).numero || '');
  const pool540 = Array.from({ length: 541 }, (_, i) => i + 1).filter((n) => n !== 300);   // un trou au 300 : jamais comblé

  // 1. Veste, paire, sac — à côté des deux vieilles fiches en attente ; la couverture de la veste « pas su ».
  {
    const items = [ann('11359977277', 'Veste en jean Sézane Denim bleu – Taille M / 38'), ann('11360720262', 'New balance 9060 vert taille 37', { t: MAINTENANT - 90 * 60e3 }), ann('11360999001', 'Sac à main cuir camel', { t: MAINTENANT - 60 * 60e3 })];
    const r = passage({ items, pool: pool540, fichesEA: vieilles, couv: { 11359977277: { etat: 'pas-su', hex: '0123456789abcdef0123456789abcdef' } } });
    dit(!r.err, 'le passage s’exécute', r.err && String(r.err.message || r.err).slice(0, 160));
    const n = items.map((it) => num(r, it.id));
    dit(!!n[0], 'la veste en jean reçoit son N°', JSON.stringify(n));
    dit(!!n[1], 'la paire reçoit son N°', JSON.stringify(n));
    dit(!!n[2], 'le sac reçoit son N°', JSON.stringify(n));
    dit(n.every(Boolean) && new Set(n).size === 3, 'trois N° différents', JSON.stringify(n));
    dit(n.every(Boolean) && n.slice().sort().join(',') === '542,543,544', 'après le plus haut (542, 543, 544), jamais le trou 300', JSON.stringify(n));
    dit(r.nouveaux.length === 3, 'les trois sont annoncés « nouveau N° » (l’animation et la notification)', String(r.nouveaux.length));
    const r2 = passage({ items, fiches: r.fiches, pool: r.pool, fichesEA: vieilles });
    dit(items.every((it) => num(r2, it.id) === num(r, it.id)) && r2.nouveaux.length === 0, 'un second passage ne change aucun N° et n’annonce rien');
  }
  // 2. Une fiche en attente FRAÎCHE (créée il y a 1 h) : l'annonce pas encore lue attend (l'identité d'abord, 24 h au plus).
  {
    const items = [ann('11361000001', 'Veste en jean Levi’s', { t: MAINTENANT - 30 * 60e3 })];
    const r = passage({ items, pool: pool540, fichesEA: { f600: ficheEA('f600', '600', MAINTENANT - H) } });
    dit(!r.err && !num(r, '11361000001'), 'fiche en attente fraîche : la nouvelle annonce attend la lecture de sa marque (aucun N° neuf deviné)', r.err ? String(r.err.message) : num(r, '11361000001'));
  }
  // 3. Republiée : le N° de l'ancienne, rien de neuf.
  {
    const items = [ann('22000000002', 'Nike Dunk Low noir taille 42')];
    const fiches = { 22000000001: { numero: '128', title: 'Nike Dunk Low noir taille 42', accountId: UID, numberedAt: '2026-12-01T10:00:00.000Z', auto: true } };
    const r = passage({ items, fiches, pool: pool540, fichesEA: vieilles, recrees: { 22000000002: '22000000001' } });
    dit(!r.err && num(r, '22000000002') === '128', 'l’article republié garde son N° 128', r.err ? String(r.err.message) : num(r, '22000000002'));
    dit(!r.nouveaux.some((x) => x.id === '22000000002'), 'la republiée n’est pas annoncée comme un N° neuf');
  }
  // 4. 50 titres identiques à côté d'une fiche N° 10 au même titre.
  {
    const items = Array.from({ length: 50 }, (_, i) => ann(String(30000000000 + i), 'Nike Air Force 1 blanc taille 42', { t: MAINTENANT - (50 - i) * 60e3 }));
    const fiches = { 29999999999: { numero: '10', title: 'Nike Air Force 1 blanc taille 42', accountId: UID, auto: true } };
    const r = passage({ items, fiches, pool: pool540, fichesEA: vieilles });
    const n = items.map((it) => num(r, it.id));
    dit(!r.err && n.every(Boolean), '50 titres identiques : chacun reçoit un N°', r.err ? String(r.err.message) : String(n.filter(Boolean).length));
    dit(new Set(n).size === 50 && !n.includes('10'), 'aucun N° partagé, aucun ne prend le N° 10 de la fiche au même titre');
  }
  fin();
})();
