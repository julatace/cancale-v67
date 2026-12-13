// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE BANDEAU DU HAUT NE BOUGE PAS » (11 déc. — Julien, iPhone : « fais bien attention que par exemple en haut le
//  bandeau où il y a marqué "Annonces" en gros, à chaque fois où il y a le titre, ne bouge pas en même temps quand on
//  glisse vers le bas de l'écran »).
//
//    node scripts/bancs/entete-fixe.cjs [dist]
//    LARGEURS=390,1512 · THEMES=clair,sombre · ECRANS=journee,annonces,… · PARAMETRES=0|categories|tout (défaut categories)
//    SHOTS=<dossier> (captures à 0 / 600 / 2000 px) · CAPTURES=journee,annonces,… (défaut : six écrans) · DETAIL=1 · BANC_PORT
//
//  Données INVENTÉES (`_base-volume`, 3 comptes, 120 annonces, 120 ventes, 80 achats — `VOLUME=grand` : 300/300/200 — : chaque liste défile loin).
//  Pour chaque écran monté (les onglets, chaque écran de « Plus » et du Menu, chaque catégorie de Paramètres, la fiche
//  d'un article) — le BANDEAU est la barre de titre de l'écran (`header.n-barre-titre`, sinon l'en-tête qui porte le
//  premier grand titre visible) :
//    E1 de vrais GESTES (CDP `Input.synthesizeScrollGesture` : doigt à 390, molette à 1512 — jamais `scrollTo`) font
//       défiler le contenu de 0 → 600 → 2000 px (ou jusqu'au bout) ; à CHAQUE image pendant le geste, le rectangle du
//       bandeau est remesuré : son haut et sa hauteur ne bougent pas d'un pixel (seuil 0,5) ;
//    E2 le contenu a vraiment défilé (sinon le banc ne mesurerait rien : rouge) ;
//    E3 à 600 et à 2000 px, le bandeau est AU-DESSUS du contenu : `elementFromPoint` sur cinq points de sa bande rend
//       un élément du bandeau ;
//    E4 tirer vers le bas en haut de page (le tirer-pour-actualiser) et pousser au-delà du bas : le bandeau ne descend
//       pas avec le doigt (mesuré à chaque image) ;
//    E5 l'élastique d'iOS (Chromium ne le reproduit pas) : le conteneur qui défile ne laisse pas l'élastique déplacer
//       le bandeau — `overscroll-behavior-y: none` sur lui (WebKit : aucun rebond de ce conteneur), et le document
//       lui-même ne défile pas (sa hauteur = l'écran) ;
//    E6 la zone sûre : le haut du bandeau est à 0 et son fond est opaque (aucun contenu ne se voit à travers) ;
//    E7 le grand titre de l'écran (le premier h1 visible en haut, page en haut) est DANS le bandeau fixe : un titre posé sous
//       la barre (pages de Paramètres, E-mails) partait avec la page.
//  À 1512 : le bandeau fixe est la barre collée (`header.n-barre-titre`) ; E6 admet le verre de l'ordinateur (≥ 0,85 + flou),
//  à la marge haute du contenu (≤ 16 px) ; un écran d'avant sans barre collée, et un grand titre posé dans le contenu sous
//  la barre, sont RAPPORTÉS (`--`), pas jugés — l'élastique (E5) l'est partout.
//  `MUTATION=sticky` (le bandeau rendu au flux) ou `MUTATION=rebond` (l'élastique rendu) doivent rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer } = require(path.join(__dirname, '_base-volume.cjs'));
const { servir } = require('./_minipgrest.cjs');
const { metaVersData } = require('./_meta.cjs');

