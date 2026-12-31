#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA FACTURE DANS LA LANGUE DE L'ACHETEUR, ET SON DESSIN (1er déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « tu ne dois pas me demander si elle est en anglais : regarde la localisation
// de l'acheteur et traduis la facture selon la destination » ; « le design doit être
// beaucoup plus beau ». EXÉCUTE les vraies règles (aucune donnée réelle : vendeur,
// acheteurs, adresses et SIRET inventés) :
//   L  la langue choisie (src/facturePro/langues.js `langueFacture`, `paysAdresse`) :
//      cinq destinations inventées + une inconnue ; l'adresse d'abord, puis le pays
//      Vinted, puis la langue du vendeur (« pas su », jamais deviné) ; la preuve porte
//      le pays (rattachement.js) ;
//   C  l'instantané dans les 5 langues : le français mot pour mot, la traduction figée,
//      les 14 mentions, toujours en euros ; une facture française sans détail est
//      OCTET POUR OCTET celle d'avant ;
//   P  le PDF de chaque langue : texte décompressé et LU (titre, en-têtes, mention
//      traduite, accents, €), et le dessin relevé (pdf-lib instrumenté) : rien hors des
//      marges, aucun texte sur un autre — facture, avoir, trois régimes de TVA ;
//   E  l'e-mail : objet et message par défaut dans la langue de l'acheteur puis en
//      français ; un message écrit par le vendeur reste le sien ;
//   B  le branchement : plus de case « Facture en anglais », la puce, la langue et le
//      détail partent à la route.
// La route elle-même (langue par la destination, sans choix) : audit-facture-pro.cjs T4-T7.
'use strict';
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const racine = path.resolve(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

// Le texte d'un PDF de pdf-lib : flux décompressés, chaînes hexadécimales WinAnsi.
const WIN = { 0x80: '€', 0x92: "'", 0x96: '–', 0x97: '—', 0x84: '„', 0x93: '“', 0x94: '”' };
async function textePdf(octets) {
  const PL = require(path.join(racine, 'node_modules/pdf-lib'));
  const doc = await PL.PDFDocument.load(octets);
  let t = '';
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!obj || !obj.contents) continue;
    let b = Buffer.from(obj.contents);
    try { b = zlib.inflateSync(b); } catch (_) {}
    const s = b.toString('latin1');
    for (const m of s.matchAll(/<([0-9A-Fa-f]*)>\s*Tj/g)) t += [...Buffer.from(m[1], 'hex')].map((x) => WIN[x] || String.fromCharCode(x)).join('') + '\n';
  }
  return t;
}

