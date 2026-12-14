// ════════════════════════════════════════════════════════════════════════════
//  BANC « RIEN NE BOUGE » (9 déc. — Julien : « que le chargement des infos ne fasse pas bouger les boutons, que tout
//  soit fluide » ; « tout fixe pour tous les utilisateurs, la taille ne bouge pas, comme une application classique »).
//
//    node scripts/bancs/rien-ne-bouge.cjs [dist]
//    LARGEURS=390,1512 · BASES=vide,normal,mille · ECRANS=journee,ventes,… · PARAMETRES=0|categories|tout (défaut tout)
//    OUVERTURES=neuf,2e · TEMOIN=1 (une bande glissée après la 1re image : doit être rouge) · SEUIL=0.5 (px) · SHOTS=<dossier> (captures « tenu » et « final ») · JSON=<fichier> · DETAIL=6 · BANC_PORT
//
//  Pour chaque écran (les onglets et les écrans de « Plus ») et chaque page de Paramètres (chaque catégorie, chaque
//  sous-page), à 390 TACTILE et à 1512, avec trois comptes servis — VIDE (un vendeur qui arrive), NORMAL (3 comptes),
//  MILLE (1 000 annonces, 1 000 ventes, 600 achats) — toutes données INVENTÉES :
//    1. les réponses de la base (`/rest/v1`) et des routes (`/api`) sont TENUES (aucune ne part) ;
//    2. la PREMIÈRE IMAGE de l'écran (l'écran de démarrage parti, `.vrm-main` peint ; pour une page de Paramètres : la
//       page ouverte) : chaque bouton, pilule, tuile, en-tête, barre (haut, bas, latérale), rangée et titre visible est
//       relevé (position et taille) ;
//    3. les réponses sont RELÂCHÉES (un geste, jamais un délai fixe : tout ce qui était tenu part d'un coup) ; on attend
//       le calme (aucune requête pendant 2,5 s) ;
//    4. à CHAQUE image entre les deux, chaque élément relevé est remesuré : un écart > SEUIL px (x, y, largeur ou
//       hauteur) est ROUGE ; un élément remonté (même signature, unique avant et après) est comparé à l'état final ;
//    5. `PerformanceObserver('layout-shift')` après la première image : la somme doit être 0.
//  Mouvement réduit (`reducedMotion: 'reduce'`) : une animation voulue n'est pas un décalage ; ce qu'on juge est la
//  MISE EN PAGE. Aucun défilement, aucun toucher pendant la mesure : tout ce qui bouge bouge TOUT SEUL.
//  Un banc ne meurt pas, il rapporte : chaque écran dit combien d'éléments il a suivis (moins de 5 ⇒ rouge, il ne
//  mesurerait rien) et les pires écarts, avec leur élément.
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
const BASES = liste('BASES', 'vide,normal,mille');
const ECRANS = liste('ECRANS', 'journee,ventes,annonces,achats,messages,garage,cat_bord,emails,argent,stats,settings,extension,communaute');
const PARAMETRES = String(process.env.PARAMETRES || 'tout');
const OUVERTURES = liste('OUVERTURES', 'neuf,2e');   // `2e` seul : la 1re ouverture fabrique la copie sans être jugée
const SEUIL = Number(process.env.SEUIL || 0.5);
const DETAIL = Number(process.env.DETAIL || 6);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-rien-ne-bouge');
const CALME_MS = 2500, MAX_TENU_MS = 15000, MAX_CALME_MS = 40000;
fs.mkdirSync(SHOTS, { recursive: true });

