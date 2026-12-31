// vc.js — monde isolé de vestiairecollective.com : le RELAIS.
// Il ne lit rien lui-même : il transmet au fond ce que vc-inject.js a relevé
// (des chemins, des noms de champs et des types — jamais une valeur).
// ⚠️ Un message ne vient que de CETTE page (`event.source === window`) et porte
//    notre étiquette. L'adresse de la page et l'origine sont posées par NOUS,
//    jamais dictées par la page.
(function () {
  'use strict';
  if (window.__vrmVcRelais) return; window.__vrmVcRelais = true;
  // 5.366 (sécurité des comptes) : « n'agir que si tu es là » — un VRAI geste (isTrusted)
  // dans cet onglet est signalé au fond, au plus une fois par 30 s, sans rien d'autre.
  try {
    let vuPresence = 0;
    const presence = (e) => {
      if (!e || e.isTrusted !== true || document.visibilityState !== 'visible' || window.top !== window) return;
      const t = Date.now(); if (t - vuPresence < 30000) return; vuPresence = t;
      try { chrome.runtime.sendMessage({ from: 'vrm-presence', action: 'la' }, () => { void chrome.runtime.lastError; }); } catch (_) {}
    };
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, presence, { capture: true, passive: true });
  } catch (_) {}
  // 5.295 : les envois en attente de leur réponse (jeton → réponse au fond).
  // ⚠️⚠️ 17 déc. (audit extension, constat 3) — LE CANAL PRIVÉ AVEC vc-inject.js. vc-inject.js (monde MAIN, document_start,
  //    AVANT tout script de la page) crée un `MessageChannel` et nous remet son second port UNE fois. On ne croit que CE
  //    port, le premier reçu (même fenêtre, même origine) : un script de la page qui imite `{__tag:'CANCALE_VC', …}` sur
  //    `window` n'est plus relayé (ni faux « envoyé », ni fausses annonces, ni faux `moi`), et ne lit plus les ordres
  //    (texte du message, offre, jeton). Pas de canal ⇒ rien ne part (l'ordre répond `canal`).
  //    Les autres scripts isolés de Vestiaire (vc-ecrire, vc-offre-ui, vc-suppr-ui : même monde isolé, que la page ne
  //    voit pas) passent par `__vrmCanalVc` (écouter, envoyer), posé ici une fois, non modifiable.
  let canalVc = null;
  const ecoutesVc = [];
  const ecouterVc = (fn) => { if (typeof fn === 'function' && ecoutesVc.length < 32) ecoutesVc.push(fn); };
  const versPageVc = (m) => { if (!canalVc || !m || m.__tag !== 'CANCALE_VC_ORDRE') return false; try { canalVc.postMessage(m); return true; } catch (_) { return false; } };
  window.addEventListener('message', (event) => {
    try {
      if (canalVc || event.source !== window || event.origin !== location.origin) return;
      const d = event.data;
      if (!d || d.__tag !== 'CANCALE_VC_CANAL' || !event.ports || !event.ports[0]) return;
      canalVc = event.ports[0];
      // Chaque écoute reçoit `{ source: window, data }` (la forme d'avant) : seul ce port en apporte.
      canalVc.onmessage = (e) => { const m = e && e.data; if (!m || typeof m !== 'object' || Array.isArray(m) || m.__tag !== 'CANCALE_VC') return; const ev = { source: window, data: m }; for (const f of ecoutesVc.slice()) { try { f(ev); } catch (_) {} } };
      try { canalVc.postMessage({ __tag: 'CANCALE_VC_RELAY', kind: 'canal-ok' }); } catch (_) {}   // 29 déc. : l'accusé (vc-inject.js désigne CE port)
    } catch (_) {}
  }, false);
  // 29 déc. (revue ext-panneau, comme lbc-relay.js) : « prêt » sur la fenêtre — aucune donnée ; si vc-inject.js est passé avant
  //    nous (son port perdu), il en remet UN aussitôt, avant tout script de la page.
  try { window.postMessage({ __tag: 'CANCALE_VC_RELAY', kind: 'pret' }, location.origin); } catch (_) {}
  try { Object.defineProperty(globalThis, '__vrmCanalVc', { value: Object.freeze({ ecouter: ecouterVc, envoyer: versPageVc, pret: () => !!canalVc }), configurable: false, writable: false }); } catch (_) {}
  const envoisEnAttente = new Map();
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  // 5.299 : ce qui accompagne chaque liste — le compte que la PAGE a lu sur
  // `/users/me` (le fond ne le prend que s'il est d'accord avec l'onglet), les
  // identifiants d'une liste lue EN ENTIER sur plusieurs pages, et la forme
  // d'une réponse qu'on n'a pas su lire (noms de clés et types, jamais une valeur).
  const moiDe = (d) => (/^[\w-]{1,40}$/.test(String((d && d.moi) || '')) ? String(d.moi) : '');
  const completDe = (d) => (Array.isArray(d && d.complet) ? d.complet.slice(0, 2000).map((x) => String(x).slice(0, 40)).filter((x) => /^[\w-]{1,40}$/.test(x)) : null);
  const inconnuDe = (d) => (Array.isArray(d && d.inconnu) ? d.inconnu.slice(0, 60).map((c) => String(c).slice(0, 120)) : null);
  const suite = (d) => ({ moi: moiDe(d), complet: completDe(d), inconnu: inconnuDe(d) });
  // 5.365 : ce qui part au fond pour une page de ventes / d'achats — la visite ET l'import
  // (« Mon historique ») passent par la MÊME liste blanche.
  const ventesNettes = (d) => {
        const ventes = (Array.isArray(d.ventes) ? d.ventes : []).slice(0, 200).map((x) => ({
          id: String((x && x.id) || '').slice(0, 40), productId: String((x && x.productId) || '').slice(0, 40), ref: String((x && x.ref) || '').slice(0, 12),
          etat: String((x && x.etat) || '').slice(0, 40), date: String((x && x.date) || '').slice(0, 30),
          // 5.374 : la clé d'où vient la date (`soldDate`… — jamais le `soldDate` de « à expédier », l'heure de la lecture).
          dateCle: /^[A-Za-z_]{1,40}$/.test(String((x && x.dateCle) || '')) ? String(x.dateCle) : '',
          montant: x && x.montant && isFinite(Number(x.montant.valeur)) ? { valeur: Number(x.montant.valeur), devise: String(x.montant.devise || '').slice(0, 3), cle: String(x.montant.cle || '').slice(0, 60) } : null,
          // 5.364 (11 nov.) — le PRIX DE VENTE (`sellerPrice`, 5.340) n'était pas relayé : le fond ne le
          // recevait jamais, la facture Pro Vestiaire non plus. Relayé tel quel ; le fond le rebâtit (`prixVenteVc`).
          ...(x && x.prixVente && isFinite(Number(x.prixVente.valeur)) ? { prixVente: { valeur: Number(x.prixVente.valeur), devise: String(x.prixVente.devise || '').slice(0, 3), cle: String(x.prixVente.cle || '').slice(0, 20) } } : {}),
          limite: String((x && x.limite) || '').slice(0, 30), etiquette: x && (x.etiquette === true || x.etiquette === false) ? x.etiquette : null,
          suivi: String((x && x.suivi) || '').slice(0, 40), transporteur: String((x && x.transporteur) || '').slice(0, 30),
          // 5.316 : le titre affiché (marque + nom) et la photo de Vestiaire.
          titre: String((x && x.titre) || '').slice(0, 140),
          photo: /^https:\/\/images\.vestiairecollective\.com\/produit\/[\w.-]{1,60}$/i.test(String((x && x.photo) || '')) ? String(x.photo) : '' }));
    // 5.374 : `origine` — '' (vue au vol) · 'page' (portée par la page, toujours PARTIELLE) · 'relue' (rattrapée).
    // 5.597 : la trace de FORME de la liste (noms, mots MAJUSCULES de Vestiaire, nombres — aucune valeur personnelle).
    const tr0 = d.trace && typeof d.trace === 'object' && !Array.isArray(d.trace) ? d.trace : null;
    const nb = (x) => (Number.isInteger(x) && x >= 0 && x < 1e6 ? x : null);
    const noms = (a, re, n) => (Array.isArray(a) ? a.filter((s) => typeof s === 'string' && re.test(s)).slice(0, n) : []);
    const trace = tr0 ? { chemin: /^\/[\w/{}.-]{0,79}$/.test(String(tr0.chemin || '')) ? String(tr0.chemin) : '', params: noms(tr0.params, /^[\w.-]{1,30}$/, 20), status: noms(tr0.status, /^[A-Z][A-Z_]{1,29}$/, 4),
      offset: nb(tr0.offset), limit: nb(tr0.limit), page: nb(tr0.page), meta: noms(tr0.meta, /^[\w.-]{1,30}$/, 20), count: nb(tr0.count), metaOffset: nb(tr0.metaOffset), metaLimit: nb(tr0.metaLimit), lus: nb(tr0.lus) } : null;
    return Object.assign({ source: d.source === 'a-expedier' ? 'a-expedier' : 'ventes', origine: d.origine === 'page' || d.origine === 'relue' ? d.origine : '', ventes, ...(trace ? { trace } : {}), cleRequete: /^[\w .:{}\/-]{0,80}$/.test(String(d.cleRequete || '')) ? String(d.cleRequete || '') : '', offset: Number(d.offset) || 0, total: typeof d.total === 'number' ? d.total : null, lus: Number(d.lus) || 0, forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 120).map((c) => String(c).slice(0, 120)) }, suite(d));
  };
  const achatsNets = (d) => {
        const achats = (Array.isArray(d.achats) ? d.achats : []).slice(0, 200).map((x) => ({
          id: String((x && x.id) || '').slice(0, 40), productId: String((x && x.productId) || '').slice(0, 40), nom: String((x && x.nom) || '').slice(0, 80),
          etat: String((x && x.etat) || '').slice(0, 40), date: String((x && x.date) || '').slice(0, 30),
          montant: x && x.montant && isFinite(Number(x.montant.valeur)) ? { valeur: Number(x.montant.valeur), devise: String(x.montant.devise || '').slice(0, 3), cle: String(x.montant.cle || '').slice(0, 60) } : null,
          suivi: String((x && x.suivi) || '').slice(0, 40), transporteur: String((x && x.transporteur) || '').slice(0, 30),
          photo: x && /^https:\/\/images\.vestiairecollective\.com\/[^\s"'<>\\]{1,300}$/i.test(String(x.photo || '')) ? String(x.photo) : '' }));   // 5.608
    return Object.assign({ achats, offset: Number(d.offset) || 0, total: typeof d.total === 'number' ? d.total : null, lus: Number(d.lus) || 0, page: String(d.page || '').slice(0, 160), forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 120).map((c) => String(c).slice(0, 120)) }, suite(d));
  };
  // ── 5.459 (28 nov.) : J'AIME VESTIAIRE — lire la cloche, écrire à UNE personne (ordre du fond, sur SON clic).
  //    (Posé AVANT l'écoute principale de la page : un banc qui ne garde qu'une écoute garde la principale.)
  //    Le relais ne laisse passer que des mots connus, des identifiants, des nombres et des booléens (liste blanche).
  try {
    const favEnAttente = new Map();
    const ETAPES_FAV = /^(compte|cloche|channel|bloque|token|stream|watch|messages|deja|read|conditions|active|offre|message|fini|invalide)$/;
    const MOT_FAV = (v) => (/^[a-z-]{1,40}$/.test(String(v || '')) ? String(v) : '');
    // 5.621 : un pseudo Vestiaire (lettres, chiffres, . _ ' - et espaces internes) — un libellé, jamais une identité.
    const PSEUDO_VC = /^[\p{L}\p{N}][\p{L}\p{N}._' -]{0,39}$/u;
    const aimeNet = (x) => ({ produit: /^\d{3,15}$/.test(String((x && x.produit) || '')) ? String(x.produit) : '', acheteur: /^\d{3,15}$/.test(String((x && x.acheteur) || '')) ? String(x.acheteur) : '',
      at: /^\d{4}-\d{2}-\d{2}T[\d:.]{2,15}(Z|[+-]\d{2}:?\d{2})?$/.test(String((x && x.at) || '')) ? String(x.at) : '', pseudo: PSEUDO_VC.test(String((x && x.pseudo) || '')) ? String(x.pseudo) : '',
      photo: /^https:\/\/images\.vestiairecollective\.com\/produit\/[\w.-]{1,80}$/.test(String((x && x.photo) || '')) ? String(x.photo) : '' });
    const offreNette = (o) => (o && typeof o === 'object' && Number.isInteger(o.cents) && o.cents > 0 ? { cents: o.cents, confirme: o.confirme === true } : null);
    ecouterVc((event) => {
      try {
        if (event.source !== window) return;
        const d = event.data;
        if (!d || d.__tag !== 'CANCALE_VC' || d.kind !== 'vcfavresultat' || !vivant()) return;
        const f = favEnAttente.get(String(d.jeton || ''));
        if (!f) return;
        favEnAttente.delete(String(d.jeton));
        f({ ok: true, etape: ETAPES_FAV.test(String(d.etape || '')) ? String(d.etape) : 'invalide', statut: Number(d.statut) || 0, erreur: MOT_FAV(d.erreur), saute: MOT_FAV(d.saute), sauteOffre: MOT_FAV(d.sauteOffre), motif: MOT_FAV(d.motif), code: /^(\d{1,3}|[A-Za-z][\w.:-]{0,39})$/.test(String(d.code || '')) && !/\d{4,}/.test(String(d.code)) ? String(d.code) : '', pseudo: PSEUDO_VC.test(String(d.pseudo || '')) ? String(d.pseudo) : '',
          defi: d.defi === true, ra: String(d.ra || '').slice(0, 40), message: d.message === true ? true : d.message === false ? false : null, offre: offreNette(d.offre),
          trace: (Array.isArray(d.trace) ? d.trace : []).slice(0, 20).filter((x) => ETAPES_FAV.test(String(x)) || x === 'channel' || x === 'relu'),
          canal: d.canal === 'page' || d.canal === 'mesuree' ? d.canal : '',   // 5.690 : la requête d'ouverture apprise de la page, ou la forme du 28 nov.
          aimes: Array.isArray(d.aimes) ? d.aimes.slice(0, 600).map(aimeNet).filter((x) => x.produit && x.acheteur) : undefined, lues: Number(d.lues) || 0, complet: d.complet === true });
      } catch (_) {}
    });
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcFav') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      if (!(msg.quoi === 'lire' || msg.quoi === 'envoi') || !/^\d{3,15}$/.test(String(msg.compte || ''))) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (favEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 120000);
      favEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      const o = msg.offre && typeof msg.offre === 'object' ? { prixCents: Number(msg.offre.prixCents), voulueCents: Number(msg.offre.voulueCents), plancherCents: msg.offre.plancherCents == null ? null : Number(msg.offre.plancherCents), avant: msg.offre.avant === true } : null;
      if (!versPageVc(msg.quoi === 'lire'
        ? { __tag: 'CANCALE_VC_ORDRE', kind: 'vcfav', quoi: 'lire', jeton, compte: String(msg.compte), pages: Number(msg.pages) || 5, adresse: typeof msg.adresse === 'string' ? msg.adresse.slice(0, 400) : '' }
        : { __tag: 'CANCALE_VC_ORDRE', kind: 'vcfav', quoi: 'envoi', jeton, compte: String(msg.compte), produit: String(msg.produit || ''), acheteur: String(msg.acheteur || ''), texte: String(msg.texte || '').slice(0, 2000), offre: o, delaiMessageMs: Number(msg.delaiMessageMs) || 0, delaiOffreMs: Number(msg.delaiOffreMs) || 0 })) { favEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
  // 5.537 (parité) : UNE lecture commandée par le fond (tes messages, ton profil vendeur) — liste blanche au retour.
  try {
    const lectEnAttente = new Map();
    ecouterVc((event) => {
      try {
        if (event.source !== window) return;
        const d = event.data;
        if (!d || d.__tag !== 'CANCALE_VC' || d.kind !== 'vclectureresultat' || !vivant()) return;
        const f = lectEnAttente.get(String(d.jeton || '')); if (!f) return;
        lectEnAttente.delete(String(d.jeton));
        const nb = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
        const s = d.sante && typeof d.sante === 'object' ? d.sante : null;
        const o = s && s.objectifs && typeof s.objectifs === 'object' ? s.objectifs : {};
        f({ ok: true, statut: Number(d.statut) || 0, erreur: /^[a-z-]{1,30}$/.test(String(d.erreur || '')) ? String(d.erreur) : '', defi: d.defi === true, quoi: d.quoi === 'moi' || d.quoi === 'messages' || d.quoi === 'annonces' ? d.quoi : '', lus: nb(d.lus), total: nb(d.total), limite: nb(d.limite),
          moi: /^\d{1,15}$/.test(String(d.moi || '')) ? String(d.moi) : '',
          sante: s ? { badge: /^[\w -]{1,40}$/.test(String(s.badge || '')) ? String(s.badge) : '', objectifs: { conformite: nb(o.conformite), cx: nb(o.cx), expedition: nb(o.expedition), volume: nb(o.volume) }, passRate: nb(s.passRate), vendus: nb(s.vendus), vacances: typeof s.vacances === 'boolean' ? s.vacances : null, vacancesPrevues: typeof s.vacancesPrevues === 'boolean' ? s.vacancesPrevues : null } : null,
          convs: Array.isArray(d.convs) ? d.convs.slice(0, 120).map((c) => ({ conv: /^[\w-]{3,40}$/.test(String((c && c.conv) || '')) ? String(c.conv) : '', at: nb(c && c.at) || 0, deMoi: c && typeof c.deMoi === 'boolean' ? c.deMoi : null, apercu: String((c && c.apercu) || '').slice(0, 600), titre: String((c && c.titre) || '').slice(0, 90), lu: !!(c && c.lu) })).filter((c) => c.conv) : undefined });
      } catch (_) {}
    });
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcLecture') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      if (!(msg.quoi === 'messages' || msg.quoi === 'moi' || msg.quoi === 'annonces') || !/^\d{3,15}$/.test(String(msg.compte || ''))) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (lectEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 30000);
      lectEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      if (!versPageVc({ __tag: 'CANCALE_VC_ORDRE', kind: 'vclecture', quoi: msg.quoi, jeton, compte: String(msg.compte), offset: Math.max(0, Math.floor(Number(msg.offset) || 0)) })) { lectEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
  const importsEnAttente = new Map();
  const veillesEnAttente = new Map();   // 5.590 : la veille des ventes (ordre du fond, réponse de la page)
  ecouterVc((event) => {
    try {
      if (event.source !== window) return;
      const d = event.data;
      if (!d || d.__tag !== 'CANCALE_VC') return;
      if (!vivant()) return;                    // extension rechargée : on se tait
      // 5.236 : tes annonces et leur boost, et l'identifiant d'une annonce créée.
      if (d.kind === 'vcannonces') {
        const items = (Array.isArray(d.items) ? d.items : []).slice(0, 200).map((x) => ({
          id: String((x && x.id) || '').slice(0, 40), boost: x && (x.boost === true || x.boost === false) ? x.boost : null,
          cles: (Array.isArray(x && x.cles) ? x.cles : []).slice(0, 6).map((c) => String(c).slice(0, 40)),
          ref: String((x && x.ref) || '').slice(0, 12),
          // 5.295 : combien de personnes l'ont mise en favori (un nombre, jamais qui).
          favoris: x && typeof x.favoris === 'number' && isFinite(x.favoris) && x.favoris >= 0 ? Math.floor(x.favoris) : null,
          cleFavoris: String((x && x.cleFavoris) || '').slice(0, 40),
          // 5.296 : la fiche (titre affiché seul, une photo de Vestiaire, le prix avec sa clé, l'état tel quel).
          titre: String((x && x.titre) || '').slice(0, 120),
          photo: /^https:\/\/([\w-]+\.)*vestiairecollective\.com\//i.test(String((x && x.photo) || '')) ? String(x.photo).slice(0, 400) : '',
          prix: x && x.prix && isFinite(Number(x.prix.valeur)) ? { valeur: Number(x.prix.valeur), devise: String(x.prix.devise || '').slice(0, 3), cle: String(x.prix.cle || '').slice(0, 60) } : null,
          statut: String((x && x.statut) || '').slice(0, 40),
          // 5.410 : la date de mise en ligne LUE chez Vestiaire (`listingDate`), et les négociations (trois nombres).
          misEnLigne: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String((x && x.misEnLigne) || '')) ? String(x.misEnLigne).slice(0, 30) : '',
          negos: x && x.negos && typeof x.negos === 'object' ? { total: Number.isInteger(x.negos.total) ? x.negos.total : null, enCours: Number.isInteger(x.negos.enCours) ? x.negos.enCours : null, aToi: Number.isInteger(x.negos.aToi) ? x.negos.aToi : null } : null }));
        chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vc', action: 'vcAnnonces', items, offset: Number(d.offset) || 0, total: typeof d.total === 'number' ? d.total : null, lus: Number(d.lus) || 0, forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 120).map((c) => String(c).slice(0, 120)) }, suite(d)), () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.439 : les compteurs de « Mes articles » (en vente, en attente de validation, de photos, refusées) — six nombres ou null.
      if (d.kind === 'vccompteurs') {
        const c = d.compteurs && typeof d.compteurs === 'object' ? d.compteurs : {};
        const n = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 && x < 100000 ? Math.floor(x) : null);
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcCompteurs', compteurs: { enVente: n(c.enVente), attentePhoto: n(c.attentePhoto), attenteValidation: n(c.attenteValidation), vendues: n(c.vendues), refusees: n(c.refusees), nonRecues: n(c.nonRecues) }, moi: String(d.moi || '').slice(0, 40) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // ⛔ 5.323 : `vcbrut` / `vcpdf` (la capture brute de la 5.315) ne sont plus relayés — coupée sur sa décision.
      // 5.316 : le suivi d'UNE vente (transporteur, n° de suivi, bordereau PDF signé, étapes).
      if (d.kind === 'vctimeline' && /^\d{3,15}$/.test(String(d.productId || ''))) {
        const et = d.etapes && typeof d.etapes === 'object' ? Object.fromEntries(Object.entries(d.etapes).slice(0, 12).map(([k, v]) => [String(k).slice(0, 30), String(v).slice(0, 20)])) : {};
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcTimeline', productId: String(d.productId), transporteur: String(d.transporteur || '').slice(0, 40), suivi: /^[A-Z0-9]{6,40}$/i.test(String(d.suivi || '')) ? String(d.suivi) : '', bordereau: /^https:\/\/[a-z0-9][a-z0-9.-]{1,62}\.s3(?:[.-][a-z0-9-]+)*\.amazonaws\.com\//i.test(String(d.bordereau || '')) ? String(d.bordereau).slice(0, 2000) : '', typeBordereau: String(d.typeBordereau || '').slice(0, 30), statut: String(d.statut || '').slice(0, 40), etapes: et, paiementEstime: String(d.paiementEstime || '').slice(0, 40), verseLe: typeof d.verseLe === 'string' ? d.verseLe.slice(0, 40) : '', moi: moiDe(d), acheteurId: /^\d{3,12}$/.test(String(d.acheteurId || '')) ? String(d.acheteurId) : '', retour: d.retour && typeof d.retour === 'object' ? { cle: String(d.retour.cle || '').slice(0, 40), statut: String(d.retour.statut || '').slice(0, 20), suivi: /^[A-Z0-9]{6,40}$/i.test(String(d.retour.suivi || '')) ? String(d.retour.suivi) : '', transporteur: String(d.retour.transporteur || '').slice(0, 40) } : null }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.374 : une liste de ventes demandée par la page AVANT le capteur, relue sans succès (code seul).
      if (d.kind === 'vcrattrapage') {
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcRattrapage', source: d.source === 'a-expedier' ? 'a-expedier' : 'ventes', statut: Math.max(0, Math.min(999, Number(d.statut) || 0)) }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcventes') {
        chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vc', action: 'vcVentes' }, ventesNettes(d)), () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.238 : tes messages Vestiaire — le NOMBRE de non-lus, et des conversations
      // sans aucun texte ni nom (identifiants, référence, non lu, date).
      if (d.kind === 'vccompteur') {
        const n = Number(d.messages);
        if (!isFinite(n) || n < 0) return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcCompteur', messages: Math.floor(n), moi: moiDe(d) }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcmessages') {
        const conversations = (Array.isArray(d.conversations) ? d.conversations : []).slice(0, 200).map((x) => ({
          id: String((x && x.id) || '').slice(0, 40), productId: String((x && x.productId) || '').slice(0, 40), ref: String((x && x.ref) || '').slice(0, 12),
          nonLu: x && (x.nonLu === true || x.nonLu === false) ? x.nonLu : null, date: String((x && x.date) || '').slice(0, 30),
          // 5.295 : l'aperçu du dernier message (texte borné, jamais un nom).
          apercu: String((x && x.apercu) || '').slice(0, 160), apercuDeMoi: x && (x.apercuDeMoi === true || x.apercuDeMoi === false) ? x.apercuDeMoi : null,
          // 5.317 : le titre et la photo de l'ARTICLE (fil des notifications), et d'où vient la ligne.
          titre: String((x && x.titre) || '').slice(0, 120),
          photo: /^https:\/\/images\.vestiairecollective\.com\/produit\/[\w.-]{1,60}$/i.test(String((x && x.photo) || '')) ? String(x.photo) : '',
          source: /^(stream|notifications|canal)$/.test(String((x && x.source) || '')) ? String(x.source) : '' }));
        chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vc', action: 'vcMessages', conversations, offset: Number(d.offset) || 0, total: typeof d.total === 'number' ? d.total : null, lus: Number(d.lus) || 0, page: String(d.page || '').slice(0, 160), forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 120).map((c) => String(c).slice(0, 120)) }, suite(d)), () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.295 : le compte Vestiaire ouvert dans CET onglet (son identifiant seul).
      if (d.kind === 'vcmoi') {
        const id = String(d.id || '');
        if (!/^[\w-]{1,40}$/.test(id)) return;
        // 5.374 : 'page' = le compte que la page porte elle-même (`__NEXT_DATA__`, requête « user.user »).
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcMoi', id, source: d.source === 'stream' || d.source === 'page' ? d.source : 'users/me', forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 80).map((c) => String(c).slice(0, 120)) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.586 : la photo de profil du compte de CET onglet (son adresse seule, sous images.vestiairecollective.com/profil/).
      if (d.kind === 'vcavatar') {
        // 5.608 : une photo redimensionnée (…/profil/…) et le PSEUDO public du compte (`nom`) ; l'un ou l'autre suffit.
        const id = String(d.id || ''), url0 = String(d.url || ''), nom0 = String(d.nom || '').trim();
        const url = /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i.test(url0) ? url0 : '';
        const nom = /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u.test(nom0) ? nom0 : '';
        if (!/^\d{1,15}$/.test(id) || (!url && !nom)) return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcAvatar', id, url, nom }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.610 (11 déc., vestiaire-egalite) : la photo de profil (et le pseudo public) des personnes qui te parlent, par leur
      // identifiant Vestiaire ; photo `''` = « pas de photo » dit par Vestiaire. Rien d'autre ne passe.
      if (d.kind === 'vcpersonnes') {
        const personnes = (Array.isArray(d.personnes) ? d.personnes : []).slice(0, 200).map((x) => {
          const id = String((x && x.id) || '');
          const ph = x && typeof x.photo === 'string' ? x.photo : null;
          const photo = ph === '' ? '' : ph && /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i.test(ph) ? ph : null;
          const ps = x && typeof x.pseudo === 'string' ? x.pseudo.trim() : '';
          const pseudo = /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u.test(ps) ? ps : '';
          return /^\d{3,12}$/.test(id) && (photo != null || pseudo) ? { id, ...(photo != null ? { photo } : {}), ...(pseudo ? { pseudo } : {}) } : null;
        }).filter(Boolean);
        if (personnes.length) chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcPersonnes', personnes, moi: moiDe(d) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.295 : UN fil de conversation — le texte des messages, leur date, « de toi » ; jamais un nom.
      if (d.kind === 'vcfil') {
        const conv = String(d.conv || '');
        if (!/^[\w-]{3,40}$/.test(conv)) return;
        const messages = (Array.isArray(d.messages) ? d.messages : []).slice(0, 200).map((x) => ({
          id: /^[\w-]{1,40}$/.test(String((x && x.id) || '')) ? String(x.id) : '', t: String((x && x.t) || '').slice(0, 2000),
          deMoi: x && (x.deMoi === true || x.deMoi === false) ? x.deMoi : null, at: String((x && x.at) || '').slice(0, 30) })).filter((x) => x.t);
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcFil', conv, productId: String(d.productId || '').slice(0, 40), ref: String(d.ref || '').slice(0, 12), messages, lus: Number(d.lus) || 0,
          moi: /^[\w-]{1,40}$/.test(String(d.moi || '')) ? String(d.moi) : '', page: String(d.page || '').slice(0, 160), forme: (Array.isArray(d.forme) ? d.forme : []).slice(0, 80).map((c) => String(c).slice(0, 120)) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.295 : la RECETTE d'un envoi que TU as fait sur la page (jamais ton texte, jamais une valeur d'en-tête).
      if (d.kind === 'vcenvoiappris') {
        const r = d.recette;
        if (!r || typeof r !== 'object') return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcEnvoiAppris', recette: r }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.295 : la réponse de Vestiaire à un envoi demandé par le fond.
      if (d.kind === 'vcenvoiresultat' && typeof d.jeton === 'string') {
        const f = envoisEnAttente.get(d.jeton);
        if (f) { envoisEnAttente.delete(d.jeton); f({ ok: true, statut: Number(d.statut) || 0, cles: (Array.isArray(d.cles) ? d.cles : []).slice(0, 60).map((c) => String(c).slice(0, 120)), idMsg: /^[\w-]{1,40}$/.test(String(d.idMsg || '')) ? String(d.idMsg) : '', erreur: String(d.erreur || '').slice(0, 80), defi: d.defi === true, ra: String(d.ra || '').slice(0, 40) }); }
        return;
      }
      // 5.319 : tes OFFRES Vestiaire (« négociations ») — l'article, les prix, les gestes ;
      // jamais l'acheteur (ni nom, ni pseudo, ni identifiant : il reste dans la page).
      if (d.kind === 'vcoffres') {
        const cents = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e9 ? Math.round(x) : null);
        const at = (x) => (/^\d{4}-\d{2}-\d{2}T[\w:.+-]{0,24}$/.test(String(x || '')) ? String(x) : '');
        const ev = (e) => (e && typeof e === 'object' ? { action: /^(offer|accept|decline|close)$/.test(String(e.action)) ? String(e.action) : '', par: /^(acheteur|vendeur)$/.test(String(e.par)) ? String(e.par) : '', cents: cents(e.cents), at: at(e.at) } : null);
        const offres = (Array.isArray(d.offres) ? d.offres : []).slice(0, 200).map((x) => (x && typeof x === 'object' ? {
          id: /^\d{3,15}$/.test(String(x.id || '')) ? String(x.id) : '', produit: /^\d{3,15}$/.test(String(x.produit || '')) ? String(x.produit) : '',
          ouverte: x.ouverte === true, fermee: x.fermee === true, acceptee: x.acceptee === true, aToi: x.aToi === true,
          titre: String(x.titre || '').slice(0, 140),
          photo: /^https:\/\/images\.vestiairecollective\.com\/produit\/[\w.-]{1,60}$/i.test(String(x.photo || '')) ? String(x.photo) : '',
          lien: /^https:\/\/fr\.vestiairecollective\.com\/[\w\-/.]{1,300}\.shtml$/i.test(String(x.lien || '')) ? String(x.lien) : '',
          offre: cents(x.offre), net: cents(x.net), initial: cents(x.initial), min: cents(x.min), expire: at(x.expire),
          resteVendeur: typeof x.resteVendeur === 'number' && isFinite(x.resteVendeur) ? Math.max(0, Math.floor(x.resteVendeur)) : null,
          dernier: ev(x.dernier), evenements: (Array.isArray(x.evenements) ? x.evenements : []).slice(0, 10).map(ev).filter((e) => e && e.action) } : null)).filter((x) => x && x.id);
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcOffres', offres, liste: d.liste === true, page: String(d.page || '').slice(0, 160), moi: moiDe(d), inconnu: inconnuDe(d) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.392 : les personnes qui ont aimé TES articles (article + identifiant numérique + date ; rien d'autre).
      if (d.kind === 'vcaimes') {
        const aimes = (Array.isArray(d.aimes) ? d.aimes : []).slice(0, 200).map((x) => (x && /^\d{3,15}$/.test(String(x.produit || '')) && /^\d{3,15}$/.test(String(x.acheteur || ''))
          ? { produit: String(x.produit), acheteur: String(x.acheteur), at: /^\d{4}-\d{2}-\d{2}T[\w:.+-]{0,24}$/.test(String(x.at || '')) ? String(x.at) : '',
            pseudo: /^[\p{L}\p{N}][\p{L}\p{N}._' -]{0,39}$/u.test(String(x.pseudo || '')) ? String(x.pseudo) : '' } : null)).filter(Boolean);   // 5.621 : le pseudo (libellé, gardé dans CE navigateur)
        // 20 déc. : une adresse de cloche que VRM ne connaît pas encore (Vestiaire l'a changée) part avec son MODÈLE (hôte Vestiaire,
        //   `{offset}` seul variable) ; le fond ne l'apprend que si une carte porte sur un article de CE compte.
        const adresse = d.connue === false && typeof d.adresse === 'string' && d.adresse.length <= 400 && /^https:\/\/([a-z0-9-]+\.)*vestiairecollective\.com\/[\w/.-]{0,160}(\?[^\s{}<>"']*(\{offset\}[^\s{}<>"']*)?)?$/i.test(d.adresse) ? d.adresse : '';
        if (aimes.length) chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcAimes', aimes, moi: moiDe(d), connue: d.connue !== false, adresse }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcoffreappris') {
        const r = d.recette;
        if (!r || typeof r !== 'object') return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcOffreAppris', recette: r }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcoffreresultat' && typeof d.jeton === 'string') {
        const f = envoisEnAttente.get(d.jeton);
        if (f) { envoisEnAttente.delete(d.jeton); f({ ok: true, statut: Number(d.statut) || 0, confirme: d.confirme === true ? true : d.confirme === false ? false : null, erreur: String(d.erreur || '').slice(0, 80), defi: d.defi === true, ra: String(d.ra || '').slice(0, 40) }); }
        return;
      }
      // 5.364 : la recette d'un changement de PRIX fait par toi, et le résultat d'une baisse demandée par VRM.
      if (d.kind === 'vcprixappris') {
        const r = d.recette;
        if (!r || typeof r !== 'object') return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcPrixAppris', recette: r }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcprixresultat' && typeof d.jeton === 'string') {
        const f = envoisEnAttente.get(d.jeton);
        const c = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e9 ? Math.round(x) : null);
        if (f) { envoisEnAttente.delete(d.jeton); f({ ok: true, statut: Number(d.statut) || 0, prixVuCents: c(d.prixVuCents), relu: /^(reponse|liste)$/.test(String(d.relu || '')) ? String(d.relu) : '', erreur: String(d.erreur || '').slice(0, 80), defi: d.defi === true, ra: String(d.ra || '').slice(0, 40) }); }
        return;
      }
      // 5.239 : tes ACHATS Vestiaire — scalaires seulement, jamais le vendeur ni ton adresse.
      // 5.365 : le modèle d'une page « Mes ventes / Mes achats » (son adresse exacte), et la page lue pour l'import.
      if (d.kind === 'vcimportmodele' && (d.quoi === 'ventes' || d.quoi === 'achats') && typeof d.url === 'string') {
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcImportModele', quoi: d.quoi, url: d.url.slice(0, 600), moi: moiDe(d) }, () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.590 : le modèle de la veille (adresse EXACTE demandée par la page) et le résultat d'une relecture commandée par le fond.
      if (d.kind === 'vcveillemodele' && (d.quoi === 'ventes' || d.quoi === 'suivi') && typeof d.url === 'string') {
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcVeilleModele', quoi: d.quoi, url: d.url.slice(0, 600), moi: moiDe(d) }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcveilleresultat' && typeof d.jeton === 'string') {
        const f = veillesEnAttente.get(d.jeton);
        if (!f) return;
        veillesEnAttente.delete(d.jeton);
        const ventes = Array.isArray(d.ventes) ? d.ventes.slice(0, 60).map((x) => ({ productId: /^\d{3,15}$/.test(String((x && x.productId) || '')) ? String(x.productId) : '', etat: String((x && x.etat) || '').slice(0, 40), etiquette: x && x.etiquette === true ? true : (x && x.etiquette === false ? false : null) })) : null;
        f({ ok: true, statut: Math.max(0, Math.min(999, Number(d.statut) || 0)), erreur: String(d.erreur || '').slice(0, 40), quoi: d.quoi === 'suivi' ? 'suivi' : (d.quoi === 'ventes' ? 'ventes' : ''), ventes, inconnu: d.inconnu === true });
        return;
      }
      if (d.kind === 'vcimportresultat' && typeof d.jeton === 'string') {
        const f = importsEnAttente.get(d.jeton);
        if (!f) return;
        importsEnAttente.delete(d.jeton);
        const p = d.paquet && typeof d.paquet === 'object' ? d.paquet : null;
        const quoi = d.quoi === 'achats' ? 'achats' : (d.quoi === 'ventes' ? 'ventes' : '');
        f({ ok: true, statut: Number(d.statut) || 0, erreur: String(d.erreur || '').slice(0, 40), moi: moiDe(d), quoi,
          paquet: !p ? null : (Array.isArray(p.inconnu) && !quoi ? { inconnu: inconnuDe(p) } : (quoi === 'achats' ? achatsNets(p) : quoi === 'ventes' ? ventesNettes(Object.assign({}, p, { source: 'ventes' })) : null)) });
        return;
      }
      if (d.kind === 'vcachats') {
        chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vc', action: 'vcAchats' }, achatsNets(d)), () => { void chrome.runtime.lastError; });
        return;
      }
      // 5.243 : le catalogue du dépôt (libellés publics du site, jamais une personne).
      if (d.kind === 'vccatalogue') {
        const chemin = String(d.chemin || '');
        if (!/^\/[a-z0-9/_-]*deposit\/(catalog|brands)/i.test(chemin)) return;
        chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcCatalogue', chemin: chemin.slice(0, 160), body: String(d.body || '').slice(0, 3000000), coupe: !!d.coupe }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcdepotinfo') {
        const brouillon = /^\d{5,12}$/.test(String(d.brouillon || '')) ? String(d.brouillon) : '';
        const photos = Array.isArray(d.photos) ? d.photos.filter((x) => typeof x === 'string').map((x) => x.slice(0, 300)).slice(0, 12) : [];
        if (brouillon || photos.length) chrome.runtime.sendMessage({ from: 'cancale-vcdepot', action: 'vcDepotInfo', brouillon, photos }, () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind === 'vcpublie') {
        const c = d.categorie && typeof d.categorie === 'object' ? d.categorie : null;
        const cat = c && ['univers', 'categorie', 'sous'].every((k) => typeof c[k] === 'string' && c[k].length <= 80) ? { univers: c.univers, categorie: c.categorie, sous: c.sous } : null;
        chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vcdepot', action: 'vcPublie', productId: String(d.productId || '').slice(0, 40) }, cat ? { categorie: cat } : {}), () => { void chrome.runtime.lastError; });
        return;
      }
      if (d.kind !== 'vcrecon') return;
      const borne = (a, n) => (Array.isArray(a) ? a.slice(0, n).map((x) => String(x).slice(0, 200)) : []);
      chrome.runtime.sendMessage({
        from: 'cancale-vc', action: 'vcRecon',
        patch: {
          chemins: borne(d.chemins, 300), pages: borne(d.pages, 60),
          hotes: (d.hotes && typeof d.hotes === 'object') ? Object.fromEntries(Object.entries(d.hotes).slice(0, 40).map(([h, n]) => [String(h).slice(0, 80), Number(n) || 0])) : {},
          schemas: (d.schemas && typeof d.schemas === 'object') ? Object.fromEntries(Object.entries(d.schemas).slice(0, 60).map(([e, c]) => [String(e).slice(0, 200), borne(c, 200)])) : {},
          nextData: !!d.nextData, nextFlux: !!d.nextFlux,
        },
      }, () => { void chrome.runtime.lastError; });
    } catch (_) {}
  });
  // ── RÉPONDRE PAR REQUÊTE : RETIRÉ (21 nov., « on ne fait plus les requêtes » pour les écritures) — l'ordre
  //    du fond est `vcEcrireUI`, reçu par vc-ecrire.js (l'interface de la page). Ne pas remettre `vcRepondre` ici.
  // ── 5.365 : UNE PAGE DE L'HISTORIQUE (ventes / achats), commandée par le fond seulement.
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcImportPage') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      if (!(msg.quoi === 'ventes' || msg.quoi === 'achats') || typeof msg.url !== 'string' || !/^[\w-]{1,40}$/.test(String(msg.compte || ''))) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (importsEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 25000);
      importsEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      if (!versPageVc({ __tag: 'CANCALE_VC_ORDRE', kind: 'importpage', jeton, quoi: msg.quoi, url: msg.url.slice(0, 600), compte: String(msg.compte) })) { importsEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
  // ── 5.590 : LA VEILLE DES VENTES — une relecture (liste ou frise) commandée par le fond seulement, au nom du compte de la page.
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcVeillePage') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      if (!(msg.quoi === 'ventes' || msg.quoi === 'suivi') || typeof msg.url !== 'string' || !/^[\w-]{1,40}$/.test(String(msg.compte || ''))) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (veillesEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 25000);
      veillesEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      if (!versPageVc({ __tag: 'CANCALE_VC_ORDRE', kind: 'veillepage', jeton, quoi: msg.quoi, url: msg.url.slice(0, 600), compte: String(msg.compte) })) { veillesEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
  // ── 5.364 : BAISSER UN PRIX, SUR SON CLIC — même chemin que `vcOffre`.
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcPrix') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      const produit = String(msg.produit || ''), avant = Number(msg.avantCents), apres = Number(msg.apresCents);
      if (!/^\d{3,15}$/.test(produit) || !Number.isInteger(avant) || !Number.isInteger(apres) || !(apres < avant)) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (envoisEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 25000);
      envoisEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      if (!versPageVc(Object.assign({ __tag: 'CANCALE_VC_ORDRE', kind: 'prix', jeton, produit, avantCents: avant, apresCents: apres, recette: msg.recette }, /^[\w-]{1,40}$/.test(String(msg.compte || '')) ? { compte: String(msg.compte) } : {}))) { envoisEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
  // ── 5.319 : RÉPONDRE À UNE OFFRE, SUR SON CLIC — même chemin que `vcRepondre`.
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcOffre') return;
      if (!sender || sender.id !== chrome.runtime.id || window.top !== window) return;
      const nego = String(msg.nego || ''), geste = String(msg.geste || '');
      const favori = geste === 'favori' && /^\d{3,15}$/.test(String(msg.produit || '')) && /^\d{3,15}$/.test(String(msg.acheteur || ''));
      if (!favori && (!/^\d{3,15}$/.test(nego) || !/^(accepter|refuser|contre)$/.test(geste))) { sendResponse({ ok: false, code: 'invalide' }); return; }
      const jeton = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      const t = setTimeout(() => { if (envoisEnAttente.delete(jeton)) sendResponse({ ok: false, code: 'muet' }); }, 20000);
      envoisEnAttente.set(jeton, (r) => { clearTimeout(t); sendResponse(r); });
      if (!versPageVc(Object.assign({ __tag: 'CANCALE_VC_ORDRE', kind: 'offre', jeton, nego, geste, prixCents: Number(msg.prixCents) || 0, recette: msg.recette },
        favori ? { produit: String(msg.produit), acheteur: String(msg.acheteur) } : {}, /^[\w-]{1,40}$/.test(String(msg.compte || '')) ? { compte: String(msg.compte) } : {}))) { envoisEnAttente.delete(jeton); clearTimeout(t); sendResponse({ ok: false, code: 'canal' }); return; }   // 17 déc. : canal privé, sinon rien
      return true;
    });
  } catch (_) {}
})();
