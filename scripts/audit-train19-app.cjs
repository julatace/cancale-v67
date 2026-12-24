// AUDIT — ce que le train ext 19 demande à l'app (24 déc., train app 7) — node scripts/audit-train19-app.cjs
//   L  `?annonce=<id>&numero=modifier` : la fiche de CETTE annonce, par SON identifiant (N° de sa fiche, sinon l'identifiant) ;
//      jamais un titre, jamais un autre site ; branché dans la lecture des liens d'App.jsx.
//   A  au-delà de 300 conversations : `harvest_{uid}_inbox_archive` lu en projection, sur SON toucher, sans doublon ;
//      une lecture ratée ⇒ null (« pas su », dit) ; archive absente ⇒ [].
//   B  « Vinted a bloqué » : plus montée sur la coque, montée dans Mes comptes / Comptes liés.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
(async () => {
  const L = await import('file://' + path.join(R, 'src/lienAnnonce.js'));
  dit(JSON.stringify(L.lireLienAnnonce('tab=annonces&site=vinted&annonce=4123456789&numero=modifier')) === JSON.stringify({ id: '4123456789', modifier: true }), 'L1 le lien de la tuile est lu (identifiant, « modifier »)');
  dit(L.lireLienAnnonce('annonce=Nike%20Air') === null && L.lireLienAnnonce('annonce=12&site=ebay') === null && L.lireLienAnnonce('tab=annonces') === null, 'L2 un titre, un autre site ou rien ⇒ aucun lien');
  dit(JSON.stringify(L.rechercheDuLien({ id: '4123456789' }, { 4123456789: { numero: 'B12' } })) === JSON.stringify({ q: 'B12', par: 'numero' }), 'L3 annonce numérotée ⇒ la fiche de SON N°');
  dit(JSON.stringify(L.rechercheDuLien({ id: '4123456789' }, { 999: { numero: '7' } })) === JSON.stringify({ q: '4123456789', par: 'annonce' }), 'L4 sans N° ⇒ son identifiant (jamais le N° d’une autre annonce)');
  const app = sansCom(lire('src/App.jsx'));
  dit(/const la=lireLienAnnonce\(p\); if\(la&&la\.modifier\)\{ try\{ sessionStorage\.setItem\(CLE_LIEN_NUMERO, la\.id\); \}catch\(_\)\{\} \} const rqA=la&&!la\.modifier\?rechercheDuLien\(la,/.test(app) && /const rq=rqA\?rqA\.q:lireRechercheLien\(p\)/.test(app), 'L5 branché dans la lecture des liens : « modifier » ⇒ l’éditeur du N°, sinon la loupe sur la fiche');
  const ae = sansCom(lire('src/ecrans/AnnoncesEgalite.jsx'));
  // (24 déc., etiquetage-design — « directement cliquer dessus et modifier ») plus de feuille : le lien met la rangée de CETTE
  // annonce EN SAISIE en place (événement `vrm:numero-en-place`, identité Vinted relue par la rangée).
  const cartes = lire('src/natif/ecrans/AnnoncesCartes.jsx');
  dit(/onNumero=\{actionNumero\}/.test(ae) && /vrm:numero-en-place', \{ detail: \{ vinted: id \} \}/.test(ae) && /annonceVintedDe\(a\) !== id \|\| !onNumero\.permis\) return;\s*setSaisieN\(true\)/.test(cartes) && /sessionStorage\.getItem\(CLE_LIEN_NUMERO\)/.test(ae) && /liste\.find\(\(x\) => x && annonceVintedDe\(x\) === id\)/.test(ae) && /sessionStorage\.removeItem\(CLE_LIEN_NUMERO\)/.test(ae), 'L6 Annonces ouvre l’éditeur du N° de CETTE annonce (par son identifiant), une fois');
  const A = await import('file://' + path.join(R, 'src/messages/archiveBoite.js'));
  const urls = [];
  const lireOk = async (u) => { urls.push(u); return [{ c: [{ id: 1 }, { id: 2 }, { id: null }] }]; };
  const r1 = await A.lireArchive('111', { base: 'https://b', lire: lireOk });
  dit(Array.isArray(r1) && r1.length === 2 && urls[0] === 'https://b/rest/v1/app_data?id=eq.harvest_111_inbox_archive&select=c:data->conversations', 'A1 une ligne par compte, en projection (jamais select=data)', urls);
  dit(await A.lireArchive('111', { base: 'b', lire: async () => null }) === null && JSON.stringify(await A.lireArchive('111', { base: 'b', lire: async () => [] })) === '[]' && await A.lireArchive('x/1', { base: 'b', lire: lireOk }) === null, 'A2 ratée ⇒ null ; absente ⇒ [] ; identifiant douteux ⇒ rien lu');
  const acc = { vinted_user_id: 111 }, autre = { vinted_user_id: 222 };
  const items = Array.from({ length: 300 }, (_, i) => ({ id: i, _acc: acc })).concat([{ id: 5, _acc: autre }]);
  dit(JSON.stringify(A.comptesAArchive(items)) === '["111"]', 'A3 le geste n’apparaît que pour un compte à 300');
  const f = A.fusionArchive(items, { 111: { acc, conversations: [{ id: 3 }, { id: 900 }] }, _ko: ['222'] });
  dit(f.length === 302 && f[301].id === 900 && f[301]._archive === true && f.filter((c) => c.id === 3 && String(c._acc.vinted_user_id) === '111').length === 1, 'A4 fusion sans doublon (la boîte gagne), même identifiant sur un autre compte gardé');
  const cpt = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  dit(/const listeBrute=fusionArchive\(convs\.items\|\|\[\]/.test(cpt) && /data-pied-lien="archive"/.test(cpt) && /setArchivesConv\('lecture'\)/.test(cpt), 'A5 Messages : l’archive entre dans la liste sur SON toucher, la lecture se dit');
  dit(!/<CompteBloque comptes=\{vintedAccounts\}/.test(app), 'B1 « Vinted a bloqué » n’est plus sur la coque');
  dit(/<CompteBloqueReglages comptes=\{accounts\}\/>/.test(sansCom(lire('src/ecrans/Reglages.jsx'))) && /<CompteBloqueIci comptes=\{comptesVinted\}\/>/.test(sansCom(lire('src/aDistance/EcranADistance.jsx'))), 'B2 montée dans Comptes liés et Mes comptes');
  console.log(`${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