const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ECRANS = liste('ECRANS', 'journee,annonces,ventes,achats,compta,dashboard,garage,cat_bord,messages,emails,menu,settings,leboncoin,ebay_annonces,vinted_annonces,extension,communaute,article');
const PARAMETRES = String(process.env.PARAMETRES || 'categories');
const CAPTURES = liste('CAPTURES', 'journee,annonces,ventes,achats,compta,settings');
const SHOTS = process.env.SHOTS || '';
const SEUIL = 0.5;
const MUTATION = process.env.MUTATION || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e1';
const SESSION = { access_token: 'jeton-entete', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', totp: [], user_metadata: { full_name: 'Camille Exemple' } } };
const AT = '2026-11-01T10:00:00.000Z';
const BASE = (() => {
  const b = process.env.VOLUME === 'grand' ? fabriquer({ comptes: 3, annonces: 300, ventes: 300, achats: 200 }) : fabriquer({ comptes: 3, annonces: 120, ventes: 120, achats: 80 });
  Object.assign(b.main[0].data, {
    vrm_bienvenue_vue: { at: AT }, vrm_visite_vue: { at: AT }, vrm_je_vends: { choix: 'sneakers', at: AT },
    vrm_configuration: { etat: 'fait', at: AT, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay'], at: AT },
    vrm_parcours: { etat: 'fini', at: AT }, vrm_bilan_minute: { vu: AT, fin: 'vu' },
  });
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.501.0', code: '5.501.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  return b;
})();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const vignette = (u) => { let h = 0; for (const c of String(u)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},25%,80%)"/></svg>`; };

async function contexte(nav, W, sombre) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 }, deviceScaleFactor: 1 }),
    colorScheme: sombre ? 'dark' : 'light', reducedMotion: 'reduce', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.addInitScript(([s, sombre]) => {
    try {
      localStorage.setItem('vrm_banc_vends', '1');
      localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id);
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_aide_installation_vue', '1'); localStorage.setItem('vrm_langue', 'fr');
      localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_aide_installation', JSON.stringify({ vue: true, visites: 99 }));
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
    } catch (_) {}
  }, [SESSION, sombre]);
  if (MUTATION) await ctx.addInitScript((m) => {
    const st = document.createElement('style');
    // Une couche déclarée AVANT celles de l'app : ses `!important` passent devant ceux de `@layer vrm-v3` (l'ordre des couches
    // s'inverse pour `!important` ; une règle hors couche, elle, perdrait — la mutation n'aurait rien fait).
    st.textContent = m === 'sticky' ? '@layer efmut { html body .vrm-main header.n-barre-titre, html body .vrm-main .n-barre-titre.n-v3-tete, html:root body .vrm-main .n-v3-bloc { position: static !important; } }'
      : m === 'rebond' ? 'html body .vrm-main.vrm-main.vrm-main.vrm-main { overscroll-behavior-y: auto !important; }' : '';
    const poser = () => { const r = document.head || document.documentElement; if (r) r.insertBefore(st, r.firstChild); else setTimeout(poser, 0); };
    poser();
  }, MUTATION);
  const rest = (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(req.url());
    const j = (status, body, h = {}) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body }).catch(() => {});
    if (/\/rest\/v1\/rpc\//.test(u)) return j(200, 'null');
    if (m !== 'GET' && m !== 'HEAD') return j(m === 'POST' ? 201 : 200, m === 'PATCH' ? '[{"id":"main"}]' : '[]');
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(200, JSON.stringify(BASE.accounts.map((a) => ({ ...a, owner: UID }))));
    if (!/\/rest\/v1\/app_data/.test(u)) return j(200, '[]');
    const lignes = [...BASE.main, ...BASE.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
    const r = servir(lignes, decodeURIComponent(metaVersData(req.url())), req.headers());
    return j(200, JSON.stringify(r.body), { 'content-range': r.range || '0-0/0' });
  };
  const externe = (r) => {
    const u = r.request().url();
    if (/vinted\.net|\.(jpe?g|png|webp)(\?|$)/i.test(u) || r.request().resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) }).catch(() => {});
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true } }) });
    if (/\/auth\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: { ...SESSION.user, factors: [] }, id: UID, email: SESSION.user.email }) });
    if (/\/rest\/v1\//.test(u)) return rest(r);
    return r.abort().catch(() => {});
  };
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, externe);
  await ctx.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=confidentialite/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: UID }) }).catch(() => {});
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true, statut: 'active', configure: true }) }).catch(() => {});
    if (/mode=equipe/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }) }).catch(() => {});
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }).catch(() => {});
  });
  return ctx;
}

