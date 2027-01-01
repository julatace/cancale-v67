// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT — LE RELAIS DU SERVEUR RESPECTE LA PAUSE VINTED ET LA VÉRIFICATION ANTI-ROBOT (29 déc., revue des garde-fous)
//        node scripts/audit-proxy-pause.cjs           (RACINE=<arbre> : un autre arbre, preuve sur le code d'avant §6.1)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// `/api/vinted-proxy` lit Vinted depuis l'adresse de VRM avec les jetons du compte. Ce banc EXÉCUTE la route sur une fausse
// base et un faux Vinted (comptés) :
//  P1. sans pause : la lecture part (le relais marche toujours) ;
//  P2. pause en cours (`vrm_pause_vinted_{uid}` posée par l'extension ou par le relais) : AUCUNE requête Vinted, 429 dit ;
//  P3. vérification anti-robot en cours : aucune requête, la raison est la vérification ;
//  P4. ligne de pause illisible (base en panne) : aucune requête (« pas su » ne vaut pas « oui ») ;
//  P5. Vinted répond 429 (Retry-After 1 h) : la pause du compte est POSÉE (au moins 1 h), et la requête suivante ne part pas ;
//  P6. une pause finie depuis moins de 6 h fait monter d'un palier (15 → 30 min), comme dans l'extension ;
//  P7. `/api/vinted-refresh` : compte en pause ⇒ aucun renouvellement ne part vers Vinted ;
//  P8. l'extension (le vrai background.js) PUBLIE la pause qu'elle pose, pour le relais.
// Aucune donnée réelle : jetons et comptes inventés.
'use strict';
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-banc';
const path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const VENDEUR = '11111111-1111-4111-8111-111111111111';
const SESSION = { authorization: 'Bearer aa.bb.cc' };
const jwt = (dec) => 'x.' + Buffer.from(JSON.stringify({ account_id: 42, sub: 42, exp: Math.floor(Date.now() / 1000) + dec })).toString('base64url') + '.y';

let lignes = {}, vinted = 0, lirePanne = false, vintedStatut = 200, retryAfter = null;
function poserFetch() {
  global.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)), method = String(opts.method || 'GET').toUpperCase(), h = opts.headers || {};
    const J = (o, status = 200, hd = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...hd } });
    if (/\/auth\/v1\/user/.test(u)) return String(h.Authorization || h.authorization || '') === 'Bearer aa.bb.cc' ? J({ id: VENDEUR, email: 'v@exemple.test' }) : J({ msg: 'invalid' }, 401);
    if (/vinted\./.test(u)) { vinted++; return vintedStatut === 200 ? J({ user: { id: 7 } }) : J({ code: 'trop' }, vintedStatut, retryAfter ? { 'retry-after': retryAfter } : {}); }
    if (/\/rest\/v1\/rpc\//.test(u)) return new Response('', { status: 404 });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) {
      if (method === 'GET') return J([{ owner: VENDEUR, vinted_user_id: '42', access_token: jwt(-3600), refresh_token: 'R', anon_id: 'A', csrf_token: 'C', domain: 'www.vinted.fr' }]);
      return J([{ vinted_user_id: '42' }]);
    }
    if (/\/rest\/v1\/app_data/.test(u)) {
      const id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
      if (method === 'GET') {
        if (lirePanne && /vrm_pause_vinted_/.test(u)) return new Response('<html>522</html>', { status: 522 });
        const l = id && lignes[id] ? [lignes[id]] : [];
        // projection `alias:data->>k` (scalaire en texte), le reste : data entier
        const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
        return J(l.map((row) => { const o = {}; for (const ch of sel.split(',')) { const m = /^(\w+):data->>?(\w+)$/.exec(ch.trim()); if (m) { const v = row.data[m[2]]; o[m[1]] = v == null ? null : typeof v === 'object' ? JSON.stringify(v) : /->>/.test(ch) ? String(v) : v; } else if (/^(\w+):data->(\w+)$/.test(ch.trim())) { const m2 = /^(\w+):data->(\w+)$/.exec(ch.trim()); o[m2[1]] = row.data[m2[2]]; } } return o; }));
      }
      if (method === 'POST') { const b = JSON.parse(opts.body); if (lignes[b.id]) return new Response('', { status: 409 }); lignes[b.id] = { id: b.id, owner: b.owner, data: b.data }; return new Response('', { status: 201 }); }
      if (method === 'PATCH') { if (!id || !lignes[id]) return J([]); lignes[id].data = JSON.parse(opts.body).data; return J([{ id }]); }
    }
    return J([]);
  };
}
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = (o) => { r.corps = o; return r; }; return r; };
const PZ = 'vrm_pause_vinted_42';

