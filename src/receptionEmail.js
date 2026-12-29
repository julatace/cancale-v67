import {normAdresse} from '../api/_lib/proprietaire-email.js';
import {trOu} from './i18n/index.js';
export function etatCollecteur(collecteur,maintenant=Date.now()) {
 const t=Date.parse(collecteur?.dernierPassage),s=Date.parse(collecteur?.dernierSucces);
 if(!Number.isFinite(t)&&!Number.isFinite(s))return {etat:'inconnu',titre:'Suivi du collecteur à activer',detail:'Le script installé doit transmettre son état. L’absence de suivi ne signifie pas que tes e-mails sont arrêtés.'};
 if([t,s].some(v=>Number.isFinite(v)&&v>maintenant+300000))return {etat:'inconnu',titre:'Horodatage à vérifier',detail:'L’heure du suivi ne permet pas de conclure sur la réception.'};
 if(collecteur?.etat==='erreur'&&(!Number.isFinite(s)||t>=s))return {etat:'alerte',titre:'Dernier passage en difficulté',detail:'Le collecteur a signalé un problème. Les e-mails non confirmés restent disponibles pour une reprise.'};
 const recent=Math.max(Number.isFinite(t)?t:0,Number.isFinite(s)?s:0);
 if(recent>maintenant+300000)return {etat:'inconnu',titre:'Horodatage à vérifier',detail:'L’heure du suivi ne permet pas de conclure sur la réception.'};
 if(maintenant-recent>20*60000)return {etat:'alerte',titre:'Collecteur à vérifier',detail:'Aucun passage signalé depuis plus de 20 minutes. Cela ne prouve pas une perte d’emails.'};
 if(collecteur?.etat==='debut'&&(!Number.isFinite(s)||t>s))return {etat:'actif',titre:'Vérification en cours',detail:'Le collecteur a démarré un passage. Son résultat n’est pas encore confirmé.'};
 if(!Number.isFinite(s)&&collecteur?.etat!=='succes'||Number.isFinite(t)&&t>s&&collecteur?.etat!=='succes')return {etat:'inconnu',titre:'Résultat du passage à confirmer',detail:'Un passage a été observé sans confirmation de son résultat. Aucun e-mail n’est déclaré perdu.'};
 return {etat:'actif',titre:'Collecteur actif',detail:'Un passage récent a été confirmé. Cela ne garantit pas que tous les transferts utilisateurs sont configurés.'};
}
// (29 déc., revue e-mails #25) Les mots dans la langue de l'app (lus à l'affichage) ; la destination d'un e-mail suit le
// Journal (src/journalEmail.js) : une erreur revient toute seule, un e-mail à vérifier se relit (la vue « mis de côté » n'existe plus).
const TYPES_EMAIL={achat:'Achat',vente:'Vente',bordereau:'Bordereau',finalisation:'Argent reçu',suivi:'Colis',offre:'Offre',message:'Message',favori:'Favori','connu-sans-action':'Information',information:'Information',ignoré:'À vérifier',action:'Action','vente-site':'Vente','vente-vestiaire':'Vente','achat-site':'Achat','achat-a-verifier':'Achat'};
const CLE_TYPE=(t)=>'rec.type.'+String(t).replace('ignoré','ignore');
export const typesEmail=new Proxy(TYPES_EMAIL,{get:(o,k)=>typeof k==='string'&&k in o?trOu(CLE_TYPE(k),o[k]):undefined});
export function destinationEmail(email){
 if(email?.etat==='erreur')return trOu('rec.dest.erreur','Pas encore rangé : il revient tout seul. S’il est encore là dans une heure, regarde l’Aperçu.');
 if(email?.etat==='a-verifier')return trOu('rec.dest.averifier','À vérifier : relis son texte, ou l’original dans ta messagerie.');
 if(email?.type==='connu-sans-action')return trOu('rec.dest.sansAction','Reconnu, rien à faire.');
 const rubriques={achat:'achats',vente:'ventes',bordereau:'bordereaux',finalisation:'argent',suivi:'colis',offre:'offres',message:'messages',favori:'favoris','vente-site':'ventes','vente-vestiaire':'ventes','achat-site':'achats'};
 const FR={achats:'Achats → Reçus d’achat par e-mail',ventes:'Ventes',bordereaux:'Colis → Bordereaux',argent:'Ventes et argent reçu',colis:'Achats et retrait des colis',offres:'Messages et offres',messages:'Messages',favoris:'Messages → Favoris'};
 const r=rubriques[email?.type];
 return r?trOu('rec.dest.rubrique','À voir dans : {ou}.',{ou:trOu('rec.ou.'+r,FR[r])}):trOu('rec.dest.autre','Rangé, relié à rien de précis.');
}
// Synthèse de l'historique réellement reçu, pas de la boîte Gmail entière.
export function resumeReceptionComptes(adresses,emails,maintenant=Date.now()){
 return (Array.isArray(adresses)?adresses:[]).map(a=>{
  const adresse=normAdresse(a.adresse),lignes=(Array.isArray(emails)?emails:[]).filter(e=>e.adresses?.some(x=>normAdresse(x)===adresse));
  const comptes=Array.isArray(a.comptes)?a.comptes:[],compte=comptes.length===1?comptes[0]:null;
  const dates=lignes.filter(e=>{const t=Date.parse(e.at);return Number.isFinite(t)&&t<=maintenant+300000;});
  const dernier=dates.reduce((r,e)=>!r||Date.parse(e.at)>Date.parse(r.at)?e:r,null);
  const compteEtat=etat=>lignes.filter(e=>e.etat===etat).length;
  const erreurs=compteEtat('erreur'),aVerifier=compteEtat('a-verifier');
  return {adresse,nom:compte?.nom|| (comptes.length>1?trOu('rec.associationCorriger','Association à corriger'):trOu('rec.compteAAssocier','Compte à associer')),total:lignes.length,integres:compteEtat('integre'),erreurs,aVerifier,sansAction:lignes.filter(e=>e.etat==='integre'&&e.type==='connu-sans-action').length,dernier,
   action:comptes.length>1?'Corrige l’association dans Mes comptes.':a.declaree===false?'Déclare puis confirme cette adresse.':!compte?'Associe cette adresse à son compte Vinted.':erreurs?'Consulte les e-mails à réessayer.':aVerifier?'Consulte les e-mails à vérifier.':!dernier?'Vérifie le transfert et la confirmation de cette adresse.':'Voir les e-mails de cette adresse.'};
 });
}
// Une adresse personnelle n’est associée qu’à un compte Vinted dans le formulaire.
export function conflitAdresseCompte(mapping,uid,adresse) {

 const a=normAdresse(adresse);if(!a)return null;
 return Object.keys(mapping||{}).find(id=>String(id)!==String(uid)&&normAdresse(mapping[id])===a)||null;
}

