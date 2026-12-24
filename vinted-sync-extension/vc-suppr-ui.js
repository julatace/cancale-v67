// vc-suppr-ui.js — monde isolé de vestiairecollective.com : SUPPRIMER UNE ANNONCE PAR LA PAGE (5.539.0, `vcsupprime`).
//
// Aucune recette n'existait. Le geste s'APPREND de SA suppression faite à la main, une fois, dans ce Chrome :
//   · vc-inject.js (monde MAIN) voit la page recevoir de Vestiaire une réponse 2xx qui retire UN produit (`vcsupprimevu`) ;
//   · ce script a retenu ses VRAIS clics (`isTrusted`) des 20 s d'avant : le bouton, puis — s'il est dans une fenêtre de la
//     page — la confirmation de Vestiaire ; et l'adresse de la page, où elle met le produit (`{produit}`) ;
//   · il les rend au fond (`vcSupprUiAppris`) — signatures d'éléments seulement (vrm-appris.js : jamais un titre, un prix,
//     un identifiant). Une page dont l'adresse ne porte pas le produit n'apprend rien (VRM ne pourrait pas vérifier qu'il
//     touche la BONNE annonce) : le fond le dit.
// Sur SON toucher dans VRM (jamais seul), le fond ouvre la page de CETTE annonce dans l'onglet de travail ; ici :
//   1. vérification anti-robot visible ⇒ arrêt, rien n'est touché ;
//   2. le compte ouvert dans la page (`moietat`) = le compte de l'annonce ; l'adresse porte CE produit ;
//   3. le bouton appris, UNIQUE et visible (deux ⇒ rien), touché ; la confirmation apprise, si elle s'affiche ;
//   4. PREUVE : la page a reçu de Vestiaire la suppression de CE produit APRÈS le clic. Sinon jamais « fait ».
// Clics de l'extension `isTrusted:false` ASSUMÉS (20 nov.), aucun maquillage. Aucune requête n'est faite ici : c'est la
// page qui parle à Vestiaire, comme sous son doigt. L'ordre ne vient QUE du fond, pour le cadre principal. Rien en base d'ici.
(function () {
  'use strict';
  if (window.__vrmVcSupprUi) return; window.__vrmVcSupprUi = true;
  if (window.top !== window) return;
  const ID_PRODUIT = /^\d{3,15}$/;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const hasard = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const appris = () => (globalThis.__vrmAppris && typeof globalThis.__vrmAppris.trouver === 'function' ? globalThis.__vrmAppris : null);
  const jeton = () => ((self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2, 10));

  const supprVues = [];          // { produit, t } — une suppression lue dans une réponse de Vestiaire
  const attentesMoi = new Map(); // jeton → résoudre
  let ordreEnCours = false;
  try {
    // 17 déc. (audit extension, constat 3) : les messages de la page n'arrivent plus que par le canal privé de vc.js
    // (`__vrmCanalVc`, monde isolé : la page ne le voit pas) ; un script de la page qui imite `CANCALE_VC` sur `window`
    // n'est plus entendu. Pas de canal ⇒ rien n'est cru.
    const canal = globalThis.__vrmCanalVc;
    if (canal && typeof canal.ecouter === 'function') canal.ecouter((event) => {
      const d = event && event.data;
      if (event.source !== window || !d || d.__tag !== 'CANCALE_VC') return;
      if (d.kind === 'vcsupprimevu') {
        const produit = String(d.produit || '');
        if (!ID_PRODUIT.test(produit)) return;
        supprVues.push({ produit, t: Date.now() }); if (supprVues.length > 20) supprVues.shift();
        if (!ordreEnCours) apprendreDeSonGeste(produit);
        return;
      }
      if (d.kind === 'vcmoietat' && typeof d.jeton === 'string') {
        const f = attentesMoi.get(d.jeton);
        if (f) { attentesMoi.delete(d.jeton); f(String(d.moi || '')); }
      }
    });
  } catch (_) {}
  const moi = () => new Promise((res) => {
    const j = jeton();
    const t = setTimeout(() => { if (attentesMoi.delete(j)) res(null); }, 3000);
    attentesMoi.set(j, (m) => { clearTimeout(t); res(m); });
    const c = globalThis.__vrmCanalVc;   // 17 déc. : canal privé, sinon « pas su » tout de suite
    if (!c || typeof c.envoyer !== 'function' || !c.envoyer({ __tag: 'CANCALE_VC_ORDRE', kind: 'moietat', jeton: j })) { if (attentesMoi.delete(j)) { clearTimeout(t); res(null); } }
  });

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
  function dialogueVisible() {
    try {
      for (const el of document.querySelectorAll('[role="dialog"],[aria-modal="true"]')) {
        if (el.closest && el.closest('#vrm-travail, [data-vrm-hote], #vrm-appris, #vrm-action-gel')) continue;
        const r = el.getBoundingClientRect(); if (r.width > 40 && r.height > 40) return true;
      }
    } catch (_) {}
    return false;
  }
  // L'adresse de la page où il a supprimé, le produit remplacé par `{produit}` (chemin, sinon un paramètre). Aucun autre
  // nombre de 3 chiffres ou plus n'y reste (un autre identifiant). Sinon `null` : rien n'est appris.
  function modeleAdresse(href, produit) {
    let u; try { u = new URL(href); } catch (_) { return null; }
    if (!ID_PRODUIT.test(String(produit || ''))) return null;
    if (u.pathname.includes(produit)) {
      const m = u.pathname.split(produit).join('{produit}');
      return /^\/[\w/{}.-]{1,120}$/.test(m) && m.split('{produit}').length === 2 && !/\d{3,}/.test(m.replace('{produit}', '')) ? { modele: m, hote: u.hostname } : null;
    }
    for (const [q, val] of u.searchParams) {
      if (val === produit && /^[\w-]{1,20}$/.test(q)) {
        if (!/^\/[\w/.-]{0,80}$/.test(u.pathname) || /\d{3,}/.test(u.pathname)) return null;
        return { modele: `${u.pathname}?${q}={produit}`, hote: u.hostname };
      }
    }
    return null;
  }

  // ── Apprendre de SA suppression à la main ──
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
      clics.push({ sig, t: Date.now(), href: String(location.href) }); if (clics.length > 6) clics.shift();
    }, true);
  } catch (_) {}
  function apprendreDeSonGeste(produit) {
    const t = Date.now();
    const recents = clics.filter((c) => t - c.t <= 20000).slice(-2);
    if (!recents.length) return false;
    // Deux clics, le second dans une fenêtre de la page (et pas le premier) : le bouton, puis la confirmation de Vestiaire.
    const deux = recents.length === 2 && recents[1].sig.dialogue === true && recents[0].sig.dialogue !== true;
    const premier = deux ? recents[0] : recents[recents.length - 1];
    const bouton = premier.sig;
    const confirmation = deux ? recents[1].sig : null;
    // L'adresse de la page AU MOMENT du clic (la page a pu partir ailleurs après la suppression).
    const adresse = modeleAdresse(premier.href, produit);
    clics.length = 0;
    if (!vivant()) return false;
    try { chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcSupprUiAppris', bouton, confirmation, adresse }, () => { void chrome.runtime.lastError; }); } catch (_) {}
    return true;
  }

  // ── L'ordre du fond ──
  const visibleSig = (sig) => { const A = appris(); if (!A || !sig) return { el: null, ambigu: false }; try { return A.trouver(sig); } catch (_) { return { el: null, ambigu: false }; } };
  async function attendreElement(sig, ms) {
    const fin = Date.now() + ms;
    for (;;) { const t = visibleSig(sig); if (t.el || t.ambigu) return t; if (Date.now() > fin) return t; await attendre(250); }
  }
  const vueDepuis = (produit, t0) => supprVues.some((s) => s.produit === produit && s.t >= t0);
  async function preuve(produit, t0, ms) {
    const fin = Date.now() + ms;
    for (;;) { if (vueDepuis(produit, t0)) return true; if (Date.now() > fin) return false; await attendre(300); }
  }
  async function executer(msg) {
    const produit = String(msg.produit || '');
    if (!ID_PRODUIT.test(produit)) return { ok: true, statut: 0, erreur: 'invalide' };
    if (!/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return { ok: true, statut: 0, erreur: 'pas-vestiaire' };
    if (!appris()) return { ok: true, statut: 0, erreur: 'script' };
    if (!msg.bouton) return { ok: true, statut: 0, erreur: 'pas-appris' };
    if (ordreEnCours) return { ok: true, statut: 0, erreur: 'en-cours' };
    ordreEnCours = true;
    try {
      if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
      // 1. La page de CETTE annonce, au nom du compte de l'annonce.
      if (!String(location.href).includes(produit)) return { ok: true, statut: 0, erreur: 'pas-ouverte' };
      let m = null;
      for (let i = 0; i < 20; i++) { m = await moi(); if (m) break; await attendre(500); }
      if (m === null) return { ok: true, statut: 0, erreur: 'page-muette' };
      if (msg.compte && !m) return { ok: true, statut: 0, erreur: 'compte-pas-su' };
      if (msg.compte && String(msg.compte) !== m) return { ok: true, statut: 0, erreur: 'autre-compte' };
      // 2. Le bouton APPRIS, unique et visible (sinon rien n'est touché).
      const b = await attendreElement(msg.bouton, 8000);
      if (!b.el) return { ok: true, statut: 0, erreur: b.ambigu ? 'bouton-ambigu' : 'bouton-introuvable' };
      if (verificationVisible()) return { ok: true, statut: 0, erreur: 'verification', defi: true };
      await attendre(hasard(500, 1400));
      try { b.el.scrollIntoView({ block: 'center' }); } catch (_) {}
      const t0 = Date.now();
      b.el.click();
      // 3. La confirmation de Vestiaire, si elle est apprise et qu'elle s'affiche (jamais touchée deux fois).
      if (msg.confirmation) {
        const c = await attendreElement(msg.confirmation, 6000);
        if (c.ambigu) return { ok: true, statut: 0, parti: true, erreur: 'confirmation-ambigue' };
        if (c.el && !vueDepuis(produit, t0)) { await attendre(hasard(400, 1000)); c.el.click(); }
      }
      // 4. La PREUVE : Vestiaire a répondu à la page qu'il retire CE produit.
      if (await preuve(produit, t0, msg.confirmation ? 15000 : 8000)) return { ok: true, statut: 200, confirme: true, parti: true };
      if (verificationVisible()) return { ok: true, statut: 0, parti: true, erreur: 'verification', defi: true };
      if (!msg.confirmation && dialogueVisible()) return { ok: true, statut: 0, parti: true, erreur: 'confirmation-inconnue' };
      return { ok: true, statut: 0, parti: true, confirme: false, erreur: 'pas-vu' };
    } finally { ordreEnCours = false; }
  }
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || msg.from !== 'vrm-fond' || msg.action !== 'vcSupprUI' || !sender || sender.id !== chrome.runtime.id) return;
      executer(msg).then(sendResponse, () => sendResponse({ ok: true, statut: 0, parti: true, erreur: 'interrompu' }));
      return true;
    });
  } catch (_) {}
  try { window.__vrmVcSupprUiTest = { executer, modeleAdresse, apprendreDeSonGeste, supprVues, clics }; } catch (_) {}
})();