const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000b9';
const SESSION = { access_token: 'jeton-rnb', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', totp: [], user_metadata: { full_name: 'Camille Exemple' } } };

// ── Les trois comptes (inventés) ──
const AT = '2026-11-01T10:00:00.000Z';
const drapeaux = (m) => Object.assign(m, {
  vrm_bienvenue_vue: { at: AT }, vrm_visite_vue: { at: AT }, vrm_je_vends: { choix: 'sneakers', at: AT },
  vrm_configuration: { etat: 'fait', at: AT, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay'], at: AT },
  vrm_parcours: { etat: 'fini', at: AT }, vrm_bilan_minute: { vu: AT, fin: 'vu' },
});
function avecExtension(b) {
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.501.0', code: '5.501.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  return b;
}
const FABRIQUES = {
  vide: () => ({ accounts: [], rows: [], main: [{ id: 'main', data: drapeaux({}) }] }),
  normal: () => { const b = fabriquer({ comptes: 3 }); drapeaux(b.main[0].data); return avecExtension(b); },
  mille: () => { const b = fabriquer({ comptes: 3, annonces: 1000, ventes: 1000, achats: 600 }); drapeaux(b.main[0].data); return avecExtension(b); },
};

// ── Le serveur de dist/ ──
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const vignette = (u) => { let h = 0; for (const c of String(u)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},25%,80%)"/></svg>`; };

// ── Dans la page, avant tout script : le relevé ──
function sonde() {
  const S = { debut: null, suivis: [], shifts: [], images: 0, armer: null };
  window.__rnb = S;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.shifts.push({ t: e.startTime, v: e.value, src: (e.sources || []).slice(0, 3).map((s) => { const n = s.node; if (!n || n.nodeType !== 1) return n ? '#texte' : '?'; const a = s.previousRect, b = s.currentRect; const txt = (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24); return n.localName + (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (txt ? ` « ${txt} »` : '') + (a && b ? ` x${Math.round(a.x)}→${Math.round(b.x)} y${Math.round(a.y)}→${Math.round(b.y)} w${Math.round(a.width)}→${Math.round(b.width)} h${Math.round(a.height)}→${Math.round(b.height)}` : ''); }).join(' | ') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const SEL = ['button', '[role="button"]', '[role="tab"]', '[role="switch"]', 'a[href]', 'input', 'select', 'textarea', 'nav', 'header', 'h1', 'h2', 'h3', 'li',
    '.n-onglets', '.n-onglet', '.n-barre', '.n-barre-titre', '.n-laterale', '.n-tuile', '.n-rangee', '.n-groupe-tete', '.n-pastille', '.n-puce', '.n-segmente', '.n-segmente-choix',
    '[class*="pilule"]', '[class*="tuile"]', '[class*="rangee"]', '[class*="chip"]', '[class*="pastille"]', '[data-fiche-ligne]', '[data-n-onglet]', '.sb-touche', '.sb-rond', '.sb-btn-plein', '.sb-lien'].join(',');
  const nom = (el) => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 1).map((a) => `[${a.name}${a.value && a.value.length < 20 ? '=' + a.value : ''}]`).join('');
    const t = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    return `${el.localName}${c ? '.' + c : ''}${d}${t ? ' « ' + t + ' »' : ''}`;
  };
  const signature = (el) => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter((x) => x && !/actif|active|on$|charge|attente|sq|os$|skeleton|pret|vide/i.test(x)).sort().join('.') : '';
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-') && !/attente|charge|etat|pret|n$/.test(a.name)).map((a) => a.name).sort().join(',');
    return `${el.localName}|${c}|${d}|${el.getAttribute('aria-label') || ''}|${(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)}`;
  };
  const visible = (el, r) => {
    if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    // La copie d'écran (inerte, `aria-hidden`) se VOIT : elle est suivie comme le reste.
    if (el.closest('#vrm-demarrage, [hidden], .vrm-attente-cache')) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    return true;
  };
  // La première image : l'écran de démarrage parti et l'écran peint (ou le signal `armer` posé par le banc).
  const premiere = () => {
    if (S.armer) return S.armer();
    return !document.getElementById('vrm-demarrage') && !!document.querySelector('.vrm-main');
  };
  const relever = () => {
    const out = [];
    for (const el of document.querySelectorAll(SEL)) {
      if (out.length > 900) break;
      const r = el.getBoundingClientRect(); if (!visible(el, r)) continue;
      out.push({ el, nom: nom(el), sig: signature(el), r0: [r.left, r.top, r.width, r.height], pire: 0, quand: null, rPire: null, parti: false, cache: false });
    }
    return out;
  };
  S.relever = relever; S.signature = signature; S.visible = visible; S.nom = nom;
  const tour = () => {
    try {
      if (S.debut == null && premiere()) { S.debut = performance.now(); S.suivis = relever(); S.sy0 = scrollY; }
      else if (S.debut != null && !S.fige) {
        S.images++; if (Math.abs(scrollY - (S.sy0 || 0)) > Math.abs(S.syMax || 0)) S.syMax = scrollY - (S.sy0 || 0);
        for (const s of S.suivis) {
          if (!s.el.isConnected) { s.parti = true; continue; }
          const rs = s.el.getClientRects(); if (!rs.length) { s.cache = true; continue; }
          const r = s.el.getBoundingClientRect();
          const d = Math.max(Math.abs(r.left - s.r0[0]), Math.abs(r.top - s.r0[1]), Math.abs(r.width - s.r0[2]), Math.abs(r.height - s.r0[3]));
          if (d > s.pire) { s.pire = d; s.quand = Math.round(performance.now() - S.debut); s.rPire = [r.left, r.top, r.width, r.height]; }
        }
      }
    } catch (_) {}
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
  // Le bilan (appelé par le banc, état final).
  S.bilan = (seuil) => {
    S.fige = true;
    const final = relever();
    const parSigFinal = new Map(); for (const f of final) parSigFinal.set(f.sig, (parSigFinal.get(f.sig) || []).concat(f));
    const parSigAvant = new Map(); for (const s of S.suivis) parSigAvant.set(s.sig, (parSigAvant.get(s.sig) || 0) + 1);
    // 2e rang : la signature sans le texte (une copie d'écran remplacée par l'écran vrai, un chiffre qui change).
    const sans = (sig) => sig.split('|').slice(0, 4).join('|');
    const parSig2Final = new Map(); for (const f of final) parSig2Final.set(sans(f.sig), (parSig2Final.get(sans(f.sig)) || []).concat(f));
    const parSig2Avant = new Map(); for (const s of S.suivis) parSig2Avant.set(sans(s.sig), (parSig2Avant.get(sans(s.sig)) || 0) + 1);
    const bouges = []; let compares = 0;
    for (const s of S.suivis) {
      if (s.parti) {
        // Remonté : la même signature, unique avant et après ⇒ comparé à l'état final.
        let c = parSigFinal.get(s.sig);
        if (!(c && c.length === 1 && parSigAvant.get(s.sig) === 1)) { const c2 = parSig2Final.get(sans(s.sig)); c = c2 && c2.length === 1 && parSig2Avant.get(sans(s.sig)) === 1 ? c2 : null; }
        if (c && c.length === 1) {
          compares++;
          const r = c[0].r0; const d = Math.max(Math.abs(r[0] - s.r0[0]), Math.abs(r[1] - s.r0[1]), Math.abs(r[2] - s.r0[2]), Math.abs(r[3] - s.r0[3]));
          if (d > seuil) bouges.push({ nom: s.nom, remonte: true, d, avant: s.r0, apres: r, quand: null });
        }
        continue;
      }
      if (s.cache) continue;
      compares++;
      if (s.pire > seuil) bouges.push({ nom: s.nom, remonte: false, d: s.pire, avant: s.r0, apres: s.rPire, quand: s.quand });
    }
    // On ne garde que le plus haut qui bouge : un parent qui bouge entraîne ses enfants (rapporté une fois).
    const els = new Set(S.suivis.filter((s) => !s.parti && s.pire > seuil).map((s) => s.el));
    const racines = bouges.filter((b) => { const s = S.suivis.find((x) => x.nom === b.nom && (b.remonte ? x.parti : !x.parti)); if (!s || b.remonte) return true; let p = s.el.parentElement; while (p) { if (els.has(p)) return false; p = p.parentElement; } return true; });
    const shifts = S.shifts.filter((x) => S.debut != null && x.t >= S.debut);
    return { suivis: S.suivis.length, compares, images: S.images, bouges: bouges.length, racines: racines.sort((a, b) => b.d - a.d).slice(0, 40).map((b) => ({ ...b, avant: b.avant.map((v) => Math.round(v * 10) / 10), apres: b.apres ? b.apres.map((v) => Math.round(v * 10) / 10) : null, d: Math.round(b.d * 10) / 10 })), cls: shifts.reduce((a, x) => a + x.v, 0), shifts: shifts.slice(0, 8).map((x) => ({ t: Math.round(x.t - S.debut), v: Math.round(x.v * 10000) / 10000, src: x.src })), defile: scrollY - (S.sy0 || 0), doc: `défilement max ${Math.round(S.syMax || 0)} px · page ${document.documentElement.scrollHeight} px pour ${innerHeight}` };
  };
}

// ── La base servie, TENUE à la demande ──
function porte() {
  const P = { tenir: false, tenues: [], requetes: 0, derniere: Date.now() };
  P.relacher = () => { P.tenir = false; const t = P.tenues.splice(0); for (const f of t) f(); return t.length; };
  P.attendre = () => (P.tenir ? new Promise((ok) => P.tenues.push(ok)) : Promise.resolve());
  return P;
}
async function rest(route, b, P) {
  P.requetes++; P.derniere = Date.now();
  await P.attendre();
  P.derniere = Date.now();
  const req = route.request(), m = req.method();
  const u = decodeURIComponent(req.url());
  const j = (status, body, h = {}) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body }).catch(() => {});
  if (/\/rest\/v1\/rpc\//.test(u)) return j(200, 'null');
  if (m !== 'GET' && m !== 'HEAD') return j(m === 'POST' ? 201 : 200, m === 'PATCH' ? '[{"id":"main"}]' : '[]');
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(200, JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID }))));
  if (!/\/rest\/v1\/app_data/.test(u)) return j(200, '[]');
  const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
  const r = servir(lignes, decodeURIComponent(metaVersData(req.url())), req.headers());
  return j(200, JSON.stringify(r.body), { 'content-range': r.range || '0-0/0' });
}
async function api(route, P) {
  const u = route.request().url();
  // La vérification de la boutique ne se tient pas : elle garde l'écran de démarrage, pas un écran de l'app.
  if (/mode=confidentialite/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: UID }) }).catch(() => {});
  P.requetes++; P.derniere = Date.now();
  await P.attendre();
  P.derniere = Date.now();
  if (/mode=abonnement/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true, statut: 'active', configure: true }) }).catch(() => {});
  if (/mode=equipe/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }) }).catch(() => {});
  return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }).catch(() => {});
}

