// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : FACTUR-X ÉMIS PAR VRM (28 nov., lot banque-factures)
//         node scripts/audit-facturx.cjs [--mutation=NOM]  ·  --prouve
// ═══════════════════════════════════════════════════════════════════════════
// Fabrique, sur des factures INVENTÉES, le PDF de « Ma facture » (src/facturePro/pdf.js)
// et celui d'une vente (src/facturationElectronique.js), puis exige :
//   X1. le XML CII embarqué (`factur-x.xml`, relation Alternative, /AF) est
//       IDENTIQUE à celui que rend `ciiDepuisContenu` / `xmlFacturX` ;
//   X2. ce XML passe le schéma XSD officiel Factur-X (EN 16931 / BASIC WL) ;
//   X3. il passe le schématron EN 16931 (règles BR-*, BR-CO-*, BR-E-*, BR-S-*) ;
//   X4. le PDF passe veraPDF en PDF/A-3B ;
//   X5. ses montants sont ceux de l'instantané (franchise, marge sans TVA, TVA
//       20 %, un avoir, une vente en lot) ; un pays d'acheteur illisible ⇒ AUCUN
//       XML (le PDF simple), jamais un faux pays.
// Les validateurs officiels sont des outils externes (paquet Python `factur-x`
// pour les XSD et le schématron, Saxon-HE, veraPDF). Leur emplacement :
//   VRM_FACTURX_PAQUET (dossier `facturx` du paquet Python), VRM_SAXON_LIB,
//   VRM_VERAPDF_LIB (dossiers de .jar). Absents ⇒ l'audit le DIT (« non vérifié »)
//   et ne passe pas au vert sur ces points (sortie 2) — jamais un faux vert.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.split('=')[1] : null; };
const MUTATIONS = {
  categorie: ['src/facturx/cii.js', "const cat = regime === 'normal' ? 'S' : 'E';", "const cat = 'S';"],
  total: ['src/facturx/cii.js', '<ram:GrandTotalAmount>${eur(T.ttc)}</ram:GrandTotalAmount>', '<ram:GrandTotalAmount>${eur(T.ttc + 1)}</ram:GrandTotalAmount>'],
  ordre: ['src/facturx/cii.js', "        ${adresseXml(av)}\n", "        ${adresseXml(av)}\n        <ram:SpecifiedLegalOrganization><ram:ID>X</ram:ID></ram:SpecifiedLegalOrganization>\n"],
  polices: ['src/facturx/pdfa.js', "  if (polices && polices.regulier) doc.context.assign(polices.regulier.ref, policeTrueType(doc, PL, reg, 'LiberationSans').dict);\n", ''],
  outputIntent: ['src/facturx/pdfa.js', "  doc.catalog.set(PDFName.of('OutputIntents'), doc.context.obj([doc.context.register(oi)]));\n", ''],
  lectureMontant: ['src/facturx/lire.js', "r.ttc = centimes(valeur(som, 'GrandTotalAmount'));", "r.ttc = centimes(valeur(som, 'LineTotalAmount')) || 0;"],
  propositionUnique: ['src/facturx/lire.js', "etat: c.length === 1 ? 'unique'", "etat: c.length >= 1 ? 'unique'"],
  motif: ['src/facturx/cii.js', '${motif ? `<ram:ExemptionReason>', '${false ? `<ram:ExemptionReason>'],
  pays: ['src/facturx/cii.js', "    else if (L.length >= 3) return { erreur: `pays « ${L[L.length - 1]} » pas reconnu` };\n", ''],
  marge: ['src/facturx/cii.js', "const tva = regime === 'normal' ? Math.abs(T.tva) : 0;", "const tva = regime === 'normal' ? Math.abs(T.tva) : Math.round(Math.abs(T.ht) / 6);"],
};

const PAQ = process.env.VRM_FACTURX_PAQUET || '';
const SAXON = process.env.VRM_SAXON_LIB || '';
const VERA = process.env.VRM_VERAPDF_LIB || '';

