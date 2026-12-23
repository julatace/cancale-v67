// ════════════════════════════════════════════════════════════════════════════
//  FACTURES REÇUES : LIRE UNE FACTURE ÉLECTRONIQUE FOURNISSEUR (28 nov.)
// ════════════════════════════════════════════════════════════════════════════
// Depuis le 1er septembre 2026, toute entreprise doit pouvoir RECEVOIR des
// factures électroniques — et elles arrivent par SA plateforme agréée (VRM n'en
// est pas une). Ici : il dépose le fichier qu'il a téléchargé (Factur-X = PDF avec
// `factur-x.xml`, ou un XML CII, ou un XML UBL) ; VRM le LIT (numéro, date,
// fournisseur, montants, lignes), le range, et PROPOSE l'achat auquel il
// correspond — c'est SON clic qui relie (§5, même règle que le relevé bancaire).
// Rien n'est deviné : un champ absent est absent (« — »), un montant illisible
// rend la facture « à vérifier », jamais 0 €.
// Module PUR, hors `xmlDepuisPdf` (pdf-lib, chargé à la demande).

const sansNs = (x) => String(x || '');
const entites = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
// Le contenu du PREMIER élément de nom local `nom` (préfixe quelconque).
export function bloc(xml, nom) {
  const re = new RegExp(`<(?:[\\w.-]+:)?${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${nom}>`);
  const m = re.exec(sansNs(xml)); return m ? m[1] : '';
}
export const valeur = (xml, nom) => entites(bloc(xml, nom).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attribut = (xml, nom, attr) => { const m = new RegExp(`<(?:[\\w.-]+:)?${nom}\\s[^>]*${attr}="([^"]*)"`).exec(sansNs(xml)); return m ? m[1] : ''; };
const tous = (xml, nom) => { const re = new RegExp(`<(?:[\\w.-]+:)?${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${nom}>`, 'g'); return [...sansNs(xml).matchAll(re)].map((m) => m[1]); };
const centimes = (s) => { const t = String(s || '').trim(); if (!/^-?\d+(\.\d{1,4})?$/.test(t)) return null; const c = Math.round(Number(t) * 100); return Number.isSafeInteger(c) ? c : null; };
const jour = (s) => { const t = String(s || '').trim(); let m = /^(\d{4})(\d{2})(\d{2})$/.exec(t) || /^(\d{4})-(\d{2})-(\d{2})/.exec(t); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
const TYPES = { 380: 'facture', 381: 'avoir', 384: 'facture rectificative', 389: 'autofacture', 386: "facture d'acompte", 393: 'facture affacturée' };

export function syntaxeXml(xml) {
  const t = String(xml || '').slice(0, 3000);
  if (/CrossIndustryInvoice/.test(t)) return 'cii';
  if (/<(?:[\w.-]+:)?(Invoice|CreditNote)[\s>]/.test(t) && /oasis:names:specification:ubl/.test(t)) return 'ubl';
  return '';
}

// Rend { ok, syntaxe, numero, type, date, devise, fournisseur:{nom, siren, tva}, acheteur, ttc, du, tva, lignes[], profil, aVerifier[] }
export function lireFactureXml(xml) {
  const s = syntaxeXml(xml);
  if (!s) return { ok: false, raison: "Ce fichier XML n'est ni une facture CII (Factur-X) ni une facture UBL." };
  const r = { ok: true, syntaxe: s, aVerifier: [] };
  if (s === 'cii') {
    const doc = bloc(xml, 'ExchangedDocument');
    r.profil = valeur(bloc(xml, 'GuidelineSpecifiedDocumentContextParameter'), 'ID');
    r.numero = valeur(doc, 'ID');
    const tc = valeur(doc, 'TypeCode'); r.type = TYPES[tc] || (tc ? `type ${tc}` : '');
    r.date = jour(valeur(bloc(doc, 'IssueDateTime'), 'DateTimeString'));
    const v = bloc(xml, 'SellerTradeParty');
    r.fournisseur = { nom: valeur(v, 'Name'), siren: valeur(bloc(v, 'SpecifiedLegalOrganization'), 'ID'), tva: valeur(bloc(v, 'SpecifiedTaxRegistration'), 'ID') };
    r.acheteur = valeur(bloc(xml, 'BuyerTradeParty'), 'Name');
    const st = bloc(xml, 'ApplicableHeaderTradeSettlement');
    r.devise = valeur(st, 'InvoiceCurrencyCode');
    const som = bloc(st, 'SpecifiedTradeSettlementHeaderMonetarySummation');
    r.ttc = centimes(valeur(som, 'GrandTotalAmount'));
    r.du = centimes(valeur(som, 'DuePayableAmount'));
    r.tva = centimes(valeur(som, 'TaxTotalAmount'));
    r.lignes = tous(xml, 'IncludedSupplyChainTradeLineItem').map((l) => ({ designation: valeur(bloc(l, 'SpecifiedTradeProduct'), 'Name'), total: centimes(valeur(l, 'LineTotalAmount')) }));
  } else {
    const racine = /<(?:[\w.-]+:)?CreditNote[\s>]/.test(String(xml).slice(0, 3000)) ? 'avoir' : 'facture';
    r.profil = valeur(xml, 'CustomizationID');
    r.numero = valeur(xml.replace(/<(?:[\w.-]+:)?(AccountingSupplierParty|AccountingCustomerParty|InvoiceLine|CreditNoteLine|OrderReference|BillingReference|AdditionalDocumentReference)[\s\S]*?<\/(?:[\w.-]+:)?\1>/g, ''), 'ID');
    const tc = valeur(xml, 'InvoiceTypeCode') || valeur(xml, 'CreditNoteTypeCode');
    r.type = TYPES[tc] || racine;
    r.date = jour(valeur(xml, 'IssueDate'));
    const v = bloc(xml, 'AccountingSupplierParty');
    r.fournisseur = { nom: valeur(bloc(v, 'PartyLegalEntity'), 'RegistrationName') || valeur(bloc(v, 'PartyName'), 'Name'), siren: valeur(bloc(v, 'PartyLegalEntity'), 'CompanyID'), tva: valeur(bloc(v, 'PartyTaxScheme'), 'CompanyID') };
    const a = bloc(xml, 'AccountingCustomerParty');
    r.acheteur = valeur(bloc(a, 'PartyLegalEntity'), 'RegistrationName') || valeur(bloc(a, 'PartyName'), 'Name');
    r.devise = valeur(xml, 'DocumentCurrencyCode');
    const tot = bloc(xml, 'LegalMonetaryTotal');
    r.ttc = centimes(valeur(tot, 'TaxInclusiveAmount'));
    r.du = centimes(valeur(tot, 'PayableAmount'));
    const tt = tous(xml, 'TaxTotal').map((b) => centimes(valeur(b, 'TaxAmount'))).find((x) => x != null);
    r.tva = tt == null ? null : tt;
    r.lignes = [...tous(xml, 'InvoiceLine'), ...tous(xml, 'CreditNoteLine')].map((l) => ({ designation: valeur(bloc(l, 'Item'), 'Name'), total: centimes(valeur(l, 'LineExtensionAmount')) }));
    if (!r.devise) r.devise = attribut(tot, 'PayableAmount', 'currencyID');
  }
  if (!r.numero) r.aVerifier.push('numéro de facture absent');
  if (!r.date) r.aVerifier.push('date illisible');
  if (!r.fournisseur.nom) r.aVerifier.push('fournisseur sans nom');
  if (r.ttc == null) r.aVerifier.push('total illisible');
  if (r.devise && r.devise !== 'EUR') r.aVerifier.push(`autre devise (${r.devise}) — jamais convertie`);
  return r;
}

// Un PDF Factur-X / ZUGFeRD : le XML joint (Names → EmbeddedFiles). `null` = aucun.
const NOMS_XML = ['factur-x.xml', 'zugferd-invoice.xml', 'ZUGFeRD-invoice.xml', 'xrechnung.xml'];
export async function xmlDepuisPdf(octets, PL) {
  const { PDFDocument, PDFName, PDFArray, PDFDict, PDFRawStream, PDFString, PDFHexString, decodePDFRawStream } = PL || await import('pdf-lib');
  let doc; try { doc = await PDFDocument.load(octets, { updateMetadata: false, ignoreEncryption: true }); } catch (_) { return { erreur: 'PDF illisible' }; }
  const names = doc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
  const ef = names && names.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
  const arr = ef && ef.lookupMaybe(PDFName.of('Names'), PDFArray);
  if (!arr) return null;
  const trouves = [];
  for (let i = 0; i + 1 < arr.size(); i += 2) {
    const nom = arr.lookup(i); const n = nom instanceof PDFString || nom instanceof PDFHexString ? nom.decodeText() : '';
    try {
      const spec = arr.lookup(i + 1, PDFDict);
      const st = spec.lookup(PDFName.of('EF'), PDFDict).lookup(PDFName.of('F'), PDFRawStream);
      trouves.push({ nom: n, xml: new TextDecoder('utf-8').decode(decodePDFRawStream(st).decode()) });
    } catch (_) { /* pièce jointe illisible : on passe */ }
  }
  const bon = trouves.find((t) => NOMS_XML.includes(t.nom)) || trouves.find((t) => /\.xml$/i.test(t.nom) && syntaxeXml(t.xml));
  return bon || null;
}

// Un fichier déposé ⇒ la facture lue. `octets` Uint8Array.
export async function lireFactureRecue(octets, nom = '', PL) {
  const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets || []);
  if (!u.length) return { ok: false, raison: 'Le fichier est vide.' };
  if (u.length > 10 * 1024 * 1024) return { ok: false, raison: 'Le fichier dépasse 10 Mo.' };
  const estPdf = u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46;
  if (estPdf) {
    const x = await xmlDepuisPdf(u, PL);
    if (!x) return { ok: false, raison: "Ce PDF ne contient pas de données de facture électronique (pas de factur-x.xml) : c'est une facture « papier » numérisée. Joins-la à l'achat comme une pièce, depuis la fiche de l'achat." };
    if (x.erreur) return { ok: false, raison: 'Ce PDF est illisible.' };
    const r = lireFactureXml(x.xml);
    return r.ok ? { ...r, format: 'Factur-X (PDF)', fichierXml: x.nom } : r;
  }
  const texte = new TextDecoder('utf-8').decode(u).replace(/^﻿/, '');
  const r = lireFactureXml(texte);
  return r.ok ? { ...r, format: r.syntaxe === 'cii' ? 'CII (XML)' : 'UBL (XML)' } : r;
}

// La proposition : les achats dont le montant est EXACTEMENT le total TTC et dont
// la date tombe de 10 jours avant à 3 jours après la facture. Unique ⇒ proposé ;
// plusieurs ⇒ la liste, rien pré-choisi ; aucun ⇒ rien. Jamais un lien.
export function achatsPourFacture(facture, achats) {
  if (!facture || facture.ttc == null || !(facture.ttc > 0) || (facture.devise && facture.devise !== 'EUR')) return { etat: 'aucun', candidats: [] };
  const t = Date.parse((facture.date || '') + 'T12:00:00Z');
  if (!Number.isFinite(t) || !Array.isArray(achats)) return { etat: Array.isArray(achats) ? 'aucun' : 'pasSu', candidats: [] };
  const c = achats.filter((a) => a && a.centimes === facture.ttc && Number.isFinite(Date.parse(a.jour + 'T12:00:00Z'))).filter((a) => { const d = (t - Date.parse(a.jour + 'T12:00:00Z')) / 86400000; return d >= -3 && d <= 10; });
  return { etat: c.length === 1 ? 'unique' : c.length ? 'plusieurs' : 'aucun', candidats: c.slice(0, 12) };
}
