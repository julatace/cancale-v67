// FABRIQUÉ par scripts/recopie-lecture-kops.cjs depuis vinted-sync-extension/tiers-forme.js — ne pas modifier ici.
// La lecture d'un achat d'un outil de comptes d'achat (identité Vinted exigée, jamais une ressemblance), pour une copie
// de ce que la page a reçu. `pageUrl` = l'adresse de la page qui a reçu la réponse (son contexte : « achats », « comptes »…).
'use strict';
globalThis.VRM_LECTURE_KOPS = function lectureKops(pageUrl) {
  const location = (() => { try { const u = new URL(String(pageUrl || 'https://kops.gg/')); return { href: u.href, pathname: u.pathname }; } catch (_) { return { href: 'https://kops.gg/', pathname: '/' }; } })();
  const APRES_NOM = /^(?:users?|members?|profiles?|profile|sellers?|buyers?|accounts?|comptes?|u|by|username|pseudo|login)$/;
  function cheminCtx(url) {
    try {
      const u = new URL(String(url), location.href);
      let apres = false;
      return '/' + u.pathname.split('/').filter(Boolean).slice(0, 12).map((s) => { const g = !apres && /^[a-z][a-z_-]{0,29}$/.test(s) ? s : ':x'; apres = APRES_NOM.test(s); return g; }).join('/');
    } catch (_) { return ''; }
  }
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
  // 5.577 (7 déc.) Les CHAMPS MACHINE de l'état : le code de l'outil (texte) et le code Vinted (3 chiffres, sous un nom Vinted).
  const K_CODE_STATUT = N(['statuskey', 'statusslug', 'statuscode', 'statusid', 'statusenum', 'statustype']);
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
  // 5.578 (`vtoolscapte`) : un outil en français (VTools) dit « commandes » pour ses achats — ces scripts ne tournent QUE sur les
  // outils de ses comptes d'ACHAT ; un rôle vendeur dit l'écarte toujours (RE_VEND).
  const RE_CTX_ACHAT = /purchas|achat|bought|commande/i;
  const RE_CTX_CMD = /order|purchas|achat|commande/i;
  const RE_CTX_COMPTES = /accounts|comptes|vinted_?accounts|(?:^|\/)account\/list/i;
  const RE_CTX_CONV = /conversation|inbox|message|thread|chat/i;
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
  // Un compte (le sien, dans l'outil) : pseudo, identifiant VINTED, état — rien d'autre n'est lu.
  function compteObjet(v) {
    if (!objet(v)) return null;
    let pseudo = '', id = '', etat = '', email = '';
    for (const k of Object.keys(v)) {
      const nk = NK(k);
      if (!pseudo && K_LOGIN.has(nk)) pseudo = pseudoDe(v[k]);
      else if (!id && K_UID.has(nk)) id = chiffres(v[k], 1, 20);
      else if (!email && K_EMAIL.has(nk)) email = emailDe(v[k]);
      else if (!etat && (nk === 'status' || nk === 'state' || nk === 'statut') && typeof v[k] === 'string') etat = txt(v[k], 30);
    }
    return pseudo || id ? { pseudo, id, etat, email } : null;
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
    for (const k of Object.keys(o)) if (K_ITEMS.has(NK(k)) && Array.isArray(o[k])) for (const x of o[k].slice(0, 20)) { const i = chiffres(x, 4, 20); if (i && !items.includes(i)) items.push(i); }
    if (!tx && !items.length) return null;
    let role = '';
    for (const k of Object.keys(o)) if (K_ROLE.has(NK(k)) && typeof o[k] === 'string') { role = o[k].trim(); break; }
    if (RE_VEND.test(role)) return { ecarte: 'vente' };
    // Un article SEUL (sans n° de transaction) n'est un achat que si l'API ou les clés le disent (jamais la page seule :
    // une page « Achats » charge aussi des listes d'articles à vendre).
    const achatDit = RE_ACH.test(role) || RE_CTX_ACHAT.test(ctxApi) || (tx && RE_CTX_ACHAT.test(ctxPage));
    if (!achatDit) return { ecarte: 'pas-un-achat' };
    const prix = montant(o, K_PRIX, K_PRIX_C), total = montant(o, K_TOTAL, K_TOTAL_C);
    const dv = prendre(o, K_DEVISE, 0);
    const deviseAchat = dv ? deviseDe(dv.v) : '';
    const devises = [prix, total].filter(Boolean).map((m) => m.devise || deviseAchat);
    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise' };
    const prot = montant(o, K_PROT), port = montant(o, K_PORT);
    const eur = (m) => (m && (!(m.devise || deviseAchat) || (m.devise || deviseAchat) === 'EUR') ? m.c : null);
    // Un montant est SÛR s'il porte « EUR » (ou €) et n'est pas un nombre entier ambigu ; sinon il n'est que montré.
    const incertain = [prix, total].filter(Boolean).some((m) => m.entier || !(m.devise || deviseAchat));
    const g = (noms, f, prof = 3, s = true) => { const r = prendre(o, noms, prof, s); return r ? f(r.v) : ''; };
    let nb = 0; { const r = prendre(o, K_NB, 2); if (r && Number.isInteger(Number(r.v)) && Number(r.v) > 0 && Number(r.v) < 1000) nb = Number(r.v); }
    if (!nb && Array.isArray(o.items) && o.items.length > 1) nb = o.items.length;
    const pt = pointDe(o) || {};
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
      formulation: g(K_FORMULATION, (v) => txt(v, 160)), statut: g(K_STATUT, (v) => (typeof v === 'string' ? txt(v, 80) : '')), groupe: g(K_GROUPE, (v) => (typeof v === 'string' ? txt(v, 60) : ''), 1),
      codeStatut: g(K_CODE_STATUT, (v) => (typeof v === 'string' && /^[A-Za-z][A-Za-z0-9_-]{1,39}$/.test(v.trim()) ? v.trim() : ''), 1),
      statutCode: g(K_CODE_VINTED, (v) => { const n = typeof v === 'number' ? v : /^\d{3}$/.test(String(v).trim()) ? Number(String(v).trim()) : NaN; return Number.isInteger(n) && n >= 100 && n <= 999 ? n : ''; }, 1),
      commandee: g(K_COMMANDEE, dateDe, 1), expediee: g(K_EXPEDIEE, dateDe), disponible: g(K_DISPO, dateDe), livree: g(K_LIVREE, dateDe), limite: g(K_LIMITE, dateDe),
      transporteur: g(K_TRANSP, (v) => texteDe(v, 60), 3, false),
      suivi: g(K_SUIVI, (v) => { const t = txt(v, 40).replace(/\s+/g, '').toUpperCase(); return /^[A-Z0-9-]{6,40}$/.test(t) ? t : ''; }),
      point: pt.nom || '', adressePoint: pt.adr || '',
      codeRetrait: g(K_CODE, (v) => { const t = txt(objet(v) ? v.code : v, 30); return /^[A-Za-z0-9]{3,24}$/.test(t) ? t : ''; }, 3, false),
      conv: g(K_CONV, (v) => chiffres(v, 5, 20), 2),
    };
    if (!tx) delete rec.tx;
    for (const k of Object.keys(rec)) if (rec[k] === '' || rec[k] == null || (Array.isArray(rec[k]) && !rec[k].length)) delete rec[k];
    return { rec, compteEmail: cpt.email || '' };
  }
  // Toute la réponse : achats (un achat n'est pas cherché DANS un achat), comptes, liens conversation ⇒ transaction.
  function capterDe(d, cheminApi) {
    const recs = [], comptes = [], convs = [], ecartes = {};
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
      if (r && r.ecarte) { ecartes[r.ecarte] = (ecartes[r.ecarte] || 0) + 1; return; }
      if (sousComptes && comptes.length < 500) { const c = compteObjet(x); if (c && c.pseudo) { comptes.push(c); return; } }
      for (const k of Object.keys(x)) {
        const nk = NK(k), v = x[k];
        if (!v || typeof v !== 'object') continue;
        // La liste des COMPTES de l'outil (sous « accounts / comptes ») : chaque entrée est un compte, rien d'autre n'est lu.
        if (/^(?:accounts|comptes|vintedaccounts)$/.test(nk)) { walk(v, cles, prof + 1, true); continue; }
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
    return { recs, comptes, convs, ecartes };
  }
  return { capterDe, cheminCtx };
};
