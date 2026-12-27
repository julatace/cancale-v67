#!/usr/bin/env node
// audit-v18-vers-ebay — TOUTES LES PHOTOS VERS eBAY, LE BROUILLON QUI REVIENT ENTIER (27 déc. 2026).
//   P  la règle src/photosAnnonce.js, EXÉCUTÉE : 14 sur 14 par l'annonce enregistrée ; ordre de Vinted ; anciennes photos écartées ;
//      1 sur 14 dite ; pas su ≠ prête ; lecture ratée ≠ aucune ; brouillon d'une seule photo réparé, sa sélection jamais.
//   I  l'import « prêtes pour eBay » : une annonce à 1 photo sur 14 n'est pas prête.
//   S  la publication automatique (serveur) : 14 photos lues par l'annonce enregistrée ; incomplète ⇒ elle attend ; 24 au plus.
//   B  le brouillon « Créer une nouvelle annonce » (src/enAttente/brouillonNa.js) : octets rangés, photo morte dite perdue.
//   --mutation : chaque règle réaffaiblie doit rendre l'audit rouge. Exemples inventés (dépôt public).
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const MODULES = ['src/photosAnnonce.js', 'src/ebay/importVinted.js', 'src/ebay/premiereVente.js', 'src/gardePrix.js', 'src/plancherPrix.js', 'src/enAttente/brouillonNa.js'];
const ph = (n, d = 'a', taille = 'tc') => Array.from({ length: n }, (_, i) => `https://images1.vinted.net/${taille === 'tc' ? 'tc/' : 't/'}${d}${i}_x/${taille === 'tc' ? '' : 'f800/'}${100 + i}.jpeg?s=${taille}${i}`);

