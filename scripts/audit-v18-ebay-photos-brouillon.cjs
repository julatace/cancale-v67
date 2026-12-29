#!/usr/bin/env node
// audit-v18-ebay-photos-brouillon — VINTED VERS eBAY : TOUTES LES PHOTOS, ET LE BROUILLON QUI SORT À LA PUBLICATION (28 déc. 2026).
//   Julien (28 déc.) : « j'ai essayé de cross-lister un article de Vinted, mais il n'y avait qu'une seule photo de téléchargée ».
//   C  la cause trouvée dans l'extension, EXÉCUTÉE (le vrai background.js, `articleMaigre`) : une réponse qui ne porte que la
//      couverture (`photo`, `/api/v2/items?user_id=…`) ne dit plus « 1 photo » ; une liste `photos` dit son nombre.
//   P  la règle src/photosAnnonce.js : avec l'ancien nombre faux (1), puis sans nombre : les 14 photos enregistrées arrivent, dans l'ordre ;
//      une fiche de page qui n'a que la couverture ne cache plus les 14 ; une couverture étrangère ne fait rien prendre.
//   B  src/ebay/brouillonPublie.js : publié (ItemID rendu), le brouillon du MÊME article (son annonce, son N°) sort de « Brouillons » ;
//      sans ItemID rien ne bouge ; un autre article, un lot, un programmé : jamais touchés ; « programme » si eBay publie plus tard.
//   W  le formulaire « Vendre sur eBay » et la mise en ligne d'un brouillon appellent cette règle, sur la preuve seulement.
//   --mutation : chaque règle réaffaiblie doit rendre l'audit rouge. Exemples inventés (dépôt public).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const ph = (n, d = 'a') => Array.from({ length: n }, (_, i) => `https://images1.vinted.net/t/0${i}_${d}${i}x/f800/${1700000000 + i}.jpeg?s=k${i}`);

const MUTATIONS = {
  'ext-un-faux': { f: 'vinted-sync-extension/background.js', de: '  if (Array.isArray(it.photos)) o.nPhotos = it.photos.length;\n', vers: '  if (Array.isArray(it.photos)) o.nPhotos = it.photos.length;\n  else if (o.photo) o.nPhotos = 1;\n' },
  'page-une-gagne': { f: 'src/photosAnnonce.js', de: 'if (total == null && P.length === 1 && C.length > 1 && fichierPhotoAnnonce(C[0]) === fichierPhotoAnnonce(P[0])) l = C;', vers: '' },
  'page-une-sans-identite': { f: 'src/photosAnnonce.js', de: '&& fichierPhotoAnnonce(C[0]) === fichierPhotoAnnonce(P[0])) l = C;', vers: ') l = C;' },
  'brouillon-sans-preuve': { f: 'src/ebay/brouillonPublie.js', de: "if (!items || typeof items !== 'object' || !/^\\d{6,20}$/.test(id)) return [];", vers: "if (!items || typeof items !== 'object') return [];" },
  'brouillon-lot-pris': { f: 'src/ebay/brouillonPublie.js', de: 'const meme = !lot && (', vers: 'const meme = (' },
  'brouillon-parti-retouche': { f: 'src/ebay/brouillonPublie.js', de: "if (b.etatBrouillon && b.etatBrouillon !== 'brouillon') continue;", vers: '' },
  'brouillon-par-titre': { f: 'src/ebay/brouillonPublie.js', de: "(p && String(b.pairId || '') === p)", vers: "(p && String(b.pairId || '') === p) || (b.titre && b.titre === 'Nike Air Max 90 42')" },
  'formulaire-oublie': { f: 'src/ecrans/Ebay.jsx', de: "if (j.itemId) n += brouillonsPublies(items, {", vers: "if (false) n += brouillonsPublies(items, {" },
  'tout-publier-oublie': { f: 'src/ecrans/Ebay.jsx', de: "envoi: { ok: true, at: Date.now() } }; brouillonsPublies(items, { pairId: d.pairId || '',", vers: "envoi: { ok: true, at: Date.now() } }; (() => {})(items, { pairId: d.pairId || ''," },
  'liste-oublie': { f: 'src/ecrans/Ebay.jsx', de: "envoi: { ok: true, at: Date.now() } }; } brouillonsPublies(items, {", vers: "envoi: { ok: true, at: Date.now() } }; } if (false) brouillonsPublies(items, {" },
};