async function contexte(nav, W, b, P) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 }, deviceScaleFactor: 1 }),
    colorScheme: 'dark', reducedMotion: 'reduce', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.addInitScript((s) => {
    try {
      localStorage.setItem('vrm_banc_vends', '1');
      localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id);
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_aide_installation_vue', '1'); localStorage.setItem('vrm_langue', 'fr');
      // Le design de l'app, celui que Julien voit (sans lui, _garde-reseau.cjs sert le DOM d'avant le 17 nov.).
      localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_aide_installation', JSON.stringify({ vue: true, visites: 99 }));
    } catch (_) {}
  }, SESSION);
  await ctx.addInitScript(sonde);
  // TÉMOIN=1 : le contrôle du contrôle. 400 ms après la première image, une bande de 24 px est glissée en tête de l'écran :
  // le banc DOIT la voir (rouge). Un banc qui resterait vert ici ne mesurerait rien.
  if (process.env.TEMOIN === '1') await ctx.addInitScript(() => {
    const t = setInterval(() => {
      const S = window.__rnb; if (!S || S.debut == null) return; clearInterval(t);
      setTimeout(() => { const m = document.querySelector('.vrm-main'); if (!m) return; const d = document.createElement('div'); d.style.height = '24px'; d.setAttribute('data-rnb-temoin', ''); m.prepend(d); }, 400);
    }, 50);
  });
  const externe = (r) => {
    const u = r.request().url();
    if (/vinted\.net|\.(jpe?g|png|webp)(\?|$)/i.test(u) || r.request().resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) }).catch(() => {});
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true } }) });
    if (/\/auth\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: { ...SESSION.user, factors: [] }, id: UID, email: SESSION.user.email }) });
    if (/\/rest\/v1\//.test(u)) return rest(r, b, P);
    return r.abort().catch(() => {});
  };
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, externe);
  await ctx.route('**/api/**', (r) => api(r, P));
  return ctx;
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
// Une lecture dans la page qui ne répond pas (page figée) ne bloque jamais le banc : `null` au bout de `ms`.
const avecDelai = (p, ms = 30000) => Promise.race([p.catch(() => null), attendre(ms).then(() => null)]);
async function calme(P, pg) {
  const t0 = Date.now();
  while (Date.now() - t0 < MAX_CALME_MS) {
    await attendre(250);
    if (P.tenues.length) P.relacher();
    if (Date.now() - P.derniere >= CALME_MS) break;
  }
  await pg.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))).catch(() => {});
}

