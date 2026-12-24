'use strict';
const fs = require('fs'), path = require('path');
const OUT = '/tmp/claude-0/s/642017485708/scratchpad/maqsrc/out';
fs.mkdirSync(OUT, { recursive: true });

// vignette chaussure en SVG (données inventées) — fond teinté, chaussure claire
function shoe(hue, dark) {
  const bg = dark ? `hsl(${hue},16%,15%)` : `hsl(${hue},26%,90%)`;
  const sole = dark ? `hsl(${hue},24%,70%)` : `hsl(${hue},34%,46%)`;
  const body = dark ? `hsl(${hue},30%,58%)` : `hsl(${hue},40%,60%)`;
  const s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><rect width='400' height='400' fill='${bg}'/><path d='M58 258 C84 206 150 198 182 176 L232 150 C252 178 286 190 326 196 C352 200 360 222 356 250 L356 268 L58 268 Z' fill='${body}'/><rect x='58' y='268' width='298' height='20' rx='8' fill='${sole}'/><path d='M150 182 l16 40 M186 168 l16 44 M222 160 l14 44' stroke='${bg}' stroke-width='7' stroke-linecap='round' opacity='.5'/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
}
// icônes trait (24)
const I = {
  scan:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7 12h10"/></svg>`,
  msg:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-3.2A8.4 8.4 0 1 1 21 11.5Z"/></svg>`,
  grid:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>`,
  back:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
  search:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>`,
  filter:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
  print:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V4h10v4M7 18H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 15h10v5H7z"/></svg>`,
  cam:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 0 1 2-2h2l1.2-1.6a1 1 0 0 1 .8-.4h6a1 1 0 0 1 .8.4L19 6h0a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.2"/></svg>`,
  chev:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>`,
  check:`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`,
  sort:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/></svg>`,
  alert:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/></svg>`,
  bolt:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>`,
  box:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>`,
  t_today:`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h2l2-5 3 9 3-13 2.5 9H21"/></svg>`,
  t_vinted:`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M8.5 8a3.5 3.5 0 0 1 7 0"/></svg>`,
  t_stock:`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-6h6v6"/></svg>`,
  t_money:`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.2a3.5 3.5 0 0 0-5.3 4.2M9 12h4.5"/></svg>`,
};
const V = `<span class="vb">V</span>`;

