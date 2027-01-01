// ═════════════════════════════════════════════════════════════════════════════
//  eBay → VINTED EN UN TOUCHER (23 déc. 2026, lot idees-dix), EXÉCUTÉ.  node scripts/audit-ebay-vers-vinted.cjs
//  Le VRAI module (src/ebay/versVinted.js) : la fiche « Créer sur Vinted » est RECOPIÉE de l'annonce eBay (titre, prix,
//  photos https, description en texte, marque / taille si eBay les porte), avec le MÊME N° ; rien n'est inventé ; refus
//  DITS (pas de photo, pas de prix, hors euros, plus en ligne). « Déjà sur Vinted » se juge par IDENTITÉ
//  (fiche N° de l'annonce Vinted + annonce vue en ligne) : 50 articles identiques (même titre, même marque, même taille)
//  ⇒ seul le N° décide ; dressings pas lus ⇒ null (pas su), jamais « non ».
//  Mutations : identité par titre · « pas su » rendu « non » · N° inventé ⇒ ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os');
const { spawnSync } = require('child_process'); const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const cleNum = (x) => String(x == null ? '' : x).trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
(async () => {
  const M = await import(pathToFileURL(path.join(RACINE, 'src/ebay/versVinted.js')).href);
  const it = { itemId: '1234567890', title: 'Veste en jean Levi\'s', price: '45.00', currency: 'EUR', photo: 'https://i.ebayimg.com/a.jpg',
    detail: { photos: ['https://i.ebayimg.com/a.jpg', 'https://i.ebayimg.com/b.jpg', 'http://pas-sur/c.jpg'], description: '<p>Très bon état.</p><ul><li>Coton</li></ul><div data-vrm-faq="1"><h3>Questions fréquentes</h3><p><b>Envoi ?</b><br>Sous 2 jours</p></div>', specifics: { Marque: ["Levi's"], Taille: ['M'] } } };
  const r = M.ficheVintedDepuisEbay(it, 'B12');
  const f = r.fiche || {};
  dit(f.numero === 'B12' && f.ebayItemId === '1234567890' && f.origine === 'ebay', 'A. la fiche porte le MÊME N° que l\'annonce eBay (identité) et l\'annonce source', JSON.stringify(r));
  dit(f.titre === it.title && f.prix === 45 && JSON.stringify(f.photos) === '["https://i.ebayimg.com/a.jpg","https://i.ebayimg.com/b.jpg"]', 'A. titre, prix et photos https recopiés (http écartée, doublon retiré)', JSON.stringify(f));
  dit(/Très bon état/.test(f.description || '') && /• Coton/.test(f.description) && !/Questions fréquentes|Sous 2 jours|</.test(f.description), 'A. description en texte, le bloc « Questions fréquentes » d\'eBay retiré', JSON.stringify(f.description));
  dit(f.marque === "Levi's" && f.taille === 'M', 'A. marque et taille recopiées des caractéristiques eBay');
  const nu = M.ficheVintedDepuisEbay({ itemId: '9', title: 'Montre', price: '120', photo: 'https://i.ebayimg.com/m.jpg' }, '7').fiche || {};
  dit(!('marque' in nu) && !('taille' in nu) && !('description' in nu) && !('etat' in nu), 'A. un champ absent reste ABSENT (rien d\'inventé : ni marque, ni taille, ni état)', JSON.stringify(nu));
  const refus = {
    photos: M.ficheVintedDepuisEbay({ ...it, photo: '', detail: { photos: ['http://x/a.jpg'] } }, 'B12'),
    prix: M.ficheVintedDepuisEbay({ ...it, price: '' }, 'B12'), devise: M.ficheVintedDepuisEbay({ ...it, currency: 'GBP' }, 'B12'),
    'pas-en-ligne': M.ficheVintedDepuisEbay({ ...it, supprimee: true }, 'B12'),
  };
  dit(Object.entries(refus).every(([k, v]) => v.manque === k && !v.fiche), 'B. refus DITS, rien ne part : pas de photo https, pas de prix, hors euros, plus en ligne', JSON.stringify(refus));
  // (1er janv. 2027, demande de Julien « dans un sens et dans l'autre ») Sans N° VRM, l'annonce part sous SON identifiant eBay : jamais un N° inventé.
  const sans = M.ficheVintedDepuisEbay(it, '').fiche || {};
  dit(sans.id === 'vxebay1234567890' && sans.sansNumero === true && !('numero' in sans), 'B. sans N° : la fiche porte l\'identifiant de l\'annonce eBay, et AUCUN N°', JSON.stringify(sans).slice(0, 200));
  // C. 50 articles identiques : seul le N° décide.
  const fiches = {}; const enLigne = new Set();
  for (let i = 1; i <= 50; i++) { fiches['v' + i] = { numero: String(i), titre: 'Veste en jean Levi\'s', marque: "Levi's", taille: 'M' }; if (i !== 31) enLigne.add('v' + i); }
  const jugés = Array.from({ length: 50 }, (_, i) => M.surVintedDuNumero({ enLigne, fiches, numero: String(i + 1), cleNum }));
  dit(jugés.filter((x) => x === 'oui').length === 49 && jugés[30] === 'non', 'C. 50 articles identiques : « déjà sur Vinted » par N° seulement (le 31, hors ligne, est libre)', JSON.stringify(jugés.slice(28, 33)));
  dit(M.surVintedDuNumero({ enLigne, fiches, numero: '051', cleNum }) === 'non' && M.surVintedDuNumero({ enLigne, fiches, numero: '007', cleNum }) === 'oui', 'C. un N° inconnu ⇒ libre ; « 007 » = « 7 » (la même identité cleNum)');
  dit(M.surVintedDuNumero({ enLigne: null, fiches, numero: '1', cleNum }) === null && M.surVintedDuNumero({ enLigne, fiches: null, numero: '1', cleNum }) === null, 'C. dressings ou fiches pas lus ⇒ null (pas su, l\'écran demande), jamais « non »');
  const jsx = fs.readFileSync(path.join(RACINE, 'src/ecrans/Ebay.jsx'), 'utf8');
  dit(/ficheVintedDepuisEbay\(/.test(jsx) && /surVinted === 'oui'/.test(jsx) && /<FeuilleVersVinted items=/.test(jsx) && /avant=\{async \(\) => !pasRelues \|\| !confirmer \|\| !!\(await confirmer\(/.test(fs.readFileSync(path.join(RACINE, 'src/ebay/FeuilleVersVinted.jsx'), 'utf8')), 'D. l\'écran eBay : bouton « Publier sur Vinted », éteint si déjà sur Vinted, « pas su » ⇒ question, puis la feuille « Créer sur Vinted » existante');
  if (!process.argv.includes('--sans-mutation')) {
    const mut = (de, vers) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ev-'));
      fs.mkdirSync(path.join(tmp, 'src')); fs.cpSync(path.join(RACINE, 'src/ebay'), path.join(tmp, 'src/ebay'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src/ecrans')); fs.copyFileSync(path.join(RACINE, 'src/ecrans/Ebay.jsx'), path.join(tmp, 'src/ecrans/Ebay.jsx'));
      const fi = path.join(tmp, 'src/ebay/versVinted.js'); const s = fs.readFileSync(fi, 'utf8');
      if (!s.includes(de)) { fs.rmSync(tmp, { recursive: true, force: true }); return -1; }
      fs.writeFileSync(fi, s.replace(de, vers));
      const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-mutation'], { encoding: 'utf8', timeout: 60000 });
      fs.rmSync(tmp, { recursive: true, force: true });
      return ((r.stdout || '').match(/^❌/gm) || []).length;
    };
    for (const [nom, de, vers] of [
      ['identité par titre', "if (n && cleNum(n) === k && enLigne.has(String(id))) return 'oui';", "if ((n && cleNum(n) === k || s(f[id].titre)) && enLigne.has(String(id))) return 'oui';"],
      ['« pas su » rendu « non »', "if (!enLigne || typeof enLigne.has !== 'function') return null;", "if (!enLigne || typeof enLigne.has !== 'function') return 'non';"],
      ['N° inventé', "{ sansNumero: true }", "{ sansNumero: true, numero: s(it.itemId) }"],
    ]) { const n = mut(de, vers); dit(n > 0, `M. mutation « ${nom} » ⇒ l'audit passe au rouge — ${n} contrôle(s) rouge(s)`); }
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
