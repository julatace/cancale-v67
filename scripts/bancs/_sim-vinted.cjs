// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE FAUX VINTED DE LA SIMULATION (24 nov.) — www.vinted.fr, api.vinted.fr, à la FORME MESURÉE
//
//  Une page unique (SPA) servie pour toute adresse HTML de www.vinted.fr : un en-tête avec la cloche, la liste de la
//  cloche lue sur `api.vinted.fr/inbox-notifications/v1/notifications` (forme mesurée : `notifications[]`,
//  `pagination`, chaque ligne `{id, body, link, photo, is_read, user_id, entry_type, photo_type, subject_id, updated_at,
//  small_photo_url}`, `link` = le lien d'APPLICATION `vintedfr://messaging?item_id=N&user_id=N&portal=fr`), une ligne
//  web par favori (`/inbox/want_it/new?receiver_id=&item_id=`), le clic qui ouvre la conversation par la page
//  (`POST api.vinted.fr/messaging/main/inquiries` 201 `{inquiry_id, transaction_id, conversation_id, read_after_write_token}`),
//  `/inbox/{uuid}` relue par `GET …/messaging/main/conversations/{uuid}` (nouvelle messagerie : `core_id_deprecated`,
//  `opposite_users[]`, `data.order_id`, `data.escrow_order_id`, PAS de `data.items`), la commande
//  `GET api.vinted.fr/escrow-orders/api/v2/escrow-orders/{id}` (`escrow_order.{id, items[], buyer_id, conversation_id,
//  current_user_side}`), l'offre (`POST /api/v2/transactions/{tx}/offers`) et le message
//  (`POST …/messaging/main/conversations/{uuid}/replies`), tous envoyés PAR LA PAGE quand VRM clique.
//  Le compte qui parle : le cookie `access_token_web` (domaine .vinted.fr). Chaque requête est NOTÉE.
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const crypto = require('crypto');

