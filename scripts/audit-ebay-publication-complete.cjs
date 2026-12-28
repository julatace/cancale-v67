// ════════════════════════════════════════════════════════════════════════════
// AUDIT — eBay : PUBLICATION COMPLÈTE, LIVRAISON GÉRÉE, RETRAIT PAR LE SERVEUR
// (30 nov., lot `ebay-publication-complete`)
//   node scripts/audit-ebay-publication-complete.cjs [--mutation=NOM]
//
// Formes servies : celles de la DOCUMENTATION d'eBay (Taxonomy `getItemAspectsForCategory`,
// Trading `GetItem` / `EndFixedPriceItem`, erreurs Trading) — rien n'est mesuré sur son compte
// (aucune vraie réponse en base) ; ce qui reste à mesurer est listé dans
// docs/passation/2026-11-30-ebay-publication-complete.md. Données inventées, aucune ligne en base.
//
// A · caractéristiques de QUATRE catégories (baskets, t-shirt, livre, smartphone) : lues, rangées,
//     vérifiées AVANT l'envoi (obligatoire vide, hors liste fermée, trop long, une seule valeur),
//     jamais « hors liste » sur une liste coupée ; `pubinfo` lit par `lireAspects`.
// E · erreurs d'eBay traduites (doublon, colis, titre) sans casser les anciennes.
// L · livraison dite à la publication : l'acheteur paie, jamais « gratuite », aucun montant inventé ;
//     « Bordereau eBay » + son « Pourquoi ? ».
// R · vendue sur Vinted / Vestiaire ⇒ retirée d'eBay PAR LE SERVEUR : la VRAIE `retirerEbayServeur`,
//     faux eBay, fausse base ; puis la VRAIE `retirerDEbayServeur` d'api/email-inbound.js contre une
//     fausse base PostgREST (projections réelles) ; échecs notés avec leur raison ; rien sur « pas su ».
//
// --mutation=NOM réaffaiblit une règle dans une COPIE de l'arbre ; l'audit doit sortir ROUGE :
//   hors-liste (liste fermée ignorée) · coupee (« hors liste » sur une liste coupée) · gratuite
//   (la livraison dit « gratuit ») · identite (le N° sur deux fiches accepté) · preuve (vente
//   annulée prise pour une vente) · sku (SKU relu ignoré) · apres (date de mise en ligne ignorée) ·
//   eteint (réglage ignoré) · ordre (le retrait APRÈS la notification) · echec (échec non noté)
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');
let R = path.join(__dirname, '..');

