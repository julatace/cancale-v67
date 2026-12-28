// francais-differe: repli dit — (18 déc.) le module est partagé avec le serveur (api/_lib/favoris-file.js) : l'app traduit par la même clé.
const dit=(cle,francais)=>francais;
export const ETAPES_FAVORIS={autorisation:'Autorisation de l’envoi',conversation:'Ouverture de la conversation',verification:'Vérification de l’article et du destinataire',historique:'Vérification des messages existants',ecriture:'Temps d’écriture',attente_message:dit('fav.etape.attente_message','Offre faite · message bientôt'),offre:'Offre de réduction Vinted',envoi:'Envoi du message',confirmation:'Confirmation de Vinted'};
// 5.690 : UNE phrase pour « VRM attend » (raison de la file et mot du bilan), traduite par l'app sous `fav.bilan.r.vrm_attend`.
const MOT_VRM_ATTEND=dit('fav.bilan.r.vrm_attend','VRM attend : recharge ta page vinted.fr');
export const RAISONS_FAVORIS={offre_sans_plancher:'Pas de prix mini sur cet article : aucune offre, rien n’est parti. Pose son prix mini, puis renvoie.',vrm_attend:MOT_VRM_ATTEND,vrm_muet:'VRM n’a pas répondu au moment d’envoyer : rien n’est parti, il réessaie seul.',exclusion_pas_sue:'VRM n’a pas répondu au moment d’envoyer : rien n’est parti, il réessaie seul.',exclu:'Membre de ta liste d’exclusion : rien ne lui est envoyé.',filtre:'Écarté par tes filtres des favoris : rien n’est parti.',sous_prix_mini:'Prix déjà au minimum : aucune offre possible, rien n’est parti.',offre_garde_prix:'L’offre s’éloigne trop du prix de l’annonce : rien n’est parti. Vérifie ta réduction.',notification_pas_trouvee:'Notification de ce favori en recherche : rien n’est parti pour lui, VRM la cherche encore et réessaie seul.',element_introuvable:'Vinted n’a pas montré la conversation de ce favori : rien n’est parti pour lui, la file continue avec les suivants. Laisse vinted.fr ouvert sur ce compte et relance « Envoyer » pour lui.',tout_arrete:'« Tout arrêter » pendant l’attente : l’offre est faite, le message n’est PAS parti.',trop_tard:'L’extension s’est arrêtée trop longtemps : l’offre est faite, le message n’est PAS parti.',offre_refusee:'Vinted a refusé l’offre de réduction : le message n’a PAS été envoyé (il annonçait une offre qui n’existe pas). La file est arrêtée.',offre_prix_inconnu:'Le prix de l’article n’a pas pu être lu en euros : l’offre n’a pas été faite et le message n’a PAS été envoyé à ce favori.',offre_incertaine:'Vinted n’a pas répondu clairement à l’offre : le message n’a PAS été envoyé. Vérifie la conversation sur Vinted avant toute suite.',offre_annonce_demande:'Sur cette page Vinted, le message part AVANT l’offre (Vinted ne crée la conversation qu’au premier message) : un texte qui annonce l’offre partirait seul. Rien n’est parti. Ajoute dans Favoris → Réglages une version qui ne parle pas de l’offre.',offre_apres_message:'Le message est parti (la page de Vinted crée la conversation au premier message), mais l’offre n’a pas suivi : fais-la à la main dans la conversation sur Vinted. Rien n’est renvoyé.',article_vendu:'Article vendu : aucun message envoyé à ce favori.',annonce_indisponible:'Annonce réservée, masquée, fermée ou supprimée (lu sur Vinted ou dans ton dressing) : aucun message ni offre envoyés à ce favori.',ecran_inactif:'L’écran des favoris a été quitté avant l’envoi. Aucun message envoyé pour cette tentative.',compte_vinted_absent:'Connecte-toi à Vinted avec le compte sélectionné dans ce navigateur.',quota_extension:'Le plafond d’actions de l’extension est atteint. Attends avant de relancer.',pause_vinted:'Vinted demande de ralentir. La file est arrêtée.',conversation_deja_contactee:'Conversation avec des messages : aucun message aux favoris envoyé.',historique_non_verifie:'L’historique du fil n’a pas pu être vérifié. Aucun message envoyé.',identite_non_confirmee:'L’article ou le destinataire du fil n’a pas été confirmé. Aucun message envoyé.',fil_non_relu:'Vinted n’a pas laissé relire la conversation ouverte : rien envoyé à ce favori, la file continue.',destinataire_different:'Vinted montre une autre personne dans la conversation : rien envoyé à ce favori, la file continue.',article_different:'Vinted montre un autre article (ou une autre transaction) dans la conversation : rien envoyé à ce favori, la file continue.',variable_manquante:'Une variable de ton message n’est pas connue pour cet article : rien envoyé à ce favori, la file continue.',autorisation_expiree:'La file a été arrêtée ou son autorisation a expiré.',compte_vinted_different:'Connecte le compte Vinted sélectionné dans ce navigateur.',extension_indisponible:'L’extension ne répond pas ou doit être rechargée.',session_extension:'Reconnecte l’extension au même compte VRM que l’application.',vinted_refus:'Vinted a refusé la demande. La file est arrêtée.',creation_non_confirmee:'Vinted n’a pas confirmé l’ouverture du fil. Aucun renvoi automatique.',reponse_inconnue:'L’accusé de réception est incertain. Vérifie le fil sur Vinted avant toute suite.',conversation_existante:'Une conversation existe déjà avec cette personne : rien envoyé (mode automatique).',vinted_frein:'Vinted a demandé de ralentir : le mode automatique est en pause 24 h sur ce compte.',vinted_robot:'Vinted a parlé d’activité automatisée ou demandé un captcha : le mode automatique est en pause 24 h sur ce compte.',texte_interdit:'Ton message contient un lien, un e-mail, un téléphone ou un paiement hors de Vinted : Vinted le refuse, rien n’a été envoyé. Corrige le texte (et tes autres versions) dans l’éditeur.',texte_refuse:'Vinted a refusé ce texte : cette version n’est plus utilisée. Change-la, ou ajoute d’autres versions du message.',offre_sous_plancher:'L’offre serait sous ton prix mini : ni offre ni message pour ce favori.',telephone_a_verifier:'Vinted demande de vérifier le numéro de téléphone de ce compte : rien n’a été envoyé. Ouvre Vinted sur ce compte, il te le propose (code par SMS), puis relance.',conversation_refusee:'Vinted refuse d’ouvrir la conversation avec cette personne (elle t’a peut-être bloqué, ou son compte est fermé) : rien envoyé.',favori_trop_ancien:'Pas trouvé dans tes notifications Vinted (toute la liste lue jusqu’au bout) : rien envoyé à ce favori, la file continue.',acheteur_a_repondu:'L’acheteur a répondu dans la conversation (après ton offre) : le message préparé n’est PAS envoyé, réponds-lui sur Vinted.',onglet_vinted:'Ouvre vinted.fr dans le navigateur où est l’extension VRM, connecté sur ce compte, et laisse l’onglet ouvert : les messages partent de la page Vinted. Rien n’a été envoyé.'};
export function progressionFavoris(vue,maintenant){
  const tous=vue?.jobs||[],jobs=vue?.lot?tous.filter(x=>x.lot===vue.lot):tous;
  const compter=etat=>jobs.filter(x=>x.etat===etat).length;
  const termines=jobs.filter(x=>!['attente','reserve'].includes(x.etat)).length;
  return {jobs,total:jobs.length,termines,envoyes:compter('envoye'),ignores:compter('ignore'),attente:compter('attente'),encours:compter('reserve'),incertains:compter('incertain'),refuses:compter('refuse'),annules:compter('annule'),verifies:compter('verifie'),secondes:vue?.active&&vue.prochain?Math.max(0,Math.ceil((vue.prochain-maintenant)/1000)):0};
}
export function dureeFavoris(secondes){const s=Math.max(0,Math.ceil(secondes));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}

