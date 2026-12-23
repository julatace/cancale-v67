// ════════════════════════════════════════════════════════════════════════════
//  FACTUR-X : LE PDF/A-3 QUI PORTE LE XML (28 nov., lot banque-factures)
// ════════════════════════════════════════════════════════════════════════════
// Factur-X = un PDF/A-3 lisible + `factur-x.xml` (CII) embarqué. PDF/A-3 exige,
// entre autres (ISO 19005-3) : des polices EMBARQUÉES, un « OutputIntent » (profil
// de couleur), des métadonnées XMP identiques au dictionnaire Info, un /ID, et
// le fichier joint déclaré comme « fichier associé » (/AF, /AFRelationship).
//
// pdf-lib (déjà dans le projet) dessine la facture avec Helvetica, police
// STANDARD non embarquée. Sans nouvelle dépendance, on garde ce dessin et on
// REMPLACE, après coup, chaque police standard par Liberation Sans — police
// libre (OFL) aux MÊMES métriques qu'Helvetica, donc la mise en page ne bouge
// pas — embarquée en TrueType simple, encodage WinAnsi (le même que celui dont
// pdf-lib a codé le texte), avec ses vraies largeurs.
// La conformité est MESURÉE par veraPDF (scripts/audit-facturx.cjs), jamais
// supposée.

import { SRGB_ICC } from './srgb.js';
// Les polices (~370 Ko) ne se chargent qu'au moment de fabriquer un PDF (import à la demande).

export const b64Octets = (b64) => {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u;
};

// WinAnsi (PDF 1.7, annexe D) : les codes 0x80–0x9F ; le reste = Latin-1.
const WIN_80 = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
export const unicodeWinAnsi = (code) => (code >= 0x80 && code <= 0x9F ? WIN_80[code - 0x80] : code);

// ── LIRE UNE POLICE TRUETYPE (le strict nécessaire) ─────────────────────────
export function lireTtf(octets) {
  const u = octets; const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const n = dv.getUint16(4); const tables = {};
  for (let i = 0; i < n; i++) { const o = 12 + i * 16; const tag = String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]); tables[tag] = { off: dv.getUint32(o + 8), len: dv.getUint32(o + 12) }; }
  const T = (t) => { if (!tables[t]) throw new Error('table ' + t + ' absente'); return tables[t].off; };
  const head = T('head'), hhea = T('hhea'), hmtx = T('hmtx'), os2 = tables['OS/2'] ? T('OS/2') : null, post = T('post'), cmap = T('cmap');
  const upm = dv.getUint16(head + 18);
  const bbox = [dv.getInt16(head + 36), dv.getInt16(head + 38), dv.getInt16(head + 40), dv.getInt16(head + 42)];
  const ascent = dv.getInt16(hhea + 4), descent = dv.getInt16(hhea + 6), nhm = dv.getUint16(hhea + 34);
  const capHeight = os2 && dv.getUint16(os2) >= 2 ? dv.getInt16(os2 + 88) : ascent;
  const poids = os2 ? dv.getUint16(os2 + 4) : 400;
  const italique = dv.getInt32(post + 4) / 65536;
  // cmap (3,1) format 4
  const nt = dv.getUint16(cmap + 2); let sub = -1;
  for (let i = 0; i < nt; i++) { const p = dv.getUint16(cmap + 4 + i * 8), e = dv.getUint16(cmap + 6 + i * 8); if (p === 3 && e === 1) sub = cmap + dv.getUint32(cmap + 8 + i * 8); }
  if (sub < 0 || dv.getUint16(sub) !== 4) throw new Error('cmap (3,1) format 4 absente');
  const seg = dv.getUint16(sub + 6) / 2; const ends = sub + 14, starts = ends + seg * 2 + 2, deltas = starts + seg * 2, ranges = deltas + seg * 2;
  const glyphe = (cp) => {
    for (let i = 0; i < seg; i++) {
      const fin = dv.getUint16(ends + i * 2); if (cp > fin) continue;
      const deb = dv.getUint16(starts + i * 2); if (cp < deb) return 0;
      const delta = dv.getInt16(deltas + i * 2), ro = dv.getUint16(ranges + i * 2);
      if (!ro) return (cp + delta) & 0xFFFF;
      const g = dv.getUint16(ranges + i * 2 + ro + (cp - deb) * 2); return g ? (g + delta) & 0xFFFF : 0;
    }
    return 0;
  };
  const avance = (g) => dv.getUint16(hmtx + 4 * Math.min(g, nhm - 1));
  const k = 1000 / upm;
  return { upm, bbox: bbox.map((x) => Math.round(x * k)), ascent: Math.round(ascent * k), descent: Math.round(descent * k), capHeight: Math.round(capHeight * k), poids, italique, glyphe, largeur: (cp) => { const g = glyphe(cp); return g ? Math.round(avance(g) * k) : null; } };
}

// Le dictionnaire d'une police TrueType simple, encodage WinAnsi, codes 32–255.
function policeTrueType(doc, PL, octets, nom) {
  const { PDFName, PDFNumber } = PL;
  const f = lireTtf(octets);
  const widths = [];
  for (let c = 32; c <= 255; c++) { const cp = unicodeWinAnsi(c); const w = cp ? f.largeur(cp) : null; widths.push(w == null ? 0 : w); }
  const fichier = doc.context.flateStream(octets, { Length1: octets.length });
  const desc = doc.context.obj({
    Type: 'FontDescriptor', FontName: nom, Flags: 32,
    FontBBox: f.bbox, ItalicAngle: f.italique, Ascent: f.ascent, Descent: f.descent, CapHeight: f.capHeight,
    StemV: f.poids >= 600 ? 140 : 80, FontFile2: doc.context.register(fichier),
  });
  const dict = doc.context.obj({ Type: 'Font', Subtype: 'TrueType', BaseFont: nom, FirstChar: 32, LastChar: 255, Widths: widths.map((w) => PDFNumber.of(w)), FontDescriptor: doc.context.register(desc), Encoding: PDFName.of('WinAnsiEncoding') });
  return { dict, lu: f };
}