(async () => {
  let proxy = null, refresh = null;
  try { proxy = await import(pathToFileURL(path.join(R, 'api', 'vinted-proxy.js')).href); } catch (e) { dit(false, 'api/vinted-proxy.js se charge', String(e && e.message)); }
  try { refresh = await import(pathToFileURL(path.join(R, 'api', 'vinted-refresh.js')).href); } catch (e) { dit(false, 'api/vinted-refresh.js se charge', String(e && e.message)); }
  poserFetch();
  const corps = { uid: '42', endpoint: '/api/v2/users/current' };
  const joue = async () => { const r = faireRes(); try { await proxy.default({ method: 'POST', headers: SESSION, body: corps, query: {} }, r); } catch (e) { r.code = 'exception'; r.corps = String(e); } return r; };
  if (proxy) {
    lignes = {}; vinted = 0;
    let r = await joue();
    dit(r.code === 200 && vinted === 1, 'P1 sans pause, la lecture part', `HTTP ${r.code}, ${vinted} requête(s)`);
    lignes = { [PZ]: { id: PZ, owner: VENDEUR, data: { jusqua: Date.now() + 20 * 60000, robot: false, par: 'extension' } } }; vinted = 0;
    r = await joue();
    dit(vinted === 0 && r.code === 429 && r.corps && r.corps.erreur === 'pause', 'P2 pause posée par l’extension : aucune requête Vinted, 429 dit', `HTTP ${r.code} ${JSON.stringify(r.corps)} · ${vinted} requête(s)`);
    lignes = { [PZ]: { id: PZ, owner: VENDEUR, data: { jusqua: Date.now() + 3600000, robot: true, par: 'extension' } } }; vinted = 0;
    r = await joue();
    dit(vinted === 0 && r.corps && r.corps.erreur === 'robot', 'P3 vérification anti-robot : aucune requête, la raison est dite', `${JSON.stringify(r.corps)} · ${vinted}`);
    lignes = {}; vinted = 0; lirePanne = true;
    r = await joue();
    dit(vinted === 0 && r.code === 503, 'P4 pause illisible : aucune requête (« pas su » ne vaut pas « oui »)', `HTTP ${r.code} · ${vinted}`);
    lirePanne = false; lignes = {}; vinted = 0; vintedStatut = 429; retryAfter = '3600';
    r = await joue();
    const p = lignes[PZ] && lignes[PZ].data;
    dit(vinted === 1 && p && Number(p.jusqua) >= Date.now() + 59 * 60000 && p.par === 'serveur', 'P5 Vinted répond 429 au relais : la pause du compte est posée (Retry-After 1 h tenu)', JSON.stringify(p));
    vintedStatut = 200; retryAfter = null; vinted = 0;
    r = await joue();
    dit(vinted === 0 && r.code === 429, 'P5 et la lecture suivante ne part pas', `HTTP ${r.code} · ${vinted}`);
    lignes = { [PZ]: { id: PZ, owner: VENDEUR, data: { jusqua: Date.now() - 3600000, niveau: 1, robot: false } } }; vintedStatut = 403; vinted = 0;
    r = await joue();
    const p2 = lignes[PZ] && lignes[PZ].data;
    dit(p2 && p2.niveau === 2 && Math.abs(Number(p2.jusqua) - (Date.now() + 30 * 60000)) < 5000, 'P6 une pause finie depuis moins de 6 h monte d’un palier (30 min)', JSON.stringify(p2));
    vintedStatut = 200;
  }
  if (refresh) {
    lignes = { [PZ]: { id: PZ, owner: VENDEUR, data: { jusqua: Date.now() + 20 * 60000, robot: false } } }; vinted = 0;
    const r = faireRes(); try { await refresh.default({ method: 'GET', headers: SESSION, query: {} }, r); } catch (e) { r.code = 'exception'; }
    const s = r.corps && Array.isArray(r.corps.summary) ? r.corps.summary : [];
    dit(vinted === 0 && s.some((x) => x.action === 'skip_pause'), 'P7 vinted-refresh : compte en pause ⇒ aucun renouvellement vers Vinted', `${JSON.stringify(r.corps)} · ${vinted}`);
  }
  // P8 — l'extension PUBLIE sa pause (403/429 reçu dans le navigateur) pour les comptes de ce navigateur (le vrai background.js).
  {
    const { faireFond } = require('./_fond-vm.cjs');
    const f = faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js') });
    try { await f.ctx.poserPauseVinted(429, 'api'); } catch (_) {}
    await new Promise((r) => setTimeout(r, 300));
    const l = f.lignes && f.lignes.vrm_pause_vinted_111;
    dit(!!l && Number(l.jusqua) > Date.now() + 14 * 60000 && l.robot === false && l.par === 'extension', 'P8 l’extension publie sa pause 403/429 pour le relais du serveur', JSON.stringify(l || null));
  }
  console.log(ko ? `\n❌ audit-proxy-pause : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-proxy-pause : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
