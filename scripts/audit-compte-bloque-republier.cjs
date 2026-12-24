#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-compte-bloque-republier — « REPUBLIER MES N ANNONCES SUR <AUTRE COMPTE> » (24 déc.)
//  node scripts/audit-compte-bloque-republier.cjs [--racine <arbre>] [--mutation]
//
//  Julien (23 déc., 16 h 41) : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre compte ».
//  R. la règle (src/enAttente/republierAilleurs.js), EXÉCUTÉE :
//     R1 banni, restreint, suspendu + un autre compte vendeur ⇒ UNE proposition, la cible pré-choisie ;
//     R2 restriction levée, compte actif ⇒ rien ;
//     R3 aucun autre compte relié ⇒ rien (le geste ne s'affiche pas) ; l'autre compte lui-même restreint, retiré
//        (`vinted_accounts_hidden`), d'achats ou personnel ⇒ pas une cible ;
//     R4 deux cibles ⇒ « sur un autre compte », rien de pré-choisi ; pas su (comptes non lus, états non lus) ⇒ rien ;
//     R5 le libellé : un nombre LU ou la phrase sans nombre (jamais deviné), « mon annonce » pour 1.
//  N. le N° et les photos, par la VRAIE reprise (src/enAttente/reprise.js) : 50 annonces au même titre, chacune garde le N°
//     que SON annonce porte (par identité), ses photos d'origine à l'octet près, aucune marque ; sans N° ⇒ écartée ; la fiche
//     part vers la cible, jamais vers le compte bloqué.
//  S. le câblage (commentaires retirés) : le dossier (src/enAttente/EnAttente.jsx) et la carte de la coque
//     (src/CompteBloque.jsx) n'envoient RIEN : le geste ouvre la feuille « Reprendre » pré-remplie (`ouInitial`), c'est SON
//     toucher qui écrit ; aucune retouche de photo, aucune marque, aucune commande d'extension dans ce chemin.
//  T. les textes : chaque clé du geste existe en fr, en, es, it, de ; « article », jamais « paire ».
//  `--racine <arbre>` : joue le contrôle sur un autre arbre (le code d'avant doit rougir) ; `--mutation` : chaque mutation de la
//  règle doit rougir un contrôle. Tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const argv = process.argv.slice(2);
const iR = argv.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(argv[iR + 1]) : path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!process.env.AUDIT_MUET) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function principal() {
  let RA = null, RP = null;
  try { RA = await import(pathToFileURL(path.join(RACINE, 'src', 'enAttente', 'republierAilleurs.js')).href); } catch (e) { RA = null; }
  try { RP = await import(pathToFileURL(path.join(RACINE, 'src', 'enAttente', 'reprise.js')).href); } catch (e) { RP = null; }
  console.log('R · la règle');
  dit(!!RA && typeof RA.propositionsRepublier === 'function', 'la règle existe (src/enAttente/republierAilleurs.js)');
  if (RA) {
    const H = 3600e3, iso = (x) => new Date(Date.now() - x).toISOString();
    const actif = { etat: 'actif', at: iso(H) };
    const banni = { etat: 'banni', at: iso(H), depuis: iso(5 * H) };
    const restr = (plus) => ({ etat: 'actif', at: iso(H), restriction: Object.assign({ sorte: 'restreint', jusqua: '2026-12-30', depuis: iso(2 * H), vu: iso(H) }, plus) });
    const C = [{ uid: '111', nom: 'boutique_a' }, { uid: '222', nom: 'boutique_b' }];
    const P = (etats, comptes = C, o = {}) => RA.propositionsRepublier({ etats, comptes, ...o });
    for (const [nom, e] of [['banni', banni], ['restreint', restr()], ['suspendu', restr({ sorte: 'suspendu', jusqua: null })]]) {
      const p = P({ 111: e, 222: actif });
      dit(p.length === 1 && p[0].uid === '111' && p[0].sorte === nom && p[0].cible === '222' && p[0].cibles.map((x) => x.nom).join() === 'boutique_b', `R1 ${nom} + boutique_b ⇒ « Republier … sur boutique_b », pré-choisi`, p);
    }
    dit(P({ 111: restr({ fin: iso(H) }), 222: actif }).length === 0, 'R2 restriction levée ⇒ aucun geste');
    dit(P({ 111: actif, 222: actif }).length === 0, 'R2 deux comptes actifs ⇒ aucun geste');
    dit(P({ 111: banni }, [C[0]]).length === 0, 'R3 aucun autre compte relié ⇒ aucun geste');
    dit(P({ 111: banni, 222: restr() }).length === 0, 'R3 l’autre compte lui-même restreint ⇒ pas une cible');
    dit(P({ 111: banni, 222: actif }, C, { caches: ['222'] }).length === 0, 'R3 l’autre compte retiré (vinted_accounts_hidden) ⇒ pas une cible');
    dit(P({ 111: banni, 222: actif }, C, { roles: { 222: 'achats' } }).length === 0 && P({ 111: banni, 222: actif }, C, { roles: { 222: 'perso' } }).length === 0, 'R3 compte d’achats ou personnel ⇒ pas une cible');
    const deux = P({ 111: banni }, [...C, { vinted_user_id: '333', login: 'boutique_c' }]);
    dit(deux.length === 1 && deux[0].cible === '' && deux[0].cibles.map((x) => x.uid).join() === '222,333', 'R4 deux cibles ⇒ rien de pré-choisi (il choisit)', deux);
    dit(P({ 111: banni }, null).length === 0 && P(null).length === 0 && P(undefined, undefined).length === 0, 'R4 pas su (comptes ou états non lus) ⇒ aucun geste');
    const L = RA.libelleRepublier;
    const un = [{ uid: '222', nom: 'boutique_b' }], dx = [...un, { uid: '333', nom: 'c' }];
    dit(L({ n: 7, cibles: un }).cle === 'ea.autreCompte.sur' && L({ n: 7, cibles: un }).params.n === 7 && L({ n: 7, cibles: un }).params.cible === 'boutique_b', 'R5 « Republier mes 7 annonces sur boutique_b »');
    dit(L({ n: null, cibles: un }).cle === 'ea.autreCompte.surSansN' && L({ n: NaN, cibles: un }).cle === 'ea.autreCompte.surSansN', 'R5 nombre pas lu ⇒ la phrase sans nombre (jamais deviné)');
    dit(L({ n: 1, cibles: un }).cle === 'ea.autreCompte.sur1' && L({ n: 3, cibles: dx }).cle === 'ea.autreCompte.autre' && L({ n: null, cibles: dx }).cle === 'ea.autreCompte.autreSansN', 'R5 « mon annonce » pour 1 ; « sur un autre compte » pour plusieurs');
    RA.demanderRepublierAilleurs('111', '222');
    const d1 = RA.prendreRepublierAilleurs(), d2 = RA.prendreRepublierAilleurs();
    RA.demanderRepublierAilleurs('111', '222'); const d3 = RA.prendreRepublierAilleurs(Date.now() + 31000);
    dit(d1 && d1.uid === '111' && d1.cible === '222' && d2 === null && d3 === null, 'R6 la demande de la coque est prise UNE fois, 30 s au plus');
  }

  console.log('N · le N° et les photos (la vraie reprise)');
  dit(!!RP && typeof RP.fichesDeReprise === 'function', 'la reprise existe (src/enAttente/reprise.js)');
  if (RP) {
    const annonces = [], numeros = {};
    for (let i = 0; i < 50; i++) { const id = String(7000000 + i); annonces.push({ id, title: 'Nike Air Force 1 blanche 42', price: { amount: '60.0' }, brand: 'Nike', size: '42', photo: { url: `https://images1.vinted.net/t/fx-${i}.jpeg` } }); if (i !== 13) numeros[id] = { numero: String(100 + i) }; }
    const lignes = RP.annoncesAReprendre({ annonces, numeros, pages: null, ouvertes: [] });
    const fiches = RP.fichesDeReprise(lignes, { uid: '111', ou: { site: 'vinted', compte: '222' }, maintenant: '2026-12-24T10:00:00.000Z', idDe: (i) => 'f' + i });
    const parItem = Object.fromEntries(fiches.map((f) => [f.reprise.itemId, f]));
    let justes = 0; for (let i = 0; i < 50; i++) { const id = String(7000000 + i), f = parItem[id]; if (i === 13 ? !f : (f && f.numero === String(100 + i) && f.photosOrigine.join() === `https://images1.vinted.net/t/fx-${i}.jpeg`)) justes++; }
    dit(justes === 50 && fiches.length === 49, 'N1 50 annonces au même titre : chacune garde SON N° et SES photos d’origine (par identité) ; la sans-N° écartée', { justes, n: fiches.length });
    dit(lignes.find((l) => l.itemId === '7000013').raison === 'sans-numero', 'N2 une annonce sans N° est DITE (« sans-numero »), jamais numérotée à neuf');
    dit(fiches.every((f) => f.compte === '222' && f.site === 'vinted' && f.reprise.uid === '111' && !('marquees' in f) && Array.isArray(f.photos) && !f.photos.length), 'N3 chaque fiche part vers la cible (222), jamais le compte bloqué ; aucune marque, aucune photo retouchée');
    const versBloque = RP.fichesDeReprise(lignes.slice(0, 1), { uid: '111', ou: { site: 'vinted', compte: '111' } });
    dit(versBloque.length === 1 && !versBloque[0].compte, 'N4 une cible égale au compte bloqué est refusée (aucun compte posé)');
  }

  console.log('S · le câblage');
  const ea = sansCommentaires(lire('src/enAttente/EnAttente.jsx'));
  const cbj = sansCommentaires(lire('src/CompteBloque.jsx'));
  const raj = sansCommentaires(lire('src/enAttente/republierAilleurs.js'));
  dit(/propositionsRepublier\(/.test(ea) && /data-ea-republier-ailleurs/.test(ea), 'S1 le dossier En attente pose le geste (propositionsRepublier, data-ea-republier-ailleurs)');
  const ouvrir = (ea.match(/const ouvrirReprise = \(uid\) => \{([^\n]*)\};/) || [])[1] || '';
  dit(!!ouvrir && /setReprise\(uid\)/.test(ouvrir) && !/reprendreAnnonces|envoyer|commande|fetch|save\(/.test(ouvrir), 'S2 le geste n’envoie rien : il OUVRE la reprise (setReprise), pré-remplie', ouvrir);
  dit(/ouInitial=\{ouInit\}/.test(ea) && /function Reprendre\(\{[^}]*ouInitial/.test(ea) && /setOu\(ouInitial && ouInitial\.site/.test(ea), 'S3 la feuille « Reprendre » reçoit la cible (ouInitial) et la propose dans « Où »');
  dit(/onClick=\{reprendre\}/.test(ea) && /reprendreAnnoncesEnAttente\(fichesDeReprise\(prets/.test(ea), 'S4 seul SON toucher sur « Reprendre N » écrit les fiches (fichesDeReprise)');
  dit(/ciblesRepublier\(/.test(cbj) && /demanderRepublierAilleurs\(/.test(cbj) && /ouvrirEnAttente\(\)/.test(cbj) && !/postMessage|reprendreAnnonces|fetch\([^)]*republi/.test(cbj.slice(cbj.indexOf('const gesteRepublier'), cbj.indexOf('const vu ='))), 'S5 la carte de la coque ouvre le dossier sur la reprise, sans rien envoyer');
  dit(!/filigrane|dessinerPhotoReglee|poserMarque|photoReglee|retouche/i.test(raj) && !/filigrane|dessinerPhotoReglee|poserMarque/i.test(sansCommentaires(lire('src/enAttente/reprise.js'))), 'S6 §3 : aucune retouche de photo ni marque dans ce chemin (changer de compte)');
  dit(/import \{ restrictionsEnCours \} from '\.\.\/compteRestreint\.js'/.test(raj), 'S7 hors service = la même lecture que tout le reste (restrictionsEnCours)');

  console.log('T · les textes');
  const cles = ['ea.autreCompte.groupe', 'ea.autreCompte.sur', 'ea.autreCompte.sur1', 'ea.autreCompte.surSansN', 'ea.autreCompte.autre', 'ea.autreCompte.autre1', 'ea.autreCompte.autreSansN', 'ea.autreCompte.sous.banni', 'ea.autreCompte.sous.restreint', 'ea.autreCompte.sous.suspendu', 'ea.autreCompte.pied'];
  const clesCb = ['compteBloque.republierSur', 'compteBloque.republierSur1', 'compteBloque.republierSurSansN', 'compteBloque.republierAutre', 'compteBloque.republierAutre1', 'compteBloque.republierAutreSansN'];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const a = lire(`src/i18n/langues/${l}/enAttente.js`), b = lire(`src/i18n/langues/${l}/compteBloque.js`);
    const manque = [...cles.filter((k) => !a.includes(`"${k}"`)), ...clesCb.filter((k) => !b.includes(`"${k}"`))];
    dit(!manque.length, `T1 ${l} : toutes les clés du geste`, manque);
  }
  const fr = lire('src/i18n/langues/fr/enAttente.js') + lire('src/i18n/langues/fr/compteBloque.js');
  const lignesFr = fr.split('\n').filter((x) => /"(ea\.autreCompte|compteBloque\.republier)/.test(x));
  dit(lignesFr.length >= 17 && !lignesFr.some((x) => /\bpaires?\b/i.test(x)), 'T2 « article », jamais « paire »');
}

async function mutation() {
  const src = path.join(__dirname, '..');
  const MUT = [
    ['sans autre compte, le geste reste', 'src/enAttente/republierAilleurs.js', 'if (!cibles.length) continue;', ''],
    ['la restriction levée compte encore', 'src/compteRestreint.js', "|| r.fin) return null;", ') return null;'],
    ['un compte retiré devient une cible', 'src/enAttente/republierAilleurs.js', '|| sansCache.has(u) ', ''],
    ['un compte d’achats devient une cible', 'src/enAttente/republierAilleurs.js', '|| ROLES_NON_VENDEUR.has(r[u])', ''],
    ['la cible pré-choisie à plusieurs', 'src/enAttente/republierAilleurs.js', "cible: cibles.length === 1 ? cibles[0].uid : ''", 'cible: cibles[0].uid'],
    ['un nombre deviné', 'src/enAttente/republierAilleurs.js', 'Number.isFinite(n) && n >= 0 ? n : null', 'Number(n) || 0'],
    ['la feuille ignore la cible', 'src/enAttente/EnAttente.jsx', 'ouInitial={ouInit} ', ''],
    ['le geste écrit tout de suite', 'src/enAttente/EnAttente.jsx', "const ouvrirReprise = (uid) => { const p = propDe[uid];", "const ouvrirReprise = (uid) => { M.save('x', 1); const p = propDe[uid];"],
    ['la reprise perd le N°', 'src/enAttente/reprise.js', 'id: idDe(i), numero: l.numero,', "id: idDe(i), numero: String(i + 1),"],
  ];
  let bon = true;
  for (const [nom, fichier, a, b] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-cbr-'));
    fs.cpSync(path.join(src, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'scripts')); fs.copyFileSync(__filename, path.join(tmp, 'scripts', path.basename(__filename)));
    fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(src, 'package.json')));
    const f = path.join(tmp, fichier); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(a)) { console.log(`  ❌ mutation « ${nom} » : motif introuvable`); bon = false; continue; }
    fs.writeFileSync(f, s.replace(a, b));
    const r = cp.spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-compte-bloque-republier.cjs'), '--racine', tmp], { env: { ...process.env, AUDIT_MUET: '1' }, encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status) console.log(`  ✅ mutation « ${nom} » : rouge — le contrôle sait échouer`); else { console.log(`  ❌ mutation « ${nom} » : resté vert`); bon = false; }
  }
  process.exit(bon ? 0 : 1);
}

if (argv.includes('--mutation')) mutation();
else principal().then(() => { if (!process.env.AUDIT_MUET) console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }, (e) => { console.error(e); process.exit(1); });
