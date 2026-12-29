// ⚠️⚠️ CONTRÔLE PERMANENT — « JE VEUX PAS DE RECTO VERSO » (Julien, 22 déc. ; déjà le 15 sept.).
//
// Chaque PDF que VRM fait imprimer DEMANDE une seule face : `/ViewerPreferences << /Duplex /Simplex >>` dans son
// catalogue. C'est ce que la visionneuse PDF de Chrome lit pour décocher « Recto verso » (mesuré dans le code de
// Chromium : src/impression/uneFace.js). Un chemin qui le perd imprime « d'office » selon le dernier réglage de
// l'imprimante : c'est le défaut qu'il voit.
//
// Ce contrôle EXÉCUTE ce qu'il peut, et OUVRE chaque PDF produit avec pdf-lib (le dictionnaire du catalogue, jamais
// un texte cherché dans les octets) :
//   A. la règle unique (src/impression/uneFace.js) sur un bordereau FICTIF ;
//   B. `octetsUneFace` : l'original qui part tel quel (mêmes pages), un PDF illisible rendu intact ;
//   C. le tampon du SERVEUR (api/_lib/stamp.js, exécuté) ;
//   D. l'EXTENSION : le vrai pdf-lib.min.js + le vrai vrm-pdf.js (« Imprimer N bordereaux », et UN bordereau) ;
//      sa copie de la règle est identique à celle de l'app ; le panneau passe UN bordereau par l'assembleur ;
//   E. chaque chemin d'impression de l'app et du serveur pose la règle sur le document qu'il ENREGISTRE (lecture du
//      vrai code, chemin par chemin : un, lot, « il en manque », bordereau + facture, retour, aide de l'équipe,
//      original Vestiaire, « Imprimer tous » du lien d'aide, bordereau servi à l'aide).
// `--prouve` réaffaiblit chaque morceau (règle sans /Duplex, extension sans l'appel, un chemin sans la règle) et
// exige le rouge. Sur le code d'avant le 22 déc. (git archive), A–D et quatre chemins de E sont rouges.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const PL = require(path.join(RACINE, 'node_modules', 'pdf-lib', 'cjs', 'index.js'));
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0;
const dit = (b, nom, det) => { if (b) ok++; else ko++; console.log(`${b ? '✅' : '❌'} ${nom}${det ? ' — ' + det : ''}`); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, String((e && e.message) || e).slice(0, 200)); return null; } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };

// Ce que le PDF demande, lu dans son catalogue : { duplex, bac } ou null (aucune préférence).
const prefsDe = async (octets) => {
  const d = await PL.PDFDocument.load(octets, { updateMetadata: false });
  const vp = d.catalog.lookupMaybe(PL.PDFName.of('ViewerPreferences'), PL.PDFDict);
  if (!vp) return { duplex: null, bac: null, pages: d.getPageCount() };
  const du = vp.lookupMaybe(PL.PDFName.of('Duplex'), PL.PDFName);
  const bac = vp.lookup(PL.PDFName.of('PickTrayByPDFSize'));
  return { duplex: du ? du.decodeText() : null, bac: bac instanceof PL.PDFBool ? bac.asBoolean() : null, pages: d.getPageCount() };
};
const uneFace = (p) => p && p.duplex === 'Simplex';

// Un bordereau FICTIF (aucune donnée réelle : dépôt public) — la forme d'un vrai : une page A4, étiquette + fiche,
// enregistré puis relu (flux compressés, comme un PDF reçu de Vinted).
const bordereauFictif = async (nom = 'COLIS FICTIF 0001') => {
  const d = await PL.PDFDocument.create();
  const p = d.addPage([595.28, 841.89]);
  const f = await d.embedFont(PL.StandardFonts.Helvetica);
  p.drawRectangle({ x: 20, y: 380, width: 260, height: 430, borderColor: PL.rgb(0, 0, 0), borderWidth: 1 });
  p.drawRectangle({ x: 30, y: 700, width: 240, height: 60, color: PL.rgb(0, 0, 0) });
  p.drawText(nom, { x: 30, y: 660, size: 12, font: f });
  p.drawText('Fiche destinataire (exemple)', { x: 340, y: 700, size: 12, font: f });
  return d.save();
};

// En mode --prouve, on charge une COPIE réaffaiblie du fichier (dossier temporaire), jamais le vrai.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'une-face-'));
const copieAffaiblie = (rel, de, vers) => {
  const src = lire(rel); if (src == null) return null;
  if (!PROUVE) return path.join(RACINE, rel);
  const out = path.join(tmp, rel.replace(/\.js$/, '.mjs')); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, src.split(de).join(vers));
  return out;
};