async function charger(tmp, mutation) {
  // Copie de src/ (les modules s'importent entre eux) avec la mutation appliquée.
  fs.cpSync(path.join(RACINE, 'src', 'facturx'), path.join(tmp, 'src', 'facturx'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src', 'facturePro'), path.join(tmp, 'src', 'facturePro'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src', 'marque'), path.join(tmp, 'src', 'marque'), { recursive: true });   // (30 déc.) le tracé du logo VRM du PDF
  for (const f of ['facturationElectronique.js', 'dateParis.js', 'libelles.js', 'celluleCsv.js']) fs.copyFileSync(path.join(RACINE, 'src', f), path.join(tmp, 'src', f));
  fs.mkdirSync(path.join(tmp, 'api', '_lib'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api', '_lib'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}'); require('./_i18n-copie.cjs').copierI18n(path.join(tmp, 'src'));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  if (mutation) {
    const [f, a, b] = MUTATIONS[mutation]; const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) throw new Error(`mutation ${mutation} : texte introuvable`);
    fs.writeFileSync(p, s.replace(a, b));
  }
  const imp = (f) => import(pathToFileURL(path.join(tmp, f)).href);
  return { regle: await imp('src/facturePro/regle.js'), pdf: await imp('src/facturePro/pdf.js'), cii: await imp('src/facturx/cii.js'), fe: await imp('src/facturationElectronique.js'), lire: await imp('src/facturx/lire.js') };
}

// Le XML embarqué, relu dans le PDF par pdf-lib (Names → EmbeddedFiles), et /AF.
async function xmlEmbarque(octets) {
  const { PDFDocument, PDFName, PDFArray, PDFDict, PDFRawStream, PDFString, PDFHexString, decodePDFRawStream } = require('pdf-lib');
  const doc = await PDFDocument.load(octets, { updateMetadata: false });
  const names = doc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
  const ef = names && names.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
  const arr = ef && ef.lookupMaybe(PDFName.of('Names'), PDFArray);
  if (!arr) return null;
  for (let i = 0; i < arr.size(); i += 2) {
    const nom = arr.lookup(i); const n = nom instanceof PDFString || nom instanceof PDFHexString ? nom.decodeText() : '';
    if (n !== 'factur-x.xml') continue;
    const spec = arr.lookup(i + 1, PDFDict);
    const rel = spec.lookup(PDFName.of('AFRelationship'));
    const st = spec.lookup(PDFName.of('EF'), PDFDict).lookup(PDFName.of('F'), PDFRawStream);
    const af = doc.catalog.lookupMaybe(PDFName.of('AF'), PDFArray);
    return { xml: Buffer.from(decodePDFRawStream(st).decode()).toString('utf8'), relation: rel ? rel.toString() : '', af: !!af && af.size() > 0 };
  }
  return null;
}

