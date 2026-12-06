#!/usr/bin/env node
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SOMBRE = ACCENT ARDOISE » (5 déc. 2026, Julien : « passe en ardoise »)
//  En sombre, l'accent de l'app était VERT (#5BD68F : boutons de confirmation « Oui, proposer 82 € », SES bulles, l'envoi,
//  l'onglet actif, les puces). Il devient l'ARDOISE : plein #C9D6E3 au texte #16181D, SA bulle #474E56 au texte blanc.
//  Le vert ne reste QUE pour un écart positif (↑ % des Statistiques, la courbe du bénéfice) et les étiquettes « fait / prêt /
//  en ligne » (jetons --n-vert*, qui ne sont pas l'accent). Sur l'app RENDUE (vrai dist/), 390 tactile, sombre :
//    S1 jetons calculés sur la racine : --n-accent, --n-plein, --n-teinte ne sont pas verts ; plein/texte ≥ 4,5:1 ;
//       accent sur le fond et sur la carte ≥ 4,5:1
//    S2 Ma journée, Statistiques, Messages (liste) : aucune couleur verte PEINTE (fond, texte, bord) hors des jetons
//       permis (--n-vert, --n-vert-fond, --n-vert-bord, --n-heros-hausse, --n-graphe-ligne) — le vert de l'accent d'avant
//       (rgb 91 214 143 et sa teinte) n'est permis nulle part
//    S3 une conversation : SA bulle ≈ #474E56 (ardoise), texte ≥ 4,5:1 ; « Accepter » et « Envoyer » pas verts
//    S4 la feuille de contre-offre : le bouton « Oui, proposer … » pas vert, texte ≥ 4,5:1
//    S5 rien d'invisible : l'onglet actif de la barre du bas et le bouton plein se détachent (≥ 3:1 sur leur fond)
//  BANC_CAPTURE=/dossier ⇒ captures journee, statistiques, conversation, confirmation (390 sombre).
//  BANC_DIST pour un autre build (la preuve sur origin/main : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const CAPT = process.env.BANC_CAPTURE || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? ' — ' + String(d).slice(0, 900) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const photo = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); };

// Outils de couleur passés à la page (texte).
const OUTILS = () => {
  const rgb = (s) => { const m = /rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/.exec(s || ''); if (!m) { const h = /^#([0-9a-f]{6})/i.exec(String(s || '').trim()); return h ? [parseInt(h[1].slice(0, 2), 16), parseInt(h[1].slice(2, 4), 16), parseInt(h[1].slice(4), 16), 1] : null; }
    let a = m[4] == null ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : Number(m[4])); return [Number(m[1]), Number(m[2]), Number(m[3]), a]; };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return [h, s, l]; };
  const vert = (c) => { if (!c || c[3] < 0.05) return false; const [h, s, l] = hsl(c); return s >= 0.3 && l > 0.12 && l < 0.95 && h >= 85 && h < 175; };
  const lum = (c) => { const k = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  const fondDe = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c[3] > 0.5) return c; } return [34, 38, 43, 1]; };
  // la valeur calculée d'un jeton (couleur résolue par une sonde)
  const jeton = (nom) => { const d = document.createElement('i'); d.style.cssText = `position:fixed;left:-99px;background-color:var(${nom})`; document.body.appendChild(d); const v = getComputedStyle(d).backgroundColor; d.remove(); return v; };
  return { rgb, hsl, vert, contraste, fondDe, jeton };
};
const O = OUTILS.toString();
const { rgb } = OUTILS();

