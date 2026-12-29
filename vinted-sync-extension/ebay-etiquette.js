// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTIQUETTE eBAY DÉJÀ PAYÉE PAR L'ACHETEUR, RÉCUPÉRÉE SANS QUITTER VRM (ext. 5.538, 4 déc. — `etiquetteebay`)
//
//  §2.8, mot pour mot : « pour ebay on est d'accord c'est l'acheteur qui paye le bordereau ». Son compte est en
//  livraison GÉRÉE par eBay : l'acheteur a payé le port à eBay, eBay fournit l'étiquette prépayée. VRM n'achète
//  JAMAIS une étiquette, ne CLIQUE JAMAIS rien sur eBay, ne pose jamais « livraison gratuite ».
//
//  Injecté par le service worker (monde ISOLÉ) dans l'onglet de la page d'expédition de CETTE commande, ouvert sur
//  SON clic « Bordereau » dans VRM. Deux fonctions, rien d'autre :
//   · `lirePage({ orderId, pseudo })` — LECTURE seule : vérification humaine (captcha), page de connexion, la GARDE
//     D'ACHAT (`estAchatEtiquette`, écrite ici en dur : aucun apprentissage ne la change), la commande montrée par la
//     page (son n° dans le texte : eBay ne montre la page d'expédition d'une commande qu'à SON vendeur), le pseudo
//     eBay attendu vu ou non, et les ADRESSES présentes dans la page (liens, cadres) — c'est le fond qui choisit ;
//   · `apprendre({ orderId })` — tant que la forme n'est pas connue (jamais mesurée chez lui) : un bandeau demande
//     « Touche le lien qui imprime l'étiquette déjà payée » ; SON vrai clic (`isTrusted`) est retenu AVANT eBay (eBay
//     ne reçoit rien de ce clic), la garde d'achat juge l'élément touché ; seul un LIEN vers une adresse eBay est
//     retenu (son adresse est rendue au fond, qui en garde la FORME — `vrmEtiqEbay.appris`).
//  Aucune requête, aucun clic, aucune saisie : le fond télécharge lui-même le PDF (GET, une fois) après ses propres
//  gardes. « Pas sûr » ⇒ rien, et la raison est rendue.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.__vrmEbayEtiquette && globalThis.__vrmEbayEtiquette.V === 1) return;
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

  // ── LA GARDE D'ACHAT — EN DUR (§2.8). Une page ou un bouton qui montre un prix à payer, un formulaire de paiement, ou
  //    « acheter / purchase / pay » est REFUSÉ. Aucune liste apprise, aucun réglage ne l'assouplit. ─────────────────────
  // Les mots d'un ACHAT, en mots entiers (« payé », « paiement reçu » de l'acheteur ne sont pas « pay » : bornes Unicode).
  const MOTS_ACHAT = /(?<![\p{L}\p{N}])(?:acheter|achetez|achat|achats|payer|payez|paiement|regler|reglez|reglement|purchase|purchasing|buy|pay|payment|checkout|kaufen|kaufe|bezahlen|zahlen|zahlung|kasse|acquista|acquistare|acquisto|pagare|paga|pagamento|comprar|compra|pagar|pago)(?![\p{L}\p{N}])/u;
  // Un montant affiché (« 6,50 € », « EUR 6.50 », « $6.50 », « 6,50 EUR »).
  const MONTANT = /(?:\d+[.,]\d{2}\s?(?:€|eur\b|usd\b|gbp\b|\$|£))|(?:(?:€|\$|£|eur\s|usd\s|gbp\s)\s?\d+(?:[.,]\d{2})?)/i;
  // Une page qui demande de l'argent.
  const PHRASES_A_PAYER = /(?:(?:montant|total|reste|somme)\s+(?:a|à)\s+(?:payer|regler))|(?:a\s+payer\b)|(?:amount\s+due)|(?:to\s+pay\b)|(?:pay\s+now)|(?:zu\s+zahlen)|(?:jetzt\s+bezahlen)|(?:da\s+pagare)|(?:a\s+pagar\b)|(?:total\s+a\s+pagar)/i;
  // Les adresses d'un achat ou d'un paiement (les mêmes que le serveur, `api/_lib/fetch-delai.js`, et plus).
  const URL_ACHAT = [/\/sell\/logistics\//i, /shipping_quote/i, /create_from_shipping_quote/i, /download_label_file/i, /createShippingLabel/i,
    /\/ship\/label\/purchase/i, /\/purchase/i, /\/checkout/i, /\/pay(?:ment)?s?\b/i, /\/buy\b/i, /\/billing/i, /paypal\./i, /adyen\./i, /braintree/i, /stripe\./i, /[?&](?:action|op)=(?:buy|purchase|pay)\b/i];
  const urlEstAchat = (u) => { const s = String(u || ''); return URL_ACHAT.some((re) => re.test(s)); };
  // Un contrôle (bouton, lien) : son texte, son nom accessible, sa valeur, son adresse.
  function controleEstAchat(c) {
    if (!c) return '';
    const t = norm([c.texte, c.aria, c.valeur, c.titre].filter(Boolean).join(' '));
    if (MOTS_ACHAT.test(t)) return 'mot';
    if (MONTANT.test(String([c.texte, c.aria, c.valeur].filter(Boolean).join(' ')))) return 'prix';
    if (c.href && urlEstAchat(c.href)) return 'adresse';
    return '';
  }
  // LA garde, sur un instantané de la page (`instantane`) : '' (rien d'un achat) ou la raison.
  function estAchatEtiquette(p) {
    if (!p || typeof p !== 'object') return 'illisible';
    if (urlEstAchat(p.url)) return 'adresse-page';
    if (Number(p.champsPaiement) > 0) return 'formulaire-paiement';
    if (Number(p.cadresPaiement) > 0) return 'cadre-paiement';
    if (PHRASES_A_PAYER.test(norm(p.texte))) return 'montant-a-payer';
    for (const c of (Array.isArray(p.controles) ? p.controles : [])) { const r = controleEstAchat(c); if (r) return 'bouton-' + r; }
    return '';
  }

  // ── L'INSTANTANÉ DE LA PAGE (lecture seule) ────────────────────────────────────────────────────────────────────────
  const deVrm = (el) => { try { return !!(el && el.closest && el.closest('[data-vrm-hote], #vrm-appris, #vrm-etiq-ebay')); } catch (_) { return false; } };
  // L'en-tête et le pied d'eBay (« Acheter », publicités) ne sont pas la page d'expédition.
  const horsPage = (el) => { try { return !!(el && el.closest && el.closest('header, footer, nav, #gh, #glbfooter, #gf-BIG, [role="banner"], [role="contentinfo"], [role="navigation"]')); } catch (_) { return false; } };
  const visible = (el) => { try { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const st = getComputedStyle(el); return st.display !== 'none' && st.visibility !== 'hidden'; } catch (_) { return false; } };
  const absolue = (u) => { try { return new URL(String(u), location.href).href; } catch (_) { return ''; } };
  const SEL_CONTROLES = 'a[href], button, input[type="submit"], input[type="button"], [role="button"], [role="link"]';
  function decrire(el) {
    const tag = String(el.tagName || '').toLowerCase();
    return {
      tag, texte: String(el.innerText || el.textContent || '').trim().slice(0, 120), aria: String(el.getAttribute('aria-label') || '').slice(0, 120),
      valeur: tag === 'input' ? String(el.value || '').slice(0, 80) : '', titre: String(el.getAttribute('title') || '').slice(0, 80),
      href: absolue(el.getAttribute('href') || el.getAttribute('data-href') || el.getAttribute('data-url') || ''),
    };
  }
  function instantane() {
    const controles = [];
    try { for (const el of document.querySelectorAll(SEL_CONTROLES)) { if (deVrm(el) || horsPage(el) || !visible(el)) continue; controles.push(decrire(el)); if (controles.length >= 300) break; } } catch (_) {}
    let champsPaiement = 0, cadresPaiement = 0;
    try { champsPaiement = document.querySelectorAll('input[autocomplete^="cc-"], input[name*="cardNumber" i], input[name*="card_number" i], input[name*="cvv" i], input[name*="cvc" i], input[id*="cardNumber" i]').length; } catch (_) {}
    try { for (const f of document.querySelectorAll('iframe[src]')) if (/paypal|adyen|braintree|stripe|checkout|\/pay/i.test(f.getAttribute('src') || '')) cadresPaiement++; } catch (_) {}
    let texte = '';
    try { const m = document.querySelector('main, [role="main"], #mainContent') || document.body; texte = String((m && (m.innerText || m.textContent)) || '').slice(0, 20000); } catch (_) {}
    return { url: location.href, controles, champsPaiement, cadresPaiement, texte };
  }
  const CAPTCHA_SEL = 'iframe[src*="captcha" i], iframe[src*="hcaptcha"], iframe[src*="recaptcha"], iframe[src*="arkoselabs"], iframe[src*="funcaptcha"], #captcha, #captcha_form, [id*="captcha" i][role="dialog"]';
  function captcha() {
    if (/\/splashui\/captcha|\/challenge|captcha/i.test(location.pathname)) return true;
    try { if (document.querySelector(CAPTCHA_SEL)) return true; } catch (_) {}
    try { if (/verifiez que vous etes (un )?humain|verify (that )?you(?:'| a)re (a )?human|bitte bestatigen sie, dass sie ein mensch sind/.test(norm(document.body && document.body.innerText))) return true; } catch (_) {}
    return false;
  }
  const connexion = () => /\/signin|\/ws\/eBayISAPI\.dll\?SignIn|login/i.test(location.pathname + location.search);
  // Les adresses d'un PDF possible : liens, cadres, objets, attributs de données — sur un hôte eBay, jamais un achat.
  // (24 déc.) eBay.de, eBay.it, eBay.es en plus (ceux du manifeste) ; le n° de commande et la garde d'achat ne dépendent pas de la langue.
  const HOTE_EBAY = /^(?:[a-z0-9-]+\.)*ebay\.(?:fr|com|de|it|es)$/i;
  function liensEbay() {
    const out = new Set();
    const prendre = (u) => { const a = absolue(u); if (!a) return; let h = ''; try { const x = new URL(a); if (x.protocol !== 'https:') return; h = x.hostname; } catch (_) { return; } if (!HOTE_EBAY.test(h) || urlEstAchat(a)) return; out.add(a.slice(0, 600)); };
    try { for (const el of document.querySelectorAll('a[href], [data-href], [data-url], [data-pdf-url]')) { if (deVrm(el) || horsPage(el)) continue; for (const k of ['href', 'data-href', 'data-url', 'data-pdf-url']) { const v = el.getAttribute(k); if (v) prendre(v); } if (out.size >= 80) break; } } catch (_) {}
    try { for (const el of document.querySelectorAll('iframe[src], embed[src], object[data]')) prendre(el.getAttribute('src') || el.getAttribute('data')); } catch (_) {}
    return [...out];
  }
  // Le pseudo eBay attendu, en mot entier, dans la page (en-tête compris : c'est là qu'eBay dit qui est connecté).
  function pseudoVu(pseudo) {
    const p = norm(pseudo);
    if (!p || p.length < 2) return null;
    let t = ''; try { t = norm(document.body && (document.body.innerText || document.body.textContent)); } catch (_) { return null; }
    const re = new RegExp('(?<![\\p{L}\\p{N}_.-])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_-])', 'u');
    return re.test(t);
  }
  function lirePage(o) {
    const opt = o && typeof o === 'object' ? o : {};
    const orderId = String(opt.orderId || '');
    if (captcha()) return { ok: false, captcha: true };
    if (connexion()) return { ok: false, connexion: true };
    const p = instantane();
    const achat = estAchatEtiquette(p);
    // La commande MONTRÉE par la page (son n° dans le texte, jamais seulement dans l'adresse qu'on a ouverte).
    const commandeVue = /^\d{2}-\d{5}-\d{5}$/.test(orderId) && p.texte.includes(orderId);
    return { ok: true, url: p.url, achat, commandeVue, pseudoVu: pseudoVu(opt.pseudo), liens: achat ? [] : liensEbay(), nControles: p.controles.length };
  }

  // ── APPRENDRE DE SON PREMIER CLIC ──────────────────────────────────────────────────────────────────────────────────
  const T = (k, d, v) => { let s = d; try { const x = globalThis.VRM_UI && typeof globalThis.VRM_UI.T === 'function' ? globalThis.VRM_UI.T(k, v) : ''; if (x && x !== k) s = x; } catch (_) {} return v ? String(s).replace(/\{(\w+)\}/g, (m, c) => (c in v ? String(v[c]) : m)) : s; };
  function apprendre(o) {
    const opt = o && typeof o === 'object' ? o : {};
    const ms = Math.max(5000, Math.min(240000, Number(opt.ms) || 180000));
    return new Promise((fini) => {
      if (captcha()) { fini({ ok: false, code: 'captcha' }); return; }
      const vieux = document.getElementById('vrm-etiq-ebay'); if (vieux) vieux.remove();
      const hote = document.createElement('div'); hote.id = 'vrm-etiq-ebay'; hote.setAttribute('data-vrm-hote', 'etiquette-ebay');
      hote.style.cssText = 'all:initial;position:fixed;left:0;right:0;top:0;z-index:2147483647;display:block;pointer-events:none;';
      const om = hote.attachShadow({ mode: 'open' });
      om.innerHTML = '<style>:host{all:initial}.b{pointer-events:auto;margin:12px auto 0;max-width:560px;width:calc(100% - 24px);box-sizing:border-box;background:#17171A;color:#F5F5F7;border-radius:4px;padding:14px 16px;border:1px solid #303036;box-shadow:none;font:14px/1.4 -apple-system,system-ui,sans-serif}'
        + '.b b{display:block;font-weight:650;font-size:15px;margin-bottom:4px}.b small{display:block;color:#8E8E95;font-size:12.5px}.b details{margin-top:4px;color:#8E8E95;font-size:12.5px}.b summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}.g{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}'
        + 'button{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 16px;border-radius:4px;border:1px solid #303036;background:transparent;color:#fff;font:600 14px/1 -apple-system,system-ui,sans-serif;cursor:pointer}button:focus-visible{outline:2px solid #fff;outline-offset:2px}</style>'
        + '<div class="b" role="dialog" aria-live="polite" data-etiq-bandeau><b data-t></b><small data-n></small><details data-etiq-pourquoi><summary data-etiq-pq></summary><span data-pq></span></details><div class="g"><button type="button" data-etiq-annuler></button></div></div>';
      (document.documentElement || document.body).appendChild(hote);
      const $ = (s) => om.querySelector(s);
      $('[data-t]').textContent = T('eb8_touche', 'Touche le lien qui imprime l’étiquette déjà payée');
      // (28 déc., lot v18-ebay2) Une ligne courte à l'écran ; la note entière sous « Pourquoi ? ». `[data-n]` reste la ligne
      // qui dit ce qui arrive (achat refusé, pas de lien) : vide tant qu'il n'y a rien à dire.
      $('[data-n]').textContent = '';
      $('[data-etiq-pq]').textContent = T('jt_pourquoi', 'Pourquoi ?');
      $('[data-pq]').textContent = T('eb8_touche_note', 'Une fois : VRM s’en souviendra. Ce toucher ne fait rien sur eBay, et VRM n’achète jamais d’étiquette.');
      $('[data-etiq-annuler]').textContent = T('ra_annuler', 'Annuler');
      let fin = false;
      const TYPES = ['click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'auxclick', 'dblclick', 'keydown'];
      const sortir = (x) => { if (fin) return; fin = true; clearTimeout(tm); clearInterval(iv); for (const t of TYPES) window.removeEventListener(t, retenir, true); try { hote.remove(); } catch (_) {} fini(x); };
      const tm = setTimeout(() => sortir({ ok: false, code: 'delai' }), ms);
      const iv = setInterval(() => { if (captcha()) sortir({ ok: false, code: 'captcha' }); }, 700);
      const dansBandeau = (ev) => { try { return ev.composedPath().includes(hote); } catch (_) { return false; } };
      const dire = (k, d) => { $('[data-n]').textContent = T(k, d); };
      // SON geste sur la page est retenu AVANT eBay : eBay ne reçoit rien (aucun achat, aucune impression de sa part).
      function retenir(ev) {
        if (dansBandeau(ev)) return;
        if (ev.type === 'keydown') { if (ev.key === 'Escape' && ev.isTrusted) sortir({ ok: false, code: 'annule' }); return; }
        ev.preventDefault(); ev.stopImmediatePropagation(); ev.stopPropagation();
        if (ev.type !== 'click' || !ev.isTrusted) return;   // un clic fabriqué n'apprend rien
        // La page entière d'abord : une page d'achat n'apprend rien, quoi qu'on y touche.
        const pageAchat = estAchatEtiquette(instantane());
        if (pageAchat) { dire('eb8_achat', 'Cette page demande un paiement : VRM n’achète jamais d’étiquette. Rien n’est retenu.'); sortir({ ok: false, code: 'achat', raison: pageAchat }); return; }
        let el = null; try { el = ev.target && ev.target.closest ? ev.target.closest('a[href], [data-href], [data-url], [data-pdf-url], button, [role="button"], [role="link"]') : null; } catch (_) { el = null; }
        if (!el || deVrm(el)) return;
        const c = decrire(el);
        const r = controleEstAchat(c);
        if (r) { dire('eb8_achat', 'Ce bouton achète ou paie : VRM n’achète jamais d’étiquette. Rien n’est retenu.'); sortir({ ok: false, code: 'achat', raison: 'bouton-' + r }); return; }
        let h = ''; try { const x = new URL(c.href); h = x.protocol === 'https:' ? x.hostname : ''; } catch (_) { h = ''; }
        if (!c.href || !HOTE_EBAY.test(h)) { dire('eb8_pas_lien', 'Ce bouton n’a pas d’adresse que VRM puisse retenir : touche le lien du PDF de l’étiquette.'); return; }
        sortir({ ok: true, url: c.href.slice(0, 600) });
      }
      for (const t of TYPES) window.addEventListener(t, retenir, true);
      om.addEventListener('click', (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest('[data-etiq-annuler]') : null; if (b && ev.isTrusted) sortir({ ok: false, code: 'annule' }); });
    });
  }
  globalThis.__vrmEbayEtiquette = Object.freeze({ V: 1, estAchatEtiquette, controleEstAchat, urlEstAchat, lirePage, apprendre });
})();
