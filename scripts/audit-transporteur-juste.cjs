// ═════════════════════════════════════════════════════════════════════════════
//  LE TRANSPORTEUR JUSTE (19 déc.) — « j'ai fait une vente sur DHL […] tu appelles ça GLS »,
//  « des fois, j'ai marqué transporteur inconnu […] le bordereau, c'est un bordereau Mondial Relay »,
//  « on ne peut pas avoir transporteur inconnu, on est obligé d'en avoir un parce qu'on a les bordereaux ».
//
//  Ce banc EXÉCUTE les vraies règles (aucune copie) sur des données INVENTÉES, une par transporteur et par source :
//    · T — l'étiquette (PDF fabriqué par pdf-lib, lu par `transporteurDuPdf`) : DHL Express (« MyDHL API … *GLS
//      certified label* », la forme mesurée), DHL eCommerce / Parcel, GLS vrai, GLS + DHL vraiment nommés, Mondial Relay
//      (nommé, collé, InPost, code 55/56 sans nom), Vinted Go (« vintedgo.com » seul + n° à 16 chiffres), Chronopost
//      (XW…TS), Chrono Relais Europe livré par DPD, Chronopost + DPD sans Chrono Relais, Colissimo, UPS ;
//    · N — la forme du n° : seulement les formes PROPRES à un transporteur ; un n° ambigu (10 chiffres DHL Express,
//      11/12 chiffres GLS, 14 chiffres DPD, S10 « XU…JF ») ⇒ aucun transporteur ;
//    · C — les codes écrits par les sites (`cleTransporteur`, `carrierKey` de l'app) : « dhl_express », « MyDHL »,
//      « DPD Pickup », « UPS Access Point »… ;
//    · S — l'ordre des sources (`transporteurDeVente`, `transporteurRelu`) : la prise en charge lue chez le transporteur,
//      puis l'étiquette, puis l'e-mail, puis la forme ; une relecture sous la règle courante remplace un vieux « gls » ;
//      sources contradictoires ; Vestiaire, Leboncoin, eBay et les achats par la MÊME règle ;
//    · P — la relecture des anciennes décisions (`candidatsPdf`, `passeTransporteursPdf`) ;
//    · I — l'invariant : toute vente dont l'étiquette est rangée a un transporteur ; sans bordereau, la ligne dit
//      « Bordereau pas encore généré », jamais « Transporteur inconnu ».
//  Données inventées ; aucune donnée réelle.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(R, rel));

