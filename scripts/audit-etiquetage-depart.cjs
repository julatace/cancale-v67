#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTIQUETAGE VRM : LES N° MANQUANTS, LE DÉPART, LES MODÈLES, LE N° MODIFIÉ (24 déc. 2026, lot etiquetage-depart)
//  Julien : « même à 19,99 € je dois avoir le numéro d'étiquetage pour chaque article : là il n'y en a pas d'attribué à tous » ;
//  « Tu veux commencer avec l'étiquetage VRM ? Oui / Non » ; « un numéro dans tous les cas, modifiable en cliquant dessus » ;
//  « on propose une énorme panoplie d'étiquetages différents ».
//
//  A. LA CAUSE (EXÉCUTÉ : src/republierMain.js `attenteRepubMain`) — sa base du 24 déc. reproduite en forme : trois suivis
//     « republier à la main » du même compte (deux de 8 jours, un déjà REPRIS) ; une annonce publiée le 21 déc. sans marque lue.
//     Avant : 'attendre' (aucun N° pendant 72 h). Après : null (son N° tout de suite). Un suivi frais (< 72 h) retient toujours.
//  B. LES MODÈLES (EXÉCUTÉ : src/etiquetage/modeles.js) : chaque modèle ⇒ 50 articles IDENTIQUES ⇒ 50 N° distincts (cleNum),
//     au-dessus du plus haut de sa série, aucun trou repris, aucun N° servi redonné, jamais la lettre « B » de l'archive ;
//     changer de modèle ne touche aucun N° existant (le module ne lit ni n'écrit de fiche) ; la lettre « B » est refusée au choix.
//  C. LE DÉPART : « Plus tard » ⇒ aucun N° (retenus) ; « Oui » ⇒ rien de retenu ; un vendeur qui numérote déjà : jamais retenu ;
//     un article publié APRÈS l'arrivée : jamais retenu ; la question ne se pose qu'une fois, à une offre avec la numérotation.
//  D. LE N° TAPÉ À LA MAIN : doublon, N° servi, archive, forme refusés ; un N° neuf accepté.
//  E. LE BRANCHEMENT : la numérotation appelle le modèle et la retenue ; Annonces passe `onNumero` ; l'emplacement N° est rendu
//     même sans N° ; la porte de l'offre (`numerosVrm`) est la même que le serveur (19,99 € et 24,99 € oui, 9,99 € et Gratuit non).
//  M. Mutations : chaque garde-fou affaibli dans une copie ⇒ rouge.
//  Usage : node scripts/audit-etiquetage-depart.cjs [racine]   (racine = un autre arbre, pour la preuve « rouge sur l'avant »)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f, src) => {
  if (src == null) { const p = path.join(RACINE, f); if (!fs.existsSync(p)) return null; return import('file://' + p + '?t=' + Date.now()); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'etq-')); const p = path.join(d, path.basename(f).replace(/\.js$/, '.mjs')); fs.writeFileSync(p, src); return import('file://' + p);
};
const H = 3600e3, J = 24 * H;
const MAINTENANT = Date.parse('2026-12-24T15:20:00Z');