// Les étapes utilisent uniquement des preuves lues ; un transfert externe
// n'est jamais déclaré actif simplement parce que l'adresse est enregistrée.
export function etapesTransfert(adresse, preuves, maintenant=Date.now()) {
 const unique=adresse?.comptes?.length===1;
 const declaree=unique&&adresse?.declaree===true;
 const preuve=preuves?.adresses?.[String(adresse?.adresse||'').trim().toLowerCase()];
 const date=Date.parse(adresse?.derniereReception||'');
 const observe=declaree&&Number.isFinite(date)&&date<=maintenant+300000;
 return [
  {id:'compte',titre:'Associer le compte',etat:unique?'fait':'a-faire'},
  {id:'declaration',titre:'Déclarer l’adresse',etat:declaree?'fait':'a-faire'},
  {id:'confirmation',titre:'Confirmer l’adresse',etat:typeof preuves?.cloisonnee!=='boolean'?'inconnu':preuves.cloisonnee===false?'non-requis':preuve?.etat==='prouvee'?'fait':preuve?.etat==='envoyee'?'attente':preuve?.etat==='envoi'?'preparation':'a-faire'},
  {id:'transfert',titre:'Activer le transfert',etat:'externe'},
  {id:'reception',titre:'Vérifier la réception',etat:observe?'fait':'attente'},
 ];
}
