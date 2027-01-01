// Règle partagée entre liste, préparation et écriture du suivi.
export function etatCommandeEbay(order){
 const payment=String(order?.orderPaymentStatus || '').toUpperCase();
 const fulfillment=String(order?.orderFulfillmentStatus || '').toUpperCase();
 const cancel=String(order?.cancelStatus?.cancelState || '').toUpperCase();
 // (29 déc., revue) `cle` : le texte de l'écran, traduit côté app (`ebay.commande.etat.<cle>`) ; `label` reste le français du serveur.
 const state=(label,kind,peutExpedier=false,expedie=false,cle=kind)=>({label,kind,peutExpedier,expedie,cle});
 if(cancel==='CANCELED')return state('Annulée','cancelled');
 if(payment==='FULLY_REFUNDED')return state('Remboursée','refunded');
 if(cancel && !['NONE_REQUESTED','CANCEL_REJECTED'].includes(cancel))return state('Annulation à vérifier','review',false,false,'annulationVerifier');
 if(payment==='PARTIALLY_REFUNDED')return state('Remboursement partiel à vérifier','refunded',false,['FULFILLED','SHIPPED'].includes(fulfillment),'partiel');
 if(payment!=='PAID')return state(payment?'Paiement à vérifier':'Paiement à confirmer','payment',false,['FULFILLED','SHIPPED'].includes(fulfillment),payment?'paiementVerifier':'paiementConfirmer');
 if(['FULFILLED','SHIPPED'].includes(fulfillment))return state('Expédiée','shipped',false,true);
 if(fulfillment==='IN_PROGRESS')return state('Expédition partielle','partial',true);
 if(fulfillment==='NOT_STARTED')return state('À expédier','pending',true);
 return state('Expédition à confirmer','review',false,false,'expeditionConfirmer');
}