(async () => {
  const PL = require(path.join(R, 'node_modules', 'pdf-lib'));
  const { PDFDocument, StandardFonts } = PL;
  const pdfLignes = async (lignes) => {
    const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica);
    const p = d.addPage([283, 425]); let y = 400;
    for (const l of lignes) { p.drawText(l, { x: 10, y, font: f, size: 9 }); y -= 14; }
    return Buffer.from(await d.save()).toString('base64');
  };
  const TP = await imp('api/_lib/transporteur-pdf.js');
  const TB = await imp('api/_lib/transporteur-bordereau.js');
  const SC = await imp('api/_lib/suivi-colis.js');
  const TS = await imp('api/_lib/transporteurs.js');
  const TV = await imp('src/transporteursVisuels.js');
  const CE = await imp('src/colisEnvoyes.js');
  const RL = await imp('api/_lib/transporteur-relu.js');
  const A = await imp('api/_lib/transporteur-anciens.js');
  const ST = await imp('src/statsTransporteurs.js');
  const MV = await imp('src/ventes/modeleVentes.js');

  // ── Les étiquettes inventées (la FORME des vraies, mesurée le 19 déc. ; noms, adresses et n° inventés) ──
  const ETIQ = {
    dhlExpress: ['EXPRESS DOMESTIC', '2026-12-19 MyDHL API 2.0 / *GLS certified label*', 'DOM', 'From :', 'Origin:', 'NTE', 'To :', 'Alex Exemple', '12 rue Imaginaire', '75000 Paris', 'FRANCE', 'Pce/Shpt Weight', '1.0 kg', '1/1'],
    dhlEcom: ['DHL eCommerce', 'Sendungsnummer', 'Empfänger', 'Alex Exemple'],
    dhlParcel: ['DHLParcel', 'Track & Trace', 'Alex Exemple'],
    glsVrai: ['GLS France', 'Parcel no 12345678901', 'Alex Exemple', 'ParcelShop'],
    glsEtDhl: ['GLS France', 'Remis à DHL Freight', 'Alex Exemple'],
    mrNomme: ['Mondial Relay', 'N° de suivi : 12345678', 'Destinataire : Alex Exemple'],
    mrColle: ['M o n d i a l R e l a y', 'Alex Exemple'],
    mrInpost: ['InPost', 'Receiver', 'Alex Exemple'],
    mrCode: ['Receiver', 'Alex Exemple', '56 87654321 0101 0992 7303 3798'],
    mrCode55: ['Receiver', 'Alex Exemple', '55 12345678 0101 0992 7303 3798'],
    vintedGo: ['Retrouvez les offres de nos partenaires sur', 'vintedgo.com/deals', '01-12-2026', 'Scanner le QR code pour expédier', 'Numéro de suivi:', '1234567890 123456'],
    chrono: ['Chronopost', 'XW123456789TS', 'Destinataire Alex Exemple'],
    chronoRelaisEurope: ['XU123456789JF', 'Chrono Relais - DPD Pakketautomaat - Exemple', 'Chrono Relais Europe', 'N° de colis : XU123456789JF', 'Chronopost 3 Boulevard Imaginaire - 75000 Paris', 'submitted to Geopost within 8 days in writing'],
    chronoEtDpd: ['Chronopost', 'DPD France', 'Alex Exemple'],
    colissimo: ['Colissimo', '6B 1234 5678 901', 'Alex Exemple'],
    ups: ['UPS', '1Z999AA10123456784', 'Alex Exemple'],
  };
  const D = {};
  for (const [k, l] of Object.entries(ETIQ)) D[k] = await TP.transporteurDuPdf(await pdfLignes(l));

  await essaie('T', async () => {
    dit(D.dhlExpress.etat === 'ok' && D.dhlExpress.t === 'dhl', 'T1 étiquette DHL Express (« MyDHL API … *GLS certified label* ») ⇒ DHL, jamais GLS', JSON.stringify(D.dhlExpress));
    dit(D.dhlEcom.t === 'dhl' && D.dhlParcel.t === 'dhl', 'T2 DHL eCommerce et DHL Parcel ⇒ DHL', JSON.stringify([D.dhlEcom, D.dhlParcel]));
    dit(D.glsVrai.etat === 'ok' && D.glsVrai.t === 'gls', 'T3 une vraie étiquette GLS reste GLS', JSON.stringify(D.glsVrai));
    dit(D.glsEtDhl.etat === 'plusieurs' && !D.glsEtDhl.t, 'T4 GLS ET DHL vraiment nommés ⇒ rien choisi (« plusieurs »)', JSON.stringify(D.glsEtDhl));
    dit([D.mrNomme, D.mrColle, D.mrInpost, D.mrCode, D.mrCode55].every((d) => d.etat === 'ok' && d.t === 'mondialrelay'), 'T5 étiquette Mondial Relay (nommée, lettres séparées, InPost, code 55/56 sans nom) ⇒ Mondial Relay, jamais « inconnu »', JSON.stringify([D.mrNomme, D.mrColle, D.mrInpost, D.mrCode, D.mrCode55]));
    dit(D.mrNomme.s === '12345678' && D.mrCode.s === '87654321', 'T5b son n° Mondial Relay lu', JSON.stringify([D.mrNomme.s, D.mrCode.s]));
    dit(D.vintedGo.etat === 'ok' && D.vintedGo.t === 'vinted' && D.vintedGo.s === '1234567890123456', 'T6 étiquette Vinted Go nommée par « vintedgo.com » seul ⇒ Vinted Go + son n° à 16 chiffres', JSON.stringify(D.vintedGo));
    dit(D.chrono.t === 'chronopost' && D.chrono.s === 'XW123456789TS', 'T7 Chronopost (XW…TS) ⇒ Chronopost et son n°', JSON.stringify(D.chrono));
    dit(D.chronoRelaisEurope.etat === 'ok' && D.chronoRelaisEurope.t === 'chronopost', 'T8 Chrono Relais Europe livré par DPD (Geopost) ⇒ Chronopost, plus « plusieurs »', JSON.stringify(D.chronoRelaisEurope));
    dit(D.chronoEtDpd.etat === 'plusieurs', 'T9 Chronopost + DPD sans « Chrono Relais » ni « Geopost » ⇒ rien choisi', JSON.stringify(D.chronoEtDpd));
    dit(D.colissimo.t === 'colissimo' && D.ups.t === 'ups', 'T10 Colissimo, UPS ⇒ eux', JSON.stringify([D.colissimo, D.ups]));
    // L'e-mail du bordereau : la MÊME règle des noms.
    dit(TB.transporteurDeTexteBordereau('Bordereau d’envoi · MyDHL · *GLS certified label*') === 'dhl', 'T11 e-mail du bordereau : « MyDHL » + « GLS certified label » ⇒ DHL');
    dit(TB.transporteurDeTexteBordereau('Ton colis part avec GLS') === 'gls', 'T12 e-mail du bordereau : GLS seul ⇒ GLS');
    dit(TB.transporteurDeTexteBordereau('Chrono Relais Europe · remis à DPD Pakketautomaat') === 'chronopost' && TB.transporteurDeTexteBordereau('Chronopost ou DPD') === '', 'T13 texte : Chrono Relais + DPD ⇒ Chronopost ; Chronopost « ou » DPD ⇒ rien');
  });

  await essaie('N', async () => {
    const f = (n) => SC.transporteurDeForme(n) || '';
    const g = (n) => TS.carrierParForme(n) || '';
    dit(f('12345678') === 'mondialrelay' && f('XW123456789TS') === 'chronopost' && f('VGS1234567890123') === 'vinted', 'N1 formes propres : 8 chiffres, XW…TS, VGS…');
    dit(g('6B12345678901') === 'colissimo' && g('1Z999AA10123456784') === 'ups', 'N2 formes propres Colissimo et UPS');
    const ambigus = ['1234567890', '12345678901', '123456789012', '12345678901234', 'XU123456789JF', 'JJD000390007000000001', '00340434161234567890'];
    dit(ambigus.every((n) => !f(n) && !g(n)), 'N3 n° ambigus (DHL Express 10 ch., GLS 11/12 ch., DPD 14 ch., S10, DHL Parcel) ⇒ aucun transporteur', JSON.stringify(ambigus.map((n) => [n, f(n), g(n)])));
    const t = TV.transporteurDuColis({ suivi: '12345678901' });
    dit(!t.cle && !t.nom, 'N4 un n° GLS/DHL ambigu seul ⇒ « pas su » (ni nom ni logo)', JSON.stringify(t));
  });

  await essaie('C', async () => {
    const attendu = { DHL: 'dhl', dhl_express: 'dhl', 'DHL-EXPRESS-FR': 'dhl', MyDHL: 'dhl', 'DHL eCommerce': 'dhl', DHLParcel: 'dhl', GLS: 'gls', gls_fr: 'gls',
      'DPD Pickup': 'dpd', 'UPS Access Point': 'ups', Pickup: null /* « Pickup » seul : Chronopost OU DPD, jamais deviné (16 déc., audit-transporteurs-parfaits P1-P12) */, 'Chronopost Pickup': 'chronopost', MONDIAL: 'mondialrelay', INPOST: 'mondialrelay',
      'VINTEDGO-SHOP-FR': 'vinted', 'Colis Privé': 'colisprive', 'DPD-BE': 'dpd', 'PRO-CARRIER': null, autre: null };
    const faux = Object.entries(attendu).filter(([k, v]) => TV.cleTransporteur(k) !== v);
    dit(!faux.length, 'C1 codes des sites ⇒ la bonne clé (cleTransporteur)', JSON.stringify(faux.map(([k, v]) => [k, v, TV.cleTransporteur(k)])));
    // La table de l'app (`carrierKey`, src/App.jsx) : la MÊME fonction, extraite et exécutée.
    const src = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
    const m = /const carrierKey = \(raw\) => \{[\s\S]*?\n\};/.exec(src);
    const carrierKey = m ? new Function(m[0].replace(/^const carrierKey = /, 'return ').replace(/;$/, ''))() : null;
    const att2 = { dhl_express: 'dhl', MyDHL: 'dhl', DHL: 'dhl', 'GLS certified': 'gls', gls_fr: 'gls', ups_standard: 'ups', dpd_fr: 'dpd', mondialrelay: 'mondialrelay' };
    const faux2 = carrierKey ? Object.entries(att2).filter(([k, v]) => carrierKey(k) !== v) : [['carrierKey introuvable']];
    dit(!faux2.length, 'C2 la table de l’app (carrierKey) : « dhl_express », « MyDHL », « ups_standard »… ⇒ la bonne clé', JSON.stringify(faux2.map(([k, v]) => [k, v, carrierKey && carrierKey(k)])));
  });

  await essaie('S', async () => {
    const R4 = TP.REGLE_PDF;
    // S1 l'étiquette avant l'e-mail (sources contradictoires).
    const s1 = CE.transporteurDeVente({ bord: { transporteurPdf: 'dhl', transporteur: 'gls', suivi: '' } });
    dit(s1.cle === 'dhl' && s1.source === 'pdf', 'S1 l’étiquette (DHL) passe avant l’e-mail qui dit GLS', JSON.stringify(s1));
    // S2 une relecture sous la règle courante remplace le vieux « gls » de la réception (DHL→GLS du 19 déc.).
    const bordGls = { transaction: '90000000001', transporteurPdf: 'gls', pdfLu: 'ok', suivi: '' };
    const s2 = CE.transporteurDeVente({ bord: bordGls, pdf: { t: 'dhl', g: R4 } });
    const r2 = RL.transporteurRelu(bordGls, { pdf: { 90000000001: { t: 'dhl', g: R4 } }, parTx: {} });
    dit(s2.cle === 'dhl' && r2.transporteurPdf === 'dhl', 'S2 vieux « gls » + relecture DHL (règle courante) ⇒ DHL, dans l’app ET la fusion', JSON.stringify({ s2, r2: r2.transporteurPdf }));
    // S3 une réception déjà sous la règle courante n'est pas remplacée.
    const r3 = RL.transporteurRelu({ ...bordGls, pdfRegle: String(R4) }, { pdf: { 90000000001: { t: 'dhl', g: R4 } }, parTx: {} });
    dit(r3.transporteurPdf === 'gls', 'S3 une décision de la réception sous la règle courante n’est jamais remplacée', JSON.stringify(r3.transporteurPdf));
    // S4 relue sans nom : l'ancien nom faux est effacé, jamais remontré.
    const s4 = CE.transporteurDeVente({ bord: bordGls, pdf: { t: '', r: 'aucun', g: R4 } });
    dit(s4.cle !== 'gls', 'S4 relue sans nom ⇒ l’ancien « gls » n’est plus affiché', JSON.stringify(s4));
    // S5 sans étiquette nommée : l'e-mail avant la forme.
    const s5 = CE.transporteurDeVente({ bord: { transporteur: 'chronopost', suivi: '12345678' } });
    dit(s5.cle === 'chronopost', 'S5 l’e-mail du bordereau passe avant la forme du n°', JSON.stringify(s5));
    // S6 rien que la forme propre.
    const s6 = CE.transporteurDeVente({ bord: { suivi: '12345678' } });
    dit(s6.cle === 'mondialrelay' && s6.source === 'forme', 'S6 seule la forme propre (8 chiffres) ⇒ Mondial Relay', JSON.stringify(s6));
    // S7 le « vinted » par défaut de l'e-mail (shipping@relay.vinted.com) ne bat jamais l'étiquette.
    const s7 = CE.transporteurDeVente({ bord: { transporteur: 'vinted', transporteurPdf: 'mondialrelay' } });
    dit(s7.cle === 'mondialrelay', 'S7 l’étiquette Mondial Relay bat le « vinted » par défaut de l’e-mail', JSON.stringify(s7));
    // S8 la prise en charge lue chez le transporteur pour CE n° passe devant tout.
    const s8 = CE.transporteurDeVente({ bord: { transporteurPdf: '', pdfLu: 'plusieurs', suivi: 'XU123456789JF' }, departs: new Map([['XU123456789JF', { suivi: 'XU123456789JF', carrier: 'chronopost', priseAt: '2026-12-18T10:00:00Z' }]]) });
    dit(s8.cle === 'chronopost' && s8.source === 'transporteur', 'S8 la prise en charge lue chez le transporteur pour CE n° ⇒ lui', JSON.stringify(s8));
    // S9 les autres sites, la MÊME règle : Vestiaire, Leboncoin, eBay, et les achats.
    const vc = ST.ligneVenteVc({ date: '2026-12-01', transporteur: 'DHL Express', suivi: '1234567890' });
    const lbc = ST.ligneVenteLbc({ txId: 'x1', isSeller: true, deliveryMethod: 'mondial_relay', dateVente: '2026-12-01' });
    const eb = ST.ligneVenteEbay({ orderId: 'o1', creationDate: '2026-12-01', orderFulfillmentStatus: 'FULFILLED', orderPaymentStatus: 'PAID', fulfillmentStartInstructions: [{ shippingStep: { shippingCarrierCode: 'DHL_EXPRESS' } }] });
    const achat = ST.ligneAchat({ tr: TV.transporteurDuColis({ declare: 'GLS-SHOP-FR', suivi: '12345678901' }) });
    const achatPasSu = ST.ligneAchat({ tr: TV.transporteurDuColis({ declare: '', suivi: '12345678901' }) });
    dit(vc && vc.t === 'dhl' && lbc && lbc.t === 'mondialrelay' && eb && eb.t === 'dhl' && achat.t === 'gls' && achatPasSu.t === 'pas-lu',
      'S9 Vestiaire « DHL Express », Leboncoin « mondial_relay », eBay « DHL_EXPRESS », achat « GLS-SHOP-FR » ⇒ juste ; achat au n° ambigu ⇒ « pas su »',
      JSON.stringify({ vc: vc && vc.t, lbc: lbc && lbc.t, eb: eb && eb.t, achat: achat.t, pasSu: achatPasSu.t }));
  });

  await essaie('P', async () => {
    const R4 = String(TP.REGLE_PDF);
    const bords = [
      { id: 'email_bord_91000000001', tx: '91000000001', pdfLu: 'ok', tp: 'gls', recu: '2026-12-19T13:00:00Z' },               // le DHL→GLS
      { id: 'email_bord_91000000002', tx: '91000000002', pdfLu: 'ok', tp: 'gls', pr: R4, recu: '2026-12-19T13:00:00Z' },      // déjà sous la règle
      { id: 'email_bord_91000000003', tx: '91000000003', pdfLu: 'plusieurs', recu: '2026-12-18T13:00:00Z' },                  // Chrono Relais + DPD
      { id: 'email_bord_91000000004', tx: '91000000004', pdfLu: 'aucun', transporteur: 'vinted', recu: '2026-11-19T13:00:00Z' }, // Vinted Go « aucun »
      { id: 'email_bord_91000000005', tx: '91000000005', pdfLu: 'ok', tp: 'mondialrelay', recu: '2026-12-19T13:00:00Z' },      // juste : jamais relu
    ];
    const cands = A.candidatsPdf(bords, [], { pdf: {}, pdfVus: { 91000000004: { r: 'aucun', g: 2, v: 2 } } }).map((c) => c.tx).sort();
    dit(cands.join() === '91000000001,91000000003,91000000004', 'P1 relus UNE fois : « gls » / « plusieurs » / « aucun » d’une règle ancienne ; jamais une décision juste ni une décision de la règle courante', JSON.stringify(cands));
    // P2 la passe, sur un faux stockage (forme réelle : un PDF par requête, `data->>pdfB64`).
    const pdfDe = { email_bord_91000000001: await pdfLignes(ETIQ.dhlExpress), email_bord_91000000003: await pdfLignes(ETIQ.chronoRelaisEurope), email_bord_91000000004: await pdfLignes(ETIQ.vintedGo) };
    let ligne = { pdf: {}, pdfVus: { 91000000004: { r: 'aucun', g: 2, v: 2 } } };
    const r = await A.passeTransporteursPdf({
      lireTout: async (q) => (q === A.REQ_BORDS_PDF ? bords : []), getRow: async () => JSON.parse(JSON.stringify(ligne)),
      ecrire: async (_id, l) => { ligne = l; return true; }, lirePdf: async (id) => pdfDe[id] || '', max: 20,
    });
    const p = ligne.pdf || {};
    dit(r.fait && p[91000000001] && p[91000000001].t === 'dhl' && Number(p[91000000001].g) >= TP.REGLE_PDF, 'P2 la vente DHL lue « gls » à la réception est relue : DHL, avec la règle', JSON.stringify(p[91000000001]));
    dit(p[91000000003] && p[91000000003].t === 'chronopost' && p[91000000004] && p[91000000004].t === 'vinted', 'P3 Chrono Relais + DPD ⇒ Chronopost ; Vinted Go « aucun » ⇒ Vinted Go', JSON.stringify([p[91000000003], p[91000000004]]));
    const r2 = await A.passeTransporteursPdf({ lireTout: async (q) => (q === A.REQ_BORDS_PDF ? bords : []), getRow: async () => JSON.parse(JSON.stringify(ligne)), ecrire: async (_id, l) => { ligne = l; return true; }, lirePdf: async () => { throw new Error('relu deux fois'); }, max: 20 });
    dit(r2.fait && r2.lus === 0, 'P4 idempotent : rien n’est relu au passage suivant', JSON.stringify(r2));
  });

  await essaie('I', async () => {
    // I1 l'invariant : toute vente dont l'étiquette rangée vient d'un transporteur que VRM connaît a un transporteur.
    const connus = ['dhlExpress', 'dhlEcom', 'dhlParcel', 'glsVrai', 'mrNomme', 'mrColle', 'mrInpost', 'mrCode', 'mrCode55', 'vintedGo', 'chrono', 'chronoRelaisEurope', 'colissimo', 'ups'];
    const sans = connus.filter((k) => { const d = D[k]; const tr = CE.transporteurDeVente({ bord: { transporteur: 'vinted', ...TP.champsPdf(d) } }); return !tr.cle || (k !== 'vintedGo' && tr.cle === 'vinted'); });
    dit(!sans.length, 'I1 toute vente dont l’étiquette est rangée a SON transporteur (jamais « inconnu », jamais le « vinted » par défaut)', JSON.stringify(sans));
    // I2 l'écran des ventes : jamais « Transporteur inconnu » ; sans bordereau « pas encore généré », sinon « à identifier ».
    const v = fs.readFileSync(path.join(R, 'src/natif/ecrans/Ventes.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(!/tr\('v2\.pt\.inconnu'\)/.test(v) && /v2\.pt\.sansBordereau/.test(v) && /v2\.pt\.aIdentifier/.test(v), 'I2 Ventes : plus de « Transporteur inconnu » ; « Bordereau pas encore généré » / « Transporteur à identifier »');
    const a = MV.rangeeEnvoyer({ cle: 'v:1', site: 'vinted', bordExiste: true });
    const b = MV.rangeeEnvoyer({ cle: 'v:2', site: 'vinted' });
    const c = MV.rangeeEnvoyer({ cle: 'v:3', site: 'vinted', pdf: true });
    dit(a.bordExiste === true && b.bordExiste === false && c.bordExiste === true, 'I3 la rangée sait si un bordereau existe (e-mail, étiquette captée, PDF)', JSON.stringify([a.bordExiste, b.bordExiste, c.bordExiste]));
  });

  console.log(ko ? `\n❌ audit-transporteur-juste : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ audit-transporteur-juste : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
