const NAV=[['Général',[['journee','accueil','Aujourd’hui'],['stock','stock','Stock'],['argent','euro','Argent'],['emails','mail','E-mails',3]]],['Vinted',[['annonces','doc','Annonces'],['ventes','vente','Ventes',6],['achats','panier','Achats',3],['messages','msg','Messages',3],['favoris','coeur','Favoris et offres',14]]],['eBay',[['ebay-annonces','doc','Annonces'],['ebay-commandes','vente','Commandes',2],['ebay-messages','msg','Messages'],['ebay-offres','tag','Offres',2],['ebay-retours','retour','Retours et litiges'],['ebay-perf','graph','Performances']]],['Outils',[['automatisations','auto','Automatisations'],['etat','etat','État des actions'],['scanner','scan','Scanner'],['comptes','gens','Comptes et sites'],['communaute','mega','Communauté'],['admin','cle','Administration']]]];
const plies=new Set(['eBay']);
const actif=(id,n)=>{const r={declarer:'argent',stats:'argent',factures:'argent',semaine:'journee',extension:'comptes',creer:'annonces',serie:'annonces','ebay-vide':'ebay-annonces','ebay-trafic':'ebay-annonces','ebay-promotion':'ebay-annonces',sansabo:'ventes'};const v=r[id]||(id.startsWith('ebay-')?id:id.startsWith('admin')?'admin':id.split('-')[0]);return v===n;};
const cote=id=>`<div class="cote"><div class="marque">${LOGO.replace('width:92px;height:34px','width:62px;height:22px')}<span class="sp"></span><span class="r1">${b('',{i:'loupe',c:'g s',n:'Chercher',open:'cherche'})}</span></div><button type="button" class="nouv" data-go="creer">${ic('plus')}<span>Créer une annonce</span></button><nav class="nav">${NAV.map(([g,l])=>`<h6 style="padding:0"><button type="button" data-plie="${g}" aria-expanded="${!plies.has(g)}" style="display:flex;justify-content:space-between;width:100%;padding:13px 10px 6px;color:inherit;font:inherit">${g}<span style="transform:rotate(${plies.has(g)?-90:0}deg)">${ic('bas').replace('class="i"','class="i" style="width:12px;height:12px"')}</span></button></h6>${plies.has(g)?'':l.map(n=>`<button type="button" class="n" data-go="${n[0]}" title="${n[2]}" aria-current="${actif(id,n[0])?'page':'false'}">${ic(n[1])}<span>${n[2]}</span>${n[3]?`<span class="c">${n[3]}</span>`:''}</button>`).join('')}`).join('')}</nav><div class="pied"><button type="button" data-go="extension">${ic('puzzle')}<span><b>Extension</b><small>allumée sur Chrome</small></span></button><button type="button" data-open="params/compte"><span class="av">C</span><span><b>Camille</b><small>Paramètres</small></span></button></div></div>`;
let cur='journee',red=false,fen=null,mnu=null;
const cadre=document.getElementById('cadre'),choix=document.getElementById('choix');
const EC=[...ORD.map(id=>({h:id,g:PG[id].g,n:PG[id].nom})),...Object.keys(SEC).map(k=>({h:'journee!params/'+k,g:'Paramètres',n:SEC[k][0]})),...Object.keys(M).filter(k=>k!=='republier').map(k=>({h:(FOND[k]||FOND[M[k].g]||'journee')+'!'+k,g:'Fenêtres · '+M[k].g,n:M[k].nom}))];
EC.splice(ORD.length,0,...[['annonces~a0','Annonces, choisir une action'],['annonces~a1','Annonces, filtres'],['annonces~a2','Annonces, trier'],['annonces~a3','Annonces, colonnes'],['annonces~a4','Annonces, ⋯ d’un article'],['annonces~s','Annonces, 3 articles choisis'],['annonces-grille~s','Grille, 3 articles choisis'],['ventes~a0','Ventes, choisir une action'],['ventes~a1','Ventes, filtres'],['ventes~a2','Ventes, imprimer'],['ventes~a4','Ventes, ⋯ d’une vente'],['ventes~s','Ventes, 3 colis choisis'],['achats~a0','Achats, choisir une action'],['achats~a1','Achats, filtres'],['achats~a2','Achats, trier'],['achats~a3','Achats, outils'],['achats~a5','Achats, ⋯ d’un achat'],['achats~s','Achats, 3 achats choisis'],['achats~c','Choisir un compte'],['favoris~s','Favoris, 3 personnes choisies'],['messages~a0','Messages, ⋯'],['messages~a1','Conversation, ⋯'],['ebay-annonces~a3','eBay, ⋯ d’une annonce'],['ebay-commandes~a1','eBay, ⋯ d’une commande'],['journee~r','Barre réduite']].map(x=>({h:x[0],g:'Menus ouverts',n:x[1]})));
{const gs=[...new Set(EC.map(e=>e.g))];choix.innerHTML=gs.map(g=>`<optgroup label="${g}">${EC.filter(e=>e.g===g).map(e=>`<option value="${e.h}">${e.n}</option>`).join('')}</optgroup>`).join('');}
function rendre(){if(cur.startsWith('ebay'))plies.delete('eBay');const h=PG[cur].f();let v;
 if(h.startsWith('IMG'))v=`<img class="val" alt="Écran validé" src="${VAL[h[3]]}">`;
 else if(h[0]==='!')v=h.slice(1);
 else if(h[0]==='X')v=h.slice(h.indexOf('|')+1);
 else v=`<div class="app ${red?'reduit':''}">${cote(cur)}<main class="main">${h}</main></div>`;
 cadre.innerHTML=v+(fen?fenetre(fen):'');
 if(red&&h[0]==='X')cadre.querySelector('.app').classList.add('reduit');
 if(mnu){const Z=[...cadre.querySelectorAll('.zone .pop,.volets .pop')];if(mnu[0]==='a')Z[+mnu.slice(1)]?.querySelector('[data-pop]').click();if(mnu==='c')cadre.querySelector('.tete .pop [data-pop]').click();if(mnu==='s'){[...cadre.querySelectorAll('[data-un]')].slice(0,3).forEach(c=>c.setAttribute('aria-checked','true'));compter();}}
 const cle=cur+(mnu?'~'+mnu:'')+(fen?'!'+fen:'');const i=EC.findIndex(e=>e.h===cle);const j=i<0?EC.findIndex(e=>e.h.endsWith('!'+fen)):i;if(j>=0){choix.value=EC[j].h;document.getElementById('pos').textContent=`${j+1} / ${EC.length}`;}
 const z=cadre.querySelector('.nav [aria-current=page]');if(z)z.scrollIntoView({block:'nearest'});}