const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTS = {
  'hors-liste': ['src/ebay/aspectsPublication.js', "const fermee = a.mode === 'SELECTION_ONLY' && a.complete === true", 'const fermee = false && a.complete === true'],
  coupee: ['src/ebay/aspectsPublication.js', "const fermee = a.mode === 'SELECTION_ONLY' && a.complete === true", "const fermee = a.mode === 'SELECTION_ONLY'"],
  gratuite: ['src/i18n/langues/fr/ebayPublication.js', '"ebpub.liv.geree": "L\'acheteur paie le port à eBay', '"ebpub.liv.geree": "Livraison gratuite : l\'acheteur ne paie pas le port à eBay'],
  identite: ['api/_lib/ebay-retrait-serveur.js', "if (porteurs !== 1) return { raison: 'numero-ambigu' };", ''],
  preuve: ['api/_lib/ebay-retrait-serveur.js', "if (classifyOrderStatus(String(txn.ti)) === 'cancelled') return { raison: 'vente-pas-prouvee' };", ''],
  sku: ['api/_lib/ebay-retrait-serveur.js', "if (!lu || lu !== f.numero) {", 'if (false) {'],
  apres: ['api/_lib/ebay-retrait-serveur.js', "if (!(debut < venteMs)) {", 'if (false) {'],
  eteint: ['api/_lib/ebay-retrait-serveur.js', "if (reglage !== 'true') return { eteint: true, faits: [], echecs: [] };", ''],
  ordre: ['api/email-inbound.js', "      await retirerDEbayServeur({ site: 'vinted', numeroLu, tx: data.transaction, uid: acc.uid || '', venteMs: Date.parse(now) });\n      await notifierDoubleVente(numeroLu, data.modele || data.article);\n",
    "      await notifierDoubleVente(numeroLu, data.modele || data.article);\n      await retirerDEbayServeur({ site: 'vinted', numeroLu, tx: data.transaction, uid: acc.uid || '', venteMs: Date.parse(now) });\n"],
  echec: ['api/_lib/ebay-retrait-serveur.js', 'async function noterEchecs(deps, echecs) {\n  if (!echecs.length) return null;', 'async function noterEchecs(deps, echecs) {\n  return null;'],
};
if (MUT) {
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ebpub-'));
  for (const d of ['api', 'src', 'scripts']) fs.cpSync(path.join(R, d), path.join(dest, d), { recursive: true, filter: (s) => !s.includes(path.sep + 'bancs' + path.sep + 'fx') });
  fs.copyFileSync(path.join(R, 'package.json'), path.join(dest, 'package.json'));
  try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  const f = path.join(dest, m[0]);
  const src = fs.readFileSync(f, 'utf8');
  if (!src.includes(m[1])) { console.log('mutation « ' + MUT + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, src.replace(m[1], m[2]));
  R = dest;
  console.log('⚠️  MUTATION « ' + MUT + ' » — cet audit DOIT sortir rouge.');
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const imp = (p) => import(pathToFileURL(path.join(R, p)).href);
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };

// ── Formes de `getItemAspectsForCategory` (documentation Taxonomy v1) ───────
const asp = (nom, { req = false, usage = 'OPTIONAL', mode = 'FREE_TEXT', card = 'SINGLE', max = 65, vals = [] } = {}) => ({
  localizedAspectName: nom,
  aspectConstraint: { aspectDataType: 'STRING', aspectMode: mode, aspectRequired: req, aspectUsage: usage, itemToAspectCardinality: card, aspectMaxLength: max, aspectEnabledForVariations: false },
  aspectValues: vals.map((v) => ({ localizedValue: v })),
});
const CATS = {
  baskets: { id: '15709', json: { aspects: [
    asp('Marque', { req: true, usage: 'RECOMMENDED', vals: ['Nike', 'adidas', 'New Balance', 'Asics'] }),
    asp('Pointure EU', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: ['40', '41', '42', '42,5', '43', '44'] }),
    asp('Type', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: ['Baskets', 'Chaussures de course'] }),
    asp('Couleur', { usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', card: 'MULTI', vals: ['Noir', 'Blanc', 'Bleu', 'Rouge'] }),
    asp('Modèle', { usage: 'RECOMMENDED' }),
    asp('Matière de la tige', { vals: ['Cuir', 'Daim', 'Toile'] }),
  ] } },
  tshirt: { id: '15687', json: { aspects: [
    asp('Taille', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: ['XS', 'S', 'M', 'L', 'XL'] }),
    asp('Marque', { req: true, usage: 'RECOMMENDED' }),
    asp('Couleur', { usage: 'RECOMMENDED', vals: ['Noir', 'Blanc'] }),
    asp('Style', { mode: 'SELECTION_ONLY', vals: ['Basique', 'Graphique'] }),
  ] } },
  livre: { id: '261186', json: { aspects: [
    asp('Titre du livre', { req: true, usage: 'RECOMMENDED', max: 65 }),
    asp('Langue', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: ['Français', 'Anglais', 'Espagnol'] }),
    asp('Auteur', { usage: 'RECOMMENDED', max: 30 }),
    asp('Format', { mode: 'SELECTION_ONLY', vals: ['Broché', 'Relié'] }),
  ] } },
  smartphone: { id: '9355', json: { aspects: [
    asp('Marque', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: Array.from({ length: 250 }, (_, i) => 'Marque ' + i).concat(['Apple']) }),   // liste coupée (> 200)
    asp('Modèle', { req: true, usage: 'RECOMMENDED' }),
    asp('Capacité de stockage', { req: true, usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', vals: ['64 Go', '128 Go', '256 Go'] }),
    asp('Opérateur', { usage: 'RECOMMENDED', mode: 'SELECTION_ONLY', card: 'MULTI', vals: ['Désimlocké', 'Orange', 'SFR'] }),
  ] } },
};