(async () => {
  // ── A. La règle unique ───────────────────────────────────────────────────
  const fichierRegle = copieAffaiblie('src/impression/uneFace.js', 'p.setDuplex(PL.Duplex.Simplex);', '/* affaibli */');
  const R = fichierRegle ? await essaie('la règle unique se charge (src/impression/uneFace.js)', () => import(pathToFileURL(fichierRegle).href)) : (dit(false, 'src/impression/uneFace.js existe'), null);
  if (R) {
    await essaie('A. règle unique', async () => {
      const d = await PL.PDFDocument.load(await bordereauFictif());
      R.posePrefsImpression(PL, d);
      const p = await prefsDe(await d.save());
      dit(uneFace(p), 'A1. le PDF produit demande une seule face (/Duplex /Simplex)', JSON.stringify(p));
      dit(p.bac === false, 'A2. le bac ne suit pas la taille de la page (/PickTrayByPDFSize false)', String(p.bac));
      dit(p.pages === 1, 'A3. aucune page ajoutée (jamais de page blanche intercalée)', String(p.pages));
      // Un PDF qui demandait le recto-verso le perd.
      const d2 = await PL.PDFDocument.load(await bordereauFictif());
      d2.catalog.getOrCreateViewerPreferences().setDuplex(PL.Duplex.DuplexFlipLongEdge);
      R.posePrefsImpression(PL, d2);
      dit(uneFace(await prefsDe(await d2.save())), 'A4. un PDF qui demandait le recto-verso demande une seule face');
    });
    // ── B. L'original qui part tel quel ──────────────────────────────────
    await essaie('B. octetsUneFace', async () => {
      const o = await bordereauFictif(), r = await R.octetsUneFace(PL, o), p = await prefsDe(r);
      dit(uneFace(p) && p.pages === 1, 'B1. l’original (même page) demande une seule face', JSON.stringify(p));
      const a = await PL.PDFDocument.load(o), b = await PL.PDFDocument.load(r);
      const taille = (x) => JSON.stringify(x.getPages().map((g) => [Math.round(g.getWidth()), Math.round(g.getHeight())]));
      dit(taille(a) === taille(b), 'B2. mêmes pages, même format', taille(b));
      const nul = new Uint8Array([1, 2, 3, 4]);
      dit((await R.octetsUneFace(PL, nul)) === nul, 'B3. un PDF illisible est rendu tel quel (jamais un PDF abîmé)');
    });
  }

  // ── C. Le tampon du serveur (exécuté) ────────────────────────────────────
  const fichierStamp = lire('api/_lib/stamp.js');
  if (fichierStamp) await essaie('C. tampon du serveur', async () => {
    let src = fichierStamp;
    if (PROUVE) src = src.replace(/\n\s*posePrefsImpression\(PL, pdf\);[^\n]*/, '');
    const f = path.join(RACINE, 'api', '_lib', `.stamp-audit-${process.pid}.mjs`);
    fs.writeFileSync(f, src);
    try {
      const m = await import(pathToFileURL(f).href);
      const r = await m.stampBordereau(Buffer.from(await bordereauFictif()).toString('base64'), '12', 'Exemple fictif', {});
      dit(uneFace(await prefsDe(Buffer.from(r.b64, 'base64'))), 'C1. le bordereau tamponné par le serveur demande une seule face');
    } finally { try { fs.unlinkSync(f); } catch (_) {} }
  });

  // ── D. L'extension : le vrai pdf-lib + le vrai assembleur ───────────────
  const EXT = 'vinted-sync-extension';
  const vrmPdf = lire(`${EXT}/vrm-pdf.js`), lib = lire(`${EXT}/pdf-lib.min.js`);
  if (vrmPdf && lib) await essaie('D. extension', async () => {
    let code = vrmPdf;
    if (PROUVE) code = code.replace(/\n\s*uneFace\(L, out\);/, '');
    const ctx = { atob: (s) => Buffer.from(s, 'base64').toString('latin1'), console, Uint8Array, TextEncoder, TextDecoder, setTimeout, clearTimeout, Promise, Date, Math };
    ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(lib, ctx, { filename: 'pdf-lib.min.js' });
    vm.runInContext(code, ctx, { filename: 'vrm-pdf.js' });
    dit(typeof ctx.__vrmAssemblerPdf === 'function', 'D0. l’assembleur de l’extension se charge');
    const b64 = async (n) => Buffer.from(await bordereauFictif(`COLIS FICTIF ${n}`)).toString('base64');
    const deux = await ctx.__vrmAssemblerPdf([{ tx: '9001', b64: await b64(1) }, { tx: '9002', b64: await b64(2) }]);
    const pd = deux && deux.ok ? await prefsDe(Buffer.from(deux.octets)) : null;
    dit(uneFace(pd) && pd.pages === 2, 'D1. « Imprimer N bordereaux » (PDF fusionné de l’extension) demande une seule face, 2 pages', JSON.stringify(pd));
    const un = await ctx.__vrmAssemblerPdf([{ tx: '9003', b64: await b64(3) }]);
    const pu = un && un.ok ? await prefsDe(Buffer.from(un.octets)) : null;
    dit(uneFace(pu) && pu.pages === 1, 'D2. UN bordereau passé par l’assembleur demande une seule face, 1 page', JSON.stringify(pu));
    // La copie de l'extension = la règle de l'app (corps identique, seul le nom de la bibliothèque change).
    const corps = (t, nom) => { const m = new RegExp(`const ${nom} = \\((\\w+), doc\\) => \\{([\\s\\S]*?)\\n\\s*\\};`).exec(t || ''); return m ? m[2].split(m[1] + '.').join('PL.').replace(/\s+/g, ' ').trim() : null; };
    const cApp = corps(lire('src/impression/uneFace.js'), 'posePrefsImpression'), cExt = corps(vrmPdf, 'uneFace');
    dit(!!cApp && cApp === cExt, 'D3. la copie de l’extension est identique à la règle de l’app', cApp === cExt ? '' : `${cExt}`);
    // Le panneau : UN bordereau aussi passe par l'assembleur (le PDF brut de Vinted ne demande rien).
    const badge = lire(`${EXT}/vrm-badge.js`) || '';
    const envoi = /chrome\.runtime\.sendMessage\((?:demande \|\| )?\{ from: 'vrm-badge', action: ([^,]+), txs: ids \}/.exec(badge);
    // (27 déc.) La seule autre demande possible : UN bordereau de retour, qui charge le MÊME assembleur avant de répondre.
    // (28 déc., lot tampon) cherché dans TOUTE la fonction (son tampon RETOUR l'a allongée), plus dans ses 2 200 premiers signes.
    const autres = [...badge.matchAll(/imprimerTout9\(\[[^\]]*\], \{ from: 'vrm-badge', action: '(\w+)'/g)].map((m) => m[1]), bgT = lire(`${EXT}/background.js`) || '', iR = bgT.indexOf('async function bordereauRetour(');
    dit(autres.every((a) => a === 'bordereauRetour') && (!autres.length || /files: FICHIERS_PDF/.test(bgT.slice(iR, iR < 0 ? 0 : bgT.indexOf('\n}\n', iR)))), 'D4b. un bordereau de RETOUR passe par le même assembleur', autres.join(','));
    dit(!!envoi && envoi[1].trim() === "'bordereauxUnPdf'", 'D4. « Imprimer » du panneau demande l’assembleur, même pour UN bordereau', envoi ? envoi[1] : 'envoi introuvable');
    dit(/\(r\.pdfs \|\| \[\]\)\.length >= 1\) unSeulPdf\(r\)/.test(badge), 'D5. et l’assembleur tourne dès UN PDF');
  });

  // ── E. Chaque chemin pose la règle sur le document qu'il enregistre ─────
  // [nom, fichier, début, fin] : la tranche va du début à la LIGNE de la fin incluse. Dans la tranche, le dernier
  // `await X.save(` doit être précédé de `posePrefsImpression(…, X)` — ou le PDF sortir par `octetsUneFace(`.
  const CHEMINS = [
    ['un bordereau', 'src/ecrans/Impression.js', 'const annotateAndDownloadBordereauBrut = async', 'URL.createObjectURL(blob)'],
    ['lot fusionné (et 4 par page)', 'src/ecrans/Impression.js', 'const composerBordereaux = async', 'await docFinal.save()'],
    ['« il en manque » (réimpression)', 'src/ecrans/Comptabilite.jsx', 'const extraireBordereaux = async', 'const bytes = await doc.save()'],
    ['bordereau + facture', 'src/ecrans/Comptabilite.jsx', '// 1) le bordereau : tamponné du N°, ou — en thermique', 'const bytes = await out.save()'],
    ['bordereau de retour', 'src/ecrans/Comptabilite.jsx', 'await lirePdfLigne(c.ligne || `email_bordretour_${c.tx}`)', 'const bytes = await pdf.save()'],
    ['aide de l’équipe', 'src/ecrans/Equipe.jsx', "lirePdfLigne(row, '', { 'x-vrm-equipe': vendeur })", 'new Blob([await pdf.save()]'],
    ['original Vestiaire', 'src/App.jsx', 'if(original){', "new Blob(["],
    ['« Imprimer tous » du lien d’aide', 'src/LienAide.jsx', 'const imprimerTout = async', 'new Blob([await out.save()]'],
    ['bordereau servi à l’aide (serveur)', 'api/compte.js', 'async function lienAide(', 'return res.end('],
  ];
  const MUTE = 'src/LienAide.jsx';   // --prouve : ce chemin perd la règle
  for (const [nom, rel, debut, fin] of CHEMINS) {
    let t = lire(rel);
    if (t == null) { dit(false, `E. ${nom} : ${rel} introuvable`); continue; }
    if (PROUVE && rel === MUTE) t = t.replace(/\n\s*posePrefsImpression\(PL, out\);[^\n]*/, '');
    const a = t.indexOf(debut);
    const f = a >= 0 ? t.indexOf(fin, a) : -1;
    if (a < 0 || f < 0) { dit(false, `E. ${nom} : chemin introuvable (${rel})`, a < 0 ? debut : fin); continue; }
    const finLigne = t.indexOf('\n', f);
    const tranche = t.slice(a, finLigne < 0 ? t.length : finLigne);
    const saves = [...tranche.matchAll(/await (\w+)\.save\(/g)];
    const dernier = saves.length ? saves[saves.length - 1] : null;
    let bon = false, det = '';
    if (/octetsUneFace\(/.test(tranche)) bon = true;
    else if (dernier) {
      const v = dernier[1];
      const pose = tranche.lastIndexOf(`posePrefsImpression(PL, ${v})`, dernier.index);
      bon = pose >= 0; det = bon ? '' : `« ${v}.save() » sans posePrefsImpression(PL, ${v})`;
    } else det = 'aucun enregistrement ni octetsUneFace dans la tranche';
    dit(bon, `E. ${nom} : le PDF imprimé demande une seule face`, det);
  }

  // R (23 déc., 15 h 43, Julien : « je sais pas pourquoi ça me demande impression recto verso […] Je veux jamais que ça me demande
  // ça ») La carte « Recto verso » ne s'ouvre JAMAIS d'elle-même : sur un appareil NEUF (rien de rangé), avec une coque à
  // l'écoute, « Imprimer » lance l'impression tout de suite, aucune carte posée. Exécuté (le vrai src/impression/aideRecto.js).
  // --prouve : la carte « due » rétablie ⇒ ROUGE exigé.
  let rVert = false;
  await essaie('R. la carte recto verso ne s’ouvre jamais seule', async () => {
    const memo = {}; global.localStorage = { getItem: (k) => (k in memo ? memo[k] : null), setItem: (k, v) => { memo[k] = String(v); }, removeItem: (k) => { delete memo[k]; } };
    const f = copieAffaiblie('src/impression/aideRecto.js', 'export const aideRectoDue = () => false;', "export const aideRectoDue = () => { try { return !localStorage.getItem(CLE_AIDE_RECTO); } catch (_) { return false; } };\nconst _avantVraie = (suite) => { if (!aideRectoDue()) { suite(); return; } marquerAideRectoVue(); poser({ suite, revoir: false }); };");
    let src = fs.readFileSync(f, 'utf8');
    if (PROUVE) src = src.replace("export const avantImpression = (suite) => { if (typeof suite === 'function') suite(); };", 'export const avantImpression = (suite) => _avantVraie(suite);');
    const out = path.join(tmp, 'aideRecto-r.mjs'); fs.writeFileSync(out, src);
    const A = await import(pathToFileURL(out).href + '?r=' + Date.now());
    let carte = null; const off = A.ecouterAideRecto((v) => { carte = v; });
    let lance = 0; A.avantImpression(() => { lance++; });
    const lance2 = (A.avantImpression(() => { lance++; }), lance);
    off();
    rVert = A.aideRectoDue() === false && lance === 2 && lance2 === 2 && carte == null && !A.aideRectoOuverte() && memo.vrm_aide_recto_vue == null;
    dit(rVert, 'R. appareil neuf : « Imprimer » imprime tout de suite (2 fois sur 2), aucune carte « Recto verso » posée ni « vue » rangée', JSON.stringify({ due: A.aideRectoDue(), lance, carte: !!carte }));
    if (typeof A.revoirAideRecto === 'function') { A.revoirAideRecto(); const ouverte = A.aideRectoOuverte(); A.fermerAideRecto(false); dit(ouverte, 'R2. « Revoir l’aide » (Réglages → Imprimante) l’ouvre encore, sur SON geste'); }
  });
  if (PROUVE && rVert) { ko += 100; console.log('❌ --prouve : la carte rétablie n’a PAS rendu R rouge'); }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} vert(s), ${ko} rouge(s).${PROUVE ? ' (--prouve : des rouges sont ATTENDUS)' : ''}`);
  process.exit(PROUVE ? (ko >= 4 ? 0 : 1) : (ko ? 1 : 0));
})();
