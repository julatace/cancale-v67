process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE MODE HORS LIGNE, FILMÉ » (31 déc. 2026, v19)
//  Julien : « le mode hors ligne doit être parfait et doit vraiment montrer les dernières données […] il doit avoir une vraie
//  structure parce que là il bouge dans tous les sens ».
//
//  Chaque écran est visité EN LIGNE, puis rouvert (service worker compris) sans réseau, base injoignable, réseau très lent. Un film
//  (toutes les 100 ms, `window.__film`) note ce qui est à l'écran : chaque ligne de texte et sa place, les briques grises, chaque
//  mention de panne. Juge (390 tactile, 1440), règle écrite dans src/horsLigneRegle.js :
//   F1 aucun saut : une ligne montrée ne change jamais de place (> 2 px) une fois peinte, et CLS < 0,02 ;
//   F2 une donnée montrée n'est jamais remplacée par une brique grise, ni retirée puis remise ;
//   F3 les données sont celles vues en ligne (aucune ligne du premier écran perdue) ;
//   F4 UNE mention « Hors ligne · données de hh:mm », même place sur chaque écran ; aucune autre (« pas pu lire », « injoignable »…) ;
//   F5 le premier écran est là en moins de 3 s ;
//   R1 au retour : mention partie, écran PAS remonté (le même nœud), pas de rechargement, valeurs mises à jour en place ;
//   D1 déconnexion : plus rien de lisible, ni à l'écran, ni sur l'appareil.
//  Aucune donnée réelle : scripts/bancs/_base-demo-v4.cjs (inventée).
//  Lancer : BANC_DIST=<dist> SHOTS=<dossier> node scripts/bancs/v19-hors-ligne.cjs
//    BANC_TAILLES=390,1440 · BANC_ECRANS=journee,ventes… · BANC_CAS=froid,passage,coupure,panne,lent,deconnexion · FILM=1 (captures 0/0,3/1/3/10 s)
// ════════════════════════════════════════════════════════════════════════════
const http = require('http'), fs = require('fs'), path = require('path');
const { servir } = require('./_minipgrest.cjs');
const { metaVersData } = require('./_meta.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lireCoffrePage } = require('./_coffre.cjs');

const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4989;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-v19-hors-ligne');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (k, d) => String(process.env[k] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('BANC_TAILLES', '390,1440').map(Number);
const CAS = liste('BANC_CAS', 'froid,passage,coupure,panne,lent,deconnexion');
const FILM = process.env.FILM === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7';
const JETON = (() => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256' }) + '.' + b({ sub: UID, aal: 'aal1', role: 'authenticated' }) + '.sig'; })();
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 36000e3, user: { id: UID, email: 'vendeur.exemple@exemple.test' }, totp: [] };
const ECRANS = [
  { nom: 'journee', aller: '?tab=journee' }, { nom: 'annonces', aller: '?tab=annonces' }, { nom: 'ventes', aller: '?tab=ventes' }, { nom: 'achats', aller: '?tab=achats' },
  { nom: 'retraits', aller: '?tab=retraits' }, { nom: 'messages', aller: '?tab=messages' }, { nom: 'compta', aller: '?tab=compta' }, { nom: 'garage', aller: '?tab=garage' },
].filter((e) => !process.env.BANC_ECRANS || process.env.BANC_ECRANS.split(',').includes(e.nom));

const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const vignette = (g) => { let h = 0; for (const c of String(g)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},18%,30%)"/><path d="M60 260 L210 150 L340 200 L340 270 Z" fill="hsl(${h % 360},20%,72%)"/></svg>`; };

let ko = 0; const HTML_VU = {};
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

// `etat.mode` : 'ok' | 'hors' (rien ne sort) | 'panne' (la base répond 503, le site va bien) | 'lent' (chaque réponse après `etat.lenteur` ms)
async function brancher(ctx, etat) {
  const ACAO = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' };
  const attendre = () => (etat.mode === 'lent' ? new Promise((r) => setTimeout(r, etat.lenteur)) : null);
  const json = async (route, d, extra) => { await attendre(); return route.fulfill({ status: 200, contentType: 'application/json', headers: { ...ACAO, ...(extra || {}) }, body: JSON.stringify(d) }).catch(() => {}); };
  await ctx.route(/^https?:\/\/(?!localhost)/, (route) => {
    const req = route.request(), u = decodeURIComponent(req.url()), h = req.headers();
    if (etat.mode === 'hors') { if (/\/rest\/v1\//.test(u) && !['GET', 'OPTIONS', 'HEAD'].includes(req.method())) etat.ecritsHors.push(req.method() + ' ' + u.slice(0, 120)); return route.abort('internetdisconnected'); }
    if (/\/rest\/v1\//.test(u)) {
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (etat.mode === 'panne') return route.fulfill({ status: 503, headers: ACAO, contentType: 'application/json', body: '{"message":"upstream"}' });
      if (/\/rpc\//.test(u)) return json(route, null);
      if (!['GET', 'HEAD'].includes(req.method())) { etat.ecrits.push({ m: req.method(), u, corps: req.postData() || '' }); return json(route, req.method() === 'PATCH' ? [{ id: 'main', rev: 2 }] : []); }
      etat.lectures++;
      if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(route, etat.b.accounts.map((a) => ({ ...a, owner: UID })));
      if (!/\/rest\/v1\/app_data/.test(u)) return json(route, [], { 'content-range': '*/0' });
      const lignes = [...etat.b.main, ...etat.b.rows].map((l) => ({ updated_at: new Date().toISOString(), ...l, owner: UID }));
      const r = servir(lignes, decodeURIComponent(metaVersData(req.url())), h);
      return json(route, r.body, { 'content-range': r.range || '0-0/0' });
    }
    if (/\/auth\/v1\//.test(u)) return json(route, { access_token: JETON, refresh_token: 'r', expires_in: 36000, user: SESSION.user });
    if (/vinted\.net/.test(u) || req.resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: ACAO, body: vignette(u) });
    return route.abort();
  });
  await ctx.route(/localhost:\d+\/api\//, async (route) => {
    const u = route.request().url();
    if (etat.mode === 'hors') return route.abort('internetdisconnected');
    // La base en panne, la vérification de la porte (qui la lit) répond 503, comme le vrai serveur (api/compte.js).
    if (etat.mode === 'panne' && /mode=(confidentialite|abonnement)/.test(u)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"raison":"verification-indisponible"}' });
    // La base en panne, la vérification de la porte (qui la lit) répond 503, comme le vrai serveur.
    if (etat.mode === 'panne' && /mode=(confidentialite|abonnement)/.test(u)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"raison":"verification-indisponible"}' });
    await attendre();
    const o = /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true, proprietaire: true } : /mode=confidentialite/.test(u) ? { ok: true, uid: UID } : /\/api\/ebay/.test(u) ? { ok: true, comptes: [] } : /mode=journal/.test(u) ? { ok: true, page: 0, parPage: 50, suite: false, emails: [], compteurs: {}, adresses: [] } : {};
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) }).catch(() => {});
  });
}