let rouges = 0, verts = 0;
const resultats = [];
function juger(etiq, r, notes) {
  const fautes = [];
  if (!r) { fautes.push('pas mesuré'); }
  else {
    if (r.suivis < 5) fautes.push(`${r.suivis} élément(s) suivi(s) : il ne mesurerait rien`);
    if (r.bouges) fautes.push(`${r.bouges} élément(s) bougent de plus de ${SEUIL} px`);
    if (r.cls > 0) fautes.push(`layout-shift ${r.cls.toFixed(4)}`);
    if (Math.abs(r.defile) > SEUIL) fautes.push(`la page a défilé seule de ${Math.round(r.defile)} px`);
  }
  const ok = !fautes.length;
  if (ok) verts++; else rouges++;
  console.log(`${ok ? 'OK  ' : 'KO  '}${etiq}${r ? ` — ${r.suivis} suivis, ${r.compares} comparés, ${r.images} images` : ''}${notes ? ' · ' + notes : ''}${fautes.length ? ' — ' + fautes.join(' ; ') : ''}`);
  if (r && !ok) {
    for (const x of r.racines.slice(0, DETAIL)) console.log(`      ${x.d} px ${x.remonte ? '(remonté) ' : ''}${x.nom} · ${x.avant.join(',')} → ${x.apres ? x.apres.join(',') : '?'}${x.quand != null ? ' à ' + x.quand + ' ms' : ''}`);
    if (process.env.SONDE) console.log("      " + r.doc);
    for (const s of r.shifts.slice(0, DETAIL)) console.log(`      shift ${s.v} à ${s.t} ms : ${s.src}`);
  }
  resultats.push({ etiq, ok, fautes, ...(r || {}) });
}