async function juger(RM, M, mutation = '') {
  const res = [];
  const ok = (c, m, d) => res.push([!!c, m, d]);
  // ── A ──
  if (!RM || typeof RM.attenteRepubMain !== 'function') ok(false, 'A · attenteRepubMain absente');
  else {
    const uid = '199082413';
    const suivis = {
      '10926224611': { uid, num: '267', marquees: true, marqueId: 9001, marqueesAt: '2026-12-20T18:28:49Z', at: '2026-12-20T18:28:49Z', photosAt: '2026-12-20T18:28:49Z', dest: uid },
      '10678854106': { uid, num: '152', marquees: true, marqueId: 9002, marqueesAt: '2026-12-16T06:52:39Z', at: '2026-12-16T06:52:39Z', photosAt: '2026-12-16T06:52:39Z', dest: uid },
      '10775939672': { uid, num: '238', marquees: true, marqueId: 9003, marqueesAt: '2026-12-15T19:11:27Z', at: '2026-12-15T19:11:27Z', photosAt: '2026-12-15T19:11:27Z', dest: uid },
    };
    const remplacees = new Set(['10926224611']);   // la reprise N° 267 faite le 21 déc. (journal des N°)
    const cree = Date.parse('2026-12-21T16:19:33Z');
    const d1 = RM.attenteRepubMain({ itemId: '11287770734', uid, creeMs: cree, code: '', sans: false, suivis, remplacees, maintenant: MAINTENANT });
    ok(d1 == null, 'A1 · sa base : l’annonce du 21 déc. (suivis anciens ou déjà repris) n’attend plus — son N° tout de suite', d1);
    const frais = { '1': { uid, num: '300', marquees: true, marqueId: 9100, marqueesAt: new Date(MAINTENANT - 5 * H).toISOString(), at: new Date(MAINTENANT - 5 * H).toISOString(), dest: uid } };
    const d2 = RM.attenteRepubMain({ itemId: '2', uid, creeMs: MAINTENANT - 2 * H, code: '', sans: false, suivis: frais, remplacees: new Set(), maintenant: MAINTENANT });
    ok(d2 === 'attendre', 'A2 · un suivi FRAIS (5 h) retient toujours la nouvelle annonce dont la marque n’est pas lue', d2);
    const d3 = RM.attenteRepubMain({ itemId: '3', uid, creeMs: MAINTENANT - 2 * H, code: '', sans: false, suivis: frais, remplacees: new Set(['1']), maintenant: MAINTENANT });
    ok(d3 == null, 'A3 · un suivi déjà REPRIS ne retient plus rien', d3);
    const d4 = RM.attenteRepubMain({ itemId: '4', uid, creeMs: MAINTENANT - 2 * H, code: 'k9100', sans: false, suivis: frais, remplacees: new Set(), maintenant: MAINTENANT });
    ok(d4 === 'attendre', 'A4 · la marque lue (identité « k… ») d’un suivi ouvert garde son attente', d4);
  }
  // ── B ──
  if (!M || typeof M.numeroNeuf !== 'function') { ok(false, 'B · src/etiquetage/modeles.js absent'); return res; }
  const pool = ['1', '2', '5', '40', 'B12', 'B230', 'A3', 'S7', 'Y25004'];   // un trou (3, 4, 6…) jamais repris
  for (const def of M.MODELES) {
    const m = M.lireModele({ ...def, comptes: { '111': 'CA' } });
    const pris = new Set(pool.map(M.cleNum));
    const avant = new Set(pris);
    const sortis = [];
    for (let i = 0; i < 50; i++) { const r = M.numeroNeuf({ modele: m, article: { uid: '111', famille: 'chaussures', titre: 'Nike Air Max 90 42' }, pris, archive: 'B', maintenant: MAINTENANT }); if (r.refus) { sortis.push('REFUS:' + r.refus); break; } sortis.push(r.numero); }
    const cles = sortis.map(M.cleNum);
    ok(cles.length === 50 && new Set(cles).size === 50, `B1 · ${def.id} : 50 articles identiques ⇒ 50 N° distincts (${sortis.slice(0, 3).join(', ')}…)`, sortis.slice(0, 5));
    ok(cles.every((k) => !avant.has(k)), `B2 · ${def.id} : aucun N° déjà servi redonné`);
    ok(cles.every((k) => !/^B\d/.test(k)), `B3 · ${def.id} : jamais « B » + nombre (archive)`, cles.filter((k) => /^B\d/.test(k)));
    ok(cles.every((k) => M.NUM_OK.test(k)), `B4 · ${def.id} : chaque N° tient dans la forme lue partout (1 à 3 lettres + 1 à 6 chiffres)`);
    const pre = (/^[A-Z]*/.exec(cles[0]) || [''])[0];
    const hautAvant = Math.max(0, ...[...avant].filter((k) => (/^[A-Z]*/.exec(k) || [''])[0] === pre).map((k) => Number(k.slice(pre.length)) || 0));
    ok(Number(cles[0].slice(pre.length)) > hautAvant, `B5 · ${def.id} : le 1er N° part AU-DESSUS du plus haut de sa série (${hautAvant}), jamais d’un trou`);
  }
  ok(M.prefixeRefus('B', 'B') === 'archive' && M.ecrituresModele({ id: 'lettre', lettre: 'B' }, { archive: 'B' }).refus === 'archive' && M.ecrituresModele({ id: 'lettre', lettre: 'B' }, { archive: 'B' }).ecritures.length === 0,
    'B6 · la lettre « B » (archive) est refusée au choix, rien n’est écrit');
  const w = M.ecrituresModele({ id: 'categorie' }, { archive: 'B' });
  ok(!w.refus && w.ecritures.every((x) => x.cle === 'vrm_modele_numeros' || x.cle === 'vrm_num_prefixe') && !JSON.stringify(w.ecritures).match(/annonce_numeros|used_numeros/),
    'B7 · changer de modèle n’écrit que le modèle (et la lettre de série) : aucune fiche, aucun pool — les N° existants restent tels quels');
  ok(M.cleNum('A007') === 'A7' && M.cleNum('007') === '7' && M.cleNum('Y25-001') === 'Y25001', 'B8 · l’identité est cleNum (A007 = A7, 007 = 7, Y25-001 = Y25001)');
  // ── C ──
  ok(M.retenuDepart({ depart: { choix: 'plus-tard', at: '2026-12-24T10:00:00Z', arrivee: '2026-12-24T10:00:00Z' }, poolVide: true, creeMs: Date.parse('2026-12-20T10:00:00Z') }) === true, 'C1 · « Plus tard » : un article déjà là ne reçoit AUCUN N°');
  ok(M.retenuDepart({ depart: { choix: 'oui', at: '2026-12-24T10:00:00Z' }, poolVide: true, creeMs: Date.parse('2026-12-20T10:00:00Z') }) === false, 'C2 · « Oui » : rien n’est retenu');
  ok(M.retenuDepart({ depart: null, poolVide: false, creeMs: Date.parse('2026-12-20T10:00:00Z') }) === false, 'C3 · un vendeur qui numérote déjà (pool non vide, jamais de question) : jamais retenu');
  ok(M.retenuDepart({ depart: { choix: 'plus-tard', at: '2026-12-24T10:00:00Z', arrivee: '2026-12-24T10:00:00Z' }, poolVide: false, creeMs: Date.parse('2026-12-24T12:00:00Z') }) === false, 'C4 · un article publié APRÈS l’arrivée reçoit son N° tout seul');
  ok(M.departAPoser({ droit: true, depart: null, poolVide: true, sansNumero: 12 }) === true && M.departAPoser({ droit: false, depart: null, poolVide: true, sansNumero: 12 }) === false
    && M.departAPoser({ droit: true, depart: { choix: 'plus-tard' }, poolVide: true, sansNumero: 12 }) === false && M.departAPoser({ droit: true, depart: null, poolVide: false, sansNumero: 12 }) === false,
    'C5 · la question : une offre avec la numérotation, une fois, à un vendeur sans N° ; jamais revenue après sa réponse');
  const r = M.reponseDepart(false, null, '2026-12-24T10:00:00Z');
  ok(r.choix === 'plus-tard' && Object.keys(r).every((k) => ['choix', 'at', 'arrivee'].includes(k)), 'C6 · « Plus tard » n’écrit que sa réponse (aucun N°)');
  const ordre = M.ordreDepart([{ id: '3', uid: '2', creeMs: 30 }, { id: '1', uid: '1', creeMs: 10 }, { id: '2', uid: '1', creeMs: 10 }, { id: '9', uid: '1', creeMs: null }]).map((x) => x.id).join(',');
  ok(ordre === '1,2,3,9', 'C7 · l’ordre du départ : du plus ancien au plus récent, puis compte, puis identifiant (stable)', ordre);
  // ── D ──
  const servis = new Set(['1', '2', '40', 'A3']);
  const porteurs = (k) => (k === '2' ? '999' : '');
  ok(M.numeroManuel({ saisie: '2', servis, porteurs }).refus === 'doublon', 'D1 · un N° porté par un autre article : refusé');
  ok(M.numeroManuel({ saisie: '40', servis, porteurs }).refus === 'servi', 'D2 · un N° déjà servi : jamais redonné');
  ok(M.numeroManuel({ saisie: 'B230', servis, porteurs }).refus === 'archive', 'D3 · un ancien « B » : refusé');
  ok(M.numeroManuel({ saisie: '12-AB', servis, porteurs }).refus === 'forme', 'D4 · une forme illisible : refusée');
  const d5 = M.numeroManuel({ saisie: 'a 41', servis, porteurs }); ok(d5.ok && d5.cle === 'A41', 'D5 · un N° neuf tapé : accepté (identité A41)', d5);
  return res;
}

