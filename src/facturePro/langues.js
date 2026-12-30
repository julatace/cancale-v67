// ════════════════════════════════════════════════════════════════════════════
//  LA LANGUE DE LA FACTURE — choisie par la DESTINATION de l'acheteur (1er déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « Quand j'envoie une facture, tu ne dois pas me demander si elle
// est en anglais : regarde la localisation de l'acheteur et traduis la facture selon la
// destination. »
//
// ── LA RÈGLE (`langueFacture`) ───────────────────────────────────────────────
// 1. le pays de l'ADRESSE DE LIVRAISON lue dans l'e-mail de vente Vinted Pro (mesuré le
//    1er déc. sur la vraie base, 32 ventes Pro : la forme est « rue, n°, ville, CP,
//    [code pays,] pays » ; le dernier morceau est TOUJOURS le nom du pays dans SA langue —
//    France, Italia, Nederland, España, Belgique / België, Portugal — et le code ISO est
//    là 23 fois sur 32) ;
// 2. sinon le pays de l'acheteur sur Vinted (`buyer.country_code` de la transaction de CE
//    n°, présent sur 1 475 transactions sur 1 476 : FR, IT, NL, DE, ES, BE, IE, PT, AT, LU) ;
// 3. sinon la langue du VENDEUR (celle de VRM), dite « pays pas su » — jamais une
//    supposition présentée comme sûre.
// Pays → langue : FR → fr, ES → es, IT → it, DE et AT → de, tout autre pays → en.
// C'est un CHOIX PROPOSÉ : la puce de la feuille d'envoi le montre et se change d'un
// toucher ; le serveur suit la même règle quand rien n'est choisi (envoi automatique).
//
// ── POURQUOI LE FRANÇAIS RESTE SUR LA FACTURE ───────────────────────────────
// La raison est écrite en tête de ./anglais.js (loi n° 94-665 art. 2, QE n° 2838,
// fiche F31411) : une facture émise en France doit être en français, une traduction est
// permise à côté, « aussi lisible ». Une facture traduite est donc « français / langue de
// l'acheteur », à la même taille ; les mentions légales restent MOT POUR MOT en
// français, suivies de leur traduction. Une facture pour la France est en français seul.
//
// Module PUR : l'aperçu, le PDF (./pdf.js), l'e-mail (./regle.js) et le serveur lisent
// la MÊME table.
import { EN, MENTIONS_EN, paiementEn } from './anglais.js';

export const LANGUES_FACTURE = ['fr', 'en', 'es', 'it', 'de'];
export const langueFactureValide = (l) => (LANGUES_FACTURE.includes(l) ? l : null);
// Le nom de chaque langue, écrit dans SA langue (la puce le montre tel quel).
export const NOM_LANGUE = { fr: 'Français', en: 'English', es: 'Español', it: 'Italiano', de: 'Deutsch' };

