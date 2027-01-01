// audit-drapeaux : défaut éteint, tirage stable, 10 % ≈ 10 %, tué = éteint, route servie.
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
(async()=>{const m=await import(path.join(R,'src/drapeaux.js'));let ko=0;const ok=(c,t)=>{if(!c){ko++;console.log('ROUGE',t)}};
ok(!m.drapeauActif({},'demo','u1'),'absent ⇒ éteint');ok(!m.drapeauActif(null,'demo','u1'),'pas su ⇒ éteint');
ok(!m.drapeauActif({demo:{pourcent:100,tue:true}},'demo','u1'),'tué ⇒ éteint');ok(!m.drapeauActif({demo:{pourcent:100}},'demo',''),'sans compte ⇒ éteint');
let n=0;for(let i=0;i<10000;i++)if(m.drapeauActif({demo:{pourcent:10}},'demo','c'+i))n++;ok(n>800&&n<1200,'10 % ≈ '+n/100);
ok(m.drapeauActif({demo:{pourcent:10}},'demo','c7')===m.drapeauActif({demo:{pourcent:10}},'demo','c7'),'stable');
let inclus=true;for(let i=0;i<2000;i++){if(m.drapeauActif({demo:{pourcent:10}},'demo','c'+i)&&!m.drapeauActif({demo:{pourcent:50}},'demo','c'+i))inclus=false}ok(inclus,'10 % ⊂ 50 %');
ok(m.drapeauActif({demo:{pourcent:100}},'demo','u1'),'100 % ⇒ allumé');
const api=fs.readFileSync(path.join(R,'api/compte.js'),'utf8');ok(/mode === 'drapeaux'/.test(api)&&/VRM_DRAPEAUX/.test(api),'route drapeaux servie');
console.log(ko?'audit-drapeaux : '+ko+' rouge(s)':'audit-drapeaux : vert');process.exit(ko?1:0)})();
