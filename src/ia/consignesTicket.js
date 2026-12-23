// src/ia/consignesTicket.js — (23 déc., train app 6) la consigne donnée au modèle pour lire un ticket de caisse
// (src/ticketLecture.js). Elle s'adresse au MODÈLE, pas au vendeur : hors traduction, comme les autres consignes de src/ia/.
export const CONSIGNE_TICKET = "Tu lis la photo d'un ticket de caisse. Rends chaque ligne d'article avec son libellé et son prix tels qu'ils sont écrits, "
  + "la quantité seulement si elle est écrite, le total payé, la date d'achat (JJ/MM/AAAA) et le nom du magasin. "
  + "N'invente rien : ce qui n'est pas écrit vaut null. Aucune ligne de sous-total, TVA, paiement, rendu ou remise dans les lignes.";