// Le résultat rendu par l'extension (ou son absence), traduit pour le serveur — la
// MÊME traduction pour un envoi sur clic et pour le mode automatique (2 nov.).
// `ecrits` (5.309) : combien d'écritures sont parties chez Vinted ; inconnu ⇒ absent.
const CODES_REFUS=['pas-su','hors-ligne','vinted-pause','vinted-absent','vinted-autre','plafond','plafond-bordereaux','perime','plusieurs','non-autorise','origine','preparation-refusee'];
export function traduireResultatFavori(r){
  let resultat='incertain',raison='reponse_inconnue';
  if(r?.ok&&['envoye','ignore'].includes(r.data?.resultat))resultat=r.data.resultat;
  else if(r?.data?.resultat==='refuse')resultat='refuse';
  if(CODES_REFUS.includes(r?.code))resultat='refuse';
  // (27 déc.) la base ou le réseau n'ont pas répondu AVANT tout geste (« rien n'est parti ») : une attente, jamais « à vérifier ».
  if(['pas-su','hors-ligne'].includes(r?.code)&&!r?.data?.raison)raison='vrm_muet';
  else if(/^filtre_[a-z]+$/.test(String(r?.data?.raison||'')))raison='filtre';
  else if(RAISONS_FAVORIS[r?.data?.raison])raison=r.data.raison;
  else if(r?.code==='vinted-autre')raison='compte_vinted_different';
  else if(r?.code==='vinted-absent')raison='compte_vinted_absent';
  else if(['plafond','plafond-bordereaux'].includes(r?.code))raison='quota_extension';
  else if(r?.code==='vinted-pause')raison='pause_vinted';
  else if(['perime','plusieurs','non-autorise','origine','preparation-refusee'].includes(r?.code))raison='extension_indisponible';
  // 5.690 : « Vinted a refusé » seulement sur un VRAI 4xx de Vinted ; sinon c'est VRM qui attend (et le dit).
  else if(resultat==='refuse')raison=Number(r?.status)>=400&&Number(r?.status)<500?'vinted_refus':'vrm_attend';
  if(resultat==='envoye')raison='';
  // Refusé par l'app ou l'extension AVANT d'atteindre Vinted : rien n'est parti.
  const ecrits=Number.isInteger(r?.data?.ecrits)?r.data.ecrits:CODES_REFUS.includes(r?.code)?0:undefined;
  // (5.369) Le n° de la version envoyée (1 à 5), seulement sur un envoi confirmé.
  const variante=resultat==='envoye'&&Number.isInteger(r?.data?.variante)&&r.data.variante>=1&&r.data.variante<=5?r.data.variante:undefined;
  // (5.406) Un refus d'ATTENTE avant toute écriture dit QUAND réessayer (le vrai temps de la garde
  // de l'extension : ouverture de Vinted, 15/h, 50/h…) ; borné 5 s – 60 min. Absent ⇒ rien (10 min d'avant).
  const a=Number(r?.data?.apresMs);
  const apresMs=resultat==='refuse'&&raison==='quota_extension'&&ecrits===0&&Number.isFinite(a)&&a>0?Math.round(Math.min(3600000,Math.max(5000,a))):undefined;
  // (22 nov.) OÙ et POURQUOI, pour le diagnostic et pour l'écran : l'ÉTAPE (un nom de la séquence) et la CLASSE de la cause
  // (élément absent + son nom de code, statut HTTP, garde, onglet…) — jamais une valeur, jamais un texte.
  const etape=ETAPE_ACCUSE.test(String(r?.data?.etape||''))?String(r.data.etape):undefined;
  const cause=CAUSE_ACCUSE.test(String(r?.data?.cause||''))?String(r.data.cause):undefined;
  // 5.459.1 (revue 2, défaut 4) : l'extension dit que NI l'offre NI le message ne sont partis (la conversation seule ouverte).
  const aucunEnvoi=resultat==='refuse'&&r?.data?.aucunEnvoi===true;
  // (27 déc.) l'offre est faite, le message n'est PAS parti (l'extension le dit) : le message seul repartira, jamais une 2ᵉ offre.
  const offreFaite=resultat==='refuse'&&r?.data?.offreFaite===true;
  return {resultat,raison,ecrits,...(aucunEnvoi?{aucunEnvoi:true}:{}),...(offreFaite?{offreFaite:true}:{}),...(variante?{variante}:{}),...(apresMs?{apresMs}:{}),...(etape?{etape}:{}),...(cause?{cause}:{})};
}
export const ETAPE_ACCUSE=/^(?:autorisation|cloche|conversation|verification|historique|ecriture|attente_message|attente_offre|offre|envoi|confirmation)$/;
export const CAUSE_ACCUSE=/^(?:element_absent|favori_absent|page_autre|lien_autre|compte|onglet|file|garde|frein|captcha|autorisation|variable|http_[1-5]\d\d)(?::[a-z][a-z-]{1,39})?$/;
// (22 nov., Julien : « 0 envoyé · 2 refusés : autre refus », la file arrêtée pour un bouton introuvable) UN favori refusé
// sans RIEN d'écrit, pour une cause qui ne tient qu'à LUI (la page n'a pas montré son bouton, son fil n'a pas pu être
// vérifié, Vinted a répondu 4xx pour lui seul), est SAUTÉ : la file continue. Les causes GLOBALES arrêtent toujours
// (vérification, 403/429, mauvais compte, onglet fermé, plafond, autorisation). Trois de suite ⇒ la file s'arrête et le dit.
export const RAISONS_LOCALES=Object.freeze(['notification_pas_trouvee','element_introuvable','offre_annonce_demande','identite_non_confirmee','historique_non_verifie','destinataire_different','article_different','variable_manquante','offre_prix_inconnu']);
export const REFUS_LOCAUX_MAX=3;
// 5.455.4 : un favori SAUTÉ parce que VRM n'a pas pu relire (ou lire l'historique de) la conversation qu'il VIENT d'ouvrir
// (`ecrits` ≥ 1) compte aussi dans les « N de suite » : sans cela, une messagerie de Vinted devenue illisible ouvrait une
// conversation vide avec CHAQUE acheteur de la file, sans jamais rien envoyer ni s'arrêter (« ignore » ne comptait pas).
export const SAUTS_SUSPECTS=Object.freeze(['fil_non_relu','historique_non_verifie']);
export function sautSuspect({resultat,raison,ecrits}={}){return resultat==='ignore'&&SAUTS_SUSPECTS.includes(raison)&&Number.isInteger(ecrits)&&ecrits>=1;}
// (27 déc.) CE FAVORI PEUT-IL REPARTIR ? Une règle pour la file du serveur (`connus`), l'écran et le mode auto. Un favori SAUTÉ dont la
// raison peut changer (pas de prix mini, article réservé, filtre, liste d'exclusion pas lue…) : ni offre ni message ne sont partis.
export const SAUTS_RELANCABLES=Object.freeze(['offre_sans_plancher','offre_sous_plancher','offre_garde_prix','sous_prix_mini','annonce_indisponible','article_vendu','filtre','exclusion_pas_sue','vrm_muet']);
export const sautRelancable=raison=>SAUTS_RELANCABLES.includes(String(raison||''))||/^filtre_/.test(String(raison||''));
export const favoriRejouable=j=>!!j&&(j.etat==='annule'||j.etat==='ignore'&&sautRelancable(j.raison)||j.etat==='refuse'&&(j.aucunEnvoi===true||j.offreFaite===true||j.raison==='vinted_robot'));
export function refusLocal({resultat,raison,ecrits,cause,etape}={}){
  if(resultat!=='refuse')return false;
  // Rien d'écrit — ou seulement la conversation OUVERTE (vide) quand l'arrêt est à l'écriture / l'envoi du message.
  if(!(ecrits===0||(ecrits===1&&['verification','historique','ecriture','envoi'].includes(String(etape||'')))))return false;
  if(RAISONS_LOCALES.includes(raison))return true;
  return raison==='vinted_refus'&&/^http_4\d\d/.test(String(cause||''))&&!/^http_4(?:01|03|29)/.test(String(cause||''));
}