async function controler(remplace = {}) {
  const res = []; const dit = (ok, quoi, detail = '') => res.push({ ok: !!ok, quoi, detail });
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-vers-ebay-'));
  const src = (f) => { let s = lire(f); for (const m of remplace[f] || []) { if (!s.includes(m[0])) throw new Error('mutation introuvable : ' + f + ' ' + m[0]); s = s.replace(m[0], m[1]); } return s; };
  try {
    fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    for (const f of MODULES) { if (!fs.existsSync(path.join(RACINE, f))) { dit(false, 'P0 ' + f + ' existe'); return res; } fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), src(f)); }
    const imp = (f) => import(pathToFileURL(path.join(d, f)).href);
    const P = await imp('src/photosAnnonce.js'), I = await imp('src/ebay/importVinted.js');
    // P — la règle
    const t14 = ph(14);
    let x = P.photosAnnonce({ page: null, coffre: t14, couverture: t14[0], attendu: 14 });
    dit(x.photos.join() === t14.join() && x.complete === true && x.manque === 0, 'P1 les 14 photos de l’annonce enregistrée, dans l’ordre', JSON.stringify([x.photos.length, x.complete]));
    x = P.photosAnnonce({ page: ph(5, 'p'), coffre: t14, attendu: 14 });
    dit(x.photos.join() === t14.join(), 'P1b une fiche de page à 5 photos ne cache pas les 14', x.photos.length);
    x = P.photosAnnonce({ coffre: [...t14, ...ph(16, 'vieille')], attendu: 14 });
    dit(x.photos.join() === t14.join(), 'P2 d’anciennes photos derrière : les 14 actuelles seulement', x.photos.length);
    x = P.photosAnnonce({ couverture: t14[0], attendu: 14 });
    dit(x.photos.length === 1 && x.complete === false && x.manque === 13 && x.total === 14, 'P3 la couverture seule = 1 / 14, jamais complète', JSON.stringify(x));
    x = P.photosAnnonce({ couverture: t14[0] });
    dit(x.complete === null, 'P4 nombre pas su ⇒ pas su, jamais « prête »', String(x.complete));
    x = P.photosAnnonce({ coffre: [...ph(3), ...ph(3, 'a', 'f800')], attendu: 6 });
    dit(x.photos.length === 3 && x.complete === false, 'P5 le même fichier sous deux adresses ne compte qu’une fois', x.photos.length);
    const demandes = [];
    const base = async (q) => { demandes.push(q); return [{ id: 'coffre_77_9001', ph: t14 }]; };
    let y = await P.completerPhotosFiches({}, [{ id: '9001', uid: '77', nPhotos: 14, couverture: t14[0] }], base);
    dit(y['9001'] && y['9001'].photos.length === 14, 'P6 fiche de page absente ⇒ complétée par l’annonce enregistrée', y['9001'] && y['9001'].photos.length);
    dit(demandes.length === 1 && /select=id,ph:data->photos$/.test(demandes[0]), 'P7 projection : ses photos seules, une requête', demandes.join(' | '));
    y = await P.completerPhotosFiches({ 9001: { photos: t14, description: 'x' } }, [{ id: '9001', uid: '77', nPhotos: 14 }], async () => { throw new Error('ne doit pas lire'); });
    dit(y['9001'].photos.length === 14 && y['9001'].description === 'x', 'P8 fiche complète ⇒ aucune lecture de plus');
    y = await P.lirePhotosEnregistrees([{ id: '9001', uid: '77' }], async () => null);
    dit(y === null, 'P9 lecture ratée ⇒ null, jamais « aucune photo »');
    const paire = { id: '9001', photosCompletes: true, photos: t14 };
    dit((P.photosBrouillonReparees({ photos: [t14[0]] }, paire) || []).length === 14, 'P10 un brouillon fait avec la couverture seule retrouve ses 14 photos');
    dit(P.photosBrouillonReparees({ photos: t14.slice(0, 5) }, paire) === null, 'P11 SA sélection de 5 photos ne change jamais');
    dit(P.photosBrouillonReparees({ photos: [ph(1, 'autre')[0]] }, paire) === null, 'P12 une photo étrangère à l’annonce : rien');
    // I — l'import
    const p = (o) => ({ id: '9001', num: '12', title: 'Article inventé', prix: 40, photos: t14, cover: t14[0], nPhotos: 14, ...o });
    const an = (l) => I.annoncesAImporter({ paires: l, enLigne: new Set(l.map((q) => q.id)), ventes: { vendus: new Map(), pasSu: [] }, dejaSurEbay: new Map(), ebayLu: true, brouillons: {} });
    let a = an([p()]);
    dit(a.liste && a.liste.length === 1 && a.liste[0].nPhotos === 14, 'I1 14 photos sur 14 ⇒ prête', JSON.stringify(a.ecartees));
    a = an([p({ photos: [t14[0]] })]);
    dit(a.liste && !a.liste.length && a.ecartees['photos-manquent'] === 1, 'I2 1 photo sur 14 ⇒ pas prête, dit pourquoi', JSON.stringify(a.ecartees));
    // S — le serveur et les plafonds
    const sv = src('api/_lib/ebay-vinted-auto.js');
    dit(/completerPhotosFiches\(out, refs, lireP\)/.test(sv) && /complete === false\) \{ await saute\('vinted', id, num, 'photos-pas-lues'\)/.test(sv), 'S1 publication automatique : toutes les photos lues, sinon elle attend');
    dit(!/slice\(0, 12\)\.map\(\(u\) => `<PictureURL>/.test(sv) && /COPIE_PHOTOS_MAX = 24;/.test(src('api/_lib/ebay-copie-marquee.js')) && /ebay: 24, vinted: 20/.test(src('src/publier/agent.js')), 'S2 24 photos au plus vers eBay, jamais 10 ni 12');
    const app = src('src/App.jsx'), eb = src('src/ecrans/Ebay.jsx');
    dit(/const details = await avecToutesPhotos\(/.test(app) && /photosCompletes: toutesPh\.complete/.test(app), 'S3 « Vendre sur eBay » lit l’annonce enregistrée');
    dit(/if \(photosPartielles\) return \{ k: 'photos-partielles'/.test(eb) && /Number\(d\.photosTotal\) > urls\.length/.test(eb), 'S4 1 / 14 : « Publier » reste fermé, avec le nombre et le geste');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) dit(/"ebm\.photos\.partielles"/.test(lire(`src/i18n/langues/${l}/ebayTraduction24.js`)) && /"eimp\.raison\.photosManquent"/.test(lire(`src/i18n/langues/${l}/ebayImport.js`)), 'S5 textes en ' + l);
    // R — ne plus recharger ni figer un formulaire en cours
    const ch = src('src/chargementSur.js');
    dit(/if \(travailEnCours\(doc\)\) return false;/.test(ch) && /feuilleOuverte: travailEnCours\(\) \|\|/.test(src('src/main.jsx')) && /data-saisie-en-cours=\{ouvert &&/.test(eb), 'R1 une nouvelle version ne recharge jamais la page pendant « Vendre sur eBay »');
    dit(/if \(racine\.querySelector\('\[data-saisie-en-cours\]'\)\) return null;/.test(src('src/copieEcran.js')), 'R2 un formulaire en cours n’est jamais photographié (copie figée qui ne répond pas)');
    // B — le brouillon (sans IndexedDB ici : la règle pure ; le vrai rechargement est au banc v18-vers-ebay)
    const B = await imp('src/enAttente/brouillonNa.js');
    if (typeof B.trierPhotosBrouillon !== 'function') dit(false, 'B0 la relecture des photos du brouillon est jugée');
    else {
      const vif = { cle: 'a', octets: new Uint8Array([1, 2, 3]).buffer, type: 'image/jpeg' }, mort = { cle: 'b', blob: { size: 0 } };
      const r = await B.trierPhotosBrouillon(['a', 'b', 'c'], [vif, mort]);
      dit(r.photos.length === 1 && r.photos[0].cle === 'a' && r.perdues === 2, 'B1 une photo vide ou absente est PERDUE, comptée', JSON.stringify([r.photos.length, r.perdues]));
      const r2 = await B.trierPhotosBrouillon(['a'], [{ cle: 'a', blob: { size: 9, type: 'image/jpeg', arrayBuffer: async () => { throw new Error('WebKitBlobResource'); } } }]);
      dit(r2.photos.length === 0 && r2.perdues === 1, 'B2 un fichier que l’iPhone ne relit plus ⇒ perdu, jamais un cadre vide');
      dit(B.etapeDeReprise('details', { photos: 0 }) === 'photos' && B.etapeDeReprise('details', { photos: 2, perdues: 1 }) === 'photos' && B.etapeDeReprise('details', { photos: 2 }) === 'details', 'B3 sans ses photos, le brouillon reprend à l’étape 1');
    }
  } catch (e) { dit(false, 'l’audit s’exécute', e && e.message); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  return res;
}
const MUT = [
  ['src/chargementSur.js', '    if (travailEnCours(doc)) return false;', ''],
  ['src/copieEcran.js', "if (racine.querySelector('[data-saisie-en-cours]')) return null;", ''],
  ['src/photosAnnonce.js', 'l = C.length >= total ? C :', 'l = P.length ? P :'],
  ['src/photosAnnonce.js', 'Math.min(PHOTOS_VINTED_MAX, total != null ? total : PHOTOS_VINTED_MAX)', '99'],
  ['src/photosAnnonce.js', 'manque === 0 && photos.length > 0', 'photos.length > 0'],
  ['src/photosAnnonce.js', '|| vus.has(k)) continue;', ') continue;'],
  ['src/photosAnnonce.js', 'if (!Array.isArray(rows)) return null;', 'if (!Array.isArray(rows)) return out;'],
  ['src/photosAnnonce.js', '(v.length <= 1 && !siennes.length)', 'v.length <= 9'],
  ['src/ebay/importVinted.js', "{ ecarte('photos-manquent'); continue; }", '{}'],
  ['api/_lib/ebay-vinted-auto.js', 'return completerPhotosFiches(out, refs, lireP);', 'return out;'],
  ['api/_lib/ebay-copie-marquee.js', 'COPIE_PHOTOS_MAX = 24;', 'COPIE_PHOTOS_MAX = 12;'],
  ['src/App.jsx', 'const details = await avecToutesPhotos(', 'const details = await ((x) => x)('],
  ['src/ecrans/Ebay.jsx', "if (photosPartielles) return { k: 'photos-partielles'", "if (false) return { k: 'photos-partielles'"],
  ['src/enAttente/brouillonNa.js', 'if (!octets || !octets.byteLength)', 'if (false)'],
  ['src/enAttente/brouillonNa.js', 'if (!photos || perdues)', 'if (false)'],
];
(async () => {
  const r = await controler(); let ko = 0;
  for (const x of r) { if (!x.ok) ko++; console.log(`${x.ok ? '✅' : '❌'} ${x.quoi}${!x.ok && x.detail !== '' ? '  → ' + x.detail : ''}`); }
  if (process.argv.includes('--mutation')) for (const [f, a, b] of MUT) { const m = await controler({ [f]: [[a, b]] }); const rouge = m.filter((x) => !x.ok && !/introuvable/.test(x.detail)).length; if (!rouge) ko++; console.log(`${rouge ? '✅' : '❌'} mutation ${f} : ${a.slice(0, 50)} ⇒ ${rouge} rouge(s)`); }
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-vers-ebay : ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