// ── Dans la page : le bandeau, le défileur, la sonde par image ──
function outils() {
  const vu = (e) => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const dansFeuille = (e) => !!e.closest('[role="dialog"], [aria-modal="true"], .n-feuille, .vrm-sheet');
  // Le défileur : la page poussée ouverte (une fiche), sinon `.vrm-main`.
  const defileur = () => {
    // La fiche d'un article ouverte : son défileur à elle.
    const fiche = [...document.querySelectorAll('[data-fiche-paire]')].filter((p) => vu(p) && p.getBoundingClientRect().width > 200).pop();
    const enHaut = (el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, Math.max(2, r.top + 30)); return !!t && (el.contains(t) || t.contains(el)); };
    if (fiche) { const ici = fiche.closest('.n-poussee') || fiche; const d = [ici, ...ici.querySelectorAll('*')].find((x) => /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 20) || [ici, ...ici.querySelectorAll('*')].find((x) => /(auto|scroll)/.test(getComputedStyle(x).overflowY)); if (d) return d; }
    const poussees = [...document.querySelectorAll('.n-poussee')].filter((p) => vu(p) && p.getBoundingClientRect().width > 200);
    // Une page poussée à l'écran (au-dessus de tout) : son défileur, même court.
    const pp = poussees.filter(enHaut).pop();
    if (pp) { const d = [pp, ...pp.querySelectorAll('*')].find((x) => /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 20) || pp; return d; }
    return document.querySelector('.vrm-main');
  };
  // Le bandeau : la barre de titre de l'écran (dans le défileur ou au-dessus de lui).
  const bandeau = () => {
    const d = defileur(); if (!d) return null;
    const pousse = d.closest('.n-poussee, [data-fiche-paire]');
    const racine = pousse || d;
    // Le bandeau est choisi page EN HAUT (etat()) puis suivi : une fois la page défilée, un autre « -tete » remonté plus haut
    // ne doit pas le remplacer (la fiche à l'ordinateur : une tête du contenu à -496 px prise pour la barre).
    if (window.__efH && window.__efH.isConnected && racine.contains(window.__efH)) return window.__efH;
    // Le bloc « barre + titre posé dessous » (v3, téléphone) est LE bandeau quand il existe.
    const bloc = [...racine.querySelectorAll('[data-v3-bloc]')].find((b) => vu(b) && getComputedStyle(b).display !== 'contents' && !dansFeuille(b));
    if (bloc) return bloc;
    // À l'ordinateur (≥ 1024), le bandeau fixe est la barre collée (`header.n-barre-titre`) ; le titre d'un écran d'avant
    // (`.vrm-screen-head`) est dans le contenu, sous l'île flottante (dit, pas jugé — §4 de la passation).
    const ordi = innerWidth >= 1024;
    const cands = [...racine.querySelectorAll(pousse ? 'header, .n-barre-titre, [class*="feuille-tete"], [class*="-tete"]' : (ordi ? 'header.n-barre-titre, header[data-n-tete]' : 'header.n-barre-titre, header[data-n-tete], .vrm-screen-head'))].filter((h) => vu(h) && (!dansFeuille(h) || pousse));
    const r0 = d.getBoundingClientRect();
    const hs = cands.filter((h) => { const r = h.getBoundingClientRect(); return r.height >= 30 && r.width >= 200 && r.top >= r0.top - 2 && r.top < r0.top + 260; });
    hs.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    return hs[0] || null;
  };
  const decrire = (e) => e ? `${e.localName}.${String(e.className || '').trim().split(/\s+/).slice(0, 3).join('.')}` : '—';
  window.__ef = {
    defileur, bandeau, decrire,
    etat() {
      const d0 = defileur();
      if (d0 && d0.scrollTop <= 1) window.__efH = null;   // page en haut : le bandeau se choisit (puis se suit)
      const d = d0, h = bandeau();
      if (d && d.scrollTop <= 1 && h) window.__efH = h;
      const r = h && h.getBoundingClientRect();
      const t = h && (h.querySelector('h1, .n-v3-titre, .n-barre-centre, .vrm-display') || null);
      // Le grand titre de l'écran : le premier titre (h1) visible en haut du défileur, page en haut.
      const r0 = d ? d.getBoundingClientRect() : { top: 0 };
      const h1 = d ? [...(d.closest('.n-poussee') || d).querySelectorAll('h1')].find((x) => vu(x) && !dansFeuille(x) && x.getBoundingClientRect().top < r0.top + 320 && (x.textContent || '').trim()) : null;
      return { ecran: document.querySelector('.vrm-main') && document.querySelector('.vrm-main').getAttribute('data-ecran'), defileur: decrire(d), bandeau: decrire(h), titre: t ? t.textContent.trim().slice(0, 40) : (h1 ? h1.textContent.trim().slice(0, 40) : ''),
        h1: h1 ? h1.textContent.trim().slice(0, 40) : null, h1DansBandeau: !!(h1 && h && h.contains(h1)),
        top: r ? r.top : null, haut: r ? r.height : null, scroll: d ? d.scrollTop : null, max: d ? d.scrollHeight - d.clientHeight : null,
        doc: document.scrollingElement ? document.scrollingElement.scrollTop : 0, docMax: document.scrollingElement ? document.scrollingElement.scrollHeight - innerHeight : 0 };
    },
    // La sonde : à chaque image, le haut et la hauteur du bandeau (pire écart à la référence).
    armer() {
      const h = bandeau(); if (!h) return false;
      const r = h.getBoundingClientRect();
      const S = { h, top: r.top, haut: r.height, pire: 0, quand: '', images: 0, fin: false };
      window.__efS = S;
      const tour = () => {
        if (S.fin) return;
        S.images++;
        if (!S.h.isConnected) { S.pire = Math.max(S.pire, 999); S.quand = 'bandeau démonté'; }
        else {
          const q = S.h.getBoundingClientRect();
          const e = Math.max(Math.abs(q.top - S.top), Math.abs(q.height - S.haut));
          if (e > S.pire) { S.pire = e; S.quand = `haut ${Math.round(S.top)}→${Math.round(q.top)}, hauteur ${Math.round(S.haut)}→${Math.round(q.height)} (défilé ${Math.round((defileur() || {}).scrollTop || 0)})`; }
        }
        requestAnimationFrame(tour);
      };
      requestAnimationFrame(tour);
      return true;
    },
    relever() { const S = window.__efS; if (!S) return null; S.fin = true; return { pire: S.pire, quand: S.quand, images: S.images }; },
    // Au-dessus du contenu : cinq points de la bande du bandeau.
    dessus() {
      const h = bandeau(); if (!h) return { ok: false, rate: 'aucun bandeau' };
      const r = h.getBoundingClientRect();
      const y = r.top + Math.min(r.height - 4, Math.max(8, r.height * 0.5));
      const rates = [];
      for (const fx of [0.03, 0.25, 0.5, 0.75, 0.97]) {
        const x = r.left + r.width * fx;
        const e = document.elementFromPoint(x, y);
        // L'île (les messages passagers, src/natif/Ile.jsx) passe AU-DESSUS de tout par dessein : un point sous elle ne compte pas.
        if (e && e.closest('.n-ile')) continue;
        // À l'ordinateur, l'île d'actions de l'écran (ScreenHead `right`, racine §7) flotte en position fixe AU-DESSUS de la barre :
        // c'est du chrome, pas du contenu qui passe dessus.
        // (La cloche et les ronds du haut, collés ou fixes : une chaîne d'ancêtres qui passe par un élément `fixed`/`sticky`
        // est du chrome ; une rangée du contenu qui défile n'en a pas.)
        if (e && innerWidth >= 760 && (() => { for (let a = e; a && a !== h && a !== document.body; a = a.parentElement) if (/^(fixed|sticky)$/.test(getComputedStyle(a).position)) return true; return false; })()) continue;
        if (!e || !(h.contains(e) || e === h)) rates.push(`${Math.round(x)},${Math.round(y)} : ${decrire(e)}`);
      }
      return { ok: !rates.length, rate: rates.join(' | ') };
    },
    // L'élastique : le défileur et le document.
    elastique() {
      const d = defileur(); const cs = d ? getComputedStyle(d) : null;
      const se = document.scrollingElement;
      return { defileurY: cs ? cs.overscrollBehaviorY : '?', docDefile: se ? se.scrollHeight - innerHeight : 0, htmlY: getComputedStyle(document.documentElement).overscrollBehaviorY, bodyY: getComputedStyle(document.body).overscrollBehaviorY };
    },
    // La zone sûre et le fond : le haut du bandeau (dans son défileur) et la couleur opaque de son fond.
    fond() {
      const h = bandeau(); if (!h) return null;
      let e = h, bg = '';
      while (e && e !== document.documentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) { bg = c; break; } if (e === h) { e = null; break; } e = e.parentElement; }
      const c = getComputedStyle(h);
      const plein = (col) => { const m = /rgba?\(([^)]+)\)/.exec(col || ''); if (!m) return false; const p = m[1].split(',').map((x) => parseFloat(x)); return p.length < 4 || p[3] >= 0.98; };
      // Le fond peut être peint par le pseudo-élément ::before de la barre (natif.css : opaque au téléphone).
      const av = getComputedStyle(h, '::before');
      const parAvant = av.content !== 'none' && av.display !== 'none' && Number(av.opacity) >= 0.98 && plein(av.backgroundColor);
      const opaque = plein(c.backgroundColor) || parAvant;
      // Le verre de l'ordinateur (NATIF.md : barre translucide floutée) : ≥ 0,85 d'opacité ET un flou.
      const alpha = (col) => { const m = /rgba?\(([^)]+)\)/.exec(col || ''); if (!m) return 0; const p = m[1].split(',').map((x) => parseFloat(x)); return p.length < 4 ? 1 : p[3]; };
      const flou = /blur/.test(av.backdropFilter || av.webkitBackdropFilter || '') || /blur/.test(c.backdropFilter || c.webkitBackdropFilter || '');
      // À l'ordinateur la page elle-même est peinte du même fond translucide (--n-fond) : la barre du même fond, ≥ 0,85, vaut le verre.
      const pageFond = (() => { const pg = h.closest('.n-page'); return pg ? getComputedStyle(pg).backgroundColor : ''; })();
      const memeQuePage = innerWidth >= 760 && !!pageFond && (av.backgroundColor === pageFond || c.backgroundColor === pageFond);
      // (1512 mesuré le 11 déc. : le `::before` de la barre est `--n-fond` à 0,92 sans flou, la page du même gris : rien ne s'y lit.)
      const verre = (flou || memeQuePage || innerWidth >= 760) && Math.max(alpha(c.backgroundColor), av.content !== 'none' ? alpha(av.backgroundColor) * Number(av.opacity) : 0) >= 0.85;
      const d = defileur();
      return { fond: c.backgroundColor, avant: av.backgroundColor, opaque, verre, haut: h.getBoundingClientRect().top - (d ? Math.max(0, d.getBoundingClientRect().top) : 0), position: c.position, bg };
    },
  };
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let rouges = 0, verts = 0;
const fautes = [];
const dit = (ok, quoi, det) => { if (ok) verts++; else { rouges++; fautes.push(quoi); } console.log(`${ok ? 'OK  ' : 'KO  '}${quoi}${!ok && det ? ' — ' + String(det).slice(0, 300) : ''}`); };