// (20 nov., ext. 5.410 `messagesmalins`) LE BILAN d'un envoi : « 12 envoyés · 2 sautés (vendus ou indisponibles) · 1 refusé :
// texte refusé par Vinted ». Une règle pour l'app, la carte de vinted.fr et le serveur (vueFile.bilan, fin.bilan). Sauté = rien
// envoyé à ce favori, la file a continué (annonce plus disponible, déjà en conversation, offre sous le prix mini, conversation
// refusée par Vinted) ; refusé = Vinted ou la règle a arrêté CE message (la raison nommée). Regroupé par CODE (traduit à l'écran).
export const RAISONS_SAUT=Object.freeze(['acheteur_a_repondu','favori_trop_ancien','annonce_indisponible','article_vendu','conversation_deja_contactee','conversation_existante','offre_sous_plancher','offre_sans_plancher','conversation_refusee']);
const CODE_SAUT={sous_prix_mini:'offre_sous_plancher',offre_garde_prix:'offre_sous_plancher',exclusion_pas_sue:'vrm_muet',article_vendu:'annonce_indisponible',conversation_existante:'conversation_deja_contactee'};
export const MOTS_SAUT=Object.freeze({meme_acheteur:dit('fav.bilan.s.meme_acheteur','regroupés (même acheteur)'),favori_trop_ancien:'pas trouvés dans tes notifications',annonce_indisponible:dit('fav.bilan.s.annonce_indisponible','vendus ou indisponibles'),exclu:dit('fav.bilan.s.exclu','membres exclus'),filtre:dit('fav.bilan.s.filtre','écartés par tes filtres'),vrm_muet:dit('fav.bilan.s.vrm_muet','VRM n’a pas répondu'),conversation_deja_contactee:dit('fav.bilan.s.conversation_deja_contactee','déjà en conversation'),offre_sous_plancher:dit('fav.bilan.s.offre_sous_plancher','offre sous le prix mini'),offre_sans_plancher:dit('fav.bilan.s.offre_sans_plancher','pas de prix minimum : aucune offre'),conversation_refusee:dit('fav.bilan.s.conversation_refusee','conversation refusée par Vinted'),acheteur_a_repondu:'l’acheteur a répondu',fil_non_relu:dit('fav.bilan.s.fil_non_relu','conversation pas relue chez Vinted'),historique_non_verifie:dit('fav.bilan.s.historique_non_verifie','conversation pas vérifiée'),autre:dit('fav.bilan.s.autre','autres')});
export const MOTS_REFUS=Object.freeze({vrm_attend:MOT_VRM_ATTEND,vrm_muet:dit('fav.bilan.r.vrm_muet','VRM n’a pas répondu'),notification_pas_trouvee:dit('fav.bilan.r.notification_pas_trouvee','notification en recherche (VRM réessaie seul)'),offre_annonce_demande:dit('fav.bilan.r.offre_annonce_demande','ton message annonce l’offre : ajoute une version sans offre'),element_introuvable:dit('fav.bilan.r.element_introuvable','conversation pas montrée par Vinted : relance « Envoyer »'),identite_non_confirmee:dit('fav.bilan.r.identite_non_confirmee','article ou destinataire pas confirmé'),destinataire_different:dit('fav.bilan.r.destinataire_different','autre personne dans la conversation'),article_different:dit('fav.bilan.r.article_different','autre article dans la conversation'),variable_manquante:dit('fav.bilan.r.variable_manquante','variable du message inconnue pour cet article'),historique_non_verifie:dit('fav.bilan.r.historique_non_verifie','conversation pas vérifiée'),fil_non_relu:dit('fav.bilan.r.fil_non_relu','conversation pas relue chez Vinted'),offre_prix_inconnu:dit('fav.bilan.r.offre_prix_inconnu','prix introuvable'),texte_interdit:dit('fav.bilan.r.texte_interdit','texte contenant un lien, un e-mail, un téléphone ou un paiement hors Vinted'),texte_refuse:dit('fav.bilan.r.texte_refuse','texte refusé par Vinted'),vinted_robot:dit('fav.bilan.r.vinted_robot','vérification anti-robot de Vinted'),pause_vinted:dit('fav.bilan.r.pause_vinted','Vinted demande de ralentir'),vinted_frein:'Vinted demande de ralentir',offre_refusee:dit('fav.bilan.r.offre_refusee','offre refusée par Vinted'),autre:dit('fav.bilan.r.autre','autre refus')});
export function bilanFavoris(jobs){
  const l=Array.isArray(jobs)?jobs:[];
  const b={envoyes:0,sautes:0,refuses:0,incertains:0,attente:0,parSaut:{},parRefus:{}};
  for(const j of l){
    if(!j)continue;
    if(j.etat==='envoye')b.envoyes++;
    else if(j.etat==='attente'||j.etat==='reserve')b.attente++;
    else if(j.etat==='incertain')b.incertains++;
    else if(j.etat==='ignore'||(j.etat==='refuse'&&RAISONS_SAUT.includes(j.raison))){b.sautes++;const c=CODE_SAUT[j.raison]||(MOTS_SAUT[j.raison]?j.raison:'autre');b.parSaut[c]=(b.parSaut[c]||0)+1;}
    else if(j.etat==='refuse'){b.refuses++;const c=j.raison==='vinted_frein'?'pause_vinted':MOTS_REFUS[j.raison]?j.raison:'autre';b.parRefus[c]=(b.parRefus[c]||0)+1;}
  }
  return b;
}
// 5.440.1 (Julien, 23 nov. : « plusieurs favoris de suite » après UN refus, et la phrase coupée « puis touche « ») : la raison
//    d'une file qui saute ou s'arrête pour des refus LOCAUX, dite par SON code (l'extension la traduit, `raisonCode`) — UN
//    favori nommé par sa raison, « N de suite » seulement quand il y en a eu N. Toujours terminée par le nom du bouton.
export function phraseRaisonFile(code,{refus='autre',n=REFUS_LOCAUX_MAX}={}){
  const mot=MOTS_REFUS[refus]||MOTS_REFUS.autre;
  if(code==='local_saute')return `Un favori n’est pas parti (${mot}) : rien n’est parti pour lui, VRM continue avec les suivants.`;
  if(code==='locaux_suite')return `${Number(n)>1?`${Number(n)} favoris de suite ne sont pas partis`:'Un favori n’est pas parti'} (le dernier : ${mot}) : la file est en pause, rien n’est parti pour eux. Ouvre Vinted dans l’onglet de travail, vérifie que la cloche et la messagerie s’affichent, puis touche « Reprendre ».`;
  return '';
}
// La phrase du bilan. `mot(code, famille)` traduit un code (l'écran passe tr()) ; sans lui, le français de la règle.
export function phraseBilanFavoris(b,mot){
  if(!b)return '';
  const m=(c,f)=>(typeof mot==='function'&&mot(c,f))||(f==='saut'?MOTS_SAUT:MOTS_REFUS)[c]||c;
  const liste=(o,f)=>{const e=Object.entries(o);return e.map(([c,n])=>e.length>1?`${n} ${m(c,f)}`:m(c,f)).join(', ');};
  const p=[`${b.envoyes} envoyé${b.envoyes>1?'s':''}`];
  if(b.sautes)p.push(`${b.sautes} sauté${b.sautes>1?'s':''} (${liste(b.parSaut,'saut')})`);
  // 5.440.1 : UN mot par état, partout (fenêtre de vinted.fr, panneau, app) : « pas envoyé » (plus « refusé »).
  if(b.refuses)p.push(`${b.refuses} pas envoyé${b.refuses>1?'s':''} : ${liste(b.parRefus,'refus')}`);
  if(b.incertains)p.push(`${b.incertains} à vérifier sur Vinted`);
  return p.join(' · ');
}
