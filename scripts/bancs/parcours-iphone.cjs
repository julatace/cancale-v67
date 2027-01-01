// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA JOURNÉE DE JULIEN SUR IPHONE » (24 nov., « elle bug trop encore »)
//  Récit : docs/passation/2026-11-24-parcours-iphone.md
//
//  Un robot joue SA journée, au doigt, à 390 px (appareil « iPhone 15 » : tactile,
//  agent iOS), sur une base INVENTÉE (_base-messages-stock.cjs + deux colis au point
//  relais avec code) — jamais de vraies données. Chromium par défaut, WebKit (Safari)
//  par `NAVIGATEUR=webkit` (CI : iphone-webkit.yml ; ce conteneur ne peut pas le
//  télécharger). Le parcours :
//    ouvrir · Aujourd'hui · chaque onglet du bas · une vente puis retour · imprimer ·
//    Achats → À retirer → code en grand → retour · Annonces → une annonce → retour ·
//    Argent → un mois → retour · Messages · Paramètres (chaque section) · la loupe ·
//    tourner, quitter et revenir, réseau lent.
//  (18 déc., B5) Joué sur le VRAI design du téléphone (v4) : « À retirer » = la liste d'Achats, toucher une ligne ouvre
//  son code en grand (« Au comptoir ») ; la bulle Messages et le Scanner vivent sur Aujourd'hui ; le menu = la grille ;
//  la loupe de la coque est jouée là où elle existe, sinon le Scanner et sa saisie (P11 y est jugé).
//  Récit : docs/passation/2026-12-18-parcours-iphone-vert.md.
//  (Le démarrage à froid hors ligne a son banc : hors-ligne-froid.cjs. Réseau lent : l'ouverture attend UNE
//  vérification de la séparation des données — PorteConfidentialite, voulu — d'où un seuil d'un aller-retour + 1,5 s.)
//  Après CHAQUE geste, jugé sur la règle (attributs, boîtes, nombres — jamais un libellé) :
//    P1 aucune erreur JS ; P2 ni écran blanc ni garde-fou ; P3 le geste a fait quelque
//    chose (l'état attendu est là) ; P4 une feuille ouverte se ferme par le geste
//    « retour » et le retour reste dans VRM, sur le même écran ; P5 le défilement de la
//    liste est retrouvé au retour ; P6 rien de touchable sous la barre du bas ni sous
//    l'encoche ; P7 aucun texte coupé sans points de suspension ni deux textes l'un sur
//    l'autre ; P8 chaque cible visible ≥ 44 px (rapporté, plafonné : `CIBLES_MAX`) ;
//    P9 la mise en page ne saute pas pendant le chargement (layout-shift, Chromium) ;
//    P10 l'état attendu est visible en moins de `SEUIL_MS` (1 000) après le toucher (rouge en CI ou SEUIL_STRICT=1 ;
//    rapporté sur une machine partagée) ; P11 la loupe nomme le transporteur d'un colis (jamais « mondial_relay »).
//  `SHOTS=<dossier>` (captures, À REGARDER), `BANC_DIST=<dist>` (un autre build : celui
//  d'avant doit être ROUGE), `THEMES=clair,sombre`. Un banc ne meurt pas, il rapporte ;
//  il sort en erreur s'il y a un rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
// (18 déc., B5 de la revue des experts) Ce banc joue la VRAIE app : le design du téléphone (v4), pas l'échafaudage
// `vrm_banc_dom_ancien` que _garde-reseau.cjs pose par défaut pour les vieux bancs. Sur cet échafaudage, Achats
// montrait deux titres et deux scanners que Julien ne voit jamais, et chaque geste visait des boutons disparus
// (« rien ne se passe » ⇒ jamais vert). Posé AVANT _porte-banc.cjs, qui le lit.
process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-parcours-iphone');
fs.mkdirSync(SHOTS, { recursive: true });
const THEMES = String(process.env.THEMES || 'clair').split(',').filter(Boolean);
const SEUIL_MS = Number(process.env.SEUIL_MS || 1000);
const CIBLES_MAX = Number(process.env.CIBLES_MAX || 0);
const IPHONE = PW.devices['iPhone 15'];
const CHARGE = (() => { try { const os = require('os'); return (os.loadavg()[0] / os.cpus().length).toFixed(1) + ' par cœur'; } catch (_) { return '?'; } })();
// Les sauts de mise en page TROUVÉS le 24 nov. et pas corrigés (docs/passation/2026-11-24-parcours-iphone.md) : rapportés,
// pas rouges. Cette liste ne fait que RACCOURCIR : un saut corrigé en sort.
//  · Achats : la section des codes de retrait (e-mails du transporteur) arrive APRÈS « À vérifier » et la pousse ;
//    en bas d'Achats, la liste qui s'allonge ; · la loupe : « Colis à retirer » arrive après « Dernières ventes » ;
//    · Argent : la carte « Tes seuils de l'année » (DAC7) arrive après le reste et le pousse.
// (18 déc.) VIDE : joués dans le VRAI design (plus l'échafaudage d'avant le 17 nov.), Achats, Argent et la recherche ne sautent plus
// (deux passages, clair et sombre, CLS 0). La liste d'avant : onglet-achats, achats, a-retirer, loupe, lent-achats, onglet-compta, argent, lent-compta.
const SAUTS_CONNUS = /^$/;
const STRICT = process.env.CI === 'true' || process.env.SEUIL_STRICT === '1';
const LENT = { ms: 0 };

