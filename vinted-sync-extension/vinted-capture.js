// vinted-capture.js — CE QUI RESTE SUR VINTED : LIRE LA PAGE, ET LE NUMÉRO VRM (20 oct.).
//
// Julien, 2 octobre : « l'extension est simplement là pour capter ; tout doit
// être centralisé dans VRM ». Le panneau VRM (bouton orange, 14 onglets, fenêtre
// récapitulative, bulle de connexion) est RETIRÉ ; la petite carte en bas à
// droite (vrm-badge.js) le remplace.
//
// Ce fichier garde la seule chose que le panneau faisait et que rien d'autre ne
// fait : lire, sur la page d'une annonce, ce que l'API ne renvoie pas — sa date
// de mise en ligne, sa description et ses photos en grand format. C'est la
// SEULE source de `vinted_listing_dates` (l'ancienneté, « qui dort ») et la
// source des descriptions et photos reprises sur Leboncoin.
// Zéro requête vers Vinted : on lit ce qui est déjà affiché.

(() => {
  if (window.__vrmCaptureLoaded) return;
  window.__vrmCaptureLoaded = true;
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  // 29 déc. (revue ext-panneau) : hors français, les textes posés sur le formulaire de Vinted dans la langue du navigateur
  //   (VRM_UI.T, clés `vc29_*`) ; en français, le texte d'origine tel quel.
  const UI7 = globalThis.VRM_UI, FR7 = !UI7 || typeof UI7.langue !== 'function' || UI7.langue() === 'fr';
  const TC = (k, fr, v) => (FR7 ? fr : UI7.T(k, v));
  // 5.361 (revue, 110-115 — famille « minuteries et écouteurs orphelins ») :
  // une minuterie permanente de la page s'ARRÊTE quand l'extension a été mise à
  // jour ou retirée (`chrome.runtime.id` disparu) — sinon elle tournait pour
  // rien jusqu'à la fermeture de l'onglet, à côté de la nouvelle copie.
  const extVivante = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const minuterieVivante = (fn, ms) => { const id = setInterval(() => { if (!extVivante()) { clearInterval(id); return; } try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} }, ms); return id; };


  // Id de l'annonce affichée si on est sur une page article (/items/123456-titre).
  const currentItemId = () => {
    const m = /\/items\/(\d+)/.exec(location.pathname);
    return m ? m[1] : null;
  };

  // ── DATE DE MISE EN LIGNE (« Ajouté il y a … », bas de l'annonce) ──────────
  // Vinted affiche l'ancienneté sur la page de l'annonce, mais ne la renvoie pas
  // dans les données du dressing. Comme ce script tourne DÉJÀ sur la page, on
  // lit simplement ce qui est affiché — zéro requête supplémentaire — et on le
  // mémorise. Au fil de ta navigation, on constitue la vraie ancienneté de
  // chaque annonce, ce qui rend le « qui dort » enfin fiable.
  const REL = [
    [/(\d+)\s*(?:minute|min)/i, 60e3],
    [/(\d+)\s*(?:heure|h)\b/i, 3600e3],
    [/(\d+)\s*jour/i, 86400e3],
    [/(\d+)\s*semaine/i, 7 * 86400e3],
    [/(\d+)\s*mois/i, 30 * 86400e3],
    [/(\d+)\s*an/i, 365 * 86400e3],
  ];
  function parseFrRelative(txt) {
    const s = String(txt || '');
    if (/à l'instant|maintenant/i.test(s)) return Date.now();
    for (const [re, ms] of REL) {
      const m = re.exec(s);
      if (m) return Date.now() - Number(m[1]) * ms;
    }
    return null;
  }
  // Cherche la date sur la page : d'abord un <time datetime>, sinon le texte
  // « Ajouté il y a … ». Best-effort et défensif : si Vinted change sa page, on
  // renvoie simplement null (le panneau affiche alors juste sans l'ancienneté).
  function readListingDateFromPage() {
    try {
      for (const t of document.querySelectorAll('time[datetime]')) {
        const v = Date.parse(t.getAttribute('datetime'));
        if (!isNaN(v)) return { ts: v, text: (t.textContent || '').trim() };
      }
      const nodes = document.querySelectorAll('div,span,p,li');
      for (const n of nodes) {
        const txt = (n.textContent || '').trim();
        if (txt.length > 80) continue;
        if (!/ajout[ée]/i.test(txt)) continue;
        const ts = parseFrRelative(txt);
        if (ts) return { ts, text: txt };
      }
    } catch (_) { /* page inattendue */ }
    return null;
  }
  // ── DESCRIPTION + PHOTOS HD ────────────────────────────────────────────────
  // Vinted ne renvoie plus le détail d'une annonce par son API quand on la
  // consulte (la page est rendue côté serveur). On lit donc la DESCRIPTION et
  // les PHOTOS directement sur la page que tu regardes — zéro requête en plus.
  // À quoi ça sert : (1) tes annonces Leboncoin reprennent ta vraie description
  // au lieu d'un texte générique ; (2) tu gardes une copie de tes photos et de
  // tes textes, donc tu ne les perds jamais et tu n'as pas à tout refaire.
  // Textes que Vinted met dans `og:description` quand la vraie description
  // n'est pas (encore) dans la page. Ce n'est jamais l'annonce du vendeur.
  const PUB_VINTED = /une communaut[ée].{0,60}marques|pour chaque achat effectu|thousands of brands|politique de rembours/i;
  function readListingDetailFromPage() {
    const out = { description: '', photos: [] };
    try {
      // Description : plusieurs pistes, de la plus fiable à la plus générale.
      const sel = [
        '[itemprop="description"]',
        '[data-testid*="description"] span',
        '[data-testid*="description"]',
        'meta[property="og:description"]',
      ];
      for (const s of sel) {
        const el = document.querySelector(s);
        if (!el) continue;
        const v = (el.tagName === 'META' ? el.getAttribute('content') : el.textContent) || '';
        const t = v.trim();
        // ⚠️ `og:description` retombe sur le TEXTE MARKETING DE VINTED quand le
        // bloc description n'est pas encore rendu (« Une communauté, des
        // milliers de marques… », « Pour chaque achat effectué… »). Enregistré
        // tel quel, ce texte remplaçait la vraie annonce dans Republier : on
        // aurait recollé la pub de Vinted à la place de la description de
        // Julien. Mesuré : 5 fiches sur 20 étaient dans ce cas.
        if (t.length > 15 && !PUB_VINTED.test(t)) { out.description = t.slice(0, 3000); break; }
      }
      // Photos : les images Vinted en grand format présentes sur la page.
      // ⚠️ MESURÉ le 19 sept. : 0 annonce > 6 photos captées, alors que ses
      //    annonces en ont plus. CAUSE : le carrousel Vinted charge ses images
      //    au fur et à mesure — les slides pas encore affichées n'ont pas de
      //    `src`, seulement un `srcset`/`data-src`. Lire seulement `img[src]`
      //    n'en voyait donc que ~5-6. On lit AUSSI `srcset`, `data-src`,
      //    `data-srcset` et les <source>. Filtré au MÊME domaine + grand format :
      //    ça ne peut ajouter qu'une VRAIE photo Vinted, jamais autre chose.
      const seen = new Set(); // par IDENTITÉ de photo, pas par URL
      // ⚠️ Deux URL de la MÊME photo ne diffèrent que par le format (/f800/,
      //    /f1200/, /tc/) et la query `?s=…`. On les ramène à une clé stable
      //    pour ne pas envoyer DEUX FOIS la même image à des tailles
      //    différentes (Leboncoin recevrait un doublon).
      const cle = (u) => String(u).replace(/\?.*$/, '').replace(/\/(f\d+|tc)\//, '/');
      const ajoute = (u) => {
        if (!u || !/vinted\.net/.test(u)) return;
        // On ne garde que les grands formats (les vignettes 70x100 ne servent à rien).
        if (!/\/(f800|f1200|tc)\//.test(u)) return;
        const k = cle(u);
        if (seen.has(k)) return;
        seen.add(k);
        if (out.photos.length < 20) out.photos.push(u);
      };
      // un `srcset` est « url1 1x, url2 2x » : on prend chaque URL.
      const urlsDe = (v) => String(v || '').split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
      const og = document.querySelector('meta[property="og:image"]');
      if (og) ajoute(og.getAttribute('content')); // la photo principale d'abord
      for (const img of document.querySelectorAll('img')) {
        ajoute(img.getAttribute('src'));
        for (const u of urlsDe(img.getAttribute('srcset'))) ajoute(u);
        for (const u of urlsDe(img.getAttribute('data-srcset'))) ajoute(u);
        ajoute(img.getAttribute('data-src'));
      }
      for (const s of document.querySelectorAll('source')) {
        for (const u of urlsDe(s.getAttribute('srcset'))) ajoute(u);
      }
    } catch (_) { /* page inattendue */ }
    return (out.description || out.photos.length) ? out : null;
  }

  // Mémorise ce qu'on a lu sur la page (date + description + photos), une fois
  // par annonce et par visite.
  const savedDates = new Set();
  const savedDetails = new Set();
  const envoyer = (msg) => {
    if (!vivant()) return;
    try { chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vcapture' }, msg), () => { void chrome.runtime.lastError; }); } catch (_) {}
  };
  function captureDate(id) {
    if (!id) return;
    if (!savedDates.has(id)) {
      const d = readListingDateFromPage();
      if (d) { savedDates.add(id); envoyer({ action: 'saveDate', id, ts: d.ts, text: d.text }); }
    }
    if (!savedDetails.has(id)) {
      const det = readListingDetailFromPage();
      if (det) { savedDetails.add(id); envoyer({ action: 'saveDetail', id, detail: det }); }
    }
  }

  // Navigation interne Vinted (SPA) : à chaque nouvelle annonce, on relit la
  // page — qui se remplit progressivement, d'où deux essais de plus.
  let lastPath = location.pathname;
  const onPage = () => {
    const id = currentItemId();
    if (id) { captureDate(id); setTimeout(() => captureDate(id), 1500); setTimeout(() => captureDate(id), 4000); }
  };
  minuterieVivante(() => {
    if (!vivant()) return;
    if (location.pathname !== lastPath) { lastPath = location.pathname; onPage(); }
  }, 800);
  onPage(); // si on arrive directement sur une annonce

  // ── LE NUMÉRO VRM SUR VINTED (20 octobre, 5.201) ─────────────────────────
  // Julien : « quand on publie sur Vinted je veux que le numéro soit écrit à
  // côté du bouton Publier ; après, sur Vinted, qu'il y ait le numéro dessus ;
  // pareil dans les ventes ». Un numéro ne s'affiche que s'il est CONNU par
  // identité (annonce, transaction, conversation) — jamais deviné d'un titre.
  // Sur la page de dépôt, le numéro est RÉSERVÉ par le fond avant d'être montré.
  // Rien ne clique, rien n'envoie à Vinted : on pose une étiquette dans la page.
  const NUM_ATTR = 'data-vrm-num';
  const STYLE_PILULE = 'display:inline-flex;align-items:center;gap:4px;font:700 11.5px/1 -apple-system,system-ui,sans-serif;'
    // 5.406 : l'étiquette N° en KRAFT de VRM (vrm-ui.js, `.vu-n` — mêmes couleurs : 12,6:1),
    // posée sur la photo de Vinted : opaque, lisible sur une photo claire comme sombre.
    + 'color:#2A2116;background:#E9DCC4;border:0;border-radius:3px;padding:4px 9px 3px 9px;white-space:nowrap;letter-spacing:.01em;font-variant-numeric:tabular-nums;'
    + 'clip-path:polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,0 100%);box-shadow:inset 0 0 0 .5px rgba(42,33,22,.22),0 1px 3px rgba(0,0,0,.25);flex:none;width:auto;max-width:max-content;box-sizing:border-box;';
  // (28 oct.) Sur une carte de Vinted, le lien RECOUVRE la photo (sans image
  // dedans) et sa mise en page étirait l'étiquette sur toute la largeur, en bas
  // de la photo. On la pose toujours en petite pastille, en haut à gauche, sans
  // que le style du site puisse la déformer (!important), et sans gêner le clic.
  // (28 oct., « sur Vinted il n'y a plus les numéros ») Posée DANS le lien, la
  // pastille passait SOUS la photo (la photo est une sœur du lien, peinte
  // au-dessus) : invisible. On l'épingle sur la CARTE (le plus proche parent qui
  // contient la photo), au-dessus de tout, sans gêner le clic.
  // La carte : le lien lui-même s'il contient la photo ; sinon le plus proche
  // parent qui contient une photo et AUCUN lien vers une autre annonce (jamais la
  // grille entière).
  const idLien = (x) => { const m = /\/(items|inbox|transactions)\/(\d{4,15})/.exec(x.getAttribute('href') || ''); return m ? m[1] + m[2] : ''; };
  const carteDe = (a) => {
    if (a.querySelector('img')) return a;
    const moi = idLien(a);
    let el = a.parentElement;
    for (let i = 0; el && i < 5; i++, el = el.parentElement) {
      if ([...el.querySelectorAll('a[href]')].some((x) => { const k = idLien(x); return k && k !== moi; })) break;
      if (el.querySelector('img') && el.getBoundingClientRect().height > 80) return el;
    }
    return a;
  };
  const epingler = (e, a) => {
    const c = carteDe(a);
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
    const P = { position: 'absolute', top: '8px', left: '8px', right: 'auto', bottom: 'auto', width: 'auto', height: 'auto', 'max-width': 'calc(100% - 16px)', margin: '0', 'align-self': 'flex-start', 'z-index': '20', 'pointer-events': 'none', transform: 'none', visibility: 'visible', opacity: '1' };
    for (const k in P) e.style.setProperty(k, P[k], 'important');
    return c;
  };
  // 29 déc. (v18-extnum) : un N° que VRM vient de donner SEUL (`vrmNumNeufs`, posé par le fond) est FRAPPÉ une fois sur la page
  //    (vrm-ui.js `VRM_FRAPPE`, « page:<N°> » dans `vrmNumFrappes`) ; un rechargement ne rejoue rien. Les autres N° : la pastille d'avant.
  const frappeSurPage = (e, texte) => {
    const F = globalThis.VRM_FRAPPE, n = String(/N°\s*([A-Za-z]{0,3}\d{1,7})/.exec(String(texte || '')) ? /N°\s*([A-Za-z]{0,3}\d{1,7})/.exec(texte)[1] : '').toUpperCase();
    if (!F || !n || !vivant()) return;
    e.setAttribute('data-n', n);
    if (!document.getElementById('vrm-frappe-css')) { const st = document.createElement('style'); st.id = 'vrm-frappe-css'; st.textContent = F.CSS_FRAPPE; (document.head || document.documentElement).appendChild(st); }
    try { chrome.storage.local.get('vrmNumNeufs', (g) => { try { void chrome.runtime.lastError; } catch (_) {} const t = g && g.vrmNumNeufs && Number(g.vrmNumNeufs[n]); if (t && Date.now() - t < F.VIE) F.frapper(e, n, 'page'); }); } catch (_) {}
  };
  const pilule = (texte, titre) => { const e = document.createElement('span'); e.setAttribute(NUM_ATTR, '1'); e.style.cssText = STYLE_PILULE; e.textContent = texte; if (titre) e.title = titre; frappeSurPage(e, texte); return e; };
  const demander = (msg) => new Promise((res) => {
    if (!vivant()) return res(null);
    try { chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vcapture', domain: location.host }, msg), (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); }
  });
  const estDepot = () => /^\/items\/new\/?$/.test(location.pathname);
  // Le bouton qui publie : un bouton d'envoi du formulaire de dépôt. On ne le
  // touche pas — on pose l'étiquette juste à côté.
  const boutonPublier = () => {
    const cands = [...document.querySelectorAll('button[type="submit"], button')];
    return cands.find((b) => /^(ajouter|publier|mettre en ligne|upload|add item|valider)\b/i.test((b.textContent || '').trim())) || null;
  };
  let resa = null, resaDemandee = false;
  async function poserNumeroDepot() {
    if (!estDepot()) return;
    if (!resaDemandee) { resaDemandee = true; resa = await demander({ action: 'numeroPourPublier' }); }
    const b = boutonPublier();
    const deja = document.querySelector('[data-vrm-num-depot]');
    // (11 nov., 5.353) « Je numérote moi-même » (`raison: 'ecrit'`, 5.324) : VRM ne réserve
    // rien et n'affiche RIEN à côté du bouton — la pastille « n'a pas pu réserver » mentait.
    if (resa && resa.raison === 'ecrit') { if (deja) deja.remove(); return; }
    if (deja && b && deja.previousElementSibling === b) return;
    if (deja) deja.remove();
    const texte = resa && resa.ok && resa.numero ? TC('vc29_reserve', `N°${resa.numero} réservé`, { n: resa.numero }) : TC('vc29_pas_reserve', 'VRM n’a pas pu réserver de numéro : il sera donné dans VRM');
    const e = pilule(texte, resa && resa.ok ? TC('vc29_reserve_t', 'Ce numéro est réservé pour cette annonce : VRM le lui donnera après la publication.') : '');
    e.setAttribute('data-vrm-num-depot', resa && resa.ok ? String(resa.numero) : 'pas-su');
    e.style.whiteSpace = 'normal'; e.style.maxWidth = 'min(100%, 320px)'; e.style.lineHeight = '1.3';
    if (!(resa && resa.ok)) e.style.borderColor = '#B45309';
    if (b && b.parentElement) { e.style.marginLeft = '10px'; b.insertAdjacentElement('afterend', e); }
    else { e.style.position = 'fixed'; e.style.left = '16px'; e.style.bottom = '16px'; e.style.zIndex = '2147483000'; document.body.appendChild(e); }
  }
  // ── AVANT DE PUBLIER : L'ENCART « À VÉRIFIER » (11 nov., lot verif-publication, 5.353) ──
  // Sur le formulaire de dépôt seulement. La page LIT ce qui est tapé (description,
  // prix) et le fond rend les alertes (`alertesDepotVinted`, la base VRM seulement —
  // aucune requête Vinted). Discret, jamais une garde : rien n'est cliqué, le bouton
  // de Vinted n'est pas touché. « Ne plus me le dire » coupe l'alerte dans CE
  // navigateur (l'app la coupe partout : Paramètres la rallume).
  const COUPEES_LOCAL = 'vrmVerifCoupees';
  const champDescription = () => {
    const c = document.querySelector('textarea[name="description"], #description, textarea[data-testid*="description"]');
    if (c) return c;
    const t = [...document.querySelectorAll('form textarea')];
    return t.length === 1 ? t[0] : null;   // deux zones de texte : on ne devine pas laquelle
  };
  const champPrix = () => document.querySelector('input[name="price"], #price, input[data-testid*="price"]');
  let verifCle = '', verifVol = false, verifAlertes = [], coupeesLocales = null;
  async function lireCoupeesLocales() {
    if (coupeesLocales) return coupeesLocales;
    try { const v = (await chrome.storage.local.get(COUPEES_LOCAL))[COUPEES_LOCAL]; coupeesLocales = new Set(Array.isArray(v) ? v : []); } catch (_) { coupeesLocales = new Set(); }
    return coupeesLocales;
  }
  async function couperLocale(code) {
    const c = await lireCoupeesLocales(); c.add(code);
    try { await chrome.storage.local.set({ [COUPEES_LOCAL]: [...c] }); } catch (_) {}
    verifAlertes = verifAlertes.filter((a) => a.code !== code); dessinerVerif();
  }
  function dessinerVerif() {
    let h = document.querySelector('[data-vrm-verif-depot]');
    const vues = verifAlertes.filter((a) => !(coupeesLocales && coupeesLocales.has(a.code)));
    if (!estDepot() || !vues.length) { if (h) h.remove(); return; }
    const cle = vues.map((a) => a.code + ':' + a.texte).join('|');
    if (h && h.getAttribute('data-vrm-verif-cle') === cle) return;
    if (h) h.remove();
    h = document.createElement('div');
    h.setAttribute('data-vrm-verif-depot', String(vues.length));
    h.setAttribute('data-vrm-verif-cle', cle);
    h.setAttribute('data-vrm-verif-codes', vues.map((a) => a.code).join(','));
    h.style.cssText = 'display:block;max-width:360px;margin:10px 0;';
    const sr = h.attachShadow({ mode: 'closed' });
    const st = document.createElement('style');
    // 5.406 : la feuille COMMUNE (vrm-ui.js) — une plaque de porcelaine, le liseré ambre d'un geste.
    st.textContent = ':host{all:initial;display:block}*{box-sizing:border-box;margin:0;font-family:var(--vu-police)}'
      + '.b{border-radius:16px;background:var(--vu-plaque);color:var(--vu-encre);padding:10px 14px;box-shadow:var(--vu-ombre),inset 3px 0 0 var(--vu-ambre-point);border:1px solid var(--vu-filet)}'
      + '.t{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px;line-height:1.3;margin-bottom:4px}'
      + '.t i{font-style:normal;display:inline-grid;place-items:center;height:20px;padding:0 6px;border-radius:6px;background-color:var(--vu-coque-uni);background-image:var(--vu-coque);color:#fff;font:800 10px/1 var(--vu-police);letter-spacing:.04em}'
      + '.l{padding:6px 0;border-top:1px solid var(--vu-filet)}.l:first-of-type{border-top:0}.x{font-weight:600;font-size:13px;line-height:1.35}.p{font-weight:500;font-size:12px;line-height:1.4;color:var(--vu-muet)}'
      + 'button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;display:block;font-weight:600;font-size:13px;line-height:44px;color:var(--vu-lien)}button:focus-visible{box-shadow:var(--vu-anneau);border-radius:6px}';
    if (globalThis.VRM_UI) globalThis.VRM_UI.monter(sr);
    sr.appendChild(st);
    const b = document.createElement('div'); b.className = 'b';
    const t = document.createElement('div'); t.className = 't'; const marque = document.createElement('i'); marque.textContent = 'VRM'; marque.setAttribute('aria-hidden', 'true');
    t.append(marque, document.createTextNode(TC(vues.length > 1 ? 'vc29_points_n' : 'vc29_points_1', `${vues.length} point${vues.length > 1 ? 's' : ''} à vérifier (tu peux publier)`, { n: vues.length }))); b.appendChild(t);
    for (const a of vues) {
      const l = document.createElement('div'); l.className = 'l';
      const x = document.createElement('div'); x.className = 'x'; x.textContent = a.texte; l.appendChild(x);
      if (a.pourquoi) { const p = document.createElement('div'); p.className = 'p'; p.textContent = a.pourquoi; l.appendChild(p); }
      const c = document.createElement('button'); c.type = 'button'; c.textContent = TC('vc29_plus_dire', 'Ne plus me le dire'); c.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); couperLocale(a.code); }); l.appendChild(c);
      b.appendChild(l);
    }
    sr.appendChild(b);
    const bouton = boutonPublier();
    const ancre = bouton && bouton.parentElement;
    if (ancre && ancre.parentElement) ancre.insertAdjacentElement('afterend', h);
    else { h.style.position = 'fixed'; h.style.left = '16px'; h.style.bottom = '56px'; h.style.zIndex = '2147483000'; document.body.appendChild(h); }
  }
  async function verifierDepot() {
    if (!estDepot()) { verifAlertes = []; verifCle = ''; dessinerVerif(); return; }
    const d = champDescription(), p = champPrix();
    const description = d ? String(d.value || '') : undefined, prix = p ? String(p.value || '') : undefined;
    const cle = (description == null ? '∅' : description) + '\u0001' + (prix == null ? '∅' : prix);
    if (cle === verifCle || verifVol) { dessinerVerif(); return; }
    verifVol = true;
    await lireCoupeesLocales();
    const r = await demander({ action: 'verifDepot', description, prix });
    verifVol = false;
    verifCle = cle;
    // Pas su (fond muet, base injoignable) ⇒ rien : jamais une alerte inventée.
    verifAlertes = r && r.ok && Array.isArray(r.alertes) ? r.alertes.filter((a) => a && typeof a.code === 'string' && typeof a.texte === 'string') : [];
    dessinerVerif();
  }
  // Annonces, ventes : les numéros connus pour les liens de la page.
  const connus = { items: {}, convs: {}, txs: {} }, demandes = { items: new Set(), convs: new Set(), txs: new Set() };
  let enVol = false, generationNumeros = 0, cheminNumeros = location.pathname;
  const viderNumeros = (oublierDemandes = true) => {
    for (const famille of ['items','convs','txs']) { connus[famille] = {}; if (oublierDemandes) demandes[famille].clear(); }
    document.querySelectorAll('[data-vrm-num-pour],[data-vrm-num-page]').forEach(e=>e.remove());
  };
  const suivrePageNumeros = () => {
    if (cheminNumeros === location.pathname) return;
    cheminNumeros = location.pathname; generationNumeros++; enVol = false; viderNumeros();
  };
  window.addEventListener('popstate', suivrePageNumeros);
  window.navigation?.addEventListener?.('navigatesuccess', suivrePageNumeros);
  // (29 déc., revue vitesse) Un refus du fond n'est plus redemandé à chaque sondage : 5 s, 30 s, puis 2 min (remis à zéro dès une réponse).
  let echecsN = 0, pasAvantN = 0;
  const ATTENTES_ECHEC_N = [5000, 30000, 120000];
  async function completer() {
    suivrePageNumeros();
    if (enVol || !vivant()) return;
    if (Date.now() < pasAvantN) return;
    const items = [], convs = [], txs = [];
    for (const a of document.querySelectorAll('a[href*="/items/"], a[href*="/inbox/"], a[href*="/transactions/"]')) {
      const h = a.getAttribute('href') || '';
      let m = /\/items\/(\d{4,15})/.exec(h); if (m && !demandes.items.has(m[1])) { demandes.items.add(m[1]); items.push(m[1]); }
      m = /\/inbox\/(\d{4,15})/.exec(h); if (m && !demandes.convs.has(m[1])) { demandes.convs.add(m[1]); convs.push(m[1]); }
      m = /\/transactions\/(\d{4,15})/.exec(h); if (m && !demandes.txs.has(m[1])) { demandes.txs.add(m[1]); txs.push(m[1]); }
    }
    const ici = currentItemId(); if (ici && !demandes.items.has(ici)) { demandes.items.add(ici); items.push(ici); }
    const conv = /^\/inbox\/(\d{4,15})/.exec(location.pathname); if (conv && !demandes.convs.has(conv[1])) { demandes.convs.add(conv[1]); convs.push(conv[1]); }
    if (!items.length && !convs.length && !txs.length) return;
    enVol = true;
    const generation = generationNumeros, chemin = location.pathname;
    const r = await demander({ action: 'numeros', items, convs, txs });
    if (generation !== generationNumeros || chemin !== location.pathname) return;
    enVol = false;
    if (r?.portee === 'hors_compte') { viderNumeros(false); return; }
    if (!r || !r.ok) { items.forEach((x) => demandes.items.delete(x)); convs.forEach((x) => demandes.convs.delete(x)); txs.forEach((x) => demandes.txs.delete(x)); pasAvantN = Date.now() + ATTENTES_ECHEC_N[Math.min(echecsN, ATTENTES_ECHEC_N.length - 1)]; echecsN++; return; }
    echecsN = 0; pasAvantN = 0;
    Object.assign(connus.items, r.items || {}); Object.assign(connus.convs, r.convs || {}); Object.assign(connus.txs, r.txs || {});
  }
  const posees = new WeakMap();   // lien → sa pastille
  function poserSurLiens() {
    suivrePageNumeros();
    for (const a of document.querySelectorAll('a[href*="/items/"], a[href*="/inbox/"], a[href*="/transactions/"]')) {
      if (a.querySelector('[' + NUM_ATTR + ']') || a.closest('[' + NUM_ATTR + ']')) continue;
      const h = a.getAttribute('href') || '';
      let m = /\/items\/(\d{4,15})/.exec(h), n = m && connus.items[m[1]];
      if (!n) { m = /\/inbox\/(\d{4,15})/.exec(h); n = m && connus.convs[m[1]]; }
      if (!n) { m = /\/transactions\/(\d{4,15})/.exec(h); n = m && connus.txs[m[1]]; }
      if (!n) continue;
      const cle = (m ? m[0] : h);
      const deja = posees.get(a); if (deja && deja.isConnected && deja.getAttribute('data-vrm-num-pour') === cle) continue;   // (27 déc.) sa pastille est sur la carte : rien à remesurer
      const pa = getComputedStyle(a).position;
      if (a.querySelector('img') || pa === 'absolute' || pa === 'fixed' || a.getBoundingClientRect().height > 80) {
        const c = carteDe(a);
        const la = c !== a && c.querySelector('[data-vrm-num-pour="' + cle + '"]');
        if (la) { posees.set(a, la); continue; }   // déjà posée sur la carte
        const e = pilule(`N°${n}`, TC('vc29_num_article', `Numéro VRM de ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'}`));
        e.setAttribute('data-vrm-num-pour', cle);
        epingler(e, a); c.appendChild(e); posees.set(a, e);
      } else {
        const e = pilule(`N°${n}`, TC('vc29_num_article', `Numéro VRM de ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'}`));
        e.style.setProperty('margin-left', '6px', 'important'); e.style.setProperty('vertical-align', 'middle', 'important');
        a.appendChild(e);
      }
    }
  }
  function poserSurPage() {
    suivrePageNumeros();
    const ici = currentItemId();
    const conv = /^\/inbox\/(\d{4,15})/.exec(location.pathname);
    const n = (ici && connus.items[ici]) || (conv && connus.convs[conv[1]]) || null;
    const deja = document.querySelector('[data-vrm-num-page]');
    if (!n) { if (deja) deja.remove(); return; }
    if (deja && deja.getAttribute('data-vrm-num-page') === String(n)) return;
    if (deja) deja.remove();
    const e = pilule(`N°${n}`, TC('vc29_num_article', `Numéro VRM de ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'}`));
    e.setAttribute('data-vrm-num-page', String(n));
    const h1 = document.querySelector('h1');
    if (h1 && !conv) { e.style.marginLeft = '8px'; e.style.verticalAlign = 'middle'; h1.appendChild(e); }
    else { e.style.position = 'fixed'; e.style.left = '16px'; e.style.top = '76px'; e.style.zIndex = '2147483000'; document.body.appendChild(e); }
  }
  let dernierChemin = '';
  // Une paire numérotée pendant qu'on regarde : on redemande ce qui n'était pas connu.
  // (27 déc., audit panneau) SEULEMENT ce qui n'était pas connu, et sur un onglet qu'on regarde : chaque onglet masqué faisait relire
  // toute la base chaque minute. Un N° déjà affiché est revérifié toutes les 10 min (il peut changer : doublon réglé).
  let tourNumeros = 0;
  minuterieVivante(() => {
    if (document.hidden) return;
    const tout = ++tourNumeros % 10 === 0;
    for (const f of ['items', 'convs', 'txs']) for (const id of [...demandes[f]]) if (tout || !connus[f][id]) demandes[f].delete(id);
  }, 60000);
  minuterieVivante(async () => {
    if (!vivant() || (document.hidden && !estDepot())) return;   // un dépôt en cours réserve son N° même en arrière-plan
    if (location.pathname !== dernierChemin) { dernierChemin = location.pathname; resaDemandee = estDepot() ? resaDemandee : false; }
    try { await poserNumeroDepot(); await completer(); poserSurLiens(); poserSurPage(); } catch (_) {}
    try { await verifierDepot(); } catch (_) {}
  }, 1200);
})();