async function controler(mut = null) {
  const res = []; const dit = (ok, quoi, detail = '') => res.push({ ok: !!ok, quoi, detail });
  const src = (f) => { let s = lire(f); if (mut && mut.f === f) { if (!s.includes(mut.de)) throw new Error('mutation introuvable : ' + f + ' ' + mut.de.slice(0, 60)); s = s.replace(mut.de, mut.vers); } return s; };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-ebay-pb-'));
  try {
    // C — le vrai background.js
    const bg = path.join(d, 'background.js'); fs.writeFileSync(bg, src('vinted-sync-extension/background.js'));
    const { faireFond } = require('./_fond-vm.cjs');
    const f = faireFond({ src: bg, lignes: {}, store: {}, connecte: '424242', comptes: [{ vinted_user_id: '424242', login: 'compte_a', domain: 'www.vinted.fr', access_token: 'jeton' }], onglets: [], vinted: () => ({ status: 404, body: {} }) });
    const am = f.ctx.articleMaigre;
    if (typeof am !== 'function') dit(false, 'C0 articleMaigre existe dans le fond');
    else {
      const couv = am({ id: 9001, title: 'Nike Air Max 90 42', photo: { url: ph(1)[0] }, price: { amount: '55.0', currency_code: 'EUR' } });
      dit(!('nPhotos' in couv) && !!couv.photo, 'C1 la couverture seule ne dit plus « 1 photo » (pas su)', JSON.stringify({ nPhotos: couv.nPhotos }));
      const liste = am({ id: 9002, title: 'Nike Air Max 90 42', photo: { url: ph(1)[0] }, photos: ph(14).map((url) => ({ url })) });
      dit(liste.nPhotos === 14, 'C2 une liste de 14 photos dit 14', String(liste.nPhotos));
    }
    // P — la règle de l'app
    fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    fs.mkdirSync(path.join(d, 'src', 'ebay'), { recursive: true });
    fs.writeFileSync(path.join(d, 'src', 'photosAnnonce.js'), src('src/photosAnnonce.js'));
    fs.writeFileSync(path.join(d, 'src', 'ebay', 'brouillonPublie.js'), src('src/ebay/brouillonPublie.js'));
    const P = await import(pathToFileURL(path.join(d, 'src', 'photosAnnonce.js')).href);
    const t14 = ph(14);
    let x = P.photosAnnonce({ page: [t14[0]], coffre: t14, couverture: t14[0], attendu: null });
    dit(x.photos.join() === t14.join(), 'P1 nombre pas su, la page n’a que la couverture : les 14 enregistrées, dans l’ordre', String(x.photos.length));
    // L'enchaînement réel, avec l'extension corrigée : la ligne du dressing ne porte plus `nPhotos` pour cette annonce.
    const couvSeule = typeof am === 'function' ? am({ id: 9003, photo: { url: t14[0] } }) : {};
    x = P.photosAnnonce({ page: [t14[0]], coffre: t14, couverture: t14[0], attendu: Number.isFinite(couvSeule.nPhotos) ? couvSeule.nPhotos : null });
    dit(x.photos.length === 14, 'P2 bout à bout (extension → app) : une lecture « couverture seule » envoie 14 photos, jamais 1', String(x.photos.length));
    x = P.photosAnnonce({ page: [ph(1, 'autre')[0]], coffre: t14, attendu: null });
    dit(x.photos.length === 1, 'P3 une couverture qui n’est PAS la 1re photo enregistrée : rien de pris dans l’enregistrée', String(x.photos.length));
    x = P.photosAnnonce({ page: ph(5, 'p'), coffre: t14, attendu: null });
    dit(x.photos.length === 5, 'P4 une fiche de page à plusieurs photos reste la référence quand le nombre n’est pas su', String(x.photos.length));
    x = P.photosAnnonce({ page: [t14[0]], coffre: t14, attendu: 14 });
    dit(x.photos.length === 14 && x.complete === true, 'P5 nombre su (14) : les 14, complète', JSON.stringify([x.photos.length, x.complete]));
    // B — le brouillon
    const B = await import(pathToFileURL(path.join(d, 'src', 'ebay', 'brouillonPublie.js')).href);
    const cle = (n) => String(n || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
    const base = () => ({
      bA: { id: 'bA', pairId: '9001', numero: '31', titre: 'Nike Air Max 90 42', etatBrouillon: 'brouillon', photos: t14 },
      bN: { id: 'bN', pairId: '', numero: '031', titre: 'autre titre', photos: t14 },
      bAutre: { id: 'bAutre', pairId: '9002', numero: '32', titre: 'Nike Air Max 90 42', etatBrouillon: 'brouillon' },
      bLot: { id: 'bLot', numero: '31', lot: ['31', '32'], etatBrouillon: 'brouillon' },
      bProg: { id: 'bProg', pairId: '9001', numero: '31', etatBrouillon: 'programmee', programme: { itemId: '110000000001' } },
    });
    let it = base(); let ch = B.brouillonsPublies(it, { pairId: '9001', numero: '31', itemId: '123456789012', sku: 'VRM-31', cle });
    dit(ch.sort().join() === 'bA,bN', 'B1 publié : le brouillon de la même annonce ET celui du même N° (« 031 » = « 31 ») sortent', ch.join());
    dit(it.bA.etatBrouillon === 'en-ligne' && it.bA.programme.itemId === '123456789012' && it.bN.etatBrouillon === 'en-ligne', 'B2 ils passent « en ligne » avec l’ItemID d’eBay', JSON.stringify(it.bA.programme));
    dit(it.bAutre.etatBrouillon === 'brouillon' && it.bLot.etatBrouillon === 'brouillon' && it.bProg.programme.itemId === '110000000001', 'B3 un autre article (même titre), un lot, un programmé : intouchés');
    it = base(); ch = B.brouillonsPublies(it, { pairId: '9001', numero: '31', itemId: '', cle });
    dit(!ch.length && it.bA.etatBrouillon === 'brouillon', 'B4 sans ItemID (coupure, « peut-être ») : rien ne bouge', ch.join());
    it = base(); ch = B.brouillonsPublies(it, { pairId: '9001', numero: '31', itemId: '123456789012', programmee: true, cle });
    dit(it.bA.etatBrouillon === 'programmee' && it.bA.programme.enLigneMaintenant === false, 'B5 programmée chez eBay : « programmee » (la valeur que lisent la liste, le planificateur et le serveur), pas « en ligne »', it.bA.etatBrouillon);
    it = base(); ch = B.brouillonsPublies(it, { pairId: '', numero: '', itemId: '123456789012', cle });
    dit(!ch.length, 'B6 sans identité (ni annonce ni N°) : aucun brouillon pris', ch.join());
    // W — branché, sur la preuve
    const e = src('src/ecrans/Ebay.jsx');
    dit(/import \{ brouillonsPublies \} from '\.\.\/ebay\/brouillonPublie\.js'/.test(e), 'W1 l’écran eBay importe la règle');
    const iPub = e.indexOf("if (j.itemId) n += brouillonsPublies(items, {"), iOk = e.lastIndexOf('if (j && j.ok) {', iPub);
    dit(iPub > 0 && iOk > 0 && iPub - iOk < 6000, 'W2 « Vendre sur eBay » : la règle tourne dans la réussite d’eBay, avec l’ItemID');
    const iL = e.indexOf("envoi: { ok: true, at: Date.now() } }; } brouillonsPublies(items, {"), iLok = e.lastIndexOf('if (j.ok && j.itemId) {', iL);
    dit(iL > 0 && iLok > 0 && iL - iLok < 3000, 'W3 la mise en ligne d’un brouillon : les autres brouillons du même article sortent aussi');
    const iT = e.indexOf("envoi: { ok: true, at: Date.now() } }; brouillonsPublies(items, { pairId: d.pairId || '',"), iTok = e.lastIndexOf('if (j && j.ok) {', iT);
    dit(iT > 0 && iTok > 0 && iT - iTok < 2000, 'W4 « Tout publier » (liste des brouillons) : les autres brouillons du même article sortent aussi');
  } catch (err) { dit(false, 'X le contrôle a levé', String(err && err.stack || err).slice(0, 300)); }
  finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
  return res;
}

(async () => {
  if (process.argv.includes('--mutation')) {
    let tuees = 0; const noms = Object.keys(MUTATIONS);
    for (const n of noms) { const r = await controler(MUTATIONS[n]); const rouge = r.some((x) => !x.ok); if (rouge) tuees++; console.log(`${rouge ? '✅' : '❌'} mutation ${n} ${rouge ? 'tuée' : 'SURVIT'}`); }
    console.log(`\n${tuees}/${noms.length} mutations tuées`); process.exit(tuees === noms.length ? 0 : 1);
  }
  const r = await controler();
  for (const x of r) console.log(`${x.ok ? '✅' : '❌'} ${x.quoi}${!x.ok && x.detail ? ' — ' + x.detail : ''}`);
  const k = r.filter((x) => !x.ok).length; console.log(`\n${k ? '❌' : '✅'} audit-v18-ebay-photos-brouillon : ${k} rouge(s)`); process.exit(k ? 1 : 0);
})();
