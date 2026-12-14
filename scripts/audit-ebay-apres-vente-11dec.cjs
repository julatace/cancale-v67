// ════════════════════════════════════════════════════════════════════════
//  AUDIT — eBAY APRÈS LA VENTE (11 déc. 2026, lot ebay-apres-vente — Julien : « on met absolument tout »)
//        node scripts/audit-ebay-apres-vente-11dec.cjs [--prouve]
//  Les VRAIES règles, chargées depuis le dépôt (src/ebay/apresVente.js, src/ebay/dormantesGroupe.js, src/aujourdhui/ceMatin.js) :
//    R  À RÉPONDRE SUR eBAY : R1 la date limite est CELLE d'eBay, jamais calculée (absente ⇒ « délai non lu ») ; R2 un retour
//       sans preuve qu'eBay attend le vendeur (ni « demande de retour », ni date due) n'est PAS une ligne ; R3 un litige « à
//       toi » seulement ; R4 rien lu ⇒ null (« pas su », jamais « rien ») ; une partie pas lue est NOMMÉE.
//    E  VENDUE AILLEURS, ENCORE SUR eBAY : E1 50 annonces au MÊME titre — seule CELLE de la liste (par identité) ressort ;
//       E2 le journal « en pause » ne vaut pas « retirée » si la lecture d'eBay, plus récente, la montre achetable ;
//       E3 lecture de plus de 24 h, incomplète, compte pas lu, quantité pas dite ⇒ « à vérifier », jamais « ok » ni un geste ;
//       E4 « pas sûr » ⇒ jamais un écart (aucun geste) ; E5 liste absente ⇒ null.
//    A  L'ARGENT D'UNE VENTE : A1 frais inconnus ⇒ null (« — »), jamais 0 ; A2 autre devise ⇒ prix null ; A3 bénéfice = la
//       publication de Ventes (jamais recalculé) ; prix d'achat inconnu ⇒ null + raison ; A4 l'écran n'écrit plus `?? 0`.
//    D  SANS VUE NI OBSERVATEUR : D1 les deux LUS à 0 ⇒ oui ; un des deux pas lu ⇒ « pas su » ; rapport de vues absent ⇒ null.
//    C  CE MATIN : C1 un vendeur sans eBay ⇒ aucune ligne ; C2 la date passée est celle lue ; C3 « pas su » nommé.
//    S  LE CÂBLAGE ET LES INTERDITS : S1 Ma journée lit et ouvre les deux feuilles ; S2 aucune étiquette achetée ni inventée
//       (aucun appel d'achat d'étiquette, aucun « livraison gratuite ») ; S3 le retrait part sur SON toucher, confirmé.
//  La route (pause défaite relue chez eBay) est EXÉCUTÉE par scripts/audit-ebay-route.cjs ([RA-pause-defaite]).
//  `--prouve` : chaque mutation doit rougir. Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const H = 3600000;
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

async function charger(mut = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eav-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
  fs.cpSync(path.join(RACINE, 'src'), path.join(dir, 'src'), { recursive: true, filter: (s) => fs.statSync(s).isDirectory() || s.endsWith('.js') });
  fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(dir, 'api', '_lib'), { recursive: true });
  for (const [f, fn] of Object.entries(mut)) { const p = path.join(dir, f); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); }
  const imp = (p) => import(pathToFileURL(path.join(dir, p)).href);
  return { av: await imp('src/ebay/apresVente.js'), dg: await imp('src/ebay/dormantesGroupe.js'), cm: await imp('src/aujourdhui/ceMatin.js'), dir };
}