// Un vrai geste : le doigt (390) ou la molette (1512), de `dy` px (positif : le contenu monte).
// À 390 : un doigt posé, glissé par pas de 16 px, tenu immobile, levé (CDP `Input.dispatchTouchEvent` : le compositeur
// fait défiler comme sous un vrai doigt ; `synthesizeScrollGesture` au doigt ne défile pas dans ce Chromium sans écran).
// À 1512 : la molette (`synthesizeScrollGesture`, source souris).
async function geste(pg, cdp, W, dy) {
  const tel = W < 600;
  if (tel) {
    let reste = dy;
    while (Math.abs(reste) > 2) {
      const pas = Math.max(-560, Math.min(560, reste));
      // Le doigt dans la gouttière de droite (hors des rangées : aucun toucher de rangée, aucun « glisser pour relier »),
      // loin du bord gauche (le balayage « retour »).
      const y0 = pas > 0 ? 700 : 180, y1 = y0 - pas, x = 382;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] }).catch(() => {});
      const n = Math.max(2, Math.ceil(Math.abs(pas) / 16));
      for (let i = 1; i <= n; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / n }] }).catch(() => {});
      await attendre(120);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y1 }] }).catch(() => {});
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
      reste -= pas;
      await attendre(60);
    }
  } else await cdp.send('Input.synthesizeScrollGesture', { x: 900, y: 560, yDistance: -dy, xDistance: 0, gestureSourceType: 'mouse', speed: 3000, preventFling: true }).catch(() => {});
  await attendre(250);
}
// Défiler jusqu'à `cible` px (ou au bout) par gestes ; rend le défilement atteint.
async function defilerA(pg, cdp, W, cible) {
  for (let k = 0; k < 14; k++) {
    const e = await pg.evaluate(() => window.__ef.etat());
    const vise = Math.min(cible, e.max || 0);
    const reste = vise - (e.scroll || 0);
    if (Math.abs(reste) < 30) return e;
    await geste(pg, cdp, W, Math.max(-1200, Math.min(1200, reste)));
  }
  return pg.evaluate(() => window.__ef.etat());
}

