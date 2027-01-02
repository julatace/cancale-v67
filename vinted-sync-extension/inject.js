// inject.js — tourne dans le "MAIN world" de la page vinted.fr (le meme monde
// que le JavaScript du site), ce qui permet d'observer les vraies requetes que
// la page fait deja. On NE declenche AUCUNE requete : on se contente de
// regarder passer ce que Vinted envoie deja au navigateur quand tu navigues.
//
// Deux choses capturees :
//   1) le header 'x-csrf-token' des requetes (introuvable autrement) ;
//   2) le CORPS des reponses des endpoints utiles (annonces, ventes, messages,
//      profil) — c'est la "capture passive" : la donnee est deja la, on la lit.
//
// Tout est renvoye a content.js via window.postMessage (le seul canal entre le
// MAIN world et l'extension).
(function () {
  'use strict';
  if (window.__cancaleVintedInjected) return;
  window.__cancaleVintedInjected = true;

  const TAG = 'CANCALE_VINTED';
  // ⚠️⚠️ 5.356 (revue de robustesse, critique 4) — UN CANAL PRIVÉ AVEC content.js.
  //    Avant : tout passait par `window.postMessage(…, '*')`, que N'IMPORTE QUEL
  //    script de la page (pub, tiers, faille) peut écouter ET imiter — un faux
  //    `label` rangeait un faux bordereau (= preuve de vente, §5), un faux
  //    `harvest` de fausses ventes, une fausse `suppression`, une fausse recette
  //    « apprise », une pause forcée. Désormais : dès le chargement (document_start,
  //    AVANT tout script de la page), un `MessageChannel` ; son second port est
  //    remis UNE fois à content.js, qui ne croit plus que ce port. Un script de
  //    la page n'a pas `canal` (fermeture) : il ne peut ni écrire au fond ni lire
  //    ce qui y part. (Sans MessageChannel — bancs en vm — on retombe sur
  //    `window.postMessage`, que content.js n'écoute plus : rien n'est relayé.)
  // ⚠️⚠️ 17 déc. (audit extension, constat 1) — LES RÉFÉRENCES NATIVES SONT FIGÉES AU CHARGEMENT.
  //    `canal.postMessage(m)` relisait `MessagePort.prototype.postMessage` à CHAQUE envoi : un script de la
  //    page qui remplaçait cette méthode recevait `this` = le port privé, le gardait, et postait ensuite ce
  //    qu'il voulait sur le canal « sûr » (faux bordereau, fausse vente). De même, lire `e.data` passait par
  //    le getter de `MessageEvent.prototype` (remplaçable) dont l'événement donne `e.target` = le port.
  //    Désormais (document_start, monde MAIN, AVANT tout script de la page) : `Reflect.apply`, la méthode
  //    `postMessage` des ports et le getter `data` sont copiés UNE fois ; l'envoi et la lecture ne passent
  //    plus que par ces copies. Ne jamais réécrire `canal.postMessage(…)` ni `e.data` sur ce canal.
  const RA = Reflect.apply;
  let PM = null, LIRE_DATA = null;
  try { PM = MessagePort.prototype.postMessage; } catch (_) { PM = null; }
  try { const ds = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data'); LIRE_DATA = ds && typeof ds.get === 'function' ? ds.get : null; } catch (_) { LIRE_DATA = null; }
  let canal = null;
  try {
    const mc = new MessageChannel();
    canal = mc.port1;
    if (typeof PM !== 'function') PM = Object.getPrototypeOf(canal).postMessage;   // (bancs sans `MessagePort` global : figé ici, au chargement)
    window.postMessage({ __tag: 'CANCALE_VINTED_CANAL' }, location.origin, [mc.port2]);
  } catch (_) { canal = null; }
  const envoyerCanal = (m) => { RA(PM, canal, [m]); };
  const lireEvenement = (e) => (LIRE_DATA ? RA(LIRE_DATA, e, []) : (e && e.data));
  const versContent = (m, origineCible) => {
    try { if (canal) envoyerCanal(m); else window.postMessage(m, origineCible || '*'); } catch (_) {}
  };
  const ecoutesCanal = [];
  const surCanal = (fn) => { ecoutesCanal[ecoutesCanal.length] = fn; };
  if (canal) {
    try {
      // (boucle par index : un itérateur de tableau remplacé par la page ne voit pas les écoutes)
      canal.onmessage = (e) => { let d = null; try { d = lireEvenement(e); } catch (_) { return; } if (!d || typeof d !== 'object') return; for (let i = 0; i < ecoutesCanal.length; i++) { try { ecoutesCanal[i](d); } catch (_) {} } };
    } catch (_) {}
  }

  // Endpoints dont on veut garder la reponse, avec le "type" de donnee associe.
  // ⚠️ Motifs volontairement TOLÉRANTS à la version d'API (v2, v3, …). Vinted a
  // migré une partie de son site vers /api/v3/ : les motifs figés sur /api/v2/
  // ne captaient plus rien pour les annonces / commandes / boîte de réception
  // (moisson bloquée pendant 18 jours sans que personne ne s'en aperçoive).
  const HARVEST = [
    // ══ 5.692 (`captetout`, Julien, 17 déc. : « capte absolument tout… du simple favori, de l'évaluation d'un membre ») ══
    //  Ce que la PAGE charge déjà et que l'extension laissait passer (adresses MESURÉES dans `seen_urls`, 17 déc.) : les
    //  évaluations (toutes les pages qu'il ouvre, et leur résumé), ses abonnés, ses favoris à lui, les restrictions de
    //  son compte, ses badges vendeur. Aucune requête de plus : la réponse que la page a reçue (GET 2xx, `CAPTE_TOUT`).
    //  L'identifiant capté est celui du MEMBRE de l'adresse : le fond ne range que SON profil (jamais un autre membre).
    //  Placées EN TÊTE : le motif large « billing » plus bas avalerait sinon une adresse qui contient `payments`.
    { re: /\/api\/v\d+\/user_feedbacks\/summary\?(?:[^#]*&)?user_id=(\d+)/, type: 'feedbacks_summary' },
    { re: /\/api\/v\d+\/user_feedbacks\?(?:[^#]*&)?user_id=(\d+)/, type: 'feedbacks_page' },
    { re: /\/api\/v\d+\/users\/(\d+)\/followers\/?(?:\?|$)/, type: 'followers' },
    { re: /\/api\/v\d+\/users\/(\d+)\/items\/favourites\/?(?:\?|$)/, type: 'mesfavoris' },
    { re: /\/restrictions\/api\/v\d+\/user-restrictions\/?(?:\?|$)/, type: 'restrictions' },
    // (17 déc.) Le profil d'un membre qu'IL ouvre (note, nombre d'évaluations) : rangé sous l'id du membre, jamais son nom.
    { re: /\/api\/v\d+\/users\/(\d+)\/?(?:\?|$)/, type: 'membre' },
    { re: /\/seller_insights\/api\/v\d+\/seller_badges\/(achieved)\/?(?:\?|$)/, type: 'badges' },
    { re: /\/seller_insights\/api\/v\d+\/seller_badges\/?(?:\?|$)/, type: 'badges' },
    { re: /\/api\/v\d+\/wardrobe\/(\d+)\/items/, type: 'listings' },
    // Variante « dressing » : certaines versions listent les articles d'un
    // utilisateur via /items?user_id=… au lieu de /wardrobe/{id}/items.
    { re: /\/api\/v\d+\/items\?[^]*user_id=(\d+)/, type: 'listings' },
    // Détail COMPLET d'un article : /api/v2/items/{id} → titre, DESCRIPTION,
    // marque, taille, état, couleur, matière, CATÉGORIE (catalog_id), dimensions
    // du colis, photos HD. Capté passivement quand tu ouvres une de tes annonces
    // (et complété activement, voir plus bas) → l'app a TOUT pour la republier.
    { re: /\/api\/v\d+\/items\/(\d+)(?:\?|$)/,   type: 'item'     },
    { re: /\/api\/v\d+\/my_orders/,             type: 'orders'   },
    // (1er déc., 5.477) La page « Mes ventes » / « Mes achats » de Vinted charge désormais cette liste (`my_orders` répond
    // 404 depuis le 23 nov.) : captée en passant (aucune requête de plus) ; le fond en garde la FORME, et ne la range comme
    // commandes que si elle porte, avec certitude, les champs connus (`rangerEscrowOrders`).
    { re: /\/escrow-orders\/api\/v\d+\/current-user\/escrow-orders(?:\?|$)/, type: 'escrow_orders' },
    { re: /\/api\/v\d+\/(?:inbox|conversations)(?:\?|$)/, type: 'inbox' },
    // (29 octobre) Une conversation a aussi un identifiant UUID : celui que
    // portent les commandes (`conversation_id`, 36 caractères, mesuré en base) ;
    // une page qui charge la conversation par lui n'était jamais captée. Et la
    // règle est ANCRÉE : `…/conversations/{id}` seul (ou suivi d'une requête),
    // jamais un sous-chemin (`…/replies`, `…/mark_as_read`), dont la réponse
    // n'est pas une conversation. Le fond range la conversation sous l'id
    // NUMÉRIQUE que porte la réponse (`storeHarvest`), jamais sous l'UUID.
    { re: /\/api\/v\d+\/conversations\/(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?(?:\?|$)/i, type: 'conversation' },
    // 5.806 : la même conversation, par la nouvelle messagerie de Vinted (`GET api.…/messaging/main/conversations/{uuid}`).
    { re: /\/messaging\/main\/conversations\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?(?:\?|$)/i, type: 'conversation' },
    // Détail d'une transaction (vente/achat) : son ÉTAT (`status`, `status_title`,
    // `shipment {id, status, status_title, status_updated_at}`), capté passivement
    // quand tu ouvres une commande ou télécharges un bordereau. On ne matche QUE le
    // détail (…/transactions/{id}), pas les sous-chemins (…/shipment/order).
    // ⚠️⚠️ (23 octobre) CE COMMENTAIRE DISAIT QUE LE N° DE SUIVI DU TRANSPORTEUR
    //    ÉTAIT ICI (« shipment / tracking_code ») : FAUX, mesuré en lecture seule —
    //    0 n° de suivi sur 1 290 transactions captées, 0 dans 1 400 conversations,
    //    0 dans les commandes. Le suivi que Vinted MONTRE de ses achats (le bouton
    //    « Suivre le colis ») passe par `…/shipment/journey_summary` : voir
    //    `noteSuivi` plus bas (5.214).
    { re: /\/api\/v\d+\/transactions\/(\d+)(?:\?|$)/, type: 'transaction' },
    { re: /\/api\/v\d+\/users\/current/,        type: 'profile'  },
    // NOTIFICATIONS VINTED (la cloche) — 30 septembre. Mesuré par l'observation
    // de Vintex : c'est là que Vinted dit QUI a mis un article en favori
    // (« X a marqué ton article Y comme favori »), avec le pseudo. §3 disait
    // « Vinted ne dit jamais qui met en favori » : faux pour ce flux-là.
    // L'extension n'avait JAMAIS vu cette adresse (0 dans seen_urls). On garde
    // la réponse telle quelle quand la page la charge (ouvrir la cloche), pour
    // MESURER sa forme avant d'écrire la moindre règle dessus.
    // Le service inbox-notifications vit hors /api/. Son comptage seul
    // (unread_count) n'est pas une liste et ne remplace jamais la capture.
    // Le rapprochement favoris/conversation reste à vérifier sur le vrai flux.
    // LITIGES / RÉCLAMATIONS. Quand un acheteur ouvre un litige, la paire te
    // revient (ou pas) et il faut la republier — mais Vinted ne le dit que dans
    // cet écran. On capte la LISTE et le DÉTAIL, passivement, quand tu ouvres la
    // page « Litiges » ou une conversation en litige : l'app peut alors afficher
    // le vrai motif et le vrai statut au lieu de les déduire du statut de vente.
    { re: /\/api\/v\d+\/complaints(?:\?|$)/,     type: 'complaints' },
    { re: /\/api\/v\d+\/complaints\/(\d+)(?:\?|$)/, type: 'complaint' },
    // (31 déc., cotisations 2027) La page « Cotisations sociales (Urssaf) » du porte-monnaie : captée quand TU l'ouvres. Son adresse n'est pas
    // connue ⇒ un mot du chemin ; le fond ne garde que la FORME (mois, taux, chiffre d'affaires, cotisations).
    { re: /\/api\/[^?#]*(?:social[_-]?(?:security[_-]?)?contributions?|urssaf|cotisations?|withholding)/i, type: 'billing' },
    // Facturation / porte-monnaie : c'est là que Vinted liste tes dépenses de
    // BOOST (remontées d'annonce, mise en avant du dressing). Capté passivement
    // quand tu ouvres ton porte-monnaie / ta facturation → l'app calcule ton
    // bénéfice NET tout seul. Motif large (plusieurs noms selon la version).
    { re: /\/(wallet|invoices?|billing|bumps?|item_bumps|push_ups?|dressing_spotlight|vas_entries|payments?)/i, type: 'billing' },
    // Points relais que Vinted te propose quand tu choisis un relais (achat) :
    // c'est SA liste officielle, complète, autour de l'adresse de livraison. On
    // la capte passivement pour l'afficher sur la carte. Motif large (Vinted a
    // plusieurs noms d'endpoint selon le transporteur / la version).
    { re: /pickup[_-]?points?|pudo|drop[_-]?off[_-]?points?|shipping[_-]?points?|parcel[_-]?shops?|point[_-]?of[_-]?delivery|delivery[_-]?points?/i, type: 'pickup_points' },
    // DÉTAIL D'UNE EXPÉDITION — « où vais-je chercher ce colis ? ».
    // ⚠️ Mesuré : la transaction ne porte QUE `shipment {id,status,status_title,
    // status_updated_at}` — aucune adresse (§16, reconfirmé aujourd'hui). Et les
    // 2 colis réellement à retirer n'ont AUCUN email de suivi, donc ni code ni
    // lieu : c'est exactement « je ne sais pas où aller chercher mes colis ».
    // La transaction donne pourtant le `shipment.id`, et Vinted sert bien des
    // `/shipments/{id}/…` (vus dans seen_urls). On capte donc le détail quand la
    // page de suivi le charge — une ligne PAR COLIS (`ship_{id}`), sinon un colis
    // écraserait le précédent.
    // ⚠️ Borné à `(?:\?|$)` : les sous-chemins (label_url, label_options,
    // nearby_drop_off_points) ont déjà leur propre traitement, il ne faut pas
    // que ce motif les avale.
    { re: /\/api\/v\d+\/shipments\/(\d+)(?:\?|$)/, type: 'shipment' },
  ];
  const CAPTE_TOUT = /^(?:feedbacks_summary|feedbacks_page|followers|mesfavoris|restrictions|badges|membre)$/;
  const adresseNotificationsVinted = (url) => {
    try {
      const u = new URL(url, location.origin);
      if (u.protocol !== 'https:' || u.username || u.password || !/^(?:(?:www|api)\.)?vinted\.(?:fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/i.test(u.hostname)) return null;
      return u;
    } catch (_) { return null; }
  };
  const listeNotificationsVinted = (url) => {
    const u = adresseNotificationsVinted(url);
    return !!u && /^\/(?:api\/v\d+\/(?:user_)?notifications|inbox-notifications\/v\d+\/notifications)\/?$/i.test(u.pathname);
  };
  const traceNotificationsVinted = (url) => {
    const u = adresseNotificationsVinted(url);
    return !!u && /^\/(?:api\/v\d+\/(?:user_)?notifications|inbox-notifications\/v\d+\/notifications)(?:\/|$)/i.test(u.pathname);
  };
  // 5.613 (`configdistante`) : des chemins EN PLUS pour la liste des commandes (OÙ apprendre), reçus du fond par le canal
  // privé seulement. Revalidés ICI (un mot, `{n}` ou `v{n}` par segment, une lecture d'API) et traduits en expression ICI :
  // la configuration ne contient aucune expression. Réponse rangée seulement si GET et 2xx (comme `escrow_orders`).
  let cmdConfig = [];
  const SEG_CFG = /^(?:[a-z0-9][a-z0-9_-]{0,39}|\{n\}|v\{n\})$/;
  const motifCfg = (ch) => {
    const segs = String(ch || '').split('/').slice(1);
    if (!/^\//.test(String(ch || '')) || !segs.length || segs.length > 8 || !segs.every((x) => SEG_CFG.test(x)) || !segs.some((x) => x === 'api' || x === 'v{n}')) return null;
    return new RegExp('^' + segs.map((x) => (x === '{n}' ? '\\/\\d{1,20}' : x === 'v{n}' ? '\\/v\\d{1,2}' : '\\/' + x.replace(/[-]/g, '\\-'))).join('') + '\\/?$');
  };
  surCanal((d) => { try { if (d && d.__tag === 'CANCALE_VINTED_CONFIG') cmdConfig = (Array.isArray(d.commandes) ? d.commandes : []).slice(0, 6).map(motifCfg).filter(Boolean); } catch (_) {} });
  const cheminDe = (url) => { try { return new URL(String(url), location.href).pathname; } catch (_) { return ''; } };
  const matchHarvest = (url) => {
    if (listeNotificationsVinted(url)) return {type:'notifications',id:null};
    if (cmdConfig.length) { const p = cheminDe(url); if (p && cmdConfig.some((re) => re.test(p))) return { type: 'escrow_orders', id: null }; }
    for (const h of HARVEST) {
      const m = h.re.exec(url);
      if (!m) continue;
      let type = h.type;
      // Pour les commandes, on distingue achats et ventes via le param ?type=
      // (ex: my_orders?type=sold -> "orders_sold"), sinon elles s'ecraseraient.
      if (type === 'orders') {
        const t = /[?&]type=([^&]+)/.exec(url);
        // Sans ?type=, la reponse MELANGE ventes et achats : la ranger
        // produirait une ligne ambigue que l'app ne peut pas departager (elle
        // affichait alors des achats dans les ventes). On ne la garde pas.
        if (!t) return null;
        const raw = decodeURIComponent(t[1]).toLowerCase();
        // ⚠️ On NE range QUE les deux clefs canoniques : orders_sold (ventes) et
        // orders_purchased (achats). Le param ?type=bought renvoie chez certains
        // comptes les VENTES (verifie en base) : rangee en "orders_bought", cette
        // ligne faisait afficher des ventes dans les achats. On l'ignore, ainsi
        // que tout autre type inconnu.
        if (/sold|sell/.test(raw)) type = 'orders_sold';
        else if (raw === 'purchased' || raw === 'purchases') type = 'orders_purchased';
        else return null;
      }
      return { type, id: m[1] || null };
    }
    return null;
  };

  const post = (payload) => { versContent(Object.assign({ __tag: TAG }, payload)); };

  // Bind the native creation to the exact favorite link the user opened.
  // Passive observation only; no navigation and no message is initiated here.
  const lienContexteFavori = v => {
    try { const u=new URL(v,location.origin);u.hash='';
      return u.protocol==='https:'&&!u.username&&!u.password&&/^(?:www\.)?vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(u.hostname)&&/^\/items\/[1-9]\d{0,19}\/[a-z_-]{1,40}\/new\/?$/.test(u.pathname)&&u.href.length<=2000?u.href:null;
    }catch{return null;}
  };
  let dernierFavoriClique=null;
  window.addEventListener('click',e=>{
    dernierFavoriClique=null;if(!e.isTrusted)return;
    const a=e.target?.closest?.('a[href]'),url=a&&lienContexteFavori(a.href);
    if(url)dernierFavoriClique={url,at:Date.now()};
    // The bell renders favorites as ?receiver_id=&item_id= (measured 25-26 Oct).
    // Only the URL goes to the extension; it checks everything itself.
    else if(a){try{const v=new URL(a.href,location.origin);if(v.origin===location.origin&&v.searchParams.has('receiver_id')&&v.searchParams.has('item_id')&&v.href.length<=2000)post({kind:'favoriNatifClic',url:v.href});}catch{}}
  },true);

function suivreFavoriAffiche(cible,activer=false){
 const normaliser=v=>{try{const u=new URL(v,location.href);if(u.origin!==location.origin)return null;u.hash='';u.searchParams.sort();return u.href;}catch{return null;}};
 const attendu=normaliser(cible);if(!attendu)return {trouve:false};
 const item=v=>{try{return /^\/items\/([1-9]\d{0,19})\/[a-z_-]{1,40}\/new\/?$/.exec(new URL(v).pathname)?.[1]||'';}catch{return '';}};
 const rectVisible=e=>[...e.getClientRects()].some(r=>r.width>0&&r.height>0);
 const visible=a=>{
  if(a.closest('[inert],[aria-hidden="true"]')||getComputedStyle(a).visibility==='hidden'||getComputedStyle(a).display==='none')return false;
  // display:contents anchors have no own rectangle although their content is
  // visible and clickable. Do not reject their native links for this reason.
  return rectVisible(a)||(getComputedStyle(a).display==='contents'&&[...a.querySelectorAll('*')].some(e=>getComputedStyle(e).visibility!=='hidden'&&rectVisible(e)));
 };
 const tous=[...document.querySelectorAll('a[href]')].slice(0,10000).map(a=>({a,url:normaliser(a.href)}));
 const exacts=tous.filter(x=>x.url===attendu),liens=exacts.filter(x=>visible(x.a));
 // Native bell rows may render the same favorite as ?receiver_id=&item_id=
 // (measured on the seller's real page, 25 Oct). Accepted only by identity:
 // same article, and receiver_id equal to the single numeric parameter of the
 // captured link. Exactly these two keys, once each, numeric; messaging route.
 const num=v=>typeof v==='string'&&/^[1-9]\d{0,19}$/.test(v)?v:'';
 const article=item(attendu);let destinataire='';
 try{const p=new URL(attendu).searchParams,ks=[...p.keys()];if(ks.length===1&&p.getAll(ks[0]).length===1&&num(p.get(ks[0]))!==article)destinataire=num(p.get(ks[0]));}catch{}
 const natif=url=>{try{
  const u=new URL(url),p=u.searchParams,ks=[...p.keys()].sort();
  if(ks.join(',')!=='item_id,receiver_id'||p.getAll('item_id').length!==1||p.getAll('receiver_id').length!==1)return null;
  const it=num(p.get('item_id')),re=num(p.get('receiver_id'));if(!it||!re)return null;
  if(!/^\/(?:inbox|conversations?|messages?)(?:\/[a-z_-]{1,40}){0,2}\/?$/.test(u.pathname)&&!new RegExp('^/items/'+it+'/[a-z_-]{1,40}(?:/new)?/?$').test(u.pathname))return null;
  return {chemin:u.pathname.replace(/\/$/,'')||'/',itemId:it,receiverId:re};
 }catch{return null;}};
 const natifs=tous.map(x=>({...x,n:x.url&&natif(x.url)})).filter(x=>x.n),natifsArticle=natifs.filter(x=>x.n.itemId===article);
 const candidats=destinataire?natifsArticle.filter(x=>x.n.receiverId===destinataire):[],candidatsVisibles=candidats.filter(x=>visible(x.a));
 const inspection={liensFavoris:tous.filter(x=>x.url&&item(x.url)).length,memeArticle:tous.filter(x=>x.url&&item(x.url)===article).length,exacts:exacts.length,visibles:liens.length,natifsMemeArticle:natifsArticle.length,natifs:candidats.length,natifsVisibles:candidatsVisibles.length};
 if(exacts.length){
  if(liens.length!==1)return {trouve:false,inspection};
  // 5.356 : aucun clic synthétique (§3, isTrusted:false) — le lien est MONTRÉ, c'est SON clic qui l'ouvre.
  if(activer){liens[0].a.scrollIntoView({block:'center'});liens[0].a.style.outline='3px solid #0D6A6B';liens[0].a.style.outlineOffset='2px';}
  return {trouve:true,inspection};
 }
 // Exactly one visible candidate; two (even same href) is refused, as above.
 if(candidatsVisibles.length!==1)return {trouve:false,inspection};
 if(activer){candidatsVisibles[0].a.scrollIntoView({block:'center'});candidatsVisibles[0].a.style.outline='3px solid #0D6A6B';candidatsVisibles[0].a.style.outlineOffset='2px';}
 return {trouve:true,inspection,natif:candidatsVisibles[0].n};
}
// Semantic native controls only. No guessed CSS class, router or API call.
function clocheFavorisNative(activer=false,origine){
 if(location.origin!==origine)return {etat:'origine'};
 const label=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const reconnu=v=>/^(?:(?:mes|my|le mie|meine) |(?:(?:ouvrir|afficher|voir|open|show|view) (?:les |the )?))?(?:notifications?|notifiche|benachrichtigungen)(?:\s*[:·,–-]?\s*\(?[0-9]{1,5}\+?\)?(?: (?:non lues?|unread|non lette|ungelesen))?)?$/.test(label(v));
 const nom=b=>{
  // Follow accessible-name precedence. A labelled child must not override an
  // explicit parent label (e.g. a destructive control containing an icon).
  const ids=(b.getAttribute('aria-labelledby')||'').trim().split(/\s+/).filter(Boolean);
  if(ids.length){const refs=ids.map(id=>document.getElementById(id));if(refs.some(x=>!x))return '';return refs.map(x=>x.textContent||'').join(' ');}
  if(b.hasAttribute('aria-label'))return b.getAttribute('aria-label');
  const texte=(b.innerText||'').trim();if(texte)return texte;
  return b.getAttribute('title')||b.querySelector('svg title')?.textContent||'';
 };
 const boutons=[...document.querySelectorAll('button,[role="button"],a[href]')].filter(b=>{
  if(!b.getClientRects().length||getComputedStyle(b).visibility==='hidden'||getComputedStyle(b).display==='none'||b.closest('[inert],[aria-hidden="true"]'))return false;
  if(b.tagName==='A'){try{const u=new URL(b.href,location.href);if(u.origin!==origine||u.protocol!=='https:')return false;}catch{return false;}}
  if(b.tagName==='BUTTON'&&b.form&&b.type==='submit')return false;
  return reconnu(nom(b));
 });
 if(boutons.length!==1)return {etat:boutons.length?'ambigue':'absente'};
 const b=boutons[0];if(b.disabled||b.getAttribute('aria-disabled')==='true')return {etat:'indisponible'};
 const ouverte=b.getAttribute('aria-expanded')==='true';
 // 5.356 : jamais de clic synthétique sur la cloche (§3) — elle est entourée, c'est SON clic qui l'ouvre.
 if(activer&&!ouverte){b.scrollIntoView({block:'center'});b.style.outline='3px solid #0D6A6B';b.style.outlineOffset='2px';}
 return {etat:ouverte?'deja_ouverte':'disponible'};
}

  // Navigation relay for browsers without scripting. No eval or network request.
  const navFavorisReponses=new Map();
  // 5.356 : la demande n'arrive plus que par le canal privé (jamais un message de la page).
  surCanal(m=>{
    if(window.top!==window||!m||m.__tag!=='CANCALE_VINTED_FAVORI_REQ'||!/^f[a-f0-9]{32}$/.test(String(m.id||'')))return;
    if(!['sonder','ouvrir','cloche_sonder','cloche_ouvrir'].includes(m.action))return;
    let u;try{u=new URL(m.cible);if(u.origin!==location.origin||!lienContexteFavori(u.href))return;}catch{return;}
    const ancien=navFavorisReponses.get(m.id);
    if(ancien){if(ancien.action===m.action&&ancien.cible===u.href)versContent(ancien.reponse,location.origin);return;}
    let resultat;
    try{resultat=m.action.startsWith('cloche_')?clocheFavorisNative(m.action==='cloche_ouvrir',u.origin):suivreFavoriAffiche(u.href,m.action==='ouvrir');}catch{return;}
    const reponse={__tag:'CANCALE_VINTED_FAVORI_REP',id:m.id,origine:location.origin,resultat};
    navFavorisReponses.set(m.id,{action:m.action,cible:u.href,reponse});while(navFavorisReponses.size>64)navFavorisReponses.delete(navFavorisReponses.keys().next().value);
    versContent(reponse,location.origin);
  });
  let lastCsrf = null; // dernier x-csrf-token vu (réutilisé pour la moisson active)
  let lastAnon = null; // dernier x-anon-id vu
  const sendCsrf = (headers) => {
    try {
      let csrf = null;
      if (headers instanceof Headers) { csrf = headers.get('x-csrf-token'); const a = headers.get('x-anon-id'); if (a) lastAnon = a; }
      else if (headers && typeof headers === 'object') {
        for (const k in headers) { const kl = k.toLowerCase(); if (kl === 'x-csrf-token') csrf = headers[k]; else if (kl === 'x-anon-id') lastAnon = headers[k]; }
      }
      if (csrf) { lastCsrf = csrf; post({ kind: 'csrf', csrf }); }
    } catch (_) {}
  };

  // MOUCHARD D'ENDPOINTS (diagnostic). On note UNIQUEMENT le chemin des appels
  // API que la page fait (jamais le contenu, jamais les paramètres). Ça permet
  // de voir tout de suite quand Vinted renomme/déplace un endpoint, au lieu de
  // découvrir des semaines plus tard que la moisson est muette. Envoyé au plus
  // une fois par minute, liste dédupliquée.
  const seenPaths = new Set();
  const seenRep = {};                    // "METHOD /chemin" → { st, n }
  let seenDirty = false;
  // ⚠️⚠️ POURQUOI LE CODE DE RÉPONSE, ET POURQUOI LES PAGES NON-API.
  // Demande de Julien, 19 septembre : son compte PRO est bloqué, et le bouton
  // « télécharger mes données » des réglages Vinted le renvoie sur « ton compte
  // est bloqué ». Impossible de savoir, de l'extérieur, si la requête d'export
  // PART et se fait refuser par le serveur (403 → aucun contournement côté
  // navigateur ne servira) ou si elle n'est jamais envoyée parce que c'est
  // seulement la page qui redirige (→ la donnée est peut-être atteignable). Les
  // deux cas n'appellent pas du tout le même geste, et les distinguer demande
  // **le statut**, que ce mouchard ne notait pas. Il ne notait pas non plus les
  // adresses hors `/api/` : une page de réglages ne laissait donc aucune trace.
  // ⚠️ La promesse de confidentialité ne change pas : chemin + méthode + statut,
  //    JAMAIS le contenu, jamais les paramètres — les identifiants numériques
  //    sont même remplacés par `{id}` (voir `chemin()`).
  const PAGE_A_NOTER = /(export|download|telecharg|takeout|gdpr|rgpd|privacy|donnees|data|settings|parametres|reglages|account|compte|blocked|bloque|suspend|restrict)/i;
  // <chemin-regle> (29 octobre) — la MÊME dans la page et dans le fond (§11).
  // Mesuré en base : les pages d'une conversation appellent un contrôle
  // anti-hameçonnage dont le chemin porte un UUID, qui passait EN CLAIR dans
  // `seen_urls` (17 à 55 clés de ce genre par compte) — un identifiant réel, et
  // une clé de plus par conversation ouverte. Un UUID devient `{uuid}`, une
  // longue suite hexadécimale `{hex}`, un nombre de 3 chiffres ou plus `{id}`.
  function cheminNormalise(p) {
    return String(p == null ? '' : p)
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{uuid}')
      .replace(/\/(?=[0-9a-f]*\d)[0-9a-f]{20,}(?=\/|$)/gi, '/{hex}')
      .replace(/\/\d{3,}[^/]*/g, '/{id}');   // (29 déc.) « /123-nike-air-max » : le titre qui suit l'identifiant part avec lui
  }
  // </chemin-regle>
  const chemin = (url) => {
    let p = url;
    try { p = new URL(url, location.origin).pathname; } catch (_) { p = String(url).split('?')[0]; }
    return cheminNormalise(p);                     // jamais un identifiant réel
  };
  const noteSeen = (url, method, status) => {
    try {
      const estApi = /\/api\//.test(url || '');
      const p = chemin(url || '');
      // Hors API, on ne note que ce qui peut concerner un export ou le compte :
      // tout noter ferait une liste de bruit, et §7 vaut aussi pour un diagnostic.
      if (!estApi && !PAGE_A_NOTER.test(p) && !traceNotificationsVinted(url)) return;
      if (!seenPaths.has(p)) { seenPaths.add(p); seenDirty = true; }
      if (status == null) return;
      const cle = `${String(method || 'GET').toUpperCase()} ${p}`;
      const av = seenRep[cle];
      // On garde le dernier statut vu et combien de fois : « 403 une fois » et
      // « 403 à chaque essai » ne se lisent pas pareil.
      if (!av || av.st !== Number(status)) seenDirty = true;
      seenRep[cle] = { st: Number(status), n: ((av && av.n) || 0) + 1, at: new Date().toISOString() };
      // ⚠️⚠️ UNE PAGE QUI REBONDIT N'ATTEINT JAMAIS LE VIDAGE À 5 s.
      // Mesuré le 19 septembre : il a cliqué sur « télécharger mes infos » avec
      // son compte bloqué, la page l'a renvoyé aussitôt sur « compte bloqué »,
      // et le relevé de CETTE page n'est jamais parti — seuls les chemins de la
      // page d'avant (son dressing) ont été rangés. `pagehide` ne suffit pas :
      // un `sendMessage` depuis une page qui se décharge part rarement.
      // ⇒ Ce qui est INTÉRESSANT s'envoie sur-le-champ : un appel qui ÉCHOUE
      //   (≥ 400), ou un appel sur un chemin de compte/export. C'est justement
      //   le cas où la page ne nous laisse pas le temps.
      try { if (Number(status) >= 400 || PAGE_A_NOTER.test(p) || traceNotificationsVinted(url)) setTimeout(flushSeen, 0); } catch (_) {}
    } catch (_) {}
  };
  // ═══ LA PAGE D'UNE CONVERSATION : PAR OÙ PASSENT LES MESSAGES ? (29 oct.) ═══
  // Mesuré en lecture seule (sa base) : depuis le 18 octobre, PLUS AUCUNE
  // requête `/api/v2/conversations/…` (ni `mark_as_read`) ne part de la page
  // d'une conversation. On n'y voit que l'escrow, les bannières, les litiges et
  // un contrôle anti-hameçonnage. Les messages arrivent donc par une route
  // qu'on ne connaît pas : hors `/api/` (que `noteSeen` ignore), une socket, un
  // flux d'évènements, ou les données de la page (Next). ON NE LA DEVINE PAS.
  // Sur la page d'une conversation seulement, on relève :
  //   · chaque requête de la page vers Vinted (méthode, chemin NORMALISÉ,
  //     statut, type de contenu), y compris hors `/api/` ;
  //   · pour une réponse qui PORTE une liste de messages, sa FORME : où elle
  //     est, combien, les noms de clés de ses éléments et leur type — jamais
  //     une valeur ; et, pour une réponse JSON, les clés de tête (forme) ;
  //   · l'ouverture d'une socket (WebSocket) ou d'un flux (EventSource), sur
  //     toute page de Vinted : hôte et chemin normalisé (jamais la requête),
  //     combien de trames, la forme de la première trame JSON et celle d'une
  //     trame qui porte des messages ;
  //   · si la page porte des données Next (`__NEXT_DATA__`, `self.__next_f`)
  //     et si elles parlent de messages (oui / non, jamais leur texte).
  // Le relevé part avec `seen_urls` (ligne `harvest_{uid}_seen_urls`, clé
  // `conversation`). AUCUNE requête de plus ; bornes par construction.
  const PAGE_CONV = /^\/(?:inbox|conversations?|messages?)(?:\/|$)/i;
  const surPageConv = () => { try { return PAGE_CONV.test(location.pathname); } catch (_) { return false; } };
  const hoteVinted = (h) => /(?:^|\.)vinted\.[a-z.]{2,6}$/i.test(String(h || ''));
  const relConv = { req: {}, canaux: {}, pages: {}, next: null };
  let relConvDirty = false;
  const REL_CONV_REQ_MAX = 60, REL_CONV_CANAUX_MAX = 12, REL_CONV_PAGES_MAX = 10;
  const MOTIF_MESSAGES_TEXTE = /"messages"\s*:\s*\[|\\"messages\\"\s*:\s*\[/;
  const typeDe = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  // Une clé d'objet n'est relevée que si elle a la forme d'un NOM de champ ;
  // un identifiant (UUID, nombre) devient un repère, le reste `{x}`.
  const cleForme = (k) => {
    const t = String(k);
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return '{uuid}';
    if (/\d{3,}/.test(t)) return '{id}';
    return /^[A-Za-z_$][\w$-]{0,39}$/.test(t) ? t : '{x}';
  };
  // Les clés de tête d'un JSON (deux niveaux), avec leur type.
  const formeTete = (racine) => {
    const out = {};
    if (!racine || typeof racine !== 'object') return { racine: typeDe(racine) };
    const tete = Array.isArray(racine) ? { '[]': racine[0] } : racine;
    // Bornée (30 clés) : le relevé entier doit rester bien sous les 200 000
    // caractères que le fond accepte, sinon il serait jeté en entier.
    for (const k of Object.keys(tete).slice(0, 20)) {
      const ck = cleForme(k), v = tete[k];
      out[ck] = typeDe(v);
      if (v && typeof v === 'object' && !Array.isArray(v)) for (const k2 of Object.keys(v).slice(0, 10)) { if (Object.keys(out).length >= 30) break; out[ck + '.' + cleForme(k2)] = typeDe(v[k2]); }
      if (Object.keys(out).length >= 30) break;
    }
    return out;
  };
  // Une liste (non vide) d'OBJETS rangée sous une clé « message(s) », à six
  // niveaux au plus : sa place, sa longueur, et la forme de ses éléments.
  const formeMessages = (racine) => {
    const file = [[racine, '', 0]];
    let vus = 0, trouve = null;
    while (file.length && vus < 4000 && !trouve) {
      const [v, ch, d] = file.shift(); vus++;
      if (!v || typeof v !== 'object' || d > 6) continue;
      if (Array.isArray(v)) { for (const x of v.slice(0, 3)) file.push([x, ch + '[]', d + 1]); continue; }
      for (const k of Object.keys(v).slice(0, 200)) {
        const x = v[k], c = ch ? ch + '.' + cleForme(k) : cleForme(k);
        if (/^messages?$/i.test(k) && Array.isArray(x) && x.some((e) => e && typeof e === 'object' && !Array.isArray(e))) { trouve = { chemin: c, liste: x }; break; }
        if (x && typeof x === 'object') file.push([x, c, d + 1]);
      }
    }
    if (!trouve) return null;
    const cles = {};
    for (const e of trouve.liste.slice(0, 20)) {
      if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
      for (const k of Object.keys(e).slice(0, 60)) {
        const ck = cleForme(k), ty = typeDe(e[k]);
        if (!cles[ck]) cles[ck] = ty; else if (!cles[ck].split('|').includes(ty)) cles[ck] = (cles[ck] + '|' + ty).slice(0, 40);
        const sous = e[k];
        if (sous && typeof sous === 'object' && !Array.isArray(sous)) for (const k2 of Object.keys(sous).slice(0, 40)) { const c2 = ck + '.' + cleForme(k2); if (!cles[c2]) cles[c2] = typeDe(sous[k2]); }
      }
      if (Object.keys(cles).length >= 80) break;
    }
    return { chemin: trouve.chemin.slice(0, 120), n: trouve.liste.length, cles };
  };
  let nextVuPour = null;
  const noteNextConv = () => {
    try {
      if (!surPageConv()) return;
      const p = cheminNormalise(location.pathname).slice(0, 120);
      const pg = relConv.pages[p] || (Object.keys(relConv.pages).length < REL_CONV_PAGES_MAX ? (relConv.pages[p] = { n: 0 }) : null);
      if (pg && nextVuPour !== location.pathname) { pg.n++; pg.at = new Date().toISOString(); relConvDirty = true; }
      if (nextVuPour === location.pathname && relConv.next && relConv.next.messages) return;
      nextVuPour = location.pathname;
      const nd = document.getElementById('__NEXT_DATA__');
      const nf = self.__next_f;
      let txt = nd ? String(nd.textContent || '').slice(0, 2000000) : '';
      if (Array.isArray(nf)) for (const x of nf.slice(0, 500)) { if (Array.isArray(x) && typeof x[1] === 'string') txt += x[1]; if (txt.length > 4000000) break; }
      const r = { nextData: !!nd, nextF: Array.isArray(nf), messages: MOTIF_MESSAGES_TEXTE.test(txt) };
      const av = relConv.next;
      if (!av || av.nextData !== r.nextData || av.nextF !== r.nextF || av.messages !== r.messages) { relConv.next = Object.assign(r, { at: new Date().toISOString() }); relConvDirty = true; }
    } catch (_) {}
  };
  // ══ 5.440 (23 nov., mesuré) — LA NOUVELLE MESSAGERIE : uuid → ancien n°, retenu DANS LA PAGE seulement ══════════════
  //  Vinted ouvre désormais une conversation par `POST api.vinted.fr/messaging/main/inquiries` et la montre sur
  //  `/inbox/{uuid}` ; sa relecture `GET …/messaging/main/conversations/{uuid}` porte `core_id_deprecated` (l'ancien n°
  //  que l'extension sait vérifier). On garde, en mémoire de la page (aucun envoi, aucun stockage), uuid → ce n°, et les
  //  identifiants (personne, article) que cette réponse porte — c'est vrm-formulaire.js qui les lit, rien d'autre.
  const RE_CONV_NOUVELLE = /\/messaging\/main\/conversations\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/;
  const noteConvCore = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(status >= 200 && status < 300) || typeof lireTexte !== 'function') return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!hoteVinted(u.hostname)) return;
      const m = RE_CONV_NOUVELLE.exec(u.pathname); if (!m) return;
      Promise.resolve(lireTexte()).then((t) => {
        try {
          if (typeof t !== 'string' || !t || t.length > 3000000) return;
          const j = JSON.parse(t); const c = j && (j.conversation || j);
          if (!c || String(c.id || '') !== m[1]) return;
          const core = Number(c.core_id_deprecated);
          if (!Number.isSafeInteger(core) || core <= 0) return;
          const ids = (l, k) => (Array.isArray(l) ? l : []).map((x) => (x && typeof x === 'object' ? String(x[k] != null ? x[k] : x.id != null ? x.id : '') : '')).filter((v) => /^[1-9]\d{0,19}$/.test(v)).slice(0, 10);
          const carte = globalThis.__vrmConvCore = globalThis.__vrmConvCore || {};
          carte[m[1]] = { core: String(core), opp: ids(c.opposite_users, 'id'), items: ids(c.data && c.data.items, 'id'), at: Date.now() };
          const cles = Object.keys(carte); if (cles.length > 60) delete carte[cles[0]];
        } catch (_) {}
      }).catch(() => {});
    } catch (_) {}
  };
  // ══ 5.476 (`favorispage`, Julien, 1er déc. : « VRM ne fait plus aucune requête directe à Vinted ») ═══════════════════════
  //  CE QUE LA PAGE A REÇU, gardé DANS LA PAGE : les réponses que Vinted rend à la page elle-même (jamais une requête de VRM)
  //  pour une conversation (ancienne `/api/v2/conversations/{n°}` ou nouvelle `…/messaging/main/conversations/{uuid}`), sa
  //  transaction, sa commande et la liste des notifications. En mémoire de la page seulement (aucun envoi, aucun stockage),
  //  bornées (20 par sorte, 40 pages de notifications) ; vrm-formulaire.js les lit pour vérifier un favori par ses identités.
  //  Un refus (429/403) reçu par la page est noté aussi (sa sorte et son statut), pour que le fond pose la même pause.
  const RE_LU_CONV_ANC = /^\/api\/v2\/conversations\/([1-9]\d{0,19})\/?$/;
  const RE_LU_TX = /^\/api\/v2\/transactions\/([1-9]\d{0,19})\/?$/;
  const RE_LU_CMD = /^\/escrow-orders\/api\/v2\/escrow-orders\/([1-9]\d{0,19})\/?$/;
  const RE_LU_NOTIFS = /^\/(?:inbox-notifications\/v\d+\/notifications|api\/v2\/notifications)\/?$/;
  const noteLuePage = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || typeof lireTexte !== 'function') return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!hoteVinted(u.hostname)) return;
      const p = u.pathname; let sorte = '', cle = '', m, pageN, taille = 0;
      if ((m = RE_CONV_NOUVELLE.exec(p))) { sorte = 'conv'; cle = m[1]; }
      else if ((m = RE_LU_CONV_ANC.exec(p))) { sorte = 'conv'; cle = 'n' + m[1]; }
      else if ((m = RE_LU_TX.exec(p))) { sorte = 'tx'; cle = m[1]; }
      else if ((m = RE_LU_CMD.exec(p))) { sorte = 'cmd'; cle = m[1]; }
      // 5.483 : la page ET sa taille (`per_page` de la demande de la page) : la cloche (5 par page) et la page complète (15 par
      //    page) demandent toutes deux « page 1 » — rangées sous la même clé, l'une écrasait l'autre et leurs pages se mêlaient.
      else if (RE_LU_NOTIFS.test(p)) { sorte = 'notifs'; const pg = Number(u.searchParams.get('page') || '1'); pageN = Number.isInteger(pg) && pg > 0 && pg < 1000 ? pg : 1; const pp = Number(u.searchParams.get('per_page') || '0'); taille = Number.isInteger(pp) && pp > 0 && pp <= 1000 ? pp : 0; cle = (taille ? taille + 'x' : '') + pageN; }
      else return;
      const lus = globalThis.__vrmLuPage = globalThis.__vrmLuPage || { conv: {}, tx: {}, cmd: {}, notifs: {}, refus: [] };
      const st = Number(status) || 0;
      if (!(st >= 200 && st < 300)) { lus.refus.push({ sorte, st, at: Date.now(), c: ('https://' + u.hostname + p).slice(0, 200) }); if (lus.refus.length > 10) lus.refus.shift(); return; }
      Promise.resolve(lireTexte()).then((t) => {
        try {
          if (typeof t !== 'string' || !t || t.length > 2000000) return;
          const j = JSON.parse(t); if (!j || typeof j !== 'object') return;
          const b = lus[sorte]; delete b[cle]; b[cle] = sorte === 'notifs' ? { j, at: Date.now(), page: pageN, taille } : { j, at: Date.now() };
          const k = Object.keys(b); if (k.length > (sorte === 'notifs' ? 40 : 20)) delete b[k[0]];
        } catch (_) {}
      }).catch(() => {});
    } catch (_) {}
  };
  // ══ 5.501 (Julien, 2 déc. : « l'envoi aux favoris ne marche pas ») — L'UUID D'UNE CONVERSATION VU DANS LES ADRESSES QUE LA PAGE
  //  APPELLE ELLE-MÊME. MESURÉ dans sa base (2 déc., 4 favoris sur 4) : l'adresse d'un favori ouverte dans l'onglet de travail montre
  //  la conversation côté vendeur (la page appelle `…/transactions/{n°}/offers/seller_options`, `…/check_availability`,
  //  `…/safety-passive-reminder/{uuid}/status`) SANS que la page envoie `POST …/inquiries` ni relise `…/conversations/{uuid}`, et
  //  sans `/inbox/{uuid}` dans la barre d'adresse : VRM ne trouvait plus la conversation (« conversation pas ouverte »). On garde
  //  donc, DANS LA PAGE seulement (aucun envoi, aucun stockage, aucune requête de plus), l'uuid que ces adresses portent — une
  //  piste seulement : le fond ouvre `/inbox/{uuid}` et la conversation n'est prise que si la réponse de Vinted À LA PAGE dit
  //  CET article et CETTE personne (`trouverConv`). Jamais le corps, jamais une valeur d'un autre site.
  const RE_UUID_VU = /\/(?:messaging\/main\/conversations|phishing\/educations\/safety-passive-reminder)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/|$)/;
  const noteUuidConvVu = (method, url, status) => {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!hoteVinted(u.hostname)) return;
      const st = Number(status) || 0; if (!(st >= 200 && st < 300)) return;
      const m = RE_UUID_VU.exec(u.pathname); if (!m) return;
      const lus = globalThis.__vrmLuPage = globalThis.__vrmLuPage || { conv: {}, tx: {}, cmd: {}, notifs: {}, refus: [] };
      const l = Array.isArray(lus.uuids) ? lus.uuids : (lus.uuids = []);
      l.push({ u: m[1], s: /phishing/.test(u.pathname) ? 'rappel' : 'conv', at: Date.now() });
      if (l.length > 20) l.shift();
    } catch (_) {}
  };
  const noteConvPage = (method, url, status, ct, lireTexte) => {
    try {
      if (!surPageConv()) return;
      noteNextConv();
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!/^https?:$/.test(u.protocol) || !hoteVinted(u.hostname)) return;
      const hote = u.hostname === location.hostname ? '' : u.hostname;
      const cle = `${String(method || 'GET').toUpperCase()} ${hote}${cheminNormalise(u.pathname)}`.slice(0, 200);
      if (!relConv.req[cle] && Object.keys(relConv.req).length >= REL_CONV_REQ_MAX) return;
      const typeCt = String(ct || '').split(';')[0].trim().toLowerCase().slice(0, 60);
      const e = relConv.req[cle] || (relConv.req[cle] = {});
      e.st = Number(status) || 0; e.ct = typeCt; e.n = (e.n || 0) + 1; e.at = new Date().toISOString();
      relConvDirty = true;
      // Le corps n'est lu que pour une réponse 2xx de texte, une fois par chemin.
      if (e.messages || e.tete || !(e.st >= 200 && e.st < 300) || typeof lireTexte !== 'function') return;
      if (!/json|javascript|x-component|text\/plain/.test(typeCt)) return;
      // Lu TOUT DE SUITE (une copie du corps) : la page lit le sien juste après.
      let lecture; try { lecture = lireTexte(); } catch (_) { return; }
      Promise.resolve(lecture).then((t) => {
        try {
          if (typeof t !== 'string' || !t || t.length > 3000000) return;
          let j;
          if (/json/.test(typeCt) || /^[\[{]/.test(t.trim())) { try { j = JSON.parse(t); } catch (_) { j = undefined; } }
          const f = j !== undefined ? formeMessages(j) : null;
          if (j !== undefined) e.tete = formeTete(j);
          if (f) e.messages = f;
          else if (MOTIF_MESSAGES_TEXTE.test(t)) e.messages = { texte: true };
          relConvDirty = true;
          if (e.messages) setTimeout(flushSeen, 0);
        } catch (_) {}
      }).catch(() => {});
    } catch (_) {}
  };
  const noteCanal = (sorte, url) => {
    try {
      let u; try { u = new URL(String(url), location.href); } catch (_) { return null; }
      const cle = `${sorte} ${u.hostname}${cheminNormalise(u.pathname)}`.slice(0, 200);
      if (!relConv.canaux[cle] && Object.keys(relConv.canaux).length >= REL_CONV_CANAUX_MAX) return null;
      const c = relConv.canaux[cle] || (relConv.canaux[cle] = { ouvert: 0, trames: 0 });
      c.ouvert++; c.at = new Date().toISOString(); c.page = surPageConv() ? 'conversation' : 'autre';
      relConvDirty = true;
      return c;
    } catch (_) { return null; }
  };
  const noteTrame = (c, data) => {
    try {
      if (!c) return;
      c.trames++; relConvDirty = true;
      if (c.messages || c.trames > 200 || typeof data !== 'string' || !data || data.length > 500000) return;
      let j; try { j = JSON.parse(data); } catch (_) { return; }
      if (!c.tete) c.tete = formeTete(j);
      const f = formeMessages(j);
      if (f) { c.messages = f; setTimeout(flushSeen, 0); }
    } catch (_) {}
  };
  try {
    const WS0 = window.WebSocket;
    if (typeof WS0 === 'function' && typeof Proxy === 'function') {
      window.WebSocket = new Proxy(WS0, { construct(t, args, nt) {
        const ws = Reflect.construct(t, args, nt);
        try { const c = noteCanal('WS', args[0]); if (c) ws.addEventListener('message', (ev) => noteTrame(c, ev && ev.data)); } catch (_) {}
        return ws;
      } });
    }
    const ES0 = window.EventSource;
    if (typeof ES0 === 'function' && typeof Proxy === 'function') {
      window.EventSource = new Proxy(ES0, { construct(t, args, nt) {
        const es = Reflect.construct(t, args, nt);
        try { const c = noteCanal('ES', args[0]); if (c) es.addEventListener('message', (ev) => noteTrame(c, ev && ev.data)); } catch (_) {}
        return es;
      } });
    }
  } catch (_) {}
  const flushSeen = () => {
    noteNextConv();
    const avecChemins = seenDirty && (seenPaths.size || Object.keys(seenRep).length);
    if (!avecChemins && !relConvDirty) return;
    seenDirty = false;
    // 5.361 (revue, 106) : une valeur non sérialisable faisait lever à CHAQUE
    // passage (minuterie) et `relConvDirty` ne retombait jamais ⇒ plus aucun
    // `seen_urls`. Désormais la copie ratée est jetée et le drapeau retombe.
    let conversation = null;
    try {
      conversation = relConvDirty ? JSON.parse(JSON.stringify(relConv)) : null;
      // Trop gros pour le fond (il jette au-delà de 200 000 caractères) : on retire
      // les formes de tête, jamais celles des messages.
      if (conversation && JSON.stringify(conversation).length > 180000) for (const e of Object.values(conversation.req || {})) delete e.tete;
    } catch (_) { conversation = null; }
    relConvDirty = false;
    // Les 300 chemins les PLUS RÉCENTS (l'ordre d'insertion d'un Set : le plus
    // ancien d'abord ; garder les premiers jetait ceux qu'on venait de voir).
    const msg = { kind: 'seen_urls', paths: Array.from(seenPaths).slice(-300), reponses: seenRep };
    if (conversation) msg.conversation = conversation;
    post(msg);
  };
  // Envoi RAPIDE puis régulier : une page Vinted est souvent quittée avant 60 s,
  // et le diagnostic ne partait alors jamais. On envoie à 5 s, puis toutes les
  // 20 s, et aussi quand tu quittes/masques la page (dernière chance).
  setTimeout(flushSeen, 5000);
  setInterval(flushSeen, 20000);
  try {
    window.addEventListener('pagehide', flushSeen);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushSeen(); });
  } catch (_) {}
  // La page elle-même est notée : c'est elle qui redirige quand un compte est
  // bloqué, et sans ça on ne sait même pas qu'il y est passé.
  try { noteSeen(location.href, 'PAGE', null); } catch (_) {}

  // ═══ « OBSERVER VINTED (10 MIN) » (24 nov., 5.440.3) ═══════════════════════════════════════════════════════════════
  //  Julien : « refais-moi une extension qui capte absolument tout ce que fait Bleam ». On n'ouvre ni ne lit AUCUN autre
  //  outil : on regarde ce que fait la PAGE de Vinted dans SON onglet pendant qu'il envoie (à la main, ou avec un autre
  //  outil) un message ou une offre à un favori — le vrai chemin de Vinted, pour le comparer à celui de VRM.
  //  Allumé seulement sur son geste (carte du logo, ou VRM → Paramètres), 10 min au plus (`fin`, posée par le fond et
  //  relayée par content.js sur le canal privé). Une FRISE, chaque entrée datée :
  //   · `page`   l'adresse de la page (forme : {id}/{uuid}, clés de la requête seules) ;
  //   · `req`    une requête envoyée par la page vers Vinted : méthode, hôte, chemin (forme), statut, les CLÉS du corps
  //              envoyé et leur type (jamais une valeur), les clés de tête de la réponse et leur type (`formeTete`) ;
  //   · `clic`   un clic (de lui, ou de n'importe quoi : `isTrusted`) : balise, rôle, data-testid, nom accessible s'il
  //              est fait de mots d'interface (sinon {texte}), place dans l'en-tête, forme du lien ; JAMAIS ce qu'il tape ;
  //   · `notifs` la liste de la cloche lue par la page (nombre de lignes, formes des liens, sortes, page) ;
  //   · `cloche` / `defile` les lignes de notification visibles (nombre, formes) quand la liste s'ouvre ou s'allonge.
  //  Aucune requête de plus, aucun clic, aucune touche : on ne fait que REGARDER (CLAUDE.md §3 inchangé). Aucun texte de
  //  message, pseudo, jeton, cookie, en-tête : la règle `<observation-regle>` (la même dans le fond, qui la rejoue
  //  entrée par entrée) et `audit-observation-vinted.cjs` (une page aux vraies valeurs : aucune ne doit survivre).
  // <observation-regle> (24 nov., 5.440.3) — la MÊME dans la page (inject.js) et dans le fond (background.js).
  // « Observer Vinted » ne garde d'une adresse, d'un lien, d'une étiquette que leur FORME : un identifiant devient
  // {id} / {uuid}, une valeur de paramètre {v} (sauf un petit nombre ou une valeur d'énumération connue), un morceau
  // d'adresse qui suit un identifiant ({id}-nike-air…) {id}-{slug}, ce qui suit /member/ {x}, un nom accessible qui
  // n'est pas fait de mots d'interface connus {texte}. Idempotente : la page l'applique, le fond la rejoue.
  const OBS_MOTS = new Set(('notifications notification notifs messages message messagerie boite inbox envoyer send voir tout all see view '
    + 'fermer close menu rechercher recherche search favoris favori favorites favourites likes profil profile retour back accueil home '
    + 'faire une un offre offer make proposer propose vendre sell plus more suivant next precedent previous ouvrir open cloche bell '
    + 'compte account parametres settings deconnexion logout aide help conversation conversations repondre reply valider confirmer '
    + 'confirm annuler cancel ok oui non yes no le la les de des du a the of to et and mon ma mes ton ta tes my your nouveau nouvelle '
    + 'new lire read marquer comme lu mark as photo photos article articles item items prix price catalogue catalog membre member '
    + 'notificaciones mensajes enviar ver todo cerrar buscar favoritos perfil notifiche messaggi invia vedi tutto chiudi cerca '
    + 'preferiti profilo benachrichtigungen nachrichten senden alle anzeigen schliessen suchen favoriten angebot machen mehr '
    + 'acheter buy commande order commandes orders dressing wardrobe abonnements').split(' '));
  function obsSegment(s, avant) {
    let x = String(s == null ? '' : s);
    if (!x) return x;
    x = x.replace(/\d{4,}/g, '{id}');
    if (/^\{(?:id|uuid|hex|x|slug)\}$/.test(x)) return x;
    if (/^\{id\}[-_.]/.test(x)) return '{id}-{slug}';
    if (/^(?:member|members|user|users|profile|u)$/i.test(String(avant || '')) && !/^(?:notifications|settings|general|edit|items|favourite_list|favorites|wallet|personalization|signup|login|messages)$/.test(x)) return '{x}';
    if (x.length > 40 || !/^[A-Za-z0-9_.{}-]+$/.test(x)) return '{x}';
    return x;
  }
  function obsChemin(p) {
    const parts = String(cheminNormalise(String(p == null ? '' : p).split(/[?#]/)[0])).split('/');
    return parts.map((s, i) => (i === 0 ? s : obsSegment(s, parts[i - 1]))).join('/').slice(0, 200);
  }
  function obsCle(k) { const t = String(k == null ? '' : k); return /^[A-Za-z_$][\w$.[\]-]{0,39}$/.test(t) && !/\d{2,}/.test(t) ? t : '{x}'; }   // deux chiffres de suite : un identifiant, un pseudo (« lea_92 »), jamais un nom de champ
  function obsValeur(k, v) {
    const x = String(v == null ? '' : v);
    if (x === '' || /^\{(?:id|uuid|v)\}$/.test(x) || /^\d{1,3}$/.test(x)) return x;
    if (/^\d+$/.test(x)) return '{id}';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)) return '{uuid}';
    if (/^(?:portal|type|source|tab|scope|order|sort|sort_by|status|filter|view|mode|lang|locale|currency)$/i.test(String(k)) && /^[a-z_]{1,20}$/.test(x)) return x;
    return '{v}';
  }
  // Une forme déjà faite (« api.vinted.fr/inbox/{uuid}?page=2 », « vintedfr://messaging?item_id={id} », « /inbox/{uuid} »)
  // repassée à la règle : ce qui n'a pas cette forme n'est pas gardé.
  function obsFormeSure(s) {
    const t = String(s == null ? '' : s).slice(0, 400);
    if (t === '{tiers}') return t;
    const m = /^((?:[a-z][a-z0-9+.-]{0,20}:\/\/[a-z0-9.-]{0,40})|(?:[a-z0-9-]{1,30}\.){0,3}vinted\.[a-z]{2,3}(?:\.[a-z]{2})?)?(\/[^?#]*)?(?:\?([^#]*))?$/i.exec(t);
    if (!m) return undefined;
    const tete = m[1] ? (/^javascript:/i.test(m[1]) ? null : m[1].toLowerCase()) : '';
    if (tete === null) return undefined;
    const q = String(m[3] || '').split('&').filter(Boolean).slice(0, 10).map((p) => { const i = p.indexOf('='); const k = obsCle(i < 0 ? p : p.slice(0, i)); return k + '=' + obsValeur(k, i < 0 ? '' : p.slice(i + 1)); });
    return (tete + obsChemin(m[2] || '') + (q.length ? '?' + q.join('&') : '')).slice(0, 300);
  }
  function obsLien(v, origine) {
    let u, o0 = '';
    try { o0 = new URL(String(origine || 'https://www.vinted.fr')).hostname; } catch (_) { o0 = ''; }
    try { u = new URL(String(v == null ? '' : v), origine || 'https://www.vinted.fr'); } catch (_) { return undefined; }
    let tete = '';
    if (/^https?:$/.test(u.protocol)) tete = u.hostname === o0 ? '' : (/(?:^|\.)vinted\.[a-z.]{2,6}$/i.test(u.hostname) ? u.hostname : '{tiers}');
    else if (/^[a-z][a-z0-9+.-]{0,20}:$/.test(u.protocol) && u.protocol !== 'javascript:' && u.protocol !== 'data:' && u.protocol !== 'blob:') tete = u.protocol + '//' + (/^[a-z0-9.-]{0,40}$/i.test(u.hostname) ? u.hostname : 'x');
    else return undefined;
    if (tete === '{tiers}') return tete;
    const q = []; for (const [k, val] of u.searchParams) { if (q.length >= 10) break; const ck = obsCle(k); q.push(ck + '=' + obsValeur(ck, val)); }
    let p = u.pathname; try { p = decodeURIComponent(p); } catch (_) {}
    return obsFormeSure(tete + obsChemin(p) + (q.length ? '?' + q.join('&') : ''));
  }
  function obsAria(s) {
    const t = String(s == null ? '' : s).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
    if (!t) return undefined;
    const mots = t.split(/[\s'’,.:;!?()«»"/|·-]+/).filter(Boolean);
    if (!mots.length || mots.length > 5 || !mots.every((w) => OBS_MOTS.has(w))) return '{texte}';
    return mots.join(' ');
  }
  function obsTestid(s) {
    const t = String(s == null ? '' : s).slice(0, 80).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{uuid}').replace(/\d{3,}/g, '{id}');
    return /^[A-Za-z0-9_{}.:-]{1,60}$/.test(t) ? t : (t ? '{x}' : undefined);
  }
  // </observation-regle>
  let obsFin = 0;
  const obsFile = [];
  let obsMinut = null, obsUrl = '', obsSonde = null, obsLignesVues = 0, obsDefil = null;
  const obsActif = () => obsFin > 0 && Date.now() < obsFin;
  const obsTypes = ['string', 'number', 'boolean', 'null', 'array', 'object'];
  // Les CLÉS d'un corps envoyé et leur type — jamais une valeur (`formeCorps` du fond, côté page).
  const obsCorps = (b) => {
    const out = [];
    try {
      if (b == null) return out;
      if (typeof FormData !== 'undefined' && b instanceof FormData) { for (const k of b.keys()) { if (out.length >= 40) break; out.push(obsCle(k) + ':form'); } return out; }
      if (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) { for (const k of b.keys()) { if (out.length >= 40) break; out.push(obsCle(k) + ':form'); } return out; }
      if (typeof Blob !== 'undefined' && b instanceof Blob) return ['(racine):blob'];
      if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) return ['(racine):binaire'];
      if (typeof ReadableStream !== 'undefined' && b instanceof ReadableStream) return ['(racine):flux'];
      const t = String(b).trim();
      if (!t) return out;
      let j; try { j = JSON.parse(t); } catch (_) { j = undefined; }
      if (j === undefined) {
        if (/^[\w.%[\]-]+=/.test(t)) { for (const p of t.split('&').slice(0, 40)) { let k = p.split('=')[0]; try { k = decodeURIComponent(k); } catch (_) {} out.push(obsCle(k) + ':form'); } return out; }
        return ['(racine):texte'];
      }
      const marche = (v, pre, prof) => {
        if (out.length >= 40) return;
        if (v && typeof v === 'object' && !Array.isArray(v) && prof < 4) { const ks = Object.keys(v); if (!ks.length) out.push((pre || '(racine)') + ':object'); for (const k of ks.slice(0, 40)) marche(v[k], pre ? pre + '.' + obsCle(k) : obsCle(k), prof + 1); }
        else if (Array.isArray(v) && v.length && prof < 4) marche(v[0], (pre || '') + '[]', prof + 1);
        else out.push((pre || '(racine)').slice(0, 80) + ':' + typeDe(v));
      };
      marche(j, '', 0);
    } catch (_) {}
    return out.slice(0, 40);
  };
  const obsPousser = (e) => {
    if (!obsActif()) return;
    e.t = Date.now();
    obsFile.push(e);
    if (obsFile.length > 300) obsFile.splice(0, obsFile.length - 300);
    if (!obsMinut) obsMinut = setTimeout(obsVider, 1500);
  };
  const obsVider = () => {
    obsMinut = null;
    if (!obsFile.length) return;
    const ev = obsFile.splice(0, 100);
    post({ kind: 'observation', ev });
    if (obsFile.length) obsMinut = setTimeout(obsVider, 200);
  };
  const obsHote = (h) => (h === location.hostname ? '' : hoteVinted(h) ? h : /(?:^|\.)(captcha-delivery\.com|datadome\.co)$/i.test(h) ? h.toLowerCase() : null);
  // Les lignes de notification visibles : un lien dans un bloc « notification » (data-testid), ou un lien de favori.
  const obsVrm = (el) => { try { return !!(el && el.closest && el.closest('[id^="vrm-"],[id^="vrm_"],[data-vrm]')); } catch (_) { return false; } };
  const obsLignes = () => {
    const formes = new Set(); let n = 0;
    try {
      for (const a of Array.from(document.querySelectorAll('a[href]')).slice(0, 4000)) {
        if (obsVrm(a)) continue;
        const h = a.getAttribute('href') || '';
        const dansNotif = !!a.closest('[data-testid*="notification" i],[class*="notification" i]');
        if (!dansNotif && !/want_it|receiver_id|offering_id|messaging\?/i.test(h)) continue;
        if (/\/notifications?\/?$/i.test(h.split('?')[0]) && !/want_it|receiver_id/i.test(h)) continue;   // « Voir tout »
        if (!a.getClientRects().length) continue;
        n++;
        const f = obsLien(h, location.href); if (f && formes.size < 8) formes.add(f);
      }
    } catch (_) {}
    return { n, formes: Array.from(formes) };
  };
  const obsClocheSonder = (pourquoi) => {
    clearTimeout(obsSonde);
    const une = (ms, fin) => setTimeout(() => { if (!obsActif()) return; const l = obsLignes(); if (l.n !== obsLignesVues || fin) { obsPousser({ k: 'cloche', pourquoi, lignes: l.n, formes: l.formes }); obsLignesVues = l.n; } }, ms);
    une(900, false); obsSonde = une(2500, true);
  };
  const obsPage = () => {
    if (!obsActif()) return;
    if (location.href === obsUrl) return;
    obsUrl = location.href;
    const q = []; try { for (const k of new URL(location.href).searchParams.keys()) { if (q.length >= 10) break; q.push(obsCle(k)); } } catch (_) {}
    obsPousser({ k: 'page', p: obsChemin(location.pathname), q });
    obsLignesVues = 0;
    if (/notification/i.test(location.pathname)) obsClocheSonder('page');
  };
  const obsEnTete = (el) => {
    try {
      const h = el.closest('header,[role="banner"]'); if (!h) return null;
      const cibles = Array.from(h.querySelectorAll('a[href],button,[role="button"],[role="link"]')).filter((x) => !obsVrm(x));
      const c = el.closest('a[href],button,[role="button"],[role="link"]');
      const i = c ? cibles.indexOf(c) : -1;
      return { i: i >= 0 ? i + 1 : 0, n: cibles.length };
    } catch (_) { return null; }
  };
  const obsClic = (ev) => {
    try {
      if (!obsActif()) return;
      const t0 = ev.target && ev.target.nodeType === 1 ? ev.target : (ev.target && ev.target.parentElement) || null;
      if (!t0 || obsVrm(t0)) return;
      const el = t0.closest('a[href],button,[role="button"],[role="link"],[role="menuitem"],[role="tab"],input,textarea,select,label,[data-testid]') || t0;
      const a = el.closest('a[href]');
      const e = { k: 'clic', conf: ev.isTrusted === true, tag: String(el.localName || '').slice(0, 20) };
      const role = el.getAttribute('role'); if (role && /^[a-z]{1,20}$/.test(role)) e.role = role;
      const tid = el.getAttribute('data-testid') || (el.closest('[data-testid]') && el.closest('[data-testid]').getAttribute('data-testid')); if (tid) e.tid = obsTestid(tid);
      const nom = el.getAttribute('aria-label') || el.getAttribute('title'); if (nom) e.aria = obsAria(nom);
      const exp = el.getAttribute('aria-expanded'); if (exp === 'true' || exp === 'false') e.ouvert = exp === 'true';
      if (el.hasAttribute('aria-haspopup')) e.popup = true;
      const anc = []; let p = el.parentElement;
      while (p && anc.length < 4 && p !== document.body) { const x = p.getAttribute && p.getAttribute('data-testid'); if (x) anc.push(obsTestid(x)); p = p.parentElement; }
      if (anc.length) e.anc = anc;
      const ent = obsEnTete(el); if (ent) e.entete = ent;
      if (a) { const f = obsLien(a.getAttribute('href'), location.href); if (f) e.href = f; }
      if (/^(input|textarea|select)$/.test(e.tag)) { const ty = String(el.getAttribute('type') || '').toLowerCase(); if (/^[a-z]{1,12}$/.test(ty)) e.type = ty; }
      obsPousser(e);
      // La cloche : un bouton de l'en-tête qui ouvre une liste, ou nommé « notifications » ; la liste comptée après.
      const cloche = (e.aria && /notif|benachrichtigung/.test(e.aria)) || /notif|bell/i.test(String(tid || '')) || (e.entete && e.popup);
      if (cloche) obsClocheSonder('clic');
    } catch (_) {}
  };
  // La liste de la cloche telle que la page la reçoit (`…/inbox-notifications/v1/notifications`, `/api/v2/notifications`).
  const obsNotifs = (j, u) => {
    try {
      const l = j && Array.isArray(j.notifications) ? j.notifications : null;
      if (!l) return;
      const formes = new Set(), sortes = {};
      for (const x of l.slice(0, 200)) {
        if (!x || typeof x !== 'object') continue;
        if (typeof x.link === 'string' && formes.size < 8) { const f = obsLien(x.link, location.href); if (f) formes.add(f); }
        const s = String(x.entry_type == null ? '' : x.entry_type); if (/^\d{1,4}$/.test(s)) sortes[s] = (sortes[s] || 0) + 1;
      }
      const pg = j.pagination && typeof j.pagination === 'object' ? j.pagination : {};
      const ent = (v) => (Number.isSafeInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000 ? Number(v) : undefined);
      obsPousser({ k: 'notifs', n: l.length, formes: Array.from(formes), sortes, page: ent(u.searchParams.get('page')) || ent(pg.current_page), pp: ent(u.searchParams.get('per_page')) || ent(pg.per_page), tp: ent(pg.total_pages) });
    } catch (_) {}
  };
  const noteObservation = (via, method, url, status, ct, corps, lireTexte, t0) => {
    try {
      if (!obsActif()) return;
      let u; try { u = new URL(String(url || ''), location.href); } catch (_) { return; }
      if (!/^https?:$/.test(u.protocol)) return;
      const h = obsHote(u.hostname); if (h === null) return;
      const q = []; for (const k of u.searchParams.keys()) { if (q.length >= 10) break; q.push(obsCle(k)); }
      const e = { k: 'req', via, m: String(method || 'GET').toUpperCase().slice(0, 10), h, p: obsChemin(u.pathname), st: Number(status) || 0, q, corps: obsCorps(corps), ms: t0 ? Math.max(0, Date.now() - t0) : undefined };
      const typeCt = String(ct || '').split(';')[0].trim().toLowerCase();
      if (/^[a-z]+\/[a-z0-9.+-]{1,40}$/.test(typeCt)) e.ct = typeCt;
      const estNotifs = /\/notifications\/?$/.test(u.pathname) && e.m === 'GET';
      if (!(e.st >= 200 && e.st < 300) || typeof lireTexte !== 'function' || !/json/.test(typeCt)) { obsPousser(e); return; }
      let lecture; try { lecture = lireTexte(); } catch (_) { obsPousser(e); return; }
      Promise.resolve(lecture).then((t) => {
        let j; try { if (typeof t === 'string' && t.length < 3000000) j = JSON.parse(t); } catch (_) { j = undefined; }
        if (j !== undefined) { const f = formeTete(j), r = {}; for (const k of Object.keys(f)) r[String(k).split('.').map(obsCle).join('.')] = f[k]; e.rep = r; }
        obsPousser(e);
        if (estNotifs && j) obsNotifs(j, u);
      }, () => obsPousser(e));
    } catch (_) {}
  };
  const obsDefiler = () => {
    if (!obsActif() || !/notification/i.test(location.pathname)) return;
    clearTimeout(obsDefil);
    obsDefil = setTimeout(() => { const l = obsLignes(); if (l.n > obsLignesVues) { obsPousser({ k: 'defile', lignes: l.n, avant: obsLignesVues, formes: l.formes }); obsLignesVues = l.n; } }, 900);
  };
  let obsVeille = null, obsEcoute = false;
  const obsRegler = (fin) => {
    const f = Number(fin) || 0;
    obsFin = f > Date.now() && f <= Date.now() + 11 * 60000 ? f : 0;
    if (obsActif() && !obsEcoute) {
      obsEcoute = true; obsUrl = '';
      window.addEventListener('click', obsClic, true);
      window.addEventListener('scroll', obsDefiler, true);
      obsVeille = setInterval(() => { if (!obsActif()) { obsRegler(0); return; } obsPage(); }, 300);
      obsPage();
    } else if (!obsActif() && obsEcoute) {
      obsEcoute = false;
      window.removeEventListener('click', obsClic, true);
      window.removeEventListener('scroll', obsDefiler, true);
      clearInterval(obsVeille); obsVeille = null;
      obsVider();   // ce qui restait dans la file part encore
    }
  };
  surCanal((d) => { try { if (d && d.__tag === 'CANCALE_VINTED_OBS') obsRegler(d.fin); } catch (_) {} });
  try { window.addEventListener('pagehide', () => { if (obsFile.length) obsVider(); }); } catch (_) {}

  // ══ 5.676 (`boiteapprise`, 16 déc.) — LA BOÎTE QUE LA PAGE CHARGE, APPRISE ═══════════════════════════════════════════
  //  `/api/v2/inbox` répond 404 depuis le 14 déc. : la page de ses messages charge sa boîte ailleurs. Quand IL ouvre ses
  //  messages (`/inbox…`), une réponse GET 2xx d'un hôte Vinted (www/api), dont le chemin est fait de mots qui parlent de
  //  messagerie (jamais un n°, un uuid, ni les notifications) et dont le corps porte une liste d'objets identifiés (n°,
  //  `core_id_deprecated` ou uuid), part au fond comme la boîte (`type: 'inbox'`) : il la comprend (`boiteNormalisee`) et
  //  en APPREND l'adresse (`apprendreRouteBoite`). Aucune requête de plus : ce que la page a reçu, rien d'autre.
  const RE_SEG_BOITE = /^[a-z][a-z0-9_-]{0,39}$/;
  const RE_UUID_BOITE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const idBoite = (c) => !!c && typeof c === 'object' && !Array.isArray(c) && ((typeof c.id === 'number' && c.id > 0) || (typeof c.id === 'string' && (/^[1-9]\d{0,19}$/.test(c.id) || RE_UUID_BOITE.test(c.id))) || /^[1-9]\d{0,19}$/.test(String(c.core_id_deprecated == null ? '' : c.core_id_deprecated)));
  // 5.681 (revue F4) : une CONVERSATION (identifiée, la personne d'en face, un champ de fil), jamais un objet numéroté quelconque
  //    (modèles de messages…) — la même règle que le fond (`estConvBoite`).
  // 5.805 : la personne est dans `opposite_users[].data` (mesuré) — même règle que `personneDeBoite` du fond.
  const persBoite = (x) => !!x && typeof x === 'object' && !Array.isArray(x) && [x, x.data].some((o) => !!o && typeof o === 'object' && !Array.isArray(o) && (typeof o.id === 'number' || typeof o.id === 'string') && o.id !== '');
  const convBoite = (c) => idBoite(c) && (persBoite(c.opposite_user) || (Array.isArray(c.opposite_users) && c.opposite_users.some(persBoite))) && ['updated_at', 'unread', 'description', 'last_message'].some((k) => c[k] !== undefined);
  const listeBoite = (j) => {
    if (Array.isArray(j)) return j.some(convBoite);
    if (!j || typeof j !== 'object') return false;
    const file = [[j, 0]];
    while (file.length) { const [o, d] = file.shift(); for (const k of Object.keys(o).slice(0, 40)) { const v = o[k]; if (Array.isArray(v)) { if (v.some(convBoite)) return true; } else if (v && typeof v === 'object' && d < 2) file.push([v, d + 1]); } }
    return false;
  };
  const adresseBoitePage = (url) => {
    let u; try { u = new URL(url, location.origin); } catch (_) { return false; }
    if (u.protocol !== 'https:' || u.username || u.password || !/^(?:www|api)\.vinted\.(?:fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/i.test(u.hostname)) return false;
    if (/^\/api\/v\d+\/(?:inbox|conversations)\/?$/.test(u.pathname)) return false;   // l'ancienne : déjà captée comme avant
    const segs = u.pathname.replace(/\/+$/, '').split('/').slice(1);
    return !!segs.length && segs.length <= 6 && segs.every((x) => RE_SEG_BOITE.test(x)) && segs.some((x) => /inbox|conversation|messag|thread/i.test(x)) && !segs.some((x) => /notification/i.test(x));
  };
  const noteBoitePage = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(status >= 200 && status < 300) || typeof lireTexte !== 'function') return;
      if (!surPageConv() || !url || matchHarvest(url) || !adresseBoitePage(url)) return;
      Promise.resolve(lireTexte()).then((t) => {
        try {
          if (typeof t !== 'string' || !t || t.length >= 800000) return;
          let j = null; try { j = JSON.parse(t); } catch (_) { return; }
          if (!listeBoite(j)) return;
          post({ kind: 'harvest', type: 'inbox', id: null, url: String(url), body: t, method: 'GET', httpStatus: status });
        } catch (_) {}
      }).catch(() => {});
    } catch (_) {}
  };
  // 5.718 (`routesadaptatives`) — LA FORME D'UNE LECTURE QUE LA PAGE A REÇUE, pour que le fond APPRENNE une adresse que Vinted
  //    a changée (sans rien demander de plus) : GET 2xx sur un hôte Vinted, JSON ; une fois par chemin et par page, 60 au plus.
  //    Part : l'hôte, le chemin BRUT (le fond le compare au n° du compte de l'onglet, rien n'est gardé), les NOMS des paramètres
  //    (la valeur seulement si c'est un mot), la forme clés:types du premier élément de chaque liste — JAMAIS une valeur lue.
  const formesVues = new Set();
  const noteFormeLecture = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(status >= 200 && status < 300) || typeof lireTexte !== 'function' || !url) return;
      let u; try { u = new URL(String(url), location.href); } catch (_) { return; }
      if (u.protocol !== 'https:' || !hoteVinted(u.hostname) || u.username || u.password) return;
      const cle = u.hostname + cheminNormalise(u.pathname);
      if (formesVues.has(cle) || formesVues.size >= 60) return;
      formesVues.add(cle);
      Promise.resolve(lireTexte()).then((t) => {
        try {
          if (typeof t !== 'string' || !t || t.length >= 800000 || !/^\s*[[{]/.test(t)) return;
          let j; try { j = JSON.parse(t); } catch (_) { return; }
          const f = [];
          const nom = (k) => (/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k) ? k : '#');
          const type = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
          const marche = (v, pre, prof) => {
            if (f.length >= 60) return;
            if (v && typeof v === 'object' && !Array.isArray(v) && prof < 4) { for (const k of Object.keys(v).slice(0, 30)) marche(v[k], pre ? pre + '.' + nom(k) : nom(k), prof + 1); }
            else if (Array.isArray(v) && v.length && prof < 4) marche(v[0], (pre || '') + '[]', prof + 1);
            else f.push((pre || '(racine)').slice(0, 120) + ':' + type(v));
          };
          marche(j, '', 0);
          const q = {};
          for (const [k, v] of u.searchParams) if (/^[a-z][a-zA-Z0-9_]{0,29}$/.test(k) && Object.keys(q).length < 8) q[k] = /^[a-z][a-z0-9_-]{0,19}$/i.test(v) ? v : '';
          post({ kind: 'formeLecture', h: u.hostname.toLowerCase(), brut: u.pathname.slice(0, 300), q, f, st: status });
        } catch (_) {}
      }).catch(() => {});
    } catch (_) {}
  };
  const sendHarvest = (url, text, method = 'GET', status = null) => {
    noteSeen(url);
    const h = matchHarvest(url);
    if (!h) return;
    if (h.type === 'notifications' && (String(method).toUpperCase() !== 'GET' || (status != null && (status < 200 || status >= 300)))) return;
    if (h.type === 'escrow_orders' && (String(method).toUpperCase() !== 'GET' || (status != null && (status < 200 || status >= 300)))) return;
    // 5.692 (`captetout`) : seulement une LECTURE réussie de la page (GET 2xx) ; un refus n'est jamais une capture.
    if (CAPTE_TOUT.test(h.type) && (String(method).toUpperCase() !== 'GET' || !(Number(status) >= 200 && Number(status) < 300))) return;
    // On limite la taille pour ne pas saturer (les reponses Vinted sont petites).
    if (text && text.length < 800000) post({ kind: 'harvest', type: h.type, id: h.id, url, body: text,method:String(method).toUpperCase(),httpStatus:status });
  };

  // CAPTURE PASSIVE DES REQUETES D'ECRITURE. Toujours de l'OBSERVATION pure : on
  // note la forme des requetes que TU declenches quand tu agis sur Vinted
  // (baisser un prix, repondre a un message...). Ca sert a l'app pour reproduire
  // ensuite exactement la meme action en 1 clic, sans jamais deviner. On exclut
  // le bruit (tracking/metrics) et on ne garde que les vraies actions API.
  const WRITE_METHODS = /^(POST|PUT|PATCH|DELETE)$/i;
  const WRITE_NOISE = /(track|metric|event|impression|visit|telemetr|analytic|log|pageview|consent)/i;
  const contexteCreation = (method,url) => {
    try {const u=new URL(url,location.origin);if(String(method).toUpperCase()!=='POST'||u.pathname!=='/api/v2/conversations'||!/^(?:(?:www|api)\.)?vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(u.hostname))return null;
      const lien=dernierFavoriClique&&Date.now()-dernierFavoriClique.at<=5000?dernierFavoriClique.url:lienContexteFavori(location.href);dernierFavoriClique=null;return lien;
    }catch{return null;}
  };
  const corpsRequestBorne = async request => {
    const lecteur=request.body?.getReader?.();if(!lecteur)return '';
    const blocs=[];let taille=0;
    try{for(;;){const {done,value}=await lecteur.read();if(done)break;taille+=value.byteLength;if(taille>100000){lecteur.cancel().catch(()=>{});return null;}blocs.push(value);}
      const total=new Uint8Array(taille);let pos=0;for(const b of blocs){total.set(b,pos);pos+=b.byteLength;}return new TextDecoder().decode(total);
    }finally{lecteur.releaseLock();}
  };
  const sendWriteReq = (method, url, body, contexteFavori=null) => {
    try {
      if (!WRITE_METHODS.test(method || '')) return;
      if (!/\/api\//.test(url || '')) return;
      if (WRITE_NOISE.test(url)) return;
      let b = body;
      if (b && typeof b !== 'string') {
        if (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) b = b.toString();
        else if (typeof FormData !== 'undefined' && b instanceof FormData) {
          // 1er oct. : la FORME de l'envoi (noms des champs, type et taille des
          // fichiers), jamais le contenu d'un fichier. C'est ce qui manque pour
          // renvoyer une photo lors d'une republication (POST /api/v2/photos).
          // Les valeurs texte courtes sont gardées (type, uuid temporaire) ;
          // les longues sont réduites à leur longueur.
          try {
            const parts = [];
            b.forEach((v, k) => {
              if (typeof File !== 'undefined' && v instanceof File) parts.push(k + '=Fichier(' + (v.type || '?') + ',' + v.size + 'o)');
              else { const t = String(v); parts.push(k + '=' + (t.length <= 40 ? t : '[' + t.length + ' car.]')); }
            });
            b = '[FormData] ' + parts.slice(0, 20).join(' & ');
          } catch (_) { b = '[FormData]'; }
        }
        else { try { b = JSON.stringify(b); } catch (_) { b = String(b); } }
      }
      if (b && b.length > 100000) b = b.slice(0, 100000);
      post({ kind: 'writereq', method: String(method).toUpperCase(), url, body: b || '', ...(contexteFavori?{contexteFavori}:{}) });
    } catch (_) {}
  };

  // ── UNE ANNONCE QUE TU SUPPRIMES SORT DE VRM TOUT DE SUITE (5.165) ──────────
  // Julien, 9 octobre : « je viens de supprimer beaucoup de paires et elles sont
  // encore marquées dans les annonces ». La seule trace était `writereq`, posée
  // AVANT la requête (donc aussi pour une suppression REFUSÉE) et sans statut —
  // et une ligne par compte, écrasée à chaque fois. Le statut, lui, ne partait
  // qu'au vidage du mouchard (5 s, 20 s) : une page qui navigue juste après le
  // 200 le perdait, et il ne portait pas l'identifiant (`{id}`).
  // ⇒ On regarde la RÉPONSE, dans son rappel (avant le code de Vinted qui
  //   navigue), et on ne retient qu'une suppression RÉUSSIE (2xx), sur Vinted,
  //   par son IDENTIFIANT d'annonce (§5) — jamais le corps, jamais un titre.
  //   C'est une LECTURE de ce que la page vient de faire sur SON clic : zéro
  //   requête de plus vers Vinted (§3).
  const RE_SUPPR = /^\/api\/v\d+\/items\/(\d{4,15})\/delete\/?$/;
  const noteSuppression = (method, url, status) => {
    try {
      if (String(method || '').toUpperCase() !== 'POST') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;               // refusée, échouée : rien
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname)) return;
      const m = RE_SUPPR.exec(U.pathname);
      if (!m) return;
      post({ kind: 'suppression', itemId: m[1], status: st, at: new Date().toISOString() });
    } catch (_) {}
  };

  // ── LA PUBLICATION D'UNE ANNONCE (20 octobre, 5.201) ───────────────────────
  // Vinted crée l'annonce par `POST /api/v2/item_upload/items` (vu dans ses
  // chemins captés). On lit l'IDENTIFIANT de l'annonce dans la réponse (2xx
  // seulement) — c'est lui qui relie le numéro affiché à côté du bouton à
  // CETTE annonce (§5). Jamais un titre. Forme inconnue ⇒ on dit seulement
  // les NOMS de clés (rien de lié). (22 oct. : le corps envoyé part à part,
  // en `fiche`, pour sa description — voir `noteModification` juste après.)
  const RE_PUBLIE = /^\/api\/v\d+\/item_upload\/items\/?$/;
  const notePublication = (method, url, status, lireTexte, corps) => {
    try {
      if (String(method || '').toUpperCase() !== 'POST') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !RE_PUBLIE.test(U.pathname)) return;
      Promise.resolve().then(lireTexte).then((t) => {
        let j = null; try { j = JSON.parse(t); } catch (_) {}
        const it = j && (j.item && typeof j.item === 'object' ? j.item : j);
        const id = it && it.id != null ? String(it.id) : '';
        if (/^\d{4,15}$/.test(id)) {
          post({ kind: 'publication', itemId: id, status: st });
          const tc = (typeof corps === 'string' && corps.length <= 100000) ? corps : '';   // 22 oct. : sa fiche, sous l'identifiant que Vinted vient de donner
          if (tc) post({ kind: 'fiche', itemId: id, status: st, via: 'publication', corps: tc });
        }
        else post({ kind: 'publication', itemId: null, status: st, cles: j && typeof j === 'object' ? Object.keys(j).slice(0, 12) : [] });
      }).catch(() => {});
    } catch (_) {}
  };

  // ── SA FICHE, TELLE QU'IL L'ENREGISTRE (22 octobre) ────────────────────────
  // Quand il publie (`POST …/item_upload/items`) ou MODIFIE une annonce
  // (`PUT …/item_upload/items/{id}`), la page envoie SA description et les codes
  // de CETTE annonce (catégorie, marque, couleurs, taille, état). On ne la
  // transmet qu'après un 2xx de Vinted, avec l'identifiant de l'ADRESSE (la
  // modification) ou de la RÉPONSE (la publication) — jamais un titre (§5).
  // Le fond n'en garde que la description et les codes (`noterFicheVinted`).
  // C'est une LECTURE de ce que la page vient de faire sur SON clic : zéro
  // requête de plus vers Vinted (§3).
  const RE_MODIF = /^\/api\/v\d+\/item_upload\/items\/(\d{4,15})\/?$/;
  const corpsTexte = (c) => (typeof c === 'string' && c.length <= 100000) ? c : '';
  const noteModification = (method, url, status, corps) => {
    try {
      if (String(method || '').toUpperCase() !== 'PUT') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname)) return;
      const m = RE_MODIF.exec(U.pathname);
      const t = corpsTexte(corps);
      if (!m || !t) return;
      post({ kind: 'fiche', itemId: m[1], status: st, via: 'modif', corps: t });
    } catch (_) {}
  };

  // ── LE MODE VACANCES, TEL QU'IL LE POSE (10 nov., 5.338) ──────────────────
  // Le geste « vacances » de Vinted n'a jamais été vu (aucune écriture
  // « holiday » dans ses requêtes rangées) : on ne le devine pas. Quand LUI le
  // pose ou le retire sur vinted.fr, la page envoie une écriture dont le corps
  // porte « holiday/vacation » : après un 2xx seulement, on transmet la méthode,
  // le chemin et le corps (4 Ko au plus). Le fond juge s'il se rejoue
  // (`recetteVacances`). Lecture de ce que la page vient de faire : zéro requête
  // de plus vers Vinted (§3).
  const noteVacances = (method, url, status, corps) => {
    try {
      const mt = String(method || '').toUpperCase();
      if (mt !== 'PUT' && mt !== 'POST' && mt !== 'PATCH') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !/^\/api\//.test(U.pathname)) return;
      const t = (typeof corps === 'string' && corps.length <= 4000) ? corps : '';
      if (!t || !/holiday|vacation/i.test(t)) return;
      post({ kind: 'vacances', methode: mt, chemin: U.pathname, corps: t, status: st });
    } catch (_) {}
  };

  // ── SES BROUILLONS (28 octobre) ────────────────────────────────────────────
  // Mesuré dans ses requêtes : un brouillon s'enregistre par
  // `POST /api/v2/item_upload/drafts` (`{draft:{id:null,…}}`) et se met en ligne
  // par `POST …/drafts/{id}/completion` (même corps, `draft.id` posé). On garde le
  // CORPS qu'il vient d'enregistrer (2xx seulement), sous l'identifiant de la
  // RÉPONSE (création) ou de l'ADRESSE (mise à jour `…/drafts/{id}`) : c'est ce
  // qui permet ensuite de le mettre en ligne depuis VRM sans rien deviner.
  // Lecture de ce que la page vient de faire : zéro requête de plus (§3).
  // ── 5.414 (`toutinterface`) LA GRILLE DES TAILLES QUE LA PAGE A DEMANDÉE ─────────────────────────────
  // VRM ne demande plus la grille par requête (`POST item_upload/attributes`) : il la LIT quand la page
  // « Vendre » (la sienne, ou celle que VRM remplit dans l'onglet de travail) la reçoit. Catégorie prise du
  // CORPS envoyé par la page (jamais devinée), 2xx seulement, 200 Ko au plus. Zéro requête de plus (§3).
  const RE_GRILLE = /^\/api\/v\d+\/item_upload\/attributes\/?$/;
  const noteGrille = (method, url, status, lireTexte, corps) => {
    try {
      if (String(method || '').toUpperCase() !== 'POST') return;
      const st = Number(status); if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !RE_GRILLE.test(U.pathname)) return;
      let c = null; try { c = JSON.parse(corpsTexte(corps) || 'null'); } catch (_) { c = null; }
      const a = c && Array.isArray(c.attributes) ? c.attributes.filter((x) => x && x.code === 'category') : [];
      const cat = a.length === 1 && Array.isArray(a[0].value) && a[0].value.length === 1 ? Number(a[0].value[0]) : 0;
      if (!(cat > 0)) return;
      Promise.resolve(lireTexte()).then((tx) => { if (typeof tx === 'string' && tx.length <= 200000) post({ kind: 'grilleTailles', cat, body: tx, status: st }); }).catch(() => {});
    } catch (_) {}
  };
  // <suggestion-page-regle> 2 janv. 2027 (Julien : « Vinted maintenant arrive à trouver la catégorie et le titre tout seul juste à base des
  //    photos ») — CE QUE VINTED PROPOSE, LU DANS LA RÉPONSE QUE LA PAGE REÇOIT. L'adresse n'est connue de personne (aucune source publique) :
  //    elle n'est ni écrite ici ni devinée. Une réponse ne compte que si : la page est celle de la vente ; une photo vient d'y être acceptée
  //    par Vinted ; la demande de la page CITE cette photo (son identifiant, sa session d'envoi ou son adresse) ; elle ne porte pas déjà
  //    une catégorie ; et la réponse en propose une (le fond la juge contre la liste réelle). Zéro requête de plus.
  const RE_PAGE_VENTE = /^\/items\/(?:new|\d{4,15}\/edit)\/?$/;
  const SUGG_JAMAIS = /\/item_upload\/(?:items|drafts|attributes|catalogs|colors)(?:\/|$)|\/(?:track|event|metric|log)s?(?:\/|$)/i;
  const photosVente = new Map();   // ce qui désigne une photo acceptée (identifiant, session, adresse) → ses identifiants
  const texteSugg = (b) => {
    try {
      if (typeof b === 'string') return b.slice(0, 200000);
      if (b && typeof b.forEach === 'function') { const t = []; b.forEach((v, k) => { if (typeof v === 'string') t.push(k + '=' + v); }); return t.join('&').slice(0, 200000); }
    } catch (_) {}
    return '';
  };
  // Ce qu'un objet JSON propose : catégories (identifiants), couples identifiant + libellé, titre, marque — chacun avec son chemin de clés.
  const proposeSugg = (racine) => {
    const o = { cats: [], couples: [], titre: '', titreC: '', titreSur: false, marque: null };
    const id = (v) => (/^[1-9]\d{0,8}$/.test(String(v)) ? String(v) : '');
    const marche = (v, ch, prof) => {
      if (prof > 7 || !v || typeof v !== 'object') return;
      if (Array.isArray(v)) { for (const x of v.slice(0, 20)) marche(x, ch + '[]', prof + 1); return; }
      const sousCat = /(?:catalog|categor)[a-z_]*(?:\[\])?$/i.test(ch), sousMarque = /brand[a-z_]*(?:\[\])?$/i.test(ch);
      const lib = typeof v.title === 'string' ? v.title : typeof v.name === 'string' ? v.name : '';
      if (sousCat && id(v.id)) o.cats.push({ id: id(v.id), c: ch + '.id' });
      else if (sousMarque && id(v.id) && lib && !o.marque) o.marque = { id: id(v.id), nom: lib.slice(0, 80) };
      else if (id(v.id) && lib) o.couples.push({ id: id(v.id), t: lib.slice(0, 120), c: ch + '.id' });
      for (const k of Object.keys(v).slice(0, 60)) {
        const x = v[k], c = ch ? ch + '.' + k : k;
        if (/^(?:suggested_|predicted_)?(?:catalog|category)_?ids?$/i.test(k)) for (const y of (Array.isArray(x) ? x : [x]).slice(0, 10)) if (id(y)) o.cats.push({ id: id(y), c });
        const dit = /^(?:suggested|predicted|generated|proposed)_?title$/i.test(k);
        if (typeof x === 'string' && x.trim() && !o.titreSur && (dit || (k === 'title' && !o.titre && !id(v.id) && !/(?:catalog|categor|brand|size|color|status|condition|material)/i.test(ch)))) { o.titre = x.trim().slice(0, 100); o.titreC = c; o.titreSur = dit; }
        if (x && typeof x === 'object') marche(x, c, prof + 1);
      }
    };
    marche(racine, '', 0);
    o.cats = o.cats.slice(0, 10); o.couples = o.couples.slice(0, 10);
    return o;
  };
  const noteSuggestion = (method, url, status, lireTexte, corps) => {
    try {
      if (!(Number(status) >= 200 && Number(status) < 300) || !RE_PAGE_VENTE.test(location.pathname)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      // Le site lui-même, ou l'hôte d'API du même domaine (`adresseReference` le ramène à api.vinted.*).
      if (U.protocol !== 'https:' || (U.hostname !== location.hostname && U.hostname !== location.hostname.replace(/^www\./, 'api.'))) return;
      const m = String(method || 'GET').toUpperCase(), envoi = texteSugg(corps);
      if (m === 'POST' && /^\/api\/v\d+\/photos\/?$/.test(U.pathname)) {
        // La copie du corps est prise TOUT DE SUITE : la page lit le sien juste après (une copie tardive échoue).
        Promise.resolve(lireTexte()).then((t) => {
          let j = null; try { j = JSON.parse(t); } catch (_) { return; }
          const p = j && j.photo && typeof j.photo === 'object' ? j.photo : j, n = p && p.id != null ? String(p.id) : '';
          if (!/^\d{1,19}$/.test(n)) return;
          const session = (/(?:^|&)photo\[temp_uuid\]=([\w-]{8,64})/.exec(envoi) || [])[1] || (typeof p.temp_uuid === 'string' && /^[\w-]{8,64}$/.test(p.temp_uuid) ? p.temp_uuid : '');
          for (const cle of [n, session, ...['url', 'full_size_url'].map((k) => (/^https:\/\//.test(String(p[k] || '')) ? String(p[k]) : ''))]) if (cle) photosVente.set(cle, [...new Set([...(photosVente.get(cle) || []), n])].slice(-30));
          while (photosVente.size > 120) photosVente.delete(photosVente.keys().next().value);
        }).catch(() => {});
        return;
      }
      if (!photosVente.size || (m !== 'GET' && m !== 'POST') || SUGG_JAMAIS.test(U.pathname)) return;
      let adresse = U.pathname + U.search; try { adresse = decodeURIComponent(adresse); } catch (_) {}
      const dit = adresse + '\n' + envoi, cites = new Set(); let ch = U.pathname;
      for (const [cle, ids] of photosVente) { const ok = /^\d+$/.test(cle) ? new RegExp('(?:^|\\D)' + cle + '(?:\\D|$)').test(dit) : dit.includes(cle); if (ok) { for (const i of ids) cites.add(i); ch = ch.split(cle).join('{photo}'); } }
      if (!cites.size) return;
      let demande = null; try { demande = JSON.parse(envoi); } catch (_) { demande = null; }
      if (/[?&](?:catalog|category)_?ids?=\d/i.test(U.search) || (demande && proposeSugg(demande).cats.length)) return;   // la page a déjà une catégorie : la réponse la répète
      Promise.resolve(lireTexte()).then((t) => {
        if (typeof t !== 'string' || !t || t.length > 500000) return;
        let j = null; try { j = JSON.parse(t); } catch (_) { return; }
        const p = proposeSugg(j);
        if (!p.cats.length && !p.couples.length && !p.titre) return;
        post({ kind: 'suggestionVinted', photos: [...cites].slice(0, 30), ...p, st: Number(status),
          forme: { m, h: U.hostname, p: obsChemin(ch), q: [...U.searchParams.keys()].slice(0, 10).map(obsCle), corps: obsCorps(corps) } });
      }).catch(() => {});
    } catch (_) {}
  };
  // </suggestion-page-regle>
  const RE_BROUILLON = /^\/api\/v\d+\/item_upload\/drafts(?:\/(\d{4,15}))?\/?$/;
  // (29 oct., « elle n'a pas capté que j'avais fait passer un brouillon en ligne
  // à la main ») La mise en ligne d'un brouillon sur Vinted : `POST …/drafts/{id}/
  // completion` (vu dans ses requêtes). 2xx ⇒ ce brouillon est EN LIGNE.
  const RE_BROUILLON_FIN = /^\/api\/v\d+\/item_upload\/drafts\/(\d{4,15})\/completion\/?$/;
  const noteBrouillon = (method, url, status, lireTexte, corps) => {
    try {
      const mt = String(method || '').toUpperCase();
      if (mt !== 'POST' && mt !== 'PUT') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname)) return;
      const fin = RE_BROUILLON_FIN.exec(U.pathname);
      if (fin) { if (mt === 'POST') post({ kind: 'brouillonPublie', draftId: fin[1], status: st }); return; }
      const m = RE_BROUILLON.exec(U.pathname);
      const t = corpsTexte(corps);
      if (!m || !t) return;
      if (m[1]) { post({ kind: 'brouillon', draftId: m[1], status: st, corps: t }); return; }
      Promise.resolve().then(lireTexte).then((tx) => {
        let j = null; try { j = JSON.parse(tx); } catch (_) {}
        const d = j && ((j.draft && typeof j.draft === 'object') ? j.draft : (j.item && typeof j.item === 'object') ? j.item : j);
        const id = d && d.id != null ? String(d.id) : '';
        if (/^\d{4,15}$/.test(id)) post({ kind: 'brouillon', draftId: id, status: st, corps: t });
        else post({ kind: 'brouillon', draftId: null, status: st, cles: j && typeof j === 'object' ? Object.keys(j).slice(0, 12) : [] });
      }).catch(() => {});
    } catch (_) {}
  };

// <suivi-regle> — LA MÊME RÈGLE DANS inject.js ET background.js (§11), texte pour
// texte ; comparées par scripts/audit-suivi-vinted.cjs (23 octobre, 5.214).
// Le suivi que VINTED montre de SES commandes d'achat (le bouton « Suivre le
// colis » : `/transactions/{id}/shipment/journey_summary`, et la page d'une
// commande : `/escrow_orders/{id}/shipment`). Leur FORME n'a jamais été vue :
//  · `formeSuivi` — les NOMS de clés et les TYPES, jamais une valeur (une clé qui
//    ressemble à une donnée — e-mail, nombre de 3 chiffres ou plus, longue suite
//    hexadécimale, espace — devient `{k}`) ;
//  · `allegerSuivi` — une LISTE BLANCHE de noms de clés : statut, titre /
//    libellé / message, dates, transporteur, n° de suivi, nom du point relais.
//    Tout le reste (noms, adresses, e-mails, téléphones, codes de retrait, QR)
//    est RETIRÉ ; et un texte gardé qui CITE une valeur retirée (le nom du
//    destinataire, sa rue, le code) la perd aussi (`…`), comme une adresse
//    e-mail, un téléphone, « code 482913 », « 12 rue … », « 35000 Rennes » ;
//  · `contratSuivi` — ce qu'on en range (le CONTRAT de `harvest_{uid}_suivi_{tx}`) :
//    les étapes (30 au plus, la plus RÉCENTE en premier), la dernière DATÉE,
//    le transporteur et le n° de suivi s'ils y sont. Aucune étape reconnue ⇒
//    `null` : la forme est gardée, le contenu ne l'est pas (« pas su »). Une
//    étape sans date lisible n'est jamais « la dernière » (mieux vaut un blanc
//    qu'un faux) : sans date, rien ne sonne.
const SUIVI_TEXTES = ['title', 'status_title', 'state_title', 'event_title', 'label', 'libelle', 'status_label', 'state_label', 'event_label', 'headline', 'message', 'status_message', 'description', 'event_description', 'status_text', 'text', 'summary', 'subtitle'];
const SUIVI_CODES = ['status_code', 'event_code', 'state_code', 'event_type', 'status', 'state', 'statut', 'etat', 'step', 'step_type', 'event_status', 'current_status', 'shipment_status', 'tracking_status'];
const SUIVI_DATE = /(?:^|_)(?:date|time|datetime|timestamp|at|ts|heure|happened|occurred)(?:_|$)/i;
const SUIVI_LIMITE = /(?:^|_)(?:deadline|until|expires?|expiry|limit|limite|estimated|estimation|expected|eta|planned|promised|scheduled|prevue?|prevision(?:nelle)?)(?:_|$)/i;
// Une étape n'a eu lieu que si sa date est passée (quelques minutes d'horloge
// décalée tolérées) : une étape datée dans le FUTUR — une livraison estimée —
// n'est jamais « la dernière » et ne sonne jamais (revue du 24 octobre).
const SUIVI_FUTUR_MS = 10 * 60000;
// Un code ou un statut MACHINE (« at_pickup », « 4 », « in_transit ») : sans
// espace. Une valeur d'état qui n'en a pas la forme (« Code de retrait :
// 482913 ») est un TEXTE, et un texte se lave (revue du 24 octobre).
const SUIVI_CODE_MACHINE = /^[A-Za-z0-9_.:-]{1,40}$/;
const SUIVI_NUMERO = /^(?:tracking_code|tracking_number|tracking_no|tracking_id|parcel_number|parcel_tracking_number|shipment_tracking_code|numero_suivi|numero_de_suivi)$/i;
const SUIVI_TRANSP = /^(?:carrier|carrier_name|carrier_title|carrier_code|transporteur|courier|courier_name|shipping_provider|provider_name|delivery_company|shipping_company)$/i;
const SUIVI_PARENT_TRANSP = /(?:carrier|courier|transporteur|shipping_provider|provider)/i;
const SUIVI_PARENT_RELAIS = /(?:pickup|relay|relais|drop_?off|pudo|locker|parcel_?shop|service_?point)/i;
const SUIVI_PARENT_NUMERO = /^(?:tracking|suivi|parcel_tracking)$/i;
// Un parent qui désigne une PERSONNE (le contact du point relais, le
// destinataire, l'expéditeur) : son `name` n'est ni un transporteur ni un point
// relais, il reste dehors (revue du 24 octobre : « pickup_contact.name »).
const SUIVI_PARENT_PERSONNE = /(?:contact|person|recipient|destinataire|owner|user|customer|client|buyer|seller|sender|expediteur|receiver|holder|member|membre)/i;
const SUIVI_PERSO = /(?:^|_)(?:name|first_?name|last_?name|full_?name|surname|username|login|nickname|email|e_?mail|phone|phone_?number|telephone|tel|mobile|address|adresse|street|street_?name|line\d?|address_?line\d?|house_?number|city|ville|town|postal_?code|post_?code|zip|zip_?code|code|pickup_?code|collection_?code|pin|qr|qr_?code|barcode|password|token|iban)(?:_|$)/i;
const SUIVI_PAS_PERSO = /(?:country|currency|locale|language|lang|type|status|state)/i;
const SUIVI_TYPES = ['string', 'number', 'boolean', 'null', 'object', 'array'];
function suiviCleSure(k) {
  const s = String(k == null ? '' : k);
  return !!s && s.length <= 40 && !/@|\d{3,}|[0-9a-f]{16,}|\s/i.test(s);
}
function suiviDateIso(v, futurMs) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  let ms = NaN;
  if (typeof v === 'number') ms = v < 1e12 ? v * 1000 : v;
  else {
    const s = String(v).trim();
    if (/^\d{9,13}$/.test(s)) { const n = Number(s); ms = n < 1e12 ? n * 1000 : n; }
    else if (/^\d{4}-\d{2}-\d{2}/.test(s)) ms = Date.parse(s);
  }
  if (!Number.isFinite(ms) || ms < Date.UTC(2020, 0, 1) || ms > Date.now() + (futurMs == null ? 60 * 86400000 : futurMs)) return null;
  return new Date(ms).toISOString();
}
function suiviNumero(v) {
  const s = String(v == null ? '' : v).replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z0-9]{6,40}$/.test(s) && /\d/.test(s) ? s : null;
}
function nettoyerTexteSuivi(s, interdits) {
  let t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]+/g, ' ');
  for (const x of interdits || []) {
    const e = String(x).trim();
    if (e.length < 3) continue;
    t = t.replace(new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '…');
  }
  t = t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '…')
    .replace(/(?:\+\d{2}\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/g, '…')
    .replace(/\b\d{1,4}\s*(?:bis|ter)?\s*,?\s*(?:rue|avenue|av\.?|bd|boulevard|chemin|place|all[ée]e|impasse|route|quai|cours|square|r[ée]sidence|lotissement|lieu[- ]dit)\b[^,.;\n]*/gi, '…')
    .replace(/\b\d{5}\s+[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'’-]+(?:[ -][A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'’-]+)*/g, '…')
    .replace(/((?:\b[Cc]ode|\bCODE|\bPIN|\b[Pp]in)(?:\s+(?:de\s+retrait|retrait|PIN|d['’]acc[èe]s))?\s*(?:[:：=]|est(?:\s+(?:le|la))?|is)?\s*)([A-Za-z0-9-]{4,})/g, (m, a, b) => (/\d/.test(b) ? a + '…' : m))
    .replace(/\b(remis(?:e|es)?\s+[àa]|d[ée]pos[ée](?:e|es|s)?\s+par|livr[ée](?:e|es|s)?\s+[àa])(?![a-zà-ÿ])\s*:?\s*(?:(?!\s(?:au|aux|en|dans|chez|depuis|via)\b)[^,.;\n…])+/gi, '$1 …');
  t = t.replace(/\s*(?:…\s*)+/g, ' … ').replace(/\s+/g, ' ').trim();
  return /^[…\s.,;:!?-]*$/.test(t) ? '' : t.slice(0, 200);
}
// Une feuille gardée : `{ sorte, v }`, ou `null` (retirée).
function suiviFeuille(cle, parent, v) {
  const k = String(cle).toLowerCase(), p = String(parent || '');
  if (!(typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) return null;
  if (SUIVI_PARENT_TRANSP.test(p) && !SUIVI_PARENT_PERSONNE.test(p) && /^(?:name|title|label|code)$/.test(k) && typeof v === 'string') return { sorte: 'texte', v };
  if (SUIVI_PARENT_RELAIS.test(p) && !SUIVI_PARENT_PERSONNE.test(p) && /^(?:name|title|label)$/.test(k) && typeof v === 'string') return { sorte: 'texte', v };
  if (SUIVI_PARENT_NUMERO.test(p) && /^(?:code|number|numero|id)$/.test(k)) { const n = suiviNumero(v); return n ? { sorte: 'numero', v: n } : null; }
  if (SUIVI_NUMERO.test(k)) { const n = suiviNumero(v); return n ? { sorte: 'numero', v: n } : null; }
  if (SUIVI_TRANSP.test(k)) return typeof v === 'string' ? { sorte: 'texte', v } : null;
  if (SUIVI_TEXTES.includes(k)) return typeof v === 'string' ? { sorte: 'texte', v } : null;
  if (SUIVI_CODES.includes(k)) {
    if (typeof v === 'string' && !SUIVI_CODE_MACHINE.test(v.trim())) return { sorte: 'texte', v };
    return { sorte: 'code', v };
  }
  if (SUIVI_DATE.test(k) || SUIVI_LIMITE.test(k)) { const d = suiviDateIso(v); return d ? { sorte: 'date', v: d } : null; }
  return null;
}
function allegerSuivi(racine) {
  const interdits = new Set(), aLaver = [];
  const marche = (v, parent, prof) => {
    if (prof > 8 || v == null) return undefined;
    if (Array.isArray(v)) {
      const out = [];
      for (const x of v.slice(0, 40)) { const r = marche(x, parent, prof + 1); if (r !== undefined) out.push(r); }
      return out.length ? out : undefined;
    }
    if (typeof v !== 'object') return undefined;
    const out = {};
    for (const k of Object.keys(v).slice(0, 80)) {
      const x = v[k];
      if (x && typeof x === 'object') {
        if (!suiviCleSure(k)) continue;
        const r = marche(x, k, prof + 1);
        if (r !== undefined) out[k] = r;
        continue;
      }
      const g = suiviCleSure(k) ? suiviFeuille(k, parent, x) : null;
      if (g) { out[k] = g.v; if (g.sorte === 'texte') aLaver.push([out, k]); continue; }
      if (typeof x === 'string' || typeof x === 'number') {
        const s = String(x).trim();
        if (s.length >= 3 && ((SUIVI_PERSO.test(k) && !SUIVI_PAS_PERSO.test(k)) || /[\w.+-]+@[\w-]+\.[\w-]+/.test(s))) interdits.add(s.slice(0, 200));
      }
    }
    return Object.keys(out).length ? out : undefined;
  };
  const garde = marche(racine, '', 0) || {};
  const liste = [...interdits].sort((a, b) => b.length - a.length);
  for (const [o, k] of aLaver) {
    const t = nettoyerTexteSuivi(o[k], liste);
    if (t) o[k] = t; else delete o[k];
  }
  return garde;
}
function formeSuivi(racine) {
  const out = {};
  let n = 0;
  const poser = (c, t) => {
    if (out[c] === undefined) { if (n < 200) { out[c] = t; n++; } return; }
    if (!out[c].split('|').includes(t)) out[c] = (out[c] + '|' + t).slice(0, 60);
  };
  const marche = (v, chemin, prof) => {
    if (prof > 8) return;
    if (Array.isArray(v)) {
      if (!v.length) { poser(chemin || '(racine)', 'array'); return; }
      for (const x of v.slice(0, 5)) marche(x, chemin + '[]', prof + 1);
      return;
    }
    if (v && typeof v === 'object') {
      const cles = Object.keys(v);
      if (!cles.length) { poser(chemin || '(racine)', 'object'); return; }
      for (const k of cles.slice(0, 80)) marche(v[k], (chemin ? chemin + '.' : '') + (suiviCleSure(k) ? k : '{k}'), prof + 1);
      return;
    }
    poser(chemin || '(racine)', v === null ? 'null' : typeof v);
  };
  marche(racine, '', 0);
  return out;
}
// La forme reçue d'une page (ou d'un message forgé) : seulement des chemins de
// noms de clés sûrs et des types connus — jamais une valeur.
function nettoyerFormeSuivi(f) {
  const out = {};
  if (!f || typeof f !== 'object' || Array.isArray(f)) return out;
  let n = 0;
  for (const c of Object.keys(f)) {
    if (n >= 200) break;
    const t = String(f[c] == null ? '' : f[c]);
    if (!/^[A-Za-z0-9_.[\]{}()-]{1,160}$/.test(c) || /\d{3,}|@/.test(c)) continue;
    if (!t || !t.split('|').every((x) => SUIVI_TYPES.includes(x))) continue;
    out[c] = t.slice(0, 60); n++;
  }
  return out;
}
function suiviVal(o, cle) {
  for (const k of Object.keys(o)) if (k.toLowerCase() === cle) return o[k];
  return undefined;
}
function suiviEtape(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  let t = '';
  for (const k of SUIVI_TEXTES) { const x = suiviVal(o, k); if (typeof x === 'string' && x.trim()) { t = x.trim(); break; } }
  if (!t) return null;
  let at = null, futur = false;
  for (const k of Object.keys(o)) {
    if (!SUIVI_DATE.test(k) || SUIVI_LIMITE.test(k)) continue;
    const d = suiviDateIso(o[k], SUIVI_FUTUR_MS);
    if (d) { at = d; break; }
    if (suiviDateIso(o[k])) futur = true;
  }
  // Datée seulement dans l'avenir : une prévision, pas une étape.
  if (!at && futur) return null;
  let code = null;
  for (const k of SUIVI_CODES) {
    const x = suiviVal(o, k);
    if ((typeof x === 'string' && SUIVI_CODE_MACHINE.test(x.trim()) && x !== t) || typeof x === 'number') { code = String(x).trim(); break; }
  }
  return { t: t.slice(0, 200), at, code };
}
function contratSuivi(a) {
  if (!a || typeof a !== 'object') return null;
  const groupes = [], seuls = [];
  const dansGroupe = new Set();
  const marche = (v, prof) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      const g = [];
      for (const x of v) { const e = suiviEtape(x); if (e) { g.push(e); dansGroupe.add(x); } }
      if (g.length) groupes.push(g);
      for (const x of v) marche(x, prof + 1);
      return;
    }
    for (const k of Object.keys(v)) marche(v[k], prof + 1);
  };
  marche(a, 0);
  const objets = (v, prof) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) objets(x, prof + 1); return; }
    if (!dansGroupe.has(v)) { const e = suiviEtape(v); if (e && e.at) seuls.push(e); }
    for (const k of Object.keys(v)) objets(v[k], prof + 1);
  };
  objets(a, 0);
  if (seuls.length) groupes.push(seuls);
  const score = (g) => g.filter((e) => e.at).length * 100 + g.length;
  let meilleur = null;
  for (const g of groupes) if (!meilleur || score(g) > score(meilleur)) meilleur = g;
  if (!meilleur || !meilleur.length) return null;
  const vues = new Set(), etapes = [];
  for (const e of meilleur) { const c = `${e.at || ''}|${e.t}|${e.code || ''}`; if (!vues.has(c)) { vues.add(c); etapes.push(e); } }
  const datees = etapes.filter((e) => e.at).sort((x, y) => Date.parse(y.at) - Date.parse(x.at));
  const sansDate = etapes.filter((e) => !e.at);
  const toutes = datees.concat(sansDate).slice(0, 30);
  let transporteur = null, suivi = null;
  const cherche = (v, parent, prof) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) cherche(x, parent, prof + 1); return; }
    for (const k of Object.keys(v)) {
      const x = v[k], kl = k.toLowerCase();
      if (x && typeof x === 'object') { cherche(x, k, prof + 1); continue; }
      if (!transporteur && typeof x === 'string' && x.trim() && !/^\d+$/.test(x.trim())
          && ((SUIVI_PARENT_TRANSP.test(String(parent || '')) && !SUIVI_PARENT_PERSONNE.test(String(parent || '')) && /^(?:name|title|label)$/.test(kl)) || /^(?:carrier|carrier_name|carrier_title|transporteur|courier|courier_name|shipping_provider|provider_name|delivery_company|shipping_company)$/.test(kl))) transporteur = x.trim().slice(0, 80);
      if (!suivi && (SUIVI_NUMERO.test(kl) || (SUIVI_PARENT_NUMERO.test(String(parent || '')) && /^(?:code|number|numero|id)$/.test(kl)))) suivi = suiviNumero(x);
    }
  };
  cherche(a, '', 0);
  // (29 oct.) LE TRANSPORTEUR COURANT. Le suivi d'un achat (`journey_summary`)
  // nomme ses transporteurs par un CODE (`current_carrier.code`, `carriers[].code`,
  // `is_current`) et jamais par un nom : `transporteur` restait `null` sur ses
  // 7 suivis rangés (mesuré), et un n° Vinted Go sans e-mail n'était jamais lu
  // chez le transporteur. On prend `current_carrier`, sinon l'UNIQUE entrée de
  // `carriers[]` marquée `is_current: true` (deux ⇒ aucune : pas deviné), et SON
  // n° (`tracking_code`) avec lui — un trajet à deux transporteurs ne mêle
  // jamais le code de l'un au n° de l'autre. Le code n'est gardé que s'il a la
  // forme d'un code machine (lettre d'abord, sans espace) ; s'il n'y a pas de n°
  // dans cet objet, on garde le n° trouvé ailleurs et on ne nomme personne.
  const courant = (v, prof) => {
    if (prof > 8 || !v || typeof v !== 'object' || Array.isArray(v)) return null;
    for (const k of Object.keys(v)) {
      const x = v[k];
      if (/^current_carrier$/i.test(k) && x && typeof x === 'object' && !Array.isArray(x)) return x;
      if (/^carriers$/i.test(k) && Array.isArray(x)) {
        const c = x.filter((e) => e && typeof e === 'object' && !Array.isArray(e) && e.is_current === true);
        if (c.length === 1) return c[0];
      }
    }
    for (const k of Object.keys(v)) {
      const x = v[k];
      if (Array.isArray(x)) { for (const y of x) { const r = courant(y, prof + 1); if (r) return r; } continue; }
      const r = courant(x, prof + 1); if (r) return r;
    }
    return null;
  };
  const cc = courant(a, 0);
  if (cc) {
    let nom = null;
    for (const k of ['name', 'title', 'label']) { const x = cc[k]; if (typeof x === 'string' && x.trim() && !/^\d+$/.test(x.trim())) { nom = x.trim().slice(0, 80); break; } }
    const code = typeof cc.code === 'string' && /^[A-Za-z][A-Za-z0-9_.:-]{1,39}$/.test(cc.code.trim()) ? cc.code.trim() : null;
    const n = suiviNumero(cc.tracking_code != null ? cc.tracking_code : cc.tracking_number);
    if ((nom || code) && n) { transporteur = nom || code; suivi = n; }
  }
  return { etapes: toutes, dernier: datees.length ? datees[0] : null, transporteur, suivi };
}
// (31 oct., 5.295) LE POINT RELAIS OÙ LE COLIS VA ARRIVER, ET SON ARRIVÉE
// ESTIMÉE. Julien : « l'extension peut essayer de capter le nom des points
// relais où les colis vont arriver, pour prévoir ». Lus sur la réponse BRUTE du
// suivi (la page l'a déjà reçue ; le fond la relit pour SES achats), jamais sur
// un texte libre :
//  · `relaisDestination` — UN objet sous une clé qui dit le point de RETRAIT
//    (pickup, relay, relais, pudo, locker, parcel_shop, service_point…), jamais
//    le point de DÉPÔT du vendeur (drop_off, depot, origin, sender, seller) ni
//    une PERSONNE (contact, recipient, destinataire…). Son nom (name/title/
//    label) est exigé ; l'adresse (une rue, un code postal à 5 chiffres, une
//    ville) n'est gardée que sous CET objet — c'est l'adresse d'un commerce,
//    pas celle d'une personne. Deux points de retrait différents ⇒ `null`
//    (pas su : on ne choisit pas). Un texte qui porte un e-mail ou un
//    téléphone n'est pas une adresse.
//  · `arriveeEstimeeSuivi` — une date sous une clé qui dit l'ESTIMATION
//    (estimated, expected, eta, planned, promised, prevue…) d'une livraison ou
//    d'une arrivée. Deux dates différentes ⇒ `null`. Ce n'est qu'une
//    estimation de Vinted ou du transporteur : l'app l'écrit « estimée ».
// ⚠️ La forme réelle de `journey_summary` n'a jamais été vue ici (la base de
//    Julien la garde dans `panel_formes_suivi`) : rien de ce bloc ne devine —
//    une réponse sans ces clés rend `null`, et l'app dit « pas encore su ».
const SUIVI_PARENT_DESTINATION = /(?:pickup|relay|relais|pudo|locker|parcel_?shop|service_?point|point_?(?:de_?)?retrait|collection_?point|delivery_?point)/i;
const SUIVI_PARENT_DEPOT = /(?:drop_?off|depot|origin|sender|seller|expediteur|shipper|return)/i;
const SUIVI_ESTIMEE = /(?:^|_)(?:estimated|expected|eta|planned|promised|prevue?|prevision(?:nelle)?)(?:_|$)/i;
const suiviSnake = (k) => String(k == null ? '' : k).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
function suiviTexteLieu(v, max) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  const s = String(v).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || s.length > (max || 120) || /@|(?:\+\d{2}\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/.test(s)) return '';
  return s;
}
function suiviLieuDe(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const val = (re) => { for (const k of Object.keys(o)) if (re.test(suiviSnake(k))) { const t = suiviTexteLieu(o[k]); if (t) return t; } return ''; };
  let nom = '';
  for (const k of ['name', 'title', 'label', 'shop_name', 'point_name', 'business_name']) { const t = suiviTexteLieu(suiviVal(o, k), 80); if (t && !/^\d+$/.test(t)) { nom = t; break; } }
  if (!nom) return null;
  let rue = val(/^(?:address_?line_?1|line_?1|street|street_?address|address1|rue)$/);
  let cp = val(/^(?:postal_?code|post_?code|zip|zip_?code|code_?postal|postcode)$/).replace(/\s+/g, '');
  let ville = val(/^(?:city|town|ville|locality|municipality)$/);
  const adr = suiviVal(o, 'address');
  if (adr && typeof adr === 'object' && !Array.isArray(adr)) {
    const d = suiviLieuDe(Object.assign({}, adr, { name: nom }));
    if (d) { rue = rue || d.rue; cp = cp || d.cp; ville = ville || d.ville; }
  } else if (typeof adr === 'string') {
    const t = suiviTexteLieu(adr, 160).replace(/[,\s]+(?:France|FR)$/i, '');
    const m = /^(.*?)[,\s]+(\d{5})[,\s]+([A-Za-zÀ-ÿ'’ -]{2,40})$/.exec(t);   // 5.645 : « LE PORTAIL, 35350, SAINT MELOIR » (virgule après le code postal)
    if (m) { rue = rue || m[1].replace(/[,\s]+$/, ''); cp = cp || m[2]; ville = ville || m[3].trim(); }
    else if (t && !rue) rue = t;
  }
  if (!/^\d{5}$/.test(cp)) cp = '';
  if (rue && !/^\d{1,4}\s*(?:bis|ter)?[\s,]+\S/i.test(rue) && !/\b(?:rue|avenue|av\.?|bd|boulevard|chemin|place|all[ée]e|impasse|route|quai|cours|zone|centre|za|zi)\b/i.test(rue)) rue = '';
  // (19 déc., 5.714 `achatsdest`) Julien : « ça capte le point relais et le numéro suivi, avec toutes les informations ».
  //    Sous CET objet de point (jamais ailleurs) : son IDENTIFIANT chez le transporteur, ses HORAIRES s'ils sont donnés,
  //    et sa SORTE (consigne / relais) dite par une clé ou par son nom — jamais un nombre de Vinted interprété.
  const pointId = suiviIdPoint(o);
  const horaires = suiviHoraires(o);
  const sorte = suiviSorte(o, nom);
  const l = { nom: nom.slice(0, 80), rue: rue.slice(0, 100), cp, ville: ville.slice(0, 60) };
  if (pointId) l.pointId = pointId;
  if (horaires) l.horaires = horaires;
  if (sorte) l.sorte = sorte;
  return l;
}
// L'identifiant du point chez le transporteur (lettres, chiffres, tiret ; 2 à 40) : une clé qui le DIT (`point_id`,
// `pickup_point_id`, `external_id`, `id`…), jamais un `code` (sous un point, ce peut être le CODE DE RETRAIT), ni un texte libre, ni une personne.
function suiviIdPoint(o) {
  for (const k of ['point_id', 'pickup_point_id', 'external_id', 'carrier_point_id', 'shop_id', 'id']) {
    const v = suiviVal(o, k);
    if ((typeof v === 'string' || typeof v === 'number') && /^[A-Za-z0-9_-]{2,40}$/.test(String(v).trim())) return String(v).trim();
  }
  return '';
}
// Les horaires du point : un texte, ou une liste de jours (`day`, `opens`/`from`, `closes`/`to`, ou un texte par jour) —
// mis bout à bout (« lun 09:00–19:00 · mar … »), 300 caractères au plus ; ni e-mail ni téléphone.
function suiviHoraires(o) {
  let src = null;
  for (const k of Object.keys(o).slice(0, 80)) if (/^(?:opening_?hours|business_?hours|hours|horaires|schedule|opening_?times|timetable)$/.test(suiviSnake(k))) { src = o[k]; break; }
  if (src == null) return '';
  if (typeof src === 'string') return suiviTexteLieu(src, 300);
  const parts = [];
  const jour = (x) => {
    if (typeof x === 'string') { const t = suiviTexteLieu(x, 80); if (t) parts.push(t); return; }
    if (!x || typeof x !== 'object' || Array.isArray(x)) return;
    const d = suiviTexteLieu(x.day != null ? x.day : (x.weekday != null ? x.weekday : (x.label != null ? x.label : x.name)), 20);
    const plages = [];
    const plage = (a, b) => { const ta = suiviTexteLieu(a, 8), tb = suiviTexteLieu(b, 8); if (/^\d{1,2}[:h.]\d{2}$/.test(ta) && /^\d{1,2}[:h.]\d{2}$/.test(tb)) plages.push(ta + '–' + tb); };
    plage(x.opens != null ? x.opens : (x.from != null ? x.from : x.open), x.closes != null ? x.closes : (x.to != null ? x.to : x.close));
    for (const h of (Array.isArray(x.hours) ? x.hours : Array.isArray(x.slots) ? x.slots : []).slice(0, 4)) if (h && typeof h === 'object') plage(h.opens != null ? h.opens : (h.from != null ? h.from : h.open), h.closes != null ? h.closes : (h.to != null ? h.to : h.close)); else if (typeof h === 'string') { const t = suiviTexteLieu(h, 20); if (t) plages.push(t); }
    if (d && plages.length) parts.push(d + ' ' + plages.join(', '));
    else if (d && (x.closed === true || x.is_closed === true)) parts.push(d + ' fermé');
  };
  if (Array.isArray(src)) for (const x of src.slice(0, 14)) jour(x);
  else if (typeof src === 'object') for (const k of Object.keys(src).slice(0, 14)) { const v = src[k]; if (typeof v === 'string') { const t = suiviTexteLieu(v, 60); const dk = suiviTexteLieu(k, 20); if (t && dk) parts.push(dk + ' ' + t); } else if (v && typeof v === 'object') jour(Array.isArray(v) ? { day: k, hours: v } : { day: k, ...v }); }
  return suiviTexteLieu(parts.join(' · '), 300);
}
// La sorte du point : « consigne » quand une clé de CE point la dit (`type`, `point_type`, `kind`, `category` en texte
// « locker », « consigne », « casier » ; `is_locker` vrai) ou que son nom la porte (« Consigne Vinted Go », « Locker ») ;
// « relais » quand une de ces clés dit un commerce (shop, relay, store, pudo) ; sinon '' (pas su — jamais deviné).
function suiviSorte(o, nom) {
  if (o.is_locker === true || o.locker === true) return 'consigne';
  for (const k of ['type', 'point_type', 'kind', 'category', 'pickup_type_name']) {
    const v = suiviVal(o, k);
    if (typeof v !== 'string') continue;
    if (/locker|consigne|casier|automat|parcel_?machine|apm/i.test(v)) return 'consigne';
    if (/shop|relay|relais|store|pudo|commerce|point/i.test(v)) return 'relais';
  }
  if (/\b(?:consigne|locker|lockers|casier)\b/i.test(String(nom || ''))) return 'consigne';
  return '';
}
function relaisDestination(racine) {
  const vus = [];
  const marche = (v, prof, interdit) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v.slice(0, 40)) marche(x, prof + 1, interdit); return; }
    // (21 nov., 5.411) LA FORME PLATE de l'expédition d'une commande (`escrow_orders/{id}/shipment`, mesurée dans
    // `panel_formes_suivi.escrow` : `pickup_point_name`, `pickup_point_address` — un texte — à côté de `carrier.name`) :
    // le point de retrait est dit par le NOM DE LA CLÉ, sans objet parent. Même règle : nom exigé, l'adresse d'un commerce.
    if (!interdit && typeof v.pickup_point_name === 'string') { const l = suiviLieuDe({ name: v.pickup_point_name, address: v.pickup_point_address, point_id: v.pickup_point_id, opening_hours: v.pickup_point_opening_hours, type: typeof v.pickup_point_type === 'string' ? v.pickup_point_type : undefined }); if (l) vus.push(l); }
    for (const k of Object.keys(v).slice(0, 80)) {
      const x = v[k];
      if (!x || typeof x !== 'object') continue;
      const kl = suiviSnake(k);
      const bloque = interdit || SUIVI_PARENT_DEPOT.test(kl) || SUIVI_PARENT_PERSONNE.test(kl);
      if (!bloque && SUIVI_PARENT_DESTINATION.test(kl) && !Array.isArray(x)) { const l = suiviLieuDe(x); if (l) { vus.push(l); continue; } }
      marche(x, prof + 1, bloque);
    }
  };
  marche(racine, 0, false);
  const cle = (l) => `${l.nom.toLowerCase().replace(/[^a-z0-9]+/g, '')}|${l.cp}`;
  const uniques = new Map();
  for (const l of vus) { const c = cle(l); const p = uniques.get(c); uniques.set(c, p ? { ...l, ...p, rue: p.rue || l.rue, cp: p.cp || l.cp, ville: p.ville || l.ville } : l); }
  return uniques.size === 1 ? [...uniques.values()][0] : null;
}
function arriveeEstimeeSuivi(racine) {
  const vues = new Set();
  const marche = (v, prof) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v.slice(0, 40)) marche(x, prof + 1); return; }
    for (const k of Object.keys(v).slice(0, 80)) {
      const x = v[k], kl = suiviSnake(k);
      if (x && typeof x === 'object') { if (!SUIVI_PARENT_DEPOT.test(kl)) marche(x, prof + 1); continue; }
      if (!SUIVI_ESTIMEE.test(kl) || /(?:deadline|expir|limit|until|retrait)/.test(kl)) continue;
      const d = suiviDateIso(x);
      if (d) vues.add(d.slice(0, 10));
    }
  };
  marche(racine, 0);
  return vues.size === 1 ? [...vues][0] : null;
}
// (21 nov., 5.411) LA PÉRIODE D'ARRIVÉE que Vinted écrit dans le suivi : `journey_summary.estimated_detail.time_period`
// (mesuré : un texte, à côté de `status` et `message`). Gardée telle quelle (60 caractères, ni e-mail ni téléphone) :
// l'app la dit « prévu … (selon Vinted) », jamais comme une date sûre. Deux périodes différentes ⇒ `null`.
function periodeEstimeeSuivi(racine) {
  const vues = new Set();
  const marche = (v, prof) => {
    if (prof > 8 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v.slice(0, 40)) marche(x, prof + 1); return; }
    for (const k of Object.keys(v).slice(0, 80)) {
      const x = v[k];
      if (!x || typeof x !== 'object') continue;
      if (suiviSnake(k) === 'estimated_detail' && !Array.isArray(x)) { const t = suiviTexteLieu(x.time_period, 60); if (t) vues.add(t); continue; }
      if (!SUIVI_PARENT_DEPOT.test(suiviSnake(k))) marche(x, prof + 1);
    }
  };
  marche(racine, 0);
  return vues.size === 1 ? [...vues][0] : null;
}
// Le point relais reçu d'une page (ou d'un message forgé) : ses quatre textes
// bornés, refaits par la même règle — rien d'autre ne passe.
function nettoyerRelaisSuivi(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  // 5.714 : l'identifiant, les horaires et la sorte passent aussi, refaits par la même règle (rien d'autre).
  const o = { name: r.nom, address_line1: r.rue, postal_code: r.cp, city: r.ville };
  if (r.pointId != null) o.point_id = r.pointId;
  if (typeof r.horaires === 'string') o.opening_hours = r.horaires;
  if (r.sorte === 'consigne') o.is_locker = true; else if (r.sorte === 'relais') o.type = 'relay';
  return suiviLieuDe(o);
}
// (19 déc., 5.714) LIVRÉ À DOMICILE : l'expédition d'une commande (forme plate mesurée) dont l'adresse d'arrivée est une
// adresse (`to_address_id`, un nombre) et qui n'a AUCUN point (`pickup_point_name` et `pickup_type` à null, aucun objet
// de point). Rien de l'adresse n'est lu ni rangé (c'est celle d'une personne) : seulement « à domicile ».
function livraisonDomicile(ex) {
  if (!ex || typeof ex !== 'object' || Array.isArray(ex)) return false;
  if (!(typeof ex.to_address_id === 'number' && ex.to_address_id > 0)) return false;
  if (ex.pickup_point_name != null || ex.pickup_type != null || ex.pickup_point != null) return false;
  return true;
}
// </suivi-regle>

  // ── LE SUIVI QUE VINTED MONTRE DE SES ACHATS (23 octobre, 5.214) ──────────
  // Julien : « enregistrer le numéro de suivi et tracer le colis » ; « que ça me
  // prévienne dès qu'il y a une mise à jour d'un colis ». Les transporteurs
  // n'ouvrent rien de gratuit (mesuré) ; la meilleure source est le suivi que
  // VINTED montre de SES commandes d'achat. Son navigateur a déjà vu passer
  // (chemin + statut, jamais le contenu) : `…/transactions/{id}/shipment/
  // journey_summary` (le bouton « Suivre le colis »), `…/escrow_orders/{id}/
  // shipment` (la page d'une commande) et `…/parcel_collection_code`. Leur FORME
  // n'a jamais été vue. On regarde la RÉPONSE que la page vient de recevoir —
  // AUCUNE requête de plus (§3) — et il ne part d'ici que :
  //   · la FORME (noms de clés + types, jamais une valeur) ;
  //   · pour le suivi et l'expédition, le contenu ALLÉGÉ par liste blanche
  //     (`allegerSuivi`, bloc <suivi-regle> : rien d'un nom, d'une adresse, d'un
  //     e-mail, d'un téléphone, d'un code de retrait ni d'un QR) ;
  //   · pour le code de retrait : la forme SEULEMENT — le code lui-même reste
  //     rangé par le chemin existant (la conversation), rien de plus.
  // C'est le fond qui décide si la transaction est un ACHAT de CE compte
  // (identité) ; une vente n'y laisse que sa forme.
  // ⚠️ 5.645 (13 déc., Julien : « l'extension doit pouvoir s'adapter toute seule à tout type de changement ») MESURÉ : la
  //    page « Détails » d'un achat lit maintenant `api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment`
  //    (point dans un objet `pickup_point {name, address}`) ; l'ancienne `/api/v2/escrow_orders/{id}/shipment` rend le point
  //    à `null` ⇒ 0 point rangé sur 53 achats suivis. Les adresses sont reconnues par leur FIN (quel que soit le préfixe, la
  //    version ou l'hôte vinted) : une nouvelle adresse de Vinted qui garde ces mots est suivie sans mise à jour, et le point
  //    est cherché par le SENS des clés (`relaisDestination`), pas par leur nom exact.
  const RE_SUIVI = [
    [/\/transactions\/(\d{4,20})\/shipment\/journey[_-]?summary\/?$/, 'journey'],
    [/\/escrow[_-]orders\/(\d{4,20})\/shipment(?:[_-]?journey)?\/?$/, 'escrow'],
    [/\/transactions\/(\d{4,20})\/shipment\/parcel[_-]?collection[_-]?code\/?$/, 'code'],
  ];
  // `transaction_id` à la racine ou un niveau plus bas : une IDENTITÉ lue dans la
  // réponse (l'identifiant d'une commande « escrow » n'est peut-être pas celui de
  // la transaction — le fond essaie les deux, et ne garde que celui qui est un
  // achat de ce compte).
  const txDuCorps = (j) => {
    const essai = (o) => (o && typeof o === 'object' && !Array.isArray(o) && /^\d{4,20}$/.test(String(o.transaction_id == null ? '' : o.transaction_id))) ? String(o.transaction_id) : '';
    if (essai(j)) return essai(j);
    if (j && typeof j === 'object' && !Array.isArray(j)) for (const k of Object.keys(j)) { const t = essai(j[k]); if (t) return t; }
    return '';
  };
  // 5.243 (Julien, 27 oct. : « l'extension doit s'adapter à la différence entre
  // les catégories Vinted et Vestiaire ») : l'ARBRE des catégories Vinted
  // (`GET /api/v2/item_upload/catalogs`, chargé par la page de dépôt — vu dans
  // ses chemins). Des libellés PUBLICS du site, aucune personne : gardé entier.
  let catalogueVu = 0;
  const noteCatalogueVinted = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(Number(status) >= 200 && Number(status) < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !/^\/api\/v\d+\/item_upload\/catalogs\/?$/.test(U.pathname)) return;
      Promise.resolve().then(lireTexte).then((t) => {
        if (typeof t !== 'string' || t.length < 2 || t.length > 3000000 || t.length === catalogueVu) return;
        let j = null; try { j = JSON.parse(t); } catch (_) { return; }
        if (!j || typeof j !== 'object' || (typeof j.code === 'number' && j.code !== 0)) return;
        catalogueVu = t.length;
        post({ kind: 'catalogueVinted', body: t });
      }).catch(() => {});
    } catch (_) {}
  };
  // (20 déc., catalogue-vinted) LES MARQUES que la page reçoit quand il tape une marque dans « Vendre » (Vinted ne les sert que
  // par recherche) : toute adresse GET d'un hôte vinted qui finit par `/brands`, 2xx, 1 Mo au plus. L'adresse elle-même est
  // transmise : le fond n'en garde que le chemin et le nom du paramètre tapé (apprise, jamais écrite à la main). Zéro requête de plus.
  const RE_MARQUES = /^\/api\/v\d+\/(?:[a-z_]+\/){0,2}brands\/?$/;
  const noteMarquesVinted = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(Number(status) >= 200 && Number(status) < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !RE_MARQUES.test(U.pathname)) return;
      Promise.resolve().then(lireTexte).then((t) => {
        if (typeof t !== 'string' || t.length < 2 || t.length > 1000000) return;
        post({ kind: 'marquesVinted', url: U.pathname + U.search, body: t });
      }).catch(() => {});
    } catch (_) {}
  };
  // 5.266 : la LISTE des couleurs de Vinted (`GET /api/v2/item_upload/colors`,
  // chargée par la page de dépôt). Id et nom seulement : des libellés publics.
  let couleursVu = 0;
  const noteCouleursVinted = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET' || !(Number(status) >= 200 && Number(status) < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !/^\/api\/v\d+\/item_upload\/colors\/?$/.test(U.pathname)) return;
      Promise.resolve().then(lireTexte).then((t) => {
        if (typeof t !== 'string' || t.length < 2 || t.length > 200000 || t.length === couleursVu) return;
        let j = null; try { j = JSON.parse(t); } catch (_) { return; }
        const liste = Array.isArray(j) ? j : (j && Array.isArray(j.colors) ? j.colors : (j && Array.isArray(j.item_colors) ? j.item_colors : null));
        if (!liste) return;
        couleursVu = t.length;
        post({ kind: 'couleursVinted', couleurs: liste.slice(0, 80).map((c) => ({ id: c && c.id, title: c && (c.title != null ? c.title : c.name) })) });
      }).catch(() => {});
    } catch (_) {}
  };
  const noteSuivi = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname)) return;
      let quoi = null, id = null;
      for (const [re, q] of RE_SUIVI) { const m = re.exec(U.pathname); if (m) { quoi = q; id = m[1]; break; } }
      if (!quoi) return;
      Promise.resolve().then(lireTexte).then((t) => {
        if (typeof t !== 'string' || !t || t.length > 400000) return;
        let j = null; try { j = JSON.parse(t); } catch (_) { return; }
        if (!j || typeof j !== 'object') return;
        if (typeof j.message_code === 'string' && typeof j.code === 'number' && j.code !== 0) return;   // un refus de Vinted n'est pas une forme
        if (typeof j.code === 'string' && j.code && Object.keys(j).every((k) => /^(code|message|message_code|errors|error|status|details)$/.test(k))) return;   // 5.246 : refus à code texte (« UNAUTHORIZED »)
        const msg = { kind: 'suivi', quoi, id, forme: formeSuivi(j) };
        // 5.645 : L'ADRESSE que la page vient de lire (hôte + chemin, l'identifiant remplacé par {id} — jamais une valeur) : le
        //    fond l'APPREND si elle a donné un point, et relit ensuite par la même adresse que la page (`modeleExpedition`).
        if (quoi === 'escrow') { const ch = U.pathname.replace('/' + id + '/', '/{id}/'); if (ch !== U.pathname && /^\/[A-Za-z0-9_\/{}.-]{1,120}$/.test(ch)) msg.modele = { hote: U.hostname, chemin: ch }; }
        // 5.495 (2 déc., Julien : « l'extension doit capter tout ça ») LE CODE DE RETRAIT que la page reçoit quand il ouvre SA
        // commande (`…/shipment/parcel_collection_code`, forme MESURÉE le 14 nov. : `parcel_collection_code.code` texte et
        // `.image_url` texte). Le code (lettres et chiffres, 3 à 24) et le lien de l'image du QR fournie (https) seulement ;
        // c'est le fond qui décide si la transaction est un ACHAT du compte de l'onglet (sinon rien n'est rangé).
        if (quoi === 'code') { const pc = j.parcel_collection_code && typeof j.parcel_collection_code === 'object' && !Array.isArray(j.parcel_collection_code) ? j.parcel_collection_code : null;
          const cv = pc && (typeof pc.code === 'string' || typeof pc.code === 'number') ? String(pc.code).trim() : '';
          if (/^[A-Za-z0-9-]{3,24}$/.test(cv)) msg.codeRetrait = cv;
          const qv = pc && typeof pc.image_url === 'string' ? pc.image_url.trim() : '';
          if (msg.codeRetrait && /^https:\/\/[^\s"'<>]{8,600}$/.test(qv)) msg.qrRetrait = qv; }
        if (quoi !== 'code') { msg.allege = allegerSuivi(j); const tc = txDuCorps(j); if (tc) msg.txCorps = tc; const rl = relaisDestination(j); if (rl) msg.relais = rl;
          // (21 nov., 5.411) la période d'arrivée écrite par Vinted ; pour l'expédition d'une commande, le DESTINATAIRE (un
          // identifiant de membre : le fond exige que ce soit le compte de l'onglet) et le nom du transporteur.
          const pe = periodeEstimeeSuivi(j); if (pe) msg.periode = pe;
          if (quoi === 'escrow') { const o = (j.shipment && typeof j.shipment === 'object' && !Array.isArray(j.shipment)) ? j.shipment : j;
            if (/^\d{1,20}$/.test(String(o.receiver_id == null ? '' : o.receiver_id))) msg.receveur = String(o.receiver_id);
            if (o.carrier && typeof o.carrier === 'object' && typeof o.carrier.name === 'string') msg.transp = o.carrier.name.slice(0, 60);
            // 5.714 (`achatsdest`) : livré à DOMICILE (une adresse d'arrivée, aucun point) — un oui, jamais l'adresse.
            if (typeof o.to_address_id === 'number' && o.to_address_id > 0 && o.pickup_point_name == null && o.pickup_type == null && o.pickup_point == null) msg.domicile = true; } }
        post(msg);
      }).catch(() => {});
    } catch (_) {}
  };

  // 5.485 (1er déc., panne des commandes) : Vinted répond 404 sur `/api/v2/my_orders` depuis le
  // 23 nov. La nouvelle liste n'est PAS devinée : quand SA page charge une liste de commandes
  // (la liste « séquestre » `escrow-orders/…/current-user/escrow-orders`, vue dans ses chemins, ou
  // toute autre adresse de commandes qui n'est ni `my_orders` ni une commande seule), on garde sa
  // FORME (noms de clés + types, `formeSuivi`, jamais une valeur) — AUCUNE requête de plus (§3).
  // Le fond la range dans `panel_formes_suivi.listecmd` : c'est elle qui dira, au prochain lot,
  // où lire les ventes et les achats (identité : n° de transaction, §5).
  const RE_LISTE_CMD = /^\/escrow-orders\/api\/v\d+\/current-user\/escrow-orders\/?$|^\/api\/v\d+\/(?:my[_-]?orders|orders|escrow[_-]orders)\/?$|^\/api\/v\d+\/(?:users\/\d{1,20}\/|current[_-]user\/)(?:orders|sales|purchases|transactions)\/?$/;
  // 5.570 (`commandesboite`, 7 déc.) : les DÉTAILS d'une commande que la page charge en ouvrant SA conversation (ce que lit
  // Vintex, mesuré par l'Observateur : `escrow-orders/api/v2/escrow-orders/{n°}` et `messaging/main/conversations/{uuid}`).
  // Leur forme n'a jamais été vue : on la NOTE (noms et types, jamais une valeur), rien n'en est conclu ni lu par VRM.
  const RE_DETAIL_CMD = /^\/escrow-orders\/api\/v\d+\/escrow-orders\/[1-9]\d{0,19}\/?$|^\/messaging\/main\/conversations\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/;
  const formesCmdVues = new Set();
  let formeCmdVue = '';
  const noteFormeCommandes = (method, url, status, lireTexte) => {
    try {
      if (String(method || 'GET').toUpperCase() !== 'GET') return;
      const st = Number(status);
      if (!(st >= 200 && st < 300)) return;
      let U = null; try { U = new URL(url, location.origin); } catch (_) { return; }
      const detail = RE_DETAIL_CMD.test(U.pathname);
      if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !(RE_LISTE_CMD.test(U.pathname) || detail)) return;
      Promise.resolve().then(lireTexte).then((t) => {
        if (typeof t !== 'string' || t.length < 2 || t.length > 3000000) return;
        let j = null; try { j = JSON.parse(t); } catch (_) { return; }
        if (!j || typeof j !== 'object') return;
        if (typeof j.code === 'number' && j.code !== 0) return;                     // un refus n'est pas une forme
        const forme = formeSuivi(j);
        const chemin = U.pathname.replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/g, '/{uuid}').replace(/\/\d{1,20}(?=\/|$)/g, '/{id}').slice(0, 120);
        const sig = chemin + '|' + Object.keys(forme).sort().join(',');
        if (sig === formeCmdVue || formesCmdVues.has(sig)) return;                 // déjà envoyée par cette page
        formeCmdVue = sig; formesCmdVues.add(sig);
        if (formesCmdVues.size > 20) formesCmdVues.clear();
        post({ kind: 'formeCommandes', chemin, forme });
      }).catch(() => {});
    } catch (_) {}
  };

  // Convertit un ArrayBuffer en base64 (par morceaux pour eviter le débordement
  // de pile sur les gros PDF).
  const abToB64 = (buf) => {
    let binary = '';
    const bytes = new Uint8Array(buf);
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  };
  // Capture un BORDEREAU (PDF) que Vinted renvoie quand tu le telecharges. On
  // repere par le content-type application/pdf (l'URL du label n'est pas connue
  // d'avance). Sert a tamponner automatiquement le bordereau cote app.
  // Un PDF de FACTURE / REÇU (compta pro) se distingue du bordereau par son URL.
  const RECEIPT_URL = /invoice|receipt|facture|re[çc]u|billing|document/i;
  const maybeCaptureLabel = (contentType, url, getArrayBuffer) => {
    try {
      if (!/application\/pdf/i.test(contentType || '')) return;
      const isReceipt = RECEIPT_URL.test(url || '');
      getArrayBuffer().then((buf) => {
        // Les OCTETS d'un PDF (`%PDF`), pas seulement l'en-tête : une page de
        // session expirée servie en `application/pdf` n'est pas un bordereau.
        const t = buf && buf.byteLength >= 4 ? new Uint8Array(buf, 0, 4) : null;
        const estPdf = !!(t && t[0] === 0x25 && t[1] === 0x50 && t[2] === 0x44 && t[3] === 0x46);
        if (estPdf && buf.byteLength < 4000000) {
          post({ kind: isReceipt ? 'receipt' : 'label', url, b64: abToB64(buf) });
        }
      }).catch(() => {});
    } catch (_) {}
  };

  // --- Patch de fetch ---
  // ⚠️ 5.379 (15 nov., revue « inoffensif par construction », après la page Leboncoin noire
  //    sur Orion) : le `fetch` d'origine est appelé UNE seule fois. Avant, une exception levée
  //    APRÈS l'appel (dans `noteSeen` par exemple) faisait passer par le `catch`, qui
  //    rappelait `origFetch` : la requête partait DEUX fois (un message, une offre…). Et
  //    l'enveloppe garde le nom, la longueur et le texte de l'original (`commeNatif`).
  const commeNatif = (f, orig) => {
    try {
      for (const k of ['name', 'length']) Object.defineProperty(f, k, { value: orig[k], configurable: true });
      const texte = Function.prototype.toString.call(orig);
      Object.defineProperty(f, 'toString', { value: function toString() { return texte; }, configurable: true, writable: true });
    } catch (_) {}
    return f;
  };
  // ══ 5.806 (26 déc.) <hote-api-page-regle> — L'HÔTE D'API EST CELUI QUE LA PAGE EMPLOIE ═══════════════════════════════════
  //  MESURÉ (Observateur, 26 déc., 95 lectures sur 95 en 200) : sur vinted.com la page n'appelle plus `api.vinted.com` (403 « Access
  //  denied. ») mais `api.www.vinted.com` et `core.www.vinted.com`, avec `x-next-app`, `platform` et `locale`. Les adresses écrites
  //  dans VRM restent `api.vinted.<domaine>` (forme de référence, listes blanches comprises) ; ICI, au moment où la requête part :
  //   · l'hôte est celui que la page vient d'employer (ses requêtes, puis `performance`), sinon celui mesuré, sinon `api` ;
  //   · les trois en-têtes de la page complètent une requête de VRM qui ne les porte pas (jamais un en-tête remplacé) ;
  //   · ce que la page a appelé sur `api.www` / `core.www` est lu par VRM sous la forme de référence (toutes les captures suivent).
  //  Vinted change encore d'hôte ⇒ VRM suit la page, sans nouvelle version. Aucune valeur n'est gardée hors de la page.
  const RE_HOTE_API = /^https:\/\/(api(?:\.www)?)\.vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)(?=\/)/i;
  const RE_HOTE_COEUR = /^https:\/\/core\.www\.vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)(?=\/)/i;
  const HOTE_API_MESURE = { com: 'api.www' };
  let hoteApiVu = ''; const entPage = {};
  const RE_ENT_PAGE = { 'x-next-app': /^[a-z][a-z-]{2,30}$/, platform: /^[a-z]{2,12}$/, locale: /^[a-z]{2}(?:-[A-Za-z]{2})?$/ };
  const lireEntete = (h, nom) => { try { if (h instanceof Headers) return h.get(nom) || ''; if (h && typeof h === 'object') for (const k of Object.keys(h)) if (k.toLowerCase() === nom) return String(h[k]); } catch (_) {} return ''; };
  const apprendreHotePage = (url, h) => {
    try {
      for (const k of Object.keys(RE_ENT_PAGE)) { const v = lireEntete(h, k); if (v && RE_ENT_PAGE[k].test(v)) entPage[k] = v; }
      const m = RE_HOTE_API.exec(String(url || '')); if (!m || !lireEntete(h, 'x-next-app')) return;   // la page, elle, porte toujours `x-next-app`
      const vu = m[1].toLowerCase(); if (vu !== hoteApiVu) { hoteApiVu = vu; post({ kind: 'hoteApi', hote: vu, tld: m[2].toLowerCase() }); }
    } catch (_) {}
  };
  const hoteApiDeLaPage = (tld) => {
    if (hoteApiVu) return hoteApiVu;
    try { const l = performance.getEntriesByType('resource'); for (let i = l.length - 1; i >= 0; i--) { const m = RE_HOTE_API.exec(l[i].name); if (m && m[2].toLowerCase() === tld) return m[1].toLowerCase(); } } catch (_) {}
    return HOTE_API_MESURE[tld] || 'api';
  };
  // Pour VRM : l'adresse sous sa forme de référence.
  const adresseReference = (url) => String(url || '').replace(RE_HOTE_API, 'https://api.vinted.$2').replace(RE_HOTE_COEUR, 'https://www.vinted.$1');
  // Une requête de VRM (en-têtes écrits en objet simple, son `accept`, sans `x-next-app`) : l'hôte et les en-têtes de la page. null = rien à changer.
  const commeLaPage = (input, init) => {
    try {
      if (typeof input !== 'string' || !init || !init.headers || init.headers instanceof Headers || lireEntete(init.headers, 'accept') !== 'application/json, text/plain, */*') return null;
      const m = RE_HOTE_API.exec(input), coeur = !m && (/^\/(?:api|web\/api)\//.test(input) || /^https:\/\/www\.vinted\.[a-z.]{2,6}\/(?:api|web\/api)\//i.test(input));
      if ((!m && !coeur) || lireEntete(init.headers, m ? 'x-next-app' : 'locale')) return null;
      const h = Object.assign({}, init.headers), lang = String((document.documentElement && document.documentElement.lang) || '');
      const loc = entPage.locale || (/^[a-z]{2}-[A-Za-z]{2}$/.test(lang) ? lang : /^fr$/i.test(lang) ? 'fr-FR' : '');
      if (loc && !lireEntete(h, 'locale')) h.locale = loc;
      if (m) { if (!lireEntete(h, 'platform')) h.platform = entPage.platform || 'web'; h['x-next-app'] = entPage['x-next-app'] || 'marketplace-web'; }
      return [m ? input.replace(RE_HOTE_API, `https://${hoteApiDeLaPage(m[2].toLowerCase())}.vinted.${m[2]}`) : input, Object.assign({}, init, { headers: h })];
    } catch (_) { return null; }
  };
  // </hote-api-page-regle>
  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = commeNatif(function (input, init) {
      let url = '', method = 'GET', corpsEnvoye, partir = arguments;
      const vrm = commeLaPage(input, init); if (vrm) partir = vrm;   // 5.806
      try {
        url = (typeof input === 'string') ? input : input instanceof URL ? input.href : (input && input.url) || '';
        if (!vrm) apprendreHotePage(url, (init && init.headers) || (input && input.headers));
        url = adresseReference(url);
        if (init && init.headers) sendCsrf(init.headers);
        else if (input && input.headers) sendCsrf(input.headers);
        method = (init && init.method) || (input && input.method) || 'GET';
        corpsEnvoye = init && init.body;
        const contexte=contexteCreation(method,url);
        const estCreation=String(method).toUpperCase()==='POST'&&/\/api\/v2\/conversations(?:\?|$)/.test(url);
        if(estCreation&&corpsEnvoye===undefined&&typeof Request!=='undefined'&&input instanceof Request){
          try{const copie=input.clone();corpsRequestBorne(copie).then(body=>{if(body!==null)sendWriteReq(method,url,body,contexte);}).catch(()=>{});}catch{}
        }else sendWriteReq(method, url, corpsEnvoye,contexte);
      } catch (_) {}
      const t0Obs = Date.now();
      const p = origFetch.apply(this, partir);
      try {
        noteSeen(url); // diagnostic : TOUT appel API, pas seulement ceux qui matchent
        p.then((res) => {
          try {
            if (obsFin) noteObservation('fetch', method, url, res.status, (res.headers && res.headers.get) ? (res.headers.get('content-type') || '') : '', corpsEnvoye, () => res.clone().text(), t0Obs);   // 5.440.3 : « Observer Vinted »
            noteSuppression(method, url, res.status);   // 5.165 : AVANT tout le reste (la page va naviguer)
            notePublication(method, url, res.status, () => res.clone().text(), corpsEnvoye);   // 5.201
            noteModification(method, url, res.status, corpsEnvoye);   // 22 oct.
            noteVacances(method, url, res.status, corpsEnvoye);   // 10 nov. (5.338)
            noteBrouillon(method, url, res.status, () => res.clone().text(), corpsEnvoye);   // 28 oct.
            noteGrille(method, url, res.status, () => res.clone().text(), corpsEnvoye);   // 5.414
            noteSuggestion(method, url, res.status, () => res.clone().text(), corpsEnvoye);   // 2 janv. : ce que Vinted propose d'après les photos
            noteCatalogueVinted(method, url, res.status, () => res.clone().text());
            noteCouleursVinted(method, url, res.status, () => res.clone().text());
            noteMarquesVinted(method, url, res.status, () => res.clone().text());   // (20 déc.) catalogue-vinted
            noteSuivi(method, url, res.status, () => res.clone().text());   // 5.214 : le suivi Vinted de ses achats
            noteFormeCommandes(method, url, res.status, () => res.clone().text());   // 5.485 : la nouvelle liste des commandes (forme)
            noteSeen(url, method, res.status);          // le STATUT, pas seulement le chemin
            const ct = (res.headers && res.headers.get) ? (res.headers.get('content-type') || '') : '';
            noteConvPage(method, url, res.status, ct, () => res.clone().text());   // 29 oct. : la route des messages
            noteConvCore(method, url, res.status, () => res.clone().text());   // 5.440 : uuid → ancien n°
            noteBoitePage(method, url, res.status, () => res.clone().text());   // 5.676 : la boîte que la page charge, apprise
            noteFormeLecture(method, url, res.status, () => res.clone().text());   // 5.718 : la forme d'une lecture, une adresse apprise
            noteLuePage(method, url, res.status, () => res.clone().text());   // 5.476 : ce que la page a reçu, gardé dans la page
            noteUuidConvVu(method, url, res.status);   // 5.501 : l'uuid d'une conversation vu dans les adresses de la page
            if (/application\/pdf/i.test(ct)) {
              maybeCaptureLabel(ct, url, () => res.clone().arrayBuffer());
            } else if (url && matchHarvest(url)) {
              res.clone().text().then((t) => sendHarvest(url, t, method, res.status)).catch(() => {});
            }
          } catch (_) {}
        }).catch(() => { try { if (obsFin) noteObservation('fetch', method, url, 0, '', corpsEnvoye, null, t0Obs); } catch (_) {} });
      } catch (_) {}
      return p;
    }, origFetch);
  }

  // --- Patch de XMLHttpRequest ---
  const XHR = window.XMLHttpRequest;
  if (XHR) {
    const origOpen = XHR.prototype.open;
    const origSend = XHR.prototype.send;
    const origSetHeader = XHR.prototype.setRequestHeader;
    XHR.prototype.open = commeNatif(function (method, url) {
      try { this.__cancaleUrl = adresseReference(typeof url==='string'?url:String(url||'')); this.__cancaleMethod = method; this.__vrmUrl = String(url || ''); } catch (_) {}
      return origOpen.apply(this, arguments);
    }, origOpen);
    XHR.prototype.setRequestHeader = commeNatif(function (name, value) {
      try { if (String(name).toLowerCase() === 'x-csrf-token' && value) post({ kind: 'csrf', csrf: value }); } catch (_) {}
      return origSetHeader.apply(this, arguments);
    }, origSetHeader);
    XHR.prototype.send = commeNatif(function (bodyArg) {
      // 5.806 (mesuré le 26 déc.) : une écriture de VRM porte les en-têtes de la page — `locale` partout, `platform` et `x-next-app` sur l'API.
      if (this.__vrm) try { const v = commeLaPage(this.__vrmUrl, { headers: { accept: 'application/json, text/plain, */*' } }); if (v) for (const k of ['locale', 'platform', 'x-next-app']) if (v[1].headers[k]) origSetHeader.call(this, k, v[1].headers[k]); } catch (_) {}
      try {
        const url = this.__cancaleUrl || '';
        // Capte aussi le csrf/anon posé via setRequestHeader (déjà relayé plus
        // haut) pour la moisson active.
        sendWriteReq(this.__cancaleMethod, url, bodyArg,contexteCreation(this.__cancaleMethod,url));
        noteSeen(url); // diagnostic : TOUT appel API (XHR aussi)
        const t0Obs = Date.now();
        if (obsFin) this.addEventListener('loadend', function () { try { if (this.status === 0) noteObservation('xhr', this.__cancaleMethod, url, 0, '', bodyArg, null, t0Obs); } catch (_) {} });   // 5.440.3
        this.addEventListener('load', function () {
          try {
            if (obsFin) noteObservation('xhr', this.__cancaleMethod, url, this.status, this.getResponseHeader ? (this.getResponseHeader('content-type') || '') : '', bodyArg, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } }, t0Obs);   // 5.440.3 : « Observer Vinted »
            noteSuppression(this.__cancaleMethod, url, this.status);   // 5.165
            notePublication(this.__cancaleMethod, url, this.status, () => (typeof this.responseText === 'string' ? this.responseText : ''), bodyArg);   // 5.201
            noteModification(this.__cancaleMethod, url, this.status, bodyArg);   // 22 oct.
            noteVacances(this.__cancaleMethod, url, this.status, bodyArg);   // 10 nov. (5.338)
            noteBrouillon(this.__cancaleMethod, url, this.status, () => (typeof this.responseText === 'string' ? this.responseText : ''), bodyArg);   // 28 oct.
            noteGrille(this.__cancaleMethod, url, this.status, () => (typeof this.responseText === 'string' ? this.responseText : ''), bodyArg);   // 5.414
            noteSuggestion(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } }, bodyArg);   // 2 janv.
            noteCatalogueVinted(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });
            noteCouleursVinted(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });
            noteMarquesVinted(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // (20 déc.) catalogue-vinted
            noteSuivi(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.214
            noteFormeCommandes(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.485
            noteSeen(url, this.__cancaleMethod, this.status);   // le STATUT aussi
            const ct = this.getResponseHeader ? (this.getResponseHeader('content-type') || '') : '';
            noteConvCore(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.440
            noteLuePage(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.476
            noteUuidConvVu(this.__cancaleMethod, url, this.status);   // 5.501
            noteBoitePage(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.676
            noteFormeLecture(this.__cancaleMethod, url, this.status, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 5.718
            noteConvPage(this.__cancaleMethod, url, this.status, ct, () => { try { if (this.responseType === 'json') return JSON.stringify(this.response); return typeof this.responseText === 'string' ? this.responseText : ''; } catch (_) { return ''; } });   // 29 oct.
            // Bordereau PDF via XHR (si Vinted le charge en binaire).
            if (/application\/pdf/i.test(ct) && this.response && this.response.byteLength) {
              maybeCaptureLabel(ct, url, () => Promise.resolve(this.response));
            } else if (url && matchHarvest(url) && typeof this.responseText === 'string') {
              sendHarvest(url, this.responseText, this.__cancaleMethod, this.status);
            }
          } catch (_) {}
        });
      } catch (_) {}
      return origSend.apply(this, arguments);
    }, origSend);
  }

  // ── MOISSON ACTIVE (v3.8 → retirée de la page en 5.356) ─────────────────
  // ⚠️⚠️ 5.356 (revue de robustesse, hautes 7-9, 20) — PLUS AUCUNE MOISSON
  //    LANCÉE PAR LA PAGE. Ici tournait une « moisson active » (profil, dressing
  //    10 pages, ventes et achats 20 pages, boîte 15 pages) partie de la page HORS
  //    de la file du fond (`requeteVinted`) : elle passait en même temps que les
  //    gestes du fond (la règle « une requête Vinted à la fois » tombait), ne
  //    relisait la pause 429/403 qu'au départ, continuait après une mise à jour de
  //    l'extension (content.js orphelin, plus de pause reçue), jetait en silence
  //    un envoi de plus de 800 000 caractères, et rangeait sous le compte lu À LA
  //    FIN. Le fond fait exactement la même lecture (`pageActiveFetch`), DANS la
  //    file, pause relue, compte vérifié au début et à la fin. La page ne fait
  //    plus qu'OBSERVER ce que Vinted lui envoie déjà.
  // ── LE RELAIS DE LA PAGE (20 octobre, Orion iPhone) ──────────────────────
  // Un navigateur sans `scripting` (ou sans monde MAIN) ne peut pas injecter
  // une fonction ici : le fond demande alors UNE requête GET, relayée par
  // content.js (par le canal privé, 5.356), et on la fait d'ici — exactement ce
  // que la fonction injectée aurait fait sur Chrome (même page, mêmes cookies).
  // Seulement un chemin relatif de l'API Vinted, seulement en lecture ; la
  // réponse repart par le même canal. Sur Chrome personne ne l'appelle.
  // <relais-jeton-regle> le jeton CSRF que la page tient maintenant ; aucun ⇒ ''.
  const RE_JETON_PAGE = /^[A-Za-z0-9_\-+/=.:]{16,300}$/;
  const jetonDeLaPage = () => {
    try {
      const mt = document.querySelector && document.querySelector('meta[name="csrf-token"]');
      const v = (mt && mt.getAttribute('content')) || ''; if (RE_JETON_PAGE.test(v)) return v;
      const re = /\\?["']CSRF_TOKEN\\?["']\s*:\s*\\?["']([A-Za-z0-9_\-+/=.:]{16,300})\\?["']/;
      for (const sc of document.scripts || []) { const m = re.exec(String(sc.textContent || '')); if (m) return m[1]; }
    } catch (_) {}
    return typeof lastCsrf === 'string' && RE_JETON_PAGE.test(lastCsrf) ? lastCsrf : '';
  };
  // </relais-jeton-regle>
  surCanal(async (d) => {
    try {
      if (!d || d.__tag !== 'CANCALE_VINTED_REQ') return;
      const id = String(d.id || ''), p = String(d.p || '');
      // 5.684 (17 déc., Orion : ventes et achats jamais relus, `lecture_commandes_essai_sold_0`) : la liste de « Mes commandes » est
      //   servie par l'hôte de l'API (`api.vinted.fr`, comme SA page l'appelle) — une adresse ENTIÈRE, que ce relais jetait sans
      //   répondre (statut 0). Permise : CETTE liste seule, sur l'hôte d'API du MÊME domaine que la page, en lecture.
      let okApi = false;
      try { const u = new URL(p); const m = /^(?:www\.)?vinted\.([a-z]{2,3}(?:\.[a-z]{2})?)$/.exec(location.hostname); okApi = !!m && u.protocol === 'https:' && (u.hostname === 'api.vinted.' + m[1] || u.hostname === 'api.www.vinted.' + m[1]) && !u.username && !u.password && /^\/escrow-orders\/api\/v\d+\/current-user\/escrow-orders\/?$/.test(u.pathname); } catch (_) { okApi = false; }
      if (!id || !(/^\/(api|web\/api)\//.test(p) || okApi)) return;
      const h = {};
      const src = d.h && typeof d.h === 'object' ? d.h : {};
      for (const k of Object.keys(src)) if (/^(accept|x-csrf-token)$/i.test(k)) h[k] = String(src[k]);
      // 5.687 (17 déc., <relais-jeton-regle>, Orion : « — annonces », chaque requête relayée rendait « rien ») : le jeton
      //   que la PAGE tient MAINTENANT (balise meta, puis sa config CSRF_TOKEN, puis le dernier que ses requêtes ont envoyé)
      //   remplace celui du fond — lui peut dater d'une session d'avant (403 ACCESS_DENIED mesuré le 8 déc.). C'est
      //   exactement ce que fait la fonction injectée sur Chrome (monde MAIN, 5.583) ; rien de la page ⇒ celui du fond.
      const jeton = jetonDeLaPage();
      if (jeton) { for (const k of Object.keys(h)) if (/^x-csrf-token$/i.test(k)) delete h[k]; h['x-csrf-token'] = jeton; }
      let out = { status: 0, ok: false, json: null };
      try {
        const r = await window.fetch(p, { credentials: 'include', headers: h });
        let json = null; try { json = await r.json(); } catch (_) {}
        out = { status: r.status, ok: r.ok, json };
      } catch (_) {}
      versContent({ __tag: 'CANCALE_VINTED_REP', id, status: out.status, ok: out.ok, json: out.json, origine: location.origin }, location.origin);
    } catch (_) {}
  });
  post({kind:'injectReady'});
})();
