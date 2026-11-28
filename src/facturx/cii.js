// ════════════════════════════════════════════════════════════════════════════
//  FACTUR-X : LE XML CII, PROFIL EN 16931, DEPUIS L'INSTANTANÉ D'UNE FACTURE PRO
//  (28 nov., lot banque-factures)
// ════════════════════════════════════════════════════════════════════════════
// « Ma facture » (Argent → Factures) émet un INSTANTANÉ (`contenuFacture`,
// src/facturePro/regle.js) : tout ce que le PDF dessine. Le XML ne lit RIEN
// d'autre — mêmes lignes, mêmes centimes, mêmes mentions — : le PDF et la
// machine disent la même facture.
// Profil EN 16931 (« COMFORT ») : la norme européenne complète, celle qu'acceptent
// les trois formats du socle de la réforme (Factur-X, UBL, CII).
// Validé contre le schéma XSD ET le schématron EN 16931 du paquet officiel
// Factur-X 1.07 (scripts/audit-facturx.cjs) — jamais supposé valide.
//
// ── LES CHOIX, ET POURQUOI ──────────────────────────────────────────────────
// · Franchise (art. 293 B) : catégorie de TVA « E » (exonérée), taux 0, et la
//   mention mot pour mot en motif d'exonération (BR-E-10).
// · Régime de la marge : catégorie « E » + code VATEX-EU-F (« biens d'occasion »,
//   liste CEF) et la mention « Biens d'occasion » ; AUCUN montant de TVA (art.
//   297 E) — exactement ce que dit le PDF.
// · TVA classique : catégorie « S » au taux choisi ; montant de TVA = celui de
//   l'instantané (TTC − HT, au centime).
// · Facture acquittée (vente payée d'avance) : déjà payé = total, reste 0.
// · Un avoir : type 381, montants POSITIFS (le sens est porté par le type), la
//   facture annulée en référence (BT-25) ; déjà remboursé (le PDF le dit) ⇒ reste 0.
// · L'acheteur : son nom et son adresse tels que l'instantané les porte ; le pays
//   n'est écrit que s'il est LU (une ligne « Belgique » ⇒ BE) — sinon France, qui
//   est la règle de l'instantané (une adresse sans pays est française).
//   Un pays écrit qu'on ne sait pas coder ⇒ PAS de XML (jamais un faux pays).

const e = (s) => String(s == null ? '' : s)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
  .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const eur = (c) => (Math.abs(c) / 100).toFixed(2);
const ymd = (jj) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(jj || '')); return m ? `${m[3]}${m[2]}${m[1]}` : ''; };
const texte = (x) => (x && typeof x === 'object' ? '' : String(x == null ? '' : x));

export const NIVEAU_EN16931 = 'EN 16931';
export const GUIDELINE_EN16931 = 'urn:cen.eu:en16931:2017';
export const VATEX_MARGE = 'VATEX-EU-F';

const PAYS = { FRANCE: 'FR', BELGIQUE: 'BE', BELGIUM: 'BE', LUXEMBOURG: 'LU', ALLEMAGNE: 'DE', GERMANY: 'DE', DEUTSCHLAND: 'DE', ITALIE: 'IT', ITALY: 'IT', ITALIA: 'IT', ESPAGNE: 'ES', SPAIN: 'ES', ESPANA: 'ES', PORTUGAL: 'PT', 'PAYS BAS': 'NL', NETHERLANDS: 'NL', NEDERLAND: 'NL', AUTRICHE: 'AT', AUSTRIA: 'AT', IRLANDE: 'IE', IRELAND: 'IE', POLOGNE: 'PL', POLAND: 'PL', 'REPUBLIQUE TCHEQUE': 'CZ', TCHEQUIE: 'CZ', SUEDE: 'SE', SWEDEN: 'SE', DANEMARK: 'DK', DENMARK: 'DK', FINLANDE: 'FI', FINLAND: 'FI', GRECE: 'GR', GREECE: 'GR', LITUANIE: 'LT', LITHUANIA: 'LT', SUISSE: 'CH', SWITZERLAND: 'CH', 'ROYAUME UNI': 'GB', 'UNITED KINGDOM': 'GB', MONACO: 'MC', HONGRIE: 'HU', ROUMANIE: 'RO', CROATIE: 'HR', SLOVAQUIE: 'SK', SLOVENIE: 'SI', ESTONIE: 'EE', LETTONIE: 'LV' };
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim();