// ── LE FILM : posé avant l'app, il note toutes les 100 ms ce qui est DESSINÉ dans la fenêtre. ─────────────────────────────
const FILMEUR = () => {
  const F = window.__film = { t0: performance.now(), ech: [], cls: 0, decal: [], n: 0, html: {} };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { const src = (e.sources || []).map((s) => s.node).filter(Boolean); if (src.length && src.every((n) => n.nodeType !== 1 || !n.localName || n.localName.startsWith('::'))) continue; F.cls += e.value; if (e.value > 0.002) F.decal.push([Math.round(e.startTime), +e.value.toFixed(3), (e.sources || []).slice(0, 2).map((s) => { const n = s.node; return n && n.nodeType === 1 ? (n.localName + '.' + String(n.className && n.className.baseVal === undefined ? n.className : '').split(' ').slice(0, 2).join('.')) : '?'; }).join(' | ')]); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const MENTION = /hors ligne|hors connexion|injoignable|pas pu lire|pas pu relire|réessayer|pas à jour|vérifie ta connexion|indisponible|vu à \d\d:\d\d$|mise à jour…|mis à jour|dernier état/i;
  const vis = (e) => { try { return e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true; } catch (_) { return true; } };
  const prendre = () => {
    if (!document.body) return;
    const W = innerWidth, H = innerHeight, lignes = {}, vus = {}, mentions = [], brut = {}; let os = 0;
    const w = document.createTreeWalker(document.body, 4), rg = document.createRange();
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      // Des morceaux de texte qui se suivent (React les sépare, la copie les réunit) sont UN texte ; sa place part de sa première lettre.
      if (t.previousSibling && t.previousSibling.nodeType === 3) continue;
      let fin = t, brutT = t.nodeValue; while (fin.nextSibling && fin.nextSibling.nodeType === 3) { fin = fin.nextSibling; brutT += fin.nodeValue; }
      const s = brutT.replace(/\s+/g, ' ').trim(); if (s.length < 2) continue;
      const p = t.parentElement; if (!p || /^(STYLE|SCRIPT|TEMPLATE|NOSCRIPT|TITLE)$/i.test(p.tagName) || p.closest('.vrm-sr-seul,[data-n-pastille]')) continue;
      let d0 = t; while (d0 !== fin && !d0.nodeValue.trim()) d0 = d0.nextSibling;
      rg.setStart(d0, Math.max(0, d0.nodeValue.search(/\S/))); rg.setEnd(fin, fin.nodeValue.length); const r = rg.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W || !vis(p)) continue;
      if (MENTION.test(s)) mentions.push([s.slice(0, 70), Math.round(r.left), Math.round(r.top)]);
      if (p.closest('[data-hors-ligne-badge],[data-etat-reseau]')) continue;
      const k0 = s.slice(0, 60); vus[k0] = (vus[k0] || 0) + 1; { const k = k0 + (vus[k0] > 1 ? '#' + vus[k0] : ''); lignes[k] = [Math.round(r.left), Math.round(r.top)]; brut[k] = p; }
    }
    for (const e of document.querySelectorAll('.n-os,.n-v4-os,.vrm-sq-barre,.vrm-skeleton,[data-squelette]')) { const r = e.getBoundingClientRect(); if (r.width > 3 && r.height > 3 && r.top < H && r.bottom > 0 && vis(e)) os++; }
    let anim = false; try { anim = document.getAnimations().some((a) => { if (a.playState !== 'running') return false; const c = a.effect && a.effect.target; if (!c || !c.contains || (c.textContent || '').length < 40) return false; return a.effect.getKeyframes().some((k) => 'transform' in k || 'translate' in k || 'opacity' in k); }); } catch (_) {}
    const et = [...document.querySelectorAll('.vrm-attente')].map((x) => x.getAttribute('data-attente') + (x.hasAttribute('data-attente-tot') ? '+tot' : '') + '[' + [...x.children].map((c) => String(c.className).split(' ').slice(0, 2).join('.') || c.localName).join(',') + ']').join(' ') || (document.querySelector('#vrm-apercu') ? 'avant-app' : document.querySelector('#vrm-demarrage') ? 'forme' : '?');
    // Pour expliquer un saut : le morceau de page et le style de chaque ligne, une fois par état de l'attente.
    const H0 = F.html[et] || (F.html[et] = {}); for (const k in brut) if (!(k in H0) && Object.keys(H0).length < 260) { const c = getComputedStyle(brut[k]), g = brut[k].parentElement || brut[k]; H0[k] = c.font.slice(0, 60) + ' ls' + c.letterSpacing + ' w' + Math.round(brut[k].getBoundingClientRect().width) + ' | ' + g.outerHTML.replace(/\s+/g, ' ').slice(0, 330); }
    const e = { t: Math.round(performance.now() - F.t0), et, anim, lignes, os, mentions, copie: !!document.querySelector('[data-copie-ecran]') };
    const d = F.ech[F.ech.length - 1]; F.n++;
    if (!d || d.anim !== anim || JSON.stringify([d.lignes, d.os, d.mentions]) !== JSON.stringify([lignes, os, mentions])) F.ech.push(e);
  };
  F.debut = () => { F.t0 = performance.now(); F.ech = []; F.cls = 0; F.decal = []; F.html = {}; };
  F.prendre = prendre;
  setInterval(prendre, 100);
};
// « Favoris en cours de lecture · Pourquoi » : hors ligne, VRM se tait exprès (rien n'est en cours de lecture).
const PERISSABLE = /en cours de lecture|^Pourquoi|^\d+ (h|min|j)$|Extension|sur Chrome|^Voir$|à jour|il y a|à l.instant|\bs$|mis à jour|vérifié|en direct|réglé|lu à|bon(jour|soir)/i;
// Ce que le film dit. `sauf` : des textes qui vivent (l'heure, un compte à rebours).
function lire(f, { depuis = 0 } = {}) {
  // Une entrée EN TRANSITION (l'écran qui glisse de 6 px au toucher) n'est pas un saut : on compare les états posés.
  const E = f.ech.filter((e) => e.t >= depuis && !e.anim); const plein = E.findIndex((e) => Object.keys(e.lignes).length >= 6);
  const out = { premier: plein < 0 ? null : E[plein].t, sauts: [], gris: [], trous: [], mentions: new Set(), cls: +f.cls.toFixed(3), decal: f.decal.slice(0, 6), etats: E.length, fin: E.length ? E[E.length - 1] : null };
  if (plein < 0) return out;
  const vu = new Map();
  for (let i = plein; i < E.length; i++) {
    const e = E[i], a = i > plein ? E[i - 1] : null;
    e.mentions.forEach((m) => out.mentions.add(m.join('|'))); out.ensemble = Math.max(out.ensemble || 0, e.mentions.length); if (e.mentions.some((m) => /^Hors ligne/.test(m[0]))) out.dite = 1; else if (out.dite && e.mentions.length) out.revenue = e.mentions[0][0];
    if (a) {
      const bouge = Object.keys(e.lignes).filter((k) => a.lignes[k] && !PERISSABLE.test(k) && !/#/.test(k) && !a.lignes[k + '#2'] && !e.lignes[k + '#2'] && (Math.abs(a.lignes[k][1] - e.lignes[k][1]) > 2 || Math.abs(a.lignes[k][0] - e.lignes[k][0]) > 2));
      if (bouge.length) out.sauts.push({ et: a.et === e.et ? e.et : a.et + ' ⇒ ' + e.et, t: e.t, n: bouge.length, max: Math.max(...bouge.map((k) => Math.abs(a.lignes[k][1] - e.lignes[k][1]))) + '/' + Math.max(...bouge.map((k) => Math.abs(a.lignes[k][0] - e.lignes[k][0]))), ex: bouge.slice(0, 2).join(' / '), html: f.html ? [(f.html[a.et] || {})[bouge[0]], (f.html[e.et] || {})[bouge[0]]] : null });
      if (e.os > a.os) out.gris.push({ t: e.t, n: e.os });
    }
    // Le nom de l'état de l'extension se charge à part (~0,2 s) : un état, pas une donnée.
    for (const k of Object.keys(e.lignes)) { if (/^Extension |^jamais vue ici/.test(k)) continue; const v = vu.get(k); if (v && v.parti) { out.trous.push({ k, de: v.parti, a: e.t, et: e.et }); v.parti = 0; } else if (!v) vu.set(k, { parti: 0 }); }
    for (const [k, v] of vu) if (!v.parti && !e.lignes[k]) v.parti = e.t;
  }
  return out;
}
const resume = (r) => `1er écran ${r.premier} ms · CLS ${r.cls} · sauts ${r.sauts.length}${r.sauts.length ? ' (' + r.sauts.slice(0, 8).map((s) => `${s.t}ms ${s.n}l ${s.max}px « ${s.ex.slice(0, 80)} » {${s.et}}`).join(' ; ') + ')' : ''} · gris ${r.gris.length}${r.gris.length ? ' (' + r.gris.map((g) => g.t + 'ms×' + g.n).slice(0, 3).join(',') + ')' : ''} · trous ${r.trous.length}${r.trous.length ? ' (« ' + r.trous[0].k.slice(0, 40) + ' » ' + r.trous[0].de + '→' + r.trous[0].a + ')' : ''} · mentions ${JSON.stringify([...r.mentions].slice(0, 6))}`;
const aller = (pg, c) => pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: x })), c);
const film = async (pg, nom, ms) => {
  if (!FILM) { await pg.waitForTimeout(ms); } else {
    const t0 = Date.now(); for (const t of [0, 300, 1000, 3000, 10000]) { if (t > ms) break; const d = t - (Date.now() - t0); if (d > 0) await pg.waitForTimeout(d); await pg.screenshot({ path: path.join(SHOTS, `${nom}-${String(t / 1000).replace('.', ',')}s.jpg`), type: 'jpeg', quality: 60 }).catch(() => {}); }
    const d = ms - (Date.now() - t0); if (d > 0) await pg.waitForTimeout(d);
  }
  return lire(await pg.evaluate(() => { const f = window.__film; f.prendre(); return { ech: f.ech, cls: f.cls, decal: f.decal, html: f.html }; }));
};
// Un texte qui dit l'heure qu'il est ou une fraîcheur n'est pas une donnée perdue.
const perdues = (avant, apres) => Object.keys(avant || {}).filter((k) => !PERISSABLE.test(k) && !(apres || {})[k]);

