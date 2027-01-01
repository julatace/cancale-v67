// (1er janv. 2027) ARGENT RECALCULÉ À PART : registre, export comptable, URSSAF, factures, TVA et numéros autour de minuit de Paris, données inventées.
'use strict';
(async()=>{
const {pathToFileURL}=require('url'),path=require('path');const S=pathToFileURL(path.join(__dirname,'..','src')).href+'/';
const R=await import(S+'registres.js'),X=await import(S+'exportComptable.js'),U=await import(S+'exportUrssaf.js'),F=await import(S+'facturePro/registre.js'),FR=await import(S+'facturePro/regle.js'),RC=await import(S+'registresConformes.js'),Z=await import(S+'exportComptableZip.js');
let ko=0;const ok=(n,c,d='')=>{if(!c)ko++;console.log((c?'✅ ':'❌ ')+n+(d!==''?' · '+d:''));};
const now=Date.parse('2027-01-01T09:00:00Z');
// instants piégés : 23:30Z le 31/12 = 1er janvier à Paris ; 22:59:59Z = 31 décembre
const T=[['2026-12-31T22:59:59Z','2026-12',10.10],['2026-12-31T23:00:00Z','2027-01',20.20],['2026-12-31T23:30:00Z','2027-01',30.30],['2026-01-01T00:00:00Z','2026-01',40.40],['2025-12-31T23:30:00Z','2026-01',50.50],['2026-06-15T10:00:00Z','2026-06',0.07]];
const lignes=T.map(([d,ym,eur],i)=>({id:'vinted:'+(1000+i),ts:Date.parse(d),ym,eur,plateforme:'Vinted',titre:'article '+i,dateVente:d}));
const decl={lignes,ecartees:[],aDater:[{id:'vinted:9',eur:5,plateforme:'Vinted',titre:'x'}]};
const som=(f)=>Math.round(T.filter(([,ym])=>f(ym)).reduce((s,x)=>s+x[2]*100,0))/100;
for(const [p,f] of [['2026',y=>y.startsWith('2026')],['2027',y=>y.startsWith('2027')],['2027-01',y=>y==='2027-01'],['2026-12',y=>y==='2026-12'],['2026-T4',y=>['2026-10','2026-11','2026-12'].includes(y)],['2027-T1',y=>y.startsWith('2027')],['2027-02',()=>false]]){
 const L=R.livreDesRecettes({decl,periode:p});ok('livre '+p,L.total===som(f)&&L.n===T.filter(([,y])=>f(y)).length,L.total+' / '+L.n);
 for(const l of L.lignes){const y=l.date.slice(6)+'-'+l.date.slice(3,5);ok('  date écrite dans la période '+p+' '+l.date,f(y));}
 if(p==='2027-02'){const c=R.csvRegistre(L,{maintenant:now});ok('  période vide : 0 recette, total 0,00, la vente à dater listée à part',/Recettes;0\r/.test(c)&&/Dans aucune période/.test(c)&&/;5,00;/.test(c));}
}
const mois=[...new Set(T.map(t=>t[1]))].sort().map(ym=>({ym,n:T.filter(t=>t[1]===ym).length,ca:som(y=>y===ym)}));
const montantPeriode=(b,l,t)=>{const m=l.mois.filter(x=>b.yms.includes(x.ym));const ca=Math.round(m.reduce((s,x)=>s+x.ca*100,0))/100;return{ca,apayer:Math.round(ca*t)/100,partiel:false};};
const aPayer=(c,t)=>Math.round(c*t)/100;
for(const p of ['2026','2027','2027-01','2027-T1','2026-T4']){
 const L=R.livreDesRecettes({decl,periode:p});
 const D=X.donneesExportComptable({periode:p,recettes:L,achats:null,ligne:{mois},regime:'micro',taux:12.4,montantPeriode,aPayer,maintenant:now});
 ok('export '+p+' : total des ventes = CA déclaré',D.totalVentes===L.total&&D.caDeclare===L.total,[D.totalVentes,D.caDeclare,D.urssaf].join(' '));
 ok('  aucun mois à venir listé',D.caParMois.every(m=>m.ym<='2027-01'));
 const u=U.donneesExportUrssaf(D,{rythme:p.includes('T')?'trimestriel':'mensuel',maintenant:now,aPayer});ok('urssaf '+p,u.montant===L.total,'avant le '+u.limite);
}
const vide=X.donneesExportComptable({periode:'2027-01',recettes:R.livreDesRecettes({decl:{lignes:[],ecartees:[],aDater:[]},periode:'2027-01'}),ligne:{mois:[]},regime:'micro',taux:12.4,montantPeriode,aPayer,maintenant:now});
const val=(d,k)=>(X.resumeExport(d).find(x=>x[2]===k)||[])[1];ok('mois vide LU : 0,00 €',/^0,00\s€$/.test(val(vide,'ca'))&&val(vide,'n-ventes')==='0');
const pasLu=X.donneesExportComptable({periode:'2027-01',recettes:null,ligne:null,regime:'micro',taux:12.4,montantPeriode,aPayer,maintenant:now});ok('mois PAS LU : « — », jamais 0',['n-ventes','total-ventes','ca','urssaf'].every(k=>val(pasLu,k)==='—'));
ok('1er janvier : la période bouclée est celle de 2026',Z.periodeBouclee('mois',now)==='2026-12'&&Z.periodeBouclee('annee',now)==='2026'&&U.periodeUrssafParDefaut('trimestriel',now)==='2026-T4');
ok('les années proposées tournent à minuit de PARIS',X.periodesExport('annee',Date.parse('2026-12-31T23:00:00Z'))[0]==='2027'&&X.periodesExport('annee',Date.parse('2026-12-31T22:59:00Z'))[0]==='2026');
// Factures
const f=(n,iso,ttc,av)=>({id:'email_invoice_'+(av?'av_':'')+n,numero:n,status:'x',emiseLe:iso,type:av?'avoir_pro':'facture_pro',ttc,ht:ttc,tva:0,transaction:'1'});
const rows=[f('FA-2026-0039','2026-12-30T10:00:00Z',1000),f('FA-2026-0040','2026-12-31T22:59:00Z',2000),f('FA-2027-0041','2026-12-31T23:00:00Z',3000),f('FA-2027-0043','2027-01-01T10:00:00Z',4000),f('AV-2027-0001','2027-01-01T10:00:00Z',-1000,true)];
const lr=F.lignesRegistre(rows);ok('jour d’émission de Paris',lr.find(l=>l.numero==='FA-2027-0041').emiseJour==='01/01/2027');
for(const [p,n,t] of [['2026',2,3000],['2027',3,6000],['2026-12',2,3000],['2027-01',3,6000]]){const x=F.totauxRegistre(lr.filter(l=>F.dansPeriode(l,p)));ok('factures '+p,x.n===n&&x.ttc===t,x.n+' / '+x.ttc);}
const tr=F.trousNumerotation(rows);ok('trous : 42 seulement (et 1 à 38 absents du jeu)',tr.facture.manquants.includes(42)&&!tr.facture.manquants.includes(41),tr.facture.manquants.length);
ok('numéro',FR.numeroFacture('FA',2027,41)==='FA-2027-0041');ok('année Paris',FR.anneeParis('2026-12-31T23:00:00Z')==2027&&FR.anneeParis('2026-12-31T22:59:00Z')==2026);
for(const [c,t,ht] of [[9999,20,8333],[1,20,1],[12345,5.5,11701]]){const m=FR.montants(c,'normal',t);ok('TVA '+c+' à '+t+' %',m.ht===ht&&m.ht+m.tva===c);}
ok('franchise : aucune TVA',FR.montants(5000,'franchise',0).tva===null);
// Saisie à la main : 2027 repart à 1 sans toucher 2026, un n° supprimé reste pris.
const N=await import(S+'factureNumero.js');const fs=[{number:'2026-000012'}];
ok('facture à la main : 2027-000001 après 2026-000012',N.prochainNumeroFacture({factures:fs,pris:{},ent:'e',annee:2027})==='2027-000001'&&N.prochainNumeroFacture({factures:fs,pris:{},ent:'e',annee:2026})==='2026-000013');
ok('n° supprimé jamais redonné',N.prochainNumeroFacture({factures:[],pris:N.noterNumeroPris({},'2027-000004','e'),ent:'e',annee:2027})==='2027-000005');
console.log(ko?ko+' ❌':'tout vert');
process.exit(ko?1:0);
})().catch((e)=>{console.error(e);process.exit(1);});
