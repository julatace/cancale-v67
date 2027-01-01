#!/usr/bin/env node
// ── audit-envois-qr — les envois sans impression (9 déc., Julien : « Ok pour les envois sans impression,
//    notamment avec Vinted Go et Leboncoin ») ────────────────────────────────────────────────────────────
// EXÉCUTE la vraie règle (src/envoiDepot.js) et le vrai lot (src/lotSelection.js) sur les FORMES mesurées dans la base
// (lecture seule, 9 déc. ; aucune donnée réelle ici : identifiants fabriqués, adresses à la forme exacte) :
//   Leboncoin `lbc_ventes.data.ventes[*].label` = { qrUrl: https://api.leboncoin.fr/api/shippingproxy/v1/parcels/{uuid}/qrcode.png,
//   voucherUrl: …/parcels/{le même uuid}/label, reference, trackingUrl } ; Vinted : bordereaux PDF, `label_type` toujours null.
//   1. Leboncoin à la forme mesurée ⇒ `qr`, relié à SA vente (txId) et SON colis (uuid) ;
//   2. identités qui se contredisent (PDF d'un autre colis), autre hôte, autre chemin, pas de n° de transaction ⇒ jamais `qr` ;
//   3. Vinted (Vinted Go compris), Vestiaire, eBay : jamais `qr`, quoi que la ligne porte (`label_type: 'DIGITAL'`, un QR de
//      RETRAIT p.vintedgo.com) — `imprimer` avec un PDF, sinon `pas_su` ;
//   4. 50 ventes Leboncoin IDENTIQUES (titre, prix, photo, compte) : chacune reçoit SON QR, aucune celui d'une autre ; une vente
//      sans QR au milieu d'elles n'en reçoit aucun ;
//   5. le lot : un envoi au QR n'est pas coché d'office, `resumeLot` le compte (`qr`) et le NOMME ; « pas su » reste dans le lot
//      (« attend son bordereau ») ; coché par lui, il part quand même ;
//   6. les écrans : Ventes et Aujourd'hui montrent la liste du modèle (`E.qr`, `vrm_envois_qr`), la feuille garde l'écran
//      allumé, se lit hors ligne (réserve `/hl-qr`), et ne remet aucun « Je dépose ».
//   node scripts/audit-envois-qr.cjs [--mutation=NOM | --prouve]
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const F = { env: 'src/envoiDepot.js', sel: 'src/lotSelection.js', ventes: 'src/natif/ecrans/Ventes.jsx', auj: 'src/natif/ecrans/Aujourdhui.jsx', gd: 'src/natif/GuichetDepot.jsx', app: 'src/App.jsx' };
const MUTATIONS = {
  'pas-de-garde-pdf': ['env', "if (!p || p[1].toLowerCase() !== colis) return null;", ''],
  'hote-libre': ['env', "const QR_LBC = /^https:\\/\\/api\\.leboncoin\\.fr\\/api\\/shippingproxy\\/v1\\/parcels\\/", "const QR_LBC = /^https:\\/\\/[^/]+\\/(?:api\\/shippingproxy\\/v1\\/)?parcels\\/"],
  'sans-txid': ['env', "  if (!tx) return null;\n  const l = o.label", "  const l = o.label"],
  'vinted-digital': ['env', "  // Vinted, Vestiaire, eBay : aucune forme", "  if (site === 'vinted' && x.o && x.o.label_type === 'DIGITAL') return { mode: 'qr', qr: { site, txId: String(x.o.id || ''), colis: '', url: String(x.o.qr || '') } };\n  // Vinted, Vestiaire, eBay : aucune forme"],
  'pas-su-vaut-qr': ['env', "return { mode: x && x.pdf === true ? 'imprimer' : 'pas_su', qr: null };", "return { mode: x && x.pdf === true ? 'imprimer' : 'qr', qr: null };"],
  'vente-par-titre': ['env', "const L = (Array.isArray(qrs) ? qrs : []).filter((q) => q && txt(q.txId) === tx && txt(q.site) === site);", "const L = (Array.isArray(qrs) ? qrs : []).filter((q) => q && (txt(q.txId) === tx || txt(q.titre) === txt(vente.titre)) && txt(q.site) === site);"],
  'qr-coche-office': ['sel', "l.pdf !== false && l.envoi !== 'qr' && !l.ancienne", "l.pdf !== false && !l.ancienne"],
  'qr-pas-nomme': ['sel', "    if (l.envoi === 'qr') { r.qr++; exclu(l, 'qr'); continue; }", ''],
  'je-depose': ['gd', "        <QrDepot src={x.url} titre={x.titre || ''}/>", "        <QrDepot src={x.url} titre={x.titre || ''}/><button type=\"button\" onClick={() => marquerColisFait(x)}>Je dépose</button>"],
  'pas-hors-ligne': ['gd', "const url = etape === 0 ? src : etape === 1 ? adresseQrLocale(src) : '';", "const url = etape === 0 ? src : '';"],
  'ventes-sans-ligne': ['ventes', "  const blocQr = surEnvoyer && qrE.length ?", "  const blocQr = false && qrE.length ?"],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
// Identifiants FABRIQUÉS (aucune donnée réelle) à la forme mesurée : uuid v4, n° de transaction à 9 chiffres.
const uuid = (i) => `${String(1000000 + i).padStart(8, '0').slice(-8)}-ab${String(i % 100).padStart(2, '0')}-4cde-8f01-${String(200000000000 + i).slice(-12)}`;
const QR = (u) => `https://api.leboncoin.fr/api/shippingproxy/v1/parcels/${u}/qrcode.png`;
const PDF = (u) => `https://api.leboncoin.fr/api/shippingproxy/v1/parcels/${u}/label`;
const venteLbc = (i, { qr = true, pdf = true, autre = null } = {}) => ({ txId: String(300000000 + i), itemId: String(900000 + i), title: 'Baskets montantes blanches', price: 45, prixListe: 45,
  accountName: 'compte-demo', account: 'demo', isSeller: true, stepStatus: 'validation', stepLabel: 'Paiement effectué', deliveryMethod: 'mondial_relay', deliveryLabel: 'Mondial Relay',
  image: 'https://img.example/photo-identique.jpg',
  label: { reference: 'REF' + String(10000000 + i).slice(-8), trackingUrl: 'https://www.example.com/suivi?ens=X', ...(pdf ? { voucherUrl: PDF(autre || uuid(i)) } : {}), ...(qr ? { qrUrl: QR(uuid(i)) } : {}) } });

(async () => {
  const src = {}; for (const k of Object.keys(F)) src[k] = lire(F[k]);
  if (!src.env) { dit(false, '0 src/envoiDepot.js existe (la règle « PDF · QR · pas su »)'); console.log(`\n${n - ko}/${n} — ${ko} rouge(s)`); process.exit(1); }
  if (mut) { const [k, a, b] = MUTATIONS[mut] || []; if (!k || !src[k].includes(a)) { console.log('❌ mutation introuvable : ' + mut); process.exit(2); } src[k] = src[k].replace(a, b); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'envois-qr-'));
  fs.writeFileSync(path.join(tmp, 'envoiDepot.js'), src.env); fs.writeFileSync(path.join(tmp, 'lotSelection.js'), src.sel);
  const E = await import(pathToFileURL(path.join(tmp, 'envoiDepot.js')));
  const S = await import(pathToFileURL(path.join(tmp, 'lotSelection.js')));

  // 1. la forme mesurée
  const v1 = venteLbc(1);
  const c1 = E.classerEnvoi({ site: 'leboncoin', o: v1, pdf: false });
  dit(c1.mode === 'qr' && c1.qr && c1.qr.txId === v1.txId && c1.qr.colis === uuid(1) && c1.qr.url === v1.label.qrUrl, '1a Leboncoin (QR + PDF au même colis) ⇒ `qr`, relié à SA vente et SON colis', JSON.stringify(c1));
  const c1b = E.classerEnvoi({ site: 'leboncoin', o: venteLbc(2, { pdf: false }) });
  dit(c1b.mode === 'qr' && c1b.qr.pdfAussi === false, '1b Leboncoin QR seul (pas de PDF) ⇒ `qr`');
  dit(E.classerEnvoi({ site: 'leboncoin', o: venteLbc(3, { qr: false }), pdf: true }).mode === 'imprimer', '1c Leboncoin PDF seul, lu ici ⇒ `imprimer`');
  dit(E.classerEnvoi({ site: 'leboncoin', o: venteLbc(4, { qr: false }), pdf: false }).mode === 'pas_su', '1d Leboncoin PDF pas lisible ici, pas de QR ⇒ `pas_su` (jamais `qr`)');

  // 2. jamais un faux
  const contredit = venteLbc(5, { autre: uuid(77) });
  dit(E.classerEnvoi({ site: 'leboncoin', o: contredit, pdf: true }).mode === 'imprimer', '2a le PDF de la vente désigne un AUTRE colis ⇒ aucun QR (identités contradictoires)');
  const faux = [
    ['autre hôte', { ...venteLbc(6), label: { ...venteLbc(6).label, qrUrl: QR(uuid(6)).replace('api.leboncoin.fr', 'tracking.example.com') } }],
    ['mouchard', { ...venteLbc(7), label: { ...venteLbc(7).label, qrUrl: 'https://api.leboncoin.fr/tracking/open/pixel.png' } }],
    ['paramètre ajouté', { ...venteLbc(8), label: { ...venteLbc(8).label, qrUrl: QR(uuid(8)) + '?u=1' } }],
    ['http', { ...venteLbc(9), label: { ...venteLbc(9).label, qrUrl: QR(uuid(9)).replace('https:', 'http:') } }],
    ['sans n° de transaction', { ...venteLbc(10), txId: '' }],
    ['sans label', { ...venteLbc(11), label: null }],
  ];
  for (const [nom, o] of faux) dit(E.classerEnvoi({ site: 'leboncoin', o, pdf: false }).mode !== 'qr', `2b ${nom} ⇒ jamais \`qr\``);

  // 3. Vinted & co : aucune forme mesurée
  const vintedDigital = { id: '20000001', label_type: 'DIGITAL', drop_off_type: 2, qr: 'https://p.vintedgo.com/public/v1/qr_codes/abc', label: { qrUrl: QR(uuid(12)) } };
  for (const [site, pdf] of [['vinted', true], ['vinted', false], ['vinted', null], ['vestiaire', true], ['vestiaire', false], ['ebay', false]]) {
    const c = E.classerEnvoi({ site, o: vintedDigital, pdf });
    dit(c.mode === (pdf === true ? 'imprimer' : 'pas_su') && !c.qr, `3 ${site} pdf=${pdf} (même avec label_type DIGITAL ou un QR de retrait) ⇒ ${pdf === true ? 'imprimer' : 'pas_su'}`, JSON.stringify(c));
  }

  // 4. 50 ventes identiques
  const cinquante = Array.from({ length: 50 }, (_, i) => venteLbc(100 + i, { qr: i !== 25 }));
  const lignes = cinquante.map((o, i) => S.ligneLotAutre({ __autre: 'lbc', key: 'lbc:' + o.txId, trNom: 'Mondial Relay', x: { titre: o.title, itemId: o.itemId, txId: o.txId }, o }, i, { lbcPdf: false, numLbc: () => '', classer: E.classerEnvoi }));
  const justes = lignes.filter((l, i) => i === 25 ? (l.envoi === 'pas_su' && !l.qrDepot) : (l.envoi === 'qr' && l.qrDepot && l.qrDepot.txId === cinquante[i].txId && l.qrDepot.colis === uuid(100 + i)));
  dit(justes.length === 50, '4a 50 ventes identiques : chacune SON QR (son n°, son colis), la 26e (sans QR) aucun', `${justes.length}/50`);
  const qrs = lignes.map(E.entreeEnvoiQr).filter(Boolean);
  dit(qrs.length === 49 && new Set(qrs.map((q) => q.colis)).size === 49, '4b la liste publiée : 49 QR, 49 colis distincts', String(qrs.length));
  const trouve = cinquante.map((o) => E.qrDeLaVente({ site: 'leboncoin', txId: o.txId, titre: o.title }, qrs));
  dit(trouve.every((q, i) => i === 25 ? q === null : q && q.txId === cinquante[i].txId), '4c `qrDeLaVente` (par identité) : la sans-QR n’emprunte pas celui d’une jumelle', JSON.stringify(trouve[25]));
  dit(E.qrDeLaVente({ site: 'vinted', txId: cinquante[0].txId }, qrs) === null, '4d même n° sur un autre site ⇒ aucun QR');
  dit(E.qrDeLaVente({ site: 'leboncoin', txId: cinquante[0].txId }, [qrs[0], { ...qrs[0], colis: uuid(999) }]) === null, '4e deux QR qui se contredisent pour une vente ⇒ aucun');
  const ent = E.entreeEnvoiQr(lignes[0]) || {};
  dit(!('price' in ent) && !('prixListe' in ent) && !('accountName' in ent) && !('image' in ent), '4f la liste publiée ne porte ni prix, ni compte, ni photo', Object.keys(ent).join(','));

  // 5. le lot
  const mix = [{ cle: 'v1', site: 'vinted', pdf: true, cochable: true }, lignes[0], lignes[25], S.ligneLotAutre({ __autre: 'lbc', key: 'lbc:pdf', trNom: 'Mondial Relay', x: { titre: 't' }, o: venteLbc(500, { qr: false }) }, 3, { lbcPdf: true, classer: E.classerEnvoi })];
  const d = [...S.cochesParDefaut(mix)].sort().join(',');
  dit(d === 'lbc:pdf,v1', '5a cochées d’office : les PDF seulement (le QR ni le « pas su »)', d);
  const r = S.resumeLot(mix);
  dit(r.partent === 2 && r.qr === 1 && r.sansBordereau === 1, '5b `resumeLot` : 2 partent, 1 au QR, 1 attend son bordereau', JSON.stringify({ p: r.partent, qr: r.qr, sb: r.sansBordereau }));
  dit(r.exclus.some((x) => x.raison === 'qr' && x.cle === lignes[0].cle) && r.exclus.some((x) => x.raison === 'sansBordereau' && x.cle === lignes[25].cle), '5c l’envoi au QR est NOMMÉ « QR au dépôt », le « pas su » « attend son bordereau »');
  const lbcPdfQr = S.ligneLotAutre({ __autre: 'lbc', key: 'lbc:both', x: { titre: 't' }, o: venteLbc(600) }, 0, { lbcPdf: true, classer: E.classerEnvoi });
  dit(!S.cochesParDefaut([lbcPdfQr]).has('lbc:both') && S.resumeLot([lbcPdfQr]).partent === 0 && S.resumeLot([lbcPdfQr]).qr === 1, '5f QR ET PDF lisible ici : pas coché d’office (« Imprimer N » ne le compte pas)');
  dit(S.resumeLot([lbcPdfQr], new Set(['lbc:both'])).partent === 1,'5d coché par lui, l’envoi au QR (PDF lu ici) part quand même');
  dit(S.ligneLotAutre({ __autre: 'lbc', key: 'k', x: {}, o: venteLbc(700) }, 0, {}).envoi == null, '5e sans la règle passée, le lot ne devine rien (aucun `qr`)');

  // 6. les écrans
  const fr = lire('src/i18n/langues/fr/impression.js');
  dit(/"impr\.exclu\.qr"/.test(fr) && /"envoiQr\.rien"/.test(fr) && /"envoiQr\.ligne"/.test(fr), '6a textes par tr() (impr.exclu.qr, envoiQr.rien, envoiQr.ligne)');
  for (const l of ['en', 'es', 'it', 'de']) dit(/"envoiQr\.ligne"/.test(lire(`src/i18n/langues/${l}/impression.js`)) && /"impr\.exclu\.qr"/.test(lire(`src/i18n/langues/${l}/impression.js`)), `6b traduit : ${l}`);
  const v = src.ventes;
  dit(/const qrE = Array\.isArray\(E\.qr\) \? E\.qr : \[\];/.test(v) && /const blocQr = surEnvoyer && qrE\.length \?/.test(v) && /<GuichetDepot envois=\{qrE\}/.test(v), '6c Ventes : la ligne « À présenter au dépôt · QR » vient du modèle (`E.qr`) et ouvre la feuille');
  dit(/\{blocQr\}/.test(v) && /avant=\{(?:notePrixAchat \|\| )?blocQr \|\| avantA/.test(v), '6d Ventes : la ligne au téléphone ET à l’ordinateur');
  dit(/envoisQr = null(?:, [^)]*)? \}\) \{/.test(src.auj) && /data-v2-qr-ouvrir/.test(src.auj) && /<GuichetDepot envois=\{envoisQr\}/.test(src.auj), '6e Aujourd’hui : la ligne et la feuille');
  dit(/qr: Ltous\.filter\(\(l\) => l && l\.envoi === 'qr'\)\.map\(entreeEnvoiQr\)/.test(src.app) && /classer: classerEnvoi/.test(src.app) && /save\(CLE_ENVOIS_QR/.test(src.app), '6f Comptabilité : le lot reçoit la règle, le modèle et la publication `vrm_envois_qr` viennent d’elle');
  const gd = src.gd.replace(/\/\/[^\n]*/g, '');
  dit(/useEcranAllume\(\)/.test(gd) && /adresseQrLocale\(src\)/.test(gd) && /rechaufferQrs\(/.test(gd), '6g la feuille : écran allumé, réserve hors ligne, réchauffée en ligne');
  dit(!/Je d[ée]pose|marquerColisFait|vinted_ship_done|onDepose/.test(gd), '6h aucun « Je dépose » (retiré le 19 nov.) : le dépôt est constaté par le suivi');
  dit(/<Plaque numero=\{x\.num\}/.test(gd), '6i le N° gravé sur la feuille');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${n - ko}/${n} — ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
