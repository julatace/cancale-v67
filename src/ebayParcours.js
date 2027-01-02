import {centimes,beneficePaire} from './beneficePaire.js';
import { prixLigneEbay } from './ebay/prixLigne.js';
export function cibleEbay(compte,t){
 if(!t || !['ventes','messages','offres','annonces'].includes(t.section))return null;
 const id=t.targetId || (typeof t.id==='string' && t.id.includes(':')?t.id.slice(t.id.indexOf(':')+1):null);
 return id?{compte:compte || 'principal',section:t.section,id:String(id),itemId:t.ref?String(t.ref):null}:null;
}
// (29 déc., revue) chaque raison porte sa `cle` (`ebben.raison.<cle>`, traduite par l'écran) ; `raison` reste le texte français.
export function bilanCommandeEbay(order,costs={}){
 const cancel=String(order?.cancelStatus?.cancelState || '').toUpperCase(),payment=String(order?.orderPaymentStatus || '').toUpperCase();
 if(payment==='PARTIALLY_REFUNDED' || (Array.isArray(order?.paymentSummary?.refunds) && order.paymentSummary.refunds.length))return {benefice:null,cle:'remboursement',raison:'Un remboursement figure sur cette commande : résultat à vérifier avec les remboursements et les frais réellement conservés.'};
 if(cancel && !['NONE_REQUESTED','CANCEL_REJECTED','CANCELED'].includes(cancel))return {benefice:null,cle:'annulation',raison:'Annulation en cours ou non confirmée : le bénéfice reste à vérifier.'};
 if(order?.cancelStatus?.cancelState==='CANCELED' || order?.orderPaymentStatus==='FULLY_REFUNDED')return {benefice:null,cle:'annulee',raison:'Commande annulée ou intégralement remboursée : résultat à vérifier avec les remboursements.'};
 const lines=order?.lineItems;
 if(!Array.isArray(lines) || lines.length!==1 || lines[0].quantity!==1)return {benefice:null,cle:'unArticle',raison:'Le bénéfice par article nécessite une commande avec un seul article et une quantité de 1.'};
 const line=lines[0];
 // `total` peut inclure le port payé par l’acheteur. Utiliser le prix
 // de l’article après remise, et refuser une remise dont le résultat manque.
 const price=prixLigneEbay(line, order);
 if(price?.currency!=='EUR' || centimes(price?.value)==null)return {benefice:null,cle:'prixEuros',raison:'Prix de l’article en euros non fourni par eBay.'};
 const fee=order.totalMarketplaceFee;
 const commissionAuto=fee?.currency==='EUR' && centimes(fee?.value)!=null?fee.value:null;
 const entry={...costs,...(commissionAuto!=null?{commission:commissionAuto,fraisComplets:costs.fraisComplets===true && centimes(costs.commissionLueConfirmee)===centimes(commissionAuto)}:{})};
 const bilan=beneficePaire(price.value,entry);
 return {...bilan,entry,commissionAuto,prixArticle:centimes(price.value)/100,cle:bilan.achat==null?'achat':null,raison:bilan.achat==null?'Prix d’achat à renseigner.':null};
}
export function codesRetraitEbay(messages){
 const found=new Set();
 for(const body of messages){
  if(typeof body!=='string')continue;
  const re=/(?:code\s+(?:de\s+retrait|d[’']ouverture)|pickup\s+code|\bPIN)\s*[:：=-]?\s*([A-Z0-9]{4,16})(?![A-Z0-9])/gi;
  for(const m of body.matchAll(re))found.add(m[1]);
 }
 return [...found];
}