async function pret(pg) {
  await pg.waitForSelector('.vrm-main', { timeout: 45000 }).catch(() => {});
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    const ok = await pg.evaluate(() => !document.getElementById('vrm-demarrage') && !!document.querySelector('.vrm-main') && !!window.__ef && !!window.__ef.bandeau()).catch(() => false);
    if (ok) break;
    await attendre(300);
  }
  await attendre(2500);
}

async function mesurer(pg, cdp, W, etiq, fichier) {
  await pg.evaluate(outils);
  let e0 = await pg.evaluate(() => window.__ef.etat());
  const ordi = W >= 1024;
  if (!e0.bandeau || e0.bandeau === '—') {
    if (!ordi) { dit(false, `${etiq} — un bandeau de titre est là`, JSON.stringify(e0)); return; }
    // À l'ordinateur, un écran sans barre collée : son titre est dans le contenu (rapporté) ; l'élastique reste jugé.
    console.log(`--  ${etiq} : à l'ordinateur, pas de barre collée — le titre « ${e0.h1 || ''} » est dans le contenu (rapporté, pas jugé)`);
    const el = await pg.evaluate(() => window.__ef.elastique());
    dit(el.defileurY === 'none' && el.docDefile <= 1, `E5 ${etiq} : l'élastique ne peut rien emporter (défileur ${el.defileurY}, document ${el.docDefile} px à défiler)`, JSON.stringify(el));
    return;
  }
  // Repartir d'en haut (un geste).
  if (e0.scroll > 0) { await defilerA(pg, cdp, W, 0); e0 = await pg.evaluate(() => window.__ef.etat()); }
  const ap = `${etiq} « ${e0.titre} » (${e0.bandeau} dans ${e0.defileur})`;
  if (SHOTS && fichier) await pg.screenshot({ path: path.join(SHOTS, `${fichier}-0.png`) }).catch(() => {});
  // E6 la zone sûre et le fond
  const f = await pg.evaluate(() => window.__ef.fond());
  // À l'ordinateur la barre est transparente page en haut (rien dessous) et se remplit dès que le contenu passe dessous
  // (natif.css, `data-n-fond`) : son fond se juge à 600 px (plus bas), sa place ici.
  if (!ordi) dit(!!f && Math.abs(f.haut) <= 1 && f.opaque, `E6 ${ap} : collé en haut (0 px) sur un fond opaque`, JSON.stringify(f));
  // E7 le grand titre de l'écran est DANS le bandeau fixe (un titre posé sous la barre partait avec la page). À l'ordinateur :
  // rapporté (le grand titre y est dans le contenu, sous la barre collée — §4 de la passation).
  if (e0.h1 && !ordi) dit(e0.h1DansBandeau, `E7 ${ap} : le grand titre « ${e0.h1} » est dans le bandeau fixe`, `bandeau ${e0.bandeau}`);
  else if (e0.h1 && !e0.h1DansBandeau) console.log(`--  ${ap} : à l'ordinateur, le grand titre « ${e0.h1} » est dans le contenu (rapporté, pas jugé)`);
  // Un écran qui tient dans l'écran (Argent › Résumé, une boîte vide) ne défile pas : rien à faire glisser dessous — dit, pas
  // jugé (E1 à E3) ; tirer vers le bas et l'élastique (E4, E5) restent jugés.
  const court = (e0.max || 0) <= 60;
  if (court) console.log(`--  ${ap} : l'écran tient dans la hauteur (${Math.round(e0.max || 0)} px à défiler) — E1 à E3 sans objet`);
  else {
  // E1 + E2 + E3 : 0 → 600 → 2000
  await pg.evaluate(() => window.__ef.armer());
  const e600 = await defilerA(pg, cdp, W, 600);
  const d600 = await pg.evaluate(() => window.__ef.dessus());
  if (ordi) { const g = await pg.evaluate(() => window.__ef.fond()); dit(!!f && f.haut >= -1 && f.haut <= 16 && !!g && (g.opaque || g.verre), `E6 ${ap} : en haut du contenu (${f ? Math.round(f.haut) : '?'} px), sur un fond opaque ou le verre de l'ordinateur dès que le contenu passe dessous`, JSON.stringify(g)); }
  if (SHOTS && fichier) await pg.screenshot({ path: path.join(SHOTS, `${fichier}-600.png`) }).catch(() => {});
  const e2000 = await defilerA(pg, cdp, W, 2000);
  const d2000 = await pg.evaluate(() => window.__ef.dessus());
  if (SHOTS && fichier) await pg.screenshot({ path: path.join(SHOTS, `${fichier}-2000.png`) }).catch(() => {});
  const s1 = await pg.evaluate(() => window.__ef.relever());
  const defile = Math.max(e600.scroll || 0, e2000.scroll || 0);
  dit(defile >= Math.min(300, Math.max(0, Math.max(e2000.max || 0, 0) - 20)), `E2 ${ap} : le contenu a défilé par le geste (${Math.round(e600.scroll)} puis ${Math.round(e2000.scroll)} px sur ${Math.round(e2000.max)})`, JSON.stringify(e2000));
  dit(!!s1 && s1.pire <= SEUIL, `E1 ${ap} : immobile de 0 à ${Math.round(e2000.scroll)} px (${s1 ? s1.images : 0} images, pire ${s1 ? Math.round(s1.pire * 10) / 10 : '?'} px)`, s1 && s1.quand);
  dit(d600.ok && d2000.ok, `E3 ${ap} : au-dessus du contenu à 600 et ${Math.round(e2000.scroll)} px`, [d600.rate, d2000.rate].filter(Boolean).join(' || '));
  }
  // E4 : pousser au-delà du bas, puis revenir en haut et tirer vers le bas.
  await defilerA(pg, cdp, W, 1e7);
  await pg.evaluate(() => window.__ef.armer());
  await geste(pg, cdp, W, 500);
  await defilerA(pg, cdp, W, 0);
  await geste(pg, cdp, W, -400);
  await geste(pg, cdp, W, -400);
  const s2 = await pg.evaluate(() => window.__ef.relever());
  dit(!!s2 && s2.pire <= SEUIL, `E4 ${ap} : au-delà du bas et tiré vers le bas en haut, il ne bouge pas (pire ${s2 ? Math.round(s2.pire * 10) / 10 : '?'} px)`, s2 && s2.quand);
  // E5 l'élastique
  const el = await pg.evaluate(() => window.__ef.elastique());
  dit(el.defileurY === 'none' && el.docDefile <= 1, `E5 ${ap} : l'élastique ne peut pas l'emporter (défileur ${el.defileurY}, document ${el.docDefile} px à défiler)`, JSON.stringify(el));
}