// L'adresse de l'instantané ([lignes]) ⇒ { lignes, cp, ville, pays } ou { erreur }.
export function adresseCii(lignes) {
  const L = (Array.isArray(lignes) ? lignes : []).map(texte).map((x) => x.trim()).filter(Boolean);
  let pays = 'FR';
  if (L.length >= 2 && !/\d/.test(L[L.length - 1])) {
    const code = PAYS[norm(L[L.length - 1])];
    if (code) { pays = code; L.pop(); }
    else if (L.length >= 3) return { erreur: `pays « ${L[L.length - 1]} » pas reconnu` };
  }
  let cp = '', ville = '';
  for (let i = L.length - 1; i >= 0; i--) {
    const m = /^([A-Z0-9][A-Z0-9 -]{2,9}?)\s+(\D.*)$/i.exec(L[i]);
    if (m && /\d/.test(m[1])) { cp = m[1].trim(); ville = m[2].trim(); L.splice(i, 1); break; }
  }
  return { lignes: L.slice(0, 3), cp, ville, pays };
}

const adresseXml = (a) => `<ram:PostalTradeAddress>${a.cp ? `<ram:PostcodeCode>${e(a.cp)}</ram:PostcodeCode>` : ''}${a.lignes[0] ? `<ram:LineOne>${e(a.lignes[0])}</ram:LineOne>` : ''}${a.lignes[1] ? `<ram:LineTwo>${e(a.lignes[1])}</ram:LineTwo>` : ''}${a.lignes[2] ? `<ram:LineThree>${e(a.lignes[2])}</ram:LineThree>` : ''}${a.ville ? `<ram:CityName>${e(a.ville)}</ram:CityName>` : ''}<ram:CountryID>${a.pays}</ram:CountryID></ram:PostalTradeAddress>`;

// Les identifiants légaux lus dans `vendeur.legal` (« SIRET 732 829 320 00074 », « TVA FR… »).
export function identifiantsVendeur(legal) {
  const L = (Array.isArray(legal) ? legal : []).map(texte);
  const s = L.map((l) => /^SIRE[NT] ([\d ]+)$/.exec(l)).find(Boolean);
  const chiffres = s ? s[1].replace(/\s/g, '') : '';
  const t = L.map((l) => /^TVA (FR[0-9A-Z]{2}\d{9})$/.exec(l)).find(Boolean);
  return { siren: chiffres.slice(0, 9), siret: chiffres.length === 14 ? chiffres : '', tva: t ? t[1] : '' };
}