function fenetre(id){if(id.startsWith('params/'))return`<div class="vo" data-vo>${params(id.slice(7))}</div>`;const m=M[id];if(m.ty==='img')return`<div class="vo" data-vo><img class="val" alt="Fenêtre Republication, validée" src="${VAL.r}"><span style="position:absolute;top:16px;right:16px">${b('Fermer',{x:' data-ferme'})}</span></div>`;
 return`<div class="vo" data-vo><div class="fe ${m.ty==='d'?'ti':''}" style="width:${m.w}px" role="dialog" aria-label="${m.nom}"><header>${m.t||'Rechercher'}<span class="sp"></span>${b('',{i:'x',c:'s g',n:'Fermer',x:' data-ferme'})}</header><div class="c">${m.corps()}</div>${m.pied?`<footer>${m.pied()}</footer>`:''}</div></div>`;}
let tT;const toast=t=>{document.querySelector('.toast')?.remove();cadre.insertAdjacentHTML('beforeend',`<div class="toast" role="status">${t}</div>`);clearTimeout(tT);tT=setTimeout(()=>document.querySelector('.toast')?.remove(),1800);};
const aller=(h,p=1)=>{const[q,f]=h.split('!'),[a,m]=q.split('~');if(PG[a])cur=a;fen=f||null;mnu=m||null;red=m==='r'||(red&&!f&&p!==2);if(p)try{history.replaceState(null,'','#'+h)}catch(_){}rendre();};
const compter=()=>{const n=cadre.querySelectorAll('[data-un][aria-checked=true]').length,B=cadre.querySelector('.barre');cadre.querySelectorAll('[data-un]').forEach(c=>c.closest('[data-l]').classList.toggle('sel1',c.getAttribute('aria-checked')==='true'));if(B){B.classList.toggle('o',n>0);B.querySelector('span').textContent=n+(n>1?' sélectionnés':' sélectionné');}};
const bas=(e,a)=>e.setAttribute(a,e.getAttribute(a)!=='true');
cadre.addEventListener('click',ev=>{const q=s=>ev.target.closest(s);let e;
 const pops=[...cadre.querySelectorAll('.pop.o')];
 if(e=q('[data-pop]')){const p=e.parentNode;ev.stopPropagation();pops.forEach(x=>x!==p&&x.classList.remove('o'));p.classList.toggle('o');const m=p.querySelector('.mn'),r=m.getBoundingClientRect(),c=cadre.getBoundingClientRect();if(p.classList.contains('o')&&r.bottom>c.bottom-10)m.classList.add('h');return;}
 if(e=q('[data-ck]')){const k=e.querySelector('.ck');bas(k,'aria-checked');return;}
 if(!q('.mn'))pops.forEach(x=>x.classList.remove('o'));
 if(e=q('[data-tout]')){bas(e,'aria-checked');const v=e.getAttribute('aria-checked');cadre.querySelectorAll('[data-un]').forEach(c=>c.setAttribute('aria-checked',v));return compter();}
 if(e=q('[data-rien]')){cadre.querySelectorAll('[data-un],[data-tout]').forEach(c=>c.setAttribute('aria-checked','false'));return compter();}
 if(e=q('.ck')){bas(e,'aria-checked');return compter();}
 if(e=q('.sw'))return bas(e,'aria-checked');
 if(e=q('[data-seg]')){e.parentNode.querySelectorAll('[data-seg]').forEach(x=>x.setAttribute('aria-pressed',x===e));return;}
 if(e=q('[data-seg-m]'))return bas(e,'aria-pressed');
 if(e=q('[data-bascule]'))return e.classList.toggle('on');
 if(e=q('[data-reduire]')){red=!red;return rendre();}
 if(e=q('[data-plie]')){const g=e.dataset.plie;plies.has(g)?plies.delete(g):plies.add(g);return rendre();}
 if(e=q('[data-tri]')){const t=e.closest('table').tBodies[0],i=[...e.closest('tr').children].indexOf(e.closest('th'));const v=r=>{const x=r.children[i].textContent.trim();const n=parseFloat(x.replace(/[^\d,-]/g,'').replace(',','.'));return isNaN(n)?x:n;};const s=e.dataset.s==='1'?-1:1;e.dataset.s=s;[...t.rows].sort((a,b)=>{const x=v(a),y=v(b);return(typeof x===typeof y?(x>y?1:x<y?-1:0):0)*s;}).forEach(r=>t.append(r));return;}
 if(e=q('[data-ferme]')){return aller(cur);}
 if(ev.target.matches('[data-vo]'))return aller(cur);
 if(e=q('input,select,textarea'))return;
 if(e=q('[data-ong]')){e.parentNode.querySelectorAll('[role=tab]').forEach(x=>x.setAttribute('aria-selected',x===e));const P=[...cadre.querySelectorAll('[data-pan]')];P.forEach(p=>p.hidden=p.dataset.pan!==e.dataset.ong);return;}
 if(e=q('.fil:not([data-go]):not([data-open]):not([data-dit])')){if(PG['messages']&&cur==='messages-vide')return aller('messages');e.parentNode.querySelectorAll('.fil').forEach(x=>x.setAttribute('aria-current',x===e));return;}
 if((e=q('[data-go],[data-open],[data-dit],button'))||(e=q('tr[data-open],.ca[data-open]'))){
  if(e.dataset.go&&PG[e.dataset.go])return aller(e.dataset.go);
  if(e.dataset.open)return aller(cur+'!'+e.dataset.open);
  if(e.dataset.dit){const f=e.closest('.fe>footer');if(f&&fen)aller(cur);return toast(e.dataset.dit);}
  if(e.closest('.mn'))e.closest('.pop').classList.remove('o');
  return toast((e.textContent.trim()||e.getAttribute('aria-label')||'Fait'));
 }});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(cadre.querySelector('.pop.o'))cadre.querySelectorAll('.pop.o').forEach(x=>x.classList.remove('o'));else if(fen)aller(cur);}if((e.key===' '||e.key==='Enter')&&e.target.matches?.('.ck')){e.preventDefault();e.target.click();}});
const pas=d=>{let i=EC.findIndex(e=>e.h===choix.value);aller(EC[(i+d+EC.length)%EC.length].h);};
document.getElementById('av').onclick=()=>pas(-1);document.getElementById('ap').onclick=()=>pas(1);choix.onchange=()=>aller(choix.value);
const ech=()=>{const w=document.documentElement.clientWidth,H=innerHeight-48;const s=Math.min(w/1440,Math.max(H/900,w/1440*.0+.0001)>w/1440?w/1440:Math.max(H/900,.25));cadre.style.transform=`scale(${s})`;cadre.style.left=Math.max(0,(w-1440*s)/2)+'px';document.body.style.height=48+900*s+'px';};
addEventListener('resize',ech);addEventListener('hashchange',()=>{const h=decodeURIComponent(location.hash.slice(1));h&&aller(h,0);});ech();
{const h=decodeURIComponent(location.hash.slice(1));aller(h&&PG[h.split(/[!~]/)[0]]?h:'achats',0);}