const xsdDe = (niveau) => niveau === 'BASIC WL' ? 'facturx-basicwl/Factur-X_BASICWL.xsd' : 'facturx-en16931/Factur-X_EN16931.xsd';
function verifierXsd(fichier, niveau) {
  if (!PAQ) return null;
  try { execFileSync('xmllint', ['--noout', '--schema', path.join(PAQ, 'xsd_and_schematron', xsdDe(niveau)), fichier], { stdio: 'pipe' }); return ''; } catch (e) { return String(e.stderr || e.message).split('\n').filter(Boolean).slice(0, 3).join(' / '); }
}
function verifierSchematron(fichier, tmp) {
  if (!PAQ || !SAXON) return null;
  const out = path.join(tmp, path.basename(fichier) + '.svrl');
  try { execFileSync('java', ['-cp', path.join(SAXON, '*'), 'net.sf.saxon.Transform', `-s:${fichier}`, `-xsl:${path.join(PAQ, 'xsd_and_schematron', 'facturx-en16931', 'FACTUR-X_EN16931.xslt')}`, `-o:${out}`], { stdio: 'pipe' }); } catch (e) { return 'saxon : ' + String(e.stderr || e.message).slice(0, 200); }
  const s = fs.readFileSync(out, 'utf8');
  if (!/fired-rule/.test(s)) return 'aucune règle évaluée (schématron muet)';
  const echecs = [...s.matchAll(/<svrl:failed-assert[^>]*id="([^"]*)"[\s\S]*?<svrl:text>([\s\S]*?)<\/svrl:text>/g)].map((m) => `${m[1]} ${m[2].replace(/\s+/g, ' ').slice(0, 90)}`);
  return echecs.join(' / ');
}
function verifierPdfA(fichier) {
  if (!VERA) return null;
  let s = '';
  try { s = execFileSync('java', ['-cp', path.join(VERA, '*'), 'org.verapdf.apps.GreenfieldCliWrapper', '--flavour', '3b', '--format', 'text', fichier], { stdio: 'pipe' }).toString(); } catch (e) { s = String(e.stdout || '') + String(e.stderr || ''); }
  return /^PASS /m.test(s) ? '' : s.split('\n').filter((l) => /FAIL|ERROR/.test(l)).slice(0, 3).join(' / ') || 'veraPDF muet';
}

