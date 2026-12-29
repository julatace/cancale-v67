import React from 'react';import {qualiteVentes} from './qualiteVentes.js';import {trOu} from './i18n/index.js';
// (5 nov., chantier E2) Le titre dit ce qui manque, pas « 0 sur N calculable » ; une
// cause à zéro ne s'écrit pas (revue 3.5) ; le geste vient en premier.
// (29 déc., revue « ventes ») Chaque texte passe par la traduction (`trOu` : le français écrit ici fait foi en français, les
// autres langues lisent leur dictionnaire, clés `fv.*`) — les mêmes phrases, les mêmes nombres.
const pl=(n,un,plusieurs,cle)=>{const fr=`${n} ${n>1?(plusieurs||un+'s'):un}`;return cle?trOu(cle,fr,{n}):fr;};
export default function FiabiliteVentes({lignes,perimetre,partiel=false}){
 const r=qualiteVentes(lignes);if(!r.total&&!partiel)return null;
 const titre=!r.total?trOu('fv.titre.partiel','Bénéfice : lecture partielle'):r.calculables===r.total?trOu('fv.titre.tout',`Bénéfice calculable sur ${r.total>1?`les ${r.total} ventes`:'la vente'}`,{n:r.total}):r.calculables===0?trOu('fv.titre.aucune',`Bénéfice : aucune des ${pl(r.total,'vente')} n’est calculable`,{n:r.total}):trOu('fv.titre.partie',`Bénéfice calculable sur ${r.calculables} des ${pl(r.total,'vente')}`,{n:r.total,c:r.calculables});
 const causes=[r.achatManquant>0&&pl(r.achatManquant,'prix d’achat manquant (à saisir sur la vente)','prix d’achat manquants (à saisir sur la vente)','fv.c.achat'),r.prixManquant>0&&pl(r.prixManquant,'prix de vente manquant','prix de vente manquants','fv.c.prix'),r.fraisAConfirmer>0&&pl(r.fraisAConfirmer,'vente avec frais à confirmer','ventes avec frais à confirmer','fv.c.frais'),r.fraisNonSuivis>0&&trOu('fv.c.nonSuivis',`Frais non suivis pour ${pl(r.fraisNonSuivis,'vente')} : marge avant frais`,{n:r.fraisNonSuivis}),r.horsCalcul>0&&pl(r.horsCalcul,'commande à part (plusieurs articles, remboursement ou données insuffisantes)','commandes à part (plusieurs articles, remboursement ou données insuffisantes)','fv.c.hors')].filter(Boolean);
 return <details className="vrm-fiabilite-ventes" data-fiabilite-ventes="" data-calculables={r.calculables} data-total={r.total}>
 <summary>{titre}{partiel&&r.total?trOu('fv.partiel',' · lecture partielle'):''}</summary>
 {causes.length>0&&<ul>{causes.map(c=><li key={c}>{c}</li>)}</ul>}
 {partiel&&<p>{trOu('fv.partielTexte','Certains comptes n’ont pas pu être lus : ces nombres portent seulement sur les ventes lues.')}</p>}
 <p>{trOu('fv.perimetre',`${perimetre}, avec les filtres choisis. Un bénéfice reste estimé tant que des frais ne sont pas confirmés ; il n’est ni le chiffre d’affaires ni l’argent reçu.`,{p:perimetre})}</p>
 </details>;
}
