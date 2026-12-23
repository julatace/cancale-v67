// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { valeurSue } from '../sommeConnue.js';
import { b64ToBytes, fmtDate, logoFacture, xmlEsc } from '../App.jsx';


// ⟦← App.jsx #1⟧
// (12 nov., revue fin) Le prix d'une facture : lu (« 12,50 » compris), sinon AUCUNE facture
// (jamais une facture à 0 € : l'appelant dit l'erreur).
function prixFactureLu(inv){
  const v = valeurSue(inv && inv.sellPrice);
  if (v == null || !(v > 0)) throw new Error('prix de vente pas lu — aucune facture');
  return v;
}
function factureCII(inv, ent){
  const total=prixFactureLu(inv).toFixed(2);
  const d=new Date(inv.saleDate); const ymd=isNaN(d)?String(inv.saleDate||'').replace(/-/g,''):`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  const siret=String(ent.siret||'').replace(/\s/g,'');
  const buyer=inv.buyerName||inv.buyerEmail||'Client';
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${xmlEsc(inv.number)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${xmlEsc(ymd)}</udt:DateTimeString></ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>1</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>${xmlEsc(inv.itemName||'Article')}</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${total}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">1</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>E</ram:CategoryCode><ram:RateApplicablePercent>0</ram:RateApplicablePercent></ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${total}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${xmlEsc(ent.companyName||'')}</ram:Name>
        ${siret?`<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${xmlEsc(siret)}</ram:ID></ram:SpecifiedLegalOrganization>`:''}
        <ram:PostalTradeAddress><ram:CountryID>FR</ram:CountryID><ram:LineOne>${xmlEsc(ent.companyAddress||'')}</ram:LineOne></ram:PostalTradeAddress>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty><ram:Name>${xmlEsc(buyer)}</ram:Name>${inv.buyerAddress?`<ram:PostalTradeAddress><ram:CountryID>FR</ram:CountryID><ram:LineOne>${xmlEsc(inv.buyerAddress)}</ram:LineOne></ram:PostalTradeAddress>`:''}</ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery/>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>0.00</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:ExemptionReason>${xmlEsc(ent.tvaMention||'TVA non applicable, art. 293 B du CGI')}</ram:ExemptionReason>
        <ram:BasisAmount>${total}</ram:BasisAmount>
        <ram:CategoryCode>E</ram:CategoryCode>
        <ram:RateApplicablePercent>0</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${total}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${total}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">0.00</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${total}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${total}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}
// XMP Factur-X (identification PDF/A-3 + schéma d'extension fx) — permet aux
// outils (Indy…) de reconnaître la facture électronique embarquée.
function facturxXMP(inv){
  const t=xmlEsc('Facture '+(inv.number||''));
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${t}</rdf:li></rdf:Alt></dc:title></rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
   <pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource">
    <pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema>
    <pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI>
    <pdfaSchema:prefix>fx</pdfaSchema:prefix>
    <pdfaSchema:property><rdf:Seq>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentFileName</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>Name of the embedded XML invoice file</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentType</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>INVOICE</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>Version</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The version of the Factur-X standard</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>ConformanceLevel</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The conformance level of the embedded XML</pdfaProperty:description></rdf:li>
    </rdf:Seq></pdfaSchema:property>
   </rdf:li></rdf:Bag></pdfaExtension:schemas>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}
// Génère le VRAI fichier Factur-X : un PDF de la facture AVEC le XML EN16931
// embarqué (nom normalisé `factur-x.xml`, relation « Alternative ») + le XMP
// d'identification. Un seul fichier, lisible à l'œil ET par la machine.
// ⚠️ Format Factur-X respecté (embarquement + XMP) ; la conformité PDF/A-3 stricte
// (polices embarquées, profil ICC) n'est pas certifiée par un validateur ici.
// Construit les OCTETS du PDF Factur-X (facture + XML EN16931 embarqué) SANS le
// télécharger — factorisé pour pouvoir aussi le fusionner avec un bordereau à
// l'impression (voir printBordAndInvoice). generateFacturXPdf en dessous ne fait
// que l'envelopper + déclencher le téléchargement.
async function buildFacturXBytes(inv, ent){
  const { PDFDocument, StandardFonts, rgb, PDFName, AFRelationship } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  {
    const page = pdf.addPage([595.28, 841.89]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const W=595.28, M=50, dark=rgb(0.13,0.13,0.13), gray=rgb(0.42,0.42,0.42), green=rgb(0.15,0.66,0.36);
    const T=(t,x,y,{s=10,b=false,c=dark,right=false}={})=>{ const f=b?bold:font; const str=String(t==null?'':t); const w=f.widthOfTextAtSize(str,s); page.drawText(str,{x:right?x-w:x,y,size:s,font:f,color:c}); };
    const eur=prixFactureLu(inv).toFixed(2).replace('.',',')+'\u00a0€';
    try{
      let logoSrc=logoFacture(ent);
      const m=/^data:image\/(png|jpe?g);base64,(.+)$/i.exec(String(logoSrc||''));
      if(m){ const img=/png/i.test(m[1])?await pdf.embedPng(b64ToBytes(m[2])):await pdf.embedJpg(b64ToBytes(m[2])); const dim=img.scale(1); const h=62,w=h*(dim.width/dim.height||1); page.drawImage(img,{x:W-M-Math.min(w,90),y:762,width:Math.min(w,90),height:h}); }
    }catch(_){}
    let y=792;
    T('FACTURE',M,y,{s:26,b:true}); y-=20;
    T('# '+(inv.number||''),M,y,{s:11,c:gray}); y-=15;
    T('Date : '+fmtDate(inv.saleDate),M,y,{s:10,c:gray});
    y-=34;
    const colB=W-M-210;
    T('DE :',M,y,{s:8.5,b:true,c:gray}); T('CLIENT :',colB,y,{s:8.5,b:true,c:gray}); y-=15;
    T(ent.companyName||'',M,y,{s:11,b:true}); T(inv.buyerName||inv.buyerEmail||'Client',colB,y,{s:11,b:true}); y-=13;
    T(ent.companyType||'',M,y,{s:9,c:gray}); if(inv.buyerAddress) T(String(inv.buyerAddress).slice(0,46),colB,y,{s:9,c:gray}); y-=12;
    T(String(ent.companyAddress||'').slice(0,52),M,y,{s:9,c:gray}); y-=12;
    if(ent.siret) T('SIRET : '+ent.siret,M,y,{s:9,c:gray});
    y-=36;
    page.drawRectangle({x:M,y:y-5,width:W-2*M,height:20,color:rgb(0.95,0.96,0.97)});
    T('Objet',M+6,y+1,{s:9,b:true}); T('Qté',350,y+1,{s:9,b:true}); T('P.U. HT',455,y+1,{s:9,b:true,right:true}); T('Montant',W-M-6,y+1,{s:9,b:true,right:true});
    y-=22;
    T(String(inv.itemName||'Article').slice(0,52),M+6,y,{s:10}); T('1',350,y,{s:10}); T(eur,455,y,{s:10,right:true}); T(eur,W-M-6,y,{s:10,right:true});
    y-=8; page.drawLine({start:{x:M,y},end:{x:W-M,y},thickness:0.5,color:rgb(0.85,0.85,0.85)});
    y-=22;
    T('Total :',W-M-140,y,{s:12,b:true}); T(eur,W-M-6,y,{s:12,b:true,right:true}); y-=16;
    T('Montant payé :',W-M-140,y,{s:9,c:gray}); T(eur,W-M-6,y,{s:9,c:gray,right:true}); y-=18;
    T(ent.tvaMention||'TVA non applicable, art. 293 B du CGI',W-M-6,y,{s:9,c:gray,right:true}); y-=24;
    T('Facture acquittée',W-M-6,y,{s:12,b:true,c:green,right:true}); y-=44;
    if(inv.vintedNumber){ T('Transaction Vinted n°'+inv.vintedNumber,M,y,{s:9,c:gray}); y-=13; }
    T(ent.footer||'Merci pour votre achat !',M,y,{s:9,c:gray});
    T('Facture electronique - Factur-X (XML EN16931 embarque)',M,40,{s:7.5,c:gray});
    const xml=factureCII(inv, ent);
    const bytes=new TextEncoder().encode(xml);
    await pdf.attach(bytes,'factur-x.xml',{ mimeType:'text/xml', description:'Facture electronique Factur-X', creationDate:new Date(), modificationDate:new Date(), afRelationship:AFRelationship.Alternative });
    pdf.setTitle('Facture '+(inv.number||'')); pdf.setAuthor(ent.companyName||''); pdf.setSubject('Facture'); pdf.setProducer('VRM'); pdf.setCreator('VRM');
    try{ const stream=pdf.context.stream(facturxXMP(inv),{Type:'Metadata',Subtype:'XML'}); const ref=pdf.context.register(stream); pdf.catalog.set(PDFName.of('Metadata'),ref); }catch(_){}
  }
  return await pdf.save({ useObjectStreams:false });
}
export { buildFacturXBytes };