function juger(T, nom, r, enLigne, { mention = true, sonde = false } = {}) {
  console.log(`    ${T} ${nom} : ${resume(r)}`);
  for (const s of r.sauts.slice(0, 2)) if (s.html) console.log('      avant : ' + s.html[0] + '\n      après : ' + s.html[1]);
  dit(!r.sauts.length && r.cls < 0.02, `${T} F1 ${nom} : rien ne bouge`, r.sauts.length || r.cls >= 0.02 ? `sauts ${r.sauts.length}, CLS ${r.cls} ${JSON.stringify(r.decal.slice(0, 3))}` : '');
  dit(!r.gris.length && !r.trous.length && !(r.fin && r.fin.os), `${T} F2 ${nom} : aucune donnée remplacée par du gris`, r.gris.length || r.trous.length || (r.fin && r.fin.os) ? `gris ${r.gris.length}, trous ${r.trous.length} ${JSON.stringify(r.trous.slice(0, 2))}, os à la fin ${r.fin && r.fin.os}` : '');
  if (enLigne) { const p = perdues(enLigne, r.fin && r.fin.lignes); dit(!p.length, `${T} F3 ${nom} : les données vues en ligne sont là (${Object.keys(enLigne).length} lignes)`, p.length ? `${p.length} perdues : ${JSON.stringify(p.slice(0, 6))}` : ''); const H = HTML_VU[nom.split(' ')[1]] || {}; if (p.length && H[p[0]]) console.log('      en ligne : ' + H[p[0]]); }
  if (mention) { const M = [...r.mentions]; const bonnes = M.filter((m) => /^Hors ligne · données d(e|u) /.test(m)), autres = M.filter((m) => !bonnes.includes(m) && !(sonde && /^(Vu à|Mise à jour)/.test(m))); dit(bonnes.length === 1 && !autres.length && r.ensemble <= 1 && !r.revenue, `${T} F4 ${nom} : une seule mention`, JSON.stringify({ bonnes, autres })); }
  dit(r.premier != null && r.premier < 3000, `${T} F5 ${nom} : le premier écran en moins de 3 s`, r.premier + ' ms');
}

