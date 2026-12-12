// ══════════════════════════════════════════════════════════════════════════════
// LE STATUT D'UNE COMMANDE VINTED, QUELLE QUE SOIT SA LANGUE (11 déc., urgence ventes)
// ══════════════════════════════════════════════════════════════════════════════
// Mesuré le 11 déc. (lecture seule) : la nouvelle liste des commandes (`escrow-orders`, ext. 5.510+) rend le TEXTE du
// statut dans la langue que Vinted choisit pour la page, PAS toujours en français : « Order completed successfully. The
// buyer accepted the item. » (167 ventes), « Canceled. Refund processed. », « Not sent. Buyer refunded. »,
// « Auto-refund completed. », « Shipping label sent to seller. »… Toutes les règles de VRM écrites sur le texte français
// (« finalis », « rembours », « bordereau envoyé au vendeur », « prêt à être retiré »…) ne les lisaient plus : une vente
// finalisée restait « en cours », une vente remboursée comptait comme vendue (« refunded » ne contient pas « refus »).
//
// LA RÈGLE : avant toute règle de texte, le statut lu est ramené à la phrase FRANÇAISE que Vinted écrit pour le même
// état (`statutFr`). Un texte déjà français, ou qu'aucune entrée ne reconnaît, est rendu TEL QUEL (jamais deviné : « pas
// su » reste le texte lu, et le champ machine `transaction_user_status` reste la première source partout où il existe).
// La table couvre l'anglais, l'espagnol, l'italien, l'allemand, le néerlandais, le polonais, le portugais, le tchèque et
// le lituanien par des MOTS (refund, reembolso, rimborso, Erstattung…), dans un ordre fixe : l'échec du paiement, puis le
// remboursement (« Auto-refund completed » est un remboursement, pas une commande finalisée), l'annulation, le retour,
// la suspension, le colis non réclamé, puis seulement les états d'une vente vivante.
// PUR, sans dépendance : importé par l'app (src/App.jsx), les routes (api/_lib/commandes-lecture.js, api/widget.js,
// api/ship-reminders.js) ; l'extension en porte la copie au caractère près (`<statut-vinted-regle>`, comparée par
// scripts/audit-statuts-langues.cjs).
// <statut-vinted-regle>
const STATUT_DEJA_FR = /commande|colis|bordereau|paiement|rembours|finalis|vendeu|acheteu|exp[ée]di|livr[ée]|retour|r[ée]clam|[ée]chou|relais/i;
const STATUTS_LANGUES = [
  [/payment\s+(?:has\s+)?(?:failed|declined|unsuccessful)|pago\s+(?:fallido|rechazado|no\s+realizado)|pagamento\s+(?:non\s+riuscito|fallito|rifiutato)|zahlung\s+(?:ist\s+)?(?:fehlgeschlagen|abgelehnt)|betaling\s+(?:is\s+)?mislukt|płatność\s+(?:nie\s+powiodła|nieudana|odrzucona)|pagamento\s+falhou|platba\s+(?:selhala|zamítnuta)|mokėjimas\s+nepavyko/i, 'Le paiement a échoué'],
  [/refund|reembols|rimbors|erstatt|terugbetaal|zwrot\s+(?:środków|pieniędzy|płatności)|zwrócono\s+(?:środki|pieniądze)|vrácen[íi]\s+pen|grąžin/i, 'Remboursement effectué'],
  [/cancel+ed|cancelad|annullat|storniert|abgebrochen|geannuleerd|anulowan|zrušen|atšaukt/i, 'Commande annulée'],
  [/not\s+(?:collected|picked\s+up)|returned\s+to\s+(?:the\s+)?sender|no\s+recogid|devuelt[oa]\s+al\s+remitente|non\s+ritirat|restituit[oa]\s+al\s+mittente|nicht\s+abgeholt|an\s+den\s+absender\s+zurück|niet\s+opgehaald|nie\s+odebran|zwrócon[aoy]\s+do\s+nadawcy/i, "Commande non réclamée - Retournée à l'expéditeur"],
  [/return\s+(?:initiated|started|requested|in\s+progress|opened)|devoluci[oó]n|\breso\b|rücksendung|ruecksendung|retourzending|zwrot\s+(?:rozpocz|zainicj|w\s+toku)|vr[áa]cen[íi]\s+zbo/i, 'Retour initié'],
  [/suspend|sospes|ausgesetzt|opgeschort|wstrzyman|zawieszon|pozastaven|sustabdyt/i, 'Transaction suspendue - en attente de vérification.'],
  [/(?:order|purchase|transaction)\s+completed|completed\s+successfully|buyer\s+accepted|pedido\s+(?:completado|finalizado)|compra\s+(?:completada|finalizada)|ordine\s+completato|acquisto\s+completato|bestellung\s+abgeschlossen|kauf\s+abgeschlossen|bestelling\s+voltooid|zamówienie\s+(?:zakończone|zrealizowane)|encomenda\s+conclu[íi]da|objednávka\s+dokončena|užsakymas\s+(?:užbaigtas|įvykdytas)/i, "Commande finalisée - l'acheteur a validé la commande"],
  [/(?:shipping|postage)\s+label\s+(?:has\s+been\s+)?sent\s+to\s+(?:the\s+)?seller|etiqueta\s+de\s+env[íi]o\s+enviada|etichetta\s+di\s+spedizione\s+inviata|versandetikett\s+(?:wurde\s+)?an\s+(?:den\s+)?verkäufer|verzendlabel\s+(?:is\s+)?(?:naar|verstuurd)|etykieta\s+(?:wysyłkowa\s+)?(?:została\s+)?wysłana\s+do\s+sprzedaj/i, 'Bordereau envoyé au vendeur'],
  [/(?:shipping|postage)\s+label\s+ordered|etiqueta\s+de\s+env[íi]o\s+(?:solicitada|pedida)|etichetta\s+di\s+spedizione\s+ordinata|versandetikett\s+bestellt|verzendlabel\s+besteld/i, "Bordereau d'envoi commandé"],
  [/payment\s+(?:successful|validated|confirmed|accepted|completed)|pago\s+(?:realizado|validado|confirmado)|pagamento\s+(?:riuscito|confermato|convalidato|validato)|zahlung\s+(?:erfolgreich|bestätigt)|betaling\s+(?:geslaagd|bevestigd)|płatność\s+(?:zatwierdzona|potwierdzona|zakończona\s+sukcesem)/i, 'Le paiement a été validé'],
  [/ready\s+(?:for|to\s+be)\s+(?:pick[\s-]*up|collect)|listo\s+para\s+(?:recoger|ser\s+recogido)|pronto\s+per\s+(?:il\s+)?ritiro|abholbereit|bereit\s+zur\s+abholung|klaar\s+om\s+(?:op\s+te\s+halen|opgehaald)|gotow[ea]\s+do\s+odbioru/i, 'Le colis est prêt à être retiré au point relais'],
  [/dropped\s+off|deposited\s+at|depositad|depositat|abgegeben|afgegeven|nadan[aoy]/i, "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais"],
  [/delivered|entregad|consegnat|zugestellt|geliefert|bezorgd|dostarczon|doručen|pristatyt/i, 'Commande livrée !'],
  [/shipped|on\s+its\s+way|in\s+transit|enviad[oa]|en\s+camino|en\s+tr[áa]nsito|spedit[oa]|in\s+viaggio|in\s+transito|versendet|verschickt|unterwegs|verzonden|onderweg|wysłan|w\s+drodze|odeslán|išsiųst/i, "Commande expédiée et en cours d'acheminement !"],
];
function statutFr(s) {
  if (typeof s !== 'string' || !s.trim() || STATUT_DEJA_FR.test(s)) return s;
  for (const [re, fr] of STATUTS_LANGUES) if (re.test(s)) return fr;
  return s;
}
// Une commande dont le statut est ramené au français ; le texte lu reste sur `statut_lu` (jamais perdu). Même objet si
// rien ne change.
function commandeStatutFr(o) {
  if (!o || typeof o !== 'object' || typeof o.status !== 'string') return o;
  const fr = statutFr(o.status);
  return fr === o.status ? o : Object.assign({}, o, { status: fr, statut_lu: o.status });
}
// </statut-vinted-regle>
function commandesStatutFr(liste) {
  if (!Array.isArray(liste)) return liste;
  let change = false;
  const out = liste.map((o) => { const n = commandeStatutFr(o); if (n !== o) change = true; return n; });
  return change ? out : liste;
}
export { statutFr, commandeStatutFr, commandesStatutFr, STATUTS_LANGUES, STATUT_DEJA_FR };
