// vc-offre-ui.js — monde isolé de vestiairecollective.com : ACCEPTER OU REFUSER UNE OFFRE PAR LA PAGE (5.467.0, `vcaccepteroffre`).
//
// Julien (30 nov.) : « fait pareil pour vestiaire » (l'acceptation de la 5.463 sur Vinted) — « c'est à l'extension d'aller
// appuyer sur accepter, elle doit tout faire ». Après SON toucher dans VRM, le fond ouvre la page de CETTE offre dans l'onglet
// de travail (par l'identité de l'offre : sa conversation `{acheteur}-{produit}`, jamais un titre) ; ce script, dans la page :
//   0. sur demande du fond, rend la conversation d'UNE offre que la page a lue (`vcOffreConv`) — jamais gardée ;
//   1. vérifie par IDENTIFIANTS que la page montre CETTE offre (vc-inject.js l'a vue : `offreetat`), encore à toi, au MÊME prix
//      que celui qu'il a touché, au nom du compte ouvert dans la page (= le compte de l'offre), adresse qui porte l'offre ;
//   2. touche le VRAI bouton de Vestiaire (« Accepter » / « Refuser »), puis sa confirmation si Vestiaire en montre une — des
//      éléments APPRIS de SON geste (jamais devinés) : soit de sa réponse faite à la main sur la page (ses clics juste avant
//      que la page n'envoie la réponse), soit du bandeau de vrm-appris.js (« Touche le bouton … », puis « Oui ») ;
//   3. VÉRIFIE À L'ÉCRAN : la page a reçu de Vestiaire CETTE offre avec TON geste en dernier (`vcoffregestevu`, après le
//      clic), elle n'est plus « à toi », ET le bouton touché n'est plus affiché. Sinon jamais « fait » (« Pas sûr »).
// 5.472 (`vccontreoffre`) : la CONTRE-OFFRE aussi (plus jamais une requête rejouée) — SON prix tapé dans le champ APPRIS de sa
// contre-offre faite à la main (le bouton qui ouvre, le champ, le bouton qui envoie, la confirmation s'il y en a une), relu
// avant l'envoi ; preuve : la page a reçu de Vestiaire CETTE offre avec TA contre-offre À CE PRIX après l'envoi, elle n'est
// plus « à toi », le bouton d'envoi n'est plus affiché. Jamais appris au bandeau (un champ à taper ne se désigne pas d'un clic).
// Clics de l'extension `isTrusted:false` ASSUMÉS (décision du 20 nov.), aucun maquillage. Vérification anti-robot visible ⇒
// arrêt, rien n'est touché. Aucune requête n'est faite ici : c'est la page qui parle à Vestiaire, comme sous son doigt.
// L'ordre ne vient QUE du fond de l'extension, pour le cadre principal. Rien n'est envoyé en base d'ici.
(function () {
  'use strict';
  if (window.__vrmVcOffreUi) return; window.__vrmVcOffreUi = true;
  if (window.top !== window) return;
  const ID_NEGO = /^\d{3,15}$/, ID_CONV = /^\d{3,15}-\d{3,15}$/;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const hasard = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const appris = () => (globalThis.__vrmAppris && typeof globalThis.__vrmAppris.trouver === 'function' ? globalThis.__vrmAppris : null);
  const jeton = () => ((self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2, 10));

  // ── Ce que la page (vc-inject.js, monde MAIN) dit ──
  const attentesEtat = new Map();   // jeton → résoudre
  const gestesVus = [];             // { nego, action, cents, t } — TON geste de vendeur lu dans une réponse de Vestiaire
  let ordreEnCours = false;
  try {
    // 17 déc. (audit extension, constat 3) : les messages de la page n'arrivent plus que par le canal privé de vc.js
    // (`__vrmCanalVc`, monde isolé : la page ne le voit pas) ; un script de la page qui imite `CANCALE_VC` sur `window`
    // n'est plus entendu. Pas de canal ⇒ rien n'est cru.
    const canal = globalThis.__vrmCanalVc;
    if (canal && typeof canal.ecouter === 'function') canal.ecouter((event) => {
      const d = event && event.data;
      if (event.source !== window || !d || d.__tag !== 'CANCALE_VC') return;
      if (d.kind === 'vcoffregestevu') {
        const nego = String(d.nego || ''), action = String(d.action || '');
        if (!ID_NEGO.test(nego) || !/^(accept|decline|offer)$/.test(action)) return;
        const cents = Number.isInteger(d.cents) ? d.cents : null;
        if (action === 'offer' && cents == null) return;   // 5.472 : une contre-offre sans prix lu ne prouve rien
        gestesVus.push({ nego, action, cents, t: Date.now() }); if (gestesVus.length > 30) gestesVus.shift();
        if (!ordreEnCours) (action === 'offer' ? apprendreSaContre(nego, cents) : apprendreDeSonGeste(nego, action)).catch(() => {});
        return;
      }
      if (d.kind === 'vcoffreetat' && typeof d.jeton === 'string') {
        const f = attentesEtat.get(d.jeton);
        if (f) { attentesEtat.delete(d.jeton); f({ nego: String(d.nego || ''), vue: d.vue === true, aToi: d.aToi === true, offreCents: Number.isInteger(d.offreCents) ? d.offreCents : null,
          produit: String(d.produit || ''), conv: ID_CONV.test(String(d.conv || '')) ? String(d.conv) : '', moi: String(d.moi || '') }); }
      }
    });
  } catch (_) {}
  const etatOffre = (nego) => new Promise((res) => {
    const j = jeton();
    const t = setTimeout(() => { if (attentesEtat.delete(j)) res(null); }, 3000);
    attentesEtat.set(j, (r) => { clearTimeout(t); res(r); });
    const c = globalThis.__vrmCanalVc;   // 17 déc. : canal privé, sinon « pas su » tout de suite
    if (!c || typeof c.envoyer !== 'function' || !c.envoyer({ __tag: 'CANCALE_VC_ORDRE', kind: 'offreetat', jeton: j, nego })) { if (attentesEtat.delete(j)) { clearTimeout(t); res(null); } }
  });

  // ── Une vérification VISIBLE de Vestiaire (DataDome / captcha) : rien n'est touché ──
  function verificationVisible() {
    try {
      for (const f of document.querySelectorAll('iframe')) {
        const src = String(f.src || '');
        if (!/captcha-delivery\.com|datadome|hcaptcha|recaptcha|turnstile|challenges\.cloudflare/i.test(src)) continue;
        const r = f.getBoundingClientRect();
        if (r.width >= 120 && r.height >= 60 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth) return true;
      }
    } catch (_) {}
    return false;
  }
  // Une fenêtre de la page (pas de VRM) affichée : Vestiaire demande peut-être une confirmation.
  function dialogueVisible() {
    try {
      for (const el of document.querySelectorAll('[role="dialog"],[aria-modal="true"]')) {
        if (el.closest && el.closest('#vrm-travail, [data-vrm-hote], #vrm-appris, #vrm-action-gel')) continue;
        const r = el.getBoundingClientRect(); if (r.width > 40 && r.height > 40) return true;
      }
    } catch (_) {}
    return false;
  }

  // ── L'adresse d'une offre, apprise de SON geste : où la page met l'identité (`{conv}`, `{nego}`, `{produit}`) ──
  function modeleAdresse(href, ids) {
    let u; try { u = new URL(href); } catch (_) { return null; }
    for (const k of ['conv', 'nego', 'produit']) {
      const v = String((ids && ids[k]) || '');
      if (!v) continue;
      if (u.pathname.includes(v)) { const m = u.pathname.split(v).join('{' + k + '}'); return /^\/[\w/{}.-]{1,120}$/.test(m) && m.split('{' + k + '}').length === 2 && !/\d{3,}/.test(m.replace('{' + k + '}', '')) ? { modele: m } : null; }
      for (const [q, val] of u.searchParams) if (val === v && /^[\w-]{1,20}$/.test(q)) { const p = /^\/[\w/.-]{0,80}$/.test(u.pathname) && !/\d{3,}/.test(u.pathname) ? u.pathname : '/'; return { modele: `${p}?${q}={${k}}` }; }
    }
    return { sansId: true };
  }

  // ── Apprendre de SA réponse faite à la main : ses clics VRAIS dans les 20 s avant que la page ne reçoive son geste ──
  const clics = [];   // { sig, t }
  try {
    document.addEventListener('click', (e) => {
      if (!e.isTrusted || ordreEnCours) return;
      const A = appris(); if (!A) return;
      let el = e.target;
      try { el = (el && el.closest && el.closest('button, [role="button"], a[href]')) || null; } catch (_) { el = null; }
      if (!el) return;
      let sig = null; try { sig = A.signature(el); } catch (_) { sig = null; }
      if (!sig) return;
      clics.push({ sig, t: Date.now() }); if (clics.length > 6) clics.shift();
    }, true);
  } catch (_) {}
  const saisies = [];   // { el, sig, t, valeur } — 5.472 : ses frappes VRAIES dans un champ (la contre-offre)
  try {
    document.addEventListener('input', (e) => {
      if (!e.isTrusted || ordreEnCours) return;
      const A = appris(); if (!A) return;
      const el = e.target;
      if (!el || !/^(INPUT|TEXTAREA)$/.test(String(el.tagName || ''))) return;
      let sig = null; try { sig = A.signature(el); } catch (_) { sig = null; }
      if (!sig) return;
      const der = saisies[saisies.length - 1];
      if (der && der.el === el) { der.t = Date.now(); der.valeur = String(el.value || ''); return; }
      saisies.push({ el, sig, t: Date.now(), valeur: String(el.value || '') }); if (saisies.length > 4) saisies.shift();
    }, true);
  } catch (_) {}
  const centsTexte = (t) => { const x = String(t == null ? '' : t).replace(/[\s\u00a0€]/g, '').replace(',', '.'); return /^\d{1,6}(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : null; };
  // SA contre-offre à la main : le champ où il a tapé CE prix (≤ 30 s), le clic qui l'a ouvert (avant), le clic qui l'a envoyée
  // (après), la confirmation de Vestiaire (un 2e clic, dans une fenêtre). Sans champ ni envoi lisibles : rien n'est appris.
  async function apprendreSaContre(nego, cents) {
    const t = Date.now();
    const s0 = saisies.filter((x) => t - x.t <= 30000 && centsTexte(x.valeur) === cents).pop();
    if (!s0) return;
    const avant = clics.filter((c) => c.t <= s0.t && t - c.t <= 30000).pop() || null;
    const apres = clics.filter((c) => c.t > s0.t && t - c.t <= 30000);
    if (!apres.length) return;
    const envoyer = apres[0].sig;
    const confirmation = apres.length > 1 && apres[1].sig.dialogue === true && envoyer.dialogue !== true ? apres[1].sig : null;
    const et = await etatOffre(nego);
    const adresse = modeleAdresse(location.href, { conv: et && et.conv, nego, produit: et && et.produit });
    clics.length = 0; saisies.length = 0;
    if (!vivant()) return;
    try { chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcOffreUiAppris', geste: 'contre', bouton: avant ? avant.sig : null, champ: s0.sig, envoyer, confirmation, adresse }, () => { void chrome.runtime.lastError; }); } catch (_) {}
  }
  async function apprendreDeSonGeste(nego, action) {
    const t = Date.now();
    const recents = clics.filter((c) => t - c.t <= 20000).slice(-2);
    if (!recents.length) return;
    const geste = action === 'accept' ? 'accepter' : 'refuser';
    // Deux clics, le second dans une fenêtre de la page (et pas le premier) : le bouton, puis la confirmation de Vestiaire.
    const deux = recents.length === 2 && recents[1].sig.dialogue === true && recents[0].sig.dialogue !== true;
    const bouton = deux ? recents[0].sig : recents[recents.length - 1].sig;
    const confirmation = deux ? recents[1].sig : null;
    const et = await etatOffre(nego);
    const adresse = modeleAdresse(location.href, { conv: et && et.conv, nego, produit: et && et.produit });
    clics.length = 0;
    if (!vivant()) return;
    try { chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcOffreUiAppris', geste, bouton, confirmation, adresse }, () => { void chrome.runtime.lastError; }); } catch (_) {}
  }

  // ── L'ordre du fond ──
  const visibleSig = (sig) => { const A = appris(); if (!A || !sig) return { el: null, ambigu: false }; try { return A.trouver(sig); } catch (_) { return { el: null, ambigu: false }; } };
  async function attendreElement(sig, ms) {
    const fin = Date.now() + ms;
    for (;;) { const t = visibleSig(sig); if (t.el || t.ambigu) return t; if (Date.now() > fin) return t; await attendre(250); }
  }
  // La page a-t-elle reçu de Vestiaire CETTE offre avec CE geste APRÈS le clic ?
  const gesteVuDepuis = (nego, action, t0, cents) => gestesVus.some((g) => g.nego === nego && g.action === action && g.t >= t0 && (cents == null || g.cents === cents));
  async function preuve(nego, action, bouton, t0, ms, cents) {
    const fin = Date.now() + ms;
    for (;;) {
      if (gesteVuDepuis(nego, action, t0, cents)) {
        // Le geste est lu ; l'écran doit le montrer : plus « à toi », le bouton touché parti.
        for (let i = 0; i < 12; i++) {
          const et = await etatOffre(nego);
          const b = visibleSig(bouton);
          if (et && et.vue && !et.aToi && !b.el) return { vu: true };
          await attendre(400);
        }
        return { vu: false, lu: true };
      }
      if (Date.now() > fin) return { vu: false, lu: false };
      await attendre(300);
    }
  }
  // Taper SON prix dans le champ appris (le setter natif, puis input / change : ce que la page écoute), puis le RELIRE.
  function poserValeur(el, texte) {
    try { el.focus(); } catch (_) {}
    try { const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, texte); } catch (_) { try { el.value = texte; } catch (_) {} }
    try { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
  }
  async function contrer(msg, nego, et) {
    const cents = msg.prixCents;
    if (et.offreCents != null && cents <= et.offreCents) return { ok: true, statut: 0, erreur: 'invalide' };
    if (!msg.champ || !msg.envoyer) return { ok: true, statut: 0, erreur: 'pas-appris' };
    // L'ouverture (si sa contre-offre à la main en avait une), puis le champ : UN seul, visible.
    if (msg.bouton) {
      const b = await attendreElement(msg.bouton, 8000);
      if (!b.el) return { ok: true, statut: 0, erreur: b.ambigu ? 'bouton-ambigu' : 'bouton-introuvable' };
      if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
      await attendre(hasard(500, 1400));
      try { b.el.scrollIntoView({ block: 'center' }); } catch (_) {}
      b.el.click();
    }
    const c = await attendreElement(msg.champ, 8000);
    if (!c.el) return { ok: true, statut: 0, erreur: c.ambigu ? 'champ-ambigu' : 'champ-introuvable' };
    const texte = cents % 100 ? (cents / 100).toFixed(2).replace('.', ',') : String(cents / 100);
    await attendre(hasard(300, 900));
    poserValeur(c.el, texte);
    await attendre(hasard(300, 800));
    if (centsTexte(c.el.value) !== cents) return { ok: true, statut: 0, erreur: 'saisie-differente' };
    // Juste avant l'envoi : CETTE offre est encore à toi, au même prix (rien n'a bougé pendant la saisie).
    const et2 = await etatOffre(nego);
    if (!et2 || !et2.vue || !et2.aToi) return { ok: true, statut: 0, erreur: 'plus-a-toi' };
    if (Number.isInteger(msg.offreCents) && et2.offreCents !== msg.offreCents) return { ok: true, statut: 0, erreur: 'offre-changee', offreCents: et2.offreCents };
    const e = await attendreElement(msg.envoyer, 6000);
    if (!e.el) return { ok: true, statut: 0, erreur: e.ambigu ? 'bouton-ambigu' : 'bouton-introuvable' };
    if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
    await attendre(hasard(400, 1200));
    try { e.el.scrollIntoView({ block: 'center' }); } catch (_) {}
    const t0 = Date.now();
    e.el.click();
    if (msg.confirmation) {
      const k = await attendreElement(msg.confirmation, 6000);
      if (k.ambigu) return { ok: true, statut: 0, parti: true, erreur: 'confirmation-ambigue' };
      if (k.el && !gesteVuDepuis(nego, 'offer', t0, cents)) { await attendre(hasard(400, 1000)); k.el.click(); }
    }
    const p = await preuve(nego, 'offer', msg.envoyer, t0, msg.confirmation ? 15000 : 8000, cents);
    if (p.vu) return { ok: true, statut: 200, confirme: true, parti: true };
    if (verificationVisible()) return { ok: true, statut: 0, parti: true, erreur: 'verification', defi: true };
    return { ok: true, statut: 0, parti: true, confirme: false, erreur: 'pas-vu' };
  }
  async function executer(msg) {
    const nego = String(msg.nego || ''), geste = String(msg.geste || '');
    if (!ID_NEGO.test(nego) || !/^(accepter|refuser|contre)$/.test(geste)) return { ok: true, statut: 0, erreur: 'invalide' };
    if (geste === 'contre' && !(Number.isInteger(msg.prixCents) && msg.prixCents >= 100 && msg.prixCents < 10000000)) return { ok: true, statut: 0, erreur: 'invalide' };
    if (!/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return { ok: true, statut: 0, erreur: 'pas-vestiaire' };
    if (!appris()) return { ok: true, statut: 0, erreur: 'script' };
    if (ordreEnCours) return { ok: true, statut: 0, erreur: 'en-cours' };
    ordreEnCours = true;
    try {
      if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
      const action = geste === 'accepter' ? 'accept' : 'decline';
      // 1. CETTE offre, par identifiants, telle que la page l'a lue (attendue jusqu'à 15 s : la page se charge).
      let et = null;
      for (let i = 0; i < 30; i++) { et = await etatOffre(nego); if (et && et.vue) break; await attendre(500); }
      if (!et) return { ok: true, statut: 0, erreur: 'page-muette' };
      if (!et.vue) return { ok: true, statut: 0, erreur: 'offre-non-vue' };
      if (msg.compte && !et.moi) return { ok: true, statut: 0, erreur: 'compte-pas-su' };
      if (msg.compte && String(msg.compte) !== et.moi) return { ok: true, statut: 0, erreur: 'autre-compte' };
      if (!et.aToi) return { ok: true, statut: 0, erreur: 'plus-a-toi' };
      if (Number.isInteger(msg.offreCents) && et.offreCents !== msg.offreCents) return { ok: true, statut: 0, erreur: 'offre-changee', offreCents: et.offreCents };
      // L'adresse de la page porte l'identité de CETTE offre (sa conversation, elle-même ou son article).
      const href = String(location.href);
      if (!((et.conv && href.includes(et.conv)) || href.includes(nego))) return { ok: true, statut: 0, erreur: 'pas-ouverte' };
      if (msg.verifier === true) return { ok: true, statut: 0, erreur: '', pret: true };
      if (geste === 'contre') return await contrer(msg, nego, et);   // 5.472 : la contre-offre, par SON champ appris
      // 2. Le bouton APPRIS, unique et visible (sinon rien n'est touché).
      if (!msg.bouton) return { ok: true, statut: 0, erreur: 'pas-appris' };
      const b = await attendreElement(msg.bouton, 8000);
      if (!b.el) return { ok: true, statut: 0, erreur: b.ambigu ? 'bouton-ambigu' : 'bouton-introuvable' };
      if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
      await attendre(hasard(500, 1400));
      try { b.el.scrollIntoView({ block: 'center' }); } catch (_) {}
      const t0 = Date.now();
      b.el.click();
      // 3. La confirmation de Vestiaire, si elle est apprise et qu'elle s'affiche.
      if (msg.confirmation) {
        const c = await attendreElement(msg.confirmation, 6000);
        if (c.ambigu) return { ok: true, statut: 0, parti: true, erreur: 'confirmation-ambigue' };
        if (c.el && !gesteVuDepuis(nego, action, t0)) { await attendre(hasard(400, 1000)); c.el.click(); }
      }
      // 4. La PREUVE à l'écran.
      const p = await preuve(nego, action, msg.bouton, t0, msg.confirmation ? 15000 : 6000);
      if (p.vu) return { ok: true, statut: 200, confirme: true, parti: true };
      if (verificationVisible()) return { ok: true, statut: 0, parti: true, erreur: 'verification', defi: true };
      // Rien lu, et une fenêtre de Vestiaire est ouverte : une confirmation que VRM ne connaît pas encore.
      if (!p.lu && !msg.confirmation && dialogueVisible()) return { ok: true, statut: 0, parti: true, erreur: 'confirmation-inconnue' };
      return { ok: true, statut: 0, parti: true, confirme: false, erreur: 'pas-vu' };
    } finally { ordreEnCours = false; }
  }
  // La confirmation apprise à l'instant (bandeau) : la toucher, puis la preuve.
  async function confirmer(msg) {
    const nego = String(msg.nego || ''), geste = String(msg.geste || '');
    if (!ID_NEGO.test(nego) || !/^(accepter|refuser)$/.test(geste) || !msg.confirmation) return { ok: true, statut: 0, parti: true, erreur: 'invalide' };
    if (ordreEnCours) return { ok: true, statut: 0, parti: true, erreur: 'en-cours' };
    ordreEnCours = true;
    try {
      const action = geste === 'accepter' ? 'accept' : 'decline';
      const t0 = Date.now() - 1000;
      const c = await attendreElement(msg.confirmation, 4000);
      if (!c.el) return { ok: true, statut: 0, parti: true, erreur: c.ambigu ? 'confirmation-ambigue' : 'confirmation-introuvable' };
      c.el.click();
      const p = await preuve(nego, action, msg.bouton, t0, 15000);
      if (p.vu) return { ok: true, statut: 200, confirme: true, parti: true };
      return { ok: true, statut: 0, parti: true, confirme: false, erreur: verificationVisible() ? 'verification' : 'pas-vu', defi: verificationVisible() };
    } finally { ordreEnCours = false; }
  }
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || !sender || sender.id !== chrome.runtime.id) return;
      // La conversation d'UNE offre que cette page a lue (le fond ouvre ensuite l'offre par elle) — rien d'autre.
      if (msg.action === 'vcOffreConv') {
        const nego = String(msg.nego || '');
        if (!ID_NEGO.test(nego)) { sendResponse({ ok: false }); return; }
        etatOffre(nego).then((et) => sendResponse(et && et.vue ? { ok: true, conv: et.conv, produit: et.produit, moi: et.moi } : { ok: false }), () => sendResponse({ ok: false }));
        return true;
      }
      if (msg.action !== 'vcOffreUI' && msg.action !== 'vcOffreUIConfirmer') return;
      if (!sender || sender.id !== chrome.runtime.id) return;
      (msg.action === 'vcOffreUI' ? executer(msg) : confirmer(msg)).then(sendResponse, () => sendResponse({ ok: true, statut: 0, parti: true, erreur: 'interrompu' }));
      return true;
    });
  } catch (_) {}
  try { window.__vrmVcOffreUiTest = { executer, confirmer, modeleAdresse, apprendreDeSonGeste, apprendreSaContre, gestesVus, clics, saisies }; } catch (_) {}
})();
