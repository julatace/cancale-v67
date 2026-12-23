// ── LES PETITS TEXTES DES SIMULATIONS DE LA PAGE D'ACCUEIL (1er déc., accueil-public) ─────────────────────
// Cinq langues, rangées ICI (avec le morceau des simulations, chargé à part) pour ne rien ajouter au fichier
// d'entrée de la page : les titres et phrases de chaque simulation, eux, viennent des dictionnaires (tr()).
// ⚠️ DONNÉES INVENTÉES, cohérentes avec le mode « Voir en exemple » de l'app (src/exempleDonnees.js) : aucun nom,
// aucune adresse, aucun n° réel — « Acheteur n° 1042 », un relais « Exemple », un n° de colis et un code-barres
// fabriqués, invalides. Le dépôt et la page sont publics.
const T = {
  fr: {
    exemple: 'Exemple · données inventées', nouvelleVente: 'Nouvelle vente', acheteur: 'Acheteur n° 1042', aEnvoyer: 'À envoyer',
    expediteur: 'Expéditeur', destinataire: 'Destinataire', vendeur: 'Vendeur n° 217', relaisDest: 'Point relais Exemple n° 0457',
    adresseVendeur: '12 rue de l’Exemple · 99999 Villexemple', adresseRelais: '8 avenue Fictive · 99998 Bourg-Fictif', poids: 'Poids 0,8 kg', colis: 'N° de colis',
    article: 'Nike Cortez blanche et rouge T40', annonce: 'Annonce', vente: 'Vente', achat: 'Achat', memePhoto: 'même photo',
    memeTransaction: 'même n° de transaction', transaction: 'Transaction n° 62000', venduLe: 'vendue le 24 nov.', achatNo: 'Achat n° 92010',
    payeLe: 'payé le 2 nov.', prixVente: 'Vente', prixAchat: 'Achat', frais: 'Frais', benefice: 'Bénéfice', mois: ['oct.', 'nov.', 'déc.'],
    vendueVersee: (v, p) => `vendue le ${v} · reçue le ${p}`, dateVersement: 'Daté au jour où l’argent est reçu', totalMois: 'Reçu en novembre',
    urssaf: 'URSSAF (12,4 %)', enRoute: 'En route vers le point relais', auPoint: 'Arrivé au point relais', relais: 'Relais Exemple',
    relaisAdresse: '12 rue de l’Exemple · Villexemple', code: 'Code de retrait', garde: 'À retirer avant le 5 déc.', qr: 'QR à montrer au comptoir',
  },
  en: {
    exemple: 'Example · made-up data', nouvelleVente: 'New sale', acheteur: 'Buyer no. 1042', aEnvoyer: 'To send',
    expediteur: 'Sender', destinataire: 'Recipient', vendeur: 'Seller no. 217', relaisDest: 'Example pickup point no. 0457',
    adresseVendeur: '12 Example Street · 99999 Villexemple', adresseRelais: '8 Fictive Avenue · 99998 Bourg-Fictif', poids: 'Weight 0.8 kg', colis: 'Parcel no.',
    article: 'Nike Cortez white and red size 40', annonce: 'Listing', vente: 'Sale', achat: 'Purchase', memePhoto: 'same photo',
    memeTransaction: 'same transaction no.', transaction: 'Transaction no. 62000', venduLe: 'sold on 24 Nov', achatNo: 'Purchase no. 92010',
    payeLe: 'paid on 2 Nov', prixVente: 'Sale', prixAchat: 'Purchase', frais: 'Fees', benefice: 'Profit', mois: ['Oct', 'Nov', 'Dec'],
    vendueVersee: (v, p) => `sold ${v} · received ${p}`, dateVersement: 'Dated on the day the money is received', totalMois: 'Received in November',
    urssaf: 'URSSAF (12.4%)', enRoute: 'On its way to the pickup point', auPoint: 'At the pickup point', relais: 'Example pickup point',
    relaisAdresse: '12 Example Street · Villexemple', code: 'Pickup code', garde: 'Collect before 5 Dec', qr: 'QR to show at the counter',
  },
  es: {
    exemple: 'Ejemplo · datos inventados', nouvelleVente: 'Nueva venta', acheteur: 'Comprador n.º 1042', aEnvoyer: 'Por enviar',
    expediteur: 'Remitente', destinataire: 'Destinatario', vendeur: 'Vendedor n.º 217', relaisDest: 'Punto de recogida Ejemplo n.º 0457',
    adresseVendeur: '12 calle del Ejemplo · 99999 Villexemple', adresseRelais: '8 avenida Ficticia · 99998 Bourg-Fictif', poids: 'Peso 0,8 kg', colis: 'N.º de paquete',
    article: 'Nike Cortez blanca y roja T40', annonce: 'Anuncio', vente: 'Venta', achat: 'Compra', memePhoto: 'misma foto',
    memeTransaction: 'mismo n.º de transacción', transaction: 'Transacción n.º 62000', venduLe: 'vendida el 24 nov.', achatNo: 'Compra n.º 92010',
    payeLe: 'pagada el 2 nov.', prixVente: 'Venta', prixAchat: 'Compra', frais: 'Gastos', benefice: 'Beneficio', mois: ['oct.', 'nov.', 'dic.'],
    vendueVersee: (v, p) => `vendida el ${v} · recibida el ${p}`, dateVersement: 'Fechado el día en que se recibe el dinero', totalMois: 'Cobrado en noviembre',
    urssaf: 'URSSAF (12,4 %)', enRoute: 'En camino al punto de recogida', auPoint: 'En el punto de recogida', relais: 'Punto Ejemplo',
    relaisAdresse: '12 calle del Ejemplo · Villexemple', code: 'Código de recogida', garde: 'Recoger antes del 5 dic.', qr: 'QR para mostrar en el mostrador',
  },
  it: {
    exemple: 'Esempio · dati inventati', nouvelleVente: 'Nuova vendita', acheteur: 'Acquirente n. 1042', aEnvoyer: 'Da spedire',
    expediteur: 'Mittente', destinataire: 'Destinatario', vendeur: 'Venditore n. 217', relaisDest: 'Punto di ritiro Esempio n. 0457',
    adresseVendeur: '12 via dell’Esempio · 99999 Villexemple', adresseRelais: '8 viale Fittizio · 99998 Bourg-Fictif', poids: 'Peso 0,8 kg', colis: 'N. pacco',
    article: 'Nike Cortez bianca e rossa T40', annonce: 'Annuncio', vente: 'Vendita', achat: 'Acquisto', memePhoto: 'stessa foto',
    memeTransaction: 'stesso n. di transazione', transaction: 'Transazione n. 62000', venduLe: 'venduta il 24 nov.', achatNo: 'Acquisto n. 92010',
    payeLe: 'pagato il 2 nov.', prixVente: 'Vendita', prixAchat: 'Acquisto', frais: 'Spese', benefice: 'Guadagno', mois: ['ott.', 'nov.', 'dic.'],
    vendueVersee: (v, p) => `venduta il ${v} · ricevuta il ${p}`, dateVersement: 'Datato al giorno in cui ricevi i soldi', totalMois: 'Ricevuto a novembre',
    urssaf: 'URSSAF (12,4 %)', enRoute: 'In viaggio verso il punto di ritiro', auPoint: 'Arrivato al punto di ritiro', relais: 'Punto Esempio',
    relaisAdresse: '12 via dell’Esempio · Villexemple', code: 'Codice di ritiro', garde: 'Da ritirare entro il 5 dic.', qr: 'QR da mostrare al banco',
  },
  de: {
    exemple: 'Beispiel · erfundene Daten', nouvelleVente: 'Neuer Verkauf', acheteur: 'Käufer Nr. 1042', aEnvoyer: 'Zu versenden',
    expediteur: 'Absender', destinataire: 'Empfänger', vendeur: 'Verkäufer Nr. 217', relaisDest: 'Paketshop Beispiel Nr. 0457',
    adresseVendeur: 'Beispielstraße 12 · 99999 Villexemple', adresseRelais: 'Fiktivallee 8 · 99998 Bourg-Fictif', poids: 'Gewicht 0,8 kg', colis: 'Paket-Nr.',
    article: 'Nike Cortez weiß-rot Gr. 40', annonce: 'Anzeige', vente: 'Verkauf', achat: 'Einkauf', memePhoto: 'gleiches Foto',
    memeTransaction: 'gleiche Transaktionsnr.', transaction: 'Transaktion Nr. 62000', venduLe: 'verkauft am 24. Nov.', achatNo: 'Einkauf Nr. 92010',
    payeLe: 'bezahlt am 2. Nov.', prixVente: 'Verkauf', prixAchat: 'Einkauf', frais: 'Gebühren', benefice: 'Gewinn', mois: ['Okt.', 'Nov.', 'Dez.'],
    vendueVersee: (v, p) => `verkauft ${v} · erhalten ${p}`, dateVersement: 'Auf den Tag des Geldeingangs datiert', totalMois: 'Erhalten im November',
    urssaf: 'URSSAF (12,4 %)', enRoute: 'Unterwegs zum Paketshop', auPoint: 'Im Paketshop angekommen', relais: 'Paketshop Beispiel',
    relaisAdresse: 'Beispielstraße 12 · Villexemple', code: 'Abholcode', garde: 'Abholen bis 5. Dez.', qr: 'QR am Schalter zeigen',
  },
};
export const textesSimulations = (langue) => T[langue] || T.fr;
