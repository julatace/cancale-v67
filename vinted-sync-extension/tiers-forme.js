// ══════════════════════════════════════════════════════════════════════════════
//  tiers-forme.js — 5.486 (1er déc.) — LA FORME DES PAGES D'UN AUTRE OUTIL VINTED (monde de la page)
//  5.515 (3 déc.) : + les ACHATS sûrs (n° de transaction + EUR, liste blanche de noms), WebSocket, hôtes d'API ailleurs,
//  et le complément lu à l'écran (« Dépassé », code) sur une rangée déjà identifiée — voir plus bas.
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
  const MAX_ENVOIS = 60;          // par page chargée
  const MAX_FORME = 120;          // lignes de forme par réponse
  const MAX_OCTETS = 3e6;         // une réponse plus grosse n'est pas lue
  let envois = 0;
  const vus = new Set();
  const HOTE = String(location.hostname || '').toLowerCase();
  // Le domaine de l'outil (les deux derniers morceaux) : son API peut être un sous-domaine (api.<domaine>).
  const DOMAINE = HOTE.split('.').slice(-2).join('.');
  // 5.515 : un outil a pu changer de domaine (l'ancien reste servi pour son API) : la FAMILLE de l'onglet compte comme
  // le même outil — jamais un autre outil (le fond revérifie : l'API relevée doit être du même outil que l'onglet).
  const FAMILLES = [['getkops.com', 'kops.gg'], ['v-tools.com']];
  const DOMAINES = (FAMILLES.find((f) => f.includes(DOMAINE)) || [DOMAINE]).filter(Boolean);
  const memeOutil = (h) => { h = String(h || '').toLowerCase(); return DOMAINES.some((d) => h === d || h.endsWith('.' + d)); };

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
        if (ks.length > 40 || homogene || (ks.length && noms.every((n) => n === '#'))) {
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
  function relever(url, methode, statut, texteOuObjet, op) {
    try {
      const c = chemin(url);
      if (!c) { noterAilleurs(url); return; }
      let d = texteOuObjet;
      if (typeof d === 'string') {
        if (d.length > MAX_OCTETS) return;
        let t = d.trim();
        // 5.515 : une trame WebSocket de type socket.io (« 42[…] ») : le préfixe numérique ôté.
        if (/^\d{1,3}[[{]/.test(t)) t = t.replace(/^\d{1,3}/, '');
        if (!(t[0] === '{' || t[0] === '[')) return;
        d = JSON.parse(t);
      }
      if (!d || typeof d !== 'object') return;
      // 5.515 : les achats SÛRS (liste blanche, voir plus haut) — à chaque réponse, la forme une fois par signature.
      envoyerAchats(d, c.chemin);
      if (envois >= MAX_ENVOIS) return;
      const f = forme(d);
      const m = String(methode || 'GET').toUpperCase().slice(0, 8);
      const sig = `${m} ${c.hote}${c.chemin} ${op} ${f.join('|')}`;
      if (vus.has(sig)) return;
      vus.add(sig); envois++;
      window.postMessage({ [ETIQ]: 1, hote: c.hote, chemin: c.chemin, methode: m, statut: Number(statut) || 0, op, forme: f }, location.origin);
    } catch (_) { /* une forme ratée ne touche jamais la page */ }
  }

  // ══ 5.515 (3 déc., `achatsautreoutil`) — LES ACHATS, quand la réponse le dit SANS AMBIGUÏTÉ ═══════════════════════
  // Julien : « que l'extension capte l'achat quand j'ouvre ces pages ». La forme réelle n'est pas encore relevée chez
  // lui : on ne range un achat QUE si l'objet le dit lui-même, sous des noms explicites (règles fixées,
  // docs/passation/2026-12-03-achats-autre-outil-capture.md) :
  //   · un n° de transaction Vinted sous un nom explicite (`transaction_id`, `transactionId`, `vinted_transaction_id`…),
  //     ou `transaction.id` dans un objet rangé sous « order / purchase / achat / commande » ;
  //   · un ACHAT : rôle acheteur dit, ou la réponse / la page parle d'achats (purchase, achat, bought) ; un rôle
  //     vendeur dit ⇒ jamais ;
  //   · un montant avec SA devise, EUR (autre devise ⇒ écarté et compté, jamais converti ; devise pas dite ⇒ rien).
  // Sinon RIEN (la forme seule). Jamais deviné, jamais par titre ; « pas su » ≠ vide.
  // Les champs sont tirés ICI, sur une liste blanche de NOMS ; le corps n'est jamais envoyé. Rien de l'autre personne :
  // les branches vendeur, utilisateur, destinataire, adresse de livraison, messages ne sont jamais parcourues ; seul le
  // pseudo du COMPTE D'ACHAT (branche `account`) est gardé.
  const ETIQ_A = '__vrmTiersAchats1';
  const NK = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const N = (l) => new Set(l);
  const K_TX = N(['transactionid', 'vintedtransactionid', 'vintedtxid']);
  // Branches jamais parcourues (personnes, adresses, messages) — le compte d'achat a sa propre lecture.
  const INTERDIT = /^(?:sellers?|vendeurs?|users?|owners?|recipients?|destinataires?|addressedto|adresseea|adresse|address(?:es)?|shippingaddress|deliveryaddress|billingaddress|buyeraddress|useraddress|messages?|conversations?|chats?|counterpart|counterparty|oppositeuser|buyers?|acheteurs?|senders?|receivers?|expediteurs?|from|to|reviews?|feedbacks?|accounts?|comptes?|buyeraccount|vintedaccount|profiles?)$/;
  const K_POINT = N(['pickuppoint', 'relaypoint', 'pointrelais', 'dropoffpoint', 'parcelshop', 'servicepoint', 'pickuplocation', 'pickupplace', 'relay']);
  const K_COMPTE = N(['account', 'buyeraccount', 'vintedaccount', 'compte']);
  const K_PRIX = N(['price', 'itemprice', 'priceamount', 'pricenumeric', 'prix']);
  const K_PRIX_C = N(['pricecents', 'priceincents', 'itempricecents']);
  const K_TOTAL = N(['total', 'totalprice', 'totalamount', 'totalpaid', 'amountpaid', 'totalpricenumeric', 'paidamount', 'totalpaye']);
  const K_TOTAL_C = N(['totalcents', 'totalpricecents', 'totalamountcents', 'amountpaidcents']);
  const K_PROT = N(['servicefee', 'buyerprotectionfee', 'buyerprotection', 'protectionfee', 'buyerfee']);
  const K_PORT = N(['shippingfee', 'shipmentprice', 'shippingprice', 'shippingcost', 'deliveryprice', 'postageprice', 'shippingamount']);
  const K_DEVISE = N(['currency', 'currencycode', 'currencyiso', 'devise']);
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
  const K_COMMANDEE = N(['orderedat', 'orderdate', 'purchasedat', 'boughtat', 'createdat', 'paidat', 'date', 'commandele']);
  const K_EXPEDIEE = N(['shippedat', 'sentat']);
  const K_DISPO = N(['availableat', 'readyforpickupat', 'arrivedat', 'availableforpickupat']);
  const K_LIVREE = N(['deliveredat', 'receivedat', 'pickedupat']);
  const K_LIMITE = N(['deadline', 'pickupdeadline', 'dueat', 'deadlineat', 'expiresat', 'pickupuntil', 'pickupexpiresat', 'pickupduedate']);
  const K_TRANSP = N(['carrier', 'carriername', 'carriercode', 'shippingcarrier', 'transporteur', 'shippingprovider', 'carrierslug']);
  const K_SUIVI = N(['trackingnumber', 'trackingcode', 'trackingid', 'parcelnumber', 'tracking']);
  const K_CODE = N(['pickupcode', 'collectioncode', 'withdrawalcode', 'retrievalcode', 'codederetrait', 'pickuppin', 'pincode']);
  const K_CONV = N(['conversationid', 'threadid']);
  const K_ROLE = N(['role', 'side', 'userside', 'userrole', 'direction', 'ordertype', 'transactiontype']);
  const K_LOGIN = N(['login', 'username', 'pseudo', 'nickname', 'name']);
  const K_PNOM = N(['name', 'title', 'label', 'nom', 'displayname']);
  const K_PADR = N(['address', 'fulladdress', 'adresse', 'formattedaddress']);
  const RE_VEND = /^(?:seller|sell|sold|sale|sales|vendeur|vendeuse|vente|ventes)$/i;
  const RE_ACH = /^(?:buyer|buy|bought|purchase|purchases|purchased|acheteur|acheteuse|achat|achats)$/i;
  const RE_CTX_ACHAT = /purchas|achat|bought/i;
  const RE_CTX_CMD = /order|purchas|achat|commande/i;
  const txt = (v, max) => (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) ? String(v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const chiffres = (v, a = 5, b = 20) => { const t = typeof v === 'number' && Number.isSafeInteger(v) ? String(v) : typeof v === 'string' ? v.trim() : ''; return new RegExp(`^\\d{${a},${b}}$`).test(t) ? t : ''; };
  const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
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
  const centimesDe = (v, enCentimes) => {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return enCentimes ? (Number.isSafeInteger(v) ? v : null) : Math.round(v * 100);
    if (typeof v !== 'string') return null;
    let t = v.replace(/[\s\u00a0\u202f€]|eur(?:os?)?/gi, '');
    if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    const c = enCentimes ? Number(t) : Math.round(Number(t) * 100);
    return Number.isSafeInteger(c) ? c : null;
  };
  const deviseDe = (v) => { const t = txt(v, 8).toUpperCase(); return t === '€' || t === 'EURO' || t === 'EUROS' ? 'EUR' : /^[A-Z]{3}$/.test(t) ? t : ''; };
  // Un montant : { c, devise } — la devise de l'objet montant, sinon celle posée à côté (même objet).
  function montant(o, noms, nomsC) {
    const lire = (r, enC) => {
      if (!r) return null;
      let v = r.v, devise = '';
      if (objet(v)) {
        const d = Object.keys(v).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(v[d]) : '';
        const ac = Object.keys(v).find((k) => /^(?:amountcents|cents|valuecents)$/.test(NK(k)));
        if (ac) { const c = centimesDe(v[ac], true); return c == null ? null : { c, devise }; }
        const a = Object.keys(v).find((k) => K_MONTANT.has(NK(k))); v = a ? v[a] : undefined;
      }
      if (!devise && r.ou) { const d = Object.keys(r.ou).find((k) => K_DEVISE.has(NK(k))); devise = d ? deviseDe(r.ou[d]) : ''; }
      if (!devise && typeof v === 'string' && /€/.test(v)) devise = 'EUR';
      const c = centimesDe(v, enC);
      return c == null ? null : { c, devise };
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
  // Le compte d'ACHAT (le sien) : seulement la branche `account` (ou `account_login`…), au premier niveau de l'achat.
  function compteDe(o) {
    for (const k of Object.keys(o)) {
      const nk = NK(k), v = o[k];
      if (K_COMPTE.has(nk) && objet(v)) {
        const kl = Object.keys(v).find((y) => K_LOGIN.has(NK(y))), ki = Object.keys(v).find((y) => /^(?:id|vinteduserid|userid|vintedid)$/.test(NK(y)));
        return { login: kl ? txt(v[kl], 60) : '', id: ki ? chiffres(v[ki], 1, 20) : '' };
      }
      if (K_COMPTE.has(nk) && typeof v === 'string') return { login: txt(v, 60), id: '' };
    }
    const l = prendre(o, N(['accountlogin', 'accountname', 'accountusername', 'accountpseudo']), 1);
    const i = prendre(o, N(['accountid', 'vintedaccountid', 'accountvinteduserid']), 1);
    return { login: l ? txt(l.v, 60) : '', id: i ? chiffres(i.v, 1, 20) : '' };
  }
  // Un objet ⇒ { rec } (un achat sûr), { ecarte: raison }, ou null (pas un achat qui se dit).
  function achatDe(o, ctx) {
    let tx = '';
    for (const k of Object.keys(o)) if (K_TX.has(NK(k))) { tx = chiffres(o[k]); if (tx) break; }
    if (!tx && objet(o.transaction) && RE_CTX_CMD.test(ctx)) tx = chiffres(o.transaction.id);
    if (!tx) return null;
    let role = '';
    for (const k of Object.keys(o)) if (K_ROLE.has(NK(k)) && typeof o[k] === 'string') { role = o[k].trim(); break; }
    if (RE_VEND.test(role)) return { ecarte: 'vente' };
    if (!RE_ACH.test(role) && !RE_CTX_ACHAT.test(ctx)) return { ecarte: 'pas-un-achat' };
    const prix = montant(o, K_PRIX, K_PRIX_C), total = montant(o, K_TOTAL, K_TOTAL_C);
    const dv = prendre(o, K_DEVISE, 0);
    const deviseAchat = dv ? deviseDe(dv.v) : '';
    if (!prix && !total) return { ecarte: 'sans-montant' };
    const devises = [prix, total].filter(Boolean).map((m) => m.devise || deviseAchat);
    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise' };
    if (!devises.length || !devises.every((d) => d === 'EUR')) return { ecarte: 'devise-inconnue' };
    const prot = montant(o, K_PROT), port = montant(o, K_PORT);
    const eur = (m) => (m && (m.devise || deviseAchat) === 'EUR' ? m.c : null);
    // `s` : une feuille seulement (un objet sous ce nom est parcouru, pas pris).
    const g = (noms, f, prof = 3, s = true) => { const r = prendre(o, noms, prof, s); return r ? f(r.v) : ''; };
    const items = [];
    { const r = prendre(o, K_ITEM, 3, true); const i = r ? chiffres(r.v, 4, 20) : ''; if (i) items.push(i); }
    if (objet(o.item)) { const i = chiffres(o.item.id, 4, 20); if (i && !items.includes(i)) items.push(i); }
    { const r = prendre(o, K_ITEMS, 2); if (r && Array.isArray(r.v)) for (const x of r.v.slice(0, 20)) { const i = chiffres(x, 4, 20); if (i && !items.includes(i)) items.push(i); } }
    let nb = 0; { const r = prendre(o, K_NB, 2); if (r && Number.isInteger(Number(r.v)) && Number(r.v) > 0 && Number(r.v) < 1000) nb = Number(r.v); }
    if (!nb && Array.isArray(o.items) && o.items.length > 1) nb = o.items.length;
    const pt = pointDe(o) || {};
    const cpt = compteDe(o);
    const rec = {
      cle: 'tx:' + tx, tx, items,
      compte: cpt.login, compteId: cpt.id,
      role: RE_ACH.test(role) ? 'acheteur' : '',
      titre: g(K_TITRE, (v) => txt(v, 200)),
      tailles: (() => { const t = g(K_TAILLE, (v) => texteDe(v, 20), 3, false); return t ? [t] : []; })(),
      photo: g(K_PHOTO, urlPhoto, 3, false),
      nb: nb || 1,
      prixC: eur(prix), totalC: eur(total), protectionC: eur(prot), portC: eur(port), devise: 'EUR',
      formulation: g(K_FORMULATION, (v) => txt(v, 160)), statut: g(K_STATUT, (v) => (typeof v === 'string' ? txt(v, 80) : '')), groupe: g(K_GROUPE, (v) => (typeof v === 'string' ? txt(v, 60) : ''), 1),
      commandee: g(K_COMMANDEE, dateDe, 1), expediee: g(K_EXPEDIEE, dateDe), disponible: g(K_DISPO, dateDe), livree: g(K_LIVREE, dateDe), limite: g(K_LIMITE, dateDe),
      transporteur: g(K_TRANSP, (v) => texteDe(v, 60), 3, false),
      suivi: g(K_SUIVI, (v) => { const t = txt(v, 40).replace(/\s+/g, '').toUpperCase(); return /^[A-Z0-9-]{6,40}$/.test(t) ? t : ''; }),
      point: pt.nom || '', adressePoint: pt.adr || '',
      codeRetrait: g(K_CODE, (v) => { const t = txt(v, 30); return /^[A-Za-z0-9]{3,24}$/.test(t) ? t : ''; }),
      conv: g(K_CONV, (v) => chiffres(v, 5, 20), 2),
    };
    for (const k of Object.keys(rec)) if (rec[k] === '' || rec[k] == null || (Array.isArray(rec[k]) && !rec[k].length)) delete rec[k];
    return { rec };
  }
  // Toute la réponse : chaque objet qui se dit achat (profondeur et nombre bornés) ; un achat n'est pas cherché DANS un achat.
  function achatsDe(d, cheminApi) {
    const recs = [], ecartes = {};
    let noeuds = 0;
    const page = String(location.pathname || '') + ' ' + String(location.search || '');
    const walk = (x, cles, prof) => {
      if (noeuds++ > 20000 || prof > 9 || recs.length >= 500) return;
      if (Array.isArray(x)) { for (const e of x.slice(0, 1000)) if (e && typeof e === 'object') walk(e, cles, prof + 1); return; }
      if (!objet(x)) return;
      const r = achatDe(x, cles.join(' ') + ' ' + cheminApi + ' ' + page);
      if (r && r.rec) { recs.push(r.rec); return; }
      if (r && r.ecarte) { ecartes[r.ecarte] = (ecartes[r.ecarte] || 0) + 1; return; }
      for (const k of Object.keys(x)) { if (INTERDIT.test(NK(k))) continue; const v = x[k]; if (v && typeof v === 'object') walk(v, cles.concat(/^[A-Za-z_]{1,40}$/.test(k) ? [k] : []), prof + 1); }
    };
    try { walk(d, [], 0); } catch (_) {}
    return { recs, ecartes };
  }
  const connus = new Map();   // n° de suivi / n° de transaction ⇒ clé (pour le complément lu à l'écran)
  function envoyerAchats(d, cheminApi) {
    const { recs, ecartes } = achatsDe(d, cheminApi);
    if (!recs.length && !Object.keys(ecartes).length) return;
    for (const r of recs) { connus.set(r.tx, r.cle); if (r.suivi) connus.set(r.suivi, r.cle); }
    if (!recs.length) { window.postMessage({ [ETIQ_A]: 1, achats: [], ecartes }, location.origin); return; }
    for (let i = 0; i < recs.length; i += 100) window.postMessage({ [ETIQ_A]: 1, achats: recs.slice(i, i + 100), ecartes: i === 0 ? ecartes : {} }, location.origin);
    planifierEcran();
  }
  // ── Le COMPLÉMENT lu à l'écran : seulement sur une rangée DÉJÀ identifiée (SON n° de transaction ou de suivi écrit dans
  //    la rangée, et aucun autre). On n'en tire que « Dépassé » et un code de retrait affiché ; jamais un achat créé par l'écran.
  let tEcran = 0, nEcran = 0;
  function planifierEcran() { if (tEcran || nEcran >= 30) return; tEcran = setTimeout(() => { tEcran = 0; nEcran++; lireEcran(); }, 1500); }
  function lireEcran() {
    try {
      if (!connus.size || typeof document === 'undefined' || !document.querySelectorAll) return;
      const out = [];
      for (const el of Array.from(document.querySelectorAll('tr, [role="row"], li, article')).slice(0, 2000)) {
        const t = String(el.innerText || el.textContent || '');
        if (!t || t.length > 1500) continue;
        const cles = new Set(t.split(/[^A-Za-z0-9-]+/).map((x) => x.toUpperCase()).filter((x) => connus.has(x)).map((x) => connus.get(x)));
        if (cles.size !== 1) continue;                       // aucune ou deux identités : rien
        const cle = [...cles][0];
        const depasse = /(?:^|[^\p{L}])(?:dépassé|depasse|expired|overdue)(?![\p{L}])/iu.test(t);
        const m = /(?:code(?:\s+de\s+retrait)?|pickup\s+code)\s*[:：]?\s*([A-Z0-9]{4,12})\b/i.exec(t);
        const code = m && !connus.has(m[1].toUpperCase()) ? m[1] : '';
        if (depasse || code) out.push({ cle, depasse: depasse || undefined, codeRetrait: code || undefined });
      }
      if (out.length) window.postMessage({ [ETIQ_A]: 1, complements: out.slice(0, 200) }, location.origin);
    } catch (_) {}
  }
  try {
    if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
      let tObs = 0;
      const obs = new MutationObserver(() => { if (tObs || !connus.size) return; tObs = setTimeout(() => { tObs = 0; planifierEcran(); }, 5000); });
      const go = () => { try { obs.observe(document.documentElement, { childList: true, subtree: true }); } catch (_) {} };
      if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
    }
  } catch (_) {}
  // Les hôtes d'AUTRES domaines que la page interroge en JSON (leur NOM seul, une fois chacun) : pour savoir où vit l'API.
  const ailleursVus = new Set();
  function noterAilleurs(url) {
    try {
      const h = new URL(String(url), location.href).hostname.toLowerCase();
      if (!h || memeOutil(h) || ailleursVus.has(h) || ailleursVus.size >= 15 || !/^[a-z0-9.-]{3,80}$/.test(h)) return;
      ailleursVus.add(h); window.postMessage({ [ETIQ]: 1, ailleurs: h }, location.origin);
    } catch (_) {}
  }
  // fetch : la réponse rendue à la page est l'ORIGINALE ; on lit un clone, après coup.
  try {
    const f0 = window.fetch;
    if (typeof f0 === 'function') {
      window.fetch = function (entree, init) {
        const p = f0.apply(this, arguments);
        try {
          const url = entree && typeof entree === 'object' && 'url' in entree ? entree.url : entree;
          const methode = (init && init.method) || (entree && typeof entree === 'object' && entree.method) || 'GET';
          const op = operation(init && init.body);
          p.then((r) => {
            try {
              if (!r || !r.ok) return;
              const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
              if (ct && !/json/i.test(ct)) return;
              r.clone().text().then((t) => relever(url, methode, r.status, t, op), () => {});
            } catch (_) {}
          }, () => {});
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}
  // 5.515 — WebSocket : un écouteur « message » en plus sur les sockets que la PAGE ouvre vers SON outil ; rien d'envoyé,
  // la socket rendue est l'originale (même prototype, mêmes constantes).
  try {
    const W0 = window.WebSocket;
    if (typeof W0 === 'function') {
      const W = function (url, protocoles) {
        const ws = arguments.length > 1 ? new W0(url, protocoles) : new W0(url);
        try {
          const u = String(url || '');
          if (chemin(u.replace(/^ws(s?):/i, 'http$1:'))) ws.addEventListener('message', (ev) => { try { if (typeof ev.data === 'string') relever(u.replace(/^ws(s?):/i, 'http$1:'), 'WS', 200, ev.data, ''); } catch (_) {} });
        } catch (_) {}
        return ws;
      };
      W.prototype = W0.prototype;
      for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) { try { Object.defineProperty(W, k, { value: W0[k] }); } catch (_) {} }
      window.WebSocket = W;
    }
  } catch (_) {}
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
            const op = operation(corps);
            this.addEventListener('load', () => {
              try {
                if (this.status < 200 || this.status >= 300) return;
                const rt = this.responseType;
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