// La base : celle du volume + deux colis arrivés au point relais avec leur code (forme des e-mails de suivi, comme
// hors-reseau.cjs) — sans eux « À retirer » est vide et le code en grand n'est jamais rendu.
const jour = (d) => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const base = () => {
  const b = B.baseVolume();
  const at = new Date().toISOString();
  b.rows.push(
    { id: 'email_track_mondial_relay_MR999000111', data: { status: 'available', statusLabel: 'Arrivé au point de retrait', code: '4321', lieu: 'Tabac du Port', carrier: 'mondial_relay', suivi: 'MR999000111', artTitle: '', qrUrl: 'https://qr.exemple.test/api/barcode/AztecCode?d=PICKUPPASS:BANC', receivedAt: new Date(Date.now() - 3600e3).toISOString(), limite: jour(5) } },
    { id: 'email_track_vinted_VGSBANC000001', data: { status: 'available', statusLabel: 'Arrivé au point de retrait', code: 'C49341', lieu: 'Consigne Laverie du Port', carrier: 'vinted', suivi: 'VGSBANC000001', artTitle: '', receivedAt: new Date(Date.now() - 7200e3).toISOString(), limite: jour(4) } },
    { id: 'ebay_orders', data: { orders: [], capturedAt: at } },
  );
  return b;
};

// L'équipe lue (la forme de /api/compte?mode=equipe) : sinon l'app attend 2,5 s la base à CHAQUE ouverture, ce que
// l'appareil de Julien ne fait qu'une fois (le cache `vrm_equipe_cache_*` décide ensuite).
const apiBanc = (u, req) => /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : B.apiVolume(u, req);

// ── Dans la page, posé avant tout : l'heure du toucher, les sauts de mise en page. ──
const TEMOIN = () => {
  if (window.__pi) return;
  const t = { toucher: 0, sauts: [] };
  window.__pi = t;
  const noter = () => { t.toucher = performance.now(); };
  addEventListener('touchend', noter, true); addEventListener('click', noter, true);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { const src = (e.sources || []).filter((x) => x.node && x.node.nodeType === 1); if (src.length && src.every((x) => { try { return getComputedStyle(x.node).position === 'sticky'; } catch (_) { return false; } })) continue; /* un en-tête collé suit le défilement : pas un saut */ const n = (e.sources || []).map((x) => x.node && x.node.nodeType === 1 ? (x.node.tagName.toLowerCase() + '.' + String(x.node.className).split(' ').slice(0, 2).join('.') + '[' + Math.round(x.previousRect.top) + '→' + Math.round(x.currentRect.top) + ']') : '').filter(Boolean).slice(0, 3).join(' '); t.sauts.push([Math.round(e.startTime), Math.round(e.value * 1000) / 1000, n]); } }).observe({ type: 'layout-shift', buffered: true }); t.cls = true; } catch (_) { t.cls = false; }
};