function head(title) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=390,initial-scale=1">
<title>${title}</title><link rel="stylesheet" href="../maq.css"></head><body>`;
}
function tabbar(active) {
  const a = (id,ic,lab,bd)=>`<a class="${active===id?'on':''}"><span class="ic">${ic}${bd?'<span class="bd"></span>':''}</span>${lab}</a>`;
  return `<nav class="tabbar">
  ${a('today',I.t_today,'Aujourd’hui',false)}
  ${a('vinted',I.t_vinted,'Vinted',true)}
  ${a('stock',I.t_stock,'Stock',false)}
  ${a('money',I.t_money,'Argent',false)}
  </nav>`;
}
function vintedBar(title, right) {
  return `<div class="tbar"><div class="tbar-row">
    <div class="back">${I.back}</div>
    <div class="ctx"><span class="logo">V</span> Vinted</div>
    <div class="grow"></div>${right||''}
  </div></div><h1 class="h1">${title}</h1>`;
}
const foot = `<div class="spacer"></div></body></html>`;

/* ---------------- AUJOURD'HUI ---------------- */
function aujourdhui(dark) {
  const ph = (h,num,px)=>`<div class="ph"><img src="${shoe(h,dark)}"><span class="num">N°${num}</span><span class="px">${px}</span></div>`;
  return head('Aujourd’hui')+`<div class="app">
  <div class="tbar"><div class="tbar-row">
    <h1 class="h1" style="margin:0;flex:1">Aujourd’hui</h1>
    <div class="rond">${I.scan}</div>
    <div class="rond">${I.msg}<span class="pastille">9</span></div>
    <div class="rond">${I.grid}</div>
  </div></div>
  <div class="hero">
    <div class="lab">Vendu cette semaine</div>
    <div class="big">324,00<span class="eur">€</span></div>
    <div class="meta">9 ventes · <span style="color:var(--gris)">−47 % vs semaine passée</span></div>
    <svg class="spark" viewBox="0 0 320 92" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark?'#F5F5F7':'#16181D'}" stop-opacity=".16"/><stop offset="1" stop-color="${dark?'#F5F5F7':'#16181D'}" stop-opacity="0"/></linearGradient></defs>
      <path d="M0 40 L53 30 L106 44 L160 22 L213 40 L266 58 L319 70 L319 92 L0 92 Z" fill="url(#g)"/>
      <path d="M0 40 L53 30 L106 44 L160 22 L213 40 L266 58 L319 70" fill="none" stroke="${dark?'#F5F5F7':'#16181D'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="319" cy="70" r="4" fill="${dark?'#F5F5F7':'#16181D'}"/></svg>
  </div>
  <div class="geste"><div class="ic">${I.print}</div><div class="t"><b>Imprimer 6 bordereaux</b><span>6 colis prêts · limite demain</span></div><div class="chev">${I.chev}</div></div>
  <div class="grp-h">ton argent</div>
  <div class="wallet">
    <div><div class="lab"><span class="dot g"></span>En attente</div><div class="val">412,50 €</div></div>
    <div><div class="lab"><span class="dot s"></span>Disponible</div><div class="val">128,00 €</div></div>
  </div>
  <div class="srow"><div class="ic">${I.cam}</div><div class="t">Créer une nouvelle annonce</div><div class="chev">${I.chev}</div></div>
  <div class="srow"><div class="ic" style="color:var(--sable);background:color-mix(in srgb,var(--sable) var(--touche-f),transparent)">${I.bolt}</div><div class="t">À faire — 4 choses <span style="color:var(--faible);font-weight:400">· coût d’achat, 2 N°…</span></div><div class="chev">${I.chev}</div></div>
  <div class="sec-row"><div class="sec">Dernières ventes</div><a>Tout voir</a></div>
  <div class="strip">${ph(10,'88','58 €')}${ph(135,'160','58 €')}${ph(190,'16','44 €')}${ph(250,'207','30 €')}${ph(40,'91','37 €')}</div>
  </div>${tabbar('today')}${foot}`;
}

/* ---------------- ANNONCES ---------------- */
function annonces(dark) {
  const row=(h,ttl,num,taille,px,tag)=>`<div class="li"><div class="vign"><img src="${shoe(h,dark)}"></div>
    <div class="mid"><div class="ttl">${ttl}</div><div class="msub"><span class="num">N°${num}</span>· Taille ${taille} <span class="site">V</span></div></div>
    <div class="right"><div class="px">${px}</div>${tag}</div></div>`;
  const EL=`<span class="tag enligne"><span class="d"></span>En ligne</span>`;
  const BR=`<span class="tag brouillon">Brouillon</span>`;
  return head('Annonces')+`<div class="app">
  ${vintedBar('Annonces', `<div class="rond">${I.grid}</div>`)}
  <div class="toolbar"><div class="search">${I.search} N°, modèle, taille</div><div class="ficon">${I.filter}</div></div>
  <div class="pills">
    <div class="pill on">En ligne <span class="n">36</span></div>
    <div class="pill">Brouillons <span class="n">1</span></div>
    <div class="pill">Masqué <span class="n">1</span></div>
    <div class="pill">Vendu <span class="n">52</span></div>
    <div class="pill">Tous <span class="n">90</span></div>
  </div>
  <div class="count"><span>36 articles · 3 comptes</span><span class="sort">${I.sort} Plus récentes</span></div>
  <div class="list">
    ${row(135,'Nike Spezial','73','36','30,00 €',EL)}
    ${row(10,'Nike Samba','1','36','30,00 €',EL)}
    ${row(190,'Nike Air Max 1','145','36','30,00 €',EL)}
    ${row(220,'Adidas Spezial','2','37','37,00 €',EL)}
    ${row(95,'Adidas Air Max 1','74','37','37,00 €',EL)}
    ${row(300,'New Balance 550','312','42','45,00 €',EL)}
    ${row(40,'Asics Gel 1130','208','41','42,00 €',BR)}
  </div>
  </div>${tabbar('vinted')}${foot}`;
}

/* ---------------- VENTES ---------------- */
function ventes(dark) {
  const row=(h,ttl,sub,num,px,tagHtml,sel)=>`<div class="li">
    <div class="chk${sel?' on':''}">${sel?I.check:''}</div>
    <div class="vign"><img src="${shoe(h,dark)}"></div>
    <div class="mid"><div class="ttl">${ttl}</div><div class="msub">${sub} · <span class="num">N°${num}</span> <span class="site">V</span></div><div style="margin-top:6px">${tagHtml}</div></div>
    <div class="right"><div class="px">${px}</div></div></div>`;
  const faire=`<span class="tag faire"><span class="d"></span>À envoyer · limite ≈3 j</span>`;
  const faire2=`<span class="tag faire"><span class="d"></span>À envoyer · limite ≈2 j</span>`;
  return head('Ventes')+`<div class="app" style="padding-bottom:132px">
  ${vintedBar('Ventes', `<div class="rond">${I.search}</div>`)}
  <div class="pills">
    <div class="pill on">En cours <span class="n">60</span></div>
    <div class="pill">Terminées <span class="n">90</span></div>
    <div class="pill">Annulées <span class="n">4</span></div>
    <div class="pill">Retours <span class="n">2</span></div>
  </div>
  <div class="grp-h" style="display:flex;justify-content:space-between;margin-right:16px"><span>à envoyer · 30</span><span style="color:var(--faible)">6 prêts · 24 à vérifier</span></div>
  <div class="list">
    ${row(135,'New Balance XT-6','Taille 40','88','58,00 €',faire,true)}
    ${row(95,'New Balance XT-6','Taille 40','160','58,00 €',faire,true)}
    ${row(220,'New Balance XT-6','Taille 40','16','58,00 €',faire2,true)}
    ${row(10,'Nike Dunk Low','Taille 42','207','44,00 €',faire,false)}
    ${row(300,'Adidas Samba OG','Taille 39','312','52,00 €',faire2,false)}
    ${row(40,'Asics Gel-Kayano','Taille 41','208','49,00 €',faire,false)}
  </div>
  <div class="actionbar"><div class="t">6 sélectionnés</div><div class="btn">${I.print} Imprimer 6 bordereaux</div></div>
  </div>${tabbar('vinted')}${foot}`;
}

/* ---------------- ACHATS ---------------- */
function achats(dark) {
  const row=(h,ttl,px,vend,date,tagHtml)=>`<div class="li"><div class="vign"><img src="${shoe(h,dark)}"></div>
    <div class="mid"><div class="ttl">${ttl}</div><div class="msub"><b style="color:var(--texte);font-weight:600">${px}</b> · <span class="site">V</span> ${vend} · ${date}</div><div style="margin-top:6px">${tagHtml}</div></div>
    <div class="right">${I.chev}</div></div>`;
  const route=`<span class="tag route"><span class="d"></span>En route</span>`;
  const retirer=`<span class="tag faire"><span class="d"></span>À retirer</span>`;
  return head('Achats')+`<div class="app">
  ${vintedBar('Achats', `<div class="rond">${I.scan}</div>`)}
  <div class="counters">
    <div class="c lead"><div class="n">120</div><div class="l">En route</div></div>
    <div class="c"><div class="n">2</div><div class="l">À retirer</div></div>
    <div class="c"><div class="n">120</div><div class="l">Terminés</div></div>
  </div>
  <div class="chips"><span><i style="background:var(--grisl)"></i>À confirmer 0</span><span><i style="background:var(--grisl)"></i>Annulés 0</span></div>
  <div class="toolbar" style="margin-top:14px"><div class="search">${I.search} Marque, N°, vendeur</div><div class="ficon">${I.filter}</div></div>
  <div class="count"><span>En chemin · 60</span></div>
  <div class="list">
    ${row(190,'Salomon XT-6','21,00 €','vendeur_1','22 déc.',retirer)}
    ${row(135,'Salomon XT-6','21,00 €','vendeur_2','22 déc.',route)}
    ${row(220,'Salomon XT-6','21,00 €','vendeur_3','22 déc.',route)}
    ${row(40,'Nike Dunk','21,00 €','vendeur_1','18 déc.',route)}
    ${row(300,'Adidas Gazelle','18,50 €','vendeur_2','17 déc.',route)}
    ${row(95,'New Balance 990','64,00 €','vendeur_1','15 déc.',route)}
  </div>
  </div>${tabbar('vinted')}${foot}`;
}

/* ---------------- MESSAGES ---------------- */
function messages(dark) {
  const hues=[190,135,10,95,300,40];
  const col=(h)=>`hsl(${h},42%,${dark?'42':'52'}%)`;
  const row=(i,nm,tm,pre,num,unread,newp)=>`<div class="mrow">
    <div class="av" style="background:${col(hues[i])}">${nm.slice(0,2).toUpperCase()}${V}</div>
    <div class="mid"><div class="top"><div class="nm">${nm}</div>${unread?'<span class="unread"></span>':''}<div class="tm">${tm}</div></div>
      <div class="pre${newp?' new':''}">${pre}</div></div>
    <div class="art"><img src="${shoe(hues[i],dark)}"><span class="n">N°${num}</span></div></div>`;
  return head('Messages')+`<div class="app">
  ${vintedBar('Messages', `<div class="rond">${I.search}</div>`)}
  <div class="alert"><div class="ic">${I.alert}</div><div class="t">1 alerte à regarder</div><div class="chev">${I.chev}</div></div>
  <div class="pills">
    <div class="pill on">Toutes</div>
    <div class="pill">À répondre <span class="n">7</span></div>
    <div class="pill">Offres <span class="n">3</span></div>
    <div class="pill">Non lues <span class="n">9</span></div>
  </div>
  <div class="grp-h"><span class="site" style="display:inline-grid;vertical-align:middle;margin-right:6px">V</span>vendeur_1 · 3 comptes</div>
  <div class="list">
    ${row(0,'acheteur0','il y a 10 h','Bonjour, est-elle toujours dispo ?','1',true,true)}
    ${row(1,'marie.lou','il y a 11 h','Je propose 45 € pour les deux 🙂','2',true,true)}
    ${row(2,'acheteur2','il y a 12 h','Super, merci pour l’envoi rapide !','3',true,true)}
    ${row(3,'kevin_93','il y a 13 h','Vous faites un prix pour la paire ?','4',false,false)}
    ${row(4,'acheteur4','il y a 14 h','Bonjour, est-elle toujours dispo ?','5',false,false)}
    ${row(5,'sophie.d','il y a 15 h','Reçu, tout est parfait ⭐️','6',false,false)}
  </div>
  </div>${tabbar('vinted')}${foot}`;
}

/* ---------------- ARGENT ---------------- */
function argent(dark) {
  const bars=[42,55,48,70,62,85,58,74,66,90,80,100];
  const lab=['J','F','M','A','M','J','J','A','S','O','N','D'];
  return head('Argent')+`<div class="app">
  <div class="tbar"><div class="tbar-row">
    <h1 class="h1" style="margin:0;flex:1">Argent</h1>
    <div class="rond">${I.msg}<span class="pastille">9</span></div>
    <div class="rond">${I.grid}</div>
  </div></div>
  <div class="money-nav"><div class="seg"><b>Mois</b><span>Année</span><span>Déclarer</span></div><div class="monthpick">Déc. 2026 ${I.chev}</div></div>
  <div class="mcard">
    <div class="lab">Bénéfice en décembre</div>
    <div class="big">+862,40<span class="eur"> €</span></div>
    <div class="state"><span class="d"></span>Estimé · 14 achats sur 52 reliés</div>
  </div>
  <div class="twocol">
    <div><div class="lab">Vendu en décembre</div><div class="v">2 685,00 €<small style="color:var(--gris)">−4 % vs nov.</small></div></div>
    <div><div class="lab">Reçu (versé)</div><div class="v">1 920,00 €<small>52 ventes finalisées</small></div></div>
  </div>
  <div class="sec">Ventes finalisées sur l’année</div>
  <div class="chart">
    <div class="bars">${bars.map((b,i)=>`<div class="b${i===11?' hot':''}" style="height:${b}%"></div>`).join('')}</div>
    <div class="x">${lab.map(l=>`<span>${l}</span>`).join('')}</div>
  </div>
  <div class="grp-h">à venir</div>
  <div class="wallet">
    <div><div class="lab"><span class="dot g"></span>En attente</div><div class="val">412,50 €</div></div>
    <div><div class="lab"><span class="dot s"></span>URSSAF à prévoir</div><div class="val">333,00 €</div></div>
  </div>
  </div>${tabbar('money')}${foot}`;
}

/* ================= ORDINATEUR (1512) ================= */
function headD(title){return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="../maq.css"></head><body>`;}
function sidebar(active, sub){
  const n=(id,ic,lab,cnt)=>`<div class="nav ${active===id?'on':''}"><span class="ic">${ic}</span>${lab}${cnt?`<span class="cnt">${cnt}</span>`:''}</div>`;
  const s=(id,lab,cnt)=>`<div class="sub ${sub===id?'on':''}">${lab}${cnt?`<span class="cnt">${cnt}</span>`:''}</div>`;
  const vintedSub = active==='vinted' ? `<div class="grp">Vinted</div>
    ${s('annonces','Annonces','36')}${s('ventes','Ventes','60')}${s('achats','Achats','120')}${s('messages','Messages','9')}${s('favoris','Favoris et offres','27')}` : '';
  return `<aside class="side">
    <div class="brand"><span class="logo">V</span> VRM</div>
    ${n('today',I.t_today,'Ma journée','')}
    ${n('vinted',I.t_vinted,'Vinted','')}
    ${vintedSub}
    ${active==='vinted'?'<div class="grp">&nbsp;</div>':''}
    ${n('stock',I.t_stock,'Stock','')}
    ${n('money',I.t_money,'Argent','')}
  </aside>`;
}
function deskAnnonces(dark){
  const li=(h,ttl,num,taille,px,sel)=>`<div class="dli ${sel?'sel':''}"><div class="vign"><img src="${shoe(h,dark)}"></div>
    <div class="mid"><div class="ttl">${ttl}</div><div class="msub"><span class="num">N°${num}</span> Taille ${taille} <span class="site">V</span></div></div>
    <div class="right"><div class="px">${px}</div><span class="tag enligne"><span class="d"></span>En ligne</span></div></div>`;
  return headD('Annonces — ordinateur')+`<div class="desk three">
  ${sidebar('vinted','annonces')}
  <section class="col mid">
    <div class="dhead"><h1>Annonces</h1></div>
    <div class="dtools"><div class="search">${I.search} N°, modèle, taille</div><div class="ficon">${I.filter}</div></div>
    <div class="dpills"><div class="pill on">En ligne <span class="n">36</span></div><div class="pill">Brouillons <span class="n">1</span></div><div class="pill">Masqué <span class="n">1</span></div><div class="pill">Vendu <span class="n">52</span></div></div>
    <div class="dcount"><span>36 articles · 3 comptes</span><span>Plus récentes</span></div>
    <div class="dlist">
      ${li(135,'Nike Spezial','73','36','30,00 €',true)}
      ${li(10,'Nike Samba','1','36','30,00 €',false)}
      ${li(190,'Nike Air Max 1','145','36','30,00 €',false)}
      ${li(220,'Adidas Spezial','2','37','37,00 €',false)}
      ${li(95,'Adidas Air Max 1','74','37','37,00 €',false)}
      ${li(300,'New Balance 550','312','42','45,00 €',false)}
      ${li(40,'Asics Gel 1130','208','41','42,00 €',false)}
      ${li(260,'Puma Suede','311','43','28,00 €',false)}
    </div>
  </section>
  <section class="col">
    <div class="detail">
      <div class="dh">
        <div class="hero-img"><img src="${shoe(135,dark)}"></div>
        <div class="dmeta"><h2>Nike Spezial</h2><div class="line">Taille 36 · N°73 · compte vendeur_1</div>
          <div class="px">30,00 €</div>
          <div class="tags"><span class="tag enligne"><span class="d"></span>En ligne</span><span class="tag attente">27 favoris</span></div>
          <div class="dactions"><span class="pbtn">${I.bolt} Republier</span><span class="sbtn">${I.cam} Modifier</span><span class="sbtn">Baisser le prix</span></div>
        </div>
      </div>
      <div class="block"><div class="bh">détail de l’article</div>
        <div class="br"><span>Prix d’achat</span><b>12,00 €</b></div>
        <div class="br"><span>Marge estimée</span><b>+15,00 €</b></div>
        <div class="br"><span>En ligne depuis</span><b>18 jours</b></div>
        <div class="br"><span>Autres sites</span><b>Leboncoin · eBay</b></div>
      </div>
      <div class="block"><div class="bh">photos</div>
        <div class="ph-row"><div class="t"><img src="${shoe(135,dark)}"></div><div class="t"><img src="${shoe(140,dark)}"></div><div class="t"><img src="${shoe(130,dark)}"></div><div class="t"><img src="${shoe(150,dark)}"></div></div>
      </div>
    </div>
  </section>
  </div></body></html>`;
}
function deskAujourdhui(dark){
  const ph=(h,num,px)=>`<div class="ph"><img src="${shoe(h,dark)}"><span class="num">N°${num}</span><span class="px">${px}</span></div>`;
  return headD('Aujourd’hui — ordinateur')+`<div class="desk">
  ${sidebar('today')}
  <section class="col"><div class="dash">
    <h1>Aujourd’hui</h1>
    <div class="cards3">
      <div class="dcard"><div class="lab">Vendu cette semaine</div><div class="big">324,00<span class="eur"> €</span></div><div class="meta">9 ventes · −47 % vs semaine passée</div>
        <svg class="spark" viewBox="0 0 320 70" preserveAspectRatio="none" style="height:70px;margin-top:14px"><path d="M0 34 L53 24 L106 38 L160 16 L213 34 L266 50 L319 58" fill="none" stroke="${dark?'#F5F5F7':'#16181D'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="319" cy="58" r="4" fill="${dark?'#F5F5F7':'#16181D'}"/></svg></div>
      <div class="dcard"><div class="lab"><span style="display:inline-block;width:7px;height:7px;border-radius:9px;background:var(--glacier);margin-right:6px"></span>En attente</div><div class="big" style="font-size:30px;line-height:34px">412,50<span class="eur"> €</span></div>
        <div class="lab" style="margin-top:14px"><span style="display:inline-block;width:7px;height:7px;border-radius:9px;background:var(--sauge);margin-right:6px"></span>Disponible</div><div class="big" style="font-size:30px;line-height:34px">128,00<span class="eur"> €</span></div></div>
      <div class="dcard"><div class="lab">À faire</div><div class="big" style="font-size:34px">4</div><div class="meta">coût d’achat · 2 N° · 1 alerte</div>
        <div style="margin-top:14px"><span class="pbtn" style="padding:10px 16px">${I.bolt} Tout voir</span></div></div>
    </div>
    <div class="row2">
      <div class="dcard"><div class="lab" style="display:flex;justify-content:space-between"><b style="color:var(--encre);font:600 16px/22px var(--police)">Le geste du jour</b></div>
        <div class="geste" style="margin:14px 0 0"><div class="ic">${I.print}</div><div class="t"><b>Imprimer 6 bordereaux</b><span>6 colis prêts · limite demain</span></div><div class="chev">${I.chev}</div></div>
        <div class="srow" style="margin:10px 0 0"><div class="ic">${I.cam}</div><div class="t">Créer une nouvelle annonce</div><div class="chev">${I.chev}</div></div></div>
      <div class="dcard"><div class="lab" style="font:600 16px/22px var(--police);color:var(--encre)">Dernières ventes</div>
        <div class="strip" style="padding:14px 0 0;flex-wrap:wrap;gap:10px">${ph(10,'88','58 €')}${ph(135,'160','58 €')}${ph(190,'16','44 €')}</div></div>
    </div>
  </div></section>
  </div></body></html>`;
}
function deskVentes(dark){
  const li=(h,ttl,num,px,sel,tj)=>`<div class="dli ${sel?'sel':''}"><div class="chk${sel?' on':''}" style="width:22px;height:22px;border-radius:999px;border:2px solid var(--bord);display:grid;place-items:center;${sel?'background:var(--plein);border-color:var(--plein);color:var(--sur-plein)':''}">${sel?I.check:''}</div><div class="vign"><img src="${shoe(h,dark)}"></div>
    <div class="mid"><div class="ttl">${ttl}</div><div class="msub"><span class="num">N°${num}</span> Taille 40 <span class="site">V</span> · vendeur_1</div></div>
    <div class="right"><div class="px">${px}</div><span class="tag faire"><span class="d"></span>À envoyer · ${tj}</span></div></div>`;
  return headD('Ventes — ordinateur')+`<div class="desk three">
  ${sidebar('vinted','ventes')}
  <section class="col mid">
    <div class="dhead"><h1>Ventes</h1></div>
    <div class="dpills"><div class="pill on">En cours <span class="n">60</span></div><div class="pill">Terminées <span class="n">90</span></div><div class="pill">Annulées <span class="n">4</span></div></div>
    <div class="dcount"><span>à envoyer · 30 · 6 sélectionnés</span><span>limite la plus proche d’abord</span></div>
    <div class="dlist">
      ${li(135,'New Balance XT-6','88','58,00 €',true,'≈3 j')}
      ${li(95,'New Balance XT-6','160','58,00 €',true,'≈3 j')}
      ${li(220,'New Balance XT-6','16','58,00 €',true,'≈2 j')}
      ${li(10,'Nike Dunk Low','207','44,00 €',false,'≈3 j')}
      ${li(300,'Adidas Samba OG','312','52,00 €',false,'≈2 j')}
      ${li(40,'Asics Gel-Kayano','208','49,00 €',false,'≈4 j')}
    </div>
  </section>
  <section class="col"><div class="detail">
    <div class="dcard" style="display:flex;align-items:center;gap:14px;padding:16px 18px"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--carte2);display:grid;place-items:center">${I.print}</div>
      <div style="flex:1"><div style="font:600 16px/20px var(--police)">6 bordereaux à imprimer</div><div class="lab">colis prêts · limite demain</div></div>
      <span class="pbtn">Imprimer 6 bordereaux</span></div>
    <div class="dh" style="margin-top:26px">
      <div class="hero-img"><img src="${shoe(135,dark)}"></div>
      <div class="dmeta"><h2>New Balance XT-6</h2><div class="line">Taille 40 · N°88 · vendeur_1</div><div class="px">58,00 €</div>
        <div class="tags"><span class="tag faire"><span class="d"></span>À envoyer · limite ≈3 j</span></div>
        <div class="dactions"><span class="pbtn">${I.print} Imprimer le bordereau</span><span class="sbtn">${I.msg} Message</span></div></div>
    </div>
    <div class="block"><div class="bh">la vente</div>
      <div class="br"><span>Acheteur</span><b>acheteur_42</b></div>
      <div class="br"><span>Transporteur</span><b>Mondial Relay</b></div>
      <div class="br"><span>Vendu le</span><b>21 déc. 2026</b></div>
      <div class="br"><span>Tu reçois</span><b>52,40 €</b></div>
    </div>
  </div></section>
  </div></body></html>`;
}

const screensD = { 'aujourdhui-ordi': deskAujourdhui, 'annonces-ordi': deskAnnonces, 'ventes-ordi': deskVentes };
for (const [name, fn] of Object.entries(screensD)) {
  for (const dark of [true, false]) {
    const html = fn(dark).replace('<html lang="fr">', `<html lang="fr" data-theme="${dark?'dark':'light'}">`);
    fs.writeFileSync(path.join(OUT, `${name}-${dark?'sombre':'clair'}.html`), html);
  }
}

const screens = { aujourdhui, annonces, ventes, achats, messages, argent };
for (const [name, fn] of Object.entries(screens)) {
  for (const dark of [true, false]) {
    const html = fn(dark).replace('<html lang="fr">', `<html lang="fr" data-theme="${dark?'dark':'light'}">`);
    fs.writeFileSync(path.join(OUT, `${name}-${dark?'sombre':'clair'}.html`), html);
  }
}
console.log('généré', fs.readdirSync(OUT).length, 'fichiers dans', OUT);