// S1 : les jetons
const lireJetons = (o) => {
  const { rgb, vert, contraste, jeton } = (0, eval)('(' + o + ')')();
  const v = {}; for (const n of ['--n-accent', '--n-plein', '--n-sur-plein', '--n-teinte', '--n-fond', '--n-carte']) v[n] = jeton(n);
  return { v, verts: ['--n-accent', '--n-plein', '--n-teinte'].filter((n) => vert(rgb(v[n]))),
    plein: contraste(rgb(v['--n-plein']), rgb(v['--n-sur-plein'])), accFond: contraste(rgb(v['--n-accent']), rgb(v['--n-fond'])), accCarte: contraste(rgb(v['--n-accent']), rgb(v['--n-carte'])) };
};
// S2 : les verts PEINTS hors des jetons permis
const vertsPeints = ([o, racine]) => {
  const { rgb, vert, jeton } = (0, eval)('(' + o + ')')();
  const cle = (c) => c ? c.slice(0, 3).map(Math.round).join(',') : '';
  const permis = new Set(['--n-vert', '--n-vert-fond', '--n-vert-bord', '--n-heros-hausse', '--n-graphe-ligne'].map((n) => cle(rgb(jeton(n)))).filter(Boolean));
  const fautes = [];
  for (const el of document.querySelectorAll(racine)) {
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight * 3) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) continue;
    const texte = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    const quoi = [['fond', cs.backgroundColor], ['texte', texte ? cs.color : ''], ['bord', parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopColor : ''],
      ['trait', el instanceof SVGElement ? cs.stroke : ''], ['remplissage', el instanceof SVGElement ? cs.fill : '']];
    for (const [k, val] of quoi) {
      const c = rgb(val); if (!vert(c)) continue;
      if (permis.has(cle(c))) continue;
      if (el.closest('[data-sens="hausse"]')) continue;   // un écart POSITIF (« +11 % ») : le vert y est permis
      if (el.closest('[data-mb-ton="ok"]:not([data-mb-neutre])')) continue;   // « Envoyé ✓ », « Offre acceptée » : un état fait
      fautes.push(`${el.tagName.toLowerCase()}.${String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className).slice(0, 50)} ${k} ${val} « ${(el.textContent || '').trim().slice(0, 24)} »`);
    }
  }
  return [...new Set(fautes)];
};
// ── Le monde d'une conversation (le même que messages-beaux.cjs, réduit : une offre de 70 € sur une paire à 85 €) ──
const os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const PORT2 = Number(process.env.BANC_PORT2) || 4873;
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', C1 = '7300001', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001, VERSION = '5.518.0';
let M;
function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = [];
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'inbox', domain: 'www.vinted.fr', nItems: 1, capturedAt: iso(t - 60000), payload: { conversations: [
    { id: Number(C1), unread: true, updated_at: iso(t - 4 * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea' }, item_photos: [] }], pagination: { total_entries: 1 } } } });
  app.push({ id: `harvest_${A}_conv_${C1}`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'conv', capturedAt: iso(t - 60000), payload: { conversation: { id: Number(C1), allow_reply: true, opposite_user: { id: 5001, login: 'acheteuse_lea' },
    transaction: { id: Number(TX1), item_id: ITEM1, item_title: 'Nike P-6000 noire' }, messages: [
      { entity_type: 'message', created_at_ts: ts(30), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
      { entity_type: 'message', created_at_ts: ts(26), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponible.', user_id: Number(A) } },
      { entity_type: 'offer_request_message', created_at_ts: ts(5), entity: { offer_request_id: Number(OID1), transaction_id: Number(TX1), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
      { entity_type: 'message', created_at_ts: ts(4), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } }] } } } });
  app.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'listings', nItems: 1, capturedAt: iso(t - 2 * 60000), payload: { code: 0, pagination: {}, items: [
    { id: ITEM1, title: 'Nike P-6000 noire', size: '42', price: { amount: '85', currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false }] } } });
}
const PONT = ({ version, uid, login, convs }) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: { uid, login }, cmds: {} } });
    if (d.__vmr === 'exec') { const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(String(d.endpoint || '')); const c = d.method === 'GET' && m ? convs[m[1]] : null;
      setTimeout(() => post(c ? { __vmr: 'result', reqId: d.reqId, ok: true, status: 200, data: { conversation: c } } : { __vmr: 'result', reqId: d.reqId, ok: false, status: 0, data: null }), 400); }
  });
  post({ __vmr: 'ready', version });
};
async function conversation(nav) {
  semer();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: 'dark' });
  await ctx.route(/images1\.vinted\.net/, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#8E969F"/></svg>' }));
  const s = M.ouvrir(M.USERS.get(U.email));
  const convs = {}; for (const r of M.st.tables.app_data) { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(r.id); if (m) convs[m[2]] = r.data.payload.conversation; }
  await ctx.addInitScript(({ s, uid, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_apparence', JSON.stringify('sombre'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, numeros: { [String(ITEM1)]: { numero: '124' } } });
  await ctx.addInitScript(PONT, { version: VERSION, uid: A, login: 'boutique_a', convs });
  return ctx;
}
const attendreQue = async (pg, f, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };
// S3 / S4 : un élément, sa couleur de fond et le contraste de son texte
const mesureEl = ([o, sel]) => {
  const { rgb, vert, contraste, fondDe } = (0, eval)('(' + o + ')')();
  const el = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0).pop(); if (!el) return null;
  const cs = getComputedStyle(el), f = fondDe(el), t = [...el.querySelectorAll('*')].concat([el]).find((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) || el;
  return { fond: cs.backgroundColor, vert: vert(rgb(cs.backgroundColor)) || vert(rgb(getComputedStyle(t).color)), texte: getComputedStyle(t).color, contraste: contraste(rgb(getComputedStyle(t).color), f), mot: (el.innerText || '').trim().slice(0, 40) };
};

// S5 : l'onglet actif de la barre du bas, le bouton plein
const actifs = (o) => {
  const { rgb, contraste, fondDe } = (0, eval)('(' + o + ')')();
  const out = {};
  const on = document.querySelector('.n-barre-onglets [aria-current="page"], .n-barre-onglets [aria-selected="true"], [data-n-onglet][aria-current="page"]');
  if (on) { const cs = getComputedStyle(on); out.onglet = contraste(rgb(cs.color), fondDe(on)); }
  return out;
};

async function ecran(nav, b, url, nom, racine) {
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 390, sombre: true, b, url, dsf: 2 });
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(6500);
    return { pg, ctx, erreurs };
  } catch (e) { await ctx.close(); throw e; }
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  try {
    // ── Ma journée : les jetons, les verts peints, l'onglet actif ──
    console.log('\n── Ma journée (390 sombre)');
    { const { pg, ctx } = await ecran(nav, b, '/?tab=journee');
      try {
        const J = await pg.evaluate(lireJetons, O);
        dit(!J.verts.length, 'S1 accent, plein et teinte ne sont pas verts', JSON.stringify(J.v));
        dit(J.plein >= 4.5, `S1 texte du bouton plein sur le plein ≥ 4,5:1 (${J.plein})`, JSON.stringify(J.v));
        dit(J.accFond >= 4.5 && J.accCarte >= 4.5, `S1 l'accent (lien, sélection) sur le fond ${J.accFond} et la carte ${J.accCarte} ≥ 4,5:1`);
        const V = await pg.evaluate(vertsPeints, [O, '.vrm-app-shell *, .n-barre-onglets *, [role="dialog"] *']);
        dit(!V.length, 'S2 Ma journée : aucun vert peint hors écart positif et « fait »', V.slice(0, 10).join(' ¦ '));
        const A = await pg.evaluate(actifs, O);
        dit(A.onglet == null || A.onglet >= 3, `S5 l'onglet actif se détache (${A.onglet})`);
        await photo(pg, 'journee');
      } finally { await ctx.close(); } }

    // ── Statistiques ──
    console.log('\n── Statistiques (390 sombre)');
    { const { pg, ctx } = await ecran(nav, b, '/?tab=dashboard');
      try {
        const V = await pg.evaluate(vertsPeints, [O, '.vrm-app-shell *, .n-barre-onglets *, [role="dialog"] *']);
        dit(!V.length, 'S2 Statistiques : aucun vert peint hors écart positif et « fait »', V.slice(0, 10).join(' ¦ '));
        await photo(pg, 'statistiques');
      } finally { await ctx.close(); } }

    // ── Messages : la liste, puis une conversation, puis la feuille de contre-offre ──
    console.log('\n── Messages (390 sombre)');
    { const { pg, ctx } = await ecran(nav, b, '/?tab=messages');
      try {
        const V = await pg.evaluate(vertsPeints, [O, '.vrm-app-shell *, .n-barre-onglets *, [role="dialog"] *']);
        dit(!V.length, 'S2 Messages (liste) : aucun vert peint hors « fait »', V.slice(0, 10).join(' ¦ '));
        await photo(pg, 'messages');
      } finally { await ctx.close(); } }
    // ── Une conversation : SA bulle, Accepter, Envoyer ; puis la feuille « Oui, proposer 82 € » ──
    console.log('\n── Conversation et confirmation (390 sombre)');
    const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ardoise-'));
    M = monde({ tls: certificat(TMP), port: PORT2, dist: path.resolve(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist')), comptes: {}, journal: [] });
    M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
    await M.ecouter();
    const nav2 = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', '--use-angle=swiftshader',
      `--host-resolver-rules=${HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT2}`).concat(['MAP * ~NOTFOUND']).join(', ')}`] });
    try {
      const ctx = await conversation(nav2); const pg = await ctx.newPage();
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelector('[data-fils-tous] button[data-fil]') ? true : null);
      await attendre(1200);
      await pg.evaluate((c) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, C1);
      await attendreQue(pg, () => document.querySelector('[data-agir-accepter]') ? true : null, null, 25000);
      await attendre(1500);
      const bulle = await pg.evaluate(mesureEl, [O, '.vrm-chat-panel .vrm-bulle[data-bulle="moi"]']);
      const cle = (v) => (rgb(v) || []).slice(0, 3).join(',');
      dit(bulle && !bulle.vert && Math.abs((rgb(bulle.fond) || [0])[0] - 0x47) <= 12 && bulle.contraste >= 4.5, `S3 SA bulle en ardoise ≈ #474E56, texte ≥ 4,5:1 (${bulle && bulle.fond} · ${bulle && bulle.contraste})`, JSON.stringify(bulle));
      const acc = await pg.evaluate(mesureEl, [O, '[data-agir-accepter]']);
      dit(acc && !acc.vert && acc.contraste >= 4.5, `S3 « Accepter » pas vert, texte ≥ 4,5:1 (${acc && acc.fond} · ${acc && acc.contraste})`, JSON.stringify(acc));
      const env = await pg.evaluate(mesureEl, [O, '.vrm-chat-panel [data-agir-envoyer]']);
      dit(env && !env.vert, `S3 « Envoyer » pas vert (${env && env.fond})`, JSON.stringify(env));
      const V = await pg.evaluate(vertsPeints, [O, '.vrm-chat-panel *']);
      dit(!V.length, 'S2 la conversation : aucun vert peint hors « fait »', V.slice(0, 10).join(' ¦ '));
      await photo(pg, 'conversation');
      // la contre-offre : « Contre-offre » → 82 € → SA case (aucun plancher connu : ni mini ni achat) → « Proposer » → la feuille « Oui, proposer 82 € »
      const toucher = async (q) => { await pg.evaluate((q) => { const b = [...document.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().width > 0).pop(); if (b) b.scrollIntoView({ block: 'center' }); }, q); await attendre(300);
        const els = await pg.$$(q); for (let i = els.length - 1; i >= 0; i--) { if (await els[i].isVisible()) { await els[i].click().catch(() => {}); return true; } } return false; };
      await toucher('[data-agir-autre-prix]');
      await attendreQue(pg, () => document.querySelector('[data-agir-contre-saisi]') ? true : null, null, 8000);
      // sans plancher : SA case, puis la feuille de confirmation du chiffre (un prix ordinaire au-dessus du plancher part d'un toucher)
      { const ch = await pg.$$('[data-agir-contre-saisi]'); for (let i = ch.length - 1; i >= 0; i--) if (await ch[i].isVisible()) { await ch[i].click(); await ch[i].type('82'); break; } }
      await attendre(400); await toucher('[data-agir-contre-forcer]');
      await attendre(400);
      await toucher('[data-agir-contre-envoyer]');
      const vu = await attendreQue(pg, () => document.querySelector('[data-contre-confirmer]') ? true : null, null, 8000);
      if (!vu) console.log('     (sonde) ' + await pg.evaluate(() => ['[data-agir-autre-prix]', '[data-agir-contre-saisi]', '[data-agir-contre-envoyer]'].map((q) => { const e = document.querySelector(q); return q + '=' + (e ? (e.outerHTML || '').slice(0, 300) : 'absent'); }).join('\n')));
      await attendre(700);
      const oui = vu ? await pg.evaluate(mesureEl, [O, '[data-contre-confirmer]']) : null;
      dit(oui && /proposer/i.test(oui.mot) && !oui.vert && oui.contraste >= 4.5, `S4 « ${oui && oui.mot} » pas vert, texte ≥ 4,5:1 (${oui && oui.fond} · ${oui && oui.contraste})`, JSON.stringify(oui));
      await photo(pg, 'confirmation');
      await ctx.close();
    } finally { await nav2.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} sombre-ardoise : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