// Un écran ouvert à froid, réponses tenues jusqu'à sa première image.
async function mesurerEcran(ctx, P, etiq, url, fichier) {
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 160)));
  P.tenir = true; P.derniere = Date.now();
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  let note = '';
  const t0 = Date.now();
  let vu = false;
  while (Date.now() - t0 < MAX_TENU_MS) { vu = await pg.evaluate(() => window.__rnb && window.__rnb.debut != null).catch(() => false); if (vu) break; await attendre(100); }
  if (!vu) note = 'l’écran de démarrage attend les réponses (première image après le relâchement)';
  else { await attendre(1200); await pg.screenshot({ path: path.join(SHOTS, fichier + '-tenu.png'), timeout: 15000 }).catch(() => {}); }
  const n = P.relacher();
  await calme(P, pg);
  if (!vu) { const t1 = Date.now(); while (Date.now() - t1 < 15000 && !(await pg.evaluate(() => window.__rnb && window.__rnb.debut != null).catch(() => false))) await attendre(100); await calme(P, pg); }
  await pg.screenshot({ path: path.join(SHOTS, fichier + '-final.png'), timeout: 15000 }).catch(() => {});
  const r = await avecDelai(pg.evaluate((s) => window.__rnb.bilan(s), SEUIL));
  juger(etiq, r, [note, `${n} réponse(s) tenue(s)`, `${Math.round((Date.now() - t0) / 100) / 10} s`, erreurs.length ? `${erreurs.length} erreur(s) JS : ${erreurs[0]}` : ''].filter(Boolean).join(' · '));
  return pg;
}