// ── Dans la page : P2, P6, P7, P8 sur ce qui est À L'ÉCRAN. ──
function controle() {
  const out = { blanc: null, sousBarre: [], sousEncoche: [], coupes: [], superposes: [], petites: [], nCibles: 0 };
  const g = document.querySelector('[data-garde-ecran], [data-garde-morceau]');
  const coque = document.querySelector('.vrm-app-shell, .n-coque');
  if (g) out.blanc = 'garde-fou ' + (g.getAttribute('data-garde-ecran') || g.getAttribute('data-garde-morceau') || '?');
  else if (!coque) out.blanc = 'aucune coque : ' + (document.body.innerText || '').slice(0, 80).replace(/\s+/g, ' ');
  else if ((document.body.innerText || '').replace(/\s+/g, '').length < 40 && ![...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((d) => d.getBoundingClientRect().height > 200 && d.querySelector('input, button'))) out.blanc = 'écran presque vide';   // (18 déc.) une feuille modale plein écran (le scanner sans caméra : une phrase, sa saisie) n'est pas un écran vide
  // vu = peint à l'écran : ni caché, ni rogné par un ancêtre (overflow, clip-path « inset(50%) » des textes pour lecteur d'écran)
  const vis = (el) => {
    const c = getComputedStyle(el); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < 0.05) return false;
    // (18 déc.) le contenu d'un <details> FERMÉ garde ses boîtes mais n'est pas peint (content-visibility du navigateur) :
    // l'interrupteur « Colis en danger » des Paramètres → Notifications passait pour « sous la barre du bas ».
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) return false;
    const r = el.getBoundingClientRect(); if (!(r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return false;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const ca = getComputedStyle(a); if (parseFloat(ca.opacity) < 0.05) return false;
      if (/inset\(50%/.test(ca.clipPath) || (ca.overflow !== 'visible' && ca.overflow !== '')) { const q = a.getBoundingClientRect(); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) < 2 || Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) < 2 || /inset\(50%/.test(ca.clipPath)) return false; }
    }
    return true;
  };
  // la couche d'un élément : son ancêtre fixe / collé (barre, pied) — ce qui défile DESSOUS n'est pas « superposé »
  const couche = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === 'fixed' || p === 'sticky') return a; } return null; };
  const nom = (el) => ((el.getAttribute('aria-label') || el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 32)) || el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0];
  const barre = document.querySelector('.n-onglets, .vrm-tabbar');
  const rb = barre && vis(barre) ? barre.getBoundingClientRect() : null;
  const tete = document.querySelector('.n-coque-tete, .n-tete-coque, [data-n-coque-tete]');
  const feuille = [...document.querySelectorAll('[role="dialog"], .vrm-fs, .n-feuille, .n-poussee, [data-n-recherche-ouverte]')].filter(vis).pop() || null;
  const racine = feuille || document;
  const cibles = [...racine.querySelectorAll('button, a[href], [role="button"], input:not([type=hidden]), select, summary, [role="tab"]')].filter((el) => vis(el) && !el.closest('[aria-hidden="true"], [inert]'));
  out.nCibles = cibles.length;
  for (const el of cibles) {
    const r = el.getBoundingClientRect();
    if (el.closest('.n-onglets, .vrm-tabbar')) continue;
    const cx = Math.min(innerWidth - 1, Math.max(1, (r.left + r.right) / 2)), cy = Math.min(innerHeight - 1, Math.max(1, (r.top + r.bottom) / 2));
    const h = document.elementFromPoint(cx, cy);
    const atteint = !!h && (h === el || el.contains(h) || h.contains(el));
    // P6 : son centre tombe sur la barre du bas (rien de touchable dessous) — hors feuille
    if (window.__piBas && !feuille && rb && cy > rb.top + 1 && !atteint && h && barre.contains(h)) out.sousBarre.push(`« ${nom(el)} » [${Math.round(r.top)}→${Math.round(r.bottom)}]`);
    // P8 : la cible (une case à cocher native se juge sur son étiquette)
    if (el.matches('input[type=checkbox], input[type=radio]') && el.closest('label')) continue;
    // la zone TOUCHABLE (une ::before / ::after élargie compte) : sondée au doigt, à 21 px de part et d'autre du centre
    if (atteint && (r.height < 43.5 || r.width < 43.5)) {
      const touche = (x, y) => { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true; const q = document.elementFromPoint(x, y); return !!q && (q === el || el.contains(q)); };
      const h = r.height >= 43.5 || (touche(cx, cy - 21) && touche(cx, cy + 21));
      const w = r.width >= 43.5 || (touche(cx - 21, cy) && touche(cx + 21, cy));
      if (!h || !w) out.petites.push(`« ${nom(el)} » ${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  }
  // P6 bis : l'encoche (env(safe-area-inset-top) — 0 sous Chromium, réelle sur iPhone) : la tête de l'app la porte
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--n-sat') || '0') || 0;
  if (sat) for (const el of cibles) { const r = el.getBoundingClientRect(); if (r.top < sat - 1 && r.bottom > 0) out.sousEncoche.push(nom(el)); }
  // P7 : texte coupé (déborde sans points de suspension) ; deux textes peints au même endroit
  const feuilles = [];
  for (const el of racine.querySelectorAll('body *, :scope *')) {
    if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(el) || el.closest('[aria-hidden="true"], svg, .n-onglets')) continue;
    const c = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(c.overflowX) && c.textOverflow !== 'ellipsis' && !/^(auto|scroll)$/.test(c.overflowX) && el.clientWidth > 0) out.coupes.push(`« ${(el.innerText || '').trim().slice(0, 30)} » ${el.scrollWidth}>${el.clientWidth}`);
    // (18 déc.) le texte PEINT : un nom tronqué (overflow hidden + « … ») ne se peint pas au-delà de sa boîte ; sa partie
    // rognée n'est pas « superposée » au voisin. La découpe = les boîtes de l'élément et de ses ancêtres qui rognent.
    let clip = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9 };
    for (let a = el; a && a !== document.body; a = a.parentElement) { const ca = a === el ? c : getComputedStyle(a); if (/hidden|clip/.test(ca.overflowX) || /hidden|clip/.test(ca.overflowY)) { const q = a.getBoundingClientRect(); clip = { left: Math.max(clip.left, q.left), top: Math.max(clip.top, q.top), right: Math.min(clip.right, q.right), bottom: Math.min(clip.bottom, q.bottom) }; } }
    const rng = document.createRange(); rng.selectNodeContents(el);
    const rr = [...rng.getClientRects()].map((x) => { const l = Math.max(x.left, clip.left), t = Math.max(x.top, clip.top), r = Math.min(x.right, clip.right), b = Math.min(x.bottom, clip.bottom); return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; }).filter((x) => x.width > 2 && x.height > 2);
    for (const x of rr) feuilles.push({ el, r: x });
    if (feuilles.length > 600) break;
  }
  for (let i = 0; i < feuilles.length; i++) for (let j = i + 1; j < feuilles.length; j++) {
    const a = feuilles[i], b = feuilles[j];
    if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || couche(a.el) !== couche(b.el)) continue;
    if (!(a.el.innerText || '').trim() || !(b.el.innerText || '').trim()) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 6 && h > Math.min(a.r.height, b.r.height) * 0.45) { out.superposes.push(`« ${(a.el.innerText || '').trim().slice(0, 20)} » × « ${(b.el.innerText || '').trim().slice(0, 20)} »`); if (out.superposes.length > 6) break; }
  }
  out.docW = document.documentElement.scrollWidth; out.vw = innerWidth;
  return out;
}

const rapport = [];
let ROUGES = 0;
const dit = (ok, quoi, detail = '') => { if (!ok) ROUGES++; const l = `${ok ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`; rapport.push(l); console.log('   ' + l); };
const note = (quoi) => { rapport.push('ℹ️  ' + quoi); console.log('   ℹ️  ' + quoi); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  // Les lectures de la base passent par LENT (réseau lent) — même enveloppe que stabilite-iphone.cjs.
  const np = nav.newContext.bind(nav);
  nav.newContext = async (o) => {
    const ctx = await np({ ...o, userAgent: IPHONE.userAgent, viewport: { width: 390, height: 844 }, isMobile: !/webkit/.test(NAVIGATEUR) || IPHONE.isMobile, hasTouch: true, serviceWorkers: 'block' });
    const npg = ctx.newPage.bind(ctx);
    ctx.newPage = async (...x) => {
      const pg = await npg(...x); const r0 = pg.route.bind(pg);
      pg.route = (url, h, ...y) => r0(url, async (route, req) => { if (LENT.ms && /\/rest\/v1\/|\/api\//.test(route.request().url())) await new Promise((ok) => setTimeout(ok, LENT.ms)); return h(route, req); }, ...y);
      await pg.addInitScript(TEMOIN);
      return pg;
    };
    return ctx;
  };
  try {
    for (const th of THEMES) {
      console.log(`\n── ${NAVIGATEUR} · 390 tactile · ${th}`);
      const o = await P.ouvrir(nav, { W: 390, sombre: th === 'sombre', b: base(), url: '/?tab=journee', api: apiBanc, dsf: 2 });
      const pg = o.pg;
      const sonde=()=>{ if(window.__son) return; window.__son=1;  const t0=performance.now(); let d=''; const f=()=>{ const A=document.querySelector('[data-attente-ecran]'); const C=document.querySelector('.vrm-main [data-carte-attend]'); const k=[(document.querySelector('.vrm-main')||{dataset:{}}).dataset.ecran, A&&A.dataset.attenteEcran, A&&A.dataset.attente, 'manque='+(A&&A.dataset.attenteManque), 'carte='+(C&&C.dataset.carteAttend), 'cours='+!!document.querySelector('[data-en-cours]'),'onglet='+((document.querySelector('.n-onglet[aria-current="page"]')||{dataset:{}}).dataset.nOnglet),'rangs='+[...document.querySelectorAll('.vrm-main [data-vn-rang] .n-v3-ligne-corps')].filter(x=>!x.closest('[data-copie-ecran]')&&x.getBoundingClientRect().height>0).length,'rangsTous='+document.querySelectorAll('.vrm-main [data-vn-rang]').length,'os='+document.querySelectorAll('.vrm-main .n-os').length,'copie='+!!document.querySelector('[data-copie-ecran]'),'secours='+(window.__vrmSecoursOnglet||0),'perimes='+((window.__vrmPerimes||[]).slice(-3).join('+'))].join(' '); if(k!==d){d=k;console.log('SONDE '+Math.round(performance.now())+' '+k);} requestAnimationFrame(f); }; f(); };
      pg.on('console',(m)=>{ if(/^SONDE/.test(m.text())) console.log('      '+m.text()); }); await pg.addInitScript(sonde); await pg.reload();
      const consErr = [];
      pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon|status of 4\d\d|ERR_FAILED/i.test(m.text())) consErr.push(m.text().slice(0, 160)); });
      let n = 0, nErr = 0, nCons = 0;
      const ecran = () => pg.evaluate(() => (document.querySelector('.n-onglet[aria-current="page"]') || {}).getAttribute?.('data-n-onglet') || new URLSearchParams(location.search).get('tab'));
      const defile = () => pg.evaluate(() => { const se = document.scrollingElement; let best = se.scrollTop > 0 ? se : null; for (const el of document.querySelectorAll('.vrm-main, .vrm-main *, .n-coque *')) { if (el.scrollTop > 0 && el.clientHeight > innerHeight * 0.4) { best = el; break; } } return best ? Math.round(best.scrollTop) : 0; });
      const defiler = (y) => pg.evaluate((y) => { const se = document.scrollingElement; if (se.scrollHeight > se.clientHeight + 40) { se.scrollTop = y; return se.scrollTop; } for (const el of document.querySelectorAll('.vrm-main, .vrm-main *, .n-coque *')) { const c = getComputedStyle(el); if (/auto|scroll/.test(c.overflowY) && el.scrollHeight > el.clientHeight + 40 && el.clientHeight > innerHeight * 0.4) { el.scrollTop = y; return el.scrollTop; } } return 0; }, y);
      // Un geste : toucher, attendre l'état voulu, mesurer, regarder.
      const geste = async (nomEtape, faire, attendu, { capture = true, lent = SEUIL_MS } = {}) => {
        n++;
        // L'aide « VRM sur ton écran d'accueil » (Safari, une fois) : Julien la ferme d'un « Compris », le robot aussi.
        if (await pg.locator('[data-inst-geste="compris"]').isVisible().catch(() => false)) { await pg.locator('[data-inst-geste="compris"]').tap().catch(() => {}); await pg.waitForTimeout(300); note('aide « écran d’accueil » fermée (Compris)'); }
        await pg.evaluate(() => { window.__pi.sauts = []; window.__pi.toucher = performance.now(); const m = document.querySelector('.vrm-main, main'); window.__piAvant = m ? m.innerText.slice(0, 4000) : ''; });
        let ok = true;
        try { await faire(); } catch (e) { ok = false; dit(false, `${nomEtape} : le geste échoue`, String(e.message || e).split('\n')[0].slice(0, 140)); }
        let ms = null;
        if (ok && attendu) {
          try { await pg.waitForFunction(attendu.f, attendu.a, { timeout: Math.max(8000, lent + 2000), polling: 'raf' }); ms = Math.round(await pg.evaluate(() => performance.now() - window.__pi.toucher)); }
          catch (_) { ok = false; dit(false, `${nomEtape} : rien ne se passe (P3)`, attendu.quoi || ''); }
        }
        // P10 : rouge en CI (machine à soi) ; sur une machine partagée (charge > 1 par cœur), rapporté seulement.
        if (ok && ms != null) { if (ms <= lent) dit(true, `${nomEtape} : visible en ${ms} ms (P10)`); else if (STRICT) dit(false, `${nomEtape} : visible en ${ms} ms (P10)`, `> ${lent} ms`); else note(`${nomEtape} : visible en ${ms} ms (P10, > ${lent} ms — machine chargée : ${CHARGE})`); }
        await pg.waitForTimeout(700);
        const c = await pg.evaluate(controle);
        const sauts = await pg.evaluate(() => window.__pi.sauts.reduce((s, x) => s + x[1], 0));
        const qui = await pg.evaluate(() => window.__pi.sauts.slice().sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[1] + ' ' + x[2]).join(' ; '));
        const fichier = path.join(SHOTS, `${NAVIGATEUR}-${th}-${String(n).padStart(2, '0')}-${nomEtape.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`);
        if (capture) await pg.screenshot({ path: fichier }).catch(() => {});
        // Deux bruits de WebKit qui ne sont pas des erreurs de l'app : l'avis « ResizeObserver loop… » (Chromium ne le rend pas en `pageerror`), et,
        // au RECHARGEMENT seul, les lectures en vol que Safari coupe (« due to access control checks », voir journee-coherence). Tout le reste compte.
        const neuves = o.erreurs.slice(nErr).filter((x) => !/^ResizeObserver loop/.test(String(x)) && !(nomEtape === 'lent-recharge' && /due to access control checks/.test(String(x)))); nErr = o.erreurs.length;
        if (neuves.length) dit(false, `${nomEtape} : erreur JS (P1)`, neuves.join(' | '));
        if (consErr.length > nCons) { note(`${nomEtape} : console.error ${consErr.slice(nCons).join(' | ')}`); nCons = consErr.length; }
        if (c.blanc) dit(false, `${nomEtape} : écran blanc (P2)`, c.blanc);
        if (c.docW > c.vw + 1) dit(false, `${nomEtape} : la page déborde de côté`, `${c.docW} > ${c.vw}`);
        if (c.sousBarre.length) dit(false, `${nomEtape} : sous la barre du bas (P6)`, c.sousBarre.slice(0, 3).join(', '));
        if (c.sousEncoche.length) dit(false, `${nomEtape} : sous l'encoche (P6)`, c.sousEncoche.slice(0, 3).join(', '));
        if (c.coupes.length) dit(false, `${nomEtape} : texte coupé (P7)`, c.coupes.slice(0, 3).join(', '));
        if (c.superposes.length) dit(false, `${nomEtape} : textes superposés (P7)`, c.superposes.slice(0, 3).join(', '));
        if (c.petites.length) { const l = `${nomEtape} : ${c.petites.length} cible(s) < 44 px (P8)`; if (c.petites.length > CIBLES_MAX) note(l + ' — ' + c.petites.slice(0, 4).join(', ')); }
        if (sauts > 0.1) { const l = `${nomEtape} : la mise en page saute (P9)`; if (SAUTS_CONNUS.test(nomEtape)) note(`CONNU, pas corrigé — ${l} · CLS ${sauts.toFixed(3)} · ${qui}`); else dit(false, l, `CLS ${sauts.toFixed(3)} · ${qui}`); }
        return { ok, ms, c, fichier };
      };
      const tap = (sel) => async () => { const l = pg.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.tap({ timeout: 4000 }); };
      // (18 déc.) Annonces n'est « là » qu'avec ses lignes : la liste attend la numérotation des annonces neuves (src/numerotationEtat.js,
      // borne de 8 s VOULUE le 8 déc. : rien ne bouge au chargement) — d'où son budget de 9 s, dit à part.
      const LENT_ANNONCES = 9000;
      // ⚠️⚠️ (23 déc., Julien : « comme sur Boursorama […] quand on clique dessus, on a annonces, achats, ventes […] remplacé par les onglets » ;
      // CLAUDE.md §3 « Onglets de site ») LA BARRE A DEUX NIVEAUX : Aujourd'hui · Vinted · eBay · Stock · Argent ; toucher un site la
      // remplace par la sienne ; « ‹ » ramène au niveau 1. `surBarre(id)` = SES touchers pour arriver à l'onglet, au doigt, l'un après
      // l'autre ; le chronomètre (P10) part au DERNIER toucher (celui qui ouvre l'écran), les autres sont jugés par `onglet-vinted`.
      const DE_VINTED = ['annonces', 'ventes', 'achats', 'messages', 'favoris'];
      const oSel = (id) => `.n-onglet[data-n-onglet="${id}"]`;
      const present = (sel) => pg.locator(sel).first().isVisible().catch(() => false);
      const surBarre = (id) => async () => {
        const deVinted = DE_VINTED.includes(id);
        if (!(await present(oSel(id))) || (deVinted && !(await present(oSel('achats'))))) {
          if (!(await present(oSel('journee')))) { await pg.locator('[data-esp-retour]').first().tap({ timeout: 4000 }); await pg.locator(oSel('journee')).first().waitFor({ state: 'visible', timeout: 6000 }); await pg.waitForTimeout(400); }
          if (deVinted) { await pg.locator(oSel('vinted')).first().tap({ timeout: 4000 }); await pg.locator(oSel(id)).first().waitFor({ state: 'visible', timeout: 6000 }); await pg.waitForTimeout(600); }
        }
        await pg.evaluate(() => { window.__pi.toucher = performance.now(); });
        await tap(oSel(id))();
      };
      // Un site : SA barre est là, un de SES onglets est allumé.
      const surSite = (site) => ({ quoi: `l'espace ${site} ouvert`, f: (site) => (document.querySelector('[data-esp-bandeau]') || { getAttribute: () => '' }).getAttribute('data-esp-bandeau') === site && !!document.querySelector('.n-onglet[aria-current="page"]') && !document.querySelector('.n-onglet[data-n-onglet="journee"]') && !document.querySelector('[data-en-cours]'), a: site });
      const annoncesListees = { quoi: 'les annonces listées', f: () => !!document.querySelector('.n-onglet[data-n-onglet="annonces"][aria-current="page"]') && document.querySelectorAll('.vrm-main .n-ar-corps').length > 3 };
      // (1er janv. 2027) L'onglet s'allume AVANT que son écran arrive : sur une machine lente le banc défilait l'écran d'AVANT et comparait deux
      // écrans (« 260 → 42 »). Ventes n'est « là » qu'avec SES lignes, prêtes, hors copie — le délai P10 compte donc jusqu'à elles.
      const ventesListees = { quoi: 'les ventes listées', f: () => !!document.querySelector('.n-onglet[data-n-onglet="ventes"][aria-current="page"]') && !document.querySelector('[data-en-cours]') && [...document.querySelectorAll('.vrm-main [data-vn-rang] .n-v3-ligne-corps')].filter((x) => !x.closest('[data-copie-ecran]') && x.getBoundingClientRect().height > 0).length > 2 };
      const surOnglet = (id) => ({ quoi: `onglet ${id} actif`, f: (id) => !!document.querySelector(`.n-onglet[data-n-onglet="${id}"][aria-current="page"]`) && !!document.querySelector('.vrm-main, main') && !document.querySelector('[data-en-cours]'), a: id });
      const feuilleOuverte = { quoi: 'une feuille ouverte', f: () => [...document.querySelectorAll('[role="dialog"], .vrm-fs, .n-feuille, .n-poussee, [data-n-recherche-ouverte]')].some((d) => { const r = d.getBoundingClientRect(); return r.width > 100 && r.height > 100 && getComputedStyle(d).visibility !== 'hidden'; }) };
      const aucuneFeuille = { quoi: 'feuille fermée', f: () => ![...document.querySelectorAll('[role="dialog"][aria-modal="true"], .vrm-fs, .n-feuille, .n-poussee, [data-n-recherche-ouverte]')].some((d) => { const r = d.getBoundingClientRect(); return r.width > 100 && r.height > 100 && getComputedStyle(d).visibility !== 'hidden'; }) };
      // P4 : le « retour » (geste d'iOS = history.back) ferme la feuille et reste dans VRM, sur l'écran.
      const retour = async (nomEtape, ecranAttendu, yAvant) => {
        const url0 = pg.url();
        const r = await geste(nomEtape, () => pg.goBack({ timeout: 3000 }).catch(() => null), ecranAttendu ? aucuneFeuille : change);
        const dans = /localhost|127\.0\.0\.1/.test(pg.url()) && pg.url() !== 'about:blank';
        const e = await ecran();
        if (!dans) { await pg.goForward().catch(() => {}); await pg.waitForTimeout(1500); }
        dit(dans && (!ecranAttendu || e === ecranAttendu), `${nomEtape} : le retour reste dans VRM, sur ${ecranAttendu} (P4)`, `écran ${e} · ${dans ? 'dans VRM' : 'SORTI : ' + pg.url()}${url0 === pg.url() ? '' : ''}`);
        if (yAvant != null) { const y = await defile(); dit(Math.abs(y - yAvant) <= 40, `${nomEtape} : la liste est restée où elle était (P5)`, `${yAvant} → ${y}`); }
        return r;
      };

      // Défilé tout en bas : le dernier contenu touchable reste au-dessus de la barre (P6), puis remonté.
      const basDePage = async (nomEtape) => {
        // Une liste qui se complète en défilant (Messages, Annonces) : jusqu'au VRAI bas, la position ET le contenu ne bougent plus, trois fois de suite (20 tours au plus ; machine chargée : la suite arrive tard).
        for (let k = 0, y0 = -1, h0 = -1, pareils = 0; k < 20 && pareils < 3; k++) { await defiler(999999); await pg.waitForTimeout(500); const y = await defile(), h = await pg.evaluate(() => document.querySelectorAll('.vrm-main *').length); if (y === y0 && h === h0) pareils++; else pareils = 0; y0 = y; h0 = h; }
        await pg.evaluate(() => { window.__piBas = true; });
        await geste(`${nomEtape}-bas`, async () => {}, null);
        await pg.evaluate(() => { window.__piBas = false; });
        await defiler(0); await pg.waitForTimeout(200);
      };
      // Toucher une LIGNE d'une liste par son titre (le haut-gauche de la ligne : le centre porte parfois un bouton).
      const tapLigne = (sel, rang) => async () => {
        const l = pg.locator(sel);
        const i = await pg.evaluate(([sel, rang]) => { const t = [...document.querySelectorAll(sel)]; const k = t.findIndex((x, j) => j >= rang && x.getBoundingClientRect().top > 160 && x.getBoundingClientRect().bottom < innerHeight - 200); return k < 0 ? rang : k; }, [sel, rang]);
        await l.nth(i).tap({ timeout: 4000, position: { x: 90, y: 12 } });
      };
      const change = { quoi: "l'écran a changé", f: () => { const m = document.querySelector('.vrm-main, main'); return !!m && m.innerText.slice(0, 4000) !== window.__piAvant && m.innerText.trim().length > 40; } };
      const feuillePresente = () => pg.evaluate(feuilleOuverte.f);

      // 1. Ouvrir l'app (le premier écran prêt)
      await geste('ouvrir', async () => {}, surOnglet('journee'), { lent: 8000 });
      await P.pret(pg);
      // Les sites PROUVÉS entrent dans la barre quand ils sont lus : on l'attend (20 s au plus) — jamais là ⇒ rouge dans le contrôle de la barre.
      await pg.locator(oSel('vinted')).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
      // 2. Aujourd'hui, jusqu'en bas
      await basDePage('aujourdhui');
      // 3. Chaque onglet du bas (et chaque écran jusqu'en bas)
      const onglets = await pg.evaluate(() => [...document.querySelectorAll('.n-onglet')].map((x) => x.getAttribute('data-n-onglet')));
      dit(onglets[0] === 'journee' && ['vinted', 'garage', 'compta'].every((x) => onglets.includes(x)) && !onglets.some((x) => DE_VINTED.includes(x) || x === 'paires'), 'la barre du niveau 1 : Aujourd’hui · les sites · Stock · Argent, aucun écran mélangé', onglets.join(' · '));
      const estSite = (id) => ['vinted', 'ebay', 'leboncoin', 'vestiaire'].includes(id);
      for (const id of [...onglets.slice(1), onglets[0]]) {
        await geste(`onglet-${id}`, surBarre(id), estSite(id) ? surSite(id) : surOnglet(id), id === 'vinted' ? { lent: LENT_ANNONCES } : {}); await basDePage(`onglet-${id}`);
        // Chaque onglet du site, comme chaque onglet de la barre.
        if (id === 'vinted') { const siens = await pg.evaluate(() => [...document.querySelectorAll('.n-onglet')].map((x) => x.getAttribute('data-n-onglet'))); dit(DE_VINTED.every((x) => siens.includes(x)), 'Vinted remplace la barre : Annonces · Ventes · Achats · Messages · Favoris', siens.join(' · '));
          for (const v of [...DE_VINTED.slice(1), 'annonces']) { await geste(`onglet-vinted-${v}`, surBarre(v), v === 'annonces' ? annoncesListees : surOnglet(v), v === 'annonces' ? { lent: LENT_ANNONCES } : {}); await basDePage(`onglet-vinted-${v}`); } }
      }
      // 4. Une vente, puis retour ; imprimer
      await geste('ventes', surBarre('ventes'), ventesListees, { capture: false });
      await defiler(260); await pg.waitForTimeout(300);
      const yVentes = await defile();
      const v = await geste('vente-ouverte', tapLigne('.vrm-main [data-vn-rang] .n-v3-ligne-corps', 2), feuilleOuverte);
      if (v.ok) await retour('vente-retour', 'ventes', yVentes);
      await defiler(0);
      await pg.evaluate(() => { window.__piImpr = 0; const o = window.open; window.open = (...a) => { window.__piImpr++; return o ? o.apply(window, a) : null; }; window.print = () => { window.__piImpr++; }; });
      const im = await geste('imprimer', tap('[data-imprimer-prets]'), { quoi: 'un PDF, une impression ou une feuille', f: () => window.__piImpr > 0 || [...document.querySelectorAll('[role="dialog"], .vrm-fs, .n-feuille, .n-poussee, [data-n-recherche-ouverte]')].some((d) => d.getBoundingClientRect().height > 20) });
      if (im.ok && await feuillePresente()) await retour('imprimer-retour', 'ventes', null);
      // 5. Achats → À retirer → code en grand → retour
      await geste('achats', surBarre('achats'), surOnglet('achats'), { capture: false });
      // (18 déc.) Sur le téléphone, « À retirer » est une liste d'Achats ([data-av3-liste="retirer"]) : chaque ligne porte SON
      // code ([data-av-rangee-code]) et la toucher ouvre le code en grand (« Au comptoir », [data-gc]) ; le retour la ferme.
      const selLigneCode = '[data-av3-liste="retirer"] [data-av-rangee-code] .n-v3-ligne-corps';
      const ar = await geste('a-retirer', async () => { await pg.waitForSelector(selLigneCode, { timeout: 10000 }); }, { quoi: 'la liste « À retirer » avec ses codes', f: () => document.querySelectorAll('[data-av3-liste="retirer"] [data-av-rangee-code]').length >= 2 }, { lent: 8000 });
      if (ar.ok) {
        await pg.locator(selLigneCode).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(400);
        const yA = await defile();
        const code = await pg.locator(selLigneCode).first().evaluate((e) => e.closest('[data-av-rangee-code]').getAttribute('data-av-rangee-code'));
        const g = await geste('code-en-grand', tap(selLigneCode), { quoi: 'le code en grand', f: (code) => [...document.querySelectorAll('[data-gc]')].some((d) => d.getBoundingClientRect().height > 100 && (d.innerText || '').replace(/\s+/g, '').includes(code)), a: code });
        if (g.ok) {
          await retour('code-retour', 'achats', yA);
          dit(await pg.evaluate(() => ![...document.querySelectorAll('[data-gc]')].some((d) => d.getBoundingClientRect().height > 20)), 'code-retour : le code en grand est fermé (P4)');
        }
      }
      // 6. Annonces → une annonce → retour
      await geste('annonces', surBarre('annonces'), annoncesListees, { capture: false, lent: LENT_ANNONCES });
      await defiler(300); await pg.waitForTimeout(300);
      const yAnn = await defile();
      const an = await geste('annonce-ouverte', tapLigne('.vrm-main .n-ar-corps', 3), feuilleOuverte);
      if (an.ok) await retour('annonce-retour', 'annonces', yAnn);
      // 7. Argent → un mois → retour
      await geste('argent', surBarre('compta'), surOnglet('compta'), { capture: false });
      // (18 déc.) Argent v4 : trois segments (Résumé · Année · Déclarer) ; l'année porte les mois. On y va, on revient par « Résumé ».
      const am = await geste('argent-mois', tap('[data-section="annee"]'), change);
      if (am.ok) await geste('argent-resume', tap('[data-section="resume"]'), { quoi: 'le résumé', f: () => !!document.querySelector('[data-arg-panneau="vendu"], [data-argent-q="vendu"]') });
      // 8. Messages
      // (31 déc., v19 — Julien : « enlève le logo avec les messages en haut ») plus de rond Messages en tête : deux touchers, l'onglet du site puis Messages.
      await geste('journee-messages', surBarre('journee'), surOnglet('journee'), { capture: false });
      await geste('messages-site', tap('[data-n-onglets] [data-n1-site="vinted"]'), change, { capture: false });
      const ms = await geste('messages', tap('[data-n-onglets] [data-espace-onglet="messages"]'), change);
      if (ms.ok) { await basDePage('messages'); await defiler(0); }
      // 9. Paramètres : le menu, puis chaque section
      await geste('journee-menu', surBarre('journee'), surOnglet('journee'), { capture: false });
      const pm = await geste('menu', tap('[data-v4-grille-menu], [data-n-coque-plus]'), change);
      if (pm.ok) {
        await basDePage('menu');
        const pr = await geste('parametres', tap('[data-nav-entree="settings"]'), { quoi: 'les sections des Paramètres', f: () => document.querySelectorAll('[data-categorie-ouvrir]').length > 2 });
        const sections = pr.ok ? await pg.evaluate(() => [...document.querySelectorAll('[data-categorie-ouvrir]')].map((x) => x.getAttribute('data-categorie-ouvrir'))) : [];
        note(`Paramètres : ${sections.length} sections (${sections.join(', ')})`);
        // (27 déc.) Un cadre CACHÉ (« Nouveaux comptes » du propriétaire) chargeait une deuxième VRM dont les entrées d'historique prenaient le « retour ».
        const caches = await pg.evaluate(() => [...document.querySelectorAll('iframe[src]')].filter((f) => !f.getClientRects().length).map((f) => f.getAttribute('src').slice(0, 60)));
        dit(!caches.length, 'parametres : aucun cadre caché ne charge une page (P4)', caches.join(', '));
        for (const s of sections) {
          const r = await geste(`parametres-${s}`, tap(`[data-categorie-ouvrir="${s}"]`), change);
          if (r.ok) { await basDePage(`parametres-${s}`); await retour(`parametres-${s}-retour`, null, null); }
          if (!(await pg.locator(`[data-categorie-ouvrir="${s}"]`).count())) { dit(false, `parametres-${s} : le retour ne ramène pas aux sections (P4)`); break; }
        }
      }
      // 10. La loupe
      if (await feuillePresente()) await pg.goBack().catch(() => {});
      await surBarre('journee')().catch(() => {}); await pg.waitForTimeout(800);
      // (18 déc.) Sur le téléphone (v4), « chercher » depuis Aujourd'hui = le Scanner (maquette validée : pas de loupe sur
      // Aujourd'hui) ; il a sa saisie au clavier (N° de suivi). La loupe de la coque reste jouée là où elle existe.
      if (await pg.locator('[data-recherche-loupe]').first().isVisible().catch(() => false)) {
        const lp = await geste('loupe', tap('[data-recherche-loupe]'), { quoi: 'la recherche ouverte', f: () => !!document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) });
        if (lp.ok) {
          // P11 : une ligne « colis » de la loupe dit le NOM du transporteur, jamais son identifiant machine (« mondial_relay »)
          await pg.waitForSelector('[data-recherche-resultat="colis"]', { timeout: 5000 }).catch(() => {});
          const colis = await pg.evaluate(() => [...document.querySelectorAll('[data-recherche-resultat="colis"]')].map((x) => (x.innerText || '').split('\n')[0].trim()));
          dit(colis.length > 0 && colis.every((t) => !/_/.test(t) && !/^Colis [a-z]/.test(t)), 'loupe : chaque colis porte le nom de son transporteur (P11)', colis.join(' | '));
          await pg.keyboard.type('1205', { delay: 40 }).catch(() => {});
          await geste('loupe-resultat', async () => {}, { quoi: 'un résultat', f: () => /1205/.test(document.body.innerText.replace(/\D+/g, ' ')) });
          if (await pg.evaluate(() => !!document.querySelector('[data-n-recherche-ouverte]'))) await retour('loupe-retour', 'journee', null);
          dit(await pg.evaluate(() => !document.querySelector('[data-n-recherche-ouverte]')), 'loupe : le retour ferme la recherche (P4)');
        }
      } else {
        const sc = await geste('scanner', tap('[data-n-tete-scanner]'), { quoi: 'le scanner et sa saisie', f: () => !!document.querySelector('[data-scan-r-saisie]') && document.querySelector('[data-scan-r-saisie]').getBoundingClientRect().height > 20 });
        if (sc.ok) {
          await pg.locator('[data-scan-r-saisie]').fill('MR999000111');
          // la fiche s'ouvre seule après un instant (« Ouverture… ») : son texte est lu à l'instant où elle paraît
          // ; « Rester ici » est touché dans la foulée (la page le fait à l'image où il paraît) : sinon le colis s'ouvre de lui-même et le retour
          // serait jugé depuis Achats, jamais depuis le scanner.
          await pg.evaluate(() => { window.__piReste = 0; const f = () => { const b = document.querySelector('[data-scan-u-rester]'); if (b && b.getClientRects().length && window.__piFiche) { b.click(); window.__piReste = 1; return; } requestAnimationFrame(f); }; requestAnimationFrame(f); });
          await geste('scanner-resultat', tap('[data-scan-r-ok]'), { quoi: 'la fiche du colis', f: () => { const x = [...document.querySelectorAll('[data-scan-r-resultat]')].map((d) => d.innerText || '').join(' | '); if (document.querySelector('[data-scan-r-fiche]')) { window.__piFiche = x; return true; } return false; } });
          // P11 : la fiche ne montre jamais l'identifiant machine d'un transporteur (« mondial_relay »)
          const lu = await pg.evaluate(() => String(window.__piFiche || '').replace(/\s+/g, ' ').trim());
          dit(!!lu && !/mondial_relay|_relay|\bvinted_/i.test(lu), 'scanner : le colis porte le nom de son transporteur (P11)', lu.slice(0, 120));
          dit(await pg.evaluate(() => window.__piReste === 1 && !!document.querySelector('[data-scan-r-fiche]') && !document.querySelector('[data-scan-u-rester]')), 'scanner : « Rester ici » garde la fiche, le colis ne s’ouvre pas seul');
          await retour('scanner-retour', 'journee', null);
          dit(await pg.evaluate(() => !document.querySelector('[data-scan-r-saisie]')), 'scanner : le retour ferme le scanner (P4)');
        }
      }
      // 11. Tourner
      await geste('paysage', () => pg.setViewportSize({ width: 844, height: 390 }), null);
      await geste('portrait', () => pg.setViewportSize({ width: 390, height: 844 }), null);
      // 12. Quitter l'app (arrière-plan) puis revenir
      await geste('ventes-avant-arriere-plan', surBarre('ventes'), ventesListees, { capture: false });
      await defiler(300); await pg.waitForTimeout(300);
      const yQ = await defile();
      // (1er janv. 2027) Ce rouge (300 → 354) ne vient que sous WebKit, une fois sur quatre : le banc nomme ce qui a changé de hauteur au-dessus.
      const blocs = () => pg.evaluate(() => { const v = document.querySelector('.vrm-main [data-vn]') || document.querySelector('.vrm-main'); const o = []; const voir = (e, p) => { for (const c of e.children) { const r = c.getBoundingClientRect(), nom = p + '>' + (Object.keys(c.dataset)[0] || String(c.className || c.localName).split(' ')[0]); if (r.height > 260) voir(c, nom.slice(-60)); else if (r.top < 420) o.push(nom.slice(-70) + ':' + Math.round(r.height)); } }; if (v) voir(v, ''); return o; }).catch(() => []);
      const bQ = await blocs();
      await geste('arriere-plan', () => pg.evaluate(async () => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
        await new Promise((r) => setTimeout(r, 1500));
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        window.__pi.toucher = performance.now(); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('focus'));
      }), surOnglet('ventes'));
      { const y = await defile(), ok = Math.abs(y - yQ) <= 40, b = ok ? [] : await blocs(); dit(ok, 'arrière-plan : de retour au même endroit (P5)', `${yQ} → ${y}${ok ? '' : ' · arrivé : ' + (b.filter((x) => !bQ.includes(x)).join(' , ') || 'rien') + ' · parti : ' + (bQ.filter((x) => !b.includes(x)).join(' , ') || 'rien')}`); }
      // 13. Réseau lent (3 s par lecture) : chaque onglet reste dessiné pendant le chargement
      LENT.ms = 3000;
      await geste('lent-recharge', () => pg.reload({ waitUntil: 'domcontentloaded' }), { quoi: 'la coque dessinée', f: () => !!document.querySelector('.n-onglets') }, { lent: LENT.ms + 1500 });
      for (const id of ['achats', 'compta', 'journee']) await geste(`lent-${id}`, surBarre(id), surOnglet(id));
      LENT.ms = 0;
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  const rouges = rapport.filter((l) => l.startsWith('❌'));
  console.log(`\n${rouges.length ? '❌' : '✅'} parcours iPhone (${NAVIGATEUR}) : ${rouges.length} rouge(s) — captures : ${SHOTS}`);
  for (const l of rouges) console.log('   ' + l);
  if (rouges.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
