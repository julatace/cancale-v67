import fs from 'node:fs';
import {leboncoinUtilise,ebayPasUtilise} from '../../src/offresGarde.js';
import assert from 'node:assert/strict';
import {retraitsVestiaire} from '../../api/_lib/vestiaire-regle.js';
import {articlesVendusAilleurs} from '../../src/bilanSynchronisation.js';
// (16 nov., parcours-vert) Depuis le lot deux-comptes (15 nov.) le lecteur rend aussi `memes` : les vraies règles.
import {memesPairesFiches} from '../../src/deuxComptes.js';
import {CLE_FUSIONS,pairesFusionnees} from '../../src/fusionFiches.js';
// (20 déc.) le lecteur pose la PREUVE « encore en ligne » de chaque annonce : les vraies règles.
import {preuveLbc,preuveEbay,preuveVinted,preuveVestiaire} from '../../src/retrait/aMontrer.js';
// (1er janv. 2027) les brouillons Vinted nés d'eBay : la vraie requête et les vraies règles de lien.
import {Q_BROUILLONS_EBAY,liensDesBrouillons,identiteParLien} from '../../src/ebay/liensEbayVinted.js';
import { createRequire as creerRequireSourceApp } from 'node:module';
creerRequireSourceApp(import.meta.url)('../_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const s=fs.readFileSync(new URL('../../src/App.jsx',import.meta.url),'utf8');
const debut=s.indexOf('  const chargerRetraitsMulti = async () => {');
const bloc=s.slice(debut,s.indexOf('\n  };',debut)+5);
assert.ok(debut >= 0 && bloc.endsWith('  };'), 'le banc isole le lecteur, pas les effets React qui le suivent');
let lectures=0,etranger=false,retarder=false,fin;const AUTH={user:{id:'vendeur-a'}};
const ad={id:'900',account:'lbc-a',status:'active',ref:'7',subject:'Même titre pour tous',url:'https://www.leboncoin.fr/ad/chaussures/900'};
const numero={numero:'7'};
const dependances={Q_BROUILLONS_EBAY,liensDesBrouillons,identiteParLien,preuveLbc,preuveEbay,preuveVinted,preuveVestiaire,memesPairesFiches,CLE_FUSIONS,pairesFusionnees,AUTH,retraitsVestiaire,motsVendeur:()=>null,avecNumerosVc:x=>x,numeros:{'11':numero},lireTout:async q=>{assert.ok(q.includes('owner=eq.vendeur-a')&&!q.includes('select=*'));lectures++;if(q.includes('id=in.(vc_listings,vc_ventes)'))return [];if(q.includes(Q_BROUILLONS_EBAY))return [];if(retarder)await new Promise(r=>fin=r);return [{id:'lbc_listings',owner:etranger?'vendeur-b':'vendeur-a',items:{900:ad}},{id:'lbc_ventes',owner:'vendeur-a',ventes:{}},{id:'lbc_accounts',owner:'vendeur-a',accounts:{'lbc-a':{id:'lbc-a',sessionAt:'2026-10-29'}}}];},lireEbayTous:async base=>base==='ebay_orders'?{items:[{orderId:'o1',lineItems:[{legacyItemId:'800',sku:'VRM-7'}]}],lignes:[{compte:{ref:'principal'},ligne:{complet:true,capturedAt:1234}}]}:{items:[],lignes:[{compte:{ref:'principal'},ligne:{complet:true,capturedAt:1234}}]},load:()=>({}),comptesLbcProuves:()=>new Set(),comptesLbcSession:a=>new Set(Object.keys(a)),idCompteLbcApp:String,annoncesLbcVendues:()=>new Set(),numeroLbcIdentite:(v,items)=>items[v.itemId]?.ref||'',annonceLbcEnVente:a=>a.status==='active',etatAnnonceLeboncoin:a=>({etat:a.status}),lienAnnonceLeboncoin:a=>a.url,lbcAnnulee:()=>false,numEbayLu:()=>null,commandeEbayEngagee:()=>true,numLigneEbay:()=> '7',listings:{items:[{id:'11',title:'Même titre pour tous',_acc:{vinted_user_id:'123'}}],lues:{'123':1234}},sales:{items:[]},txnPret:true,accounts:[{vinted_user_id:'123'}],venduesVinted:new Set(),acctOffOf:()=>false,blockedAccts:new Set(),acctOff:()=>false,accNameOf:()=> 'Vinted Alice',txnItem:{},classifyOrderStatus:()=> 'completed'};
// (27 nov.) Les lectures Leboncoin/Vestiaire/eBay passent par UNE lecture partagée (lireLecturesAilleurs, Comptabilite.jsx) : le banc charge la VRAIE (cache compris) et l'oublie entre deux scénarios, comme le fait un changement de données.
const sc=fs.readFileSync(new URL('../../src/ecrans/Comptabilite.jsx',import.meta.url),'utf8');
const d1=sc.indexOf('const LECTURES_AILLEURS = '),d2=sc.indexOf('const lireLecturesAilleurs = '),d3=sc.indexOf('\n};',d2)+3;
assert.ok(d1>=0&&d2>d1&&d3>d2,'la lecture partagée existe');
const partage=new Function(sc.slice(d1,sc.indexOf('\n',sc.indexOf('const oublierLecturesAilleurs = ')))+'\n'+sc.slice(d2,d3)+';return {lireLecturesAilleurs,oublierLecturesAilleurs};')();
dependances.lireLecturesAilleurs=partage.lireLecturesAilleurs;
// (29 déc.) la garde « Leboncoin utilisé ? » (src/offresGarde.js) : la VRAIE, importée.
dependances.leboncoinUtilise=leboncoinUtilise;dependances.ebayPasUtilise=ebayPasUtilise;
const lire0=new Function(...Object.keys(dependances),bloc+';return chargerRetraitsMulti;')(...Object.values(dependances));
const lire=()=>{partage.oublierLecturesAilleurs();return lire0();};
let data=await lire();assert.equal(lectures,3);assert.ok(data.memes!==undefined,'le lecteur rend les mêmes paires (deux comptes)');assert.ok(data.ventes.some(v=>v.plateforme==='eBay'));let lignes=articlesVendusAilleurs(data).lignes;assert.equal(lignes.length,2);assert.ok(lignes.some(x=>x.plateforme==='Leboncoin'&&x.id==='900'&&x.onglet==='leboncoin'));assert.ok(lignes.some(x=>x.plateforme==='Vinted'&&x.id==='11'));
etranger=true;data=await lire();assert.ok(data.manques.includes('Leboncoin non relu'));assert.ok(!data.annonces.some(x=>x.plateforme==='Leboncoin'));
retarder=true;const attente=lire();await new Promise(r=>setTimeout(r,0));AUTH.user.id='vendeur-b';fin();await assert.rejects(attente,/Session modifiée/);
console.log('Adaptateur réel : sources eBay.items, liens Leboncoin, propriétaire et changement de session vérifiés');