async function run(mutation) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-facturx-'));
  const ko = [], nonVerifie = new Set();
  const dit = (ok, m) => { if (!ok) ko.push(m); };
  const { regle, pdf, cii, fe, lire } = await charger(tmp, mutation);
  const pdfsRecus = {};
  const cfg = (r) => ({ nom: 'Jean Exemple', forme: 'EI', siret: '73282932000074', adresse: '1 rue de l’Essai', codePostal: '35000', ville: 'Rennes', tva_regime: r, tva_taux: 20, tva: 'FR44732829320', email: 'vendeur@example.com' });
  const vente = (o = {}) => ({ acheteur: { nom: 'Marie Testeuse', adresse: '2 avenue Imaginaire\n75011 Paris', email: 'acheteuse@example.com' }, designation: 'Baskets inventées taille 42 – état neuf', centimes: 4590, venteLe: '2026-11-20T10:00:00Z', reference: '999000111', plateforme: 'Vinted', ...o });
  const cas = [
    ['franchise', regle.contenuFacture(cfg('franchise'), vente(), { numero: 'FA-2026-0001', emiseLe: Date.UTC(2026, 10, 21, 9) }), { ht: '45.90', tva: '0.00', cat: 'E' }],
    ['marge', regle.contenuFacture(cfg('marge'), vente(), { numero: 'FA-2026-0002', emiseLe: Date.UTC(2026, 10, 21, 9) }), { ht: '45.90', tva: '0.00', cat: 'E' }],
    ['tva20', regle.contenuFacture(cfg('normal'), vente({ centimes: 9999 }), { numero: 'FA-2026-0003', emiseLe: Date.UTC(2026, 10, 21, 9) }), { ht: '83.33', tva: '16.66', cat: 'S' }],
    ['avoir', regle.contenuFacture(cfg('franchise'), vente(), { numero: 'AV-2026-0001', emiseLe: Date.UTC(2026, 10, 22, 9), type: 'avoir', origine: 'FA-2026-0001' }), { ht: '45.90', tva: '0.00', cat: 'E' }],
    ['lot', regle.contenuFacture(cfg('normal'), vente({ centimes: 10000, lignes: [{ designation: 'Paire A', centimes: 3333 }, { designation: 'Paire B', centimes: 6667 }] }), { numero: 'FA-2026-0004', emiseLe: Date.UTC(2026, 10, 21, 9) }), { ht: '83.33', tva: '16.67', cat: 'S' }],
    ['belgique', regle.contenuFacture(cfg('franchise'), vente({ acheteur: { nom: 'Luc Inventé', adresse: 'Rue Fictive 3\n1000 Bruxelles\nBelgique', email: '' } }), { numero: 'FA-2026-0005', emiseLe: Date.UTC(2026, 10, 21, 9) }), { ht: '45.90', tva: '0.00', cat: 'E', pays: 'BE' }],
  ];
  for (const [nom, c, att] of cas) {
    const x = cii.ciiDepuisContenu(c);
    if (!x.ok) { dit(false, `X5 ${nom} : pas de XML (${x.raison})`); continue; }
    const v = (re) => (re.exec(x.xml) || [])[1];
    dit(v(/<ram:TaxBasisTotalAmount>([^<]+)</) === att.ht && v(/<ram:TaxTotalAmount currencyID="EUR">([^<]+)</) === att.tva && v(/<ram:SpecifiedTradeSettlementHeaderMonetarySummation>[\s\S]*?<ram:GrandTotalAmount>([^<]+)</) === (Math.abs(c.totaux.ttc) / 100).toFixed(2), `X5 ${nom} : montants du XML ≠ instantané`);
    dit(v(/<ram:ApplicableHeaderTradeSettlement>[\s\S]*?<ram:CategoryCode>([^<]+)</) === att.cat, `X5 ${nom} : catégorie de TVA`);
    if (att.pays) dit(/<ram:BuyerTradeParty>[\s\S]*?<ram:CountryID>BE</.test(x.xml), `X5 ${nom} : pays lu`);
    if (nom === 'avoir') dit(/<ram:TypeCode>381</.test(x.xml) && /<ram:IssuerAssignedID>FA-2026-0001</.test(x.xml), 'X5 avoir : type 381 et facture d’origine');
    if (nom === 'marge') dit(/VATEX-EU-F/.test(x.xml) && /Biens d'occasion|Biens d&apos;occasion/.test(x.xml), 'X5 marge : VATEX-EU-F et mention');
    const fx = path.join(tmp, nom + '.xml'); fs.writeFileSync(fx, x.xml);
    const r1 = verifierXsd(fx, 'EN 16931'); if (r1 === null) nonVerifie.add('XSD'); else dit(!r1, `X2 ${nom} : XSD — ${r1}`);
    const r2 = verifierSchematron(fx, tmp); if (r2 === null) nonVerifie.add('schématron'); else dit(!r2, `X3 ${nom} : schématron — ${r2}`);
    const oct = await pdf.pdfFacture(c);
    const fp = path.join(tmp, nom + '.pdf'); fs.writeFileSync(fp, oct); pdfsRecus[nom] = oct;
    const emb = await xmlEmbarque(oct);
    dit(emb && emb.xml === x.xml, `X1 ${nom} : XML embarqué absent ou différent`);
    dit(emb && emb.relation === '/Alternative' && emb.af, `X1 ${nom} : relation Alternative / AF`);
    if (['franchise', 'tva20', 'avoir'].includes(nom) || mutation) { const r3 = verifierPdfA(fp); if (r3 === null) nonVerifie.add('veraPDF'); else dit(!r3, `X4 ${nom} : PDF/A-3B — ${r3}`); }
  }
  // Un pays illisible ⇒ AUCUN XML, et le PDF reste (sans pièce jointe).
  const inconnu = regle.contenuFacture(cfg('franchise'), vente({ acheteur: { nom: 'Ana Fictive', adresse: 'Calle Inventada 4\n28001 Ciudad\nNarnia', email: '' } }), { numero: 'FA-2026-0006', emiseLe: Date.UTC(2026, 10, 21, 9) });
  const xi = cii.ciiDepuisContenu(inconnu);
  dit(!xi.ok && /pays/.test(xi.raison || ''), 'X5 pays inconnu ⇒ pas de XML');
  const pi = await pdf.pdfFacture(inconnu);
  dit(pi && pi.length > 1000 && (await xmlEmbarque(pi)) === null, 'X5 pays inconnu ⇒ PDF simple, sans XML');

  // La facture d'une VENTE (BASIC WL, src/facturationElectronique.js).
  const ligne = { id: 'vinted:999000111', plateforme: 'Vinted', ts: Date.UTC(2026, 10, 25, 12), eur: 45.9, titre: 'Baskets inventées', dateVente: '2026-11-20T10:00:00Z' };
  const vend = { nom: 'Jean Exemple', siren: '732829320', siret: '73282932000074', adresse: '1 rue de l’Essai', codePostal: '35000', ville: 'Rennes', mention: fe.MENTION_293B };
  const f = fe.factureDepuisVente(ligne, { numero: 'FX-2026-0001', emiseLe: Date.UTC(2026, 10, 26, 9) });
  const octV = await fe.pdfFacturX(f, vend);
  const fpV = path.join(tmp, 'vente.pdf'); fs.writeFileSync(fpV, octV);
  const embV = await xmlEmbarque(octV);
  dit(embV && embV.xml === fe.xmlFacturX(f, vend), 'X1 vente : XML BASIC WL embarqué');
  const fxV = path.join(tmp, 'vente.xml'); fs.writeFileSync(fxV, fe.xmlFacturX(f, vend));
  const rv = verifierXsd(fxV, 'BASIC WL'); if (rv === null) nonVerifie.add('XSD'); else dit(!rv, `X2 vente : XSD BASIC WL — ${rv}`);
  const rp = verifierPdfA(fpV); if (rp === null) nonVerifie.add('veraPDF'); else dit(!rp, `X4 vente : PDF/A-3B — ${rp}`);
  // ── RÉCEPTION (F1–F4) : une facture fournisseur déposée ─────────────────────
  // F1. un Factur-X (PDF) est relu : numéro, date, fournisseur, SIREN, total, lignes ;
  const rf = await lire.lireFactureRecue(pdfsRecus.tva20 || new Uint8Array(), 'f.pdf');
  dit(rf.ok && rf.numero === 'FA-2026-0003' && rf.date === '2026-11-21' && rf.fournisseur.nom === 'Jean Exemple EI' && rf.fournisseur.siren === '732829320' && rf.ttc === 9999 && rf.tva === 1666 && rf.lignes.length === 1 && rf.aVerifier.length === 0, `F1 Factur-X relu : ${JSON.stringify(rf).slice(0, 200)}`);
  const ra = await lire.lireFactureRecue(pdfsRecus.avoir || new Uint8Array(), 'a.pdf');
  dit(ra.ok && ra.type === 'avoir', 'F1 un avoir se lit « avoir »');
  // F2. un UBL inventé ;
  const ubl = `<?xml version="1.0" encoding="UTF-8"?><Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:CustomizationID>urn:cen.eu:en16931:2017</cbc:CustomizationID><cbc:ID>INV-42</cbc:ID><cbc:IssueDate>2026-11-12</cbc:IssueDate><cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode><cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode><cac:AccountingSupplierParty><cac:Party><cac:PartyName><cbc:Name>Grossiste Fictif</cbc:Name></cac:PartyName><cac:PartyTaxScheme><cbc:CompanyID>FR00123456789</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Grossiste Fictif SAS</cbc:RegistrationName><cbc:CompanyID>123456789</cbc:CompanyID></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty><cac:AccountingCustomerParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>Jean Exemple EI</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty><cac:TaxTotal><cbc:TaxAmount currencyID="EUR">50.00</cbc:TaxAmount></cac:TaxTotal><cac:LegalMonetaryTotal><cbc:TaxExclusiveAmount currencyID="EUR">250.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="EUR">300.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="EUR">300.00</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="EUR">250.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Lot de 5 paires</cbc:Name></cac:Item></cac:InvoiceLine></Invoice>`;
  const ru = await lire.lireFactureRecue(new Uint8Array(Buffer.from(ubl)), 'f.xml');
  dit(ru.ok && ru.syntaxe === 'ubl' && ru.numero === 'INV-42' && ru.date === '2026-11-12' && ru.fournisseur.nom === 'Grossiste Fictif SAS' && ru.fournisseur.siren === '123456789' && ru.ttc === 30000 && ru.tva === 5000 && ru.lignes[0].designation === 'Lot de 5 paires', `F2 UBL relu : ${JSON.stringify(ru).slice(0, 200)}`);
  // F3. « rien lu » ≠ « rien » : un PDF sans XML, un XML quelconque ⇒ ok:false et la raison ;
  const simple = await lire.lireFactureRecue(pi, 's.pdf');
  dit(!simple.ok && /factur-x\.xml/.test(simple.raison), 'F3 PDF sans XML ⇒ refus dit');
  dit(!(await lire.lireFactureRecue(new Uint8Array(Buffer.from('<root/>')), 'x.xml')).ok, 'F3 XML quelconque ⇒ refus');
  // F4. l'achat proposé : unique juste ; 50 achats du même montant ⇒ « plusieurs », jamais un lien.
  const p1 = lire.achatsPourFacture(ru, [{ id: 'gros:1', centimes: 30000, jour: '2026-11-10' }, { id: 'hors:2', centimes: 30000, jour: '2026-10-01' }, { id: 'hors:3', centimes: 29999, jour: '2026-11-10' }]);
  dit(p1.etat === 'unique' && p1.candidats[0].id === 'gros:1', 'F4 achat proposé : le bon (montant exact, dans la fenêtre)');
  const p50 = lire.achatsPourFacture(ru, Array.from({ length: 50 }, (_, i) => ({ id: 'hors:' + i, centimes: 30000, jour: '2026-11-11' })));
  dit(p50.etat === 'plusieurs', 'F4 50 achats identiques ⇒ plusieurs, rien pré-choisi');
  dit(lire.achatsPourFacture({ ...ru, devise: 'USD' }, [{ id: 'gros:1', centimes: 30000, jour: '2026-11-10' }]).etat === 'aucun', 'F4 autre devise ⇒ jamais proposé');
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  return { ko, nonVerifie: [...nonVerifie] };
}