function fauxVinted({ jetonVinted, lireJwt }) {
  const st = {
    req: [],              // { h, m, p, q, uid, corps, status, t, origine }
    comptes: {},          // uid → { login, annonces:[{id,titre,prix}] , favoris:[{nid,itemId,userId,login}] }
    convs: new Map(),     // uuid → { uuid, core, itemId, buyer, seller, tx, order, messages:[], offres:[] }
    forcer: [],           // [{ h:'api', m:'POST', re, status, corps, fois }]
    captchaSur: null,     // RegExp de chemin : la page montre un captcha DataDome quand elle y arrive
    commande: {},         // réglages de la commande servie (désaccords) : { buyer, item, conv, cote }
    ancienneConv: 200,    // GET www /api/v2/conversations/{core} pour une conversation de la nouvelle messagerie
    lienWeb: 'receiver_id',
    demande: [],          // (4 déc., 5.523) « article:personne » : toucher CE favori montre la page de la DEMANDE (want_it/new, un composeur)
    sansLogin: false,     // (5.450) la nouvelle messagerie ne donne pas le pseudo de l'acheteur
    n: 0,
    // (24 nov., 5.440.2 — « Sauté · Favori trop ancien » à tort) La liste comme chez Vinted : `avant` notifications d'autres
    // sortes (baisses de prix…) PLUS RÉCENTES que les favoris ; l'API paginée (`paginer` : 20 par page, `page`, `per_page`) ;
    // la cloche ne montre que les `clocheN` dernières ; la page complète en montre `pageTaille`, puis charge la suite au
    // défilement en `suiteMs` ms (lignes chargées à la demande).
    avant: 0, intercale: null, paginer: false, clocheN: 0, pageTaille: 20, suiteMs: 0,
  };
  const cookieUid = (req) => {
    const m = /(?:^|;\s*)access_token_web=([^;]+)/.exec(String(req.headers.cookie || ''));
    const pl = m && lireJwt(m[1]);
    return pl && pl.account_id ? String(pl.account_id) : null;
  };
  const uuid = () => { const h = crypto.randomBytes(16).toString('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-7${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
  const rep = (req, res, code, corps, en = {}) => {
    if (res.writableEnded) return;
    const o = String(req.headers.origin || '');
    const html = typeof corps === 'string' && /^\s*</.test(corps);
    res.writeHead(code, Object.assign({ 'content-type': html ? 'text/html; charset=utf-8' : 'application/json',
      ...(o ? { 'access-control-allow-origin': o, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-csrf-token,x-anon-id,accept,x-banc-site', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS' } : {}) }, en));
    res.end(typeof corps === 'string' ? corps : JSON.stringify(corps));
  };
  const notifs = (uid) => {
    const c = st.comptes[uid]; if (!c) return [];
    const autre = (i) => ({ id: `n-prix-${i + 1}`, body: 'Le prix d’un article que tu aimes a baissé', link: `/items/${92000000 + i}`, photo: null, is_read: true, user_id: null,
      entry_type: 720, photo_type: 'item', subject_id: 92000000 + i, small_photo_url: null });
    const favs = (c.favoris || []).map((f) => ({
      id: f.nid, body: `${f.login} a ajouté ton article à ses favoris`, link: lienNotif(f),
      photo: { id: Number(f.itemId) * 10, url: `https://images1.vinted.net/t/${f.itemId}/f800/photo.jpeg` }, is_read: false, user_id: Number(f.userId),
      entry_type: 20, photo_type: 'item', subject_id: Number(f.itemId),
      small_photo_url: `https://images1.vinted.net/t/${f.itemId}/f100/photo.jpeg`,
    }));
    // `avant` notifications d'autres sortes avant tous les favoris ; `intercale` {apres, n} : n autres après les `apres` premiers.
    let k = 0; const l = Array.from({ length: st.avant }, () => autre(k++));
    favs.forEach((f, i) => { if (st.intercale && i === st.intercale.apres) for (let j = 0; j < st.intercale.n; j++) l.push(autre(k++)); l.push(f); });
    // Les dates suivent l'ordre de la liste (la plus récente d'abord), comme chez Vinted.
    return l.map((x, i) => Object.assign(x, { updated_at: new Date(Date.now() - (i + 1) * 300000).toISOString() }));
  };
  // Les deux formes MESURÉES du lien d'une notification de favori : le lien d'application (vendeurx_k depuis le 23 nov.)
  // et l'adresse web d'avant (les autres comptes).
  const lienNotif = (f) => f.forme === 'web' ? `/items/${f.itemId}/want_it/new?offering_id=${f.userId}` : `vintedfr://messaging?item_id=${f.itemId}&user_id=${f.userId}&portal=fr`;
  st.lienNotif = lienNotif;
  const convJson = (cv) => ({ conversation: {
    id: cv.uuid, core_id_deprecated: cv.core, conversation_type: 'inquiry', allow_reply: true, is_read: true, opposite_users: [Object.assign({ id: Number(cv.buyer), photo: null }, st.sansLogin ? {} : { login: cv.login })],
    data: { id: 'd-' + cv.core, order_id: cv.order, escrow_order_id: cv.order, transaction_id: cv.tx },
    messages: cv.messages.map((m) => ({ id: m.id, entity_type: 'message', data: { body: m.texte }, sender_id: Number(m.de), created_at: m.at })),
  } });
  const commandeJson = (cv) => {
    const k = st.commande || {};
    return { escrow_order: { id: cv.order, items: [{ item_id: Number(k.item || cv.itemId), title: 'Article', price: { amount: '60.0', currency_code: 'EUR' } }],
      buyer_id: Number(k.buyer || cv.buyer), conversation_id: k.conv || cv.uuid, current_user_side: k.cote || 'seller', status: 'pending' } };
  };

  async function servir(req, res, url, corps, host) {
    const p = url.pathname, m = req.method;
    if (m === 'OPTIONS') return rep(req, res, 204, '');
    if (p === '/banc/connexion') {
      const uid = url.searchParams.get('uid');
      res.writeHead(302, { location: url.searchParams.get('vers') || '/', 'set-cookie': [`access_token_web=${jetonVinted(uid)}; Domain=.vinted.fr; Path=/; Secure; HttpOnly; SameSite=Lax`, `refresh_token_web=rt-${uid}; Domain=.vinted.fr; Path=/; Secure; HttpOnly; SameSite=Lax`, 'anon_id=anon-sim; Domain=.vinted.fr; Path=/; Secure; SameSite=Lax'] });
      return res.end();
    }
    const uid = cookieUid(req);
    const e = { h: host, m, p, q: url.search, uid, corps: corps || '', t: Date.now(), origine: String(req.headers.origin || '') };
    if (host === 'www.vinted.fr' && !p.startsWith('/api/') && !/\.(js|png|svg|json|ico)$/.test(p)) { e.page = true; st.req.push(e); return rep(req, res, 200, PAGE(st, uid)); }
    st.req.push(e);
    const fin = (code, c) => { e.status = code; return rep(req, res, code, c); };
    await new Promise((r) => setTimeout(r, 30));
    const f = st.forcer.find((x) => (!x.h || host.startsWith(x.h)) && x.m === m && x.re.test(p) && x.fois > 0);
    if (f) { f.fois--; return fin(f.status, f.corps || { code: f.status, message: 'Too Many Requests' }); }
    const c = uid && st.comptes[uid];
    if (!c) return fin(401, { code: 100, message: 'Token is invalid' });
    if (host === 'api.vinted.fr') {
      if (p === '/inbox-notifications/v1/notifications' && m === 'GET') {
        const l = notifs(uid);
        if (!st.paginer) return fin(200, { notifications: l, pagination: { current_page: 1, total_pages: 1, total_entries: l.length, per_page: 20 } });
        const pp = Math.min(100, Math.max(1, Number(url.searchParams.get('per_page')) || 20)), pg = Math.max(1, Number(url.searchParams.get('page')) || 1);
        return fin(200, { code: 0, notifications: l.slice((pg - 1) * pp, pg * pp), pagination: { current_page: pg, total_pages: Math.ceil(l.length / pp), total_entries: l.length, per_page: pp } });
      }
      if (p === '/inbox-notifications/v1/notifications/unread_count') return fin(200, { unread_count: (c.favoris || []).length });
      if (p === '/messaging/main/inquiries' && m === 'POST') {
        let b = {}; try { b = JSON.parse(corps || '{}'); } catch (_) {}
        const itemId = String(b.item_id || (Array.isArray(b.item_ids) ? b.item_ids[0] : '') || ''), buyer = String(b.receiver_id || b.user_id || '');
        const fav = (c.favoris || []).find((x) => x.itemId === itemId && x.userId === buyer);
        if (!fav) return fin(404, { code: 404, message: 'not found' });
        let cv = [...st.convs.values()].find((x) => x.itemId === itemId && x.buyer === buyer && x.seller === uid);
        if (!cv) { const n = ++st.n; cv = { uuid: uuid(), core: 1900000000 + n, itemId, buyer, login: fav.login, seller: uid, tx: 15000000000 + n, order: 26000000 + n, messages: [], offres: [] }; st.convs.set(cv.uuid, cv); }
        // (5.523) la page de la DEMANDE crée la conversation AVEC le premier message (forme mesurée le 3 déc.).
        if (typeof b.message === 'string' && b.message.trim()) cv.messages.push({ id: 'm-' + (++st.n), texte: b.message, de: uid, at: new Date().toISOString() });
        return fin(201, { inquiry_id: 'inq-' + cv.core, transaction_id: cv.tx, conversation_id: cv.uuid, read_after_write_token: 'rawt-' + cv.core });
      }
      let mm = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})(\/replies)?$/.exec(p);
      if (mm) {
        const cv = st.convs.get(mm[1]); if (!cv || cv.seller !== uid) return fin(404, { code: 404 });
        if (mm[2] && m === 'POST') { let b = {}; try { b = JSON.parse(corps || '{}'); } catch (_) {} const id = 'm-' + (++st.n); const at = new Date().toISOString(); cv.messages.push({ id, texte: String(b.content || b.body || ''), de: uid, at }); return fin(201, { id, data: { id, content: String(b.content || '') }, sender_id: Number(uid), created_at: at, message_type: 'text', conversation_id: cv.uuid }); }
        return fin(200, convJson(cv));
      }
      mm = /^\/escrow-orders\/api\/v2\/escrow-orders\/(\d+)$/.exec(p);
      if (mm) { const cv = [...st.convs.values()].find((x) => String(x.order) === mm[1] && x.seller === uid); return cv ? fin(200, commandeJson(cv)) : fin(404, { code: 404 }); }
      return fin(404, { code: 404, message: 'not found' });
    }
    // www.vinted.fr/api/v2
    if (p === '/api/v2/users/current') return fin(200, { user: { id: Number(uid), login: c.login, business: false, item_count: (c.annonces || []).length } });
    let mm = /^\/api\/v2\/conversations\/(\d+)$/.exec(p);
    if (mm) { const cv = [...st.convs.values()].find((x) => String(x.core) === mm[1]);
      if (cv && st.ancienneConv !== 200) return fin(st.ancienneConv, { code: st.ancienneConv, message: 'not found' });
      // La forme mesurée de l'ancienne relecture (tête : code, conversation.{id, messages, allow_reply, subtitle…}), complétée des
      // champs que l'extension lit déjà depuis toujours (opposite_user, transaction).
      if (cv) { const a = (c.annonces || []).find((x) => String(x.id) === cv.itemId); return fin(200, { code: 0, conversation: { id: cv.core, subtitle: a ? a.titre : '', translated: false, allow_reply: true, localization: 'fr', is_suspicious: false, read_by_current_user: true, read_by_opposite_user: false, is_deletion_restricted: false,
        opposite_user: { id: Number(cv.buyer), login: cv.login }, transaction: { id: cv.tx, item_id: Number(cv.itemId), item_title: a ? a.titre : '', item: { id: Number(cv.itemId), price: { amount: String(a ? a.prix : 60), currency_code: 'EUR' }, is_closed: false } },
        messages: cv.messages.map((m2) => ({ id: m2.id, entity_type: 'message', entity: { body: m2.texte, user_id: Number(m2.de) }, created_at_ts: m2.at })) } }); } }
    mm = /^\/api\/v2\/transactions\/(\d+)\/offers$/.exec(p);
    if (mm && m === 'POST') {
      const cv = [...st.convs.values()].find((x) => String(x.tx) === mm[1] && x.seller === uid); if (!cv) return fin(404, { code: 404 });
      let b = {}; try { b = JSON.parse(corps || '{}'); } catch (_) {}
      const prix = String((b.offer && b.offer.price) || b.price || ''); cv.offres.push(prix);
      return fin(200, { code: 0, offer: { id: 7700 + st.n, price: { amount: prix, currency_code: 'EUR' }, status: 'pending' } });
    }
    mm = /^\/api\/v2\/transactions\/(\d+)$/.exec(p);
    if (mm) { const cv = [...st.convs.values()].find((x) => String(x.tx) === mm[1] && x.seller === uid); const a = cv && (c.annonces || []).find((x) => String(x.id) === cv.itemId);
      return cv ? fin(200, { transaction: { id: cv.tx, item_id: Number(cv.itemId), item_title: a ? a.titre : 'Article', item: { id: Number(cv.itemId), title: a ? a.titre : '', price: { amount: String(a ? a.prix : 60), currency_code: 'EUR' }, is_closed: false, is_reserved: false, is_hidden: false }, offer: { price: { amount: String(a ? a.prix : 60), currency_code: 'EUR' } } } }) : fin(404, { code: 404 }); }
    mm = /^\/api\/v2\/wardrobe\/(\d+)\/items$/.exec(p);
    if (mm) { const cible = st.comptes[mm[1]]; const items = cible ? (cible.annonces || []).map((a) => ({ id: a.id, title: a.titre, price: { amount: String(a.prix), currency_code: 'EUR' }, brand_title: 'Nike', size_title: '42', status: 'Très bon état', is_closed: false, is_hidden: false, is_draft: false, is_reserved: false, url: `https://www.vinted.fr/items/${a.id}-a`, favourite_count: 2, view_count: 10, photos: [{ id: a.id * 10, url: `https://images1.vinted.net/t/${a.id}/f800/photo.jpeg`, full_size_url: `https://images1.vinted.net/t/${a.id}/f800/photo.jpeg`, is_main: true }], user: { id: Number(mm[1]), login: cible.login }, created_at_ts: Math.floor(Date.now() / 1000) - 86400 })) : [];
      return fin(200, { items, pagination: { current_page: 1, total_pages: 1, total_entries: items.length, per_page: 200 } }); }
    if (p === '/api/v2/my_orders') return fin(200, { my_orders: [], pagination: { current_page: 1, total_pages: 1, total_entries: 0, per_page: 100 } });
    if (p === '/api/v2/inbox') return fin(200, { conversations: [], pagination: { current_page: 1, total_pages: 1, total_entries: 0 } });
    return fin(200, {});
  }
  return { st, servir };
}

