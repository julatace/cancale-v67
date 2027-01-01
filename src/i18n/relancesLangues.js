// CE QUE VINTED ÉCRIT DANS LE FIL, PAR LANGUE (30 déc. ; la règle : src/relancesAcheteurs.js `rlTexteSysteme`). Des mots de Vinted,
// comparés à l'aperçu — jamais un texte de VRM. 5 langues, chacune complète (audit-relances C1c). Recopié TEL QUEL dans
// vinted-sync-extension/background.js (node scripts/audit-relances.cjs --recopie).
// <relances-langues>
// Les tournures FERMÉES de Vinted (aperçu de la boîte), normalisées (minuscules, sans accent ni ponctuation).
const RL_SYSTEME_L = {
  fr: ['colis envoye a l acheteur', 'colis envoye', 'verifie ta commande', 'verifiez votre commande', 'ta commande a ete', 'votre commande a ete', 'ton colis a ete', 'votre colis a ete', 'commande finalisee', 'paiement recu', 'paiement effectue', 'laisse une evaluation', 'laisse un avis', 'bordereau d envoi', 'l equipe vinted', 'confirme que tout va bien', 'a ete expedie', 'a ete livre', 'a ete depose', 'offre acceptee', 'offre refusee', 'transaction annulee', 'commande annulee'],
  en: ['parcel sent to the buyer', 'parcel sent', 'check your order', 'your order has been', 'your parcel has been', 'order completed', 'payment received', 'leave a review', 'leave feedback', 'shipping label', 'the vinted team', 'has been shipped', 'has been delivered', 'offer accepted', 'offer declined', 'order cancelled', 'order canceled'],
  es: ['paquete enviado al comprador', 'paquete enviado', 'revisa tu pedido', 'comprueba tu pedido', 'tu pedido ha sido', 'tu paquete ha sido', 'pedido completado', 'pago recibido', 'deja una valoracion', 'etiqueta de envio', 'el equipo de vinted', 'ha sido enviado', 'ha sido entregado', 'oferta aceptada', 'pedido cancelado'],
  it: ['pacco spedito all acquirente', 'pacco spedito', 'controlla il tuo ordine', 'il tuo ordine e stato', 'il tuo pacco e stato', 'ordine completato', 'pagamento ricevuto', 'lascia una recensione', 'etichetta di spedizione', 'il team di vinted', 'e stato spedito', 'e stato consegnato', 'offerta accettata', 'ordine annullato'],
  de: ['paket an den kaufer gesendet', 'paket versendet', 'prufe deine bestellung', 'uberprufe deine bestellung', 'deine bestellung wurde', 'dein paket wurde', 'bestellung abgeschlossen', 'zahlung erhalten', 'hinterlasse eine bewertung', 'versandetikett', 'das vinted team', 'wurde versendet', 'wurde zugestellt', 'angebot angenommen', 'bestellung storniert'],
};
// </relances-langues>
export { RL_SYSTEME_L };