// Un caractère que Liberation ne sait pas dessiner (hors WinAnsi, ou absent) :
// l'appelant le remplace avant de l'écrire.
export function dessinableWinAnsi(ch) {
  const cp = ch.codePointAt(0);
  if (cp >= 32 && cp <= 126) return true;
  if (cp >= 0xA0 && cp <= 0xFF) return true;
  return WIN_80.includes(cp) && cp !== 0;
}

const iso = (d) => new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');
const xmlE = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
export function xmpFacturX({ titre, auteur, sujet, date, producteur, niveau, fichier = 'factur-x.xml', type = 'INVOICE' }) {
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlE(titre)}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>${xmlE(auteur)}</rdf:li></rdf:Seq></dc:creator><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlE(sujet)}</rdf:li></rdf:Alt></dc:description></rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>${xmlE(producteur)}</pdf:Producer></rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>${xmlE(producteur)}</xmp:CreatorTool><xmp:CreateDate>${iso(date)}</xmp:CreateDate><xmp:ModifyDate>${iso(date)}</xmp:ModifyDate><xmp:MetadataDate>${iso(date)}</xmp:MetadataDate></rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
   <pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource">
    <pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema>
    <pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI>
    <pdfaSchema:prefix>fx</pdfaSchema:prefix>
    <pdfaSchema:property><rdf:Seq>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentFileName</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The name of the embedded XML document</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentType</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The type of the hybrid document in capital letters, e.g. INVOICE or ORDER</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>Version</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The actual version of the standard applying to the embedded XML document</pdfaProperty:description></rdf:li>
     <rdf:li rdf:parseType="Resource"><pdfaProperty:name>ConformanceLevel</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The conformance level of the embedded XML document</pdfaProperty:description></rdf:li>
    </rdf:Seq></pdfaSchema:property>
   </rdf:li></rdf:Bag></pdfaExtension:schemas>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>${type}</fx:DocumentType><fx:DocumentFileName>${fichier}</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>${xmlE(niveau)}</fx:ConformanceLevel></rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

const hexId = (s) => { let h1 = 0x811c9dc5, h2 = 0x01000193; for (const ch of String(s)) { const c = ch.codePointAt(0); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0; } return [h1, h2, h1 ^ 0x9e3779b9, h2 ^ 0x7f4a7c15].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join(''); };

// Termine un document pdf-lib DÉJÀ DESSINÉ (polices standard Helvetica /
// Helvetica-Bold) en Factur-X PDF/A-3B. `polices` : { regulier: PDFFont, gras?: PDFFont }
// (les objets rendus par `embedFont`). `xml` : le CII (texte). Rend les octets.
export async function terminerFacturX(doc, PL, { polices, xml, niveau, titre, auteur, sujet, date, producteur = 'VRM' }) {
  const { PDFName, PDFHexString, PDFString, AFRelationship } = PL;
  const quand = new Date(date || Date.now());
  // 1. Les métadonnées Info (les mêmes que le XMP, au caractère près).
  doc.setTitle(titre); doc.setAuthor(auteur); doc.setSubject(sujet); doc.setProducer(producteur); doc.setCreator(producteur);
  doc.setCreationDate(quand); doc.setModificationDate(quand); doc.setKeywords([]);
  // 2. Le XML, fichier associé « Alternative » (profils BASIC, EN 16931).
  await doc.attach(new TextEncoder().encode(xml), 'factur-x.xml', { mimeType: 'text/xml', description: 'Factur-X', creationDate: quand, modificationDate: quand, afRelationship: AFRelationship.Alternative });
  // 3. Les polices : pdf-lib écrit ses polices standard au `flush` ; on remplace ensuite
  //    leur dictionnaire (même référence, même encodage) par Liberation Sans embarquée.
  await doc.flush();
  const { LIBERATION_SANS, LIBERATION_SANS_BOLD } = await import('./policeLiberation.js');
  const reg = b64Octets(LIBERATION_SANS), gras = b64Octets(LIBERATION_SANS_BOLD);
  if (polices && polices.regulier) doc.context.assign(polices.regulier.ref, policeTrueType(doc, PL, reg, 'LiberationSans').dict);
  if (polices && polices.gras) doc.context.assign(polices.gras.ref, policeTrueType(doc, PL, gras, 'LiberationSans-Bold').dict);
  // 4. OutputIntent sRGB.
  const icc = doc.context.flateStream(b64Octets(SRGB_ICC), { N: 3 });
  const oi = doc.context.obj({ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB'), Info: PDFString.of('sRGB IEC61966-2.1'), DestOutputProfile: doc.context.register(icc) });
  doc.catalog.set(PDFName.of('OutputIntents'), doc.context.obj([doc.context.register(oi)]));
  // 5. Le XMP (jamais compressé), et l'identifiant du fichier.
  const meta = doc.context.stream(new TextEncoder().encode(xmpFacturX({ titre, auteur, sujet, date: quand, producteur, niveau })), { Type: 'Metadata', Subtype: 'XML' });
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(meta));
  const id = hexId(`${titre}|${auteur}|${quand.toISOString()}|${xml.length}`);
  doc.context.trailerInfo.ID = doc.context.obj([PDFHexString.of(id), PDFHexString.of(id)]);
  return doc.save({ useObjectStreams: false, updateFieldAppearances: false });
}