async function main() {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  try {
    for (const W of TAILLES) {
      const T = W < 600 ? '📱 390' : '🖥️ ' + W;
      console.log(`\n── ${T}`);
      const ctx = await nav.newContext({ viewport: { width: W, height: W < 600 ? 844 : 900 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', ...(W < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const etat = { mode: 'ok', lenteur: 6000, b: fabriquerDemo(), ecrits: [], ecritsHors: [], lectures: 0 };
      try {
        await brancher(ctx, etat);
        await ctx.addInitScript(([s]) => { try { if (!localStorage.getItem('banc_init')) { localStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('vrm_aide_installation_vue', '1'); } } catch (_) {} }, [SESSION]);
        await ctx.addInitScript(FILMEUR);
        const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
        const etape = (t) => { if (process.env.BANC_TRACE) console.log('    ·', Math.round(process.uptime()) + ' s', t); };
        if (process.env.BANC_TRACE) { pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) console.log('    console', m.text().slice(0, 200)); }); pg.on('crash', () => console.log('    PLANTÉ')); }
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); etape('ouvert');
        await pg.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready).catch(() => {});
        for (let i = 0; i < 40 && !(await lireCoffrePage(pg, UID, 'vrm_hl_photo_' + UID)); i++) await pg.waitForTimeout(500);
        // EN LIGNE : chaque écran, deux passages (le second est ce que le vendeur a vu en dernier).
        const vu = {};
        for (const tour of [1, 2]) for (const e of ECRANS) { await aller(pg, e.aller); etape(e.nom); await pg.waitForTimeout(6000); const f = await pg.evaluate(() => { window.__film.debut(); window.__film.prendre(); return { ...window.__film.ech[0], html: window.__film.html[window.__film.ech[0].et] }; }); vu[e.nom] = f.lignes; HTML_VU[e.nom] = f.html || {}; await pg.screenshot({ path: path.join(SHOTS, `${W}-en-ligne-${e.nom}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {}); if (f.os) console.log('    (encore', f.os, 'briques en ligne sur', e.nom + ')'); }
        // L'écran vrai de chaque onglet range sa copie : la page en haut, un instant au repos.
        const pretSW = () => pg.evaluate(async () => { const c = await caches.open('vrm-shell-v6'); const r = await c.match('/'); if (!r) return false; const n = (await (await fetch('/hors-ligne-assets.json')).json()).fichiers || []; let ok = 0; for (const f of n) if (await c.match(f)) ok++; return ok >= n.length * 0.98; }).catch(() => false);
        let p = false; for (let i = 0; i < 80 && !(p = await pretSW()); i++) await pg.waitForTimeout(500); if (!p) console.log('    (morceaux pas tous rangés par le service worker)');
        const regler = async (mode) => { etat.mode = mode; await ctx.setOffline(mode === 'hors'); };
        const rouvrir = async (e) => { await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('vrm_session')); s.expires_at = Date.now() - 3600e3; localStorage.setItem('vrm_session', JSON.stringify(s)); }).catch(() => {}); await pg.goto(`http://localhost:${PORT}/${e.aller}`, { waitUntil: 'commit' }).catch(() => {}); };

        if (CAS.includes('froid')) { await regler('hors'); console.log('  — rouvert sans réseau'); const places = new Set();
          for (const e of ECRANS) { await rouvrir(e); const r = await film(pg, `${W}-froid-${e.nom}`, 10500); juger(T, 'froid ' + e.nom, r, vu[e.nom]); [...r.mentions].filter((m) => /^Hors ligne/.test(m)).forEach((m) => places.add(m.split('|').slice(1).join(','))); }
          dit(places.size === 1, `${T} F4 la mention a la même place sur chaque écran`, [...places].join(' ; ')); }
        if (process.env.BANC_SONDE) { await regler('hors'); await rouvrir(ECRANS[0]); await pg.waitForTimeout(9000); await require(path.resolve(process.env.BANC_SONDE))({ pg, etat, regler, rouvrir, aller, ECRANS, SHOTS, W }); await regler('ok'); }
        if (CAS.includes('passage')) { if (!CAS.includes('froid')) { await regler('hors'); await rouvrir(ECRANS[0]); await pg.waitForTimeout(6000); } console.log('  — d’un onglet à l’autre, sans réseau');
          for (const e of [...ECRANS, ECRANS[0]]) { await pg.evaluate(() => window.__film.debut()); await aller(pg, e.aller); const r = await film(pg, `${W}-passage-${e.nom}`, 3500); juger(T, 'passage ' + e.nom, { ...r, premier: r.premier }, vu[e.nom]); }
          dit(!etat.ecritsHors.length, `${T} aucune écriture n'est partie`, etat.ecritsHors.slice(0, 2).join(' ')); }
        await regler('ok');
        if (CAS.includes('coupure')) { console.log('  — le réseau coupe puis revient, app ouverte');
          for (const e of ECRANS.filter((x) => ['journee', 'ventes', 'retraits'].includes(x.nom))) {
            await rouvrir(e); await pg.waitForFunction(() => document.querySelector('.vrm-attente-pret:not([data-copie-ecran])'), null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(6000);
            await pg.evaluate(() => { const n = document.querySelector('.vrm-attente-pret:not([data-copie-ecran])'); if (n) n.__marque = 1; window.__page = 1; window.__film.debut(); window.__film.prendre(); });
            const av = await pg.evaluate(() => window.__film.ech[0].lignes);
            await regler('hors'); const r = await film(pg, `${W}-coupure-${e.nom}`, 4000); juger(T, 'coupure ' + e.nom, r, av);
            await pg.evaluate(() => window.__film.debut()); await regler('ok'); const r2 = await film(pg, `${W}-retour-${e.nom}`, 10500);
            const m = await pg.evaluate(() => ({ page: window.__page === 1, noeud: !!(document.querySelector('.vrm-attente-pret:not([data-copie-ecran])') || {}).__marque }));
            juger(T, 'retour ' + e.nom, { ...r2, premier: 0 }, av, { mention: false });
            const reste = r2.fin ? r2.fin.mentions.filter((x) => /hors ligne/i.test(x[0])) : [];
            dit(m.page && m.noeud && !reste.length, `${T} R1 ${e.nom} : au retour, l'écran n'est pas remonté et la mention part`, JSON.stringify({ ...m, reste })); } }
        // La panne se constate en ~1 s : la copie dit « Vu à » jusque-là, jamais les deux à la fois.
        if (CAS.includes('panne')) { console.log('  — la base ne répond pas (503), le site va bien'); await regler('panne');
          for (const e of ECRANS) { await rouvrir(e); const r = await film(pg, `${W}-panne-${e.nom}`, 10500); juger(T, 'panne ' + e.nom, r, vu[e.nom], { sonde: true }); } await regler('ok'); }
        if (CAS.includes('lent')) { console.log('  — réseau très lent (6 s par réponse)'); await regler('lent');
          for (const e of ECRANS) { await rouvrir(e); const r = await film(pg, `${W}-lent-${e.nom}`, 10500); juger(T, 'lent ' + e.nom, r, vu[e.nom], { mention: false }); } await regler('ok'); }
        // D1 — déconnexion SANS réseau (le cas où rien ne peut être redemandé au serveur) : plus rien de lui sur l'appareil, ni à l'écran.
        if (CAS.includes('deconnexion')) { console.log('  — déconnexion, sans réseau'); await regler('hors'); await rouvrir(ECRANS[0]); await pg.waitForTimeout(7000);
          const releve = () => pg.evaluate(async () => {
            const MOTS = ['acheteur_demo', '4821', '7730', 'TABAC DU PORT', 'Tabac du Port', 'atelier_sneakers', 'Asics Gel-1130', 'vendeur.exemple']; const trouve = (o, t) => MOTS.filter((m) => t.includes(m)).forEach((m) => { o[m] = (o[m] || 0) + 1; });
            const out = { ls: {}, idb: {}, caches: {}, ecran: {} };
            for (let i = 0; i < localStorage.length; i++) trouve(out.ls, localStorage.getItem(localStorage.key(i)) || '');
            for (const d of await indexedDB.databases()) { const db = await new Promise((ok) => { const q = indexedDB.open(d.name); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); }); if (!db) continue;
              for (const st of db.objectStoreNames) { const v = await new Promise((ok) => { const q = db.transaction(st).objectStore(st).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => ok([]); }); trouve(out.idb, JSON.stringify(v)); } db.close(); }
            for (const n of await caches.keys()) { if (/shell/.test(n)) continue; const k = await (await caches.open(n)).keys(); if (k.length) out.caches[n] = k.length; }
            trouve(out.ecran, document.body.innerText); return out; });
          const avant = await releve(); dit(Object.keys(avant.idb).length > 0, `${T} D1 le banc voit bien ses données avant la déconnexion`, JSON.stringify(avant));
          await pg.evaluate(() => window.dispatchEvent(new Event('vrm:profil-ouvrir'))); await pg.waitForTimeout(900);
          for (const [n, q] of [['Se déconnecter', 'first'], ['Se déconnecter', 'last'], ['Me déconnecter quand même', 'first']]) { const x = pg.getByRole('button', { name: n, exact: true })[q](); if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); await pg.waitForTimeout(800); }
          await pg.waitForSelector('[data-connexion]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2500);
          const apres = await releve(); await pg.screenshot({ path: path.join(SHOTS, `${W}-deconnexion.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
          dit(!Object.keys({ ...apres.ls, ...apres.idb, ...apres.caches, ...apres.ecran }).length && await pg.locator('.vrm-main').count() === 0, `${T} D1 déconnecté : rien de lui à l'écran ni sur l'appareil`, JSON.stringify(apres)); }
        dit(!erreurs.length, `${T} aucune erreur d'app`, [...new Set(erreurs)].slice(0, 3).join(' | '));
      } catch (e) { dit(false, `${T} le banc a pu s'exécuter`, String(e && e.stack).slice(0, 300)); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ v19-hors-ligne : ${ko} rouge(s)` : '\n✅ v19-hors-ligne : tout est vert');
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