// ── LA PAGE (une SPA minimale qui fait ce que fait Vinted quand on clique) ────────────────────────────────────
function PAGE(st, uid) {
  // 1er déc. (5.476, « favorispage ») : la page d'une annonce MONTRE son prix (`lireArticle` le lit à l'écran, plus aucune requête de
  //    VRM) — le prix des annonces simulées, par identifiant (les annonces de tous les comptes, données inventées).
  const prixAnnonces = {}; for (const c of Object.values(st.comptes || {})) for (const a of (c && c.annonces) || []) prixAnnonces[String(a.id)] = a.prix;
  const O = { prixAnnonces, lienWeb: st.lienWeb, captcha: st.captchaSur ? st.captchaSur.source : '', clocheN: st.clocheN, pageTaille: st.pageTaille, suiteMs: st.suiteMs, offreAuFavori: !!st.offreAuFavori, champRiche: !!st.champRiche, demande: Array.isArray(st.demande) ? st.demande : [] };
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vinted (simulation)</title><style>
body{margin:0;font-family:system-ui,sans-serif;background:#f6f6f6;color:#111}header{display:flex;gap:14px;align-items:center;height:60px;padding:0 20px;background:#fff;border-bottom:1px solid #ddd}
header .logo{color:#09b1ba;font-weight:700;font-size:24px;margin-right:auto}header button,header a{min-width:44px;height:44px;display:inline-grid;place-items:center;background:none;border:0;color:#111;text-decoration:none;font-size:15px}
#pan{position:absolute;top:60px;right:20px;width:380px;background:#fff;border:1px solid #ccc;box-shadow:0 6px 20px #0002;display:none;z-index:5}#pan.on{display:block}
.rang{display:block;padding:12px;border-bottom:1px solid #eee;color:#111;text-decoration:none}#tout .rang{min-height:96px}main{padding:20px;max-width:760px}#fil p{background:#fff;border-radius:8px;padding:8px 12px;margin:6px 0}
textarea{width:420px;min-height:44px;display:block;margin:8px 0}.btn{height:44px;padding:0 16px;border-radius:6px;border:1px solid #09b1ba;background:#09b1ba;color:#fff}
[role=dialog]{position:fixed;top:120px;left:50%;transform:translateX(-50%);background:#fff;border:1px solid #999;padding:20px;width:320px;z-index:9}
</style></head><body>
<header><span class="logo">Vinted</span><a href="/inbox" aria-label="Messages">✉</a><button type="button" id="cloche" aria-label="Notifications" aria-expanded="false" aria-haspopup="true"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2a5 5 0 0 0-5 5v4l-2 2v1h14v-1l-2-2V7a5 5 0 0 0-5-5z"/></svg></button><a href="/member/${uid || 0}">Moi</a></header>
<div id="pan"><div id="lignes"></div><a class="rang" href="/member/notifications">Voir tout</a></div>
<main id="m"><h1>Accueil</h1></main>
<script>(() => {
  const O = ${JSON.stringify(O)};
  const api = (p, o) => fetch('https://api.vinted.fr' + p, Object.assign({ credentials: 'include' }, o || {}));
  const m = document.getElementById('m'), pan = document.getElementById('pan'), cl = document.getElementById('cloche');
  const captcha = () => { if (O.captcha && new RegExp(O.captcha).test(location.pathname) && !document.getElementById('ddc')) { const f = document.createElement('iframe'); f.id = 'ddc'; f.src = 'https://geo.captcha-delivery.com/captcha/?initialCid=sim'; f.style.cssText = 'position:fixed;top:80px;left:40px;width:400px;height:300px;border:2px solid #c00;background:#fff;z-index:99'; document.body.appendChild(f); } };
  const rendreFil = async (u) => {
    const r = await api('/messaging/main/conversations/' + u); const j = await r.json(); const c = j.conversation || {};
    // 1er déc. (5.476, « favorispage » : VRM ne relit plus rien lui-même, il lit ce que la PAGE a reçu) — la conversation de la
    //    nouvelle messagerie sans data.items mais avec data.escrow_order_id : la page lit ALORS sa commande
    //    (relevé passif MESURÉ le 23 nov., background.js « L'IDENTITÉ PAR LA COMMANDE »). La transaction, elle, n'est PAS lue ici
    //    (« pas mesuré », docs/passation/2026-12-01-lecture-par-page.md) : le prix vient du dressing ou de la page de l'annonce.
    if (c.data && c.data.escrow_order_id && !Array.isArray(c.data.items)) { try { await api('/escrow-orders/api/v2/escrow-orders/' + c.data.escrow_order_id); } catch (_) {} }
    // 26 nov. (Julien, 5.453.1) — « champRiche » : le champ du message est un éditeur riche (contenteditable) qui ne garde QUE ce que
    //    le navigateur y tape (événements d'édition de confiance : frappe, execCommand) ; une valeur posée à la main est remise
    //    à l'état de l'éditeur au rendu suivant (comme un éditeur React). « Envoyer » envoie l’ÉTAT, éteint s’il est vide.
    const champ = O.champRiche ? '<div contenteditable="true" role="textbox" aria-label="Écris un message" data-testid="conversation-message-input" style="min-height:44px;width:420px;background:#fff;border:1px solid #ccc;margin:8px 0"></div>' : '<textarea data-testid="conversation-message-input" placeholder="Écris un message"></textarea>';
    m.innerHTML = '<h1>Conversation</h1><div id="fil"></div><button type="button" class="btn" id="offreB">Faire une offre</button><form id="f">' + champ + '<button type="submit" class="btn" aria-label="Envoyer">Envoyer</button></form>';
    const fil = document.getElementById('fil'); for (const x of c.messages || []) { const p = document.createElement('p'); p.textContent = (x.data && x.data.body) || ''; fil.appendChild(p); }
    const ed = m.querySelector('[contenteditable]'), envB = m.querySelector('#f button');
    let etat = '';
    if (ed) {
      envB.disabled = true;
      ed.addEventListener('input', (e) => { if (e.isTrusted) etat = ed.textContent; queueMicrotask(() => { if (ed.textContent !== etat) ed.textContent = etat; envB.disabled = !etat.trim(); }); });
    }
    const ouvrirOffre = () => {
      const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = '<h2>Faire une offre</h2><input type="text" inputmode="decimal" aria-label="Prix" name="price"><div style="margin-top:12px"><button type="button" class="btn" id="fermerO" aria-label="Fermer">✕</button><button type="button" class="btn" id="prop">Proposer</button></div>';
      document.body.appendChild(d);
      // L'écran d'offre REMPLACE le champ du message tant qu'il est ouvert.
      const f = document.getElementById('f'); if (f) f.style.display = 'none';
      const fin = () => { d.remove(); if (f) f.style.display = ''; };
      d.querySelector('#fermerO').onclick = fin;
      d.querySelector('#prop').onclick = async () => {
        const prix = String(d.querySelector('input').value).replace(',', '.').replace(/[^0-9.]/g, '');
        const r2 = await fetch('/api/v2/transactions/' + c.data.transaction_id + '/offers', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ offer: { price: prix, currency: 'EUR' } }) });
        fin(); if (r2.ok) { const p = document.createElement('p'); p.textContent = 'Offre : ' + Number(prix).toFixed(2).replace('.', ',') + ' €'; fil.appendChild(p); }
      };
    };
    document.getElementById('offreB').onclick = ouvrirOffre;
    // « offreAuFavori » : la conversation ouverte EN TOUCHANT LE FAVORI montre d'elle-même la fenêtre « Faire une offre ».
    if (O.offreAuFavori && sessionStorage.getItem('simOffreAuto') === u) { sessionStorage.removeItem('simOffreAuto'); setTimeout(ouvrirOffre, 300); }
    document.getElementById('f').onsubmit = async (e) => {
      e.preventDefault(); const t = ed ? etat : m.querySelector('textarea').value;
      if (!String(t).trim()) return;
      const r3 = await api('/messaging/main/conversations/' + u + '/replies', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: t }) });
      if (r3.ok) { const p = document.createElement('p'); p.textContent = t; fil.appendChild(p); if (ed) { etat = ''; ed.textContent = ''; envB.disabled = true; } else m.querySelector('textarea').value = ''; }
    };
  };
  // L'adresse d'un favori ouverte directement (comme au clic de sa ligne) : la page ouvre la conversation elle-même
  // (relevé passif du 23 nov. : /inbox/want_it puis POST …/inquiries 201).
  // (4 déc., 5.523) La page de la DEMANDE (mesurée le 3 déc.) : /items/N/want_it/new?offering_id=U, un composeur ; Vinted ne crée la
  //    conversation qu'au premier message envoyé (POST …/inquiries avec le message), puis montre /inbox/{uuid}.
  const qui = (u) => u.searchParams.get('receiver_id') || u.searchParams.get('user_id') || u.searchParams.get('offering_id') || '';
  const rendreDemande = (iw, q) => {
    m.innerHTML = '<h1>Nouveau message</h1><section data-testid="item-header">Article ' + iw + '</section><form id="fd"><textarea placeholder="Écris ton message"></textarea><button type="submit" class="btn" disabled>Envoyer</button></form>';
    const ta = m.querySelector('textarea'), b = m.querySelector('#fd button');
    ta.addEventListener('input', () => { b.disabled = !ta.value.trim(); });
    document.getElementById('fd').onsubmit = async (e) => { e.preventDefault(); const t = ta.value; if (!t.trim()) return;
      const r = await api('/messaging/main/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item_ids: [iw], receiver_id: q, message: t }) });
      if (!r.ok) return; const j = await r.json(); history.pushState({}, '', '/inbox/' + j.conversation_id); route(); };
  };
  const ouvrirFavori = async (u) => {
    const iw = (u.pathname.match(/^\\/items\\/(\\d+)\\//) || [])[1];
    { const it = iw || u.searchParams.get('item_id'), q = qui(u);
      if (O.demande.includes(it + ':' + q)) { const ch = '/items/' + it + '/want_it/new?offering_id=' + q; if (location.pathname + location.search !== ch) history.pushState({}, '', ch); return rendreDemande(it, q); } }
    const r = await api('/messaging/main/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item_id: iw || u.searchParams.get('item_id'), receiver_id: u.searchParams.get('receiver_id') || u.searchParams.get('user_id') || u.searchParams.get('offering_id') }) });
    if (!r.ok) return; const j = await r.json(); if (O.offreAuFavori) sessionStorage.setItem('simOffreAuto', j.conversation_id); history.pushState({}, '', '/inbox/' + j.conversation_id); return route();
  };
  const route = () => {
    captcha();
    if (/want_it/.test(location.pathname)) return ouvrirFavori(new URL(location.href));
    const u = (location.pathname.match(/^\\/inbox\\/([0-9a-f-]{36})/) || [])[1];
    if (u) return rendreFil(u);
    const ia = (location.pathname.match(/^\\/items\\/(\\d+)(?:-[^/]*)?\\/?$/) || [])[1];
    if (ia) { const px = O.prixAnnonces[ia]; m.innerHTML = '<h1>Annonce</h1>' + (px != null ? '<div data-testid="item-price">' + Number(px).toFixed(2).replace('.', ',') + '\u00a0€</div>' : '<p>Annonce introuvable</p>'); return; }
    if (/^\\/member\\/notifications/.test(location.pathname)) { m.innerHTML = '<h1>Notifications</h1><div id="tout"></div><div id="bas" style="height:40px"></div>'; return pageComplete(document.getElementById('tout')); }
    if (/^\\/inbox/.test(location.pathname)) m.innerHTML = '<h1>Messages</h1><p>Choisis une conversation.</p>';
  };
  const ligne = (n) => { const q = /item_id=(\\d+)&user_id=(\\d+)/.exec(n.link); const href = q ? '/inbox/want_it/new?' + O.lienWeb + '=' + q[2] + '&item_id=' + q[1] : n.link; return '<a class="rang" data-testid="notification-item" href="' + href + '">' + n.body.replace(/</g, '') + '</a>'; };
  // La cloche : les clocheN dernières seulement (0 = la page de 20).
  const lireNotifs = async (dans) => {
    const r = await api('/inbox-notifications/v1/notifications?page=1&per_page=' + (O.clocheN || 20)); if (!r.ok) return; const j = await r.json();
    dans.innerHTML = (j.notifications || []).map(ligne).join('');
  };
  // La page complète : pageTaille lignes, puis la SUITE quand on arrive en bas (chargée en suiteMs ms), jusqu’à la dernière page.
  const pageComplete = async (dans) => {
    let page = 0, fini = false, enCours = false;
    const suite = async () => {
      if (fini || enCours) return; enCours = true;
      if (page > 0 && O.suiteMs) await new Promise((r) => setTimeout(r, O.suiteMs));
      const r = await api('/inbox-notifications/v1/notifications?page=' + (page + 1) + '&per_page=' + O.pageTaille); enCours = false; if (!r.ok) return;
      const j = await r.json(); page++; dans.insertAdjacentHTML('beforeend', (j.notifications || []).map(ligne).join(''));
      const pg = j.pagination || {}; if (!(j.notifications || []).length || Number(pg.current_page) >= Number(pg.total_pages)) fini = true;
    };
    await suite();
    addEventListener('scroll', () => { if (/^\\/member\\/notifications/.test(location.pathname) && innerHeight + scrollY >= document.documentElement.scrollHeight - 60) suite(); });
  };
  cl.addEventListener('click', async () => { const on = !pan.classList.contains('on'); if (on) await lireNotifs(document.getElementById('lignes')); pan.classList.toggle('on', on); cl.setAttribute('aria-expanded', on ? 'true' : 'false'); });
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('a'); if (!a || a.target) return;
    const u = new URL(a.href); if (u.origin !== location.origin) return;
    e.preventDefault(); pan.classList.remove('on'); cl.setAttribute('aria-expanded', 'false');
    if (/want_it/.test(u.pathname)) return ouvrirFavori(u);
    history.pushState({}, '', u.pathname + u.search); route();
  }, true);
  addEventListener('popstate', route); route();
})();</script></body></html>`;
}

module.exports = { fauxVinted };
