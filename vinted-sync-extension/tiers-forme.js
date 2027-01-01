// ══════════════════════════════════════════════════════════════════════════════
//  tiers-forme.js — 5.486 (1er déc.) — LA FORME DES PAGES D'UN AUTRE OUTIL VINTED (monde de la page)
//
//  Julien : « imagine qu'on a des comptes d'achat qu'on ne peut pas connecter à VRM ; s'ils sont connectés à un
//  autre outil Vinted (application web multi-comptes), l'extension pourrait aller sur cet outil et récupérer tous
//  les achats faits avec ces comptes, les numéros de suivi… ». La forme de ses réponses n'a JAMAIS été vue : on
//  n'invente rien. PHASE 1 = apprendre la forme, en passant, quand IL navigue sur l'outil.
//
//  Ce script n'est PAS dans le manifeste : le fond l'enregistre (`chrome.scripting.registerContentScripts`)
//  seulement quand il a allumé « Achats d'un autre outil » dans les Paramètres du panneau ET que Chrome a accordé
//  l'hôte (droit FACULTATIF, `optional_host_permissions`). Éteint ⇒ désenregistré, droit rendu.
//
//  Ce qu'il fait — et rien d'autre :
//    · il regarde les réponses JSON que la PAGE de l'outil demande elle-même (fetch, XMLHttpRequest), à SON
//      domaine ou à un sous-domaine du même domaine (son API) — jamais une requête de notre part ;
//    · il en tire la FORME : chemins des clés, types (« texte-chiffres », « texte-date »… — une SORTE, jamais la
//      valeur), longueur des listes ; une clé faite de chiffres, d'un « @ », ou une table de plus de 40 clés
//      devient « # » (un pseudo ou un identifiant ne passe pas par un nom de clé) ;
//    · l'adresse est réduite : segments en minuscules seulement (« :x » sinon, et toujours après users/profile…),
//      noms des paramètres sans leur valeur ;
//    · il poste ce relevé à tiers-relais.js (monde isolé), qui le revérifie et le passe au fond.
//  Jamais : un cookie, un jeton, un en-tête, un corps de requête (seul `operationName` d'un GraphQL, s'il est un
//  nom), une valeur de réponse, un clic, une écriture sur l'outil. La réponse rendue à la page est l'originale.
//  Preuve : scripts/audit-achats-outil-tiers.cjs.
// ══════════════════════════════════════════════════════════════════════════════
(() => {
  'use strict';
  if (window.__vrmTiersForme) return;
  try { Object.defineProperty(window, '__vrmTiersForme', { value: true }); } catch (_) { return; }
  const ETIQ = '__vrmTiersForme1';
  // ⚠️⚠️ 29 déc. (revue sécurité, comme inject.js 5.356 et 17 déc.) — UN CANAL PRIVÉ AVEC tiers-relais.js.
  //    Avant : tout passait par `window.postMessage`, qu'un script de la page de l'outil (mesure d'audience, publicité,
  //    dépendance compromise) pouvait imiter avec l'étiquette publique : un faux achat (montant posé seul, §2.5), un
  //    faux bordereau de retour. Désormais un `MessageChannel` créé ici, son second port remis UNE fois au relais
  //    (`__vrmTiersCanal1`) ; le relais n'écoute plus que ce port. Les références natives (`Reflect.apply`, la
  //    méthode `postMessage` des ports, le getter `data`) sont copiées au chargement : une méthode remplacée par la
  //    page ne voit jamais le port. Si le relais n'a pas encore écouté (ordre des scripts), il redemande une fois
  //    (`__vrmTiersPret1`) et un NOUVEAU canal lui est remis. Sans `MessageChannel` (bancs en vm), `window.postMessage`.
  const RA = Reflect.apply;
  let PM = null, LIRE_DATA = null;
  try { PM = MessagePort.prototype.postMessage; } catch (_) { PM = null; }
  try { const ds = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data'); LIRE_DATA = ds && typeof ds.get === 'function' ? ds.get : null; } catch (_) { LIRE_DATA = null; }
  const POSTER_FENETRE = window.postMessage;
  let canal = null, canalRecu = false, offres = 0;
  const ecoutesCanal = [];
  const lireEv = (e) => (LIRE_DATA ? RA(LIRE_DATA, e, []) : (e && e.data));
  function offrirCanal() {
    if (offres >= 3) return;
    try {
      if (typeof MessageChannel !== 'function') return;
      const mc = new MessageChannel();
      if (typeof PM !== 'function') PM = Object.getPrototypeOf(mc.port1).postMessage;
      canal = mc.port1; canalRecu = false; offres++;
      canal.onmessage = (e) => {
        let d = null; try { d = lireEv(e); } catch (_) { return; }
        if (!d || typeof d !== 'object') return;
        if (d.__vrmTiersRecu1 === 1) { canalRecu = true; return; }
        for (let i = 0; i < ecoutesCanal.length; i++) { try { ecoutesCanal[i](d); } catch (_) {} }
      };
      RA(POSTER_FENETRE, window, [{ __vrmTiersCanal1: 1 }, location.origin, [mc.port2]]);
    } catch (_) { canal = null; }
  }
  offrirCanal();
  try { window.addEventListener('message', (ev) => { try { if (ev.source === window && ev.data && ev.data.__vrmTiersPret1 === 1 && canal && !canalRecu) offrirCanal(); } catch (_) {} }); } catch (_) {}
  const versRelais = (m) => {
    try { if (canal) RA(PM, canal, [m]); else if (typeof MessageChannel !== 'function') RA(POSTER_FENETRE, window, [m, location.origin]); } catch (_) {}
  };
  const MAX_ENVOIS = 60;          // par page chargée
  const MAX_FORME = 200;          // lignes de forme par réponse (5.700 : 200, un ENREGISTREMENT de liste peut porter 55 champs)
  const MAX_OCTETS = 3e6;         // une réponse plus grosse n'est pas lue
  let envois = 0;
  const vus = new Set();
  const HOTE = String(location.hostname || '').toLowerCase();
  // Le domaine de l'outil (les deux derniers morceaux) : son API peut être un sous-domaine (api.<domaine>).
  const DOMAINE = HOTE.split('.').slice(-2).join('.');
  const memeOutil = (h) => { h = String(h || '').toLowerCase(); return !!DOMAINE && (h === DOMAINE || h.endsWith('.' + DOMAINE)); };

  // Un nom de clé n'est gardé que s'il ressemble à un NOM DE CHAMP : lettres, « _ », « $ », « - », sans chiffre (un
  // pseudo porte souvent des chiffres ; un identifiant en est fait).
  const nomCle = (k) => { const t = String(k); return /^[A-Za-z_$][A-Za-z_$-]{0,39}$/.test(t) ? t : '#'; };
  // Les rôles qu'un objet peut porter côte à côte (vendeur, acheteur…) : des noms de champ, pas une table de pseudos.
  const ROLES = /^(?:seller|buyer|sender|receiver|recipient|from|to|origin|destination|user|owner|item|order|shipment|price|total|fees?|vendeur|acheteur|expediteur|destinataire|current|previous|next|data|meta|links|pagination)$/i;
  const signature = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().join(',') : null);
  // La SORTE d'une feuille — jamais sa valeur.
  function sorte(x) {
    if (x === null) return 'null';
    const t = typeof x;
    if (t === 'string') {
      if (x === '') return 'texte-vide';
      if (/^\d{1,30}$/.test(x)) return 'texte-chiffres';
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)) return 'texte-uuid';
      if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(x)) return 'texte-date';
      if (/^https?:\/\//i.test(x)) return 'texte-adresse';
      if (/^-?\d+(?:[.,]\d+)?$/.test(x)) return 'texte-nombre';
      if (/^[A-Z]{3}$/.test(x)) return 'texte-code3';
      return 'texte';
    }
    if (t === 'number') return Number.isInteger(x) ? 'entier' : 'nombre';
    if (t === 'boolean') return 'booleen';
    return 'autre';
  }
  function forme(v) {
    const out = [];
    const walk = (x, pre, prof) => {
      if (out.length >= MAX_FORME) return;
      const ici = pre || '(racine)';
      if (Array.isArray(x)) {
        out.push(`${ici}:liste[${Math.min(x.length, 9999)}]`);
        const o = x.find((e) => e != null);
        if (o !== undefined && prof < 7) walk(o, `${pre}[]`, prof + 1);
        return;
      }
      if (x && typeof x === 'object') {
        const ks = Object.keys(x);
        const noms = ks.map(nomCle);
        // Une TABLE (clés = identifiants ou pseudos) : on n'en garde que la forme d'une entrée, sous « # ».
        // … ou des valeurs toutes des objets de MÊME forme, sous des clés qui ne sont pas des rôles connus.
        const sigs = ks.length >= 2 ? ks.map((k) => signature(x[k])) : [];
        const homogene = sigs.length >= 2 && sigs[0] !== null && sigs.every((g) => g === sigs[0]) && !ks.every((k) => ROLES.test(k));
        // 5.700 (18 déc., mesuré : la commande de Kops a 55 champs, rangée « table[55] », ses NOMS restaient cachés) : un
        // ENREGISTREMENT d'une liste (« items[] ») dont TOUTES les clés sont des noms de champ garde ses noms jusqu'à 120 clés ;
        // une table de pseudos ou d'identifiants (clés « # ») reste une table.
        const plafond = /\[\]$/.test(pre) && ks.length && noms.every((n) => n !== '#') ? 120 : 40;
        if (ks.length > plafond || homogene || (ks.length && noms.every((n) => n === '#'))) {
          out.push(`${ici}:table[${Math.min(ks.length, 9999)}]`);
          if (prof < 7) walk(x[ks[0]], pre ? `${pre}.#` : '#', prof + 1);
          return;
        }
        out.push(`${ici}:objet`);
        if (prof < 7) ks.forEach((k, i) => walk(x[k], pre ? `${pre}.${noms[i]}` : noms[i], prof + 1));
        return;
      }
      out.push(`${ici}:${sorte(x)}`);
    };
    try { walk(v, '', 0); } catch (_) {}
    return [...new Set(out)].slice(0, MAX_FORME);
  }
  const APRES_NOM = /^(?:users?|members?|profiles?|profile|sellers?|buyers?|accounts?|comptes?|u|by|username|pseudo|login)$/;
  function chemin(url) {
    try {
      const u = new URL(String(url), location.href);
      if (!memeOutil(u.hostname)) return null;
      const segs = u.pathname.split('/').filter(Boolean).slice(0, 12);
      let apres = false;
      const p = segs.map((s) => {
        const garde = !apres && (/^[a-z][a-z_-]{0,29}$/.test(s) || /^v\d{1,2}$/.test(s)) ? s : ':x';
        apres = APRES_NOM.test(s);
        return garde;
      });
      const q = [...new Set([...u.searchParams.keys()].filter((k) => /^[A-Za-z_][\w.-]{0,29}$/.test(k)))].slice(0, 12).sort();
      return { hote: u.hostname.toLowerCase().slice(0, 80), chemin: '/' + p.join('/') + (q.length ? '?' + q.join('&') : '') };
    } catch (_) { return null; }
  }
  function operation(corps) {
    try {
      if (typeof corps !== 'string' || corps.length > 2e5 || corps[0] !== '{') return '';
      const op = JSON.parse(corps).operationName;
      return typeof op === 'string' && /^[A-Za-z_]\w{0,59}$/.test(op) ? op : '';
    } catch (_) { return ''; }
  }
  // Le chemin d'une adresse, réduit de la même façon, pour le CONTEXTE de la lecture (n'importe quel hôte que la page
  // interroge) : jamais rangé tel quel, il dit seulement « achats », « comptes », « messages »…
  function cheminCtx(url) {
    try {
      const u = new URL(String(url), location.href);
      let apres = false;
      return '/' + u.pathname.split('/').filter(Boolean).slice(0, 12).map((s) => { const g = !apres && /^[a-z][a-z_-]{0,29}$/.test(s) ? s : ':x'; apres = APRES_NOM.test(s); return g; }).join('/');
    } catch (_) { return ''; }
  }
  function relever(url, methode, statut, texteOuObjet, op, suite = false) {
    try {
      let d = texteOuObjet;
      if (typeof d === 'string') {
        if (d.length > MAX_OCTETS) return;
        let t = d.trim();
        // 5.577 : une trame WebSocket de type socket.io (« 42[…] ») : le préfixe numérique ôté.
        if (/^\d{1,3}[[{]/.test(t)) t = t.replace(/^\d{1,3}/, '');
        if (!(t[0] === '{' || t[0] === '[')) return;
        d = JSON.parse(t);
      }
      if (!d || typeof d !== 'object') return;
      // 5.577 (`kopscapte`) : les achats, comptes et conversations SÛRS — à chaque réponse, de N'IMPORTE QUEL hôte que la
      // PAGE de l'outil interroge elle-même (son API peut vivre ailleurs) ; jamais une valeur hors liste blanche.
      // 5.785 (`botstout`) : la page suivante D'ABORD (l'état de la liste part avec les achats de CETTE page).
      suivre(url, d, suite);   // 5.700 (`kopsrequetes`) : la page suivante, par la MÊME requête que la page
      const avant = achatsApi; capter(d, cheminCtx(url));
      if (achatsApi > avant && !suite && String(methode || 'GET').toUpperCase() === 'GET') apprendreAdresse(url);   // 5.817 : l'adresse de SES achats, demandée par la page
      const c = chemin(url);
      if (!c) { noterAilleurs(url); return; }
      if (envois >= MAX_ENVOIS) return;
      const f = forme(d);
      const m = String(methode || 'GET').toUpperCase().slice(0, 8);
      const sig = `${m} ${c.hote}${c.chemin} ${op} ${f.join('|')}`;
      if (vus.has(sig)) return;
      vus.add(sig); envois++;
      versRelais({ [ETIQ]: 1, hote: c.hote, chemin: c.chemin, methode: m, statut: Number(statut) || 0, op, forme: f }, location.origin);
    } catch (_) { /* une forme ratée ne touche jamais la page */ }
  }

  // ══ 5.577 (7 déc., `kopscapte`) — PHASE 2 : TOUT CAPTER, PAR LA PAGE ═════════════════════════════════════════════════
  // Julien (7 déc.) : « l'extension doit absolument tout capter sur Kops : les comptes connectés à Kops et pas à
  // l'extension, leurs achats, absolument tout ». La forme exacte n'est PAS encore mesurée chez lui : ce lecteur est
  // TOLÉRANT sur les NOMS (les noms de l'API Vinted que l'outil relaie très probablement, et leurs variantes) et STRICT
  // sur l'IDENTITÉ (docs/passation/2026-12-07-kops-tout-capter.md) :
  //   · un ACHAT n'est tiré que s'il porte SON identité Vinted : n° de transaction (`transaction_id`… ou
  //     `transaction.id` sous une commande) et/ou id d'article (`item_id`…, `item.id`, `item_ids`) ; sans elle ⇒ rien ;
  //   · c'est un achat : rôle acheteur dit, ou l'API / les clés parlent d'achats (la page aussi, pour un n° de
  //     transaction seulement — un article seul hors d'une réponse d'achats n'est jamais un achat) ; rôle vendeur ⇒ jamais ;
  //   · un montant d'une autre devise ⇒ écarté et compté (jamais converti) ; un montant sans devise dite, ou un nombre
  //     entier (euros ou centimes ? pas su) ⇒ gardé pour l'écran, `montantIncertain` : jamais posé comme prix d'achat ;
  //   · un COMPTE (le sien, dans l'outil) n'est tiré que d'une réponse ou d'une branche « accounts / comptes », ou de la
  //     branche `account` d'un achat : son pseudo, son identifiant Vinted (chiffres, sous un nom Vinted explicite —
  //     jamais l'`id` interne de l'outil), son état ; JAMAIS l'e-mail, un jeton, un mot de passe, la carte, l'adresse ;
  //   · une CONVERSATION n'apporte que le lien n° de transaction ⇒ n° de conversation (aucun message) ;
  //   · une réponse qui parle d'achats sans rien donner de sûr ⇒ `inconnue` (son chemin réduit, aucune valeur) pour la
  //     session suivante.
  // Tout est tiré ICI sur une liste blanche de noms ; le corps n'est jamais envoyé. Rien de l'autre personne : les
  // branches vendeur, utilisateur, destinataire, adresse de livraison, messages ne sont jamais parcourues.
  const ETIQ_A = '__vrmTiersAchats1';
  const NK = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const N = (l) => new Set(l);
  const K_TX = N(['transactionid', 'vintedtransactionid', 'vintedtxid', 'txid']);
  const INTERDIT = /^(?:sellers?|vendeurs?|users?|owners?|recipients?|destinataires?|addressedto|adresseea|adresse|address(?:es)?|shippingaddress|deliveryaddress|billingaddress|buyeraddress|useraddress|messages?|conversations?|chats?|counterpart|counterparty|oppositeuser|buyers?|acheteurs?|senders?|receivers?|expediteurs?|from|to|reviews?|feedbacks?|accounts?|comptes?|buyeraccount|vintedaccount|profiles?|cards?|payment|paymentmethod|tokens?|credentials?|session|auth)$/;
  const K_POINT = N(['pickuppoint', 'relaypoint', 'pointrelais', 'dropoffpoint', 'parcelshop', 'servicepoint', 'pickuplocation', 'pickupplace', 'relay']);
  const K_COMPTE = N(['account', 'buyeraccount', 'vintedaccount', 'compte']);
  const K_PRIX = N(['price', 'itemprice', 'priceamount', 'pricenumeric', 'prix']);
  const K_PRIX_C = N(['pricecents', 'priceincents', 'itempricecents']);
  const K_TOTAL = N(['total', 'totalprice', 'totalamount', 'totalpaid', 'amountpaid', 'totalpricenumeric', 'paidamount', 'totalpaye', 'totalitemprice']);
  const K_TOTAL_C = N(['totalcents', 'totalpricecents', 'totalamountcents', 'amountpaidcents']);
  const K_PROT = N(['servicefee', 'servicefeeamount', 'buyerprotectionfee', 'buyerprotection', 'protectionfee', 'buyerfee']);
  const K_HORS_PORT = N(['totalamountwithouttax']);
  const K_PORT = N(['shippingfee', 'shipmentprice', 'shippingprice', 'shippingcost', 'deliveryprice', 'postageprice', 'shippingamount']);
  const K_DEVISE = N(['pricecurrency', 'currency', 'currencycode', 'currencyiso', 'devise']);
  const K_MONTANT = N(['amount', 'value', 'montant', 'amountnumeric']);
  const K_TITRE = N(['title', 'itemtitle', 'titre']);
  const K_TAILLE = N(['size', 'sizetitle', 'sizelabel', 'taille']);
  const K_PHOTO = N(['photourl', 'imageurl', 'thumbnailurl', 'thumburl', 'photo', 'image', 'thumbnail', 'thumb', 'picture', 'photos', 'images']);
  const K_ITEM = N(['itemid', 'vinteditemid']);
  const K_ITEMS = N(['itemids']);
  const K_NB = N(['itemcount', 'itemscount', 'numberofitems', 'nbitems']);
  const K_FORMULATION = N(['statustitle', 'statusmessage', 'vintedstatus', 'vintedstatustitle']);
  const K_STATUT = N(['status', 'state', 'statuslabel', 'statustext', 'statut']);
  const K_GROUPE = N(['statusgroup', 'group', 'tab']);
  // 5.577 (7 déc.) Les CHAMPS MACHINE de l'état : le code de l'outil (texte) et le code Vinted (3 chiffres, sous un nom Vinted).
  const K_CODE_STATUT = N(['statuskey', 'statusslug', 'statuscode', 'statusid', 'statusenum', 'statustype', 'stage', 'orderstage', 'statusbucket', 'bucket', 'orderstatus', 'shipmentstatus']);
  // 5.700 (18 déc., mesuré dans SA ligne : 63 achats sur 68 avaient pour « statut » « Très bon état », « Bon état »…) : l'ÉTAT DE
  // L'ARTICLE (sa condition, `status` d'un article Vinted) n'est JAMAIS l'état d'une commande — refusé comme statut.
  const ETAT_ARTICLE = /^(?:neuf avec etiquette|neuf sans etiquette|tres bon etat|bon etat|satisfaisant|new with tags|new without tags|very good|good|satisfactory|nuevo con etiquetas|nuevo sin etiquetas|muy bueno|bueno|satisfactorio|nuovo con cartellino|nuovo senza cartellino|ottime|ottimo|buone|buono|discreto|neu mit etikett|neu ohne etikett|sehr gut|gut|zufriedenstellend)$/;
  const estEtatArticle = (v) => ETAT_ARTICLE.test(String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
  const K_CODE_VINTED = N(['vintedstatuscode', 'vintedstatus', 'vintedtransactionstatus', 'transactionstatus', 'transactionstatuscode', 'txstatus']);
  const K_COMMANDEE = N(['orderedat', 'orderdate', 'purchasedat', 'boughtat', 'createdat', 'paidat', 'date', 'commandele']);
  const K_EXPEDIEE = N(['shippedat', 'sentat']);
  const K_DISPO = N(['availableat', 'readyforpickupat', 'arrivedat', 'availableforpickupat']);
  const K_LIVREE = N(['deliveredat', 'receivedat', 'pickedupat']);
  const K_LIMITE = N(['deadline', 'pickupdeadline', 'dueat', 'deadlineat', 'expiresat', 'pickupuntil', 'pickupexpiresat', 'pickupduedate']);
  const K_TRANSP = N(['carrier', 'carriername', 'carriercode', 'shippingcarrier', 'transporteur', 'shippingprovider', 'carrierslug']);
  const K_SUIVI = N(['trackingnumber', 'trackingcode', 'trackingid', 'parcelnumber', 'tracking']);
  const K_CODE = N(['pickupcode', 'collectioncode', 'withdrawalcode', 'retrievalcode', 'codederetrait', 'pickuppin', 'pincode', 'parcelcollectioncode']);
  const K_CONV = N(['conversationid', 'threadid']);
  const K_ROLE = N(['role', 'side', 'userside', 'userrole', 'direction', 'ordertype', 'transactiontype']);
  // Le pseudo d'un compte : jamais `name` (un nom de personne), jamais un e-mail.
  const K_LOGIN = N(['login', 'username', 'pseudo', 'nickname', 'vintedlogin', 'vintedusername', 'vintedpseudo', 'vintedname', 'accountlogin', 'accountname', 'accountusername']);
  // L'identifiant VINTED d'un compte : sous un nom Vinted explicite seulement (l'`id` d'un objet de l'outil est le sien).
  const K_UID = N(['vinteduserid', 'vintedid', 'vintedaccountid', 'vinteduid', 'vintedmemberid', 'memberid', 'accountvinteduserid']);
  // 5.577 (7 déc., Julien : « si email pour dire quoi est relier a quoi ») : l'e-mail DU COMPTE (le sien, acheté), sous un
  // nom explicite, DANS l'objet du compte seulement — jamais celui d'un vendeur, d'un acheteur ou d'une conversation
  // (branches INTERDIT jamais lues). Adresse exacte, minuscules, sans espace ; sinon rien.
  const K_EMAIL = N(['email', 'mail', 'emailaddress', 'accountemail', 'vintedemail', 'loginemail', 'useremail']);
  const RE_EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;
  const emailDe = (v) => { if (typeof v !== 'string') return ''; const t = v.trim().toLowerCase(); return t.length <= 254 && !/\s/.test(t) && RE_EMAIL.test(t) ? t : ''; };
  const K_PNOM = N(['name', 'title', 'label', 'nom', 'displayname']);
  const K_PADR = N(['address', 'fulladdress', 'adresse', 'formattedaddress']);
  const RE_VEND = /^(?:seller|sell|sold|sale|sales|vendeur|vendeuse|vente|ventes)$/i;
  const RE_ACH = /^(?:buyer|buy|bought|purchase|purchases|purchased|acheteur|acheteuse|achat|achats)$/i;
  // 5.578 : un outil en français dit « commandes » pour ses achats — ces scripts ne tournent QUE sur les
  // outils de ses comptes d'ACHAT ; un rôle vendeur dit l'écarte toujours (RE_VEND).
  // 21 déc. (`kopstout`, mesuré : l'API d'achats de Kops vit sous `/api/buying/…` — `orders/scroll`, `inbox`, `accounts` —
  // et 100 commandes y étaient « pas un achat » faute du mot) : « buying » dit l'achat (un outil de vente dirait « selling »).
  const RE_CTX_ACHAT = /purchas|achat|bought|buying|commande/i;
  const RE_CTX_CMD = /order|purchas|achat|commande/i;
  const RE_CTX_COMPTES = /accounts|comptes|vinted_?accounts|(?:^|\/)account\/list/i;
  const RE_CTX_CONV = /conversation|inbox|message|thread|chat/i;
  // 5.753 (21 déc.) : Souk (souk.to) range à côté de ses commandes ses TENTATIVES d'achat (« Attempts » :
  // Autobuy / Autocop échoués, annulés, en attente de la banque, sans résultat), son FLUX d'annonces à acheter, ses alertes.
  // Rien de tout cela n'est un achat — même avec un n° de transaction (Vinted en ouvre un dès le paiement commencé). Le
  // contexte (chemin de l'API + noms des branches) ou un champ propre à une tentative ⇒ écarté « pas un achat ».
  // 5.753 : Souk n'est QU'UN outil d'achat (Autobuy / Autocop ; aucune vente) et appelle ses achats « Orders »
  // sous « Transactions ». Sur souk.to seulement, une commande qui porte un n° de transaction Vinted est un achat ; ses
  // tentatives restent écartées (ci-dessous, avant), un rôle vendeur aussi.
  const SOUK = DOMAINE === 'souk.to';
  const RE_CTX_ACHAT_SOUK = /(?:^|[^a-z])(?:orders?|transactions?)(?:[^a-z]|$)/i;
  const RE_CTX_PAS_ACHAT = /attempt|tentative|checkout|auto_?buy|auto_?cop|feed|alert|catalog|wishlist|favou?rite/i;
  const K_TENTATIVE = /^(?:attemptid|attemptstatus|attemptstate|attemptresult|attemptoutcome|attemptnumber|attemptedat)$/;
  const estTentative = (o) => Object.keys(o).some((k) => K_TENTATIVE.test(NK(k))) || ['type', 'kind', 'recordtype', 'entrytype'].some((n) => { const k = Object.keys(o).find((y) => NK(y) === n); return k && typeof o[k] === 'string' && /^(?:attempt|purchase_?attempt|checkout_?attempt|tentative)$/i.test(o[k].trim()); });
  const RE_INDICE = /transaction|tracking|purchase|achat|commande|order|parcel|shipment|colis|suivi/i;
  const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
  const txt = (v, max) => (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) ? String(v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const chiffres = (v, a = 5, b = 20) => { const t = typeof v === 'number' && Number.isSafeInteger(v) ? String(v) : typeof v === 'string' ? v.trim() : ''; return new RegExp(`^\\d{${a},${b}}$`).test(t) ? t : ''; };
  const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const pseudoDe = (v) => { const t = txt(v, 40); return RE_PSEUDO.test(t) && !/@/.test(t) ? t : ''; };
  // Une valeur sous l'un des noms, dans l'objet ou ses branches permises (profondeur bornée, jamais une branche INTERDIT).
  function prendre(o, noms, prof = 3, scalaire = false) {
    let file = [o];
    for (let p = 0; p <= prof && file.length; p++) {
      const suite = [];
      for (const x of file) {
        for (const k of Object.keys(x)) {
          const nk = NK(k), v = x[k];
          if (noms.has(nk) && v != null && v !== '' && !(scalaire && typeof v === 'object')) return { v, ou: x };
          if (INTERDIT.test(nk) || K_POINT.has(nk) || K_COMPTE.has(nk)) continue;
          if (objet(v)) suite.push(v);
          else if (Array.isArray(v) && v.length && objet(v[0]) && /^(?:items?|photos?|images?|parcels?|shipments?)$/.test(nk)) suite.push(v[0]);
        }
      }
      file = suite;
    }
    return null;
  }
  // Des euros ⇒ centimes ; `entier` vrai quand la valeur était un nombre ENTIER (euros ou centimes : pas su).
  const centimesDe = (v, enCentimes) => {
    if (typeof v === 'number' && Number.isFinite(v)) {
      const a = Math.abs(v);
      if (enCentimes) return Number.isSafeInteger(a) ? { c: a, entier: false } : null;
      return { c: Math.round(a * 100), entier: Number.isInteger(a) };
    }
    if (typeof v !== 'string') return null;
    let t = v.replace(/[\s  €]|eur(?:os?)?/gi, '').replace(/^[-−]/, '');
    if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(',', '.');
    t = t.replace(/^(\d+\.\d{2})0+$/, '$1');   // 5.817 (mesuré chez lui : « 9.0000 ») quatre décimales, les deux dernières nulles : les mêmes centimes
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    const c = enCentimes ? Number(t) : Math.round(Number(t) * 100);
    return Number.isSafeInteger(c) ? { c, entier: false } : null;
  };
  const deviseDe = (v) => { const t = txt(v, 8).toUpperCase(); return t === '€' || t === 'EURO' || t === 'EUROS' ? 'EUR' : /^[A-Z]{3}$/.test(t) ? t : ''; };
  // Un montant : { c, devise, entier } — la devise de l'objet montant, sinon celle posée à côté (même objet).
  function montant(o, noms, nomsC) {
    const lire = (r, enC) => {
      if (!r) return null;
      let v = r.v, devise = '';
      if (objet(v)) {
        const d = Object.keys(v).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(v[d]) : '';
        const ac = Object.keys(v).find((k) => /^(?:amountcents|cents|valuecents)$/.test(NK(k)));
        if (ac) { const c = centimesDe(v[ac], true); return c == null ? null : { c: c.c, devise, entier: false }; }
        const a = Object.keys(v).find((k) => K_MONTANT.has(NK(k))); v = a ? v[a] : undefined;
      }
      if (!devise && r.ou) { const d = Object.keys(r.ou).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(r.ou[d]) : ''; }
      if (!devise && typeof v === 'string' && /€/.test(v)) devise = 'EUR';
      const c = centimesDe(v, enC);
      return c == null ? null : { c: c.c, devise, entier: c.entier };
    };
    return lire(prendre(o, noms, 2), false) || (nomsC ? lire(prendre(o, nomsC, 2), true) : null);
  }
  const dateDe = (v) => {
    if (typeof v === 'number' && Number.isFinite(v) && v > 1e9) { const ms = v < 1e11 ? v * 1000 : v; const d = new Date(ms); return isNaN(d.getTime()) ? '' : d.toISOString(); }
    const s = txt(v, 40);
    if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return '';
    const ms = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T12:00:00Z' : s);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
  };
  const urlPhoto = (v) => {
    if (Array.isArray(v)) v = v[0];
    if (objet(v)) { const k = Object.keys(v).find((x) => /^(?:url|fullsizeurl|src|href|thumbnailurl)$/.test(NK(x))); v = k ? v[k] : ''; }
    const t = typeof v === 'string' ? v.trim() : '';
    return /^https:\/\/[^\s"'<>]{4,600}$/i.test(t) ? t : '';
  };
  const texteDe = (v, max) => { if (objet(v)) { const k = Object.keys(v).find((x) => K_PNOM.has(NK(x)) || /^(?:code|slug)$/.test(NK(x))); v = k ? v[k] : ''; } return txt(v, max); };
  const MORCEAUX = ['street', 'street1', 'line1', 'address1', 'addressline1', 'rue', 'zip', 'zipcode', 'postalcode', 'postcode', 'codepostal', 'city', 'ville', 'town'];
  const morceaux = (a) => MORCEAUX.map((n) => Object.keys(a).find((y) => NK(y) === n)).filter(Boolean).map((y) => txt(a[y], 80)).filter(Boolean).join(' ');
  // Le point relais : SEULEMENT sous une branche « point relais » (jamais l'adresse de livraison d'une personne).
  function pointDe(o) {
    let file = [o];
    for (let p = 0; p <= 3 && file.length; p++) {
      const suite = [];
      for (const x of file) for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if (K_POINT.has(nk) && v != null) {
          if (typeof v === 'string') return { nom: txt(v, 120), adr: '' };
          if (!objet(v)) continue;
          const kn = Object.keys(v).find((y) => K_PNOM.has(NK(y)));
          const ka = Object.keys(v).find((y) => K_PADR.has(NK(y)));
          const adr = ka && typeof v[ka] === 'string' ? txt(v[ka], 200) : ka && objet(v[ka]) ? txt(morceaux(v[ka]), 200) : txt(morceaux(v), 200);
          return { nom: kn ? txt(v[kn], 120) : '', adr };
        }
        if (INTERDIT.test(nk) || K_COMPTE.has(nk)) continue;
        if (objet(v)) suite.push(v);
      }
      file = suite;
    }
    const n = prendre(o, N(['pickuppointname', 'relaypointname', 'pointrelaisname', 'pickupname']), 2);
    const a = prendre(o, N(['pickuppointaddress', 'relaypointaddress', 'pickupaddress']), 2);
    return n || a ? { nom: n ? txt(n.v, 120) : '', adr: a ? txt(a.v, 200) : '' } : null;
  }
  // ══ 21 déc. (`kopstout` — Julien : « on capte également les points relais, enfin, on capte absolument tout de Kops ») ═════
  // Mesuré dans SA ligne (19 déc., ext. 5.693) : sur 95 achats lus, AUCUN point relais, aucun code de retrait, aucun prix,
  // aucun id d'article — la commande de Kops a 55 champs dont les NOMS ne tombaient pas dans les listes exactes ci-dessus.
  // On lit donc ces informations par MOTIF DE NOM (jamais par valeur), sur la commande et ses branches permises :
  //   · le POINT (relais ou consigne) : une branche « point » (K_POINT + pudo, locker, deliverypoint…) OU des champs à plat
  //     `pickup_point_name`, `relay_city`, `pudo_zip`… ⇒ nom, rue, code postal, ville, sorte, identifiant, horaires, transporteur ;
  //   · le mode de livraison (`delivery_type`, `shipping_method`…) ⇒ relais / consigne / domicile (le MOT, jamais l'adresse) ;
  //   · le QR de retrait (lien https seulement), le lien et l'étape du suivi, la date prévue, la date de mise à jour ;
  //   · le VENDEUR : son pseudo et son identifiant Vinted seuls (`seller_login`, `seller.login`) — jamais son nom ni son adresse ;
  //   · les montants sous des noms voisins (`item_price_eur`, `total_paid_cents`…) : les MÊMES règles de devise et d'incertitude ;
  //   · l'id d'article : `items[].item_id`, `product.item_id`, ou un lien vinted.xx/items/{id} (une identité, jamais un id interne) ;
  //   · `autres` : TOUT autre champ simple de la commande (nombre, oui/non, texte court sans « @ » ni lien), sous son nom réduit,
  //     sauf ce qui touche une personne (nom, adresse, téléphone, e-mail, carte, jeton, coordonnées, message) — 40 au plus.
  const PREF_POINT = '(?:pickuppoint|relaypoint|pointrelais|pointderetrait|dropoffpoint|deliverypoint|collectionpoint|parcelshop|servicepoint|pickuplocation|pickupplace|pudo|locker|relay|relais|point)';
  const SUF_POINT = { nom: '(?:name|title|label|nom)', rue: '(?:street|street1|addressline1|line1|address1|rue|address|fulladdress|formattedaddress|adresse)', cp: '(?:zip|zipcode|postalcode|postcode|codepostal|cp)', ville: '(?:city|town|ville|locality)', sorte: '(?:type|kind|category|sorte)', id: '(?:id|code|externalid|number|ref)', horaires: '(?:hours|openinghours|openinghour|schedule|horaires)', transporteur: '(?:carrier|carriername|provider|network|transporteur)' };
  const RE_PT_PLAT = Object.fromEntries(Object.entries(SUF_POINT).map(([k, s]) => [k, new RegExp(`^${PREF_POINT}${s}$`)]));
  const K_POINT2 = N(['pudo', 'locker', 'deliverypoint', 'collectionpoint', 'pointderetrait', 'pickuppointdetails', 'relaypointdetails', 'pickupspot', 'dropoff', 'destinationpoint']);
  const sorteMot = (v) => { const s = txt(v, 40).toLowerCase(); if (!s) return ''; if (/locker|consigne|casier|automat|box/.test(s)) return 'consigne'; if (/home|domicile|door|address|adresse/.test(s)) return 'domicile'; if (/relay|relais|pickup|pudo|shop|point|store|commerce/.test(s)) return 'relais'; return ''; };
  const horairesDe = (v) => { if (typeof v === 'string') return txt(v, 300); if (Array.isArray(v)) return v.slice(0, 7).map((x) => (typeof x === 'string' ? txt(x, 60) : objet(x) ? Object.values(x).filter((y) => typeof y === 'string' || typeof y === 'number').map((y) => txt(y, 30)).join(' ') : '')).filter(Boolean).join(' · ').slice(0, 300); return ''; };
  const cpDe = (v) => { const t = txt(v, 12).replace(/\s+/g, ''); return /^[0-9A-Z-]{4,10}$/i.test(t) ? t : ''; };
  function pointTout(o) {
    const p = { nom: '', rue: '', cp: '', ville: '', sorte: '', id: '', horaires: '', transporteur: '' };
    const lireBranche = (v) => {
      for (const k of Object.keys(v)) {
        const nk = NK(k), x = v[k];
        if (!p.nom && K_PNOM.has(nk)) p.nom = txt(x, 120);
        else if (!p.rue && /^(?:street|street1|addressline1|line1|address1|rue)$/.test(nk)) p.rue = txt(x, 120);
        else if (!p.rue && K_PADR.has(nk)) { if (typeof x === 'string') p.rue = txt(x, 200); else if (objet(x)) lireBranche(x); }
        else if (!p.cp && /^(?:zip|zipcode|postalcode|postcode|codepostal)$/.test(nk)) p.cp = cpDe(x);
        else if (!p.ville && /^(?:city|town|ville|locality)$/.test(nk)) p.ville = txt(x, 60);
        else if (!p.sorte && /^(?:type|kind|category|pointtype|sorte)$/.test(nk)) p.sorte = sorteMot(x);
        else if (!p.id && /^(?:id|pointid|code|externalid|ref|number)$/.test(nk) && (typeof x === 'string' || typeof x === 'number')) { const t = txt(x, 30); if (/^[A-Za-z0-9_-]{1,30}$/.test(t)) p.id = t; }
        else if (!p.horaires && /^(?:hours|openinghours|schedule|horaires)$/.test(nk)) p.horaires = horairesDe(x);
        else if (!p.transporteur && /^(?:carrier|carriername|provider|network|transporteur)$/.test(nk)) p.transporteur = texteDe(x, 60);
      }
    };
    // (1) une branche « point » (profondeur 3, jamais sous une branche interdite)
    let file = [o];
    for (let d = 0; d <= 3 && file.length && !p.nom && !p.rue; d++) {
      const suite = [];
      for (const x of file) for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if ((K_POINT.has(nk) || K_POINT2.has(nk)) && objet(v)) { lireBranche(v); if (p.nom || p.rue) break; continue; }
        if ((K_POINT.has(nk) || K_POINT2.has(nk)) && typeof v === 'string' && !p.nom) { p.nom = txt(v, 120); continue; }
        if (INTERDIT.test(nk) || K_COMPTE.has(nk)) continue;
        if (objet(v)) suite.push(v);
      }
      file = suite;
    }
    // (2) des champs À PLAT (`pickup_point_city`…) sur la commande et ses branches permises (livraison, envoi…)
    file = [o];
    for (let d = 0; d <= 2 && file.length; d++) {
      const suite = [];
      for (const x of file) for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if (INTERDIT.test(nk) || K_COMPTE.has(nk) || K_POINT.has(nk) || K_POINT2.has(nk)) continue;
        if (objet(v)) { suite.push(v); continue; }
        if (K_CODE.has(nk)) continue;                                         // `pickup_code` : le code de retrait, pas le point
        for (const [cle, re] of Object.entries(RE_PT_PLAT)) {
          if (p[cle] || !re.test(nk)) continue;
          if (cle === 'nom' || cle === 'rue' || cle === 'ville') p[cle] = txt(v, cle === 'nom' ? 120 : cle === 'rue' ? 200 : 60);
          else if (cle === 'cp') p.cp = cpDe(v);
          else if (cle === 'sorte') p.sorte = sorteMot(v);
          else if (cle === 'id') { const t = txt(v, 30); if (/^[A-Za-z0-9_-]{1,30}$/.test(t)) p.id = t; }
          else if (cle === 'horaires') p.horaires = horairesDe(v);
          else if (cle === 'transporteur') p.transporteur = texteDe(v, 60);
          break;
        }
      }
      file = suite;
    }
    // Une adresse d'une seule ligne « RUE, 75000 VILLE » : les morceaux seulement s'ils manquent (rien n'est inventé).
    if (p.rue && !p.cp && !p.ville) { const m = /^(.*?)[,\s]+(\d{5})[,\s]+(.+)$/.exec(p.rue); if (m) { p.rue = m[1].replace(/[,\s]+$/, ''); p.cp = m[2]; p.ville = m[3].trim(); } }
    return p.nom || p.rue || p.id ? p : null;
  }
  const K_LIVRAISON = N(['deliverytype', 'shippingtype', 'shipmenttype', 'deliverymethod', 'shippingmethod', 'shippingoption', 'deliveryoption', 'deliverymode', 'shippingmode', 'packagetype']);
  const K_QR = N(['qr', 'qrcode', 'qrcodeurl', 'qrurl', 'pickupqr', 'pickupqrcode', 'pickupqrurl', 'qrimage', 'qrimageurl', 'barcodeurl', 'pickupbarcodeurl']);
  const K_LIEN_SUIVI = N(['trackingurl', 'trackinglink', 'trackurl', 'trackingpage', 'trackingpageurl', 'carriertrackingurl']);
  const K_ETAPE_SUIVI = N(['trackingstatus', 'trackingstate', 'trackingstatuslabel', 'shipmentstatuslabel', 'parcelstatus', 'lasttrackingevent', 'lastevent', 'trackingevent', 'carrierstatus']);
  const K_PREVUE = N(['estimateddelivery', 'estimateddeliveryat', 'estimateddeliverydate', 'eta', 'expecteddeliveryat', 'expectedat', 'deliveryestimate']);
  const K_MAJ_CMD = N(['updatedat', 'lastupdatedat', 'modifiedat', 'syncedat', 'lastsyncedat', 'fetchedat']);
  const K_ANNULEE = N(['cancelledat', 'canceledat', 'refundedat']);
  const RE_PRIX_M = /^(?:item|product|article|buyer|unit)?(?:price|prix)(?:amount|value|eur|euros|numeric|paid|ttc)?$/;
  const RE_PRIX_MC = /^(?:item|product|article|buyer|unit)?(?:price|prix)(?:amount)?(?:cents|incents|centimes)$/;
  const RE_TOTAL_M = /^(?:total|grandtotal|totalpaid|amountpaid|paidamount|paid|buyertotal|ordertotal|orderamount|totalamount|totalprice|amounttotal|totalcharged|chargedamount|totalwithfees|totalttc)(?:eur|euros|amount|value|numeric)?$/;
  const RE_TOTAL_MC = /^(?:total|grandtotal|totalpaid|amountpaid|paidamount|buyertotal|ordertotal|orderamount|totalamount|totalprice|amounttotal|totalcharged|chargedamount)(?:cents|incents|centimes)$/;
  // Une valeur sous un nom qui suit un MOTIF (même parcours que `prendre`).
  function prendreMotif(o, re, prof = 2) {
    let file = [o];
    for (let p = 0; p <= prof && file.length; p++) {
      const suite = [];
      for (const x of file) for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if (re.test(nk) && v != null && v !== '') return { v, ou: x };
        if (INTERDIT.test(nk) || K_POINT.has(nk) || K_COMPTE.has(nk)) continue;
        if (objet(v)) suite.push(v);
        else if (Array.isArray(v) && v.length && objet(v[0]) && /^(?:items?|products?|parcels?|shipments?)$/.test(nk)) suite.push(v[0]);
      }
      file = suite;
    }
    return null;
  }
  function montantMotif(o, re, reC) {
    const lire = (r, enC) => {
      if (!r) return null;
      let v = r.v, devise = '';
      if (objet(v)) { const d = Object.keys(v).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(v[d]) : ''; const a = Object.keys(v).find((k) => K_MONTANT.has(NK(k))); v = a ? v[a] : undefined; }
      if (!devise && r.ou) { const d = Object.keys(r.ou).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(r.ou[d]) : ''; }
      if (!devise && typeof v === 'string' && /€/.test(v)) devise = 'EUR';
      // Un nom qui DIT l'euro (`…_eur`) vaut une devise dite.
      if (!devise && r.ou) { const kk = Object.keys(r.ou).find((k) => r.ou[k] === r.v); if (kk && /(?:eur|euros)$/.test(NK(kk))) devise = 'EUR'; }
      const c = centimesDe(v, enC);
      return c == null ? null : { c: c.c, devise, entier: c.entier };
    };
    return lire(prendreMotif(o, re, 2), false) || lire(prendreMotif(o, reC, 2), true);
  }
  // L'id d'article de la commande : `item_id` sous items[] / products[] / product, ou un lien vinted.xx/items/{id}.
  const RE_LIEN_ARTICLE = /^https:\/\/(?:www\.)?vinted\.[a-z.]{2,6}\/items\/(\d{4,20})(?:[-/?#]|$)/i;
  // ⚠️ La liste `items[]` ne vaut les articles d'UN achat que si l'objet porte SON n° de transaction : sans lui, c'est
  // l'enveloppe d'une page (`{ items: [commandes…], has_more }`) — un achat n'est jamais fait de la liste des commandes.
  function articlesDe(o, avecTx) {
    const out = [];
    const poser = (v) => { const i = chiffres(v, 4, 20); if (i && !out.includes(i)) out.push(i); };
    const lien = (v) => { const m = typeof v === 'string' ? RE_LIEN_ARTICLE.exec(v.trim()) : null; if (m) poser(m[1]); };
    const dans = (x) => { if (!objet(x)) return; for (const k of Object.keys(x)) { const nk = NK(k); if (K_ITEM.has(nk)) poser(x[k]); else if (/^(?:url|itemurl|link|href|vintedurl)$/.test(nk)) lien(x[k]); } };
    for (const k of Object.keys(o)) {
      const nk = NK(k), v = o[k];
      if (/^(?:itemurl|vinteditemurl|itemlink|vintedurl)$/.test(nk)) lien(v);
      if (avecTx && /^(?:items|products|articles|itemlist|orderitems)$/.test(nk) && Array.isArray(v)) for (const x of v.slice(0, 20)) dans(x);
      if (/^(?:product|article)$/.test(nk)) dans(v);
    }
    return out;
  }
  // Le vendeur : pseudo et identifiant Vinted SEULS (à plat, ou dans SA branche, sans rien y lire d'autre).
  function vendeurDe(o) {
    let login = '', id = '';
    for (const k of Object.keys(o)) {
      const nk = NK(k), v = o[k];
      if (!login && /^(?:sellerlogin|sellerusername|sellerpseudo|vendeur)$/.test(nk)) login = pseudoDe(v);
      else if (!id && /^(?:sellerid|sellervinteduserid|sellervintedid)$/.test(nk)) id = chiffres(v, 1, 20);
      else if (/^(?:seller|vendeur)$/.test(nk) && objet(v)) {
        for (const j of Object.keys(v)) { const nj = NK(j); if (!login && /^(?:login|username|pseudo)$/.test(nj)) login = pseudoDe(v[j]); else if (!id && /^(?:id|vinteduserid|userid)$/.test(nj)) id = chiffres(v[j], 1, 20); }
      }
    }
    return { login, id };
  }
  // `autres` : les champs simples qui restent, sous leur nom réduit ; jamais ce qui touche une personne ni un secret.
  const RE_PERSO = /(?:^|\.)(?:[a-z0-9]*(?:name|address|street|phone|mail|card|iban|token|secret|password|passwd|session|cookie|latitude|longitude|coord|birth|message|comment|firstname|lastname|postal|postcode|zip|city|town|recipient|customer)[a-z0-9]*|line\d|bic|auth[a-z0-9]*|lat|lng|lon|ip|ipaddress|dob|description|body|note|notes|text)(?:$|\.)/;
  const CONNUS = new Set([...K_TX, ...K_ITEM, ...K_ITEMS, ...K_PRIX, ...K_PRIX_C, ...K_TOTAL, ...K_TOTAL_C, ...K_PROT, ...K_PORT, ...K_DEVISE, ...K_TITRE, ...K_TAILLE, ...K_PHOTO, ...K_NB, ...K_FORMULATION, ...K_STATUT, ...K_GROUPE, ...K_CODE_STATUT, ...K_CODE_VINTED, ...K_COMMANDEE, ...K_EXPEDIEE, ...K_DISPO, ...K_LIVREE, ...K_LIMITE, ...K_TRANSP, ...K_SUIVI, ...K_CODE, ...K_CONV, ...K_ROLE, ...K_LIVRAISON, ...K_QR, ...K_LIEN_SUIVI, ...K_ETAPE_SUIVI, ...K_PREVUE, ...K_MAJ_CMD, ...K_ANNULEE]);
  const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function autresDe(o) {
    const out = {}; let n = 0;
    const walk = (x, pre, prof) => {
      for (const k of Object.keys(x)) {
        if (n >= 40) return;
        const nk = NK(k), v = x[k];
        if (!nk || nk.length > 40) continue;
        const chemin = pre ? `${pre}.${nk}` : nk;
        if (INTERDIT.test(nk) || K_COMPTE.has(nk) || K_POINT.has(nk) || K_POINT2.has(nk) || /^seller|^vendeur/.test(nk) || RE_PERSO.test(chemin)) continue;
        if (objet(v)) { if (prof < 1) walk(v, chemin, prof + 1); continue; }
        if (Array.isArray(v) || CONNUS.has(nk) || new RegExp(`^${PREF_POINT}`).test(nk) || RE_PRIX_M.test(nk) || RE_PRIX_MC.test(nk) || RE_TOTAL_M.test(nk) || RE_TOTAL_MC.test(nk)) continue;
        let val;
        if (typeof v === 'boolean') val = v;
        else if (typeof v === 'number' && Number.isFinite(v)) val = v;
        else if (typeof v === 'string') { const t = txt(v, 80); if (!t || /@|https?:|www\./i.test(t) || RE_UUID.test(t) || t.length > 80) continue; val = t; }
        else continue;
        out[chemin.slice(0, 60)] = val; n++;
      }
    };
    try { walk(o, '', 0); } catch (_) {}
    return n ? out : null;
  }
  // Un compte (le sien, dans l'outil) : pseudo, identifiant VINTED, état — rien d'autre n'est lu.
  function compteObjet(v) {
    if (!objet(v)) return null;
    let pseudo = '', id = '', etat = '', email = ''; const x = {};
    for (const k of Object.keys(v)) {
      const nk = NK(k);
      if (!pseudo && K_LOGIN.has(nk)) pseudo = pseudoDe(v[k]);
      else if (!id && K_UID.has(nk)) id = chiffres(v[k], 1, 20);
      else if (!email && K_EMAIL.has(nk)) email = emailDe(v[k]);
      else if (!etat && (nk === 'status' || nk === 'state' || nk === 'statut') && typeof v[k] === 'string') etat = txt(v[k], 30);
      // 21 déc. (`kopstout`) : le pays du compte (2 lettres), actif ou non, son nombre de commandes chez l'outil.
      else if (nk === 'countrycode' && typeof v[k] === 'string' && /^[A-Za-z]{2}$/.test(v[k].trim())) x.pays = v[k].trim().toUpperCase();
      else if ((nk === 'isactive' || nk === 'active') && typeof v[k] === 'boolean') x.actif = v[k];
      else if ((nk === 'ordercount' || nk === 'orderscount' || nk === 'purchasecount') && Number.isSafeInteger(v[k]) && v[k] >= 0 && v[k] < 1e6) x.nbCommandes = v[k];
      // 5.753 : la PHOTO de profil du compte (adresse https seule), sous un nom de photo explicite.
      else if (!x.photo && /^(?:photo|photourl|avatar|avatarurl|profilephoto|profilephotourl|profilepicture|picture|image|imageurl|vintedphoto|vintedavatar)$/.test(nk)) { const u = urlPhoto(v[k]); if (u) x.photo = u; }
    }
    return pseudo || id ? { pseudo, id, etat, email, ...x } : null;
  }
  // Le compte d'ACHAT d'un achat : seulement sa branche `account` (ou `account_login`…), au premier niveau.
  function compteDe(o) {
    for (const k of Object.keys(o)) {
      const nk = NK(k), v = o[k];
      if (K_COMPTE.has(nk) && objet(v)) {
        const c = compteObjet(v) || {};
        // Dans la branche du compte, l'`id` est celui du compte chez Vinted seulement si un nom Vinted le dit (K_UID).
        return { login: c.pseudo || '', id: c.id || '', email: c.email || '' };
      }
      if (K_COMPTE.has(nk) && typeof v === 'string') return { login: pseudoDe(v), id: '' };
    }
    const l = prendre(o, N(['accountlogin', 'accountname', 'accountusername', 'accountpseudo']), 1);
    const i = prendre(o, N(['accountid', 'vintedaccountid', 'accountvinteduserid']), 1);
    const e = prendre(o, N(['accountemail']), 1);
    return { login: l ? pseudoDe(l.v) : '', id: i ? chiffres(i.v, 1, 20) : '', email: e ? emailDe(e.v) : '' };
  }
  // Un objet ⇒ { rec } (un achat sûr), { ecarte: raison }, ou null (pas un achat qui se dit).
  function achatDe(o, ctxApi, ctxPage) {
    let tx = '';
    for (const k of Object.keys(o)) if (K_TX.has(NK(k))) { tx = chiffres(o[k]); if (tx) break; }
    if (!tx && objet(o.transaction) && RE_CTX_CMD.test(ctxApi)) tx = chiffres(o.transaction.id);
    const items = [];
    for (const k of Object.keys(o)) if (K_ITEM.has(NK(k))) { const i = chiffres(o[k], 4, 20); if (i && !items.includes(i)) items.push(i); }
    if (objet(o.item)) { const i = chiffres(o.item.id, 4, 20); if (i && !items.includes(i)) items.push(i); }
    for (const i of articlesDe(o, !!tx)) if (!items.includes(i)) items.push(i);   // 21 déc. (`kopstout`)
    for (const k of Object.keys(o)) if (K_ITEMS.has(NK(k)) && Array.isArray(o[k])) for (const x of o[k].slice(0, 20)) { const i = chiffres(x, 4, 20); if (i && !items.includes(i)) items.push(i); }
    if (!tx && !items.length) return null;
    if (RE_CTX_PAS_ACHAT.test(ctxApi) || estTentative(o)) return { ecarte: 'pas-un-achat', tx, items };   // 5.753
    let role = '';
    for (const k of Object.keys(o)) if (K_ROLE.has(NK(k)) && typeof o[k] === 'string') { role = o[k].trim(); break; }
    // 5.584 (`bilanlecture`) : l'écarté garde SES identités (chiffres seuls), pour que la page le marque « écarté » — jamais rangé.
    if (RE_VEND.test(role)) return { ecarte: 'vente', tx, items };
    // Un article SEUL (sans n° de transaction) n'est un achat que si l'API ou les clés le disent (jamais la page seule :
    // une page « Achats » charge aussi des listes d'articles à vendre).
    const achatDit = RE_ACH.test(role) || RE_CTX_ACHAT.test(ctxApi) || (tx && RE_CTX_ACHAT.test(ctxPage)) || (SOUK && !!tx && RE_CTX_ACHAT_SOUK.test(ctxApi + ' ' + ctxPage));
    if (!achatDit) return { ecarte: 'pas-un-achat', tx, items };
    let prix = montant(o, K_PRIX, K_PRIX_C) || montantMotif(o, RE_PRIX_M, RE_PRIX_MC), total = montant(o, K_TOTAL, K_TOTAL_C) || montantMotif(o, RE_TOTAL_M, RE_TOTAL_MC);
    const dv = prendre(o, K_DEVISE, 0);
    // 5.817 : l'outil donne aussi `total_amount_without_tax` = article + protection, SANS le port (mesuré : toujours moins que le reçu payé). Il sert
    // seulement à savoir ce que dit `price_amount` : l'article seul, ou plus. Jamais montré comme le total payé.
    const hors = montant(o, K_HORS_PORT), protH = montant(o, K_PROT);
    if (prix && hors && protH && !prix.entier && hors.c > protH.c && prix.c !== hors.c - protH.c && prix.c >= hors.c) { if (!total && prix.c > hors.c) total = { ...prix }; prix = { ...prix, c: hors.c - protH.c }; }
    const deviseAchat = dv ? deviseDe(dv.v) : '';
    const devises = [prix, total].filter(Boolean).map((m) => m.devise || deviseAchat);
    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise', tx, items };
    const prot = montant(o, K_PROT), port = montant(o, K_PORT);
    const eur = (m) => (m && (!(m.devise || deviseAchat) || (m.devise || deviseAchat) === 'EUR') ? m.c : null);
    // Un montant est SÛR s'il porte « EUR » (ou €) et n'est pas un nombre entier ambigu ; sinon il n'est que montré.
    const incertain = [prix, total].filter(Boolean).some((m) => m.entier || !(m.devise || deviseAchat));
    const g = (noms, f, prof = 3, s = true) => { const r = prendre(o, noms, prof, s); return r ? f(r.v) : ''; };
    let nb = 0; { const r = prendre(o, K_NB, 2); if (r && Number.isInteger(Number(r.v)) && Number(r.v) > 0 && Number(r.v) < 1000) nb = Number(r.v); }
    if (!nb && Array.isArray(o.items) && o.items.length > 1) nb = o.items.length;
    const pt = (() => { const t = pointTout(o); if (t) return t; const a = pointDe(o); return a ? { nom: a.nom, rue: a.adr } : {}; })();
    const vd = vendeurDe(o);
    const cpt = compteDe(o);
    const rec = {
      cle: tx ? 'tx:' + tx : 'item:' + items[0], tx, items,
      compte: cpt.login, compteId: cpt.id,
      role: RE_ACH.test(role) ? 'acheteur' : '',
      titre: g(K_TITRE, (v) => txt(v, 200)),
      tailles: (() => { const t = g(K_TAILLE, (v) => texteDe(v, 20), 3, false); return t ? [t] : []; })(),
      photo: g(K_PHOTO, urlPhoto, 3, false),
      nb: nb || 1,
      prixC: eur(prix), totalC: eur(total), protectionC: eur(prot), portC: eur(port), devise: 'EUR',
      montantIncertain: incertain || undefined,
      formulation: g(K_FORMULATION, (v) => (estEtatArticle(v) ? '' : txt(v, 160))), statut: g(K_STATUT, (v) => (typeof v === 'string' && !estEtatArticle(v) ? txt(v, 80) : '')), groupe: g(K_GROUPE, (v) => (typeof v === 'string' ? txt(v, 60) : ''), 1),
      codeStatut: g(K_CODE_STATUT, (v) => (typeof v === 'string' && /^[A-Za-z][A-Za-z0-9_-]{1,39}$/.test(v.trim()) ? v.trim() : ''), 1),
      statutCode: g(K_CODE_VINTED, (v) => { const n = typeof v === 'number' ? v : /^\d{3}$/.test(String(v).trim()) ? Number(String(v).trim()) : NaN; return Number.isInteger(n) && n >= 100 && n <= 999 ? n : ''; }, 1),
      commandee: g(K_COMMANDEE, dateDe, 1), expediee: g(K_EXPEDIEE, dateDe), disponible: g(K_DISPO, dateDe), livree: g(K_LIVREE, dateDe), limite: g(K_LIMITE, dateDe),
      transporteur: g(K_TRANSP, (v) => texteDe(v, 60), 3, false),
      suivi: g(K_SUIVI, (v) => { const t = txt(v, 40).replace(/\s+/g, '').toUpperCase(); return /^[A-Z0-9-]{6,40}$/.test(t) ? t : ''; }),
      point: pt.nom || '', adressePoint: [pt.rue, [pt.cp, pt.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      // 21 déc. (`kopstout`) le point EN MORCEAUX, sa sorte, son identifiant, ses horaires, son transporteur ; le mode de livraison.
      ruePoint: pt.rue || '', cpPoint: pt.cp || '', villePoint: pt.ville || '', typePoint: pt.sorte === 'domicile' ? '' : pt.sorte || '', idPoint: pt.id || '', horairesPoint: pt.horaires || '', transporteurPoint: pt.transporteur || '',
      livraison: g(K_LIVRAISON, sorteMot, 2),
      qrRetrait: g(K_QR, (v) => { const t = typeof v === 'string' ? v.trim() : objet(v) && typeof v.url === 'string' ? v.url.trim() : ''; return /^https:\/\/[^\s"'<>]{4,600}$/i.test(t) ? t : ''; }, 3, false),
      lienSuivi: g(K_LIEN_SUIVI, (v) => { const t = typeof v === 'string' ? v.trim() : ''; return /^https:\/\/[^\s"'<>]{4,600}$/i.test(t) ? t : ''; }),
      etapeSuivi: g(K_ETAPE_SUIVI, (v) => (typeof v === 'string' && !/@/.test(v) ? txt(v, 120) : objet(v) ? texteDe(v, 120) : ''), 3, false),
      prevueLe: g(K_PREVUE, dateDe), majLe: g(K_MAJ_CMD, dateDe, 1), annuleeLe: g(K_ANNULEE, dateDe),
      vendeur: vd.login, vendeurId: vd.id,
      autres: autresDe(o),
      codeRetrait: g(K_CODE, (v) => { const t = txt(objet(v) ? v.code : v, 30); return /^[A-Za-z0-9]{3,24}$/.test(t) ? t : ''; }, 3, false),
      conv: g(K_CONV, (v) => chiffres(v, 5, 20), 2),
    };
    if (!tx) delete rec.tx;
    // 30 déc. (`kopstout2`) : l'identifiant de la commande CHEZ L'OUTIL (uuid de Kops, jamais envoyé) ⇒ SON n° de transaction, en mémoire
    // de la page seulement : il sert à reconnaître l'adresse de détail que la page demande, et à la redemander pour CETTE commande.
    if (LM && tx && typeof o.id === 'string' && /^[0-9a-f][0-9a-f-]{7,39}$/i.test(o.id)) { idOutilDeTx.set(tx, o.id.toLowerCase()); txDeIdOutil.set(o.id.toLowerCase(), tx); }
    for (const k of Object.keys(rec)) if (rec[k] === '' || rec[k] == null || (Array.isArray(rec[k]) && !rec[k].length)) delete rec[k];
    return { rec, compteEmail: cpt.email || '' };
  }
  // Toute la réponse : achats (un achat n'est pas cherché DANS un achat), comptes, liens conversation ⇒ transaction.
  function capterDe(d, cheminApi) {
    const recs = [], comptes = [], convs = [], ecartes = {}, ecartesIds = [];
    let noeuds = 0;
    const page = String(location.pathname || '');
    const ctxComptes = RE_CTX_COMPTES.test(cheminApi);
    const walk = (x, cles, prof, sousComptes) => {
      if (noeuds++ > 20000 || prof > 9 || recs.length >= 500) return;
      if (Array.isArray(x)) { for (const e of x.slice(0, 1000)) if (e && typeof e === 'object') walk(e, cles, prof + 1, sousComptes); return; }
      if (!objet(x)) return;
      const ctxApi = cles.join('/') + ' ' + cheminApi;
      const r = achatDe(x, ctxApi, page);
      if (r && r.rec) { recs.push(r.rec); if (r.rec.compte || r.rec.compteId) comptes.push({ pseudo: r.rec.compte || '', id: r.rec.compteId || '', etat: '', email: r.compteEmail || '' }); return; }
      if (r && r.ecarte) { ecartes[r.ecarte] = (ecartes[r.ecarte] || 0) + 1; if (ecartesIds.length < 100 && (r.tx || (r.items && r.items.length))) ecartesIds.push({ tx: r.tx || '', items: (r.items || []).slice(0, 3), raison: r.ecarte }); return; }
      if (sousComptes && comptes.length < 500) { const c = compteObjet(x); if (c && c.pseudo) { comptes.push(c); return; } }
      for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if (!v || typeof v !== 'object') continue;
        // La liste des COMPTES de l'outil (sous « accounts / comptes ») : chaque entrée est un compte, rien d'autre n'est lu.
        if (/^(?:accounts|comptes|vintedaccounts)$/.test(nk)) { walk(v, cles, prof + 1, true); continue; }
        // 18 déc. (mesuré : `/api/buying/accounts/:x/scroll` rend `{ items: [ {username, vinted_user_id…} ], has_more }`) :
        // sous une adresse de COMPTES, l'enveloppe de liste (`items`, `data`, `results`) garde le contexte « comptes ».
        if (sousComptes && Array.isArray(v) && /^(?:items|data|results|list|rows|entries)$/.test(nk)) { walk(v, cles, prof + 1, true); continue; }
        if (INTERDIT.test(nk)) continue;
        walk(v, cles.concat(/^[A-Za-z_]{1,40}$/.test(k) ? [k] : []), prof + 1, false);
      }
    };
    try { walk(d, [], 0, ctxComptes); } catch (_) {}
    // Les conversations : le seul lien n° de transaction ⇒ n° de conversation (aucun message, aucun pseudo).
    if (RE_CTX_CONV.test(cheminApi) || RE_CTX_CONV.test(page)) {
      let n2 = 0;
      const walkC = (x, prof) => {
        if (n2++ > 20000 || prof > 6 || convs.length >= 500) return;
        if (Array.isArray(x)) { for (const e of x.slice(0, 1000)) walkC(e, prof + 1); return; }
        if (!objet(x)) return;
        let tx = '', conv = '';
        for (const k of Object.keys(x)) { const nk = NK(k); if (!tx && K_TX.has(nk)) tx = chiffres(x[k]); if (!conv && (K_CONV.has(nk) || (nk === 'id' && RE_CTX_CONV.test(cheminApi)))) conv = chiffres(x[k]); }
        if (!tx && objet(x.transaction)) tx = chiffres(x.transaction.id);
        if (tx && conv && tx !== conv) { convs.push({ cle: 'tx:' + tx, conv }); return; }
        for (const k of Object.keys(x)) { if (/^(?:messages?|body|text|content)$/.test(NK(k))) continue; const v = x[k]; if (v && typeof v === 'object') walkC(v, prof + 1); }
      };
      try { walkC(d, 0); } catch (_) {}
    }
    // 5.700 (18 déc., `kopsmessages` — Julien : « dans les messages, je veux retrouver la partie Kops avec les différents
    // comptes ») LES CONVERSATIONS de ses comptes d'achat, telles que la PAGE les reçoit (forme MESURÉE le 18 déc. dans SA
    // ligne de forme : /api/buying/inbox/scroll → items[] { id, account_id, account_username, description, unread, updated_at,
    // item_count, opposite_user { id, login, photo }, item_photos[], stage }). Une conversation = SON n° Vinted (chiffres) ;
    // le compte = le pseudo EXACT que l'outil écrit ; l'autre personne = son pseudo seul (jamais son e-mail, son adresse) ;
    // le texte = l'aperçu du dernier message que la page montre (300 caractères au plus). Rien d'autre n'est lu.
    const discussions = [];
    if (RE_CTX_CONV.test(cheminApi) || RE_CTX_CONV.test(page)) {
      let n3 = 0;
      const walkD = (x, prof) => {
        if (n3++ > 20000 || prof > 5 || discussions.length >= 500) return;
        if (Array.isArray(x)) { for (const e of x.slice(0, 1000)) walkD(e, prof + 1); return; }
        if (!objet(x)) return;
        const dsc = discussionDe(x);
        if (dsc) { discussions.push(dsc); return; }
        for (const k of Object.keys(x)) { const nk = NK(k); if (INTERDIT.test(nk) || /^(?:body|text|content|description)$/.test(nk)) continue; const v = x[k]; if (v && typeof v === 'object') walkD(v, prof + 1); }
      };
      try { walkD(d, 0); } catch (_) {}
    }
    // 21 déc. (`kopsretours`) LE DÉTAIL d'une conversation (un objet qui porte SON n° ET sa liste `messages`) : l'état de la
    // transaction, les événements datés, le nombre de messages, et le RETOUR à faire (date limite LUE, transporteur, point, bordereau).
    const details = [];
    if (RE_CTX_CONV.test(cheminApi) || RE_CTX_CONV.test(page)) {
      let n4 = 0;
      const walkT = (x, prof) => {
        if (n4++ > 5000 || prof > 4 || details.length >= 20) return;
        if (Array.isArray(x)) { for (const e of x.slice(0, 50)) walkT(e, prof + 1); return; }
        if (!objet(x)) return;
        const dt = detailDe(x);
        if (dt) { details.push(dt); return; }
        for (const k of Object.keys(x)) { const nk = NK(k); if (INTERDIT.test(nk) && !/^(?:conversations?|chats?)$/.test(nk)) continue; const v = x[k]; if (v && typeof v === 'object') walkT(v, prof + 1); }
      };
      try { walkT(d, 0); } catch (_) {}
    }
    return { recs, comptes, convs, ecartes, ecartesIds, discussions, details };
  }
  // ── 21 déc. (`kopsretours`, Julien : captures de la messagerie de Kops) LE DÉTAIL D'UNE CONVERSATION ──────────────────────
  // Identité : le n° de la conversation (chiffres) et, s'il est dit, le n° de transaction — jamais un titre. Les événements
  // (messages de statut / d'action de Vinted que l'outil relaie) : titre et sous-titre courts, datés. Les messages d'une
  // personne : JAMAIS leur texte (seulement leur nombre ; l'aperçu de la liste reste la seule phrase sortie). Le retour : la date limite d'un nom
  // qui la dit (`return_deadline`…), sinon la phrase « Retourne la commande avant le 28 déc. » d'un événement daté (l'année de
  // l'événement, jamais devinée autrement) ; le bordereau : un lien https sous un nom de bordereau de retour, ou l'action
  // « télécharger » d'un événement de retour. Rien n'est envoyé à Kops ni à Vinted.
  const MOIS_FR = { janv: 0, jan: 0, fevr: 1, fev: 1, feb: 1, mars: 2, mar: 2, avr: 3, apr: 3, mai: 4, may: 4, juin: 5, jun: 5, juil: 6, jul: 6, aout: 7, aug: 7, sept: 8, sep: 8, oct: 9, nov: 10, dec: 11 };
  const sansAccent = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const RE_RETOUR_TXT = /(?:retourn\w*|renvo\w*|return)\b[^.]{0,60}?\b(?:avant|d'ici|au plus tard|before|by)\s+(?:le\s+)?(\d{1,2})(?:er)?\s+([a-z]{3,9})\.?(?:\s+(\d{4}))?/;
  function limiteDeTexte(t, atIso) {
    const m = RE_RETOUR_TXT.exec(sansAccent(t)); if (!m) return '';
    const j = Number(m[1]); const mo = MOIS_FR[m[2]] != null ? MOIS_FR[m[2]] : MOIS_FR[m[2].slice(0, 4)] != null ? MOIS_FR[m[2].slice(0, 4)] : MOIS_FR[m[2].slice(0, 3)];
    if (!(j >= 1 && j <= 31) || mo == null) return '';
    let an = m[3] ? Number(m[3]) : NaN;
    const at = Date.parse(atIso || '');
    if (!Number.isFinite(an)) { if (!Number.isFinite(at)) return ''; const ref = new Date(at); an = ref.getUTCFullYear(); if (Date.UTC(an, mo, j, 23, 59) < at - 86400000) an += 1; }
    const ms = Date.UTC(an, mo, j, 22, 59);   // la fin du jour à Paris (heure d'hiver), jamais une heure inventée plus tôt
    if (Number.isFinite(at) && (ms < at - 86400000 || ms > at + 90 * 86400000)) return '';
    return `${an}-${String(mo + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
  }
  const RE_NOM_TRANSP = /mondial\s*relay|chronopost|relais\s*colis|vinted\s*go|colissimo|la\s*poste|\bdpd\b|inpost|\bups\b|\bgls\b|shop2shop/i;
  const RE_LITIGE = /litige|probl[eè]me apr[eè]s|probleme apres|dispute|reclamation|réclamation|claim|issue after/i;
  const lienHttps = (v) => { const t = txt(v, 600); return /^https:\/\/[^\s"'<>]{4,600}$/i.test(t) ? t : ''; };
  function detailDe(x) {
    const km = Object.keys(x).find((y) => /^(?:messages|conversationmessages|thread)$/.test(NK(y)) && Array.isArray(x[y]));
    if (!km) return null;
    const conv = chiffres(x.id, 5, 20) || (() => { const k = Object.keys(x).find((y) => K_CONV.has(NK(y))); return k ? chiffres(x[k], 5, 20) : ''; })();
    if (!conv) return null;
    const r = { conv };
    const tro = objet(x.transaction) ? x.transaction : null;
    { const ktx = Object.keys(x).find((y) => K_TX.has(NK(y))); const t = ktx ? chiffres(x[ktx]) : tro ? chiffres(tro.id) : ''; if (t && t !== conv) r.tx = t; }
    { const src = tro || x; const k = Object.keys(src).find((y) => /^(?:statustitle|statustext|statuslabel|transactionstatustitle|status)$/.test(NK(y)) && typeof src[y] === 'string'); if (k) { const t = txt(src[k], 80); if (t && !/@/.test(t)) r.statut = t; } }
    { const kc = Object.keys(x).find((y) => /^(?:accountusername|accountlogin|accountpseudo|accountname)$/.test(NK(y))); if (kc) { const c = pseudoDe(x[kc]); if (c) r.compte = c; } }
    const evenements = [];
    let nbMsg = 0;
    let lien = '', transporteur = '', point = '', limite = '';
    const lirePrim = (o, prof) => {   // les noms du RETOUR (à plat ou dans une branche « return… »), hors messages
      if (!objet(o) || prof > 3) return;
      for (const k of Object.keys(o)) {
        const nk = NK(k), v = o[k];
        if (/^(?:messages|conversationmessages|thread)$/.test(nk) || INTERDIT.test(nk)) continue;
        const ret = /return|retour/.test(nk);
        if (ret && !limite && /deadline|due|until|before|limit|expires?|avant/.test(nk)) limite = (dateDe(v) || '').slice(0, 10);
        if (ret && !lien && /label|bordereau|etiquette|pdf|url|link/.test(nk)) lien = lienHttps(v);
        if (ret && !transporteur && /carrier|transporteur|shipping|provider/.test(nk) && typeof v === 'string') { const t = txt(v, 40); if (RE_NOM_TRANSP.test(t)) transporteur = t; }
        if (ret && !point && /point|pickup|dropoff|relay|relais/.test(nk) && typeof v === 'string') { const t = txt(v, 80); if (t && !/@/.test(t)) point = t; }
        if (objet(v) && prof < 3) lirePrim(v, prof + 1);
      }
    };
    lirePrim(x, 0);
    for (const m of x[km].slice(-80)) {
      if (!objet(m)) continue;
      const e = objet(m.entity) ? m.entity : m;
      const type = sansAccent(txt(m.entity_type || m.entityType || m.type || e.type || '', 30));
      const atv = m.created_at_ts != null ? m.created_at_ts : m.created_at != null ? m.created_at : m.createdAt != null ? m.createdAt : e.created_at;
      const at = typeof atv === 'number' ? dateDe(atv) : dateDe(atv);
      const systeme = /status|action|system|event|info/.test(type) || (!!(e.title || e.subtitle) && !e.body);
      if (systeme) {
        const titre = txt(e.title || e.body || '', 160), sous = txt(e.subtitle || e.description || '', 160);
        if (!titre && !sous) continue;
        const ev = {}; if (at) ev.at = at; if (titre && !/@/.test(titre)) ev.titre = titre; if (sous && !/@/.test(sous)) ev.sous = sous;
        if (!ev.titre && !ev.sous) continue;
        evenements.push(ev);
        const phrase = `${titre} ${sous}`;
        if (/retourn|renvo|return/i.test(sansAccent(phrase))) {
          if (!limite) limite = limiteDeTexte(phrase, at);
          if (!transporteur) { const mt = RE_NOM_TRANSP.exec(phrase); if (mt) transporteur = mt[0]; }
          const acts = Array.isArray(e.actions) ? e.actions : Array.isArray(m.actions) ? m.actions : [];
          for (const a of acts.slice(0, 6)) if (objet(a) && !lien) { const u = lienHttps(a.url || a.link || a.href || ''); if (u && /label|bordereau|download|telecharg|pdf/i.test(sansAccent(`${a.action || ''} ${a.title || ''} ${u}`))) lien = u; }
        }
        if (RE_LITIGE.test(phrase)) r.litige = true;
        continue;
      }
      // Un message d'une personne : JAMAIS sorti de la page (règle des messages de l'outil, audit-kops-capte « un secret
      // posté par la page ») — seul l'aperçu de la LISTE (`texte`, 300 caractères) l'est déjà. Compté, rien d'autre.
      nbMsg++;
    }
    if (r.statut && RE_LITIGE.test(r.statut)) r.litige = true;
    if (evenements.length) r.evenements = evenements.slice(-30);
    if (nbMsg) r.nbMessages = Math.min(nbMsg, 999);
    if (limite || lien) {
      r.retour = {}; if (limite) r.retour.limite = limite; if (lien) r.retour.lien = lien; if (transporteur) r.retour.transporteur = transporteur; if (point) r.retour.point = point;
      if (lien) liensRetour.set(lien, { tx: r.tx || '', conv });
    }
    try { const u = new URL(location.href); if (memeOutil(u.hostname)) r.page = u.origin + u.pathname; } catch (_) {}
    return r.evenements || r.statut || r.retour ? r : null;
  }
  const liensRetour = new Map();   // lien du bordereau de retour LU ⇒ { tx, conv } (identité pour son PDF, si la PAGE le télécharge)
  const K_APERCU = N(['description', 'lastmessage', 'lastmessagebody', 'lastmessagetext', 'preview', 'snippet', 'excerpt']);
  const K_NONLU = N(['unread', 'isunread', 'hasunread']);
  const K_MAJ = N(['updatedat', 'lastmessageat', 'lastmessagedate', 'lastactivityat']);
  const K_ETAPE = N(['stage', 'conversationstage', 'phase']);
  function discussionDe(x) {
    const id = chiffres(x.id, 5, 20) || (() => { const k = Object.keys(x).find((y) => K_CONV.has(NK(y))); return k ? chiffres(x[k], 5, 20) : ''; })();
    if (!id) return null;
    const ou = Object.keys(x).find((y) => /^(?:oppositeuser|counterpart|counterparty|interlocutor|otheruser)$/.test(NK(y)));
    const kc = Object.keys(x).find((y) => /^(?:accountusername|accountlogin|accountpseudo|accountname)$/.test(NK(y)));
    // Une conversation se DIT : l'autre personne nommée, ou le compte de l'outil nommé à côté d'un aperçu / d'une date.
    const kap = Object.keys(x).find((y) => K_APERCU.has(NK(y)));
    const kmaj = Object.keys(x).find((y) => K_MAJ.has(NK(y)));
    if (!(ou && objet(x[ou])) && !(kc && (kap || kmaj))) return null;
    const autre = ou && objet(x[ou]) ? x[ou] : {};
    const kl = Object.keys(autre).find((y) => /^(?:login|username|pseudo)$/.test(NK(y)));
    const r = { id, compte: kc ? pseudoDe(x[kc]) : '', autre: kl ? pseudoDe(autre[kl]) : '', autreId: chiffres(autre.id, 1, 20) };
    if (kap && typeof x[kap] === 'string') { const t = txt(x[kap], 300); if (t && !/@/.test(t)) r.texte = t; }
    const knl = Object.keys(x).find((y) => K_NONLU.has(NK(y))); if (knl && typeof x[knl] === 'boolean') r.nonLu = x[knl];
    if (kmaj) r.maj = dateDe(x[kmaj]);
    const kn = Object.keys(x).find((y) => K_NB.has(NK(y))); if (kn && Number.isSafeInteger(x[kn]) && x[kn] > 0 && x[kn] < 1000) r.nb = x[kn];
    const ke = Object.keys(x).find((y) => K_ETAPE.has(NK(y))); if (ke && typeof x[ke] === 'string' && /^[a-z][a-z_]{1,29}$/.test(x[ke])) r.etape = x[ke];
    const kp = Object.keys(x).find((y) => /^(?:itemphotos|photos|itemphoto|photo)$/.test(NK(y))); if (kp) { const u = urlPhoto(x[kp]); if (u) r.photo = u; }
    const kf = Object.keys(x).find((y) => NK(y) === 'isphantom'); if (kf && x[kf] === true) r.fantome = true;
    // 21 déc. (`kopsretours`) : la conversation MASQUÉE dans l'outil (« Masquées ») — un booléen dit, jamais déduit.
    const km = Object.keys(x).find((y) => /^(?:hidden|ishidden|archived|isarchived|masquee|muted)$/.test(NK(y))); if (km && typeof x[km] === 'boolean') r.masquee = x[km];
    const ktx = Object.keys(x).find((y) => K_TX.has(NK(y))); if (ktx) { const t = chiffres(x[ktx]); if (t) r.tx = t; }
    for (const k of Object.keys(r)) if (r[k] === '' || r[k] == null) delete r[k];
    return r;
  }
  const connus = new Map();   // n° de suivi / n° de transaction ⇒ clé (pour le complément lu à l'écran)
  let achatsApi = 0;          // 5.700 : achats tirés des RÉPONSES sur cette page (l'écran n'est alors qu'un complément)
  const inconnuesVues = new Set();
  function capter(d, cheminApi) {
    const { recs, comptes, convs, ecartes, ecartesIds, discussions, details } = capterDe(d, cheminApi);
    if (recs.length) achatsApi += recs.length;
    let inconnue = '';
    if (!recs.length && !comptes.length && !convs.length && (RE_INDICE.test(cheminApi) || RE_CTX_COMPTES.test(cheminApi))) {
      // La réponse parle d'achats ou de comptes, mais rien de SÛR n'en sort : son chemin réduit, une fois.
      if (!inconnuesVues.has(cheminApi) && inconnuesVues.size < 20) { inconnuesVues.add(cheminApi); inconnue = cheminApi; }
    }
    if (discussions.length) for (let i = 0; i < discussions.length; i += 100) versRelais({ [ETIQ_A]: 1, discussions: discussions.slice(i, i + 100) }, location.origin);
    if (details.length) versRelais({ [ETIQ_A]: 1, details: details.slice(0, 20) }, location.origin);
    if (!recs.length && !comptes.length && !convs.length && !Object.keys(ecartes).length && !inconnue) return;
    for (const r of recs) { if (r.tx) connus.set(r.tx, r.cle); if (r.suivi) connus.set(r.suivi, r.cle); }
    for (const c of comptes) if (c.pseudo && comptesConnus.size < 500) comptesConnus.add(c.pseudo);
    const complements = convs;
    for (let i = 0; i < Math.max(1, recs.length); i += 100) {
      versRelais({ [ETIQ_A]: 1, achats: recs.slice(i, i + 100), listes: i === 0 ? listesEtat() : [], comptes: i === 0 ? comptes.slice(0, 500) : [], complements: i === 0 ? complements.slice(0, 200) : [], ecartes: i === 0 ? ecartes : {}, ecartesIds: i === 0 ? ecartesIds : [], inconnue: i === 0 ? inconnue : '' }, location.origin);
    }
    if (recs.length) planifierEcran();
    if (LM && recs.length) demanderDetails(recs);
  }
  // ── (2) LA PAGE AFFICHÉE (secours, lecture seule, aucun clic) ────────────────────────────────────────────────────────
  // Julien (7 déc.) : « ça doit tout lire, même visuellement : les photos des achats, les numéros de suivi, le prix ».
  // Une RANGÉE (tr, [role=row], li, article, [data-row]) n'est un achat que si ELLE porte son identité Vinted : un lien
  // vers l'article (`vinted.xx/items/{id}`) ou la transaction (`…/transactions/{n°}`), ou un attribut data-* nommé
  // transaction / item avec des chiffres. Sinon elle ne fait que COMPLÉTER un achat déjà identifié, par une identité
  // EXACTE écrite dans la rangée (son n° de transaction ou de suivi, et un seul) ; sinon rien (comptée « sans identité »).
  // Ce qui en est tiré : la photo (adresse https de l'image), le titre (texte de son lien), un prix « 25,63 € » (montré,
  // jamais posé comme prix d'achat : `montantIncertain`), le transporteur et le n° de suivi (lien vers la page du
  // transporteur), le statut (mots connus), « Dépassé », un code de retrait écrit après « code ». Les COMPTES : un lien
  // vers un profil Vinted (`/member/{id}-{pseudo}`) dans une rangée de la page Comptes, et l'état écrit (Actif,
  // Quarantaine, Inactif) ; jamais un e-mail (un texte avec « @ » n'est jamais lu comme un pseudo).
  const RE_LIEN_ITEM = /^https?:\/\/(?:[a-z0-9-]+\.)*vinted\.[a-z.]{2,6}\/(?:[a-z]{2}\/)?items\/(\d{4,20})(?:[-/?#]|$)/i;
  const RE_LIEN_TX = /\/transactions?\/(\d{5,20})(?:[/?#]|$)/i;
  const RE_LIEN_MEMBRE = /^https?:\/\/(?:[a-z0-9-]+\.)*vinted\.[a-z.]{2,6}\/(?:[a-z]{2}\/)?member\/(\d{1,20})(?:-([\p{L}\p{N}._-]{2,40}))?(?:[/?#]|$)/iu;
  const TRANSPORTEURS = [
    [/mondialrelay\./i, 'Mondial Relay'], [/chronopost\./i, 'Chronopost'], [/relaiscolis\./i, 'Relais Colis'], [/vintedgo\.|vinted-go/i, 'Vinted Go'],
    [/colissimo\.|laposte\./i, 'Colissimo'], [/dpd\./i, 'DPD'], [/inpost\./i, 'InPost'], [/ups\.com/i, 'UPS'], [/gls-/i, 'GLS'], [/brt\.it/i, 'BRT'], [/poste\.it/i, 'Poste Italiane'], [/hermes|evri\./i, 'Evri'],
  ];
  // 5.577 (7 déc., Julien : « que achat annuler en cour etc soit capter que tout soit parfait ») LE STATUT AFFICHÉ : le
  // texte ENTIER d'un badge de la rangée (un élément court), égal à un libellé connu — jamais un mot cherché dans la
  // phrase (un titre « … terminée » ne dit rien). La table est celle de src/kopsEtats.js `LIBELLES` (audit-kops-capte
  // vérifie qu'elle n'en sort pas) ; c'est l'app qui en tire l'état.
  const LIBELLES_ETAT = new Set(['en cours', 'commande en cours', 'in progress', 'pending', 'paiement en attente', 'en attente de paiement',
    'payee', 'paye', 'payees', 'paid', 'paiement valide', 'preparation', 'en preparation', 'a expedier', 'etiquette en attente', 'etiquette prete',
    'expediee', 'expedie', 'expediees', 'envoyee', 'envoye', 'shipped', 'colis expedie', 'colis envoye',
    'en transit', 'en livraison', 'in transit', 'in delivery', 'en route', 'colis en transit',
    'pret a retirer', 'prets a retirer', 'a retirer', 'ready for pickup', 'ready to pick up', 'disponible au point relais', 'colis disponible au point relais', 'au point relais',
    'livree', 'livre', 'livrees', 'delivered', 'a valider', 'commande livree',
    'terminee', 'terminees', 'termine', 'completed', 'finalisee', 'commande finalisee',
    'annulee', 'annulees', 'annule', 'cancelled', 'canceled', 'commande annulee', 'paiement echoue',
    'remboursee', 'remboursees', 'rembourse', 'refunded', 'commande remboursee',
    'retour', 'retours', 'retour en cours', 'retour initie', 'return', 'returned item',
    'litige', 'litiges', 'en litige', 'litige en cours', 'dispute', 'suspendue',
    'non reclamee', 'non reclamees', 'non reclame', 'not collected', 'unclaimed', 'commande non reclamee', 'retournee a l expediteur', 'retourne a l expediteur']);
  const normLib = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // Le badge d'état d'un élément : UN seul libellé connu distinct parmi ses éléments courts ; deux différents ⇒ rien.
  function badgeEtat(el) {
    const vus = new Map();
    try {
      for (const n of [el, ...Array.from(el.querySelectorAll('span, div, td, p, small, b, strong, em, mark, label, [class*="badge"], [class*="status"], [class*="chip"], [class*="tag"]')).slice(0, 400)]) {
        const t = txt(n.innerText || n.textContent || '', 60);
        if (!t || t.length > 40) continue;
        const k = normLib(t);
        if (LIBELLES_ETAT.has(k)) vus.set(k, t);
      }
    } catch (_) {}
    return vus.size === 1 ? [...vus.values()][0] : '';
  }
  // L'onglet ACTIF de la liste (« Annulées », « Prêt à retirer »…) : un libellé connu, sinon rien (« Toutes » ne dit rien).
  function ongletActifEtat() {
    try {
      const a = Array.from(document.querySelectorAll('[role="tab"][aria-selected="true"], [role="tablist"] [aria-current="page"], [role="tablist"] [data-state="active"]')).slice(0, 4);
      const ks = new Set(); let lu = '';
      for (const el of a) { const t = txt(el.innerText || el.textContent || '', 60).replace(/\s*\d+$/, '').trim(); if (LIBELLES_ETAT.has(normLib(t))) { ks.add(normLib(t)); lu = t; } }
      return ks.size === 1 ? lu : '';
    } catch (_) { return ''; }
  }
  const ETATS_COMPTE = /\b(actif|active|quarantaine|quarantine|inactif|inactive|suspendu|suspended)\b/i;
  const idsData = (el) => {
    const out = { tx: '', item: '' };
    try {
      for (const n of [el, ...Array.from(el.querySelectorAll('[data-transaction-id],[data-transaction],[data-tx],[data-item-id],[data-item]')).slice(0, 20)]) {
        for (const a of Array.from(n.attributes || [])) {
          const k = a.name.toLowerCase(), v = String(a.value || '').trim();
          if (!/^data-/.test(k) || !/^\d{4,20}$/.test(v)) continue;
          if (!out.tx && /transaction|(?:^|-)tx(?:-|$)/.test(k) && v.length >= 5) out.tx = v;
          else if (!out.item && /item/.test(k)) out.item = v;
        }
      }
    } catch (_) {}
    return out;
  };
  const liensDe = (el) => { try { return Array.from(el.querySelectorAll('a[href]')).slice(0, 30).map((a) => ({ href: String(a.href || ''), texte: txt(a.textContent || '', 200) })); } catch (_) { return []; } };
  const comptesConnus = new Set();
  function rangeeAchat(el, t, liens) {
    let tx = '', item = '', titre = '';
    for (const l of liens) {
      const mi = RE_LIEN_ITEM.exec(l.href); if (mi && !item) { item = mi[1]; titre = l.texte; }
      const mt = /vinted\./i.test(l.href) && RE_LIEN_TX.exec(l.href); if (mt && !tx) tx = mt[1];
    }
    const d = idsData(el); tx = tx || d.tx; item = item || d.item;
    // Une rangée qui porte DEUX articles ou deux transactions est un conteneur (la liste entière) : aucune identité.
    const tous = new Set(); for (const l of liens) { const a = RE_LIEN_ITEM.exec(l.href); if (a) tous.add('i' + a[1]); const b = /vinted\./i.test(l.href) && RE_LIEN_TX.exec(l.href); if (b) tous.add('t' + b[1]); }
    if ([...tous].filter((x) => x[0] === 'i').length > 1 || [...tous].filter((x) => x[0] === 't').length > 1) { tx = ''; item = ''; }
    let transporteur = '', suivi = '';
    for (const l of liens) {
      const tr = TRANSPORTEURS.find(([re]) => re.test(l.href)); if (!tr) continue;
      transporteur = tr[1];
      const n = /^[A-Z0-9-]{6,40}$/i.test(l.texte.replace(/\s|↗/g, '')) ? l.texte.replace(/\s|↗/g, '').toUpperCase() : '';
      let q = ''; try { const u = new URL(l.href); for (const [k, v] of u.searchParams) if (/exp|track|suivi|parcel|colis|shipment|code|number|id/i.test(k) && /^[A-Z0-9-]{6,40}$/i.test(v)) { q = v.toUpperCase(); break; } } catch (_) {}
      suivi = n || q; break;
    }
    const img = (() => { try { const i = el.querySelector('img[src^="https://"]'); return i ? urlPhoto(i.getAttribute('src')) : ''; } catch (_) { return ''; } })();
    const mp = /(\d{1,5}(?:[.,]\d{1,2})?)\s?€/.exec(t);
    const statut = badgeEtat(el);
    const depasse = /(?:^|[^\p{L}])(?:dépassé|depasse|expired|overdue)(?![\p{L}])/iu.test(t);
    const mc = /(?:code(?:\s+de\s+retrait)?|pickup\s+code)\s*[:：]?\s*([A-Z0-9]{4,12})\b/i.exec(t);
    const mdate = /\b(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/.exec(t);
    // Le compte : seulement le pseudo EXACT d'un compte déjà lu, s'il est le seul écrit dans la rangée.
    const mots = new Set(t.split(/[\s,·|]+/).filter((x) => comptesConnus.has(x)));
    return { tx, item, titre, transporteur, suivi, photo: img, prix: mp ? mp[1] : '', statut, depasse, code: mc ? mc[1] : '', date: mdate ? `${mdate[3]}-${mdate[2]}-${mdate[1]}T${mdate[4] || '12'}:${mdate[5] || '00'}:00` : '', compte: mots.size === 1 ? [...mots][0] : '' };
  }
  let tEcran = 0, nEcran = 0;
  function planifierEcran() { if (tEcran || nEcran >= 300) return; tEcran = setTimeout(() => { tEcran = 0; nEcran++; lireEcran(); }, 1500); }
  function lireEcran() {
    try {
      if (typeof document === 'undefined' || !document.querySelectorAll) return;
      const page = String(location.pathname || '');
      const pageAchats = RE_CTX_ACHAT.test(page) || RE_CTX_CMD.test(page);
      const pageComptes = RE_CTX_COMPTES.test(page);
      const achats = [], complements = [], comptes = [];
      let sansIdentite = 0;
      for (const el of Array.from(document.querySelectorAll('tr, [role="row"], li, article, [data-row]')).slice(0, 2000)) {
        if (el.closest && el.closest('[role="dialog"], [aria-modal="true"], [data-vrm-parcours]')) continue;   // la fenêtre d'une commande : lue à part
        const t = txt(el.innerText || el.textContent || '', 1500);
        if (!t || t.length >= 1500) continue;
        const liens = liensDe(el);
        if (pageComptes) {
          for (const l of liens) {
            const m = RE_LIEN_MEMBRE.exec(l.href); if (!m) continue;
            const et = ETATS_COMPTE.exec(t);
            // 5.577 : l'e-mail affiché sur la rangée DU COMPTE — une seule adresse sur la rangée, sinon rien (deux = on ne sait pas laquelle).
            const em = Array.from(new Set((t.match(/[^\s@<>()\[\],;:"']{1,64}@[^\s@<>()\[\],;:"']{3,190}/g) || []).map(emailDe).filter(Boolean)));
            comptes.push({ pseudo: m[2] && !/@/.test(m[2]) ? m[2] : '', id: m[1], etat: et ? et[1] : '', email: em.length === 1 ? em[0] : '' });
            break;
          }
          continue;
        }
        if (!pageAchats) continue;
        const r = rangeeAchat(el, t, liens);
        if (r.tx || r.item) {
          const rec = { cle: r.tx ? 'tx:' + r.tx : 'item:' + r.item, source: 'page', devise: 'EUR', nb: 1 };
          if (r.tx) rec.tx = r.tx; if (r.item) rec.items = [r.item];
          if (r.titre) rec.titre = r.titre; if (r.photo) rec.photo = r.photo;
          if (r.prix) { const c = centimesDe(r.prix, false); if (c) { rec.prixC = c.c; rec.montantIncertain = true; } }
          if (r.transporteur) rec.transporteur = r.transporteur; if (r.suivi) rec.suivi = r.suivi;
          if (r.statut) rec.statut = r.statut; if (r.date) rec.commandee = r.date; if (r.compte) rec.compte = r.compte;
          { const g = ongletActifEtat(); if (g) rec.groupe = g; }
          if (r.code) rec.codeRetrait = r.code;
          if (r.depasse) rec.depasse = true;
          achats.push(rec);
          if (r.tx) connus.set(r.tx, rec.cle); if (r.suivi) connus.set(r.suivi, rec.cle);
          continue;
        }
        // Pas d'identité à elle : une identité EXACTE déjà connue (n° de transaction ou de suivi), une seule.
        const cles = new Set(t.split(/[^A-Za-z0-9-]+/).map((x) => x.toUpperCase()).filter((x) => connus.has(x)).map((x) => connus.get(x)));
        if (cles.size !== 1) { if (r.suivi || r.prix || r.photo) sansIdentite++; continue; }
        const c = { cle: [...cles][0] };
        if (r.depasse) c.depasse = true;
        if (r.code && !connus.has(r.code.toUpperCase())) c.codeRetrait = r.code;
        if (r.photo) c.photo = r.photo;
        if (r.suivi && r.transporteur) { c.suivi = r.suivi; c.transporteur = r.transporteur; }
        if (Object.keys(c).length > 1) complements.push(c);
      }
      // La FENÊTRE d'une commande ouverte (role=dialog) : son identité à ELLE (un seul lien d'article / de transaction, un
      // attribut data-*, sinon un seul n° déjà connu écrit dedans) ⇒ son code de retrait, son suivi ; rien d'autre.
      if (pageAchats) {
        for (const dlg of Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).slice(0, 5)) {
          if (dlg.closest && dlg.closest('[data-vrm-parcours]')) continue;
          const ids = new Set(); const ld = liensDe(dlg);
          for (const l of ld) { const mi = RE_LIEN_ITEM.exec(l.href); if (mi) ids.add('item:' + mi[1]); const mt = /vinted\./i.test(l.href) && RE_LIEN_TX.exec(l.href); if (mt) ids.add('tx:' + mt[1]); }
          const dd = idsData(dlg); if (dd.tx) ids.add('tx:' + dd.tx); else if (dd.item) ids.add('item:' + dd.item);
          const t = txt(dlg.innerText || dlg.textContent || '', 20000);
          const tx1 = [...ids].filter((x) => x.startsWith('tx:'));
          let cle = tx1.length === 1 ? tx1[0] : ids.size === 1 ? [...ids][0] : '';
          if (!cle && !ids.size) { const k = new Set(t.split(/[^A-Za-z0-9-]+/).map((x) => x.toUpperCase()).filter((x) => connus.has(x)).map((x) => connus.get(x))); if (k.size === 1) cle = [...k][0]; }
          if (!cle) { if (t) sansIdentite++; continue; }
          const c = { cle };
          const mc = /(?:code\s+de\s+retrait|pickup\s+code|code\s+de\s+collecte|code\s+de\s+retrait\s+du\s+colis)\s*[:：]?\s*([A-Z0-9]{4,12})\b/i.exec(t);
          if (mc) c.codeRetrait = mc[1];
          for (const l of ld) {
            const tr = TRANSPORTEURS.find(([re]) => re.test(l.href)); if (!tr) continue;
            let q = ''; try { const u = new URL(l.href); for (const [k, v] of u.searchParams) if (/exp|track|suivi|parcel|colis|shipment|code|number|id/i.test(k) && /^[A-Z0-9-]{6,40}$/i.test(v)) { q = v.toUpperCase(); break; } } catch (_) {}
            const n = l.texte.replace(/\s|↗/g, ''); const su = /^[A-Z0-9-]{6,40}$/i.test(n) ? n.toUpperCase() : q;
            if (su) { c.suivi = su; c.transporteur = tr[1]; } break;
          }
          if (/(?:^|[^\p{L}])(?:dépassé|depasse|expired|overdue)(?![\p{L}])/iu.test(t)) c.depasse = true;
          if (Object.keys(c).length > 1) complements.push(c);
        }
      }
      // Une commande OUVERTE : le document entier porte UNE identité (un seul lien d'article / de transaction) ⇒ son code.
      if (pageAchats && !achats.length) {
        const ids = new Set();
        for (const l of liensDe(document)) { const mi = RE_LIEN_ITEM.exec(l.href); if (mi) ids.add('item:' + mi[1]); const mt = /vinted\./i.test(l.href) && RE_LIEN_TX.exec(l.href); if (mt) ids.add('tx:' + mt[1]); }
        const tout = txt((document.body && (document.body.innerText || document.body.textContent)) || '', 20000);
        const mc = /(?:code\s+de\s+retrait|pickup\s+code|code\s+de\s+collecte)\s*[:：]?\s*([A-Z0-9]{4,12})\b/i.exec(tout);
        const cle = ids.size === 1 ? [...ids][0] : (() => { const k = new Set(tout.split(/[^A-Za-z0-9-]+/).map((x) => x.toUpperCase()).filter((x) => connus.has(x)).map((x) => connus.get(x))); return k.size === 1 ? [...k][0] : ''; })();
        if (cle && mc) complements.push({ cle, codeRetrait: mc[1] });
      }
      // 5.700 (18 déc., photo de Julien : « Écartés 27 — sans n° de transaction ni d'article ») : quand les RÉPONSES de la page
      // ont déjà donné ses achats (par identité), une rangée affichée sans lien n'est pas « écartée » — c'est la MÊME commande,
      // déjà lue par sa réponse (mesuré : 68 achats rangés par identité, 26 rangées d'écran comptées en trop).
      if (achats.length || complements.length || comptes.length || (sansIdentite && !achatsApi)) {
        versRelais({ [ETIQ_A]: 1, achats: achats.slice(0, 100), comptes: comptes.slice(0, 500), complements: complements.slice(0, 200), ecartes: sansIdentite && !achatsApi ? { 'sans-identite': sansIdentite } : {}, inconnue: '' }, location.origin);
      }
    } catch (_) {}
  }
  try {
    if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
      let tObs = 0;
      const obs = new MutationObserver(() => { if (tObs) return; tObs = setTimeout(() => { tObs = 0; planifierEcran(); }, 2500); });
      const go = () => { try { obs.observe(document.documentElement, { childList: true, subtree: true }); planifierEcran(); } catch (_) {} };
      if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
    }
  } catch (_) {}
  // Les hôtes d'AUTRES domaines que la page interroge en JSON (leur NOM seul, une fois chacun) : pour savoir où vit l'API.
  const ailleursVus = new Set();
  function noterAilleurs(url) {
    try {
      const h = new URL(String(url), location.href).hostname.toLowerCase();
      if (!h || memeOutil(h) || ailleursVus.has(h) || ailleursVus.size >= 15 || !/^[a-z0-9.-]{3,80}$/.test(h)) return;
      ailleursVus.add(h); versRelais({ [ETIQ_A]: 1, ailleurs: h }, location.origin);
    } catch (_) {}
  }
  // 5.577 — WebSocket : un écouteur « message » en plus sur les sockets que la PAGE ouvre ; rien d'envoyé, la socket
  // rendue est l'originale (même prototype, mêmes constantes).
  try {
    const W0 = window.WebSocket;
    if (typeof W0 === 'function') {
      const W = function (url, protocoles) {
        const ws = arguments.length > 1 ? new W0(url, protocoles) : new W0(url);
        try {
          const u = String(url || '').replace(/^ws(s?):/i, 'http$1:');
          ws.addEventListener('message', (ev) => { try { if (typeof ev.data === 'string') relever(u, 'WS', 200, ev.data, ''); } catch (_) {} });
        } catch (_) {}
        return ws;
      };
      W.prototype = W0.prototype;
      for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) { try { Object.defineProperty(W, k, { value: W0[k] }); } catch (_) {} }
      window.WebSocket = W;
    }
  } catch (_) {}

  // ══ 5.700 (18 déc., `kopsrequetes`) — LIRE PAR REQUÊTES, JAMAIS PAR L'ÉCRAN ════════════════════════════════════════════════
  // Julien (18 déc.) : « ça prend le contrôle de l'ordi […] je préférais que ça fasse des requêtes ». Le parcours qui cliquait
  // dans l'outil (tiers-parcours.js) est RETIRÉ. Ce qui le remplace, ICI, dans la page :
  //   · on lit les réponses que la PAGE reçoit déjà (ci-dessus) ;
  //   · une liste qui dit « il y en a d'autres » (`has_more: true` + `next_cursor`) : la page SUIVANTE est demandée par la
  //     MÊME requête que la page vient de faire (même adresse, mêmes en-têtes, même session — rien n'est lu ni recopié par
  //     nous), avec le curseur sous le nom de paramètre APPRIS (la page l'a elle-même utilisé) ou MESURÉ (Kops : `cursor`,
  //     vu dans SA ligne de forme le 18 déc. : /api/buying/orders/scroll?cursor&limit) ; jamais deviné ailleurs ;
  //   · toutes les 8 à 14 min, la première page de chaque liste déjà demandée par la page est redemandée (rafraîchir) ;
  //   · GET seulement, au domaine de l'outil seulement, sur une liste blanche de LECTURES (jamais auth, paiement, envoi…) ;
  //     une à la fois, 1,5 à 4 s au hasard entre deux ; budget 60 par page chargée (+20 à chaque rafraîchissement, 60 au plus) ;
  //     une réponse refusée (401, 403, 429, 5xx) ARRÊTE tout sur cette page — aucun renouvellement de session de notre part. 5.818 : l'arrêt a une fin,
  //     jugée au rafraîchissement : réseau ⇒ le suivant ; 429, 5xx ⇒ 15 min, doublées à chaque fois (4 h au plus), jamais avant le Retry-After ; 401, 403 ⇒
  //     pareil, ET seulement si la PAGE a elle-même obtenu une réponse depuis (sa session est revenue).
  //   · aucun clic, aucune navigation, aucun onglet, aucun voile : la page de l'outil ne bouge pas.
  // 5.753 : + `messaging` (Souk) ; jamais ses tentatives, Autobuy / Autocop ni ses alertes.
  const LECTURE_OK = /(?:^|\/)(?:scroll|list|inbox|orders?|purchases?|accounts?|stats|commandes?|achats?|conversations?|messages?|messaging|comptes?|transactions?)(?:\/|$)/i;
  const LECTURE_NON = /(?:^|\/)(?:auth|login|logout|refresh|token|tokens|telemetry|challenge|health|ws|socket|subscription|checkout|pay|payment|buy|send|accept|decline|delete|remove|update|create|settings|feed|capabilities|attempts?|autobuy|autocop|alerts?)(?:\/|$)/i;
  const CURSEUR_MESURE = { 'kops.gg': 'cursor' };
  const BUDGET_PAGE = 60;
  // 5.817 (27 déc. — Julien : « je suis sur la page et ça capte tout seul ») MESURÉ chez lui : la liste des achats de Kops est
  // `/api/buying/orders/scroll?limit`, rangée par onglets (`tab` = une clé de `counts` : in_delivery, done, cancelled…). Sans onglet, les ANNULÉES
  // n'y sont pas : « 14 lus sur 19 ». Dès que la page a fait une lecture de ce même espace (`/api/buying/…`), VRM demande cette liste avec la
  // MÊME session, puis chaque onglet non vide pas encore lu — GET, une à la fois, dans le budget. Aucun clic, aucun onglet ouvert.
  // 30 déc. (`kopstout2`, Julien : « tout sur tout de Kops, sans avoir besoin de naviguer, juste en ouvrant la page ») : avec la liste des
  // achats, ses deux autres listes MESURÉES chez lui (forme_tiers_t3 : `/api/buying/accounts`, `/api/buying/inbox/scroll`) — ses comptes
  // d'achat et ses conversations — demandées de la même façon, une fois par page, chacune jusqu'à sa dernière page. Un 400 / 404 se tait.
  const LISTE_MESURE = { 'kops.gg': { espace: /^\/api\/buying\//, chemin: '/api/buying/orders/scroll', depart: '?limit=50', onglet: 'tab',
    aussi: ['/api/buying/accounts', '/api/buying/inbox/scroll?limit=50'] } };
  const LM = LISTE_MESURE[DOMAINE] || null;
  let dernierEspace = null, departFait = false;   // la dernière lecture de la page dans cet espace (hôte + même façon de demander)
  const ongletsLus = new Set();
  const aussiLus = new Set();   // les autres listes mesurées déjà demandées sur cette page (par elle ou par nous)
  // 30 déc. (`kopstout2`) LE DÉTAIL D'UNE COMMANDE : aucune adresse de détail n'a jamais été vue chez lui — rien n'est écrit ici. Quand LA PAGE
  // demande elle-même une adresse de son espace d'achats dont UN morceau est le n° de transaction ou l'identifiant (chez l'outil) d'une
  // commande déjà lue, ce morceau devient « VRMID » : le MODÈLE, gardé par l'extension (tiers-relais.js ⇒ le fond, `d`), jamais un jeton.
  // Ensuite, sur toute page de l'outil, une commande lue SANS n° de suivi ou sans point (ni livrée, ni annulée) est redemandée par ce
  // modèle — une fois par page, GET, dans le budget, un refus arrête tout. Ce qui en sort complète la commande champ par champ (par SON n°).
  const idOutilDeTx = new Map(), txDeIdOutil = new Map();
  let modeleDetail = null;           // { u: adresse avec « VRMID », d: 'tx' | 'ido' }
  const detailsDemandes = new Set(), aCompleter = new Map();
  const CLE_DETAIL = 'detail:', routesDetail = new Map();   // à part des listes : jamais rafraîchies, jamais suivies comme une liste
  // 5.785 (23 déc., `botstout` — Julien : « tous les bots […] reconnaître absolument tout […] Et tous les comptes ») :
  // UNE LISTE SE LIT JUSQU'AU BOUT, comme le dressing du 19 déc. Le budget (60 par page chargée, +20 au rafraîchissement) ne
  // compte plus que les PREMIÈRES pages (celles que nous redemandons) ; les pages SUIVANTES d'une liste que le bot dit
  // inachevée suivent sans budget, une à la fois, 1,5 à 4 s au hasard, jusqu'à la dernière (1000 pages = garde-fou). Un refus
  // (401, 403, 429, 5xx) arrête toujours tout. La page suivante vient de la réponse elle-même, jamais devinée :
  //   · le LIEN que le bot donne (`next`, `next_page_url`, `links.next`…) — même domaine, même chemin, lecture permise ;
  //   · le CURSEUR (`next_cursor`, `endCursor`, `next_page_token`…), sous le nom de paramètre que la page a utilisé (ou mesuré) ;
  //   · la PAGE n° (`page` / `current_page` + `total_pages` / `last_page`…) ou le DÉCALAGE (`offset` + `limit` + `total`),
  //     sous le paramètre de l'adresse qui porte DÉJÀ ce numéro (la page l'a écrit) — jamais un nom inventé.
  // Chaque liste a un ÉTAT, envoyé avec les achats (et dit dans « Ajouté à VRM ») : `complete` (le bot a dit « fini »),
  // `partielle` + sa raison (`nom-inconnu` : il en reste mais la page n'a pas encore montré comment les demander ; `refus-403`,
  // `reseau`, `budget`, `garde`, `boucle`) ou `en-cours`. Une lecture partielle n'est JAMAIS dite complète.
  const GARDE_SERIE = 1000;
  const lecture = { budget: BUDGET_PAGE, arret: '', jusqua: 0, palier: 0, pageOk: false, rejouees: 0, file: [], enCours: false, enFile: new Set() };
  const routes = new Map();        // clé de route (hôte + chemin) ⇒ { faire(url) }
  const curseurAppris = new Map(); // clé de route ⇒ nom du paramètre que la PAGE a utilisé pour le curseur
  const curseursVus = new Map();   // valeur de curseur ⇒ clé de route
  const series = new Map();        // clé de route ⇒ { chemin, pages, etat, raison }
  const cleRoute = (u) => u.hostname.toLowerCase() + u.pathname;
  const routeLisible = (u) => memeOutil(u.hostname) && u.protocol === 'https:' && LECTURE_OK.test(u.pathname) && !LECTURE_NON.test(u.pathname);
  // ══ 5.817 (27 déc. soir, Julien : « que la capture parte quelle que soit la page ») SES ACHATS, DEPUIS N'IMPORTE QUELLE PAGE DE L'OUTIL ══
  // Kops : la liste est MESURÉE ; la première lecture que la page fait à l'API de l'outil suffit (sa session, sa façon de demander), pas seulement dans
  // « Achats ». Souk : AUCUNE adresse n'est écrite ici — seulement celles que LA PAGE a déjà demandées elle-même et dont des achats SÛRS sont
  // sortis (`apprendreAdresse`), gardées par l'extension (tiers-relais.js : l'adresse et la SORTE de session, jamais un jeton) et redemandées 6 à 12 s
  // après l'ouverture d'une autre page de l'outil. Demandée sans en-tête (« simple ») ⇒ par le navigateur ; avec un en-tête à elle (« jeton ») ⇒ on
  // attend une lecture de cette page au même hôte et on reprend SA façon de demander. Un GET, une fois par page, jamais si la page l'a déjà lue ;
  // un 400 / 404 se tait, un refus arrête tout. Par XMLHttpRequest (« xhr »), VRM ne regarde pas les en-têtes : un essai par le navigateur ; refusé ⇒ noté,
  // plus jamais redemandé (la lecture de la page, elle, continue).
  const ENTETES_SIMPLES = /^(?:accept|accept-language|content-type|x-requested-with|cache-control|pragma)$/i;
  const demandesVues = new Map();   // adresse que LA PAGE a demandée ⇒ { s: 'simple' | 'jeton' | 'xhr', c: credentials }
  const parHote = new Map();        // hôte ⇒ la dernière façon de demander de la page (en-têtes compris, en mémoire seulement)
  const apprises = new Set(), enAttente = [];
  function sorteDemande(entree, init) {
    const noms = [], req = entree && typeof entree === 'object' && 'url' in entree ? entree : null;
    for (const h of [init && init.headers, req && req.headers]) { if (!h) continue; if (typeof h.forEach === 'function' && !Array.isArray(h)) h.forEach((v, k) => noms.push(k)); else if (Array.isArray(h)) for (const x of h) noms.push(x && x[0]); else noms.push(...Object.keys(h)); }
    const c = (init && init.credentials) || (req && req.credentials) || 'same-origin';
    return { s: noms.every((x) => ENTETES_SIMPLES.test(String(x))) ? 'simple' : 'jeton', c: ['include', 'same-origin', 'omit'].includes(c) ? c : 'same-origin' };
  }
  function noterDemande(u, sorte, faire) {
    if (!memeOutil(u.hostname) || u.protocol !== 'https:') return;
    demandesVues.set(u.href, sorte); if (demandesVues.size > 60) demandesVues.delete(demandesVues.keys().next().value);
    if (faire) { parHote.set(u.hostname.toLowerCase(), faire); for (const a of enAttente.splice(0)) redemander(a); }
  }
  function apprendreDetail(u) {
    try {
      if (!LM || modeleDetail || !LM.espace.test(u.pathname) || u.pathname === LM.chemin || u.href.length > 500 || /@/.test(u.href)) return;
      const v = demandesVues.get(u.href); if (!v) return;
      const morceaux = u.pathname.split('/');
      let i = -1, d = '';
      morceaux.forEach((m, j) => { const x = decodeURIComponent(m).toLowerCase(); const sorte = /^\d{5,20}$/.test(x) && connus.get(x) === 'tx:' + x ? 'tx' : txDeIdOutil.has(x) ? 'ido' : ''; if (sorte) { if (i < 0) { i = j; d = sorte; } else i = -2; } });
      if (i < 0) return;   // aucun ou plusieurs identifiants : rien n'est deviné
      morceaux[i] = 'VRMID';
      const m = new URL(u.origin + morceaux.join('/') + u.search);
      if (!routeLisible(m)) return;
      modeleDetail = { u: m.href, d };
      demanderDetails([...aCompleter.values()]);
      versRelais({ [ETIQ_A]: 1, adresse: { u: m.href, s: v.s, c: v.c, d } });   // (31 déc.) par le canal privé : le relais n'écoute plus la fenêtre
    } catch (_) {}
  }
  function demanderDetails(recs) {
    try {
      for (const r of recs) {
        if (!r || !r.tx || (r.suivi && r.point) || r.livree || r.annuleeLe) { if (r && r.tx) aCompleter.delete(r.tx); continue; }
        // Le modèle pas encore là (il arrive du fond pendant la lecture) : la commande attend, la page la redemandera dès qu'il arrive.
        if (!modeleDetail || !dernierEspace) { if (aCompleter.size < 500) aCompleter.set(r.tx, r); continue; }
        aCompleter.delete(r.tx);
        const id = modeleDetail.d === 'tx' ? r.tx : idOutilDeTx.get(r.tx);
        if (!id || detailsDemandes.has(id) || detailsDemandes.size >= 500) continue;
        detailsDemandes.add(id);
        const adr = modeleDetail.u.replace('VRMID', encodeURIComponent(id)), cle = CLE_DETAIL + adr;
        if (new URL(adr).origin !== new URL(dernierEspace.hote).origin) continue;
        routesDetail.set(cle, { faire: (a) => dernierEspace.faire(a) });
        if (!enfiler(cle, adr, false, true)) routesDetail.delete(cle);
      }
    } catch (_) {}
  }
  function apprendreAdresse(url) {
    try {
      const u = new URL(String(url), location.href), v = demandesVues.get(u.href);
      if (LM || !v || !routeLisible(u)) return;   // Kops : sa liste est mesurée, rien à apprendre
      for (const k of [...u.searchParams.keys()]) if (/^(?:cursor|after|page_?token|next)$/i.test(k) || k === curseurAppris.get(cleRoute(u))) u.searchParams.delete(k);
      for (const k of ['page', 'offset', 'skip']) if (Number(u.searchParams.get(k)) > 1) return;   // une page du milieu n'est pas le début de la liste
      if (u.href.length > 500 || /@/.test(u.href) || apprises.has(u.href) || apprises.size >= 5) return;
      apprises.add(u.href); versRelais({ [ETIQ_A]: 1, adresse: { u: u.href, s: v.s, c: v.c } }, location.origin);
    } catch (_) {}
  }
  function redemander(a) {
    try {
      const u = new URL(a.u), cle = cleRoute(u); if (routes.has(cle)) return;   // la page l'a lue elle-même : la suite est déjà en route
      const faire = a.s !== 'jeton' ? (adr) => f0Page.call(window, adr, { credentials: a.c }) : parHote.get(u.hostname.toLowerCase());
      if (!faire) { if (!enAttente.some((x) => x.u === a.u)) enAttente.push(a); return; }
      routes.set(cle, { base: u.href, faire, essai: a.s === 'xhr' ? a.u : '' }); enfiler(cle, u.href, false, true);
    } catch (_) {}
  }
  let f0Page = null, adressesRecues = false;
  const surAdresses = (dA) => {
    if (adressesRecues || !dA || dA.__vrmTiersAdresses1 !== 1 || !Array.isArray(dA.adresses)) return;
    adressesRecues = true;
    const l = dA.adresses.slice(0, 5).filter((a) => { try { return a && ['simple', 'jeton', 'xhr'].includes(a.s) && ['include', 'same-origin', 'omit'].includes(a.c) && routeLisible(new URL(a.u)); } catch (_) { return false; } }).map((a) => ({ u: String(a.u), s: a.s, c: a.c, ...(a.d === 'tx' || a.d === 'ido' ? { d: a.d } : {}) }));
    // 30 déc. (`kopstout2`) Kops : seul le MODÈLE de détail (appris d'une visite) est repris ; sa liste reste mesurée.
    if (LM) { const m = l.find((a) => a.d && /VRMID/.test(a.u) && LM.espace.test(new URL(a.u).pathname)); if (m && !modeleDetail) { modeleDetail = { u: m.u, d: m.d }; demanderDetails([...aCompleter.values()]); } return; }
    if (!l.length) return;
    const t = setTimeout(() => { for (const a of l) redemander(a); }, 6000 + Math.floor(Math.random() * 6000)); if (t && typeof t.unref === 'function') t.unref();
  };
  ecoutesCanal[ecoutesCanal.length] = surAdresses;   // le canal privé
  if (typeof MessageChannel !== 'function') { try { window.addEventListener('message', (ev) => { if (ev.source === window) surAdresses(ev.data); }); } catch (_) {} }   // bancs sans canal
  function noterRoute(f0, entree, init, url) {
    try {
      const u = new URL(String(url), location.href);
      { const i2 = init && typeof init === 'object' ? Object.assign({}, init, { signal: undefined, body: undefined }) : undefined, r2 = entree && typeof entree === 'object' && 'url' in entree ? entree : null;
        const f = (adr) => (r2 ? f0.call(window, new Request(adr, r2)) : i2 ? f0.call(window, adr, i2) : f0.call(window, adr));
        noterDemande(u, sorteDemande(entree, init), f);
        // Kops : n'importe quelle lecture à son API donne la session ; celle de l'espace d'achats, plus sûre, la remplace.
        if (LM && memeOutil(u.hostname) && u.protocol === 'https:' && /^\/api\//.test(u.pathname) && !LM.espace.test(u.pathname) && !dernierEspace) { dernierEspace = { hote: u.origin, faire: f, doux: true }; preparerDepart(); } }
      if (LM) apprendreDetail(u);
      if (!routeLisible(u)) return;
      const cle = cleRoute(u);
      for (const [k, v] of u.searchParams) if (curseursVus.get(v) === cle && /^[A-Za-z_][\w.-]{0,29}$/.test(k)) curseurAppris.set(cle, k);
      const pageInit = init && typeof init === 'object' ? Object.assign({}, init, { signal: undefined }) : undefined;
      const req = entree && typeof entree === 'object' && 'url' in entree ? entree : null;
      const base = new URL(u.href); const pc = curseurAppris.get(cle) || CURSEUR_MESURE[DOMAINE]; if (pc) base.searchParams.delete(pc);
      const faire = (adr) => (req ? f0.call(window, new Request(adr, req)) : pageInit ? f0.call(window, adr, pageInit) : f0.call(window, adr));
      routes.set(cle, { base: base.href, faire });
      if (LM && LM.espace.test(u.pathname)) { if (dernierEspace && dernierEspace.doux) departFait = false; dernierEspace = { hote: u.origin, faire }; preparerDepart(); }
      if (LM && (LM.aussi || []).some((a) => a.split('?')[0] === u.pathname) && !u.searchParams.has('cursor')) aussiLus.add(cle);
      if (routes.size > 20) routes.delete(routes.keys().next().value);
    } catch (_) {}
  }
  // La page n'a pas demandé ses achats d'elle-même : 6 à 12 s après sa première lecture, VRM demande la liste (une fois par page chargée, puis au rafraîchissement).
  function preparerDepart() {
    if (departFait) return; departFait = true;
    const t = setTimeout(() => demanderDepart(), 6000 + Math.floor(Math.random() * 6000)); if (t && typeof t.unref === 'function') t.unref();
  }
  function demanderDepart(force = false) {
    if (!LM || !dernierEspace) return;
    const adr = dernierEspace.hote + LM.chemin + LM.depart, cle = cleRoute(new URL(adr));
    if (force || !ongletsLus.has('')) {
      if (!routes.has(cle)) routes.set(cle, { base: adr, faire: (a) => dernierEspace.faire(a) });
      enfiler(cle, adr, false, !!dernierEspace.doux);
    }
    // 30 déc. (`kopstout2`) ses comptes d'achat et ses conversations, si la page ne les a pas déjà demandés.
    for (const p of LM.aussi || []) {
      const a2 = dernierEspace.hote + p, c2 = cleRoute(new URL(a2));
      if (!force && aussiLus.has(c2)) continue;
      aussiLus.add(c2);
      if (!routes.has(c2)) routes.set(c2, { base: a2, faire: (a) => dernierEspace.faire(a) });
      enfiler(c2, a2, false, true);
    }
  }
  // L'onglet d'une adresse de cette liste ('' = sans onglet) ; null = une autre liste, ou une liste filtrée (recherche, compte) : elle ne compte pas.
  function ongletDe(u) {
    if (!LM || u.pathname !== LM.chemin) return null;
    for (const k of u.searchParams.keys()) if (![LM.onglet, 'limit', 'cursor', 'group_by'].includes(k)) return null;
    return u.searchParams.get(LM.onglet) || '';
  }
  // Les onglets NON VIDES que l'outil annonce (`counts`) et que personne n'a encore lus sur cette page.
  function suivreOnglets(u, d) {
    const ici = ongletDe(u); if (ici == null) return;
    if (!u.searchParams.has('cursor')) ongletsLus.add(ici);
    if (!objet(d.counts)) return;
    let dire = false;
    for (const [k, n] of Object.entries(d.counts)) {
      if (k === 'all' || !/^[a-z_]{2,30}$/.test(k) || !Number.isSafeInteger(n) || n <= 0 || ongletsLus.has(k)) continue;
      ongletsLus.add(k);
      const s = new URL(u.origin + LM.chemin + LM.depart); s.searchParams.set(LM.onglet, k);
      // 5.818 : l'onglet annoncé est une liste À LIRE dès maintenant : refusé ou pas encore demandé, rien n'est dit « jusqu'à la dernière page ».
      const serie = { chemin: cheminCtx(s.href) + '/' + k, pages: 0, etat: 'en-cours', raison: '', connue: true }; series.set(cleSerie(cleRoute(s), s.href), serie);
      if (!enfiler(cleRoute(s), s.href, false, true)) finir(serie, 'partielle', lecture.arret || 'garde');
      dire = true;
    }
    if (dire) direListes();
  }
  // Les champs de PAGINATION, reconnus par leur RÔLE : au premier niveau, ou sous une branche de pagination (`meta`,
  // `pagination`, `page_info`, `links`…, deux niveaux). Rien de lu ⇒ `undefined` (pas su), jamais 0.
  const CONT_PAGE = /^(?:pagination|meta|pageinfo|paging|paginator|links|cursor|cursors|page)$/;
  const K_PLUS = N(['hasmore', 'hasnext', 'hasnextpage', 'hasmoreitems', 'hasmorepages', 'moreavailable', 'hasmoreresults']);
  const K_CURSEUR = N(['nextcursor', 'endcursor', 'cursornext', 'nextpagetoken', 'nextpagecursor', 'nexttoken', 'continuationtoken']);
  const K_LIEN_PAGE = N(['next', 'nexturl', 'nextpageurl', 'nextlink', 'nexthref']);
  const K_PAGE_N = N(['page', 'currentpage', 'pagenumber', 'pagenum']);
  const K_PAGES_N = N(['totalpages', 'lastpage', 'pagecount', 'pages', 'numpages', 'totalpagecount']);
  const K_PAGE_SUIV = N(['nextpage', 'nextpagenumber']);
  const K_DECALAGE = N(['offset', 'skip']);
  const K_PAR_PAGE = N(['limit', 'perpage', 'pagesize', 'take', 'per']);
  const K_TOTAL_N = N(['total', 'totalcount', 'totalitems', 'totalresults', 'totalentries', 'totalrecords']);
  function infosPage(d) {
    const objs = [d];
    for (const k of Object.keys(d)) {
      if (!CONT_PAGE.test(NK(k)) || !objet(d[k])) continue;
      objs.push(d[k]);
      for (const k2 of Object.keys(d[k])) if (CONT_PAGE.test(NK(k2)) && objet(d[k][k2])) objs.push(d[k][k2]);
    }
    const pr = (noms, f) => { for (const o of objs) for (const k of Object.keys(o)) if (noms.has(NK(k))) { const v = f(o[k]); if (v !== undefined) return v; } return undefined; };
    const bool = (v) => (typeof v === 'boolean' ? v : undefined);
    const ent = (v) => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,9}$/.test(v.trim()) ? Number(v) : NaN; return Number.isSafeInteger(n) && n >= 0 && n < 1e9 ? n : undefined; };
    const cur = (v) => (typeof v === 'string' && v.length > 0 && v.length <= 400 ? v : undefined);
    const lien = (v) => { if (objet(v)) v = v.href || v.url; return typeof v === 'string' && v.length <= 1000 && /^(?:https:\/\/|\/(?!\/))/.test(v) ? v : undefined; };
    const ip = { plus: pr(K_PLUS, bool), curseur: pr(K_CURSEUR, cur), lien: pr(K_LIEN_PAGE, lien), page: pr(K_PAGE_N, ent), pages: pr(K_PAGES_N, ent), pageSuivante: pr(K_PAGE_SUIV, ent) };
    // La fin DITE par un vide explicite (`next_cursor: null`, `next: null`, `next_page: null`) — une clé absente ne dit rien.
    ip.finDite = objs.some((o) => Object.keys(o).some((k) => (K_CURSEUR.has(NK(k)) || K_LIEN_PAGE.has(NK(k)) || K_PAGE_SUIV.has(NK(k))) && (o[k] === null || o[k] === ''))) || undefined;
    ip.offset = pr(K_DECALAGE, ent);
    if (ip.offset !== undefined) { ip.parPage = pr(K_PAR_PAGE, ent); ip.total = pr(K_TOTAL_N, ent); }
    return ip;
  }
  // Le paramètre de l'adresse qui porte DÉJÀ cette valeur (la page l'a écrit) : un seul, sinon rien (jamais deviné).
  // Un nom vu une fois sans ambiguïté pour CETTE route et CE rôle est retenu (`offset=2&limit=2` : deux « 2 », c'est
  // `offset` déjà appris à la page d'avant).
  const nomsAppris = new Map();
  function paramValant(u, n, role = '') {
    const cle = cleRoute(u) + '|' + role;
    const appris = nomsAppris.get(cle);
    if (appris && u.searchParams.get(appris) === String(n)) return appris;
    const l = []; for (const [k, v] of u.searchParams) if (v === String(n) && /^[A-Za-z_][\w.\[\]-]{0,29}$/.test(k)) l.push(k);
    if (l.length !== 1) return '';
    if (role) { nomsAppris.set(cle, l[0]); if (nomsAppris.size > 80) nomsAppris.delete(nomsAppris.keys().next().value); }
    return l[0];
  }
  // Une série = une liste ET son onglet : deux onglets de la même route ne se marchent pas dessus.
  const cleSerie = (cle, adr) => { const o = ongletDe(new URL(adr)); return o ? cle + '#' + o : cle; };
  const chaines = new Map();   // adresse de la page suivante ⇒ la série qui l'a déjà demandée
  function serieDe(cle, u, suite) {
    let s = series.get(cle);
    if (!s || !suite) { const o = ongletDe(u); s = { chemin: cheminCtx(u.href) + (o ? '/' + o : ''), pages: 0, etat: 'en-cours', raison: '', connue: false }; series.set(cle, s); if (series.size > 20) series.delete(series.keys().next().value); }
    s.pages++;
    return s;
  }
  function finir(s, etat, raison = '') { const ch = s.etat !== etat || s.raison !== raison; s.etat = etat; s.raison = raison; s.connue = true; return ch; }
  // L'état des listes, pour le fond (jamais une valeur : un chemin réduit, un nombre de pages, un mot).
  function listesEtat() { return [...series.values()].filter((s) => s.connue).slice(-20).map((s) => ({ chemin: s.chemin, pages: s.pages, etat: s.etat, ...(s.raison ? { raison: s.raison } : {}) })); }
  // ⚠️ 5.826 : APRÈS les achats de la même réponse — « tout est lu » partait juste avant la dernière page, encore à ranger.
  function direListes() { Promise.resolve().then(() => { try { versRelais({ [ETIQ_A]: 1, listes: listesEtat() }, location.origin); } catch (_) {} }); }
  function suivre(url, d, suite = false) {
    try {
      const u = new URL(String(url), location.href);
      const cle = cleRoute(u);
      if (!routes.has(cle) || !objet(d)) return;
      const ip = infosPage(d);
      const signes = Object.values(ip).some((v) => v !== undefined);
      if (!signes && !suite) return;   // une réponse sans pagination dite : rien n'est conclu (ni complète, ni partielle)
      const s = serieDe(cleSerie(cle, u.href), u, suite);
      const fini = ip.plus === false || (ip.plus !== true && !ip.curseur && !ip.lien && (
        (ip.page !== undefined && ip.pages !== undefined && ip.pages > 0 && ip.page >= ip.pages) ||
        (ip.offset !== undefined && ip.parPage > 0 && ip.total !== undefined && ip.offset + ip.parPage >= ip.total) ||
        ip.finDite === true));
      const plusDit = ip.plus === true || !!ip.curseur || !!ip.lien || (ip.page !== undefined && ip.pages !== undefined && ip.page < ip.pages) || (ip.page !== undefined && ip.pageSuivante === ip.page + 1) || (ip.offset !== undefined && ip.total !== undefined && ip.parPage > 0 && ip.offset + ip.parPage < ip.total);
      let ch = false;
      if (fini) ch = finir(s, 'complete');
      else {
        let adr = '';
        // (a) le lien que le bot donne : même domaine, même chemin, lecture permise.
        if (ip.lien) { try { const n = new URL(ip.lien, u.href); if (routeLisible(n) && cleRoute(n) === cle && n.href !== u.href) adr = n.href; } catch (_) {} }
        // (b) le curseur, sous le nom appris (la page l'a utilisé) ou mesuré.
        if (!adr && ip.curseur) {
          curseursVus.set(ip.curseur, cle);
          if (curseursVus.size > 400) curseursVus.delete(curseursVus.keys().next().value);
          const nom = curseurAppris.get(cle) || CURSEUR_MESURE[DOMAINE];
          if (nom) { const s2 = new URL(u.href); s2.searchParams.set(nom, ip.curseur); adr = s2.href; }
        }
        // (c) la page n°, sous le paramètre qui porte déjà ce numéro.
        if (!adr && ip.page !== undefined && (ip.plus === true || (ip.pages !== undefined && ip.page < ip.pages) || ip.pageSuivante === ip.page + 1)) {
          const nom = paramValant(u, ip.page, 'page'); if (nom) { const s2 = new URL(u.href); s2.searchParams.set(nom, String(ip.page + 1)); adr = s2.href; }
        }
        // (d) le décalage, sous le paramètre qui porte déjà ce décalage.
        if (!adr && ip.offset !== undefined && ip.parPage > 0 && (ip.plus === true || (ip.total !== undefined && ip.offset + ip.parPage < ip.total))) {
          const nom = paramValant(u, ip.offset, 'offset'); if (nom) { const s2 = new URL(u.href); s2.searchParams.set(nom, String(ip.offset + ip.parPage)); adr = s2.href; }
        }
        // Rien pour demander la suite : « il en reste » dit ⇒ la page n'a pas encore montré comment (`nom-inconnu`) ;
        // rien de clair (des champs de pagination sans sens sûr) ⇒ `pas-su` — jamais « complète ».
        if (!adr) ch = finir(s, 'partielle', plusDit ? 'nom-inconnu' : 'pas-su');
        else if (s.pages >= GARDE_SERIE) ch = finir(s, 'partielle', 'garde');
        // 5.817 : la page a redemandé sa première page (retour sur l'onglet, rafraîchissement) : la suite est déjà lue ou en route — elle garde
        // l'état de cette lecture-là. Avant : dite « pas lue jusqu'au bout » alors que tout était lu. Une vraie boucle (dans une suite) reste dite.
        else if (lecture.enFile.has(adr) && !suite && chaines.has(adr)) { const av = chaines.get(adr); if (av !== s) { s.pages = Math.max(s.pages, av.pages); s.connue = true; s.etat = av.etat; s.raison = av.raison; if (av.etat === 'en-cours') { series.set(cleSerie(cle, u.href), av); } ch = true; } }
        else if (lecture.enFile.has(adr)) ch = finir(s, 'partielle', 'boucle');
        else if (lecture.arret) ch = finir(s, 'partielle', lecture.arret);
        else { s.connue = true; s.etat = 'en-cours'; s.raison = ''; chaines.set(adr, s); if (chaines.size > 400) chaines.delete(chaines.keys().next().value); enfiler(cle, adr, true); }
      }
      if (ch) direListes();
      suivreOnglets(u, d);
    } catch (_) {}
  }
  function enfiler(cle, adr, suite = false, doux = false) {
    if (lecture.arret || lecture.enFile.has(adr) || lecture.file.length > 200) return false;
    lecture.enFile.add(adr); lecture.file.push({ cle, adr, suite, doux });
    pomper(); return true;
  }
  const attendreMs = (ms) => new Promise((r) => setTimeout(r, ms));
  function arreter(raison, rep = null) {
    lecture.arret = raison; lecture.pageOk = false; lecture.jusqua = 0;
    if (raison !== 'reseau') { let ra = 0; try { ra = Number(rep && rep.headers && rep.headers.get('retry-after')) || 0; } catch (_) { ra = 0; }
      lecture.jusqua = Date.now() + Math.max(Math.min(240, 15 * 2 ** lecture.palier) * 60000, Math.min(ra, 86400) * 1000); lecture.palier = Math.min(4, lecture.palier + 1); }
    lecture.file.length = 0;   // le rafraîchissement redemande tout depuis le début
    for (const s of series.values()) if (s.etat === 'en-cours') finir(s, 'partielle', raison);
    direListes();
  }
  // 5.826 (1er janv., `kopsdirect`) LA SESSION DE L'OUTIL EXPIRÉE SE DIT. Avant, un 401 arrêtait la lecture sans un mot : VRM paraissait
  //   « à jour » alors qu'il ne lisait plus rien. Un 401 sur SES listes d'achats (ou à notre lecture) ⇒ dit tout de suite ; un 401
  //   ailleurs sur l'API de l'outil ⇒ seulement si aucune de ses listes n'a répondu dans les 20 s (une route annexe peut refuser seule).
  //   Une fois par page ; la prochaine lecture réussie la lève (le fond, sur la preuve : des achats ou des comptes lus).
  let sessionDite = false, tSession = 0;
  function direSession() { if (sessionDite) return; sessionDite = true; try { versRelais({ [ETIQ_A]: 1, session: 'expiree' }, location.origin); } catch (_) {} }
  function noterReponsePage(adresse, statut) {
    try {
      const u = new URL(String(adresse), location.href);
      if (!memeOutil(u.hostname) || !/^\/api\//.test(u.pathname)) return;
      const liste = !!(LM && LM.espace.test(u.pathname));
      if (statut >= 200 && statut < 300) { if (liste) { clearTimeout(tSession); tSession = 0; sessionDite = false; } return; }
      if (statut !== 401) return;
      if (liste) direSession(); else if (LM && !tSession && !sessionDite) tSession = setTimeout(direSession, 20000);
    } catch (_) {}
  }
  async function pomper() {
    if (lecture.enCours) return;
    lecture.enCours = true;
    try {
      while (lecture.file.length && !lecture.arret) {
        const t = lecture.file.shift();
        const r = routes.get(t.cle) || routesDetail.get(t.cle); if (!r) continue;
        // Le budget : les PREMIÈRES pages seulement (une liste commencée se lit jusqu'au bout).
        if (!t.suite) { if (lecture.budget <= 0) { const s = series.get(cleSerie(t.cle, t.adr)); if (s && finir(s, 'partielle', 'budget')) direListes(); continue; } lecture.budget--; }
        await attendreMs(1500 + Math.floor(Math.random() * 2500));
        lecture.rejouees++;
        let rep = null;
        try { rep = await r.faire(t.adr); } catch (_) { arreter('reseau'); break; }
        if (t.doux && rep && (rep.status === 400 || rep.status === 404 || rep.status === 422)) { const s = series.get(cleSerie(t.cle, t.adr)); if (s && s.etat === 'en-cours' && finir(s, 'partielle', 'onglet-inconnu')) direListes(); continue; }   // un onglet que l'outil ne connaît pas : il se tait, le reste continue
        if (r.essai && rep && (rep.status === 401 || rep.status === 403)) { routes.delete(t.cle); versRelais({ [ETIQ_A]: 1, adresse: { u: r.essai, s: 'xhr', c: 'same-origin', refus: true } }, location.origin); continue; }   // 5.817 : pas la session du navigateur
        if (!rep || !rep.ok) { if (rep && rep.status === 401) direSession(); arreter('refus-' + (rep ? rep.status : 0), rep); break; }
        noterReponsePage(t.adr, rep.status);
        lecture.palier = 0;
        let texte = ''; try { texte = await rep.text(); } catch (_) { texte = ''; }
        relever(t.adr, 'GET', rep.status, texte, '', t.suite);
        try { versRelais({ [ETIQ_A]: 1, lecture: { rejouees: lecture.rejouees, reste: lecture.file.length, arret: lecture.arret } }, location.origin); } catch (_) {}
      }
    } finally { lecture.enCours = false; }
  }
  // Rafraîchir : la première page de chaque liste déjà demandée par la page, toutes les 8 à 14 min.
  function rafraichir() {
    try {
      lecture.budget = Math.min(BUDGET_PAGE, lecture.budget + 20);
      if (lecture.arret && Date.now() >= lecture.jusqua && (lecture.pageOk || !/^refus-40[13]$/.test(lecture.arret))) lecture.arret = '';
      if (lecture.arret) { direListes(); armerRafraichir(); return; }   // toujours arrêtée : redit, avec sa raison
      lecture.enFile.clear(); chaines.clear(); ongletsLus.clear();
      for (const [cle, r] of routes) if (!(LM && dernierEspace && cle === cleRoute(new URL(dernierEspace.hote + LM.chemin)))) enfiler(cle, r.base);
      demanderDepart(true);
    } catch (_) {}
    armerRafraichir();
  }
  // (un minuteur « unref » là où il existe — un banc sous Node ne reste pas ouvert pour lui ; dans Chrome, un nombre)
  function armerRafraichir() { try { const t = setTimeout(rafraichir, (8 + Math.random() * 6) * 60000); if (t && typeof t.unref === 'function') t.unref(); } catch (_) {} }
  armerRafraichir();
  try { window.__vrmTiersLecture = () => ({ budget: lecture.budget, arret: lecture.arret, rejouees: lecture.rejouees, file: lecture.file.length, routes: routes.size, listes: listesEtat() }); } catch (_) {}

  // fetch : la réponse rendue à la page est l'ORIGINALE ; on lit un clone, après coup.
  try {
    const f0 = window.fetch;
    if (typeof f0 === 'function') {
      f0Page = f0;
      window.fetch = function (entree, init) {
        const p = f0.apply(this, arguments);
        try {
          const url = entree && typeof entree === 'object' && 'url' in entree ? entree.url : entree;
          const methode = (init && init.method) || (entree && typeof entree === 'object' && entree.method) || 'GET';
          const op = operation(init && init.body);
          if (String(methode).toUpperCase() === 'GET') noterRoute(f0, entree, init, url);
          p.then((r) => {
            try {
              if (r) noterReponsePage(r.url || url, r.status);
              if (!r || !r.ok) return;
              if (lecture.arret && memeOutil(new URL(String(r.url || url), location.href).hostname)) lecture.pageOk = true;   // une réponse obtenue par la PAGE
              const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
              // 21 déc. (`kopsretours`) : le PDF d'un bordereau de retour que la PAGE télécharge elle-même, à l'adresse EXACTE
              // lue dans SA conversation (identité) — jamais une requête de plus.
              if (/application\/pdf/i.test(ct)) { pdfRetour(String(url || ''), r); return; }
              if (ct && !/json/i.test(ct)) return;
              r.clone().text().then((t) => relever(url, methode, r.status, t, op), () => {});
            } catch (_) {}
          }, () => {});
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}
  function pdfRetour(url, r) {
    try {
      let cle = null; try { cle = liensRetour.get(new URL(url, location.href).href) || liensRetour.get(url) || (r.url ? liensRetour.get(r.url) : null); } catch (_) { cle = null; }
      if (!cle || !cle.tx) return;
      r.clone().arrayBuffer().then((buf) => {
        try {
          if (!buf || buf.byteLength < 100 || buf.byteLength > 3 * 1024 * 1024) return;
          const u8 = new Uint8Array(buf);
          if (!(u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46)) return;   // « %PDF »
          let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          versRelais({ [ETIQ_A]: 1, retourPdf: { tx: cle.tx, conv: cle.conv, b64: btoa(bin) } }, location.origin);
        } catch (_) {}
      }, () => {});
    } catch (_) {}
  }
  // XMLHttpRequest : un écouteur « load » en plus, rien d'autre.
  try {
    const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
    if (X) {
      const open0 = X.open, send0 = X.send;
      X.open = function (methode, url) { try { this.__vrmTiers = { methode, url }; } catch (_) {} return open0.apply(this, arguments); };
      X.send = function (corps) {
        try {
          const i = this.__vrmTiers;
          if (i) {
            if (String(i.methode || 'GET').toUpperCase() === 'GET') noterDemande(new URL(String(i.url), location.href), { s: 'xhr', c: this.withCredentials ? 'include' : 'same-origin' }, null);
            const op = operation(corps);
            this.addEventListener('load', () => {
              try {
                noterReponsePage(this.responseURL || i.url, this.status);
                if (this.status < 200 || this.status >= 300) return;
                if (lecture.arret && memeOutil(new URL(String(this.responseURL || i.url), location.href).hostname)) lecture.pageOk = true;
                const rt = this.responseType;
                if ((rt === 'blob' || rt === 'arraybuffer') && /application\/pdf/i.test(String(this.getResponseHeader('content-type') || ''))) {
                  const rep = this.response; const ab = rt === 'blob' ? () => rep.arrayBuffer() : () => Promise.resolve(rep);
                  pdfRetour(String(i.url || ''), { url: this.responseURL || '', clone: () => ({ arrayBuffer: ab }) }); return;
                }
                if (rt === 'json') relever(i.url, i.methode, this.status, this.response, op);
                else if (rt === '' || rt === 'text') relever(i.url, i.methode, this.status, this.responseText, op);
              } catch (_) {}
            });
          }
        } catch (_) {}
        return send0.apply(this, arguments);
      };
    }
  } catch (_) {}
})();
