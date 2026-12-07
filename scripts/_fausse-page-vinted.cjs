// ════════════════════════════════════════════════════════════════════════════
//  LA FAUSSE PAGE vinted.fr DES AUDITS (21 nov., ext. 5.414 — `toutinterface`)
//
//  Depuis la 5.414, le service worker n'envoie plus AUCUNE écriture à Vinted : il injecte
//  `vrm-formulaire.js` dans l'onglet de travail et lui demande UNE étape (clic, saisie). C'est la
//  PAGE de Vinted qui envoie alors SA requête. Dans un `vm`, il n'y a pas de page : cette fausse page
//  répond aux étapes comme la vraie le ferait (elle vérifie l'adresse montrée — la bonne conversation,
//  la bonne annonce —, puis envoie la requête que la page enverrait, ORIGINE « page »), pour que les
//  audits d'avant gardent leurs juges (ordre, corps, refus, plafonds) sur ce que la page envoie.
//  ⚠️ Elle ne prouve RIEN des sélecteurs de la vraie page : c'est le rôle du banc Playwright
//  `scripts/bancs/interface-vinted.cjs` (le VRAI vrm-formulaire.js sur une page de banc).
//  `ctx.__vrmPage` (réglable par l'audit) : { vu:false } (message/offre pas apparu), { manque:'nom',
//  manqueEtape } (élément introuvable), { captcha:true }, { favoriConv: id } (conversation déjà là) ; 5.429 : { ordreMelange:true }
//  (la page range les photos à l'envers dans son brouillon), { sansNoms:true } (la page n'a pas rendu les noms des fichiers).
//  `fetchPage(chemin, opts)` : la requête de la page (par défaut `ctx.fetch` avec un chemin relatif).
//  5.476 (`favorispage`) : chaque requête que la PAGE envoie est marquée `parPage` (non énumérable) dans `j.vinted` — un audit
//  distingue ainsi ce que la page fait d'elle-même de ce que le code de VRM enverrait (il ne doit plus rien envoyer). Étapes de
//  lecture : `lireConversation` (la page relit la conversation qu'elle montre ; sa transaction si le fil ne dit pas le prix),
//  `lireArticle` (le prix montré : `opt.prixArticle`, sinon ce que la page de l'annonce a reçu). `opt.notifsLues` : la liste des
//  notifications que la page a reçue (rendue quand une ligne n'est pas montrée) ; `opt.texteVu` : le texte cherché est-il affiché.
// ════════════════════════════════════════════════════════════════════════════
function fabriquerFaussePage({ ctx, j, tab, fetchPage }) {
  const envoyerPage = fetchPage || ((p, o) => ctx.fetch(p, o));
  const st = ctx.__vrmPageEtat = ctx.__vrmPageEtat || { champs: {} };
  // 5.476 : combien d'étapes de page tournent EN MÊME TEMPS (`j.pageMaxEnVol`) — une seule chose à la fois sur la page.
  const emule = async (etape, d0) => { j.pageEnVol = (j.pageEnVol || 0) + 1; j.pageMaxEnVol = Math.max(j.pageMaxEnVol || 0, j.pageEnVol); try { await new Promise((ok) => setTimeout(ok, 1)); return await emule0(etape, d0); } finally { j.pageEnVol--; } };
  const emule0 = async (etape, d0) => {
    const d = d0 || {}, opt = Object.assign({ messagerie: ctx.__vrmMessagerieDefaut || '' }, ctx.__vrmPage || {});
    const chemin = (() => { try { return new URL(tab.url).pathname; } catch (_) { return '/'; } })();
    (j.etapesPage = j.etapesPage || []).push({ etape, quoi: d.quoi, chemin, ...(d.taper === true ? { taper: true } : {}) });
    if (opt.captcha) return { ok: false, code: 'captcha', chemin };
    if (opt.manque && (opt.manqueEtape ? opt.manqueEtape === etape : true)) return { ok: false, code: 'selecteur', manque: opt.manque, chemin };
    const envoi = async (m, p, corps) => {
      const n0 = Array.isArray(j.vinted) ? j.vinted.length : 0;
      const marquer = () => { try { for (const e of (j.vinted || []).slice(n0)) if (e && !e.parPage) Object.defineProperty(e, 'parPage', { value: true, enumerable: false }); } catch (_) {} };
      const r = await envoyerPage(p, { method: m, credentials: 'include', headers: { 'content-type': 'application/json' }, body: corps == null ? undefined : (typeof corps === 'string' ? corps : JSON.stringify(corps)) });
      marquer();
      let json = null; try { json = await r.json(); } catch (_) { json = null; }
      let ra = ''; try { ra = (r.headers && typeof r.headers.get === 'function' && r.headers.get('retry-after')) || ''; } catch (_) {}
      let dd = false; try { dd = !!(r.headers && typeof r.headers.get === 'function' && r.headers.get('x-datadome')); } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, json, corps: corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), chemin: p, ra, dd };
    };
    const id = (v) => /^[1-9]\d{0,19}$/.test(String(v || ''));
    switch (etape) {
      case 'etat': return { ok: true, chemin };
      case 'ouvrirVente': case 'formulairePret': st.champs = {}; st.photos = []; return { ok: true, chemin };
      case 'ouvrir': return new RegExp(String(d.chemin || '^/')).test(chemin) ? { ok: true, chemin } : { ok: false, code: 'identite', chemin };
      case 'photos': { const n = (d.photos || []).length; if (!n) return { ok: false, code: 'photos-absentes' }; st.photos = []; st.envoyes = []; (j.photosPage = j.photosPage || []).push((d.photos || []).map((p) => String(p.b64 || '').slice(0, 80))); st.temp = st.temp || 'temp-page-banc'; for (let i = 0; i < n; i++) { const r = await envoi('POST', '/api/v2/photos', { nom: d.photos[i].nom }); if (!r.ok) return { ok: false, code: 'refus', status: r.status, json: r.json }; const pid = r.json && (r.json.id != null ? r.json.id : r.json.photo && r.json.photo.id); if (pid != null) { st.photos.push(pid); (st.envoyes = st.envoyes || []).push({ nom: opt.sansNoms ? '' : String(d.photos[i].nom), id: String(pid) }); } } return { ok: true, n, envoyes: st.envoyes || [] }; }
      case 'champ': st.champs[d.quoi] = d; return { ok: true };
      case 'brouillon': { const s = st.champs; const attrs = []; if (s.etat) attrs.push({ code: 'condition', ids: [s.etat.id] }); if (s.taille) attrs.push({ code: 'size', ids: [s.taille.id] }); const draft = { id: null, title: s.titre && s.titre.valeur, description: s.description && s.description.valeur, price: s.prix && String(s.prix.valeur), catalog_id: s.categorie ? s.categorie.id : null, brand_id: s.marque ? s.marque.id : null, brand: s.marque ? (s.marque.nom || null) : null, color_ids: s.couleurs ? s.couleurs.ids : [], package_size_id: s.colis ? s.colis.id : null, ...(s.unisexe ? { is_unisex: s.unisexe.valeur === true } : {}), item_attributes: attrs, temp_uuid: st.temp || 'temp-page-banc', assigned_photos: (opt.ordreMelange ? (st.photos || []).slice().reverse() : (st.photos || [])).map((id) => ({ id, orientation: 0 })) }; return { ok: true, rep: await envoi('POST', '/api/v2/item_upload/drafts', { draft, feedback_id: null, parcel: null, upload_session_id: st.temp || 'temp-page-banc' }) }; }
      case 'supprimer': if (!new RegExp(`^/items/${d.id}(?:-[^/]*)?/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; return { ok: true, rep: await envoi('POST', `/api/v2/items/${d.id}/delete`, null) };
      // « Ajouter » sur la page du brouillon : la page envoie le brouillon AVEC ce que VRM y a réglé (couleur, taille, état, colis, catégorie).
      case 'publier': { const c = st.champs || {}; const draft = { id: Number(d.draftId) }; if (c.couleurs) draft.color_ids = c.couleurs.ids; if (c.colis) draft.package_size_id = c.colis.id; if (c.categorie) draft.catalog_id = c.categorie.id; if (c.taille || c.etat) draft.item_attributes = [...(c.etat ? [{ code: 'condition', ids: [c.etat.id] }] : []), ...(c.taille ? [{ code: 'size', ids: [c.taille.id] }] : [])]; return { ok: true, rep: await envoi('POST', `/api/v2/item_upload/drafts/${d.draftId}/completion`, { draft, feedback_id: null, parcel: null, push_up: false }) }; }
      case 'favoriOuvrir': case 'favoriListe': case 'favoriAccueil': case 'favoriLien': {   // 5.440 : l'accueil de Vinted (la cloche de l'en-tête complet) ; 5.440.2 : l'adresse native du favori
        if (!id(d.itemId) || !id(d.receiverId)) return { ok: false, code: 'etape' };
        if (etape === 'favoriLien' && !new RegExp(`^/(?:items/${d.itemId}(?:-[^/]*)?/want_it(?:/|$)|inbox(?:/|$))`).test(chemin)) return { ok: false, code: 'identite', chemin };
        // 22 nov. : la liste de la cloche ne montre que les DERNIÈRES notifications (tous types) — `opt.cloche` :
        //   'absente'    : la ligne du favori n'y est pas, elle est sur la page complète (« Voir tout ») ;
        //   'nulle-part' : elle n'est ni dans la liste ni sur la page complète.
        if ((etape === 'favoriOuvrir' || etape === 'favoriAccueil') && (opt.cloche === 'absente' || opt.cloche === 'nulle-part')) return { ok: false, code: 'selecteur', manque: 'favori-notification', absent: true, cloche: true, voirTout: opt.voirTout === undefined ? '/member/notifications' : opt.voirTout, chemin };
        if (etape === 'favoriListe') { if (!/notif/.test(chemin)) return { ok: false, code: 'identite', chemin }; if (opt.cloche === 'nulle-part') return { ok: false, code: 'selecteur', manque: 'favori-notification', absent: true, liste: true, chemin, ...(Array.isArray(opt.notifsLues) ? { notifsLues: opt.notifsLues } : {}) }; }
        if (opt.favoriConv) { tab.url = `https://www.vinted.fr/inbox/${opt.favoriConv}`; return { ok: true, rep: null, conv: String(opt.favoriConv), envoye: false }; }
        // 5.501 (MESURÉ le 2 déc. dans la base de Julien) : `opt.messagerie: 'serveur'` — l'adresse du favori montre la conversation
        //    que VINTED a ouverte chez lui (aucun `POST …/inquiries` de la page, pas d'uuid dans l'adresse) ; la page appelle ses
        //    adresses voisines (offres du vendeur, rappel de sécurité de la conversation : son uuid). La vraie étape rend alors
        //    « conversation pas ouverte » avec la sorte de page et, s'il n'y en a qu'un, l'uuid vu (`candidat`) — ce que fait ceci.
        // 5.501 : `messagerie: 'uuidSeul'` — la page montre `/inbox/{uuid}` sans avoir relu l'ancien n° (`nonProuvee`).
        if (opt.messagerie === 'uuidSeul') { const u = opt.candidat || 'f0e1d2c3-aaaa-4bbb-8ccc-ddddeeeeffff'; tab.url = `https://www.vinted.fr/inbox/${u}`; return { ok: true, rep: null, conv: '', route: u, envoye: false, nonProuvee: true }; }
        // 5.521 (MESURÉ le 3 déc.) : `opt.messagerie: 'demande'` — l'adresse du favori reste la page de la DEMANDE (un composeur) :
        //    aucune conversation tant qu'aucun message n'est envoyé. La vraie étape le dit (`demande`, son chemin).
        if (opt.messagerie === 'demande') {
          const qui = opt.demandePour || d.receiverId;
          tab.url = `https://www.vinted.fr/items/${d.itemId}/want_it/new?offering_id=${qui}`;
          return { ok: false, code: 'selecteur', manque: 'conversation-pas-ouverte-item-want-it', chemin: `/items/${d.itemId}/want_it/new`, uuidsVus: 0, demande: true, demandeChemin: `/items/${d.itemId}/want_it/new?offering_id=${qui}` };
        }
        if (opt.messagerie === 'serveur') {
          tab.url = `https://www.vinted.fr/items/${d.itemId}/want_it/new?offering_id=${d.receiverId}`;
          const cand = opt.candidat === undefined ? 'f0e1d2c3-aaaa-4bbb-8ccc-ddddeeeeffff' : opt.candidat;
          if (cand) await envoi('GET', `https://api.vinted.fr/content-detection-tools/api/v1/phishing/educations/safety-passive-reminder/${cand}/status`, null);
          return { ok: false, code: 'selecteur', manque: 'conversation-pas-ouverte-item-want-it', chemin: `/items/${d.itemId}/want_it/new`, ...(cand ? { candidat: cand } : {}), uuidsVus: cand ? 1 : 0 };
        }
        // 5.476 : la NOUVELLE messagerie (mesurée le 23 nov.), comme la vraie page : `inquiries`, puis la page montre `/inbox/{uuid}`
        //    et relit la conversation (qui porte l'ancien n°, `core_id_deprecated`). `opt.messagerie: 'nouvelle'`.
        if (opt.messagerie === 'nouvelle') {
          const rq = await envoi('POST', 'https://api.vinted.fr/messaging/main/inquiries', { item_ids: [String(d.itemId)], receiver_id: String(d.receiverId) });
          if (!rq.ok) return { ok: true, rep: rq, conv: '', envoye: true };
          const uuid = rq.json && typeof rq.json.conversation_id === 'string' ? rq.json.conversation_id.toLowerCase() : '';
          const txN = rq.json && /^[1-9]\d{0,19}$/.test(String(rq.json.transaction_id || '')) ? String(rq.json.transaction_id) : '';
          if (!uuid) return { ok: true, rep: rq, conv: '', envoye: true, nonProuvee: true };
          tab.url = `https://www.vinted.fr/inbox/${uuid}`;
          const g = await envoi('GET', `https://api.vinted.fr/messaging/main/conversations/${uuid}`, null);
          const cv = g.ok && g.json ? (g.json.conversation || g.json) : null;
          const core = cv && Number(cv.core_id_deprecated) > 0 ? String(cv.core_id_deprecated) : '';
          st.nouvelles = st.nouvelles || {}; if (g.ok) st.nouvelles[uuid] = g.json;
          return { ok: true, rep: rq, conv: core, route: uuid, tx: txN, envoye: true, ...(core ? {} : { nonProuvee: true }) };
        }
        const rep = await envoi('POST', '/api/v2/conversations', { initiator: 'seller_enters_notification', item_id: String(d.itemId), opposite_user_id: String(d.receiverId) });
        const conv = rep && rep.json && rep.json.conversation && id(rep.json.conversation.id) ? String(rep.json.conversation.id) : '';
        if (conv) tab.url = `https://www.vinted.fr/inbox/${conv}`;
        return { ok: true, rep, conv, envoye: true };
      }
      // 5.453 (`favorishumains`) : `taper` = le texte tapé dans le champ, RIEN n'est envoyé (le fond revoit ses gardes, puis rappelle l'étape).
      case 'message': if (!new RegExp(`^/inbox/(?:${d.conv}${d.route ? '|' + d.route : ''})/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; if (d.taper === true) { st.tape = String(d.texte); return { ok: true, tape: true, vu: true, chemin }; } {
        const nouvelle = !!(d.route && chemin.includes(d.route));
        const rep = nouvelle ? await envoi('POST', `https://api.vinted.fr/messaging/main/conversations/${d.route}/replies`, { content: String(d.texte), is_personal_data_sharing_check_skipped: false, photo_temp_uuids: null }) : await envoi('POST', `/api/v2/conversations/${d.conv}/replies`, { reply: { body: String(d.texte), photo_temp_uuids: null, is_personal_data_sharing_check_skipped: false } });
        if (nouvelle && rep.ok && rep.json && typeof rep.json === 'object' && rep.json.code == null) rep.json = Object.assign({}, rep.json, { code: 0, nouvelle: true, conversation: { id: Number(d.conv) } });   // comme `repMessageNormale` de la vraie étape
        const vu = rep.ok && opt.vu !== false && opt.messageVu !== false;   // 5.476 : `messageVu:false` — le message seul pas affiché
        if (vu) (st.affiches = st.affiches || []).push(String(d.texte));
        return { ok: true, rep, vu }; }
      // 5.521 : le premier message tapé dans le composeur de la DEMANDE puis « Envoyer » : la page crée la conversation (`inquiries`
      //    avec le message), montre `/inbox/{uuid}` et relit la conversation (ancien n°). `opt.demandeVu:false` : texte pas affiché.
      case 'messageDemande': {
        let u0 = null; try { u0 = new URL(tab.url); } catch (_) {}
        if (!u0 || u0.pathname !== `/items/${d.itemId}/want_it/new` || u0.search !== `?offering_id=${d.receiverId}`) return { ok: false, code: 'identite', chemin };
        if (d.taper === true) { st.tape = String(d.texte); return { ok: true, tape: true, vu: true, chemin }; }
        const rq = await envoi('POST', 'https://api.vinted.fr/messaging/main/inquiries', { item_ids: [String(d.itemId)], receiver_id: String(d.receiverId), message: String(d.texte) });
        if (!rq.ok) return { ok: true, rep: rq, vu: false, envoye: true };
        const uuid = rq.json && typeof rq.json.conversation_id === 'string' ? rq.json.conversation_id : '';
        const txN = rq.json && /^[1-9]\d{0,19}$/.test(String(rq.json.transaction_id || '')) ? String(rq.json.transaction_id) : '';
        if (uuid) tab.url = `https://www.vinted.fr/inbox/${uuid}`;
        let core = '';
        if (uuid) { const g = await envoi('GET', `https://api.vinted.fr/messaging/main/conversations/${uuid}`, null); const cv = g.ok && g.json ? (g.json.conversation || g.json) : null; core = cv && Number(cv.core_id_deprecated) > 0 ? String(cv.core_id_deprecated) : ''; st.nouvelles = st.nouvelles || {}; if (g.ok) st.nouvelles[uuid] = g.json; }
        const vu = opt.demandeVu !== false;
        if (vu) (st.affiches = st.affiches || []).push(String(d.texte));
        return { ok: true, rep: rq, vu, envoye: true, conv: opt.demandeSansCore ? '' : core, route: uuid, tx: opt.demandeSansTx ? '' : txN, chemin: uuid ? `/inbox/${uuid}` : chemin };
      }
      // 5.501 : la PISTE — `/inbox/{uuid}` ouvert par le fond ; la page relit d'elle-même la conversation (ancien n°, personnes, articles).
      case 'trouverConv': {
        if (chemin !== `/inbox/${d.route}`) return { ok: false, code: 'identite', chemin };
        (j.lectures = j.lectures || []).push({ etape, route: String(d.route) });
        const g = await envoi('GET', `https://api.vinted.fr/messaging/main/conversations/${d.route}`, null);
        if (g.status === 429 || g.status === 403) return { ok: false, code: 'refus', status: g.status, chemin };
        const cv = g.ok && g.json ? (g.json.conversation || g.json) : null;
        const core = cv && Number(cv.core_id_deprecated) > 0 ? String(cv.core_id_deprecated) : '';
        const ids = (l) => (Array.isArray(l) ? l : []).map((x) => String(x && x.id)).filter((v) => /^[1-9]\d{0,19}$/.test(v));
        if (g.ok) { st.nouvelles = st.nouvelles || {}; st.nouvelles[d.route] = g.json; }
        return { ok: true, chemin, conv: core, route: d.route, lu: core ? { core, opp: ids(cv.opposite_users), items: ids(cv.data && cv.data.items) } : { core: null } };
      }
      // 5.476 (`favorispage`) : LIRE la conversation montrée — la page relit d'elle-même la conversation (et sa transaction quand le
      //    fil ne dit pas le prix) ; ce qu'elle a reçu est rendu (`lu`). `opt.lireRien` : la page n'a rien reçu.
      case 'lireConversation': {
        if (!new RegExp(`^/inbox/(?:${d.conv}${d.route ? '|' + d.route : ''})/?$`).test(chemin)) return { ok: false, code: 'identite', chemin };
        (j.lectures = j.lectures || []).push({ etape, conv: String(d.conv), recharger: d.recharger === true });
        if (opt.lireRien) return { ok: true, chemin, conv: String(d.conv), lu: { ancien: null, nouveau: null, tx: null, cmd: null } };
        if (d.route && chemin.includes(d.route)) {
          const g = await envoi('GET', `https://api.vinted.fr/messaging/main/conversations/${d.route}`, null);
          if (g.status === 429 || g.status === 403) return { ok: false, code: 'refus', status: g.status, chemin };
          const nouveau = g.ok && g.json && typeof g.json === 'object' ? g.json : null;
          const cv = nouveau ? (nouveau.conversation || nouveau) : null;
          const cmdId = cv && cv.data && /^[1-9]\d{0,19}$/.test(String(cv.data.escrow_order_id || '')) ? String(cv.data.escrow_order_id) : '';
          let cmd = null; if (cmdId) { const c2 = await envoi('GET', `https://api.vinted.fr/escrow-orders/api/v2/escrow-orders/${cmdId}`, null); cmd = c2.ok ? c2.json : null; }
          const txId = String(d.tx || (cv && (cv.transaction_id || (cv.data && cv.data.transaction_id) || (cv.transaction && cv.transaction.id))) || '');
          let tx = null; if (/^[1-9]\d{0,19}$/.test(txId) && opt.pageLitTx !== false) { const t = await envoi('GET', `/api/v2/transactions/${txId}`, null); if (t.status === 429 || t.status === 403) return { ok: false, code: 'refus', status: t.status, chemin }; tx = t.ok ? t.json : null; }
          const cherche = String(d.cherche || '');
          return { ok: true, chemin, conv: String(d.conv), route: d.route, lu: { ancien: null, nouveau, tx, cmd, ...(cherche ? { texteVu: opt.texteVu != null ? !!opt.texteVu : (st.affiches || []).includes(cherche) } : {}) } };
        }
        const r = await envoi('GET', `/api/v2/conversations/${d.conv}`, null);
        if (r.status === 429 || r.status === 403) return { ok: false, code: 'refus', status: r.status, chemin };
        const ancien = r.ok && r.json && typeof r.json === 'object' ? r.json : null;
        const c = ancien && ancien.conversation;
        const trC = c && c.transaction && typeof c.transaction === 'object' ? c.transaction : null;
        const aPrix = trC && [trC.item && trC.item.price, trC.offer && trC.offer.original_price, trC.item_price, trC.price].some((v) => Number(v && typeof v === 'object' ? v.amount : v) > 0);
        const txId = String(d.tx || (trC && trC.id) || '');
        let tx = null; if (/^[1-9]\d{0,19}$/.test(txId) && !aPrix) { const t = await envoi('GET', `/api/v2/transactions/${txId}`, null); if (t.status === 429 || t.status === 403) return { ok: false, code: 'refus', status: t.status, chemin }; tx = t.ok ? t.json : null; }
        const cherche = String(d.cherche || '');
        return { ok: true, chemin, conv: String(d.conv), lu: { ancien, nouveau: null, tx, cmd: null, ...(cherche ? { texteVu: opt.texteVu != null ? !!opt.texteVu : (st.affiches || []).includes(cherche) } : {}) } };
      }
      case 'lireArticle': {
        if (!new RegExp(`^/items/${d.id}(?:-[^/]*)?/?$`).test(chemin)) return { ok: false, code: 'identite', chemin };
        (j.lectures = j.lectures || []).push({ etape, id: String(d.id) });
        if (opt.prixArticle !== undefined) return { ok: true, chemin, lu: { prix: opt.prixArticle, devise: 'EUR' } };
        const r = await envoi('GET', `/api/v2/items/${d.id}`, null);
        const it = r.ok && r.json ? (r.json.item || r.json) : null;
        const v = it && it.price; const px = Number(v && typeof v === 'object' ? v.amount : v);
        return { ok: true, chemin, lu: { prix: px > 0 ? px : null, devise: 'EUR' } };
      }
      case 'offre': if (!new RegExp(`^/inbox/(?:${d.conv}${d.route ? '|' + d.route : ''})/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; { const p = Number(d.prix); const rep = await envoi('POST', `/api/v2/transactions/${d.tx}/offers`, { offer: { currency: 'EUR', price: Math.round(p * 100) % 100 ? p.toFixed(2) : String(Math.round(p)) } }); return { ok: true, rep, vu: rep.ok && opt.vu !== false && opt.offreVue !== false }; }
      case 'repondreOffre': if (!new RegExp(`^/inbox/${d.conv}/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; { const rep = await envoi('PUT', `/api/v2/transactions/${d.tx}/offer_requests/${d.oid}/${d.accepter ? 'accept' : 'reject'}`, null); (j.offresTouchees = j.offresTouchees || []).push({ chemin, accepter: !!d.accepter, oid: String(d.oid) }); return { ok: true, rep, vu: rep.ok && !(d.accepter && opt.acceptVue === false), autre: false }; }   // 5.463 : `acceptVue:false` — la page ne MONTRE pas l'offre acceptée
      case 'masquer': if (!new RegExp(`^/items/${d.id}(?:-[^/]*)?/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; return { ok: true, rep: await envoi('PUT', `/api/v2/items/${d.id}/is_hidden`, { is_hidden: !!d.voulu }), vu: true };
      case 'prix': if (!new RegExp(`^/items/${d.id}/edit/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; return { ok: true, tape: opt.pasTape !== true, rep: await envoi('PUT', `/api/v2/item_upload/items/${d.id}`, d.corpsPage && (typeof d.corpsPage === 'object' || typeof d.corpsPage === 'string') ? d.corpsPage : { item: { id: Number(d.id), price: String(d.prix), ...(d.titre ? { title: String(d.titre) } : {}) } }) };   // `corpsPage` : ce que la VRAIE page « Modifier » enverrait (l'annonce entière, le prix changé)
      // 5.414 : la grille des tailles, LUE par la page « Vendre » (la catégorie choisie : la page demande ses attributs).
      case 'grille': return { ok: true, rep: await envoi('POST', '/api/v2/item_upload/attributes', { attributes: [{ code: 'category', value: [Number(d.id)] }] }) };
      // 5.414 : le bordereau et l'évaluation — la fausse page envoie le corps que la vraie enverrait (adresse du compte, dépôt choisi).
      case 'bordereau': if (!new RegExp(`^/inbox/${d.conv}/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; return { ok: true, rep: await envoi('PUT', `/api/v2/transactions/${d.tx}/shipment/order`, { seller_address_id: d.adresse == null ? null : d.adresse, drop_off_type: d.depot || null, label_type: null }) };
      case 'evaluation': if (!new RegExp(`^/inbox/${d.conv}/?$`).test(chemin)) return { ok: false, code: 'identite', chemin }; return { ok: true, rep: await envoi(String(d.methode || 'POST'), String(d.chemin), d.corps) };
      case 'reponse': return { ok: false, code: 'sans-reponse' };
      default: return { ok: false, code: 'etape' };
    }
  };
  return emule;
}
// Pour un audit à banc PROPRE (son propre `vm`) : l'onglet de travail et la page, branchés sur SON ctx.
//  · `chrome.tabs` : query / get / create / update à état (un onglet vinted.fr par défaut) ;
//  · `chrome.scripting.executeScript` : un fichier `vrm-formulaire.js` ⇒ la fausse page ; une fonction ⇒ jouée
//    (comme avant, par l'exécuteur d'origine s'il y en a un) ;
//  · `fetchPage(chemin, opts)` : où vont les requêtes de la page (le faux Vinted de l'audit).
function brancherPageVinted(ctx, { onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete', active: true, windowId: 1 }], fetchPage, j = {} } = {}) {
  const copie = (x) => JSON.parse(JSON.stringify(x));
  const ch = ctx.chrome = ctx.chrome || {};
  const tabs = ch.tabs = ch.tabs || {};
  const avant = { query: tabs.query, exec: ch.scripting && ch.scripting.executeScript };
  tabs.query = async () => onglets.map(copie);
  tabs.get = async (id) => { const t = onglets.find((o) => o && o.id === id); if (!t) throw new Error('No tab with id: ' + id); return copie(t); };
  tabs.create = async (o = {}) => { const t = { id: 100 + onglets.length, url: String(o.url || 'https://www.vinted.fr/'), status: 'complete', active: o.active !== false, windowId: 1 }; onglets.push(t); return copie(t); };
  tabs.update = async (id, o = {}) => { const t = onglets.find((x) => x && x.id === id); if (!t) throw new Error('No tab with id: ' + id); if (o.url) t.url = String(o.url); return copie(t); };
  if (!tabs.onUpdated) tabs.onUpdated = { addListener() {} };
  if (!tabs.onRemoved) tabs.onRemoved = { addListener() {} };
  ch.scripting = ch.scripting || {};
  ch.scripting.executeScript = async (x = {}) => {
    const { target, func, args, files } = x;
    const t = onglets.find((o) => o && target && o.id === target.tabId) || onglets[0];
    if (Array.isArray(files)) {
      if (files.includes('vrm-formulaire.js') && (!ctx.__vrmFormulaire || ctx.__vrmFormulaire.__emule)) { const e = fabriquerFaussePage({ ctx, j, tab: t, fetchPage }); e.__emule = true; ctx.__vrmFormulaire = e; }
      return [{ result: undefined }];
    }
    if (typeof func === 'function' && /__vrmFormulaire/.test(String(func))) return [{ result: await func(...(args || [])) }];
    // Une lecture de la PAGE (`vintedPage` GET : une fonction injectée qui fait `fetch('/api/…')`) : servie par `fetchPage`.
    if (typeof func === 'function' && fetchPage && /\bfetch\s*\(/.test(String(func))) {
      try { ctx.location = new URL((t && t.url) || 'https://www.vinted.fr/'); } catch (_) {}
      const f0 = ctx.fetch;
      ctx.fetch = (u, o) => (/^\//.test(String(u)) ? Promise.resolve(fetchPage(String(u), o || {})).then((r) => Object.assign({ headers: { get: () => 'application/json' }, text: async () => JSON.stringify(r && r.json ? await r.json() : null), clone() { return this; } }, r)) : f0(u, o));
      try { return [{ result: await func(...(args || [])) }]; } finally { ctx.fetch = f0; }
    }
    if (typeof avant.exec === 'function') return avant.exec(x);
    try { ctx.location = new URL((t && t.url) || 'https://www.vinted.fr/'); } catch (_) {}
    return [{ result: typeof func === 'function' ? await func(...(args || [])) : undefined }];
  };
  return { onglets, j };
}
module.exports = { fabriquerFaussePage, brancherPageVinted };
