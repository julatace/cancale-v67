// content.js — tourne dans le monde "isole" de l'extension sur la page vinted.fr.
// Role : (1) injecter inject.js dans le MAIN world pour observer les requetes ;
//        (2) relayer les messages d'inject.js vers le service worker (background)
//            qui, lui, ecrit dans Supabase.
// content.js ne fait AUCUN appel a Vinted.
(function () {
  'use strict';
  // 5.407 (Julien : « l'affichage qui bloque de l'extension disparaît 1 s ») : la page rechargée
  // PENDANT une action de VRM (écran plein de vrm-action.js) ne redevient pas utilisable le temps
  // que l'écran revienne — un voile bloquant est posé ICI, avant le premier dessin (document_start),
  // si l'écran plein était là il y a moins de 3 min (`vrm_action_gel`, posé par vrm-action.js) ;
  // vrm-action.js le retire dès qu'il a pris la place (ou si l'action est finie), 8 s au plus.
  // 5.579 (`panneaulibre`) : posé SOUS le panneau VRM (2147483646) — seul Vinted est voilé.
  try {
    const g = Number(String(sessionStorage.getItem('vrm_action_gel') || '').split('|')[0]);
    if (g && Date.now() - g < 180000 && !document.getElementById('vrm-action-gel')) {
      const st = document.createElement('style');
      st.id = 'vrm-action-gel';
      st.textContent = 'html{overflow:hidden!important}html::after{content:"";position:fixed;inset:0;z-index:2147483645;background:rgb(8 20 38/.6);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}';
      const poser = () => (document.head || document.documentElement).appendChild(st);
      if (document.documentElement) poser();
      else new MutationObserver((m, o) => { if (document.documentElement) { o.disconnect(); poser(); } }).observe(document, { childList: true });
      setTimeout(() => { try { st.remove(); } catch (_) {} }, 8000);
    }
  } catch (_) {}
  // 31 déc. (Julien : « ça s'éteint et ça se rallume directement ») <voile-continu-regle> : l'onglet de travail rechargé montrait Vinted nu
  // jusqu'à la fin du chargement (le voile n'est reposé que là), puis se recouvrait. Le MÊME voile est posé ici avant le premier dessin
  // (les textes laissés par le vrai voile, `vrm_travail_gel`, jamais du HTML), avec un « Tout arrêter » qui marche tout de suite ; le vrai
  // prend sa place dans la même image. Une vérification affichée, un arrêt, ou 4 s après
  // le chargement sans relève (15 s au plus) ⇒ il s'en va.
  try {
    let g = null; try { g = JSON.parse(sessionStorage.getItem('vrm_travail_gel') || 'null'); } catch (_) { g = null; }
    if (window.top === window && g && Date.now() - Number(g.at) < 600000 && Date.now() >= Number(g.at) && !document.getElementById('vrm-travail')) {
      const mot = (x, d) => (typeof x === 'string' && x ? x.slice(0, 200) : d);
      const h = document.createElement('div'); h.id = 'vrm-travail-gel'; h.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483645;display:block;';
      const o = h.attachShadow({ mode: 'open' }), el = (n, css, t) => { const e = document.createElement(n); e.style.cssText = css; if (t) e.textContent = t; return e; };
      const F = '-apple-system,system-ui,sans-serif', fond = el('div', 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:rgb(12 16 22/.72);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font:400 15px/1.4 ' + F + ';color:#fff;user-select:none');
      const haut = Number(g.h) > 60 && Number(g.h) < 900 ? 'min-height:' + Number(g.h) + 'px;' : '';
      const b = el('div', haut + 'box-sizing:border-box;max-width:480px;width:100%;background:#16181d;border-radius:18px;padding:22px 20px;box-shadow:0 20px 60px rgb(0 0 0/.45);text-align:center;display:flex;flex-direction:column;align-items:center');
      const bt = el('button', 'all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:10px;padding:0 20px;border-radius:12px;background:#fff;color:#111;font:600 15px/1 ' + F + ';cursor:pointer', mot(g.arreter, 'Tout arrêter'));
      bt.type = 'button'; bt.setAttribute('data-arreter', '');
      const serie = [];
      if (Array.isArray(g.s) && g.s.length === 3) {   // la série, telle qu'elle était à l'instant (les mêmes mesures que le vrai voile, background.js)
        const bs = el('div', 'box-sizing:border-box;width:100%;padding:12px 14px;margin:0 0 12px;border-radius:12px;background:rgb(255 255 255/.06);text-align:left'), et = el('div', 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:10px 0 8px');
        for (let i = 0; i < 4; i++) { const k = Array.isArray(g.e) ? g.e[i] : ''; et.append(el('i', 'height:4px;border-radius:2px;background:' + (k === 'fait' ? '#7CCBD0' : k === 'cours' ? '#fff' : 'rgb(255 255 255/.16)'))); }
        bs.append(el('p', 'margin:0;color:#fff;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', mot(g.s[0], '')), et, el('p', 'margin:0;color:#c9ced6', mot(g.s[1], '')), el('p', 'margin:2px 0 0;color:#c9ced6;font-variant-numeric:tabular-nums', mot(g.s[2], '')));
        serie.push(bs); h.setAttribute('data-serie-vue', '');   // la pastille se tait (vrm-action.js)
      }
      b.append(el('h1', 'width:100%;margin:0 0 8px;font:700 19px/1.3 ' + F, mot(g.titre, '')), ...serie, el('p', 'width:100%;margin:0 0 8px;color:#c9ced6', mot(g.note, '')), bt); fond.append(b); o.append(fond);
      const partir = () => { try { h.remove(); } catch (_) {} clearInterval(tour); }, ne = performance.now(); let bas = 0, fini = false, la = 0;
      bt.addEventListener('pointerdown', (e) => { bas = e.isTrusted && e.timeStamp - ne >= 250 ? e.timeStamp : 0; });
      bt.addEventListener('click', (e) => {
        e.stopPropagation(); if (fini || !e.isTrusted || !bas) return; fini = true; bt.textContent = mot(g.cours, 'Arrêt en cours…');
        try { sessionStorage.removeItem('vrm_travail_gel'); } catch (_) {}
        try { chrome.storage.local.set({ vrmToutArrete: { on: true, at: Date.now() } }, () => { void (chrome.runtime && chrome.runtime.lastError); chrome.runtime.sendMessage({ from: 'vrm-action', action: 'arreter', delibere: true }, () => { void (chrome.runtime && chrome.runtime.lastError); }); }); } catch (_) {}
        setTimeout(partir, 1500);
      });
      const poser = () => { document.documentElement.appendChild(h); const x = document.getElementById('vrm-action-gel'); if (x) x.remove(); };   // un seul voile : jamais celui de l'écran d'action par-dessus
      if (document.documentElement) poser(); else new MutationObserver((m, ob) => { if (document.documentElement) { ob.disconnect(); poser(); } }).observe(document, { childList: true });
      const VERIF = 'iframe[src*="captcha-delivery"], iframe[src*="datadome"], #datadome-captcha, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"]';
      const tour = setInterval(() => { let v = null; try { v = document.querySelector(VERIF); } catch (_) {} if (document.readyState === 'complete' && !la) la = performance.now(); if (v || performance.now() - ne > 15000 || (la && performance.now() - la > 4000)) partir(); }, 200);
    }
  } catch (_) {}
  const TAG = 'CANCALE_VINTED';
  // 5.361 (revue, 110-115 — famille « minuteries et écouteurs orphelins ») :
  // une minuterie permanente de la page s'ARRÊTE quand l'extension a été mise à
  // jour ou retirée (`chrome.runtime.id` disparu) — sinon elle tournait pour
  // rien jusqu'à la fermeture de l'onglet, à côté de la nouvelle copie.
  const extVivante = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const minuterieVivante = (fn, ms) => { const id = setInterval(() => { if (!extVivante()) { clearInterval(id); return; } try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} }, ms); return id; };


  // ⚠️⚠️ 5.356 (revue de robustesse, critique 4) — LE CANAL PRIVÉ. inject.js
  // (monde MAIN, document_start, AVANT tout script de la page) crée un
  // `MessageChannel` et nous remet son second port UNE fois. On ne croit que CE
  // port, le premier reçu (même fenêtre, même origine) : un script de la page
  // qui imite `{__tag:'CANCALE_VINTED', …}` sur `window` n'est plus relayé, et un
  // second « canal » proposé ensuite est ignoré. Pas de canal = rien ne part.
  // (La pause 429/403 n'est plus transmise à la page : la page ne moissonne plus.)
  let canal = null;
  const recus = [];
  const surCanal = (fn) => { recus.push(fn); };
  window.addEventListener('message', (event) => {
    try {
      if (canal || event.source !== window || event.origin !== location.origin) return;
      const d = event.data;
      if (!d || d.__tag !== 'CANCALE_VINTED_CANAL' || !event.ports || !event.ports[0]) return;
      canal = event.ports[0];
      canal.onmessage = (e) => { const m = e && e.data; if (!m || typeof m !== 'object' || Array.isArray(m)) return; for (const f of recus) { try { f(m); } catch (_) {} } };
      obsVersPage();   // 5.440.3 : « Observer Vinted » déjà allumé quand la page arrive
      try { cfgVersPage(); } catch (_) {}   // 5.613 : où apprendre la liste des commandes
    } catch (_) {}
  }, false);
  const canalSur = () => { try { return !globalThis.__vrmOrionCompat || globalThis.__vrmCanalInline === true; } catch (_) { return false; } };
  const versPage = (m) => { if (!canal) return false; try { canal.postMessage(m); return true; } catch (_) { return false; } };

  // ── « OBSERVER VINTED (10 MIN) » (24 nov., 5.440.3) ───────────────────────────────────────────────────────────────
  // L'état est posé par le FOND seul (`vrmObservation`, sur son geste : carte du logo ou VRM) ; on ne fait que dire à
  // la page jusqu'à quand regarder (`fin`), par le canal privé. Une page ne peut pas l'allumer (elle n'a pas le canal).
  let obsEtat = null;
  function obsVersPage() {
    const o = obsEtat;
    const fin = o && o.actif === true && Number(o.fin) > Date.now() ? Number(o.fin) : 0;
    versPage({ __tag: 'CANCALE_VINTED_OBS', fin });
  }
  try {
    chrome.storage.local.get('vrmObservation', (x) => { void (chrome.runtime && chrome.runtime.lastError); obsEtat = (x && x.vrmObservation) || null; obsVersPage(); });
    chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch && ch.vrmObservation) { obsEtat = ch.vrmObservation.newValue || null; obsVersPage(); } });
  } catch (_) {}

  // ── 5.613 (`configdistante`) : OÙ APPRENDRE la liste des commandes, posé par le FOND seul (`vrmConfigPage`, issu d'une
  // configuration SIGNÉE et validée) ; remis à la page par le canal privé (une page ne peut ni le lire ni le poser).
  let cfgPage = null;
  function cfgVersPage() { versPage({ __tag: 'CANCALE_VINTED_CONFIG', commandes: cfgPage && Array.isArray(cfgPage.commandes) ? cfgPage.commandes.slice(0, 6) : [] }); }
  try {
    chrome.storage.local.get('vrmConfigPage', (x) => { void (chrome.runtime && chrome.runtime.lastError); cfgPage = (x && x.vrmConfigPage) || null; cfgVersPage(); });
    chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch && ch.vrmConfigPage) { cfgPage = ch.vrmConfigPage.newValue || null; cfgVersPage(); } });
  } catch (_) {}

  // Injecte inject.js dans le MAIN world (via un <script> pointant sur la
  // ressource web-accessible de l'extension), en secours du script MAIN posé
  // directement par le manifeste à document_start. Sa garde évite le doublon.
  try {
    const s = document.createElement('script');
    s.src = chrome.runtime.getURL('inject.js');
    s.charset = 'utf-8';   // 30 déc. : sinon lu dans l'encodage de la page (inject.js cassé)
    s.onload = function () { this.remove(); };
    (document.head || document.documentElement).appendChild(s);
  } catch (_) {}

  // Relaie les messages d'inject.js (csrf + donnees moissonnees) au background.
  // ⚠️⚠️ IL RELAYAIT UNE LISTE DE CHAMPS FIXE, ET JETAIT LE RESTE EN SILENCE.
  // Mesuré le 19 septembre : `inject.js` envoyait bien `reponses` (les codes de
  // réponse HTTP, la mesure qui devait dire si la requête d'export part et se
  // fait refuser) — et ce relais ne recopiait que `paths`. La donnée mourait
  // ici, entre deux fichiers qui avaient tous les deux raison.
  // C'est le défaut de `storeLbcRecon` (qui rangeait clé par clé et perdait
  // `etapes`), exactement, une couche plus tôt. *Un raccord qui énumère ne
  // transporte que ce qu'on a pensé à écrire.*
  // ⇒ On recopie TOUT ce que la page envoie, sauf son étiquette. `from` et
  //   `domain` restent posés par NOUS : la page ne doit pas pouvoir les dicter.
  // 17 déc. (audit extension, constat 1) : ce que le canal porte est VALIDÉ — seules les sortes qu'inject.js
  // sait envoyer passent (liste fermée, jamais un `kind` inconnu ni un objet sans sorte), une taille bornée.
  const SORTES_PAGE = new Set(['hoteApi', 'brouillon', 'brouillonPublie', 'catalogueVinted', 'couleursVinted', 'csrf', 'fiche', 'formeCommandes',
    'grilleTailles', 'harvest', 'observation', 'publication', 'seen_urls', 'suivi', 'suppression', 'vacances', 'writereq',
    'favoriNatifClic', 'injectReady', 'receipt', 'label',
    // (24 déc., reprise de #2172 dans 5.800.0) les sortes qu'inject.js envoie depuis le 17 déc. : la forme d'une lecture (5.7xx), les marques
    // que la page a reçues (catalogue de « Vendre », 20 déc.) — absentes de la liste, elles seraient perdues sans bruit.
    'formeLecture', 'marquesVinted',
    'suggestionVinted']);   // 2 janv. : ce que Vinted propose d'après les photos
  surCanal((d) => {
    if (!d || d.__tag !== TAG || typeof d.kind !== 'string' || !SORTES_PAGE.has(d.kind)) return;
    if (d.kind === 'injectReady') { obsVersPage(); try { cfgVersPage(); } catch (_) {} return; }
    try {
      const m = {};
      for (const k of Object.keys(d)) {
        if (k === '__tag' || k === 'from' || k === 'domain' || k === 'canal') continue;
        m[k] = d[k];
      }
      m.from = 'cancale-content';
      m.domain = location.host;
      // 5.361 : le canal est-il SÛR ? Oui quand inject.js a été posé avant toute
      // page (manifeste, monde MAIN — Chrome, Edge, Firefox ; ou en ligne à
      // document_start sur Orion, constaté par orion-main.js). Sur Orion par la
      // balise `<script src>` : « douteux » — le fond n'en tire alors aucune
      // preuve ni aucun état (voir `PAGE_SORTES_PREUVE`). Posé ICI, jamais par la page.
      m.canal = canalSur() ? 'sur' : 'douteux';
      // 19 déc. (banc extension-simulee, G) : la forme sans rappel rend une PROMESSE — un fond tué (MV3) ou un canal fermé
      //   la rejetait HORS du try (« Uncaught (in promise) … message channel closed ») sur la page vinted.fr. Le rappel la boit.
      chrome.runtime.sendMessage(m, () => { void (chrome.runtime && chrome.runtime.lastError); });
    } catch (_) { /* le service worker peut etre endormi, on ignore */ }
  });

  // ── NAVIGATEUR SANS API `cookies` / SANS MONDE MAIN (20 octobre, Orion) ──
  // (1) Les cookies de session : le fond demande s'il en a besoin (`veux`) —
  //     sur Chrome il répond non et RIEN d'autre ne part. Sinon on lui donne
  //     les trois cookies que la page voit, à l'ouverture puis à chaque
  //     changement (toutes les 10 s tant que la page est visible, et au retour
  //     au premier plan : iOS suspend tout en arrière-plan).
  // (2) Le relais de la page : une requête GET demandée par le fond part
  //     d'inject.js (monde MAIN) et sa réponse revient ici.
  const NOMS = ['access_token_web', 'refresh_token_web', 'anon_id'];
  const lireCookies = () => {
    const c = {};
    try {
      for (const part of String(document.cookie || '').split(';')) {
        const i = part.indexOf('='); if (i < 0) continue;
        const k = part.slice(0, i).trim();
        if (NOMS.includes(k)) { try { c[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch (_) { c[k] = part.slice(i + 1).trim(); } }
      }
    } catch (_) {}
    return c;
  };
  let dernierEnvoi = null;
  const envoyerCookies = () => {
    try {
      const c = lireCookies(); const sig = JSON.stringify(c);
      if (sig === dernierEnvoi) return;
      chrome.runtime.sendMessage({ from: 'vrm-cookies', domain: location.hostname, c }, (r) => {
        void (chrome.runtime && chrome.runtime.lastError);
        if (r && r.ok) dernierEnvoi = sig;
      });
    } catch (_) {}
  };
  try {
    chrome.runtime.sendMessage({ from: 'vrm-cookies', action: 'veux' }, (r) => {
      void (chrome.runtime && chrome.runtime.lastError);
      if (!r || !r.veux) return;
      envoyerCookies();
      minuterieVivante(() => { if (document.visibilityState !== 'hidden') envoyerCookies(); }, 10000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { dernierEnvoi = null; envoyerCookies(); } });
    });
  } catch (_) {}

  // 5.785 (`botsreperes`, Julien : « tous les bots doivent être tracés et détectés ») : une page d'ARTICLE ou de
  // TRANSACTION ouverte DEPUIS un autre domaine — seul l'HÔTE de la page d'origine sort (jamais son adresse complète),
  // avec le n° de l'article ouvert (compté dans l'extension seulement, jamais rangé ailleurs). Le fond décide (botsReferent).
  try {
    const ref = String(document.referrer || '');
    const ch = String(location.pathname || '');
    const sorte = /\/items\/\d{4,20}/.test(ch) ? 'article' : /\/(?:transactions?|inbox|checkout)(?:\/|$)/.test(ch) ? 'transaction' : '';
    if (ref && sorte && /^https?:\/\//i.test(ref)) {
      const h = new URL(ref).hostname.toLowerCase();
      if (h && !/(^|\.)vinted\.[a-z.]+$/.test(h)) chrome.runtime.sendMessage({ from: 'vrm-bots', action: 'referent', hote: h, sorte, item: sorte === 'article' ? ((ch.match(/\/items\/(\d{4,20})/) || [])[1] || '') : '' }, () => { void (chrome.runtime && chrome.runtime.lastError); });
    }
  } catch (_) {}

  // 5.294 : l'onglet Vinted redevient visible ⇒ le fond décide s'il relit
  // (`retourSurVinted` : plus de 3 min depuis la dernière lecture complète, au
  // plus une fois par 3 min, tous les garde-fous). 1,5 s d'attente : sur Orion,
  // les cookies que la page renvoie au même moment arrivent d'abord.
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !/(^|\.)vinted\.[a-z.]+$/i.test(location.hostname)) return;
      setTimeout(() => {
        try { if (document.visibilityState === 'visible') chrome.runtime.sendMessage({ from: 'vrm-retour', action: 'vintedVisible' }, () => { void (chrome.runtime && chrome.runtime.lastError); }); } catch (_) {}
      }, 1500);
    });
  } catch (_) {}


  // 5.366 (sécurité des comptes) : « n'agir que si tu es là ». Un VRAI geste de sa part
  // (isTrusted : souris, doigt, clavier, molette) dans cet onglet est signalé au fond, au
  // plus une fois par 30 s. Rien d'autre ne sort : ni la touche, ni l'endroit, ni la page.
  // (31 déc., cotisations 2027) Sa page « Cotisations sociales (Urssaf) » : son texte part au fond, qui n'en garde que les blocs par mois (taux,
  // chiffre d'affaires, cotisations). Seulement si un TITRE de la page le dit, page visible, une fois par texte ; aucun clic, aucune requête.
  try {
    let vuCot = '';
    minuterieVivante(() => {
      if (document.visibilityState !== 'visible' || /^\/(?:items|catalog|inbox|member)\b/.test(location.pathname)) return;
      if (![...document.querySelectorAll('h1,h2,h3,[role="heading"]')].slice(0, 40).some((h) => /urssaf|cotisations sociales|social (?:security )?contributions|(?:contribuciones|cotizaciones) sociales|contributi (?:sociali|previdenziali)|sozial(?:versicherungs)?beitr/i.test(h.textContent || ''))) return;
      const t = String((document.querySelector('main') || document.body).innerText || '').slice(0, 6000);
      if (!/%|\btaux\b|\brate\b|tasa|tipo|aliquota|satz/i.test(t) || t === vuCot) return;
      vuCot = t; chrome.runtime.sendMessage({ from: 'vrm-cotisations', texte: t }, () => { void (chrome.runtime && chrome.runtime.lastError); });
    }, 4000);
  } catch (_) {}
  try {
    let vuPresence = 0;
    const presence = (e) => {
      if (!e || e.isTrusted !== true || document.visibilityState !== 'visible') return;
      const t = Date.now(); if (t - vuPresence < 30000) return; vuPresence = t;
      try { chrome.runtime.sendMessage({ from: 'vrm-presence', action: 'la' }, () => { void (chrome.runtime && chrome.runtime.lastError); }); } catch (_) {}
    };
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, presence, { capture: true, passive: true });
  } catch (_) {}

  const enAttente = new Map();
  surCanal((d) => {
    if (!d || d.__tag !== 'CANCALE_VINTED_REP') return;
    const f = enAttente.get(String(d.id || ''));
    if (f) { enAttente.delete(String(d.id)); f(d); }
  });
  // 5.361 (hautes 23-24) : le numéro de CET onglet (demandé au fond) — la boîte
  // aux lettres ne répond qu'aux demandes adressées à lui. Délai dépassé ⇒
  // `{ delai: true }` (le fond ne rejoue jamais une requête peut-être partie).
  let monOnglet = null;
  try { chrome.runtime.sendMessage({ from: 'vrm-onglet', action: 'quiSuisJe' }, (r) => { void (chrome.runtime && chrome.runtime.lastError); if (r && r.ok && r.tab != null) monOnglet = r.tab; }); } catch (_) {}
  const demanderPage = (req) => new Promise((res) => {
    const id = String((req && req.id) || '');
    if (!id || !/(^|\.)vinted\.[a-z.]+$/i.test(location.hostname)) { res(null); return; }
    const t = setTimeout(() => { enAttente.delete(id); res({ id, tab: monOnglet, delai: true }); }, 20000);
    enAttente.set(id, (d) => { clearTimeout(t); res({ id, tab: monOnglet, status: d.status, ok: d.ok, json: d.json, origine: d.origine }); });
    if (!versPage({ __tag: 'CANCALE_VINTED_REQ', id, p: req.p, h: req.h })) { enAttente.delete(id); clearTimeout(t); res(null); }
  });
  let annoncerCopie = null;
  try {
    chrome.runtime.onMessage.addListener((m, sender, sendResponse) => {
      // 5.371 : « Réparer » demande si le canal privé de la page est là, et s'il est sûr.
      // 5.648 : et si la page se VOIT (iOS gèle l'onglet passé derrière : le relais n'y répondrait pas).
      if (m && m.vrm === 'canalEtat') { let visible = true; try { visible = document.visibilityState !== 'hidden'; } catch (_) {} try { sendResponse({ canal: !!canal, douteux: !canalSur(), visible }); } catch (_) {} return false; }
      if (m && m.vrm === 'copieAnnonce') { let a = false; try { a = !!(annoncerCopie && annoncerCopie()); } catch (_) {} try { sendResponse({ annonce: a }); } catch (_) {} return false; }
      if(m?.vrm==='parcours')return traiterCommandeParcours(m,sender,sendResponse);
      if(m?.vrm==='favoriPage')return traiterFavoriPage(m,sender,sendResponse);
      if (!m || m.vrm !== 'fetchPage') return false;
      demanderPage(m).then(sendResponse, () => sendResponse(null));
      return true;
    });
  } catch (_) {}

  // Tab-addressed navigation only. Do not broadcast a click through storage.
  const attentesFavoris=new Map();
  surCanal(m=>{
    if(m?.__tag!=='CANCALE_VINTED_FAVORI_REP')return;
    const f=attentesFavoris.get(m.id);if(f){attentesFavoris.delete(m.id);f(m);}
  });
  function natifFavoriSur(v){
   const n=x=>typeof x==='string'&&/^[1-9]\d{0,19}$/.test(x)?x:'';
   if(!v||!n(v.itemId)||!n(v.receiverId)||typeof v.chemin!=='string'||v.chemin.length>120||!/^\/[a-z0-9_\/-]*$/.test(v.chemin))return null;
   return {chemin:v.chemin,itemId:v.itemId,receiverId:v.receiverId};
  }
  function inspectionFavoriSure(v){
 const r={};for(const k of ['liensFavoris','memeArticle','exacts','visibles','natifsMemeArticle','natifs','natifsVisibles'])if(Number.isSafeInteger(v?.[k])&&v[k]>=0&&v[k]<=10000)r[k]=v[k];return r;
}
  function traiterFavoriPage(m,sender,sendResponse){
    if(m?.vrm!=='favoriPage'||window.top!==window)return false;
    if(sender?.id&&sender.id!==chrome.runtime.id)return false;
    if(!/^f[a-f0-9]{32}$/.test(String(m.id||''))||!['sonder','ouvrir','cloche_sonder','cloche_ouvrir'].includes(m.action))return false;
    try{const u=new URL(m.cible);if(u.origin!==location.origin||u.protocol!=='https:'||!/^\/items\/[1-9]\d{0,19}\/[a-z_-]{1,40}\/new\/?$/.test(u.pathname)||! /^(?:www\.)?vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(u.hostname)||u.href.length>2000||u.username||u.password)return false;}catch{return false;}
    if(attentesFavoris.has(m.id)||attentesFavoris.size)return false;
    const timer=setTimeout(()=>{attentesFavoris.delete(m.id);sendResponse(null);},3000);
    attentesFavoris.set(m.id,r=>{
      clearTimeout(timer);if(r.origine!==location.origin)return sendResponse(null);
      const v=r.resultat;
      if(m.action.startsWith('cloche_')){if(!v||!['disponible','deja_ouverte','activee','absente','ambigue','indisponible','origine'].includes(v.etat))return sendResponse(null);sendResponse({id:m.id,origine:location.origin,resultat:{etat:v.etat}});}
      else {if(!v||typeof v.trouve!=='boolean')return sendResponse(null);const nat=v.trouve&&v.natif?natifFavoriSur(v.natif):null;if(v.trouve&&v.natif&&!nat)return sendResponse(null);sendResponse({id:m.id,origine:location.origin,resultat:{trouve:v.trouve,...(nat?{natif:nat}:{}),...(v.inspection?{inspection:inspectionFavoriSure(v.inspection)}:{})}});}
    });
    if(!versPage({__tag:'CANCALE_VINTED_FAVORI_REQ',id:m.id,action:m.action,cible:m.cible})){clearTimeout(timer);attentesFavoris.delete(m.id);sendResponse(null);}
    return true;
  }
  // La boîte aux lettres (navigateur sans `tabs.sendMessage`) : une demande
  // posée par le fond dans `chrome.storage.local`, prise par UN onglet Vinted.
  try {
    chrome.storage.onChanged.addListener((ch, zone) => {
      try {
        if (zone !== 'local' || !ch || !ch.vrmPageReq) return;
        const req = ch.vrmPageReq.newValue;
        if (!req || req.vrm !== 'fetchPage' || Date.now() - Number(req.at || 0) > 20000) return;
        // 5.361 : seul l'onglet VISÉ répond (numéro connu et égal) — jamais « un
        // onglet Vinted visible quelconque » (autre domaine, autre compte, doublon).
        if (monOnglet == null || req.tab !== monOnglet) return;
        demanderPage(req).then((o) => { if (o) chrome.storage.local.set({ vrmPageRep: o }); });
      } catch (_) {}
    });
  } catch (_) {}
  // Passive, opt-in recorder in the isolated world. No input/key listeners,
  // request interception, page text, raw URL or network payload is collected.
  let parcoursActif=null,parcoursTimer=null,parcoursObs=null,parcoursPage='';
  const parcoursRoute=v=>{try{
   const u=new URL(v,location.href);if(u.origin!==location.origin)return null;
   const p=u.pathname;
   if(/^\/api\/v\d+\/notifications\/?$/.test(p))return 'api_notifications';
   if(/^\/api\/v\d+\/conversations(?:\/|$)/.test(p))return 'api_conversations';
   if(p.startsWith('/api/'))return null;
   if(/^\/items\/[1-9]\d*\/[a-z_-]+\/new\/?$/.test(p))return 'creation_conversation';
   if(/^\/inbox\/[1-9]\d*\/?$/.test(p))return 'conversation';
   if(/notification/.test(p))return 'notifications';
   if(/^\/items\//.test(p))return 'article';
   if(/^\/member\//.test(p))return 'profil';
   return 'autre';
  }catch{return null;}};
  const parcoursSend=m=>{try{chrome.runtime.sendMessage({from:'vrm-parcours',...m},r=>{void chrome.runtime.lastError;if(r?.actif===false)arreterParcoursPage();});}catch{arreterParcoursPage();}};
  function arreterParcoursPage(){parcoursActif=null;clearInterval(parcoursTimer);parcoursTimer=null;parcoursObs?.disconnect();parcoursObs=null;document.removeEventListener('click',clicParcours,true);document.getElementById('vrm-parcours-local')?.remove();}
  function releverParcours(e){if(!parcoursActif)return;if(Date.now()>parcoursActif.fin){arreterParcoursPage();return;}parcoursSend({action:'evenement',nonce:parcoursActif.nonce,evenement:e});}
  function clicParcours(e){
   if(!e.isTrusted||!parcoursActif)return;
   const t=e.target?.closest?.('a,button,[role="button"],[role="link"]')||e.target;
   if(!(t instanceof Element)||t.closest('#vrm-parcours-local'))return;
   const tags=['button','a','span','div','svg','path','img','li','article'];
   const a=t.closest('a[href]'),url=a?new URL(a.href,location.href):null;
   const nom=String(t.getAttribute('aria-label')||t.getAttribute('title')||'').toLowerCase();
   const attributs=['aria-label','aria-labelledby','title','href','data-testid','role'].filter(k=>t.hasAttribute(k));
   const params=url?[...url.searchParams.keys()].map(k=>['user_id','opposite_user_id','item_id','notification_id','receiver_id','transaction_id'].includes(k)?k:'autre'):[];
   const dis=getComputedStyle(t).display;
   releverParcours({type:'clic',balise:tags.includes(t.localName)?t.localName:'autre',role:['button','link','listitem'].includes(t.getAttribute('role'))?t.getAttribute('role'):'autre',nom:/^notifications?\b/.test(nom)?'notifications':/favori/.test(nom)?'favori':'autre',affichage:['contents','block','inline','inline-block','flex','grid','none'].includes(dis)?dis:'autre',attributs,route:url?parcoursRoute(url.href)||'autre':'autre',parametres:params,ancres:Math.min(10000,t.querySelectorAll('a[href]').length),exacts:a?Math.min(10000,[...document.querySelectorAll('a[href]')].filter(x=>x.href===a.href).length):0});
  }
  function demarrerParcoursPage(c){
   if(window.top!==window||!/^https:\/\/(?:www\.)?vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(location.origin)||typeof c.nonce!=='string'||!/^[a-f0-9-]{36}$/.test(c.nonce)||!Number.isFinite(c.fin)||c.fin<=Date.now()||c.fin>Date.now()+181000)return false;
   arreterParcoursPage();parcoursActif={nonce:c.nonce,fin:c.fin};parcoursPage=location.href;
   document.addEventListener('click',clicParcours,true);
   releverParcours({type:'page',route:parcoursRoute(location.href)||'autre'});
   parcoursTimer=setInterval(()=>{if(!parcoursActif)return;if(Date.now()>parcoursActif.fin){arreterParcoursPage();return;}if(location.href!==parcoursPage){parcoursPage=location.href;releverParcours({type:'page',route:parcoursRoute(location.href)||'autre'});}},400);
   try{parcoursObs=new PerformanceObserver(l=>{for(const r of l.getEntries()){if(!['fetch','xmlhttprequest'].includes(r.initiatorType))continue;const route=parcoursRoute(r.name);if(['api_notifications','api_conversations'].includes(route))releverParcours({type:'requete',route});}});parcoursObs.observe({type:'resource',buffered:false});}catch{}
   const afficher=()=>{if(!parcoursActif||document.getElementById('vrm-parcours-local'))return;const box=document.createElement('aside');box.id='vrm-parcours-local';box.style.cssText='position:fixed;bottom:12px;left:12px;z-index:2147483647;background:#17171A;color:#F5F5F7;padding:14px 16px;border-radius:22px;font:14px system-ui;max-width:280px';const txt=document.createElement('span');const lg=(()=>{try{return String((chrome.i18n&&chrome.i18n.getUILanguage&&chrome.i18n.getUILanguage())||navigator.language||'fr').slice(0,2).toLowerCase();}catch(_){return 'fr';}})();const M29={en:['VRM · Local path recording ','Stop'],es:['VRM · Grabación local del recorrido ','Detener'],it:['VRM · Registrazione locale del percorso ','Ferma'],de:['VRM · Lokale Wegaufzeichnung ','Stoppen']}[lg]||['VRM · Parcours local en cours ','Arrêter'];/* 29 déc. (revue) : dans la langue du navigateur */txt.textContent=M29[0];const stop=document.createElement('button');stop.textContent=M29[1];stop.type='button';stop.style.cssText='margin-left:8px;padding:8px';stop.onclick=()=>{const nonce=parcoursActif?.nonce;arreterParcoursPage();parcoursSend({action:'stop',nonce});};box.append(txt,stop);document.body?.append(box);};
   if(document.body)afficher();else document.addEventListener('DOMContentLoaded',afficher,{once:true});
   return true;
  }
  function traiterCommandeParcours(m,sender,reply){
   if(sender?.id!==chrome.runtime.id||window.top!==window)return false;
   if(m.action==='stop'){arreterParcoursPage();reply({ok:true});return true;}
   if(m.action==='start'){reply({ok:demarrerParcoursPage(m)});return true;}
   return false;
  }
  // Resume only the tab explicitly selected by the user, after a full navigation.
  try{chrome.runtime.sendMessage({from:'vrm-parcours',action:'etat'},r=>{void chrome.runtime.lastError;if(r?.actif===true)demarrerParcoursPage(r);});}catch{}

  // ── 5.775 (23 déc., `copieseule`) — DEUX EXTENSIONS VRM DANS LE MÊME NAVIGATEUR (le zip ET la boutique) ───────────
  // Chaque copie s'annonce sur la page (son identifiant, son origine, sa version — rien d'autre, aucune donnée) et note
  // celles qu'elle voit ; le fond décide laquelle agit (`copieGagne`, la même règle des deux côtés). Aucune requête.
  // Le « moi » dit aussi au fond que le script de contenu TOURNE dans cet onglet (`navcompat` : un bloqueur qui l'empêche se voit).
  try {
    if (window.top === window) {
      const COPIE = 'VRM_COPIE';
      let moi = null, dites = 0;
      annoncerCopie = () => { if (!moi) return false; dites = Math.min(dites, 5); annoncer(); return true; };   // (27 déc.) le fond demande si l'autre copie est encore là
      const annoncer = () => { if (!moi || dites > 6) return; dites++; try { window.postMessage({ __tag: COPIE, id: moi.id, origine: moi.origine, version: moi.version }, location.origin); } catch (_) {} };
      window.addEventListener('message', (ev) => {
        try {
          if (ev.source !== window || ev.origin !== location.origin) return;
          const d = ev.data; if (!d || d.__tag !== COPIE || !extVivante()) return;
          if (!/^[a-p]{32}$/.test(String(d.id || '')) || d.id === chrome.runtime.id) return;
          chrome.runtime.sendMessage({ from: 'vrm-copie', action: 'vue', id: String(d.id), origine: d.origine === 'boutique' ? 'boutique' : 'main', version: String(d.version || '').slice(0, 20) }, () => { void chrome.runtime.lastError; });
          if (!d.reponse && moi) { try { window.postMessage({ __tag: COPIE, id: moi.id, origine: moi.origine, version: moi.version, reponse: true }, location.origin); } catch (_) {} }
        } catch (_) {}
      }, false);
      chrome.runtime.sendMessage({ from: 'vrm-copie', action: 'moi' }, (r) => { void chrome.runtime.lastError; if (r && r.ok && r.id) { moi = { id: r.id, origine: r.origine, version: r.version }; annoncer(); } });
      minuterieVivante(annoncer, 5 * 60000);
    }
  } catch (_) {}
})();