// Une page de Paramètres : Paramètres ouvert (réponses servies), les touchers d'avant, puis SON toucher avec les réponses
// TENUES jusqu'à la première image de la page ouverte (le bouton touché parti, ou `ouverte` dans la page).
async function ouvrirReglages(ctx, P) {
  const pg = await ctx.newPage();
  P.tenir = false;
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await pg.waitForSelector('.vrm-set[data-parametres]', { timeout: 30000 }).catch(() => {});
  await calme(P, pg);
  return pg;
}
const toucher = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.disabled); if (!e) return false; e.setAttribute('data-rnb-touche', ''); e.click(); return true; }, sel).catch(() => false);
async function mesurerReglage(ctx, P, etiq, fichier, avant, cliquer, ouverte) {
  const pg = await ouvrirReglages(ctx, P);
  try {
    for (const sel of avant) { if (!(await toucher(pg, sel))) { console.log(`--  ${etiq} — pas joignable (${sel} absent)`); return; } await calme(P, pg); }
    const present = await pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length && !x.disabled), cliquer).catch(() => false);
    if (!present) { console.log(`--  ${etiq} — pas joignable (${cliquer} absent)`); return; }
    // La sonde repart de zéro : sa première image est celle où la page est ouverte.
    await pg.evaluate((ouverte) => {
      const S = window.__rnb; S.debut = null; S.suivis = []; S.shifts = []; S.images = 0; S.fige = false;
      // SON toucher peut faire défiler jusqu'à la section (ordinateur : une seule page, les catégories sont des ancres) : la
      // première image est celle où la page touchée est montrée ET le défilement posé (300 ms sans bouger).
      const defile = () => { let v = scrollY; for (const e of document.querySelectorAll('main, .vrm-main, [class*="volet"], [class*="defile"], .vrm-set')) v += e.scrollTop * 1000 + e.scrollLeft; return v; };
      let dernier = null, depuis = 0;
      S.armer = () => {
        const v = defile(), t = performance.now();
        if (v !== dernier) { dernier = v; depuis = t; return false; }
        if (t - depuis < 300) return false;
        const el = document.querySelector('[data-rnb-touche]');
        return !!document.querySelector(ouverte) || !el || !el.getClientRects().length || v !== S.defile0;
      };
      S.defile0 = defile();
    }, ouverte).catch(() => {});
    await pg.evaluate(() => { for (const e of document.querySelectorAll('[data-rnb-touche]')) e.removeAttribute('data-rnb-touche'); }).catch(() => {});
    P.tenir = true; P.derniere = Date.now();
    await toucher(pg, cliquer);
    const t0 = Date.now(); let vu = false;
    while (Date.now() - t0 < 8000) { vu = await pg.evaluate(() => window.__rnb.debut != null).catch(() => false); if (vu) break; await attendre(80); }
    if (vu) { await attendre(1000); await pg.screenshot({ path: path.join(SHOTS, fichier + '-tenu.png'), timeout: 15000 }).catch(() => {}); }
    const n = P.relacher();
    await calme(P, pg);
    await pg.screenshot({ path: path.join(SHOTS, fichier + '-final.png'), timeout: 15000 }).catch(() => {});
    const r = vu ? await avecDelai(pg.evaluate((s) => window.__rnb.bilan(s), SEUIL)) : null;
    juger(etiq, r, `${n} réponse(s) tenue(s)${vu ? '' : ' · page pas ouverte'} · ${Math.round((Date.now() - t0) / 100) / 10} s`);
  } finally { await pg.close().catch(() => {}); }
}

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer();
  console.log(`rien-ne-bouge · ${path.relative(process.cwd(), DIST) || DIST} · seuil ${SEUIL} px · captures ${SHOTS}`);
  try {
    for (const nb of BASES) {
      const b = FABRIQUES[nb](); if (!b) continue;
      for (const W of LARGEURS) {
        for (const ecran of ECRANS) {
          // Un navigateur tombé (machine à court de mémoire) est relancé : l'écran est dit rouge, jamais compté vert.
          if (!nav.isConnected()) { try { await nav.close(); } catch (_) {} nav = await lancer(); }
          try {
          // Deux ouvertures : appareil NEUF (aucune copie, aucun cache), puis la 2e (sa copie d'écran est montrée).
          const P = porte();
          const ctx = await contexte(nav, W, b, P);
          if (OUVERTURES.includes('neuf')) { const p1 = await mesurerEcran(ctx, P, `${W} · ${nb} · ${ecran} · neuf`, `/?tab=${ecran}`, `${nb}-${W}-${ecran}-neuf`); await p1.close(); }
          else { const p1 = await ctx.newPage(); P.tenir = false; await p1.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {}); await calme(P, p1); await attendre(1500); await p1.close(); }
          const pg = await mesurerEcran(ctx, P, `${W} · ${nb} · ${ecran} · 2e`, `/?tab=${ecran}`, `${nb}-${W}-${ecran}-2e`);
          if (ecran === 'settings' && PARAMETRES !== '0') {
            const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]).catch(() => []);
            if (!cats.length) { rouges++; console.log(`KO  ${W} · ${nb} · paramètres — aucune catégorie lue (le banc ne mesurerait rien)`); }
            for (const cat of cats) {
              const sc = `[data-categorie-ouvrir="${cat}"]`;
              await mesurerReglage(ctx, P, `${W} · ${nb} · paramètres › ${cat}`, `${nb}-${W}-param-${cat}`, [], sc, `[data-categorie-retour], ${sc}[aria-current="true"]`);   // ordinateur (v4) : la catégorie s'ouvre dans le volet de droite, sa ligne marquée
              if (PARAMETRES !== 'tout') continue;
              const pr = await ouvrirReglages(ctx, P);
              await toucher(pr, sc); await calme(P, pr);
              const sous = await pr.evaluate(() => [...new Set([...document.querySelectorAll('[data-sous-ouvrir]')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => e.getAttribute('data-sous-ouvrir')))]).catch(() => []);
              await pr.close();
              for (const s of sous) await mesurerReglage(ctx, P, `${W} · ${nb} · paramètres › ${cat} › ${s}`, `${nb}-${W}-param-${cat}-${s}`, [sc], `[data-sous-ouvrir="${s}"]`, '[data-sous-retour]');
            }
          }
          await pg.close();
          await ctx.close();
          } catch (e) { rouges++; console.log(`KO  ${W} · ${nb} · ${ecran} — le banc n’a pas pu finir : ${String(e && e.message || e).split('\n')[0].slice(0, 160)}`); }
        }
      }
    }
  } finally { try { await nav.close(); } catch (_) {} srv.close(); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(resultats, null, 1));
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); try { srv.close(); } catch (_) {} process.exit(2); });