// Rend { ok: true, xml, niveau } ou { ok: false, raison } — jamais un XML deviné.
export function ciiDepuisContenu(c) {
  if (!c || typeof c !== 'object') return { ok: false, raison: 'facture absente' };
  const avoir = c.type === 'avoir';
  const jourEmis = ymd(c.emiseJour), jourVente = ymd(c.venteJour);
  if (!jourEmis) return { ok: false, raison: "date d'émission illisible" };
  const v = c.vendeur || {}, a = c.acheteur || {};
  const id = identifiantsVendeur(v.legal);
  if (!/^\d{9}$/.test(id.siren)) return { ok: false, raison: 'SIREN du vendeur illisible' };
  const av = adresseCii(v.adresse); if (av.erreur) return { ok: false, raison: 'adresse du vendeur : ' + av.erreur };
  const aa = adresseCii(a.adresse); if (aa.erreur) return { ok: false, raison: "adresse de l'acheteur : " + aa.erreur };
  if (!texte(v.nom).trim() || !texte(a.nom).trim()) return { ok: false, raison: 'nom du vendeur ou de l’acheteur absent' };
  const T = c.totaux || {};
  if (!Number.isInteger(T.ttc) || !Number.isInteger(T.ht)) return { ok: false, raison: 'totaux illisibles' };
  const lignes = Array.isArray(c.lignes) ? c.lignes : [];
  if (!lignes.length || !lignes.every((l) => l && Number.isInteger(l.total) && Number.isInteger(l.unite) && l.quantite > 0)) return { ok: false, raison: 'lignes illisibles' };
  const regime = c.regime;
  if (!['franchise', 'marge', 'normal'].includes(regime)) return { ok: false, raison: 'régime de TVA inconnu' };
  const sommeLignes = lignes.reduce((s, l) => s + Math.abs(l.total), 0);
  if (sommeLignes !== Math.abs(T.ht)) return { ok: false, raison: 'la somme des lignes ne fait pas le total HT' };
  const tva = regime === 'normal' ? Math.abs(T.tva) : 0;
  if (regime === 'normal' && (!Number.isInteger(T.tva) || !(Number(c.taux) > 0))) return { ok: false, raison: 'TVA illisible' };
  if (Math.abs(T.ht) + tva !== Math.abs(T.ttc)) return { ok: false, raison: 'HT + TVA ≠ TTC' };
  const mentions = (Array.isArray(c.mentions) ? c.mentions : []).map(texte).filter(Boolean);
  const motif = regime === 'normal' ? '' : (mentions[0] || '');
  if (regime !== 'normal' && !motif) return { ok: false, raison: 'mention de TVA absente' };
  const taux = regime === 'normal' ? String(Number(c.taux)) : '0';
  const cat = regime === 'normal' ? 'S' : 'E';
  const taxeLigne = `<ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${cat}</ram:CategoryCode><ram:RateApplicablePercent>${taux}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`;
  const xmlLignes = lignes.map((l, i) => `
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>${e(texte(l.designation).slice(0, 400) || 'Article')}</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${eur(l.unite)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">${Number(l.quantite)}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        ${taxeLigne}
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${eur(l.total)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`).join('');
  const notes = [c.reference ? `${c.reference}` : '', ...mentions, texte(c.paiement)].filter(Boolean).map((n) => `<ram:IncludedNote><ram:Content>${e(n)}</ram:Content></ram:IncludedNote>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>${GUIDELINE_EN16931}</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${e(c.numero)}</ram:ID>
    <ram:TypeCode>${avoir ? '381' : '380'}</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${jourEmis}</udt:DateTimeString></ram:IssueDateTime>
    ${notes}
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>${xmlLignes}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${e(v.nom)}</ram:Name>
        <ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${id.siren}</ram:ID></ram:SpecifiedLegalOrganization>
        ${adresseXml(av)}
        ${v.email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${e(v.email)}</ram:URIID></ram:URIUniversalCommunication>` : ''}
        ${id.tva ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${id.tva}</ram:ID></ram:SpecifiedTaxRegistration>` : ''}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${e(a.nom)}</ram:Name>
        ${adresseXml(aa)}
        ${a.email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${e(a.email)}</ram:URIID></ram:URIUniversalCommunication>` : ''}
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery>${jourVente ? `
      <ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">${jourVente}</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent>` : ''}
    </ram:ApplicableHeaderTradeDelivery>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${eur(tva)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        ${motif ? `<ram:ExemptionReason>${e(motif)}</ram:ExemptionReason>` : ''}
        <ram:BasisAmount>${eur(T.ht)}</ram:BasisAmount>
        <ram:CategoryCode>${cat}</ram:CategoryCode>
        ${regime === 'marge' ? `<ram:ExemptionReasonCode>${VATEX_MARGE}</ram:ExemptionReasonCode>` : ''}
        <ram:RateApplicablePercent>${taux}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${eur(sommeLignes)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${eur(T.ht)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${eur(tva)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${eur(T.ttc)}</ram:GrandTotalAmount>
        <ram:TotalPrepaidAmount>${eur(T.ttc)}</ram:TotalPrepaidAmount>
        <ram:DuePayableAmount>0.00</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>${avoir && c.origine ? `
      <ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${e(c.origine)}</ram:IssuerAssignedID></ram:InvoiceReferencedDocument>` : ''}
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
  return { ok: true, xml, niveau: NIVEAU_EN16931 };
}