(async () => {
  if (process.argv.some((x) => x === '--prouve' || x.startsWith('--prouve='))) {
    let bon = true;
    const seules = (process.argv.find((x) => x.startsWith('--prouve=')) || '').split('=')[1];
    for (const m of Object.keys(MUTATIONS).filter((k) => !seules || seules.split(',').includes(k))) {
      let r; try { r = await run(m); } catch (e) { r = { ko: ['erreur ' + e.message], nonVerifie: [] }; }
      console.log(`${r.ko.length ? 'ROUGE' : 'VERT (mauvais)'}  --mutation=${m}${r.ko.length ? '  · ' + r.ko[0].slice(0, 160) : ''}`);
      if (!r.ko.length) bon = false;
    }
    console.log(bon ? '\nPROUVÉ : chaque mutation rougit.' : '\nÉCHEC : une mutation passe.');
    process.exit(bon ? 0 : 1);
  }
  const m = arg('mutation');
  const { ko, nonVerifie } = await run(m);
  if (ko.length) { console.log(`✗ audit-facturx${m ? ' (mutation ' + m + ')' : ''} : ${ko.length} écart(s)`); ko.forEach((x) => console.log('  · ' + x)); process.exit(1); }
  if (nonVerifie.length) { console.log(`◐ audit-facturx : structure juste, NON VÉRIFIÉ par les validateurs officiels (${nonVerifie.join(', ')}) — voir l'en-tête du script`); process.exit(2); }
  console.log('✓ audit-facturx : XML EN 16931 et BASIC WL valides (XSD + schématron), PDF/A-3B (veraPDF), XML embarqué identique, montants de l’instantané');
})();