(async () => {
  // ═══ A · CARACTÉRISTIQUES ════════════════════════════════════════════════
  let P = null, AP = null;
  try { P = await imp('api/_lib/ebay-parametres.js'); AP = await imp('src/ebay/aspectsPublication.js'); } catch (e) { dit(false, 'A0 modules chargés', String(e.message || e).slice(0, 120)); }
  if (P && AP) {
    const L = Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, P.lireAspects(c.json)]));
    const b = L.baskets;
    dit(b.length === 6 && b[0].requis && b[0].recommande === false && b[3].recommande === true && b[3].multi === true && b[1].mode === 'SELECTION_ONLY' && b[1].complete === true,
      'A1 baskets : obligatoires, conseillées, MULTI, liste fermée entière lues');
    dit(L.smartphone[0].complete === false && L.smartphone[0].valeurs.length === 200, 'A2 smartphone : liste de 251 marques coupée à 200 ⇒ « pas entière »');
    for (const [k, c] of Object.entries(CATS)) {
      const g = AP.groupesAspects(L[k]);
      const nReq = c.json.aspects.filter((a) => a.aspectConstraint.aspectRequired).length;
      const nRec = c.json.aspects.filter((a) => !a.aspectConstraint.aspectRequired && a.aspectConstraint.aspectUsage === 'RECOMMENDED').length;
      dit(g.requis.length === nReq && g.recommandes.length === nRec && g.requis.length + g.recommandes.length + g.autres.length === c.json.aspects.length, `A3 ${k} (${c.id}) : ${nReq} obligatoires, ${nRec} conseillées, le reste`);
    }
    const v = AP.validerAspects;
    const pb1 = v(L.baskets, { Marque: 'Nike', 'Pointure EU': '42.5', Type: 'Baskets', Couleur: ['Noir', 'Blanc'] });
    dit(pb1.length === 1 && pb1[0].cle === 'horsListe' && pb1[0].nom === 'Pointure EU', 'A4 baskets : « 42.5 » hors de la liste fermée d\'eBay ⇒ dit avant l\'envoi', JSON.stringify(pb1));
    const pb2 = v(L.baskets, { Marque: 'Nike', 'Pointure EU': '42,5', Type: 'baskets', Couleur: ['Noir', 'Blanc'] });
    dit(pb2.length === 1 && pb2[0].cle === 'horsListe' && pb2[0].proche === 'Baskets', 'A5 « baskets » : la valeur d\'eBay « Baskets » PROPOSÉE (jamais posée seule)', JSON.stringify(pb2));
    dit(v(L.baskets, { Marque: 'Nike', 'Pointure EU': '42,5', Type: 'Baskets', Couleur: ['Noir', 'Blanc'] }).length === 0, 'A6 baskets complète ⇒ rien à dire (deux couleurs : MULTI permis)');
    const pb3 = v(L.tshirt, { Marque: 'Uniqlo', Couleur: ['Noir', 'Blanc'] });
    dit(pb3.some((x) => x.cle === 'manque' && x.nom === 'Taille') && pb3.some((x) => x.cle === 'uneSeule' && x.nom === 'Couleur'), 't-shirt : « Taille » manque, deux couleurs là où eBay en prend UNE'.replace(/^/, 'A7 '), JSON.stringify(pb3));
    const pb4 = v(L.livre, { 'Titre du livre': 'Le Petit Prince', Langue: 'Français', Auteur: 'Antoine Marie Jean-Baptiste Roger de Saint-Exupéry' });
    dit(pb4.length === 1 && pb4[0].cle === 'tropLong' && pb4[0].max === 30, 'A8 livre : auteur > 30 caractères (borne d\'eBay) ⇒ dit', JSON.stringify(pb4));
    const pb5 = v(L.smartphone, { Marque: 'Fairphone', Modèle: '5', 'Capacité de stockage': '256 Go', Opérateur: ['Désimlocké', 'Orange'] });
    dit(pb5.length === 0, 'A9 smartphone : « Fairphone » sur une liste COUPÉE ⇒ jamais « hors liste » (eBay jugera à blanc)', JSON.stringify(pb5));
    const pb6 = v(L.smartphone, { Marque: 'Apple', Modèle: '', 'Capacité de stockage': '512 Go' });
    dit(pb6.some((x) => x.cle === 'manque' && x.nom === 'Modèle') && pb6.some((x) => x.cle === 'horsListe' && x.nom === 'Capacité de stockage'), 'A10 smartphone : modèle vide, « 512 Go » hors liste', JSON.stringify(pb6));
    const ancien = [{ nom: 'Pointure', requis: true, mode: 'FREE_TEXT', valeurs: [] }, { nom: 'Style', requis: false, mode: 'SELECTION_ONLY', valeurs: ['A'] }];
    dit(v(ancien, { Pointure: '44', Style: 'Z' }).length === 0, 'A11 brouillon rouvert sans listes (forme d\'avant) : rien supposé');
    const ph = AP.phraseAspect(pb2[0]);
    dit(ph && ph.cle === 'ebpub.asp.horsListeProche' && ph.vars.proche === 'Baskets', 'A12 la phrase nomme la caractéristique et la valeur d\'eBay');
  }
  const ROUTE = lire('api/ebay.js');
  const pub = (ROUTE.split('async function handlePubInfo')[1] || '').split('async function handleSync')[0].replace(/\/\/.*$/gm, '');
  dit(/const attributs = lireAspects\(/.test(pub), 'A13 `pubinfo` lit les caractéristiques par LA lecture partagée (`lireAspects`)');
  const EB = lire('src/ecrans/Ebay.jsx');
  // (28 déc., v18-ebay2) les obligatoires manquants nommés ENSEMBLE (`controleAspects`) passent avant : la même porte, plus large.
  dit(/const buildItem = \(\) => \{[\s\S]{0,200}validerAspects|problemesAspects\(\);[\s\S]{0,500}if \(pb\.length\)/.test(EB) && /const problemesAspects = \(\) => \(cat \? validerAspects\(/.test(EB), 'A14 « Vérifier » et « Publier » passent par la validation (`buildItem`) : rien ne part sur un problème');
  dit(/data-ebay-aspect="conseille"/.test(EB) && /groupesAspects\(cat\.attributs\)\.autres/.test(EB), 'A15 le formulaire montre obligatoires ET conseillées ; le reste sous « Plus »');

  // ═══ E · ERREURS D'eBAY ══════════════════════════════════════════════════
  try {
    const { traduireErreur } = await imp('src/ebay/parametres.js');
    dit(traduireErreur({ erreurs: [{ code: 21919067, message: 'x' }] }).cle === 'doublon', 'E1 code 21919067 (annonce en double) ⇒ « doublon »');
    dit(traduireErreur({ error: 'Item.ShippingPackageDetails.WeightMajor is invalid.' }).cle === 'colis', 'E2 « ShippingPackageDetails » ⇒ « colis » (le geste : corriger ou éteindre le colis)');
    dit(traduireErreur({ error: 'The title is too long.' }).cle === 'titre', 'E3 titre refusé ⇒ « titre »');
    dit(traduireErreur({ erreurs: [{ code: 21919303, message: 'Item specific Marque is missing', params: ['Marque'] }] }).cle === 'caracteristique' && traduireErreur({ erreurs: [{ code: 931, message: '' }] }).cle === 'jeton', 'E4 les anciennes traductions tiennent (caractéristique, jeton)');
  } catch (e) { dit(false, 'E0 traduireErreur', String(e.message || e).slice(0, 120)); }

  // ═══ L · LIVRAISON (§2.8) ════════════════════════════════════════════════
  try {
    const { livraisonPublication } = await imp('api/_lib/ebay-livraison.js');
    const fr = (await imp('src/i18n/langues/fr/ebayPublication.js')).default;
    const l1 = livraisonPublication({ colis: { poids: 1200, longueur: 35, largeur: 24, hauteur: 13 } });
    const t1 = fr[l1.cle].replace(/\{(\w+)\}/g, (_, k) => l1.vars[k]);
    dit(l1.cle === 'ebpub.liv.geree' && /1200 g, 35 × 24 × 13 cm/.test(t1) && /acheteur paie le port/.test(t1) && !/gratuit/i.test(t1) && !/\d+[,.]\d{2}\s*€/.test(t1), 'L1 colis réglé : l\'acheteur paie, d\'après le colis ; ni « gratuit » ni montant inventé', t1);
    const l2 = livraisonPublication({ colis: null });
    dit(l2.cle === 'ebpub.liv.gereeSansColis' && !/gratuit/i.test(fr[l2.cle]), 'L2 colis éteint : le colis réglé chez eBay, jamais « gratuit »');
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
      const d = (await imp(`src/i18n/langues/${lg}/ebayPublication.js`)).default;
      dit(!/(gratuit|free|gratis|kostenlos)/i.test(d['ebpub.liv.geree'] + d['ebpub.liv.gereeSansColis']), `L3 ${lg} : la ligne de livraison ne dit jamais « gratuit »`);
    }
    dit(/L'acheteur paie le port à eBay ; eBay te donne le bordereau prépayé ; VRM te l'imprime\./.test(fr['ebpub.liv.pourquoi']) && /L'acheteur paie le port à eBay ; eBay te donne le bordereau prépayé ; VRM te l'imprime\./.test(fr['ebpub.bordereau.pourquoi']), 'L4 « Pourquoi ? » : la phrase de Julien, mot pour mot');
    const vv = (await imp('src/i18n/langues/fr/ventesVerre.js')).default;
    dit(vv['vn.g.lien.etiquette-ebay'] === 'Bordereau eBay', 'L5 le geste s\'appelle « Bordereau eBay »');
    const V = lire('src/natif/ecrans/Ventes.jsx');
    dit(/G\.lien\.sorte === 'etiquette-ebay' \? <Groupe nu attrs=\{\{ 'data-vn-bordereau-ebay': r\.cle \}\}><Pourquoi>\{tr\('ebpub\.bordereau\.pourquoi'\)\}/.test(V), 'L6 la vente eBay montre son « Pourquoi ? » à côté du bordereau');
    dit(/livraisonPublication\(\{ ebayGere: true, colis:/.test(EB) && /livraisonPublication\(\{ ebayGere: b\.ebayGere !== false/.test(EB) && /sousTitre=\{colisTexte/.test(fs.readFileSync(path.join(R, 'src/ebay/RecapPublierEbay.jsx'), 'utf8')), 'L7 la livraison se dit dans le formulaire ET dans le récapitulatif « Publier » (11 déc. : le récap remplace la confirmation)');
    const fd = await imp('api/_lib/fetch-delai.js');
    dit(fd.estAchatEtiquette('https://api.ebay.com/sell/logistics/v1_beta/shipping_quote') && fd.estAchatEtiquette('https://api.ebay.com/sell/logistics/v1_beta/shipment/create_from_shipping_quote'), 'L8 aucun achat d\'étiquette : l\'API Logistics reste refusée (K14 gelé)');
  } catch (e) { dit(false, 'L0 livraison', String(e.message || e).slice(0, 160)); }

  // ═══ R · RETRAIT PAR LE SERVEUR ══════════════════════════════════════════
  let RS = null;
  try { RS = await imp('api/_lib/ebay-retrait-serveur.js'); } catch (e) { dit(false, 'R0 api/_lib/ebay-retrait-serveur.js chargé', String(e.message || e).slice(0, 120)); }
  const VENTE = Date.parse('2026-11-30T09:00:00Z');
  const fauxEbay = (o = {}) => {
    const appels = [];
    const items = o.items || {};
    return { appels, client: () => ({ async trading(appel, inner) {
      appels.push({ appel, inner });
      const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1];
      if (appel === 'GetItem') {
        if (o.getKo) return { status: 0, ok: false, ack: '', xml: '' };
        const it = items[id]; if (!it) return { status: 200, ok: false, ack: 'Failure', xml: '<Ack>Failure</Ack>', err: 'not found' };
        return { status: 200, ok: true, ack: 'Success', xml: `<GetItemResponse><Ack>Success</Ack><Item><ItemID>${id}</ItemID><SKU>${it.sku}</SKU><ListingDetails><StartTime>${it.debut}</StartTime></ListingDetails><SellingStatus><ListingStatus>${it.statut || 'Active'}</ListingStatus></SellingStatus></Item></GetItemResponse>` };
      }
      if (appel === 'EndFixedPriceItem') {
        if (o.endKo === 'reseau') return { status: 0, ok: false, ack: '', xml: '' };
        if (o.endKo === 'refus') return { status: 200, ok: false, ack: 'Failure', xml: '<Ack>Failure</Ack>', err: 'L\'annonce a des enchères.' };
        return { status: 200, ok: true, ack: 'Success', xml: '<Ack>Success</Ack><EndTime>2026-11-30T09:05:00.000Z</EndTime>' };
      }
      return { status: 200, ok: false, ack: 'Failure', xml: '' };
    } }) };
  };
  const base = () => { const b = new Map(); return { b, async modifierDonnee(id, owner, fn) { const cur = b.has(id) ? JSON.parse(JSON.stringify(b.get(id))) : null; const n = fn(cur); if (n === undefined) return null; b.set(id, n); return true; } }; };
  const deps = (o = {}) => {
    const eb = fauxEbay(o); const bs = base();
    if (o.listes) for (const [k, v] of Object.entries(o.listes)) bs.b.set(k, v);
    return { eb, bs, d: { owner: '11111111-2222-3333-4444-555555555555', lireReglageVendeur: async () => (o.reglage === undefined ? 'true' : o.reglage === 'pas-su' ? undefined : o.reglage),
      lireComptes: async () => ({ comptes: [] }), comptesActifs: () => [{ principal: true, cle: '', suffixe: '' }], marcheDuCompte: () => ({ siteId: 71, marketplace: 'EBAY_FR', devise: 'EUR', domaine: 'www.ebay.fr' }),
      accessToken: async () => (o.jetonKo ? { ok: false, reason: 'not-connected' } : { ok: true, token: 'jeton-banc' }), client: eb.client, modifierDonnee: bs.modifierDonnee, maintenant: VENTE + 60000 } };
  };
  if (RS) {
    // L'identité d'une vente Vinted : 50 paires identiques (même titre), N° 1 à 50 ; la vente porte l'item_id de la N°37.
    const fiches = {}; for (let i = 1; i <= 50; i++) fiches[String(7000000000 + i)] = { numero: String(i), title: 'Nike Air Force 1 blanche 42' };
    const nv = RS.numeroVenteVinted;
    dit(nv({ txn: { it: '7000000037', ti: 'Le paiement a été validé' }, fiches, numeroLu: '37' }).numero === '37', 'R1 50 paires au même titre : la transaction désigne la N°37, et elle seule');
    dit(nv({ txn: { it: '7000000037', ti: 'Remboursement effectué' }, fiches }).raison === 'vente-pas-prouvee' && nv({ txn: { it: '7000000037', ti: 'Commande annulée' }, fiches }).raison === 'vente-pas-prouvee', 'R2 remboursée / annulée ⇒ PAS une vente : rien');
    dit(nv({ txn: { it: '7000000037', ti: '' }, fiches }).raison === 'vente-pas-prouvee' && nv({ txn: null, fiches }).raison === 'vente-pas-prouvee', 'R3 conversation (état vide) ou transaction pas captée ⇒ pas prouvée');
    const f2 = { ...fiches, 8000000001: { numero: '37', title: 'Autre paire' } };
    dit(nv({ txn: { it: '7000000037', ti: 'Le paiement a été validé' }, fiches: f2 }).raison === 'numero-ambigu', 'R4 N°37 sur DEUX fiches ⇒ rien (le seul risque irréversible)');
    dit(nv({ txn: { it: '7000000037', ti: 'Le paiement a été validé' }, fiches, numeroLu: '36' }).raison === 'numero-different', 'R5 le N° du titre (36) ≠ celui de l\'identité (37) ⇒ rien (jamais par titre)');

    const map = (o) => new Map(Object.entries(o));
    const L37 = { '37': [{ itemId: '146000000037', titre: 'Nike Air Force 1 blanche 42', ligne: 'ebay_listings' }] };
    const items37 = { 146000000037: { sku: 'VRM-37', debut: '2026-11-20T10:00:00.000Z' } };
    const listes = { ebay_listings: { items: [{ itemId: '146000000036', sku: 'VRM-36' }, { itemId: '146000000037', sku: 'VRM-37' }] } };
    // R6 — le cas nominal
    let x = deps({ items: items37, listes });
    let r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ou: 'Vinted', ebay: map(L37), mk: null });
    const end = x.eb.appels.filter((a) => a.appel === 'EndFixedPriceItem');
    dit(end.length === 1 && /<ItemID>146000000037<\/ItemID>/.test(end[0].inner) && /NotAvailable/.test(end[0].inner), 'R6 allumé, vente prouvée, UNE annonce VRM-37 ⇒ EndFixedPriceItem sur 146000000037 seulement');
    const j = x.bs.b.get('ebay_retraits_auto');
    dit(j && j.items[0].sku === 'VRM-37' && j.items[0].par === 'serveur' && j.items[0].ou === 'Vinted' && r.faits.length === 1, 'R7 journal « retirée d\'eBay ✓ » écrit (par: serveur), relu par l\'app et la notification');
    dit(x.bs.b.get('ebay_listings').items.map((a) => a.itemId).join() === '146000000036', 'R8 l\'annonce sort de la liste rangée ; la N°36 reste');
    // R9 — éteint, pas su
    x = deps({ items: items37, reglage: 'false' }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(r.eteint === true && x.eb.appels.length === 0, 'R9 réglage éteint (défaut) ⇒ aucun appel à eBay');
    x = deps({ items: items37, reglage: 'pas-su' }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(x.eb.appels.length === 0 && !x.bs.b.size, 'R10 réglage illisible ⇒ rien, rien noté (pas su ≠ oui)');
    // R11 — deux annonces au même N°
    x = deps({ items: items37 }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map({ '37': [...L37['37'], { itemId: '146000000099', titre: '', ligne: 'ebay_listings' }] }), mk: null });
    dit(x.eb.appels.length === 0 && (x.bs.b.get('ebay_retraits_echecs') || { items: [] }).items.some((e) => e.raison === 'plusieurs-annonces'), 'R11 deux annonces eBay au N°37 ⇒ rien retiré, « à vérifier » noté');
    // R12 — SKU changé chez eBay
    x = deps({ items: { 146000000037: { sku: 'VRM-12', debut: '2026-11-20T10:00:00.000Z' } } }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(!x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem') && r.echecs.some((e) => e.raison === 'sku-change'), 'R12 GetItem relit VRM-12 ⇒ rien retiré (sku-change noté)');
    // R13 — annonce publiée après la vente
    x = deps({ items: { 146000000037: { sku: 'VRM-37', debut: '2026-11-30T09:30:00.000Z' } } }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(!x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem') && r.echecs.some((e) => e.raison === 'ebay-apres-vente'), 'R13 annonce eBay mise en ligne APRÈS la vente (paire revenue) ⇒ rien retiré');
    // R14 — déjà terminée
    x = deps({ items: { 146000000037: { sku: 'VRM-37', debut: '2026-11-20T10:00:00.000Z', statut: 'Completed' } } }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(!x.eb.appels.some((a) => a.appel === 'EndFixedPriceItem') && !r.echecs.length && !r.faits.length, 'R14 déjà terminée (2ᵉ e-mail de la même vente) ⇒ rien, aucun échec inventé');
    // R15 — eBay muet / refus / jeton
    x = deps({ items: items37, endKo: 'reseau' }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(!x.bs.b.get('ebay_retraits_auto') && (x.bs.b.get('ebay_retraits_echecs') || { items: [] }).items.some((e) => e.raison === 'incertain'), 'R15 eBay muet au retrait ⇒ « je ne sais pas », jamais « retirée ✓ »');
    x = deps({ items: items37, endKo: 'refus' }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    const er = (x.bs.b.get('ebay_retraits_echecs') || { items: [] }).items.find((e) => e.raison === 'refus');
    dit(er && /enchères/.test(er.message) && !x.bs.b.get('ebay_retraits_auto'), 'R16 eBay refuse ⇒ échec noté AVEC le message d\'eBay');
    x = deps({ items: items37, jetonKo: true }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit(x.eb.appels.length === 0 && r.echecs.some((e) => e.raison === 'jeton'), 'R17 eBay déconnecté ⇒ échec « Reconnecte eBay »');
    const ev = RS.echecVisible({ numero: '37', raison: 'jeton' });
    const fr = (await imp('src/i18n/langues/fr/ebayPublication.js')).default;
    dit(fr[ev.cle] && fr[ev.geste] && RS.RAISONS_RETRAIT.every((k) => fr['ebpub.retrait.' + k] && fr['ebpub.retrait.' + k + '.geste']), 'R18 chaque raison a sa phrase ET son geste');
    // R19 — identité pas prouvée mais une annonce porte le N° : dit, rien retiré
    x = deps({ items: items37 }); r = await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null, raisonAvant: 'vente-pas-prouvee' });
    dit(x.eb.appels.length === 0 && r.echecs.some((e) => e.raison === 'vente-pas-prouvee'), 'R19 vente pas prouvée ⇒ aucun appel, la raison dite');
    // R20 — un échec n'est noté qu'une fois
    x = deps({ items: items37, jetonKo: true });
    await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    await RS.retirerEbayServeur(x.d, { numeros: ['37'], venteMs: VENTE, ebay: map(L37), mk: null });
    dit((x.bs.b.get('ebay_retraits_echecs') || { items: [] }).items.length === 1, 'R20 le même échec (N°, annonce, raison) une seule fois');
  }

  // ═══ R· la VRAIE route d'e-mail, contre une fausse base PostgREST ════════
  await routeEmail();

  // ═══ V · ce que l'app montre ═════════════════════════════════════════════
  dit(/data-ebay-retrait-fait=\{x\.par === 'serveur' \? 'serveur' : 'app'\}/.test(EB) && /data-ebay-retrait-echec=\{x\.raison\}/.test(EB) && /\{retraitsVisibles\}/.test(EB), 'V1 eBay → Annonces : « retirée d\'eBay ✓ » et chaque échec avec son geste');
  const IN = lire('api/email-inbound.js').replace(/\/\/.*$/gm, '');
  const ordre = (a) => { const i = IN.indexOf(a); return i; };
  const i1 = ordre("await retirerDEbayServeur({ site: 'vinted', numeroLu, tx: data.transaction"), i2 = ordre("await notifierDoubleVente(numeroLu, data.modele || data.article");   // (18 déc.) + l'identité de la vente (tx, compte, clé)
  // (2 déc., vente-email-marque ; reporté le 11 déc.) le N° des suites peut être `numeroSuites` (N° de l'e-mail ET de la marque,
  // concordants) : même ordre exigé.
  const pos = (re) => { const m = re.exec(IN); return m ? m.index : -1; };
  const i3 = pos(/await retirerDEbayServeur\(\{ site: 'vinted', numeroLu: (?:data\.numero|numeroSuites)\b/), i4 = pos(/await notifierDoubleVente\((?:data\.numero|numeroSuites), data\.designation[,)]/);
  dit(i1 > 0 && i2 > i1 && i3 > 0 && i4 > i3 && /retirerDEbayServeur\(\{ site: 'vestiaire', numeroLu: nVc/.test(IN), 'V2 bordereau, « vendu » Vinted et vente Vestiaire : le retrait AVANT la notification (elle dit « retirée d\'eBay »)');

  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-publication-complete : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });

// La VRAIE `retirerDEbayServeur` (api/email-inbound.js) : ses lectures partent vers une fausse base
// PostgREST (les projections réelles : `data->`, `meta->>`, filtres `id=eq.` / `id=like.`, owner) ;
// eBay (jeton, Trading) et l'écriture comparer-et-échanger sont remplacés par `deps`.
async function routeEmail() {
  const OWNER = '11111111-2222-3333-4444-555555555555';
  process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
  process.env.SUPABASE_URL = 'https://banc.supabase.co';
  const lignes = new Map();
  const poser = (id, data, meta) => lignes.set(id, { data, meta: meta || {} });
  const fiches = {}; for (let i = 1; i <= 50; i++) fiches[String(7000000000 + i)] = { numero: String(i), title: 'Nike Air Force 1 blanche 42', numberedAt: '2026-11-01T10:00:00Z' };
  poser('main', { vrm_numerotation: null, vinted_annonce_numeros: fiches, vrm_ebay_liens: {}, vrm_lbc_liens: {}, vrm_annonces_retirees: {}, vrm_ebay_retrait_auto: 'true' });
  poser('ebay_comptes', { comptes: [] });
  poser('ebay_listings', { items: [{ itemId: '146000000036', sku: 'VRM-36', title: 'Nike Air Force 1 blanche 42', depuis: '2026-11-20T10:00:00Z' }, { itemId: '146000000037', sku: 'VRM-37', title: 'Nike Air Force 1 blanche 42', depuis: '2026-11-20T10:00:00Z' }] });
  poser('harvest_555_txn_9000037', {}, { item_id: '7000000037', status_title: 'Le paiement a été validé' });
  poser('harvest_555_txn_9000099', {}, { item_id: '7000000037', status_title: 'Remboursement effectué' });
  const val = (row, expr) => {
    const col = expr.startsWith('meta') ? row.meta : row.data;
    const ks = expr.replace(/^(data|meta)/, '').split(/->>?/).filter(Boolean);
    let v = col; for (const k of ks) v = v && typeof v === 'object' ? v[k] : undefined;
    if (expr.includes('->>') && v != null && typeof v === 'object') v = JSON.stringify(v);
    return v === undefined ? null : v;
  };
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (!/\/rest\/v1\/app_data/.test(u.pathname)) return new Response('{}', { status: 404 });
    const q = u.searchParams;
    if (q.get('select') === 'owner' && q.get('limit') === '1') return new Response('[{"owner":"x"}]', { status: 200 });
    if (q.get('owner') && q.get('owner') !== 'eq.' + OWNER) return new Response('[]', { status: 200 });
    const idf = q.get('id') || '';
    const ids = [...lignes.keys()].filter((id) => idf.startsWith('eq.') ? id === idf.slice(3) : idf.startsWith('like.') ? new RegExp('^' + idf.slice(5).replace(/[.*+?^${}()|[\]\\]/g, (c) => (c === '*' ? '.*' : '\\' + c)).replace(/%/g, '.*') + '$').test(id) : true);
    const sel = (q.get('select') || 'id').split(',');
    const out = ids.map((id) => { const row = lignes.get(id); const o = {}; for (const s of sel) { const [al, ex] = s.includes(':') ? s.split(':') : [s, s]; o[al] = ex === 'id' ? id : val(row, ex); } return o; });
    // `data->>vrm_ebay_retrait_auto` (lireReglageVendeur) : v
    return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  let M = null;
  try { M = await imp('api/email-inbound.js'); } catch (e) { dit(false, 'R21 api/email-inbound.js chargé', String(e.message || e).slice(0, 160)); return; }
  const { contexteVendeur } = await imp('api/_lib/owner.js');
  if (typeof M.retirerDEbayServeur !== 'function') { dit(false, 'R21 `retirerDEbayServeur` exportée par la route d\'e-mail'); return; }
  const essai = async (v, eo = {}) => {
    const appels = [], ecrit = new Map();
    const deps = {
      accessToken: async () => ({ ok: true, token: 'jeton-banc' }),
      client: () => ({ async trading(appel, inner) { appels.push({ appel, inner });
        const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1];
        if (appel === 'GetItem') return { status: 200, ok: true, ack: 'Success', xml: `<Item><ItemID>${id}</ItemID><SKU>VRM-${String(id).slice(-2)}</SKU><ListingDetails><StartTime>2026-11-20T10:00:00.000Z</StartTime></ListingDetails><SellingStatus><ListingStatus>Active</ListingStatus></SellingStatus></Item>` };
        return eo.endKo ? { status: 0, ok: false, ack: '', xml: '' } : { status: 200, ok: true, ack: 'Success', xml: '<Ack>Success</Ack>' }; } }),
      modifierDonnee: async (id, owner, fn) => { const n = fn(ecrit.has(id) ? ecrit.get(id) : null); if (n !== undefined) ecrit.set(id, n); return true; },
    };
    const r = await contexteVendeur.run({ owner: OWNER }, () => M.retirerDEbayServeur(v, deps));
    return { r, appels, ecrit };
  };
  let e = await essai({ site: 'vinted', numeroLu: '37', tx: '9000037', uid: '555', venteMs: Date.parse('2026-11-30T09:00:00Z') });
  const fin = e.appels.filter((a) => a.appel === 'EndFixedPriceItem');
  dit(fin.length === 1 && /146000000037/.test(fin[0].inner) && e.ecrit.get('ebay_retraits_auto') && e.ecrit.get('ebay_retraits_auto').items[0].par === 'serveur', 'R21 route d\'e-mail : bordereau de la tx 9000037 ⇒ base relue (fiches, annonces eBay, transaction, réglage) ⇒ VRM-37 retirée, la N°36 jamais touchée', JSON.stringify(e.appels.map((a) => a.appel)));
  e = await essai({ site: 'vinted', numeroLu: '37', tx: '9000099', uid: '555', venteMs: Date.parse('2026-11-30T09:00:00Z') });
  dit(!e.appels.length && e.ecrit.get('ebay_retraits_echecs') && e.ecrit.get('ebay_retraits_echecs').items[0].raison === 'vente-pas-prouvee', 'R22 route d\'e-mail : transaction remboursée ⇒ aucun appel à eBay, la raison notée');
  lignes.get('main').data.vrm_ebay_retrait_auto = 'false';
  e = await essai({ site: 'vinted', numeroLu: '37', tx: '9000037', uid: '555', venteMs: Date.parse('2026-11-30T09:00:00Z') });
  // (4 déc., R7) La vente est notée au registre des ventes du serveur (lu par E4) même réglage éteint ; rien d'autre.
  dit(!e.appels.length && [...e.ecrit.keys()].every((k) => k === 'ebay_tokens_ventes_serveur'), 'R23 route d\'e-mail : réglage éteint chez lui ⇒ rien (seule la vente notée pour E4)', JSON.stringify([...e.ecrit.keys()]));
  const vs = e.ecrit.get('ebay_tokens_ventes_serveur');
  dit(!!vs && Array.isArray(vs.items) && vs.items.length === 1 && vs.items[0].n === '37', 'R26 route d\'e-mail : la vente Vinted prouvée (tx 9000037 ⇒ N°37) notée au registre que la remise en vente auto relit', JSON.stringify(vs));
  e = await essai({ site: 'vinted', numeroLu: '37', tx: '9000099', uid: '555', venteMs: Date.parse('2026-11-30T09:00:00Z') });
  const vs2 = e.ecrit.get('ebay_tokens_ventes_serveur');
  dit(!!vs2 && vs2.items.length === 1 && vs2.items[0].n === '', 'R27 route d\'e-mail : vente au N° pas prouvé ⇒ notée SANS N° (la remise en vente auto attend)', JSON.stringify(vs2));
  lignes.get('main').data.vrm_ebay_retrait_auto = 'true';
  e = await essai({ site: 'vestiaire', numeroLu: '37', venteMs: Date.parse('2026-11-30T09:00:00Z') });
  dit(e.appels.some((a) => a.appel === 'EndFixedPriceItem') && e.ecrit.get('ebay_retraits_auto').items[0].ou === 'Vestiaire', 'R24 route d\'e-mail : vente Vestiaire (N° par identité) ⇒ retirée d\'eBay, « vendue sur Vestiaire »');
  e = await essai({ site: 'vinted', numeroLu: '37', tx: '9000037', uid: '555', venteMs: Date.parse('2026-11-30T09:00:00Z') }, { endKo: true });
  dit(!e.ecrit.get('ebay_retraits_auto') && (e.ecrit.get('ebay_retraits_echecs') || { items: [{}] }).items[0].raison === 'incertain', 'R25 route d\'e-mail : eBay muet ⇒ échec « incertain » visible, jamais « retirée »');
}