async function verifier(mut = {}, sources = null) {
  const fautes = [], oks = [];
  const dit = (ok, quoi, detail = '') => (ok ? oks : fautes).push(quoi + (ok || !detail ? '' : ' — ' + detail));
  const { av, dg, cm, dir } = await charger(mut);
  const MAINTENANT = Date.parse('2026-12-11T09:00:00.000Z');
  try {
    // ── R · À RÉPONDRE ──
    const retours = [
      { retour: { returnId: '5000000001', orderId: '01-00001-00001', itemId: '330000000001', etat: 'RETURN_REQUESTED', limite: '2026-12-14T22:59:00.000Z', creation: '2026-12-09T10:00:00.000Z' }, compte: 'principal', num: '17' },
      // expédié par l'acheteur, eBay n'attend RIEN du vendeur (ni état « demande », ni date due) : pas une ligne.
      { retour: { returnId: '5000000002', orderId: '01-00002-00002', itemId: '330000000002', etat: 'ITEM_SHIPPED', limite: null, creation: '2026-12-01T10:00:00.000Z' }, compte: 'principal', num: '18' },
      // demande sans date écrite par eBay : ligne, « délai non lu ».
      { retour: { returnId: '5000000003', orderId: '01-00003-00003', itemId: '330000000003', etat: 'RETURN_REQUESTED', limite: null, creation: '2026-12-10T10:00:00.000Z' }, compte: 'principal', num: '19' },
      { retour: { returnId: '5000000004', orderId: '01-00004-00004', itemId: '330000000004', etat: 'CLOSED', limite: '2026-12-12T10:00:00.000Z', rembourse: true }, compte: 'principal', num: '20' },
    ];
    const litiges = [{ compte: 'principal', litiges: { paiement: [{ id: 'PD-1', etat: 'ACTION_NEEDED', repondreAvant: '2026-12-13T10:00:00.000Z', orderId: '01-00005-00005' }, { id: 'PD-2', etat: 'UNDER_REVIEW', repondreAvant: '2026-12-12T10:00:00.000Z' }], reclamations: [], cas: null } }];
    const r = av.aRepondreEbay({ retours, litiges });
    const ids = r ? r.lignes.map((l) => l.id).join(',') : '';
    dit(r && ids === 'PD-1,5000000001,5000000003', 'R2/R3 seules les lignes où eBay attend le vendeur (demande de retour, litige « à toi »), triées par date lue', ids);
    const l3 = r && r.lignes.find((l) => l.id === '5000000003');
    dit(l3 && l3.limite === null && r.sansDate === 1, 'R1 sans date écrite par eBay ⇒ « délai non lu » (jamais création + N jours)', JSON.stringify(l3));
    dit(r && r.limite === '2026-12-13T10:00:00.000Z', 'R1 la plus proche date est CELLE lue chez eBay', r && r.limite);
    dit(r && r.ko.includes('cas:principal'), 'R4 une partie pas lue (cas) est nommée', r && r.ko.join(','));
    dit(av.aRepondreEbay({ retours: null, litiges: null }) === null, 'R4 rien lu ⇒ null (« pas su »)');
    dit(av.aRepondreEbay({ retours: undefined, litiges: [] }) === undefined, 'R4 en cours ⇒ undefined');
    const vide = av.aRepondreEbay({ retours: [], litiges: [] });
    dit(vide && vide.n === 0 && vide.ko.length === 0, 'R4 tout lu, rien ⇒ n = 0 (ici seulement « rien »)');
    dit(/returnId=5000000001/.test(av.lienRepondre(r.lignes.find((l) => l.id === '5000000001'))), 'R le lien ouvre CE retour chez eBay');

    // ── E · VENDUE AILLEURS, ENCORE SUR eBAY ──
    const TITRE = 'Nike Dunk Low Panda 42';
    const idE = (n) => String(330000000100 + n);
    const annonces = [];
    for (let n = 1; n <= 50; n++) annonces.push({ itemId: idE(n), title: TITRE, sku: 'VRM-' + n, qty: 1 });
    const liste = { items: [{ site: 'ebay', id: idE(17), compte: 'principal', num: '17', venduSur: 'Vinted', titre: TITRE }], pasSurs: [{ site: 'ebay', id: idE(23), compte: 'principal', num: '23', venduSur: 'Leboncoin', titre: TITRE }] };
    const frais = [{ compte: 'principal', items: annonces, at: MAINTENANT - 2 * H, complet: true }];
    let e = av.encoreSurEbay({ liste, lectures: frais, journal: {}, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 1 && e.ecarts[0].itemId === idE(17) && e.ecarts[0].num === '17', 'E1 50 annonces au même titre : seule CELLE de la liste (identifiant d\'annonce) ressort', e && e.ecarts.map((x) => x.num).join(','));
    // Une annonce de la liste absente de la lecture d'eBay : une AUTRE au même titre ne la remplace jamais.
    const liste2 = { items: [{ site: 'ebay', id: '330000009999', compte: 'principal', num: '99', venduSur: 'Vinted', titre: TITRE }], pasSurs: [] };
    e = av.encoreSurEbay({ liste: liste2, lectures: frais, journal: {}, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 0 && e.ok === 1, 'E1 absente d\'une lecture complète et fraîche ⇒ retirée, jamais rapprochée par le titre', JSON.stringify(e && e.ecarts));
    e = av.encoreSurEbay({ liste, lectures: frais, journal: { [idE(17)]: { itemId: idE(17), mode: 'pause', at: MAINTENANT - 5 * H } }, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 1 && e.ecarts[0].journal === 'pause', 'E2 journal « en pause » plus ANCIEN que la lecture qui la montre achetable ⇒ écart (eBay a le dernier mot)', JSON.stringify(e && e.ecarts));
    e = av.encoreSurEbay({ liste, lectures: frais, journal: { [idE(17)]: { itemId: idE(17), mode: 'pause', at: MAINTENANT - 1 * H } }, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 0, 'E2 retrait de VRM PLUS RÉCENT que la lecture ⇒ pas d\'écart (la lecture ne peut pas le contredire)', JSON.stringify(e && e.ecarts));
    const enPause = annonces.map((a) => (a.itemId === idE(17) ? { ...a, qty: 0 } : a));
    e = av.encoreSurEbay({ liste, lectures: [{ compte: 'principal', items: enPause, at: MAINTENANT - H, complet: true }], journal: {}, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 0 && e.ok === 1, 'E quantité 0 lue ⇒ plus achetable', JSON.stringify(e));
    e = av.encoreSurEbay({ liste, lectures: [{ compte: 'principal', items: annonces, at: MAINTENANT - 30 * H, complet: true }], journal: {}, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 0 && e.aVerifier.length === 1 && e.aVerifier[0].raison === 'lecture-ancienne', 'E3 lecture de plus de 24 h ⇒ « à vérifier »', JSON.stringify(e && e.aVerifier));
    e = av.encoreSurEbay({ liste: liste2, lectures: [{ compte: 'principal', items: annonces, at: MAINTENANT - H, complet: false }], journal: {}, maintenant: MAINTENANT });
    dit(e && e.ok === 0 && e.aVerifier.length === 1 && e.aVerifier[0].raison === 'lecture-incomplete', 'E3 absente d\'une lecture INCOMPLÈTE ⇒ « à vérifier », jamais « retirée »', JSON.stringify(e));
    e = av.encoreSurEbay({ liste, lectures: [{ compte: 'principal', items: undefined, at: NaN }], journal: {}, maintenant: MAINTENANT });
    dit(e && e.ok === 0 && e.ecarts.length === 0 && e.aVerifier.length === 1 && e.aVerifier[0].raison === 'compte-pas-lu', 'E3 compte pas lu ⇒ « à vérifier »', JSON.stringify(e));
    e = av.encoreSurEbay({ liste, lectures: [{ compte: 'principal', items: annonces.map((a) => (a.itemId === idE(17) ? { ...a, qty: undefined } : a)), at: MAINTENANT - H, complet: true }], journal: {}, maintenant: MAINTENANT });
    dit(e && e.ecarts.length === 0 && e.aVerifier.length === 1 && e.aVerifier[0].raison === 'quantite-pas-lue', 'E3 quantité pas dite par eBay ⇒ « à vérifier »', JSON.stringify(e));
    e = av.encoreSurEbay({ liste, lectures: frais, journal: {}, maintenant: MAINTENANT });
    dit(e && e.pasSurs.length === 1 && !e.ecarts.some((x) => x.itemId === idE(23)), 'E4 « pas sûr » ⇒ jamais un écart (aucun geste)', JSON.stringify(e && e.pasSurs));
    dit(av.encoreSurEbay({ liste: null, lectures: frais }) === null, 'E5 liste absente ⇒ null (pas su)');

    // ── A · L'ARGENT D'UNE VENTE ──
    const o = (sous, devise = 'EUR') => ({ orderId: '01-00001-00001', pricingSummary: { priceSubtotal: { value: sous, currency: devise } } });
    let a = av.argentVenteEbay({ id: '01-00001-00001', o: o('80.00'), eur: 69.5, frais: null, versement: null }, null);
    dit(a && a.frais === null && a.prix === 80 && a.recu === 69.5, 'A1 frais inconnus ⇒ null (« — »), jamais 0', JSON.stringify(a));
    a = av.argentVenteEbay({ id: '01-00001-00001', o: o('80.00', 'GBP'), eur: 69.5, frais: 10.5 }, null);
    dit(a && a.prix === null, 'A2 autre devise ⇒ prix null', JSON.stringify(a));
    const pub = { lignes: [{ id: 'ebay:01-00001-00001', benefice: 2950, partiel: false }, { id: 'ebay:01-00002-00002', benefice: null }] };
    a = av.argentVenteEbay({ id: '01-00001-00001', o: o('80.00'), eur: 69.5, frais: 10.5, versement: '2026-12-10T08:00:00.000Z' }, pub);
    dit(a && a.benefice === 29.5 && a.frais === 10.5 && a.versement === '2026-12-10T08:00:00.000Z', 'A3 bénéfice = la publication de Ventes, date du versement lue', JSON.stringify(a));
    a = av.argentVenteEbay({ id: '01-00002-00002', o: o('80.00'), eur: 69.5, frais: 10.5 }, pub);
    dit(a && a.benefice === null && a.beneficeRaison === 'achat', 'A3 prix d\'achat inconnu ⇒ null + raison « achat »', JSON.stringify(a));
    a = av.argentVenteEbay({ id: '01-00009-00009', o: o('80.00'), eur: 69.5, frais: 10.5 }, null);
    dit(a && a.benefice === null && a.beneficeRaison === 'passu', 'A3 publication absente ⇒ « pas su »', JSON.stringify(a));

    // ── D · SANS VUE NI OBSERVATEUR ──
    const an = (id, obs, jours = 40) => ({ itemId: id, observateurs: obs, dort: true, jours });
    dit(dg.sansVueNiObservateur(an('1', 0), { 1: 0 }) === true, 'D1 vues 0 ET observateurs 0, lus ⇒ oui');
    dit(dg.sansVueNiObservateur(an('1', 0), {}) === null, 'D1 vues pas lues ⇒ « pas su », jamais « sans vue »');
    dit(dg.sansVueNiObservateur(an('1', null), { 1: 0 }) === null, 'D1 observateurs pas lus ⇒ « pas su »');
    dit(dg.sansVueNiObservateur(an('1', 2), {}) === false, 'D1 un observateur lu ⇒ non');
    dit(dg.sansVueDe([an('1', 0)], null) === null, 'D1 rapport de vues absent ⇒ null');
    const sv = dg.sansVueDe([an('1', 0), an('2', 0, 10), an('3', 0)], { 1: 0, 2: 0 });
    dit(sv && sv.liste.map((x) => x.itemId).join(',') === '1' && sv.pasSu.map((x) => x.itemId).join(',') === '3', 'D1 30 jours au moins, et ce qui n\'est pas lu va à part', JSON.stringify(sv));

    // ── C · CE MATIN ──
    let c = cm.lignesCeMatin({ messages: { n: 0 }, bordereaux: { n: 0 }, retraits: { n: 0 }, offres: { n: 0 }, verifications: { n: 0 }, ebayRepondre: { n: 0 }, ebayEncore: { n: 0 } });
    dit(c.etat === 'rien' && !c.lignes.length, 'C1 un vendeur sans eBay (n = 0) ⇒ aucune ligne, « Rien d\'urgent »');
    c = cm.lignesCeMatin({ messages: { n: 0 }, bordereaux: { n: 0 }, retraits: { n: 0 }, offres: { n: 0 }, verifications: { n: 0 }, ebayRepondre: { n: 2, quand: '2026-12-13T10:00:00.000Z' }, ebayEncore: null });
    dit(c.lignes.length === 1 && c.lignes[0].cle === 'ebayRepondre' && c.lignes[0].quand === '2026-12-13T10:00:00.000Z' && c.pasSu.includes('ebayEncore'), 'C2/C3 la date passée est celle lue ; « pas su » est nommé', JSON.stringify(c));
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  // ── A4 / S · LE CÂBLAGE (sources lues sans commentaires) ──
  const src = sources || {};
  const esp = sansCommentaires(src.espace != null ? src.espace : lire('src/ebay/EspaceEbay.jsx'));
  dit(!/monnaie\(\s*c\.frais\s*\?\?\s*0\s*\)/.test(esp) && /argentVenteEbay\(/.test(esp), 'A4 Chiffres eBay : plus de « frais ?? 0 », l\'argent d\'une vente passe par la règle');
  const compta = sansCommentaires(src.compta != null ? src.compta : lire('src/ecrans/Comptabilite.jsx'));
  dit(/ebayRepondre:/.test(compta) && /ebayEncore:/.test(compta) && /<FeuilleARepondreEbay\b/.test(compta) && /<FeuilleEncoreSurEbay\b/.test(compta) && /only !== 'journee'/.test(compta), 'S1 Ma journée lit les deux sources et rend les deux feuilles');
  const feuilles = sansCommentaires(src.feuilles != null ? src.feuilles : lire('src/ebay/ApresVenteFeuilles.jsx'));
  const regles = sansCommentaires(src.regles != null ? src.regles : lire('src/ebay/apresVente.js'));
  const INTERDIT = /shipping_label|create_shipping_quote|createShippingLabel|sell\/logistics|logistics\/v1|purchaseShippingLabel|FreeShipping|livraison gratuite/i;
  dit(!INTERDIT.test(feuilles + regles), 'S2 aucune étiquette achetée ni inventée, aucune « livraison gratuite » (§2.8)');
  dit(/confirmer\(\{/.test(feuilles) && /appelerEbay\('retirer'/.test(feuilles) && /confirme: true/.test(feuilles) && !/auto: true/.test(feuilles), 'S3 le retrait part sur SON toucher, confirmé (jamais « auto »)');
  return { fautes, oks };
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  const { fautes, oks } = await verifier();
  for (const o of oks) console.log('✅ ' + o);
  for (const f of fautes) console.log('❌ ' + f);
  if (fautes.length) { console.log(`\n❌ audit-ebay-apres-vente-11dec : ${fautes.length} faute(s)`); process.exit(1); }
  if (prouve) {
    const AV = 'src/ebay/apresVente.js';
    const MUTATIONS = [
      ['0,00 € au lieu de « — » (frais inconnus)', { [AV]: (t) => t.replace('Number.isFinite(ligne.frais) ? ligne.frais : null', 'Number.isFinite(ligne.frais) ? ligne.frais : 0') }],
      ['retour déduit sans preuve', { [AV]: (t) => t.replace("return e === 'RETURN_REQUESTED' || isoOuNull(r.limite) != null;", 'return true;') }],
      ['date limite calculée (création + 3 j)', { [AV]: (t) => t.replace('limite: isoOuNull(r.limite), etat: str(r.etat)', "limite: isoOuNull(r.limite) || new Date(Date.parse(r.creation || 0) + 3 * 864e5).toISOString(), etat: str(r.etat)") }],
      ['article rapproché par ressemblance (titre)', { [AV]: (t) => t.replace('const vu = parId.get(id);', 'const vu = parId.get(id) || [...parId.values()].find((x) => x.a.title === e.titre);') }],
      ['journal « en pause » cru sans eBay', { [AV]: (t) => t.replace('const je = j[id];', "const je = j[id]; if (je && je.mode === 'pause') { ok++; continue; }") }],
      ['lecture ancienne acceptée', { [AV]: (t) => t.replace('export const LECTURE_MAX_MS = 24 * 3600000;', 'export const LECTURE_MAX_MS = Infinity;') }],
      ['absence d\'une lecture incomplète = retirée', { [AV]: (t) => t.replace("if (!vu && etatCompte === 'partiel') { aVerifier.push({ ...base, raison: 'lecture-incomplete' }); continue; }", '') }],
      ['« pas sûr » devenu un écart', { [AV]: (t) => t.replace('const ecarts = [], aVerifier = [], pasSurs = [];', 'const ecarts = [], aVerifier = [], pasSurs = []; for (const p of liste.pasSurs || []) if (p && p.site === "ebay") ecarts.push({ num: String(p.num), itemId: String(p.id), geste: "retirer" });') }],
      ['vues pas lues = 0', { 'src/ebay/dormantesGroupe.js': (t) => t.replace('if (v == null || o == null) return null;', 'if (o == null) return null;') }],
    ];
    const SOURCES = [
      ['écran : monnaie(c.frais ?? 0) remis', { espace: lire('src/ebay/EspaceEbay.jsx').replace(/\(Number\.isFinite\(c\.frais\) \? tr\('ebt\.argent\.frais', \{ frais: monnaie\(c\.frais\) \}\) : tr\('eav\.arg\.fraisInconnus'\)\)/, "tr('ebt.argent.frais', { frais: monnaie(c.frais ?? 0) })") }],
      ['étiquette inventée (achat chez eBay)', { feuilles: lire('src/ebay/ApresVenteFeuilles.jsx') + "\nconst x = () => appelerEbay('etiquette', { url: 'https://api.ebay.com/sell/logistics/v1_beta/shipping_quote' });" }],
      ['retrait sans confirmation', { feuilles: lire('src/ebay/ApresVenteFeuilles.jsx').replace(/const ok = await confirmer\(\{[^\n]*\n/, 'const ok = true;\n') }],
    ];
    let rouges = 0;
    for (const [nom, mut] of MUTATIONS) { const r = await verifier(mut); const ok = r.fautes.length > 0; rouges += ok ? 1 : 0; console.log((ok ? '🔴 ' : '⚠️  RESTE VERT : ') + 'mutation « ' + nom + ' »' + (ok ? ' — ' + r.fautes[0] : '')); }
    for (const [nom, srcs] of SOURCES) { const r = await verifier({}, srcs); const ok = r.fautes.length > 0; rouges += ok ? 1 : 0; console.log((ok ? '🔴 ' : '⚠️  RESTE VERT : ') + 'mutation « ' + nom + ' »' + (ok ? ' — ' + r.fautes[0] : '')); }
    const total = MUTATIONS.length + SOURCES.length;
    if (rouges !== total) { console.log(`\n❌ ${total - rouges} mutation(s) restée(s) verte(s)`); process.exit(1); }
    console.log(`\n✅ --prouve : ${total} mutations, toutes rouges`);
  }
  console.log(`\n✅ audit-ebay-apres-vente-11dec : ${oks.length} contrôles`);
})().catch((e) => { console.error(e); process.exit(1); });