(async () => {
  const L = await import(path.join(racine, 'src/facturePro/langues.js'));
  const regle = await import(path.join(racine, 'src/facturePro/regle.js'));
  const R = await import(path.join(racine, 'src/facturePro/rattachement.js'));
  const { pdfFacture } = await import(path.join(racine, 'src/facturePro/pdf.js'));
  const PL = await import('pdf-lib');

  // ══ L : LA LANGUE CHOISIE PAR LA DESTINATION ═══════════════════════════════
  console.log('— L · la langue choisie');
  const cinq = [
    ['Espagne (code ISO + nom)', 'Calle Inventada, 3, Madrid, 28001, ES, España', 'es', 'ES'],
    ['Italie (nom seul)', 'Via Inventata, 3, Roma, 00100, Italia', 'it', 'IT'],
    ['Autriche', 'Hauptstraße, 5, Wien, 1010, AT, Österreich', 'de', 'AT'],
    ['France', 'rue Inventée, 12, Paris, 75011, FR, France', 'fr', 'FR'],
    ['Pays-Bas ⇒ anglais', 'Prinsengracht, 263, Amsterdam, 1016 GV, NL, Nederland', 'en', 'NL'],
  ];
  for (const [nom, adr, attendu, pays] of cinq) {
    const p = L.paysAdresse(adr);
    const r = L.langueFacture({ pays: p, paysVinted: '', langueVendeur: 'fr' });
    dit(p === pays && r.langue === attendu && r.source === 'adresse', `L1 ${nom} : pays ${pays}, facture « ${attendu} »`, JSON.stringify({ p, r }));
  }
  const inc = L.langueFacture({ pays: L.paysAdresse('adresse sans pays, 12, Ville, 1234, Atlantide'), paysVinted: '', langueVendeur: 'fr' });
  dit(inc.langue === 'fr' && inc.source === 'vendeur' && inc.pays === '', 'L2 destination inconnue ⇒ la langue du vendeur, dite « pas su » (source vendeur, aucun pays)', JSON.stringify(inc));
  const incEn = L.langueFacture({ pays: '', paysVinted: '', langueVendeur: 'it' });
  dit(incEn.langue === 'it' && incEn.source === 'vendeur', 'L3 … un vendeur qui utilise VRM en italien ⇒ italien', JSON.stringify(incEn));
  const parVinted = L.langueFacture({ pays: '', paysVinted: 'DE', langueVendeur: 'fr' });
  dit(parVinted.langue === 'de' && parVinted.source === 'vinted', 'L4 sans pays dans l’adresse : le pays de l’acheteur sur Vinted (transaction de CE n°)', JSON.stringify(parVinted));
  dit(L.langueFacture({ pays: 'IT', paysVinted: 'DE' }).langue === 'it', 'L5 l’adresse de livraison passe avant le pays Vinted');
  dit(L.paysAdresse('12 rue X\n75011 Paris') === '' && L.paysAdresse('') === '' && L.paysAdresse(null) === '' && L.paysAdresse('Via X 3\n00100 Roma\nItalia') === 'IT' && L.paysAdresse('rue X, 1, Bruxelles, 1000, BE, Belgique / België') === 'BE',
    'L6 le pays se lit aussi sur l’adresse remise en lignes ; une adresse sans pays ⇒ « pas su » (jamais « France » par défaut)');
  dit(L.langueDuPays('BE') === 'en' && L.langueDuPays('AT') === 'de' && L.langueDuPays('x') === null && L.langueFactureValide('xx') === null, 'L7 la table : FR fr · ES es · IT it · DE/AT de · tout autre pays en ; code illisible ⇒ rien');
  // La preuve porte le pays (les deux chemins de rattachement.js).
  const mail = { transaction: '7010', receivedAt: '2026-11-05T10:01:00.000Z', prix: '30.00', email: 'g@exemple.test', nom: 'Giulia Banco', adresse: 'Via Inventata, 3, Roma, 00100, IT, Italia', uid: '4040', pseudo: 'acheteuse', designation: 'Asics banc' };
  const cmd = { transaction_id: 7010, date: '2026-11-05T10:00:00Z', price: { amount: '30.00', currency_code: 'EUR' }, uid: '4040', title: 'Asics banc' };
  const p1 = R.preuveAcheteur({ tx: '7010', mails: [mail], commandes: [cmd], adresseLisible: regle.adresseVintedLisible });
  dit(p1.prouve && p1.pays === 'IT', 'L8 la preuve par la liste des ventes porte le pays de l’adresse', JSON.stringify({ prouve: p1.prouve, pays: p1.pays }));
  const lues = R.transactionsLues([{ id: 'harvest_4040_txn_7011', cote: 'seller', acheteur: 'acheteuse', statut: '400', prix: '30.0', devise: 'EUR', pays: 'de', taille: '43', etat: 'Très bon état', nArticles: '1' }]);
  const p2 = R.preuveAcheteur({ tx: '7011', mails: [{ ...mail, transaction: '7011', adresse: 'Straße X, 1, Berlin, 10115' }], commandes: [], transactions: lues, adresseLisible: regle.adresseVintedLisible });
  dit(p2.prouve && p2.pays === '' && p2.paysVinted === 'DE' && lues[0].taille === '43' && lues[0].etat === 'Très bon état' && lues[0].nArticles === 1,
    'L9 la preuve par la transaction porte le pays Vinted, la taille et l’état de CE n°', JSON.stringify({ prouve: p2.prouve, pays: p2.pays, pv: p2.paysVinted }));
  dit(/pays:data->payload->transaction->buyer->>country_code/.test(R.SELECT_TXN_PREUVE) && !/select=data\b|select=[^&]*,data(,|$)/.test(R.SELECT_TXN_PREUVE), 'L10 la lecture reste PROJETÉE (pays, taille, état : des scalaires, jamais select=data)');

  // ══ C : L'INSTANTANÉ DANS LES 5 LANGUES ═════════════════════════════════════
  console.log('\n— C · l’instantané');
  const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
  const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
  const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
  const CFG = { nom: 'Atelier Banc Sneakers et Collections', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#1f6f4a', email: 'atelier@banc.test', note: 'Merci pour votre achat !' };
  const DETAILS = { marque: 'Nike', taille: '43', couleur: 'beige', etat: 'Très bon état', numero: '128' };
  const V = { acheteur: { nom: 'Lucía Ejemplo-Fernández', adresse: 'Calle Inventada 3\n28001 Madrid\nEspaña', email: 'lucia.ejemplo@exemple.test' }, designation: 'Nike P-6000 beige', details: DETAILS, centimes: 8950, venteLe: '2026-11-28T10:30:00Z', reference: '23000000901', plateforme: 'Vinted' };
  const O = { numero: 'FA-2026-0042', emiseLe: Date.parse('2026-12-01T10:00:00Z') };
  const { details: _d, ...Vsans } = V;
  const avant = regle.contenuFacture(CFG, Vsans, O);
  dit(!('traduction' in avant) && !('anglais' in avant) && !('details' in avant.lignes[0]), 'C1 français sans détail : aucune clé ajoutée (les factures d’avant ne bougent pas)', Object.keys(avant).join(','));
  const C = {};
  for (const lg of L.LANGUES_FACTURE) C[lg] = regle.contenuFacture(CFG, V, { ...O, langue: lg });
  dit(['es', 'it', 'de'].every((l) => C[l].traduction && C[l].traduction.langue === l && !C[l].anglais) && C.en.anglais && !C.en.traduction && !C.fr.traduction && !C.fr.anglais,
    'C2 la traduction est FIGÉE dans l’instantané (anglais : la forme connue `anglais` ; es/it/de : `traduction`)');
  dit(L.LANGUES_FACTURE.every((l) => { const { anglais, traduction, ...r } = C[l]; return JSON.stringify(r) === JSON.stringify(C.fr); }), 'C3 dans toutes les langues, TOUT le français est gardé tel quel (numéro, montants, mentions, paiement, détail)');
  dit(L.LANGUES_FACTURE.every((l) => regle.mentionsManquantes(C[l]).length === 0 && C[l].totaux.ttc === 8950), 'C4 chaque langue porte les 14 mentions obligatoires, en centimes d’euro (aucune conversion)');
  const expM = { es: /^IVA no aplicable, artículo 293 B/, it: /^IVA non applicabile, articolo 293 B/, de: /^MwSt\. nicht anwendbar, Artikel 293 B/ };
  dit(['es', 'it', 'de'].every((l) => expM[l].test(C[l].traduction.mentions[0]) && C[l].mentions[0] === regle.MENTION_FRANCHISE), 'C5 la mention 293 B : le français EXACT, puis sa traduction');
  for (const l of ['es', 'it', 'de']) {
    const m = regle.contenuFacture({ ...CFG, tva_regime: 'marge', tva: 'FR00' + SIREN }, V, { ...O, langue: l });
    dit(m.mentions[0] === regle.MENTION_MARGE && m.traduction.mentions[0] && m.totaux.tva === null && !regle.tvaApparente(m), `C6 régime de la marge (${l}) : mention française + traduction, jamais de TVA écrite`, m.traduction.mentions[0]);
  }
  dit(Object.keys(DETAILS).every((k) => C.fr.lignes[0].details[k] === DETAILS[k]) && Object.keys(C.fr.lignes[0].details).length === 5, 'C7 le détail de l’article (marque, taille, couleur, état, N°) est dans l’instantané');
  const lot = regle.contenuFacture(CFG, { ...V, lignes: [{ designation: 'A', centimes: 4000 }, { designation: 'B', centimes: 4950 }] }, O);
  dit(lot.lignes.length === 2 && lot.lignes.every((x) => !x.details), 'C8 une vente en lot : pas de détail posé sur une ligne au hasard');
  const sale = L.detailsPropres({ marque: '  Nike\n', taille: '', couleur: 'x'.repeat(200), autre: 'piège', numero: '123456789012345' });
  dit(sale.marque === 'Nike' && !('taille' in sale) && sale.couleur.length === 60 && !('autre' in sale) && sale.numero.length === 12, 'C9 le détail est nettoyé : chaînes courtes, champs vides retirés, aucune clé inconnue');

  // ══ P : LE PDF DE CHAQUE LANGUE ═════════════════════════════════════════════
  console.log('\n— P · le PDF');
  const attendus = {
    // (30 déc., facture au logo VRM) Le vendeur est présenté « Émise par » (l'émetteur) ; les libellés sont en petites
    // capitales : on compare sans la casse, les accents comptent toujours.
    fr: ['FACTURE', 'ÉMISE PAR', 'FACTURÉ À', "Date d'émission", 'Désignation', 'Net à payer', 'PAYÉE', 'Marque : Nike', 'État : Très bon état'],
    en: ['FACTURE / INVOICE', 'ÉMISE PAR / ISSUED BY', 'FACTURÉ À / BILL TO', 'Description', 'Qty', 'Amount due', 'PAYÉE / PAID', 'VAT not applicable', 'Very good'],
    es: ['FACTURE / FACTURA', 'ÉMISE PAR / EMITIDA POR', 'FACTURÉ À / FACTURADO A', "Date d'émission", 'Fecha de emisión', 'Descripción', 'Cant.', 'Total a pagar', 'PAYÉE / PAGADA', 'IVA no aplicable', 'Talla', 'Muy bueno', 'Factura pagada el 28/11/2026 vía Vinted.'],
    it: ['FACTURE / FATTURA', 'ÉMISE PAR / EMESSA DA', 'FACTURÉ À / INTESTATA A', 'Descrizione', 'Q.tà', 'Netto a pagare', 'PAYÉE / PAGATA', 'IVA non applicabile', 'Taglia', 'Ottime condizioni', 'Fattura pagata il 28/11/2026 tramite Vinted.'],
    de: ['FACTURE / RECHNUNG', 'ÉMISE PAR / AUSGESTELLT VON', 'FACTURÉ À / RECHNUNG AN', 'Beschreibung', 'Menge', 'Zu zahlen', 'PAYÉE / BEZAHLT', 'MwSt. nicht anwendbar', 'Größe', 'Sehr gut', 'Rechnung bezahlt am 28/11/2026 über Vinted.'],
  };
  const etrangers = /INVOICE|FACTURA\b|FATTURA|RECHNUNG|SELLER|ISSUED BY|EMITIDA|EMESSA|AUSGESTELLT|VENDEDOR|VERKÄUFER|Größe|Descripción|DESCRIPCIÓN/;
  for (const lg of L.LANGUES_FACTURE) {
    const t = await textePdf(Buffer.from(await pdfFacture(C[lg])));
    const manque = attendus[lg].filter((x) => !t.toUpperCase().includes(x.toUpperCase()));
    dit(!manque.length, `P1 ${lg} : le texte lu du PDF porte ses libellés, accents compris`, manque.join(' | '));
    dit(/89,50\s€/.test(t) && !/\$|£|USD|GBP/.test(t), `P2 ${lg} : toujours en euros (89,50 €, ni $ ni £)`, (t.match(/\d+,\d{2}.?€/g) || []).join(' '));
    dit(t.includes('TVA non applicable, art. 293 B du CGI') && t.includes('Facture acquittée'), `P3 ${lg} : la mention légale et « acquittée » restent en français, mot pour mot`);
    if (lg === 'fr') dit(!etrangers.test(t), 'P4 fr : aucun mot étranger sur une facture française');
  }

  // Le dessin relevé : chaque texte posé, sa boîte (le vrai dessin, rien de simulé).
  const releve = [];
  const PDFLib = { ...PL, PDFDocument: { create: async (...a) => {
    const doc = await PL.PDFDocument.create(...a);
    const ajout = doc.addPage.bind(doc);
    doc.addPage = (...b) => { const page = ajout(...b); const d = page.drawText.bind(page); page.drawText = (t, o) => { releve.push({ t, x: o.x, y: o.y, size: o.size, w: o.font.widthOfTextAtSize(t, o.size) }); return d(t, o); }; return page; };
    return doc;
  } } };
  const W = 595.28, M = 48;
  const regimes = [['franchise', { tva_regime: 'franchise' }], ['TVA 20 %', { tva_regime: 'normal', tva_taux: 20, tva: 'FR00' + SIREN }], ['marge', { tva_regime: 'marge', tva: 'FR00' + SIREN }]];
  for (const lg of L.LANGUES_FACTURE) for (const [nr, tva] of regimes) for (const type of ['facture', 'avoir']) {
    releve.length = 0;
    let c = regle.contenuFacture({ ...CFG, ...tva }, { ...V, designation: 'Nike SB Dunk Low Pro « Travis Scott » Cactus Jack Special Box édition limitée — Taille 44,5 EU' }, { ...O, langue: lg });
    if (type === 'avoir') c = { ...c, type: 'avoir', numero: 'AV-2026-0003', origine: c.numero, paiement: "Montant remboursé à l'acheteur.", totaux: { ht: -c.totaux.ht, tva: c.totaux.tva == null ? null : -c.totaux.tva, ttc: -c.totaux.ttc }, lignes: c.lignes.map((x) => ({ ...x, unite: -x.unite, total: -x.total })) };
    await pdfFacture(c, { PDFLib });
    const T = releve.filter((r) => r.t.trim());
    const hors = T.filter((r) => r.x < M - 0.5 || r.x + r.w > W - M + 0.5 || r.y < 20 || r.y > 842);
    const boite = (r) => ({ x0: r.x, x1: r.x + r.w, y0: r.y - r.size * 0.22, y1: r.y + r.size * 0.72 });
    const chev = [];
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const a = boite(T[i]), b = boite(T[j]);
      if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5) chev.push(`« ${T[i].t.slice(0, 18)} » / « ${T[j].t.slice(0, 18)} »`);
    }
    dit(!hors.length && !chev.length, `P5 ${lg} · ${nr} · ${type} : rien hors des marges, aucun texte sur un autre`, [...hors.slice(0, 2).map((r) => `hors « ${r.t.slice(0, 24)} »`), ...chev.slice(0, 2)].join(' | '));
  }

  // ══ E : L'E-MAIL ═══════════════════════════════════════════════════════════
  console.log('\n— E · l’e-mail');
  const objets = { fr: /^Facture FA-2026-0042/, en: /^Facture \/ Invoice FA/, es: /^Facture \/ Factura FA/, it: /^Facture \/ Fattura FA/, de: /^Facture \/ Rechnung FA/ };
  const premier = { fr: /^Bonjour Lucía/, en: /^Hello Lucía/, es: /^Hola Lucía/, it: /^Buongiorno Lucía/, de: /^Hallo Lucía/ };
  for (const lg of L.LANGUES_FACTURE) {
    const m = regle.emailFacture(CFG, C[lg], { via: 'vrm' });
    dit(objets[lg].test(m.sujet) && premier[lg].test(m.texte) && (lg === 'fr' || /Voici votre facture FA-2026-0042/.test(m.texte)) && /89,50/.test(m.html), `E1 ${lg} : objet, message par défaut dans SA langue${lg === 'fr' ? '' : ' puis en français'}, montant`, m.sujet);
  }
  const perso = regle.emailFacture({ ...CFG, message: 'Merci {acheteur} !' }, C.de, { via: 'boite' });
  dit(perso.texte === 'Merci Lucía Ejemplo-Fernández !', 'E2 un message écrit par le vendeur reste le sien (jamais traduit)', perso.texte);

  // ══ B : LE BRANCHEMENT ═════════════════════════════════════════════════════
  console.log('\n— B · le branchement');
  const fp = fs.readFileSync(path.join(racine, 'src/FacturePro.jsx'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  dit(!/data-fp-anglais|Facture en anglais|acheteurHorsFrance/.test(fp), 'B1 plus aucune question « Facture en anglais »');
  dit(/langueFacture\(\{ pays: prouve \? preuve\.pays : '', paysVinted: prouve \? preuve\.paysVinted : ''/.test(fp) && /data-fp-langue-puce=\{langue\}/.test(fp) && /data-fp-langue-choix/.test(fp), 'B2 la feuille choisit par la destination et montre une puce qui se change');
  const em = fp.slice(fp.indexOf("action: 'emettre', confirme: true, tx, compte: vente.compte"), fp.indexOf("action: 'emettre', confirme: true, tx, compte: vente.compte") + 200);
  dit(/\blangue\b/.test(em) && /details/.test(em), 'B3 la langue de la puce et le détail partent à la route d’émission', em.slice(0, 120));
  dit(/<Vignette src=\{photo\}/.test(fp) && /data-fp-detail=\{k\}/.test(fp), 'B4 la feuille montre la photo de l’article et son détail, modifiable');
  dit(/data-fp-ligne': x\.numero/.test(fp) && /<Rangee vignette=\{<Vignette src=\{photo\}/.test(fp) && /data-stream-type="acheteur">\{x\.acheteur/.test(fp), 'B5 le registre : une rangée par pièce, photo, acheteur caché en mode stream');
  const compta = fs.readFileSync(path.join(racine, 'src/ecrans/Compta.jsx'), 'utf8');
  dit(!/vrm-fe-trois/.test(compta) && /tr\('fe\.phrase'\)/.test(compta) && /data-spdp-ouvrir/.test(compta), 'B6 facturation électronique : une phrase + « Pourquoi ? », le formulaire Super PDP replié');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-facture-langue :', e); process.exit(1); });
