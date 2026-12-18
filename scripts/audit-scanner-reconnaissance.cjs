// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE SCANNER RECONNAÎT LES COLIS » (18 déc., lot scanner-colis) — il EXÉCUTE la lecture.
//  Julien (vidéo iPhone) : « ça ne reconnaît pas les codes de retrait et les numéros de suivi sur les colis ».
//
//  Des étiquettes INVENTÉES (n° inventés, aucune donnée réelle : le dépôt est public) sont DESSINÉES ici, comme la caméra
//  les verrait (étiquette blanche sur une table, sous-échantillonnée, bruit), avec les codes générés par zxing-cpp
//  (paquet `zxing-wasm`, le MÊME moteur que le worker de l'app). Puis :
//   1. la lecture : `readBarcodes` avec les réglages de l'app (src/lecteurCodesOptions.js ; sur un arbre d'avant, ceux
//      écrits dans src/lecteurCodes.worker.js) ;
//   2. le choix du code quand l'étiquette en porte plusieurs (`codeAPrendre` ; avant : le premier rendu) ;
//   3. la reconnaissance de l'app (`reconnaitre`, src/scanUniversel.js) sur des colis inventés, dont des SOSIES (un
//      chiffre de différence) : seul le colis de CETTE identité exacte doit répondre (§5).
//  Exige :
//   R1 étiquette « transporteur » (DataMatrix de tri à côté du Code 128 S10) ⇒ la vente de CE n° ;
//   R2 code de retrait en QR affiché en négatif (app en mode sombre) ⇒ l'achat de CE code ;
//   R3 code de retrait en QR normal ⇒ l'achat de CE code, jamais son sosie ;
//   R4 Mondial Relay (Code 128 de 26 chiffres) ⇒ l'achat de CE n° à 8 chiffres ;
//   R5 Colissimo (DataMatrix qui porte l'ID13, GeoLabel à côté) ⇒ l'achat de CE n° ;
//   R6 « Taper le n° » : le code de retrait tapé, le n° de suivi tapé avec espaces ⇒ la bonne fiche ; un sosie tapé ⇒ rien ;
//   R7 une étiquette d'un colis INCONNU ⇒ aucun colis (jamais le sosie).
//   R8 deux achats au même code de retrait ⇒ aucun ; P les codes-barres du PDF du bordereau (6 transporteurs, sosies, unicité).
//  Mutations : MUTATION=un-symbole (maxNumberOfSymbols 1), sans-negatif (tryInvert false), premier (le 1er code rendu,
//  sans choix), texte-seul, sans-unicite (section P) ⇒ rouge. Lancer : node scripts/audit-scanner-reconnaissance.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const MUT = process.env.MUTATION || '';
const imp = (p) => import(pathToFileURL(p).href);

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + d : '')); };

// Les réglages du lecteur de l'app : le module partagé, sinon (arbre d'avant) l'objet écrit dans le worker.
async function reglages() {
  const mod = path.join(RACINE, 'src', 'lecteurCodesOptions.js');
  if (fs.existsSync(mod)) { const m = await imp(mod); return { options: { ...m.OPTIONS_LECTEUR }, choisir: m.codeAPrendre }; }
  const w = fs.readFileSync(path.join(RACINE, 'src', 'lecteurCodes.worker.js'), 'utf8');
  const f = /const FORMATS = (\[[^\]]*\]);/.exec(w), o = /const OPTIONS = (\{[^;]*\});/.exec(w);
  // eslint-disable-next-line no-new-func
  const FORMATS = Function('return ' + f[1])(); const options = Function('FORMATS', 'return ' + o[1])(FORMATS);
  return { options, choisir: null };
}

const { zxing, scene, rgba, ETIQUETTES, s10 } = require('./_etiquettes-inventees.cjs');