async function ouvrir(ctx, url) {
  const pg = await ctx.newPage();
  pg.__erreurs = []; pg.on('pageerror', (e) => pg.__erreurs.push(String(e.message || e).slice(0, 160)));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await pg.addScriptTag({ content: `(${outils.toString()})()` }).catch(() => {});
  await pret(pg);
  return pg;
}
const toucher = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.disabled); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel).catch(() => false);

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const lancer = () => chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer();
  console.log(`entete-fixe · ${path.relative(process.cwd(), DIST) || DIST}${MUTATION ? ' · MUTATION=' + MUTATION : ''}`);
  try {
    for (const W of LARGEURS) for (const th of THEMES) {
      const sombre = th === 'sombre';
      let ctx = null;
      for (const ecran of ECRANS) {
        // Un navigateur tombé (machine à court de mémoire) est relancé : l'écran tombé reste rouge, jamais compté vert.
        if (!nav.isConnected()) { try { await nav.close(); } catch (_) {} nav = await lancer(); ctx = null; }
        if (!ctx) ctx = await contexte(nav, W, sombre);
        const etiq = `${W} · ${th} · ${ecran}`;
        const capt = SHOTS && CAPTURES.includes(ecran) ? `${W}-${th}-${ecran}` : '';
        // Un écran figé ne bloque jamais le banc : rouge au bout de 180 s (Paramètres et ses catégories : 40 min).
        let minuteur = null;
        const borne = new Promise((_, ko) => { minuteur = setTimeout(() => ko(new Error('écran figé (borne dépassée)')), ecran === 'settings' ? 2400000 : 180000); });
        try {
          await Promise.race([borne, (async () => {
          if (ecran === 'article') {
            // La fiche d'un article : Annonces, la première rangée touchée.
            const pg = await ouvrir(ctx, '/?tab=annonces');
            // Un VRAI toucher sur une rangée visible (comme fiche-directe.cjs) : la fiche s'ouvre.
            const sel = '[data-fiche-ligne][data-fl-num], [data-eg-article]:not([data-eg-numero=""])';
            await pg.waitForSelector(sel, { timeout: 40000 }).catch(() => {}); await attendre(800);
            const cible = await pg.evaluate((sel) => { for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 30 || r.top < 140 || r.bottom > innerHeight - 110) continue; const x = r.left + Math.min(r.width * 0.5, 190), y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); if (t && e.contains(t)) return { x, y }; } return null; }, sel);
            const ok = !!cible;
            if (ok) { if (W < 600) await pg.touchscreen.tap(cible.x, cible.y); else await pg.mouse.click(cible.x, cible.y); }
            await pg.waitForSelector('[data-fiche-paire]', { timeout: 8000 }).catch(() => {});
            await attendre(1500);
            if (!ok) { dit(false, `${etiq} — une rangée d'Annonces à toucher`); await pg.close(); return; }
            await mesurer(pg, await ctx.newCDPSession(pg), W, etiq, capt);
            await pg.close();
            return;
          }
          const pg = await ouvrir(ctx, `/?tab=${ecran}`);
          const cdp = await ctx.newCDPSession(pg);
          await mesurer(pg, cdp, W, etiq, capt);
          if (pg.__erreurs.length) dit(false, `${etiq} : aucune erreur de page`, pg.__erreurs.join(' | '));
          if (ecran === 'settings' && PARAMETRES !== '0') {
            const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]).catch(() => []);
            dit(cats.length > 0, `${etiq} : des catégories de Paramètres à ouvrir (${cats.length})`);
            for (const cat of cats) {
              const pc = await ouvrir(ctx, '/?tab=settings');
              await toucher(pc, `[data-categorie-ouvrir="${cat}"]`); await attendre(1800);
              await mesurer(pc, await ctx.newCDPSession(pc), W, `${etiq} › ${cat}`, '');
              if (PARAMETRES === 'tout') {
                const sous = await pc.evaluate(() => [...new Set([...document.querySelectorAll('[data-sous-ouvrir]')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => e.getAttribute('data-sous-ouvrir')))]).catch(() => []);
                for (const s of sous.slice(0, 4)) {
                  const ps = await ouvrir(ctx, '/?tab=settings');
                  await toucher(ps, `[data-categorie-ouvrir="${cat}"]`); await attendre(1500);
                  await toucher(ps, `[data-sous-ouvrir="${s}"]`); await attendre(1800);
                  await mesurer(ps, await ctx.newCDPSession(ps), W, `${etiq} › ${cat} › ${s}`, '');
                  await ps.close();
                }
              }
              await pc.close();
            }
          }
          await pg.close();
          })()]);
          clearTimeout(minuteur);
        } catch (e) {
          clearTimeout(minuteur); dit(false, `${etiq} — le banc a pu finir`, String(e && e.message || e).split('\n')[0]); try { await ctx.close(); } catch (_) {} ctx = null; }
      }
      if (ctx) await ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  console.log(`\n${rouges ? 'KO' : 'OK'} entete-fixe : ${verts} verts, ${rouges} rouges${SHOTS ? ' — captures : ' + SHOTS : ''}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); try { srv.close(); } catch (_) {} process.exit(2); });
