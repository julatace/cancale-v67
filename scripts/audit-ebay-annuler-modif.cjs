// AUDIT : « Annuler » 10 s après un prix / stock changé sur eBay (23 déc., lot ebay-bases) — src/ebay/annulerModif.js (vrai module)
// et son branchement dans src/ecrans/Ebay.jsx. node scripts/audit-ebay-annuler-modif.cjs [--prouve]
// On exige : A1 le retour renvoie l'AVANT et attend l'APRÈS chez eBay (prix, quantité) ; A2 après 10 s ⇒ plus possible ;
// A3 titre / description ⇒ pas d'« Annuler » (l'ancien texte n'est pas gardé) ; A4 un avant illisible ⇒ rien n'est inventé ;
// A5 quantité seule : le prix attendu reste celui d'avant ; A6 l'écran pose l'annulation après un « ok » et l'envoie par la même route.
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
async function verifier(fichier, ecran) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 220))); if (!c) ko++; };
  let M; try { M = await import(pathToFileURL(fichier).href + '?t=' + Math.random()); } catch (e) { dit(false, 'module', e.message); return { ko, out }; }
  const T = 1000000;
  let r = M.retourModif({ price: '72.00', quantity: '1' }, { price: '7.2' }, { itemId: '110000000001', at: T, maintenant: T + 3000 });
  dit(r.possible && r.corps.price === '72.00' && r.corps.expectedPrice === '7.2' && r.corps.action === 'modifierannonce' && r.corps.confirme === true && r.corps.expectedQuantity === '1', 'A1. prix 72 → 7,2 : le retour renvoie 72 et attend 7,2 chez eBay', JSON.stringify(r));
  r = M.retourModif({ price: '72', quantity: '1' }, { price: '7.2' }, { itemId: '110000000001', at: T, maintenant: T + M.DELAI_ANNULER_MS + 1 });
  dit(!r.possible && r.raison === 'delai', 'A2. après 10 s ⇒ plus d’annulation', JSON.stringify(r));
  r = M.retourModif({ price: '72' }, { title: 'x' }, { itemId: '1', at: T, maintenant: T });
  dit(!r.possible && r.raison === 'texte', 'A3. un texte changé ⇒ pas d’« Annuler »');
  r = M.retourModif({ price: '' }, { price: '7.2' }, { itemId: '1', at: T, maintenant: T });
  dit(!r.possible && r.raison === 'avant-inconnu', 'A4. prix d’avant illisible ⇒ rien n’est inventé');
  r = M.retourModif({ price: '72', quantity: '3' }, { quantity: '1' }, { itemId: '1', at: T, maintenant: T });
  dit(r.possible && r.corps.quantity === '3' && r.corps.expectedQuantity === '1' && !('price' in r.corps) && r.corps.expectedPrice === '72', 'A5. quantité seule : remet 3, attend 1, ne touche pas le prix', JSON.stringify(r));
  const s = fs.readFileSync(ecran, 'utf8');
  dit(/setAnnuler\(\{ avant: \{ price: prixCarte, quantity: it\.qty \}, changes, at: Date\.now\(\) \}\)/.test(s) && /appelEbay\(\{ \.\.\.r\.corps, \.\.\.corpsCompteEbay\(it\._compte\) \}\)/.test(s) && /data-ebay-annuler-modif/.test(s), 'A6. l’écran pose l’annulation après « ok » et la renvoie par la même route, sur le compte de l’annonce');
  return { ko, out };
}
const F = path.join(RACINE, 'src/ebay/annulerModif.js'), E = path.join(RACINE, 'src/ecrans/Ebay.jsx');
const MUT = { 'sans-attendu': ["corps.price = p; corps.expectedPrice = String(c.price); n++;", "corps.price = p; n++;"], 'sans-delai': ['maintenant - at > DELAI_ANNULER_MS || ', ''], 'texte-annulable': ["if ('title' in c || 'description' in c) return { possible: false, raison: 'texte' };", ''], 'avant-invente': ["if (!/^\\d+(?:\\.\\d{1,2})?$/.test(p) || !(Number(p) > 0)) return { possible: false, raison: 'avant-inconnu' };", ''] };
(async () => {
  if (!process.argv.includes('--prouve')) { const { ko, out } = await verifier(F, E); out.forEach((l) => console.log(l)); console.log(`\n${out.length - ko} OK, ${ko} en échec`); process.exit(ko ? 1 : 0); }
  const t = fs.readFileSync(F, 'utf8'); let v = 0;
  for (const [m, [a, b]] of Object.entries(MUT)) { if (!t.includes(a)) { console.log('KO ancre ' + m); v++; continue; } const d = fs.mkdtempSync(path.join(os.tmpdir(), 'eam-')); const f = path.join(d, 'm.mjs'); fs.writeFileSync(f, t.replace(a, b)); const { ko } = await verifier(f, E); fs.rmSync(d, { recursive: true, force: true }); console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)`); if (!ko) v++; }
  process.exit(v ? 1 : 0);
})();
