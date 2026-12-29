// La file des messages aux favoris prévient quand elle FINIT (28 oct., « que ça
// me prévienne ») : un bilan, une seule fois, à la transition active → inactive.
// Données inventées, aucune requête.
import assert from 'node:assert/strict';
import {lancerFile,reserverFile,terminerFile} from '../../api/_lib/favoris-file.js';
import {texteFinFavoris} from '../../api/_lib/favoris.js';
import {PUSH_DEFAUT} from '../../api/_lib/push.js';
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
const cibles=k=>Array.from({length:k},(_,i)=>({itemId:String(100+i),recipientId:String(200+i),notificationId:'n'+i,initiator:'x'}));
const t0=1_800_000_000_000;
const un=(d,t,jeton,resultat,raison)=>{let r=reserverFile(d,{owner:'o',maintenant:t,jeton,suivi:'s'});d=r.data;d.enCours.autorise=true;return terminerFile(d,{owner:'o',jeton,resultat,raison,maintenant:t+1000});};
// deux messages : la fin n'arrive qu'au second
let d=lancerFile(null,{owner:'o',targets:cibles(2),message:'B',intervalleMinutes:1,maintenant:t0,lot:'L1'}).data;
let r=un(d,t0,'00000000-0000-4000-8000-000000000001','envoye');d=r.data;
ok(!r.valeur.fin,'pas de bilan tant qu’il reste un favori');
r=un(d,t0+120000,'00000000-0000-4000-8000-000000000002','envoye');d=r.data;
ok(r.valeur.fin&&r.valeur.fin.total===2&&r.valeur.fin.envoyes===2&&!r.valeur.fin.interrompue,'file finie : bilan 2 sur 2');
r=terminerFile(d,{owner:'o',jeton:'00000000-0000-4000-8000-000000000002',resultat:'envoye',maintenant:t0+130000});
ok(!r.valeur.fin,'rejouer l’accusé ne redonne pas de bilan (une seule notification)');
// 5.459.1 : un envoi « à vérifier » n'interrompt plus la file (les autres partent) ; la vérification de Vinted, si.
d=lancerFile(null,{owner:'o',targets:cibles(3),message:'B',intervalleMinutes:1,maintenant:t0,lot:'L2'}).data;
r=un(d,t0,'00000000-0000-4000-8000-000000000003','incertain');
ok(!r.valeur.fin&&r.valeur.active===true,'« à vérifier » : la file continue, pas de bilan');
d=lancerFile(null,{owner:'p',targets:cibles(3),message:'B',intervalleMinutes:1,maintenant:t0,lot:'L3'}).data;
{const rr=reserverFile(d,{owner:'p',maintenant:t0,jeton:'00000000-0000-4000-8000-000000000004',suivi:'s'});d=rr.data;d.enCours.autorise=true;r=terminerFile(d,{owner:'p',jeton:'00000000-0000-4000-8000-000000000004',resultat:'incertain',maintenant:t0+1000});d=r.data;
 const r2=reserverFile(d,{owner:'p',maintenant:t0+200000,jeton:'00000000-0000-4000-8000-000000000005',suivi:'s'});d=r2.data;d.enCours.autorise=true;r=terminerFile(d,{owner:'p',jeton:'00000000-0000-4000-8000-000000000005',resultat:'refuse',raison:'vinted_robot',maintenant:t0+201000});}
ok(r.valeur.fin&&r.valeur.fin.interrompue&&r.valeur.fin.incertains===1&&r.valeur.fin.total===3,'file interrompue (vérification de Vinted) : bilan dit « à vérifier »');
const tx=texteFinFavoris(r.valeur.fin);
// (24 déc., train ext 18) la forme de la notification de fin de lot (ext. 5.791, api/_lib/fin-lot-textes.js) : le titre porte
// les envoyés, le corps les non envoyés, les « à vérifier » et l'interruption — les mêmes faits qu'avant, aucun de moins.
// (28 déc., Julien : « tu me dis que tous les messages ont été envoyés ») le titre dit le total de la série (« 0 message envoyé sur 3 ») ;
// le favori resté en file quand Vinted a ARRÊTÉ la série compte dans les « non envoyés », avec la raison de l'arrêt (api/_lib/fin-lot-textes.js) :
// 1 refusé + 1 resté = 2 non envoyés, 1 à vérifier — 0 + 2 + 1 = 3, le total.
ok(/^Favoris\s*:\s*0 message envoyé sur 3$/.test(tx.title)&&/^2 non envoyés\s*:\s*vérification anti-robot/.test(tx.body)&&/1 à vérifier/.test(tx.body)&&/interrompue/.test(tx.body),'texte : '+tx.title+' — '+tx.body);
// (19 déc.) la forme voulue par Julien : « 23 messages envoyés aux favoris, 2 non envoyés » (le total = envoyés + non envoyés + à vérifier + interrompus).
ok(PUSH_DEFAUT.favoris===true,'catégorie « favoris » activée par défaut');
console.log(n+' contrôles de la fin de file réussis');