(async () => {
  const srcRM = lire('src/republierMain.js'), srcM = lire('src/etiquetage/modeles.js');
  const RM = srcRM ? await imp('src/republierMain.js', srcRM) : null;
  const M = srcM ? await imp('src/etiquetage/modeles.js', srcM) : null;
  console.log('\nA–D. La cause, les modèles, le départ, le N° tapé (règles EXÉCUTÉES)');
  for (const [c, m, d] of await juger(RM, M)) dit(c, m, d);

  console.log('\nE. Le branchement');
  const cpt = lire('src/ecrans/Comptabilite.jsx');
  dit(/remplacees: remplaceesRep/.test(cpt), 'E1 · la numérotation passe la table des reprises à `attenteRepubMain`');
  dit(/if \(!num\) num = neufModele\(it\);/.test(cpt) && /neufSelonModele = !modeleNum \? null : /.test(cpt), 'E2 · le N° neuf d’une annonce suit SON modèle (`numeroNeuf`)');
  dit(/if \(!num && retenuDepartIci\(it\)\) continue;/.test(cpt), 'E3 · un article déjà là attend SON « Oui » (retenue du départ)');
  const an = lire('src/natif/ecrans/AnnoncesCartes.jsx'), ae = lire('src/ecrans/AnnoncesEgalite.jsx'), av = lire('src/natif/ecrans/Annonces.jsx');
  dit(/export function EmplacementN/.test(an) && /data-ar-num-vide/.test(an) && (an.match(/<EmplacementN /g) || []).length >= 2, 'E4 · l’emplacement N° est rendu sur chaque rangée, même sans N° (« N° — »)');
  dit((/onNumero=\{async \(a\) =>/.test(ae) || (/onNumero=\{editerNumero\}/.test(ae) && /const editerNumero = async \(a\) =>/.test(ae))) && /poserNumeroManuel\(a, v\)/.test(ae) && /onNumero=\{!A && onNumero \? onNumero : null\}/.test(av), 'E5 · toucher l’emplacement ⇒ la saisie du N° (Annonces)');
  dit(/ouvrirOffres\('pro'\)/.test(ae) && /offreNumerosOuverte\(\)/.test(ae), 'E6 · offre sans numérotation ⇒ la feuille propose l’offre (écran des offres, jamais un paiement)');
  const ar = lire('src/accueilReste/AccueilReste.jsx');
  dit(/<CarteDepart /.test(ar) && /departAPoser\(\{ droit: droitNum/.test(ar) && /numerosVrmPermis\(/.test(ar), 'E7 · « Commencer avec l’étiquetage VRM ? » dans Aujourd’hui, derrière la porte `numerosVrm`');
  // La porte de l'offre : la même que le serveur.
  let porte = null; try { porte = await import('file://' + path.join(RACINE, 'api/_lib/plan-regle.js')); } catch (_) {}
  if (porte) {
    const d = (p) => porte.droitsDuPlan(p).numerosVrm === true;
    dit(d('pro') && d('illimite') && !d('extension') && !d('gratuit'), 'E8 · `numerosVrm` : 19,99 € et 24,99 € oui ; 9,99 € et Gratuit non (la règle du serveur)');
  } else dit(false, 'E8 · plan-regle.js illisible');

  console.log('\nM. Mutations (chaque garde-fou affaibli ⇒ rouge)');
  const MUT = [
    ['M1 suivi repris compté encore', 'src/republierMain.js', "&& !faits.has(String(anc)) ", ''],
    ['M2 suivi ancien (> 72 h) retient encore', 'src/republierMain.js', ' && t - p <= FENETRE_REPUB_MAIN_MS', ''],
    ['M3 N° neuf part d’un trou', 'src/etiquetage/modeles.js', 'let n = haut + 1;', 'let n = 3;'],
    ['M4 la lettre B acceptée', 'src/etiquetage/modeles.js', "if (lettresDe(archive) && l === lettresDe(archive)) return 'archive';", ''],
    ['M5 « Plus tard » ne retient plus', 'src/etiquetage/modeles.js', "if (d.choix === 'oui') return false;", "if (d.choix) return false;"],
    ['M6 N° servi redonné à la main', 'src/etiquetage/modeles.js', "if (servis instanceof Set && servis.has(cle)) return { ok: false, refus: 'servi' };", ''],
    ['M7 doublon accepté à la main', 'src/etiquetage/modeles.js', "if (porteurs(cle)) return { ok: false, refus: 'doublon' };", ''],
  ];
  for (const [nom, f, de, vers] of MUT) {
    const base = { 'src/republierMain.js': srcRM, 'src/etiquetage/modeles.js': srcM };
    if (!base[f] || !base[f].includes(de)) { dit(false, `${nom} : motif introuvable`); continue; }
    const rmS = f === 'src/republierMain.js' ? srcRM.replace(de, vers) : srcRM;
    const mS = f === 'src/etiquetage/modeles.js' ? srcM.replace(de, vers) : srcM;
    const rouges = (await juger(await imp('src/republierMain.js', rmS), await imp('src/etiquetage/modeles.js', mS), nom)).filter(([c]) => !c).length;
    dit(rouges > 0, `${nom} ⇒ ${rouges} rouge(s)`);
  }
  console.log(`\n${ko ? '❌' : '✅'} ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
