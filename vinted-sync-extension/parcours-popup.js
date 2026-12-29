// Local, user-triggered diagnostics. No transmission or automatic download.
(()=>{
 if(/[?&]mode=(carte|reparer)\b/.test(location.search))return;
 const box=document.getElementById('parcours-favoris');if(!box)return;box.hidden=false;
 // 29 déc. (revue) : les textes dans la langue de la fenêtre (T de popup.js, qui rend la clé quand elle manque) ; sans lui, le français d'origine.
 const PT=(k,fr,v)=>{let t=fr;try{const r=typeof T==='function'&&T(k,v);if(typeof r==='string'&&r&&r!==k)return r;}catch{}for(const x of Object.keys(v||{}))t=t.split('{'+x+'}').join(String(v[x]));return t;};
 for(const el of document.querySelectorAll('#details-diag [data-pt]'))el.textContent=PT(el.getAttribute('data-pt'),el.textContent);
 for(const el of document.querySelectorAll('#details-diag [data-pt-aria]'))el.setAttribute('aria-label',PT(el.getAttribute('data-pt-aria'),el.getAttribute('aria-label')||''));
 const statut=document.getElementById('parcours-statut'),rapport=document.getElementById('parcours-rapport');
 const start=document.getElementById('parcours-demarrer'),stop=document.getElementById('parcours-arreter'),effacer=document.getElementById('parcours-effacer'),copier=document.getElementById('parcours-copier');
 let courant=null,busy=false;
 const afficher=r=>{courant=r?.rapport||null;statut.textContent=r?.message||(courant?.actif?PT('pd_en_cours','Enregistrement en cours. Ferme cette fenêtre et ouvre la cloche puis le favori sur Vinted.'):courant?PT('pd_arrete','Enregistrement arrêté · {n} étapes. Lis le rapport avant de le copier.',{n:courant.evenements.length}):PT('pd_ouvre','Ouvre Vinted dans l’onglet actif, puis démarre.'));start.disabled=busy||courant?.actif===true;stop.disabled=busy||!courant?.actif;effacer.disabled=busy||!courant;copier.disabled=busy||!courant||courant.actif;rapport.hidden=!courant;rapport.value=courant?JSON.stringify(courant,null,2):'';};
 const envoyer=action=>new Promise(resolve=>{const timer=setTimeout(()=>resolve({ok:false,message:PT('pd_muet','L’extension n’a pas répondu. Aucun démarrage confirmé.')}),6000);try{chrome.runtime.sendMessage({from:'vrm-parcours',action},r=>{const e=chrome.runtime.lastError;clearTimeout(timer);resolve(e?{ok:false,message:PT('pd_indispo','Le rapport local est indisponible.')}:r||{ok:false});});}catch{clearTimeout(timer);resolve({ok:false,message:PT('pd_navigateur','Ce navigateur ne permet pas cette commande.')});}});
 const agir=async action=>{if(busy)return;busy=true;afficher({rapport:courant,message:PT('pd_verif','Vérification…')});try{const r=await envoyer(action);busy=false;afficher(r);}catch{busy=false;afficher({message:PT('pd_pas_confirme','Le rapport local n’a pas pu être confirmé.')});}};
 start.onclick=()=>agir('demarrer');stop.onclick=()=>agir('arreter');effacer.onclick=()=>agir('effacer');copier.onclick=async()=>{if(!courant||courant.actif)return;try{await navigator.clipboard.writeText(JSON.stringify(courant,null,2));statut.textContent=PT('pd_copie','Rapport copié. Tu peux le partager avec l’assistance VRM.');}catch{rapport.focus();rapport.select();statut.textContent=PT('pd_selectionne','Sélectionne puis copie le rapport ci-dessous.');}};
 agir('etat');
})();