// ── LES LIBELLÉS FIXES (le français → la traduction) ─────────────────────────
// Les traductions suivent les termes de la directive 2006/112/CE dans chaque langue
// (art. 226 : « factura », « fattura », « Rechnung » ; art. 226-14 pour la marge).
export const ES = {
  FACTURE: 'FACTURA', AVOIR: 'NOTA DE ABONO', "Date d'émission": 'Fecha de emisión', 'Émise le': 'Emitida el',
  'Annule la facture': 'Anula la factura', VENDEUR: 'VENDEDOR', Vendeur: 'Vendedor', 'FACTURÉ À': 'FACTURADO A',
  'Facturé à': 'Facturado a', CLIENT: 'CLIENTE', 'Date de la vente': 'Fecha de la venta', Nature: 'Naturaleza',
  'Livraison de biens': 'Entrega de bienes', 'Référence': 'Referencia', 'Désignation': 'Descripción', 'Qté': 'Cant.',
  'Prix unit. HT': 'Precio unit. sin IVA', 'Prix unitaire': 'Precio unitario', 'Total HT': 'Total sin IVA', Total: 'Total',
  TVA: 'IVA', 'non applicable': 'no aplicable', 'Total TTC': 'Total con IVA', 'Total TTC à rembourser': 'Total con IVA a reembolsar',
  'Net à payer': 'Total a pagar', 'Total à payer': 'Total a pagar', 'Montant à rembourser': 'Importe a reembolsar',
};
export const IT = {
  FACTURE: 'FATTURA', AVOIR: 'NOTA DI CREDITO', "Date d'émission": 'Data di emissione', 'Émise le': 'Emessa il',
  'Annule la facture': 'Annulla la fattura', VENDEUR: 'VENDITORE', Vendeur: 'Venditore', 'FACTURÉ À': 'INTESTATA A',
  'Facturé à': 'Intestata a', CLIENT: 'CLIENTE', 'Date de la vente': 'Data della vendita', Nature: 'Natura',
  'Livraison de biens': 'Cessione di beni', 'Référence': 'Riferimento', 'Désignation': 'Descrizione', 'Qté': 'Q.tà',
  'Prix unit. HT': 'Prezzo unit. IVA escl.', 'Prix unitaire': 'Prezzo unitario', 'Total HT': 'Imponibile', Total: 'Totale',
  TVA: 'IVA', 'non applicable': 'non applicabile', 'Total TTC': 'Totale IVA incl.', 'Total TTC à rembourser': 'Totale IVA incl. da rimborsare',
  'Net à payer': 'Netto a pagare', 'Total à payer': 'Totale da pagare', 'Montant à rembourser': 'Importo da rimborsare',
};
export const DE = {
  FACTURE: 'RECHNUNG', AVOIR: 'STORNORECHNUNG', "Date d'émission": 'Rechnungsdatum', 'Émise le': 'Ausgestellt am',
  'Annule la facture': 'Storniert die Rechnung', VENDEUR: 'VERKÄUFER', Vendeur: 'Verkäufer', 'FACTURÉ À': 'RECHNUNG AN',
  'Facturé à': 'Rechnung an', CLIENT: 'KUNDE', 'Date de la vente': 'Verkaufsdatum', Nature: 'Art',
  'Livraison de biens': 'Lieferung von Waren', 'Référence': 'Referenz', 'Désignation': 'Beschreibung', 'Qté': 'Menge',
  'Prix unit. HT': 'Einzelpreis netto', 'Prix unitaire': 'Einzelpreis', 'Total HT': 'Gesamt netto', Total: 'Gesamt',
  TVA: 'MwSt.', 'non applicable': 'nicht anwendbar', 'Total TTC': 'Gesamt brutto', 'Total TTC à rembourser': 'Gesamt brutto zu erstatten',
  'Net à payer': 'Zu zahlen', 'Total à payer': 'Zu zahlen', 'Montant à rembourser': 'Erstattungsbetrag',
};
// Les mots du nouveau dessin (1er déc.) : le détail de l'article et le tampon « payée ».
// (30 déc., e-mail B2) « Remboursé le », « Voir mon avoir », « articles » (un lot), « Avoir de » (FA-…) ; puis l'e-mail en cases : « Payée », « Remboursé », « Vendu par », « N° de facture », « Émise le » — la carte de l'e-mail (./emailCarte.js).
// (30 déc., facture au logo VRM) « Émise par », « Facture générée avec » (VRM), « Paiement et mentions légales ».
const MOTS = {
  fr: { Marque: 'Marque', Taille: 'Taille', Couleur: 'Couleur', 'État': 'État', 'N°': 'N°', 'PAYÉE': 'PAYÉE', Numéro: 'Numéro', 'Pièce jointe': 'Pièce jointe', 'en pièce jointe (PDF)': 'en pièce jointe (PDF)', Facture: 'Facture', Avoir: 'Avoir', 'Voir ma facture': 'Voir ma facture', 'Total payé': 'Total payé', 'Payée le': 'Payée le', 'Montant remboursé': 'Montant remboursé', 'Votre facture': 'Votre facture', 'Votre avoir': 'Votre avoir', 'Date d’émission': 'Date d’émission', 'Article': 'Article', 'Facture d’origine': 'Facture d’origine', 'PDF joint': 'PDF joint', 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.': 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.', 'Émise par': 'Émise par', 'Facture générée avec': 'Facture générée avec', 'Paiement et mentions légales': 'Paiement et mentions légales', 'Remboursé le': 'Remboursé le', 'Voir mon avoir': 'Voir mon avoir', 'articles': 'articles', 'Avoir de': 'Avoir de', 'Payée': 'Payée', 'Remboursé': 'Remboursé', 'Vendu par': 'Vendu par', 'N° de facture': 'N° de facture', 'Émise le': 'Émise le' },
  en: { Marque: 'Brand', Taille: 'Size', Couleur: 'Colour', 'État': 'Condition', 'N°': 'Ref.', 'PAYÉE': 'PAID', Numéro: 'Number', 'Pièce jointe': 'Attachment', 'en pièce jointe (PDF)': 'attached (PDF)', Facture: 'Invoice', Avoir: 'Credit note', 'Voir ma facture': 'View my invoice', 'Total payé': 'Total paid', 'Payée le': 'Paid on', 'Montant remboursé': 'Amount refunded', 'Votre facture': 'Your invoice', 'Votre avoir': 'Your credit note', 'Date d’émission': 'Issue date', 'Article': 'Item', 'Facture d’origine': 'Original invoice', 'PDF joint': 'PDF attached', 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.': 'A question about this document? Reply to this email to reach the shop.', 'Émise par': 'Issued by', 'Facture générée avec': 'Invoice generated with', 'Paiement et mentions légales': 'Payment and legal notices', 'Remboursé le': 'Refunded on', 'Voir mon avoir': 'View my credit note', 'articles': 'items', 'Avoir de': 'Credit note for', 'Payée': 'Paid', 'Remboursé': 'Refunded', 'Vendu par': 'Sold by', 'N° de facture': 'Invoice no.', 'Émise le': 'Issued on' },
  es: { Marque: 'Marca', Taille: 'Talla', Couleur: 'Color', 'État': 'Estado', 'N°': 'Ref.', 'PAYÉE': 'PAGADA', Numéro: 'Número', 'Pièce jointe': 'Archivo adjunto', 'en pièce jointe (PDF)': 'adjunta (PDF)', Facture: 'Factura', Avoir: 'Nota de abono', 'Voir ma facture': 'Ver mi factura', 'Total payé': 'Total pagado', 'Payée le': 'Pagada el', 'Montant remboursé': 'Importe reembolsado', 'Votre facture': 'Su factura', 'Votre avoir': 'Su nota de abono', 'Date d’émission': 'Fecha de emisión', 'Article': 'Artículo', 'Facture d’origine': 'Factura original', 'PDF joint': 'PDF adjunto', 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.': '¿Alguna pregunta sobre este documento? Responda a este correo para contactar con la tienda.', 'Émise par': 'Emitida por', 'Facture générée avec': 'Factura generada con', 'Paiement et mentions légales': 'Pago y menciones legales', 'Remboursé le': 'Reembolsado el', 'Voir mon avoir': 'Ver mi nota de abono', 'articles': 'artículos', 'Avoir de': 'Abono de', 'Payée': 'Pagada', 'Remboursé': 'Reembolsado', 'Vendu par': 'Vendido por', 'N° de facture': 'N.º de factura', 'Émise le': 'Emitida el' },
  it: { Marque: 'Marca', Taille: 'Taglia', Couleur: 'Colore', 'État': 'Condizioni', 'N°': 'Rif.', 'PAYÉE': 'PAGATA', Numéro: 'Numero', 'Pièce jointe': 'Allegato', 'en pièce jointe (PDF)': 'in allegato (PDF)', Facture: 'Fattura', Avoir: 'Nota di credito', 'Voir ma facture': 'Vedi la mia fattura', 'Total payé': 'Totale pagato', 'Payée le': 'Pagata il', 'Montant remboursé': 'Importo rimborsato', 'Votre facture': 'La sua fattura', 'Votre avoir': 'La sua nota di credito', 'Date d’émission': 'Data di emissione', 'Article': 'Articolo', 'Facture d’origine': 'Fattura originale', 'PDF joint': 'PDF allegato', 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.': 'Una domanda su questo documento? Risponda a questa e-mail per contattare il negozio.', 'Émise par': 'Emessa da', 'Facture générée avec': 'Fattura generata con', 'Paiement et mentions légales': 'Pagamento e note legali', 'Remboursé le': 'Rimborsato il', 'Voir mon avoir': 'Vedi la mia nota di credito', 'articles': 'articoli', 'Avoir de': 'Nota di credito per', 'Payée': 'Pagata', 'Remboursé': 'Rimborsato', 'Vendu par': 'Venduto da', 'N° de facture': 'N. fattura', 'Émise le': 'Emessa il' },
  de: { Marque: 'Marke', Taille: 'Größe', Couleur: 'Farbe', 'État': 'Zustand', 'N°': 'Ref.', 'PAYÉE': 'BEZAHLT', Numéro: 'Nummer', 'Pièce jointe': 'Anhang', 'en pièce jointe (PDF)': 'im Anhang (PDF)', Facture: 'Rechnung', Avoir: 'Stornorechnung', 'Voir ma facture': 'Meine Rechnung ansehen', 'Total payé': 'Bezahlter Betrag', 'Payée le': 'Bezahlt am', 'Montant remboursé': 'Erstatteter Betrag', 'Votre facture': 'Ihre Rechnung', 'Votre avoir': 'Ihre Stornorechnung', 'Date d’émission': 'Ausstellungsdatum', 'Article': 'Artikel', 'Facture d’origine': 'Ursprüngliche Rechnung', 'PDF joint': 'PDF im Anhang', 'Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.': 'Eine Frage zu diesem Dokument? Antworten Sie auf diese E-Mail, um den Shop zu erreichen.', 'Émise par': 'Ausgestellt von', 'Facture générée avec': 'Rechnung erstellt mit', 'Paiement et mentions légales': 'Zahlung und Pflichtangaben', 'Remboursé le': 'Erstattet am', 'Voir mon avoir': 'Meine Stornorechnung ansehen', 'articles': 'Artikel', 'Avoir de': 'Storno zu', 'Payée': 'Bezahlt', 'Remboursé': 'Erstattet', 'Vendu par': 'Verkauft von', 'N° de facture': 'Rechnungsnr.', 'Émise le': 'Ausgestellt am' },
};
export const TABLES = { en: { ...EN }, es: ES, it: IT, de: DE };
for (const l of ['en', 'es', 'it', 'de']) Object.assign(TABLES[l], MOTS[l]);

// Les mentions légales : le texte français EXACT (./regle.js) → sa traduction.
const MENTIONS = {
  en: MENTIONS_EN,
  es: {
    'TVA non applicable, art. 293 B du CGI': 'IVA no aplicable, artículo 293 B del Código General de Impuestos francés (CGI)',
    "Régime particulier – Biens d'occasion (art. 297 A du CGI)": 'Régimen especial – Bienes de ocasión (artículo 297 A del Código General de Impuestos francés)',
  },
  it: {
    'TVA non applicable, art. 293 B du CGI': 'IVA non applicabile, articolo 293 B del Codice generale delle imposte francese (CGI)',
    "Régime particulier – Biens d'occasion (art. 297 A du CGI)": "Regime del margine – Beni d'occasione (articolo 297 A del Codice generale delle imposte francese)",
  },
  de: {
    'TVA non applicable, art. 293 B du CGI': 'MwSt. nicht anwendbar, Artikel 293 B des französischen Steuergesetzbuchs (CGI)',
    "Régime particulier – Biens d'occasion (art. 297 A du CGI)": 'Differenzbesteuerung – Gebrauchtgegenstände (Artikel 297 A des französischen Steuergesetzbuchs)',
  },
};
export const mentionTraduite = (m, langue) => ((MENTIONS[langue] || {})[m] || '');

// La phrase de paiement (la date et la plateforme viennent de l'instantané ; la mention
// libre du vendeur n'est PAS traduite).
export function paiementTraduit({ type, venteJour, plateforme, langue }) {
  if (langue === 'en') return paiementEn({ type, venteJour, plateforme });
  const via = plateforme ? { es: ` vía ${plateforme}`, it: ` tramite ${plateforme}`, de: ` über ${plateforme}` }[langue] : '';
  if (type === 'avoir') return { es: 'Importe reembolsado al comprador.', it: "Importo rimborsato all'acquirente.", de: 'Betrag an den Käufer erstattet.' }[langue] || '';
  return { es: `Factura pagada el ${venteJour}${via}.`, it: `Fattura pagata il ${venteJour}${via}.`, de: `Rechnung bezahlt am ${venteJour}${via}.` }[langue] || '';
}

// L'état d'un article tel que Vinted l'écrit (vocabulaire fixe, mesuré le 1er déc. : « Très
// bon état », « Bon état », « Satisfaisant », « Neuf sans étiquette » ; « Neuf avec
// étiquette » existe aussi). Une valeur hors vocabulaire reste telle quelle.
const ETATS = {
  'neuf avec étiquette': { en: 'New with tags', es: 'Nuevo con etiquetas', it: 'Nuovo con cartellino', de: 'Neu mit Etikett' },
  'neuf sans étiquette': { en: 'New without tags', es: 'Nuevo sin etiquetas', it: 'Nuovo senza cartellino', de: 'Neu ohne Etikett' },
  'très bon état': { en: 'Very good', es: 'Muy bueno', it: 'Ottime condizioni', de: 'Sehr gut' },
  'bon état': { en: 'Good', es: 'Bueno', it: 'Buone condizioni', de: 'Gut' },
  satisfaisant: { en: 'Satisfactory', es: 'Satisfactorio', it: 'Discrete condizioni', de: 'Zufriedenstellend' },
};
export const etatTraduit = (v, langue) => { const t = ETATS[String(v || '').trim().toLowerCase()]; return (t && t[langue]) || ''; };

// ── LE TEXTE D'UN LIBELLÉ ────────────────────────────────────────────────────
// « français / traduction », le français d'abord, la même taille. Français seul pour une
// facture française, ou quand le libellé n'a pas de traduction (jamais un trou).
export const trad = (fr, langue) => (langue && langue !== 'fr' && TABLES[langue] && TABLES[langue][fr]) || '';
export const biL = (fr, langue) => { const t = trad(fr, langue); return t ? `${fr} / ${t}` : fr; };

// La traduction FIGÉE dans un instantané, quelle que soit sa forme : `anglais` (factures
// d'avant le 1er déc., et toujours pour l'anglais : un instantané anglais garde la forme
// connue) ou `traduction` (espagnol, italien, allemand). null ⇒ facture en français seul.
export function tradDe(c) {
  if (!c) return null;
  if (c.traduction && LANGUES_FACTURE.includes(c.traduction.langue) && c.traduction.langue !== 'fr') return c.traduction;
  if (c.anglais) return { langue: 'en', ...c.anglais };
  return null;
}
export const langueDe = (c) => { const t = tradDe(c); return t ? t.langue : 'fr'; };
// La phrase de paiement traduite d'un instantané (un avoir dit « remboursé »).
export const paiementDe = (c) => { const t = tradDe(c); if (!t) return ''; return c.type === 'avoir' ? paiementTraduit({ type: 'avoir', langue: t.langue }) : String(t.paiement || ''); };
// Ce que l'instantané garde (posé par `contenuFacture`, ./regle.js).
export function traductionContenuL({ mentions = [], venteJour = '', plateforme = '', langue }) {
  return {
    v: 1, langue,
    mentions: mentions.map((m) => mentionTraduite(m, langue)),
    paiement: paiementTraduit({ type: 'facture', venteJour, plateforme, langue }),
    nature: trad('Livraison de biens', langue),
  };
}

// ── L'E-MAIL : le message par défaut, dans la langue de l'acheteur PUIS en français ──
export const MESSAGE_DEFAUT_L = {
  es: 'Hola {prenom}:\nAdjuntamos su factura {numero} de {montant}.\n\nGracias,\n{boutique}',
  it: 'Buongiorno {prenom},\nin allegato la sua fattura {numero} di {montant}.\n\nGrazie,\n{boutique}',
  de: 'Hallo {prenom},\nanbei Ihre Rechnung {numero} über {montant}.\n\nVielen Dank,\n{boutique}',
};
// (7 déc., fix-mails-cycle) L'AVOIR a son propre message par défaut : avant, l'acheteur lisait « la facture AV-… pour
// votre achat », comme s'il devait payer encore. {origine} = la facture que l'avoir annule.
// (14 déc.) Court, comme la facture : le bonjour, UNE phrase, la signature.
export const MESSAGE_DEFAUT_AVOIR_L = {
  fr: 'Bonjour {prenom},\nVoici l’avoir {numero}, qui annule la facture {origine}. Montant remboursé : {montant}.\n\nCordialement,\n{boutique}',
  en: 'Hello {prenom},\nHere is credit note {numero}, which cancels invoice {origine}. Amount refunded: {montant}.\n\nKind regards,\n{boutique}',
  es: 'Hola {prenom}:\nAdjuntamos la nota de abono {numero}, que anula la factura {origine}. Importe reembolsado: {montant}.\n\nUn saludo,\n{boutique}',
  it: 'Buongiorno {prenom},\nin allegato la nota di credito {numero}, che annulla la fattura {origine}. Importo rimborsato: {montant}.\n\nCordiali saluti,\n{boutique}',
  de: 'Hallo {prenom},\nanbei die Stornorechnung {numero}, die die Rechnung {origine} aufhebt. Erstatteter Betrag: {montant}.\n\nMit freundlichen Grüßen,\n{boutique}',
};
export const mot = (fr, langue) => (MOTS[langue] && MOTS[langue][fr]) || fr;

// ── LE PAYS DE L'ACHETEUR ────────────────────────────────────────────────────
// Le nom du pays, en majuscules sans accents → son code ISO. Chaque pays dans SA langue
// (forme de l'e-mail Vinted), en français et en anglais.
const PAYS = {
  FRANCE: 'FR', ITALIA: 'IT', ITALIE: 'IT', ITALY: 'IT', ESPANA: 'ES', ESPAGNE: 'ES', SPAIN: 'ES',
  DEUTSCHLAND: 'DE', ALLEMAGNE: 'DE', GERMANY: 'DE', OSTERREICH: 'AT', AUTRICHE: 'AT', AUSTRIA: 'AT',
  NEDERLAND: 'NL', 'PAYS BAS': 'NL', NETHERLANDS: 'NL', 'BELGIQUE BELGIE': 'BE', 'BELGIE BELGIQUE': 'BE', BELGIQUE: 'BE', BELGIE: 'BE', BELGIUM: 'BE',
  PORTUGAL: 'PT', LUXEMBOURG: 'LU', LETZEBUERG: 'LU', IRELAND: 'IE', IRLANDE: 'IE', EIRE: 'IE',
  'UNITED KINGDOM': 'GB', 'ROYAUME UNI': 'GB', POLSKA: 'PL', POLOGNE: 'PL', POLAND: 'PL', CESKO: 'CZ', 'CESKA REPUBLIKA': 'CZ',
  SLOVENSKO: 'SK', MAGYARORSZAG: 'HU', ROMANIA: 'RO', ROUMANIE: 'RO', SVERIGE: 'SE', SUEDE: 'SE', DANMARK: 'DK', DANEMARK: 'DK',
  SUOMI: 'FI', FINLANDE: 'FI', LIETUVA: 'LT', LATVIJA: 'LV', EESTI: 'EE', HRVATSKA: 'HR', SLOVENIJA: 'SI', ELLADA: 'GR', GRECE: 'GR',
};
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
// L'adresse de l'e-mail Vinted (une ligne, morceaux séparés par des virgules) OU l'adresse
// remise en lignes (`adresseVintedLisible`) ⇒ le code ISO du pays, ou '' (pas su).
// Le code ISO écrit par Vinted (« …, IT, Italia ») passe d'abord ; sinon le nom du pays en
// dernier morceau. Une adresse sans pays reconnu ⇒ '' — jamais « France » par défaut.
export function paysAdresse(brut) {
  const parts = String(brut || '').split(/\s*[,\n]\s*/).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return '';
  const dern = parts[parts.length - 1]; const avant = parts[parts.length - 2];
  if (/\d/.test(dern)) return '';
  const nom = PAYS[norm(dern)] || '';
  if (/^[A-Z]{2}$/.test(avant) && (!nom || nom === avant)) return avant;
  return nom;
}
export const langueDuPays = (cc) => {
  const c = String(cc || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return null;
  return c === 'FR' ? 'fr' : c === 'ES' ? 'es' : c === 'IT' ? 'it' : (c === 'DE' || c === 'AT') ? 'de' : 'en';
};
// LA RÈGLE. `pays` : le pays de l'adresse de livraison ; `paysVinted` : celui de l'acheteur
// sur Vinted (transaction) ; `langueVendeur` : la langue de VRM. Rend { langue, source, pays }.
// source : 'adresse' · 'vinted' · 'vendeur' (pays pas su : la langue du vendeur, dite).
export function langueFacture({ pays = '', paysVinted = '', langueVendeur = 'fr' } = {}) {
  const a = langueDuPays(pays);
  if (a) return { langue: a, source: 'adresse', pays: String(pays).toUpperCase() };
  const v = langueDuPays(paysVinted);
  if (v) return { langue: v, source: 'vinted', pays: String(paysVinted).toUpperCase() };
  return { langue: langueFactureValide(langueVendeur) || 'fr', source: 'vendeur', pays: '' };
}

// ── LE DÉTAIL DE L'ARTICLE ───────────────────────────────────────────────────
// La marque et la couleur se lisent dans LES MOTS du titre du vendeur (pas une identité :
// un libellé qu'il voit et corrige avant d'envoyer) ; la taille et l'état viennent de la
// transaction de CE n° (Vinted). Rien d'autre n'est déduit.
const MARQUES = ['New Balance', 'Under Armour', 'Air Jordan', 'Le Coq Sportif', 'Sergio Tacchini', 'Onitsuka Tiger', 'On Running', 'Nike', 'Adidas', 'Asics',
  'Jordan', 'Puma', 'Reebok', 'Vans', 'Converse', 'Lacoste', 'Salomon', 'Brooks', 'Hoka', 'Mizuno', 'Fila', 'Saucony', 'Veja', 'Timberland',
  'Dr. Martens', 'Birkenstock', 'Ugg', 'Kappa', 'Diadora', 'Ellesse', 'Karhu', 'Autry', 'Golden Goose', 'Stone Island', 'Carhartt', 'Ralph Lauren'];
const COULEURS = ['blanc cassé', 'bleu marine', 'vert kaki', 'beige', 'noir', 'noire', 'blanc', 'blanche', 'gris', 'grise', 'bleu', 'bleue', 'rouge', 'vert', 'verte',
  'marron', 'rose', 'jaune', 'kaki', 'crème', 'bordeaux', 'marine', 'argent', 'doré', 'or', 'camel', 'taupe', 'sable', 'ivoire',
  'black', 'white', 'grey', 'gray', 'blue', 'red', 'green', 'brown', 'pink', 'yellow', 'cream', 'navy', 'silver', 'gold', 'sand', 'bone'];
const motEntier = (t, m) => new RegExp(`(^|[^\\p{L}])${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'iu').test(t);
export const marqueDuTitre = (titre) => { const t = String(titre || ''); return MARQUES.find((m) => motEntier(t, m)) || ''; };
export const couleurDuTitre = (titre) => {
  const t = String(titre || '');
  const trouvees = COULEURS.filter((c) => motEntier(t, c));
  const longues = trouvees.filter((c) => !trouvees.some((d) => d !== c && d.includes(c)));
  return longues.slice(0, 2).join(' / ');
};
const court = (v, n = 60) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// Ce que l'instantané garde du détail : des chaînes courtes, rien de vide.
export function detailsPropres(d) {
  if (!d || typeof d !== 'object') return null;
  const o = {};
  for (const k of ['marque', 'couleur', 'taille', 'etat', 'numero']) { const v = court(d[k], k === 'numero' ? 12 : 60); if (v) o[k] = v; }
  return Object.keys(o).length ? o : null;
}
// Les morceaux à écrire : [[libellé français, valeur, traduction du libellé, valeur traduite]].
export function morceauxDetails(details, langue) {
  const d = details || {}; const out = [];
  const pousse = (fr, v, vt = '') => { if (v) out.push({ fr, t: trad(fr, langue), v, vt }); };
  pousse('Marque', d.marque); pousse('Taille', d.taille); pousse('Couleur', d.couleur);
  pousse('État', d.etat, langue && langue !== 'fr' ? etatTraduit(d.etat, langue) : ''); pousse('N°', d.numero);
  return out;
}
// Une ligne de texte : « Marque / Brand : Nike · Taille / Size : 43 · … ».
export const texteDetails = (details, langue) => morceauxDetails(details, langue)
  .map((m) => `${m.t ? `${m.fr} / ${m.t}` : m.fr} : ${m.vt && m.vt !== m.v ? `${m.v} / ${m.vt}` : m.v}`).join('  ·  ');