(async () => {
  const { R } = await zxing();
  const { reconnaitre } = await imp(path.join(RACINE, 'src', 'scanUniversel.js'));
  const { lireCodeColis } = await imp(path.join(RACINE, 'src', 'scanColis.js'));
  const reg = await reglages();
  const options = { ...reg.options };
  if (MUT === 'un-symbole') options.maxNumberOfSymbols = 1;
  if (MUT === 'sans-negatif') options.tryInvert = false;
  const choisir = MUT === 'premier' || !reg.choisir ? (vals) => vals[0] || null : reg.choisir;
  console.log(`réglages : ${options.maxNumberOfSymbols} code(s) par image, négatif ${options.tryInvert ? 'essayé' : 'jamais'}, choix ${reg.choisir && MUT !== 'premier' ? 'codeAPrendre' : 'le premier rendu'}${MUT ? ' (MUTATION=' + MUT + ')' : ''}`);

  // Les n° INVENTÉS et leurs sosies (un chiffre de différence).
  const S10 = s10('20481736');
  const S10_SOSIE = s10('20481737');
  const MR = '31415926', MR_SOSIE = '31415927';
  const CODE = '483920', CODE_SOSIE = '483921';
  const ID13 = '6A12345678901', ID13_SOSIE = '6A12345678902';
  const E = [
    { sorte: 'vente', site: 'vinted', cle: 'v:9001', suivis: [S10], titre: 'Article A' },
    { sorte: 'vente', site: 'vinted', cle: 'v:9002', suivis: [S10_SOSIE], titre: 'Article A' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8001', suivis: ['99990001'], code: CODE, titre: 'Article B' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8002', suivis: ['99990002'], code: CODE_SOSIE, titre: 'Article B' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8003', suivis: [MR], titre: 'Article C' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8004', suivis: [MR_SOSIE], titre: 'Article C' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8005', suivis: [ID13], titre: 'Article D' },
    { sorte: 'achat', site: 'vinted', cle: 'a:8006', suivis: [ID13_SOSIE], titre: 'Article D' },
  ];
  const ETIQ = {
    R1: ETIQUETTES.transporteur(S10),
    R2: { ...ETIQUETTES.retrait(CODE), inverse: true },
    R3: ETIQUETTES.retrait(CODE),
    R4: ETIQUETTES.mondialrelay(MR),
    R5: ETIQUETTES.colissimo(ID13),
    R7: ETIQUETTES.transporteur(s10('55555555')),
  };
  const ATTENDU = { R1: 'vente:v:9001', R2: 'achat:a:8001', R3: 'achat:a:8001', R4: 'achat:a:8003', R5: 'achat:a:8005', R7: null };
  const NOMS = { R1: 'R1 étiquette transporteur (DataMatrix de tri + Code 128 S10)', R2: 'R2 code de retrait en QR négatif (mode sombre)', R3: 'R3 code de retrait en QR',
    R4: 'R4 Mondial Relay, Code 128 de 26 chiffres (+ code de tri)', R5: 'R5 Colissimo, DataMatrix qui porte l’ID13 (+ GeoLabel)', R7: 'R7 colis inconnu' };

  for (const [k, lab] of Object.entries(ETIQ)) {
    // La caméra voit l'étiquette à deux distances (6 et 5 px par mm) ; 8 images, comme 8 images de la vidéo.
    let trouve = null, lus = new Set(), autre = null;
    for (const pxmm of [6, 5]) {
      const img = rgba(await scene(lab, { pxmm, inverse: !!lab.inverse }));
      for (let n = 0; n < 4 && !trouve; n++) {
        const r = await R.readBarcodes(img, options);
        const vals = [...new Set((r || []).filter((x) => x.isValid && x.text).map((x) => x.text))];
        vals.forEach((v) => lus.add(v));
        const x = choisir(vals, (v) => !!lireCodeColis(v), n);
        if (!x) continue;
        const u = reconnaitre(x, { enregistrements: E, camera: true });
        if (u.etat === 'un') trouve = `${u.trouve.sorte}:${u.trouve.cle}`;
        else if (u.etat === 'plusieurs') autre = 'plusieurs : ' + u.trouves.map((t) => t.cle).join(',');
      }
    }
    const att = ATTENDU[k];
    if (att) dit(trouve === att, NOMS[k] + ' ⇒ ' + att, `trouvé ${trouve || autre || 'rien'} ; codes lus : ${JSON.stringify([...lus])}`);
    else dit(!trouve, NOMS[k] + ' ⇒ aucun colis (jamais le sosie)', `trouvé ${trouve}`);
  }

  // R6 « Taper le n° » : les deux identités acceptées, à l'égalité exacte.
  const tape = (t) => { const u = reconnaitre(t, { enregistrements: E, camera: false }); return u.etat === 'un' ? `${u.trouve.sorte}:${u.trouve.cle}` : u.etat; };
  dit(tape(CODE) === 'achat:a:8001', 'R6 code de retrait tapé ⇒ son achat', tape(CODE));
  dit(tape(S10.slice(0, 4) + ' ' + S10.slice(4, 8) + ' ' + S10.slice(8)) === 'vente:v:9001', 'R6 n° de suivi tapé avec espaces ⇒ sa vente', tape(S10));
  dit(tape('483922') !== 'achat:a:8001' && tape('483922') !== 'achat:a:8002', 'R6 un code voisin tapé ⇒ aucun des sosies', tape('483922'));

  // R8 deux achats au MÊME code de retrait ⇒ jamais l'un d'eux (« pas reconnu », il tape le n°).
  {
    const E2 = [...E, { sorte: 'achat', site: 'vinted', cle: 'a:8101', suivis: ['99990101'], code: '777777', titre: 'X' }, { sorte: 'achat', site: 'vinted', cle: 'a:8102', suivis: ['99990102'], code: '777777', titre: 'X' }];
    const u = reconnaitre('777777', { enregistrements: E2, camera: true });
    dit(u.etat !== 'un', 'R8 deux achats au même code de retrait ⇒ aucun choisi seul', u.etat);
  }

  // ── P : LES CODES-BARRES DU BORDEREAU PDF (ventes sans n° de suivi rangé — mesuré le 18 déc. : la plupart des étiquettes
  // captées n'en ont aucun, et la valeur d'un code-barres n'est pas dans le texte du PDF). La page est rendue nette (8 px/mm,
  // comme `codesEtiquettePdf`), lue par le même moteur ; le texte est VIDE (le cas mesuré). La caméra lit l'étiquette
  // imprimée ; `chercherCodeDansEtiquettes` (src/etiquettesScan.js) doit désigner CETTE vente, jamais la vente d'un sosie
  // (un chiffre de différence), et un code porté par deux étiquettes ne désigne personne (unicité).
  // Mutations : MUTATION=texte-seul (les codes du PDF pas lus, le code d'avant) ⇒ rouge ; MUTATION=sans-unicite (le premier
  // trouvé pris quand plusieurs) ⇒ rouge.
  const ES = await imp(path.join(RACINE, 'src', 'etiquettesScan.js'));
  let optionsPage = { ...options, maxNumberOfSymbols: 16 };
  try { const m = await imp(path.join(RACINE, 'src', 'lecteurCodesOptions.js')); if (m.OPTIONS_PAGE) optionsPage = { ...m.OPTIONS_PAGE }; } catch (_) {}
  const codesDe = async (lab) => { const r = await R.readBarcodes(rgba(await scene(lab, { pxmm: 8, ang: 0, Wf: 960, Hf: 720, cy: 0.5 })), optionsPage); return [...new Set((r || []).filter((x) => x.isValid && x.text).map((x) => x.text))]; };
  const sosie = (v) => v.slice(0, -1) + String((Number(v.slice(-1)) + 1) % 10);
  const TRANSP = [
    ['Mondial Relay', (v) => ETIQUETTES.mondialrelay(v), '27182818'],
    ['Chronopost', (v) => ETIQUETTES.transporteur(v), s10('16180339', 'XW', 'TS')],
    ['Colissimo', (v) => ETIQUETTES.colissimo(v), '6A98765432101'],
    ['Relais Colis', (v) => ETIQUETTES.relaiscolis(v), '4710000012345678'],
    ['Vinted Go / InPost', (v) => ETIQUETTES.vintedgo(v), '602000000000000012345671'],
    ['DPD', (v) => ETIQUETTES.dpd(v), '09981234567890'],
  ];
  const sosieDe = (nom, v) => (nom === 'Chronopost' ? s10('16180340', 'XW', 'TS') : sosie(v));
  // Les « PDF » de toutes les ventes : chaque transporteur, son sosie.
  const pdfs = [];
  for (const [nom, f, v] of TRANSP) {
    pdfs.push({ cle: 'v:' + nom, nom, codes: await codesDe(f(v)) });
    pdfs.push({ cle: 'v:' + nom + ':sosie', nom, codes: await codesDe(f(sosieDe(nom, v))) });
  }
  const lire = (c) => Promise.resolve(MUT === 'texte-seul' ? '' : { texte: '', codes: c.codes });
  const chercher = async (brut, cands) => {
    const lu = lireCodeColis(brut);
    const code = lu && ES.normaliserCode(lu.suivi).length >= ES.CODE_MIN ? ES.normaliserCode(lu.suivi) : ES.normaliserCode(brut);
    const r = await ES.chercherCodeDansEtiquettes(code, cands, lire, { brut, suivi: lu ? lu.suivi : '', extraire: lireCodeColis });
    if (r.etat === 'un') return r.trouves[0].cle;
    if (r.etat === 'plusieurs') return MUT === 'sans-unicite' ? r.trouves[0].cle : 'plusieurs';
    return r.etat;
  };
  for (const [nom, f, v] of TRANSP) {
    // La caméra : l'étiquette imprimée (6 puis 5 px/mm, penchée, bruit), plusieurs images, le choix de l'app.
    let bon = false, faux = null; const lus = new Set();
    for (const pxmm of [6, 5]) {
      const img = rgba(await scene(f(v), { pxmm }));
      for (let n = 0; n < 4; n++) {
        const r = await R.readBarcodes(img, options);
        const vals = [...new Set((r || []).filter((x) => x.isValid && x.text).map((x) => x.text))];
        vals.forEach((x) => lus.add(x));
        const x = choisir(vals, (y) => !!lireCodeColis(y), n); if (!x) continue;
        const t = await chercher(x, pdfs);
        if (t === 'v:' + nom) bon = true; else if (t && t.startsWith('v:')) faux = t;
      }
    }
    dit(bon && !faux, `P ${nom} : l'étiquette scannée ⇒ SA vente par le code-barres de son PDF (jamais le sosie)`, `trouvé ${faux || 'rien'} ; lus ${JSON.stringify([...lus])} ; PDF ${JSON.stringify(pdfs.find((p) => p.cle === 'v:' + nom).codes)}`);
  }
  // Le même code-barres sur DEUX étiquettes (une étiquette imprimée deux fois, deux ventes) ⇒ personne.
  {
    const [nom, f, v] = TRANSP[3];
    const deux = [{ cle: 'v:A', codes: await codesDe(f(v)) }, { cle: 'v:B', codes: await codesDe(f(v)) }];
    const t = await chercher(v, deux);
    dit(t === 'plusieurs', `P unicité : un code porté par deux étiquettes (${nom}) ⇒ aucune vente choisie`, t);
  }
  // Un nombre court (un morceau) ne désigne jamais une étiquette.
  {
    const t = await chercher('1234', pdfs);
    dit(t === 'aucun', 'P un nombre court ⇒ aucune étiquette', t);
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-scanner-reconnaissance : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
