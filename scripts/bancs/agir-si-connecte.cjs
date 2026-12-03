#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « AGIR SEULEMENT SI L'EXTENSION EST CONNECTÉE » (24 nov.) — la vraie app (dist/), un faux Supabase à état
//  (_e2e-monde.cjs), DEUX comptes Vinted aux MÊMES conversations (même acheteuse, même article, même offre) :
//    · boutique_a (A) — ouvert dans l'onglet de l'ordinateur allumé (`presence_*`, la forme de `publierPresence`) ;
//    · atelier_b (B)  — ouvert nulle part.
//  Ce navigateur n'a pas d'extension (comme l'iPhone) : A passe par la file « À distance » (le chemin d'extension
//  existant), B est en LECTURE SEULE. Rendu à 390 (tactile) et 1512, clair et sombre : Messages (liste, fil de A, fil de
//  B), Annonces, Ventes, Paramètres → Connexions. Jugé sur les data-* (data-agir, data-agir-badge) et sur la BASE (aucune
//  `cmd_dist_*` au nom de B ; une au nom de A après son envoi).
//    node scripts/bancs/agir-si-connecte.cjs                 (après npm run build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/agir-si-connecte.cjs
//    node scripts/bancs/agir-si-connecte.cjs --prouve        (chaque mutation du build doit rougir)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4893;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

// Mutations du BUILD (§6.1) : la porte affaiblie ⇒ rouge.
const MUTATIONS = {
  // la porte ne compare plus le compte de l'onglet : tout compte d'un ordinateur allumé passe
  'tout-compte': [[/\.some\(\((\w)\)=>\1&&\1\.site===(\w)&&\((\w)\|\|(\w)\(\2,\1\.id\)===(\w)\)\)/g, '.some(($1)=>$1&&$1.site===$2)']],
  // le champ « Répondre » n'est jamais éteint
  // (24 nov., lot messages-pro) la lecture seule n'est plus un champ éteint mais une barre : on la retire ⇒ le champ s'allume
  // (1er déc.) un bouton refusé n'est plus estompé (la règle CSS de la porte retirée) ⇒ rouge
  'bouton-net': [[/button\[data-agir="?lecture"?\]:not\(\[data-agir-ligne="?dedans"?\]\):not\(\.n-rangee\)/g, 'button[data-agir="lecture-x"]']],   // les deux règles (simple et :not(#_))
  'champ-allume': [[/return (\w+)\.ok\?(\w+)\.jsxs\("div",\{className:"vrm-agir-composer vrm-mp-compose",/g, 'return !0?$2.jsxs("div",{className:"vrm-agir-composer vrm-mp-compose",']],
};
if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env, timeout: 1500000, encoding: 'utf8' });
  const base = lancer([]); const vert = base.status === 0;
  console.log(`${vert ? '✅' : '❌'} passage sur le code tel quel : ${vert ? 'vert' : 'ROUGE'}`);
  if (!vert) console.log(String(base.stdout).split('\n').filter((l) => /❌/.test(l)).slice(0, 6).join('\n'));
  let rate = vert ? 0 : 1;
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m, '--court']); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length} contrôle(s))` : 'RESTE VERTE'}`);
    for (const l of rouges.slice(0, 3)) console.log('     ' + l.trim());
  }
  process.exit(rate ? 1 : 0);
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-agir-'));
function preparerDist() {
  const m = MUT && MUTATIONS[MUT];
  if (!m) return DIST0;
  const d = path.join(TMP, 'dist'); fs.cpSync(DIST0, d, { recursive: true }); let touche = 0;
  const marcher = (dir) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) marcher(p); else if (/\.(js|css)$/.test(f)) { const s = fs.readFileSync(p, 'utf8'); let t = s; for (const [a, b] of m) t = t.replace(a, b); if (t !== s) { fs.writeFileSync(p, t); touche++; } } } };
  marcher(d);
  if (!touche) { console.log(`❌ mutation ${MUT} : rien trouvé à muter dans dist/`); process.exit(2); }
  return d;
}
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002', APP = 'aaaaaaaaaaaaaaaa';
const CONV = { [A]: '7300001', [B]: '7300101' }, TX = { [A]: '8800001', [B]: '8800201' }, OID = { [A]: '9900001', [B]: '9900101' };
let M;

function semer() {
  const t = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
  for (const [u, dec] of [[A, 0], [B, 1]]) {
    // LES MÊMES conversations, la même acheteuse, le même article, la même offre — seule l'identité du compte change.
    const conv = CONV[u], tx = TX[u], oid = OID[u];
    app.push({ id: `harvest_${u}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'inbox', domain: 'www.vinted.fr', nItems: 1, capturedAt: iso(t - 2 * 60000),
      payload: { conversations: [{ id: Number(conv), unread: true, updated_at: iso(t - (4 + dec) * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea' }, item_photos: [] }], pagination: {} } } });
    app.push({ id: `harvest_${u}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'conv', capturedAt: iso(t - 2 * 60000), payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: { id: 5001, login: 'acheteuse_lea' }, transaction: { id: Number(tx), item_id: 91010001 + dec },
      messages: [
        { entity_type: 'message', created_at_ts: Math.round((t - 30 * 60000) / 1000), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
        { entity_type: 'offer_request_message', created_at_ts: Math.round((t - 5 * 60000) / 1000), entity: { offer_request_id: Number(oid), transaction_id: Number(tx), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
        { entity_type: 'message', created_at_ts: Math.round((t - 4 * 60000) / 1000), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
      ] } } } });
    const item = (id, title, prix) => ({ id: Number(id), title, size: '42', price: { amount: String(prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + id + '.jpg' } });
    app.push({ id: `harvest_${u}_listings`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'listings', nItems: 2, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: {}, items: [item(91010001 + dec, 'Nike P-6000 noire', 85), item(91020001 + dec, 'Adidas Samba blanche', 60)] } } });
    const order = (txx, title, status, tus, prix) => ({ transaction_id: Number(txx), title, status, transaction_user_status: tus, price: { amount: String(prix), currency_code: 'EUR' }, date: iso(t - 86400000), photo: { url: 'https://images1.vinted.net/t/o' + txx + '.jpg' }, conversation_id: Number(conv) });
    app.push({ id: `harvest_${u}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { order_details_enabled: true, pagination: {}, my_orders: [
      order(String(8800301 + dec), 'Nike Dunk Low', 'Bordereau envoyé au vendeur', 'needs_action', 95), order(String(8800401 + dec), 'Vans Old Skool', 'Commande finalisée', 'completed', 40)] } } });
  }
  // L'ordinateur allumé : A dans son onglet Vinted (la forme de `publierPresence`, background.js). B nulle part.
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.474.0', code: '5.474.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.474.0', code: '5.474.0', atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: '5.474.0', depassee: false } });
}
// Tient la présence fraîche (< 3 min) pendant le banc.
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };
const ORANGE = () => [...document.querySelectorAll('[data-agir], [data-agir-badge], [data-agir-composer] *')].some((x) => { for (const p of ['color', 'background-color']) { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x)[p]); if (m && +m[1] > 180 && +m[2] > 80 && +m[2] < 170 && +m[3] < 70) return true; } return false; });

async function ouvrirConv(pg, uid) {
  // Le toucher est rejoué tant que le fil de CE compte n'est pas ouvert (la liste peut se redessiner après une relecture).
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    presenceFraiche();
    const v = await pg.evaluate((u) => { const c = document.querySelector('[data-agir-composer="vinted"]'); if (c && c.getAttribute('data-agir-compte') === u) return { agir: c.getAttribute('data-agir'), compte: u };
      const x = document.querySelector(`[data-msg-groupe="vinted:${u}"] button[data-fil]`); if (x) x.click(); return null; }, uid).catch(() => null);
    if (v) return v;
    await attendre(1200);
  }
  return null;
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  const DIST = preparerDist();
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}${MUT ? ` · MUTATION « ${MUT} »` : ''}`);
  const COURT = process.argv.includes('--court');
  try {
    const formes = COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300)));
      // ── Messages : la liste, le badge par compte
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      const liste = await attendreQue(pg, ({ A, B }) => { const a = document.querySelector(`[data-msg-groupe="vinted:${A}"]`), b = document.querySelector(`[data-msg-groupe="vinted:${B}"]`); if (!a || !b) return null;
        const badges = [...document.querySelectorAll('[data-agir-badge]')].map((x) => x.getAttribute('data-agir-compte'));
        return badges.length ? { badges } : null; }, { A, B });
      await attendre(600); await photo(pg, `messages-liste-${nom}`);
      dit(!!liste && liste.badges.includes(B) && !liste.badges.includes(A), 'Messages : « Lecture seule » sur atelier_b, rien sur boutique_a (mêmes conversations)', JSON.stringify(liste));
      // (1er déc., messages-comptes) La rangée des plateformes : eBay TOUJOURS (même à 0), le nombre dans un BADGE à part ; puis
      // une puce par COMPTE (logo, nom, badge) ; toucher atelier_b ne montre que ses fils.
      const pu = await pg.evaluate(() => {
        const r = document.querySelector('[data-fp="messages"]'); const c = document.querySelector('[data-fc="messages"]');
        const badge = (x) => { const b = x.querySelector('[data-puce-badge]'); if (!b) return null; const st = getComputedStyle(b); return { t: b.textContent, fond: st.backgroundColor, dansNom: !!b.closest('.n-ad-puce-nom') }; };
        return { sites: r ? [...r.querySelectorAll('[data-fp-site]')].map((x) => ({ s: x.getAttribute('data-fp-site'), b: badge(x), aria: x.getAttribute('aria-label') })) : null,
          comptes: c ? [...c.querySelectorAll('[data-fc-compte]')].map((x) => ({ k: x.getAttribute('data-fc-compte'), n: x.getAttribute('data-fc-n'), nom: (x.querySelector('.n-ad-puce-nom') || {}).textContent || '', b: badge(x) })) : null };
      }).catch(() => null);
      const sEbay = pu && pu.sites && pu.sites.find((x) => x.s === 'ebay');
      dit(!!sEbay && pu.sites.map((x) => x.s).join() === 'toutes,vinted,leboncoin,ebay,vestiaire', 'Messages : une puce par plateforme, eBay compris (même sans message)', JSON.stringify(pu && pu.sites));
      const bV = pu && pu.sites && (pu.sites.find((x) => x.s === 'vinted') || {}).b;
      dit(!!bV && bV.t === '2' && !bV.dansNom && !/rgba\(0, 0, 0, 0\)|transparent/.test(bV.fond) && /conversations/.test((pu.sites.find((x) => x.s === 'vinted') || {}).aria || ''),
        'le nombre est un BADGE à part (sa pastille), il compte les conversations (2 = les fils de la liste), jamais collé au nom', JSON.stringify(bV));
      const kA = pu && pu.comptes && pu.comptes.find((x) => x.k === 'vinted:' + A), kB = pu && pu.comptes && pu.comptes.find((x) => x.k === 'vinted:' + B);
      dit(!!kA && !!kB && kA.nom === 'boutique_a' && kB.nom === 'atelier_b' && kA.n === '1' && kB.n === '1' && kB.b && kB.b.t === '1' && pu.comptes[0].k === 'tous',
        'une puce par COMPTE (Tous, boutique_a 1, atelier_b 1) : le nom du compte, le badge à part', JSON.stringify(pu && pu.comptes));
      await pg.click(`[data-fc="messages"] [data-fc-compte="vinted:${B}"]`).catch(() => {});
      await attendre(600); await photo(pg, `messages-puces-comptes-${nom}`);
      const gB = await pg.evaluate(() => [...document.querySelectorAll('[data-fils-tous] [data-msg-groupe]')].map((g) => g.getAttribute('data-msg-groupe'))).catch(() => null);
      dit(Array.isArray(gB) && gB.join() === 'vinted:' + B, 'toucher la puce atelier_b : seuls ses fils', JSON.stringify(gB));
      await pg.click('[data-fc="messages"] [data-fc-compte="tous"]').catch(() => {});
      await attendre(400);
      // ── Le fil de B : visible, champ éteint, raison + geste ; l'offre visible, ses gestes éteints ; un toucher n'envoie rien
      const fb = await ouvrirConv(pg, B);
      await attendre(800); await photo(pg, `messages-B-${nom}`);
      // (24 nov., lot messages-pro) La lecture seule se dit UNE fois, dans le bandeau en tête du fil (`[data-mp-raison]`) ; le
      // champ devient une barre fine (aucun champ, aucun « Envoyer ») — rien à toucher qui puisse envoyer.
      const vb = await pg.evaluate(() => { const c = document.querySelector('[data-agir-composer="vinted"]'); const ta0 = c && c.querySelector('textarea');
        const ta = ta0 ? ta0.disabled : (c && c.querySelector('[data-mp-compose-ro]') ? true : null);
        const btn0 = c && c.querySelector('[data-agir-envoyer]'); const btn = btn0 ? btn0.getAttribute('aria-disabled') : (ta === true ? 'true' : null);
        const raison = document.querySelector('[data-mp-raison]') || (c && c.querySelector('[data-n-raison]'));
        const off = [...document.querySelectorAll('[data-agir-offre] [data-agir]')].map((x) => x.getAttribute('data-agir'));
        const fil = /taille grand/.test(document.body.innerText || '');
        // (3 déc., train) Depuis le 2 déc. (main, Julien : « je ne veux plus de texte ») le champ fermé montre le cadenas, le geste et
        // « ? » ; la phrase (qui dit le compte et le geste) est pour le lecteur d'écran, la raison entière sous « ? ».
        const pq = !!(c && c.querySelector('[data-mp-ro-pourquoi]'));
        const visible = c ? [...c.querySelectorAll('*')].filter((e) => !e.closest('.vrm-sr') && e.children.length === 0 && e.getClientRects().length).map((e) => e.textContent.trim()).join(' ').replace(/\s+/g, ' ').trim() : '';
        return { ta, btn, raison: raison ? raison.innerText : '', off, fil, orange: false, pq, visible }; }).catch(() => null);
      dit(fb && fb.compte === B && fb.agir === 'lecture', 'fil de atelier_b : la porte dit « lecture seule »', JSON.stringify(fb));
      dit(vb && vb.fil && vb.ta === true && vb.btn === 'true' && /atelier_b/.test(vb.raison) && vb.pq, 'fil de atelier_b : messages lisibles, réponse éteinte (barre fine), la raison (« … atelier_b … ») et « ? » sur le champ fermé', JSON.stringify(vb));
      dit(vb && vb.visible.length <= 40, `fil de atelier_b : le champ fermé n'écrit pas de paragraphe (« ${vb && vb.visible} »)`, JSON.stringify(vb && vb.visible));
      dit(vb && vb.off.length >= 2 && vb.off.every((x) => x === 'lecture'), 'offre de atelier_b : visible, Accepter / Refuser éteints', JSON.stringify(vb && vb.off));
      // (1er déc., agir-connecte-partout) LA ligne courte, la même partout ; chaque bouton refusé est estompé et ne se presse pas.
      const pc = await pg.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const L = [...document.querySelectorAll('[data-agir-pc]')].filter(vis).map((e) => ((e.querySelector('.vrm-agir-pc-t') || e).textContent || '').trim());
        const btns = [...document.querySelectorAll('button[data-agir="lecture"]')].filter(vis);
        const estompe = (b) => { const o = Number(getComputedStyle(b).opacity); const l = b.querySelector('.n-bouton-libelle'); return o < 0.6 || (l && Number(getComputedStyle(l).opacity) < 0.6); };
        return { L, n: btns.length, libres: btns.filter((b) => b.getAttribute('aria-disabled') !== 'true' && !b.disabled).length, nets: btns.filter((b) => !estompe(b)).length };
      }).catch(() => null);
      dit(pc && pc.L.every((t) => t === 'Extension pas connectée sur ce compte'), 'fil de atelier_b : toute ligne de refus visible est LA ligne courte « Extension pas connectée sur ce compte », jamais un paragraphe', JSON.stringify(pc && pc.L));
      dit(pc && pc.n >= 2 && pc.libres === 0 && pc.nets === 0, 'fil de atelier_b : chaque bouton refusé est estompé et impossible à presser (aria-disabled)', JSON.stringify(pc));
      await pg.evaluate(() => { const b = document.querySelector('[data-agir-composer="vinted"] [data-agir-envoyer]'); if (b) b.click(); const r = document.querySelector('[data-agir-refuser]'); if (r) r.click(); }).catch(() => {});
      await attendre(1500);
      dit(!commandes().some((c) => c.compte === B), 'toucher « Envoyer » / « Refuser » sur atelier_b : AUCUNE commande au nom de B', JSON.stringify(commandes()));
      const orB = await pg.evaluate(ORANGE).catch(() => null);
      dit(orB === false, 'aucun orange sur les gestes éteints', orB);
      // ── Le fil de A : champ allumé ; un envoi part par la file (une commande au nom de A)
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, ({ A }) => !!document.querySelector(`[data-msg-groupe="vinted:${A}"] button[data-fil]`), { A });
      const fa = await ouvrirConv(pg, A);
      await attendreQue(pg, () => { const c = document.querySelector('[data-agir-composer="vinted"]'); return c && c.getAttribute('data-agir') === 'ok'; }, null, 20000);
      await photo(pg, `messages-A-${nom}`);
      dit(fa && fa.compte === A, 'fil de boutique_a ouvert', JSON.stringify(fa));
      const okA = await pg.evaluate(() => { const c = document.querySelector('[data-agir-composer="vinted"]'); return c ? { agir: c.getAttribute('data-agir'), ta: c.querySelector('textarea').disabled, off: [...document.querySelectorAll('[data-agir-offre] [data-agir]')].map((x) => x.getAttribute('data-agir')) } : null; }).catch(() => null);
      dit(okA && okA.agir === 'ok' && okA.ta === false && okA.off.length >= 2 && okA.off.every((x) => x === 'ok'), 'fil de boutique_a : champ, Accepter et Refuser allumés (l\'ordinateur a A dans son onglet)', JSON.stringify(okA));
      if (!COURT || true) {
        await pg.fill('[data-agir-composer="vinted"] textarea', 'Elle taille normalement, prenez votre pointure.').catch(() => {});
        await pg.click('[data-agir-composer="vinted"] [data-agir-envoyer]').catch(() => {});
        const parti = await attendreQue(pg, () => { const x = document.querySelector('[data-agir-composer="vinted"] [data-agir-issue]'); return x ? x.getAttribute('data-agir-issue') : null; }, null, 15000);
        const cA = commandes().filter((c) => c.compte === A && c.geste === 'repondre');
        // (1er déc.) depuis 5.452 (`envoisurs`) l'issue suit la commande : « attente » = déposée, l'extension ne l'a pas encore jouée (aucune extension au banc).
        dit((parti === 'ok' || parti === 'attente') && cA.length === 1 && cA[0].site === 'vinted' && cA[0].args && cA[0].args.conv === CONV[A] && cA[0].pour === U.id && !commandes().some((c) => c.compte === B),
          'envoi sur boutique_a : UNE commande `repondre` au nom de A (conversation de A), aucune pour B', JSON.stringify({ parti, cmds: commandes() }));
        await photo(pg, `messages-A-envoye-${nom}`);
      }
      if (!COURT) {
        // ── Annonces : le badge sur le groupe de B, pas sur A
        await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
        const an = await attendreQue(pg, () => { const b = [...document.querySelectorAll('[data-agir-badge]')].map((x) => x.getAttribute('data-agir-compte')); return (document.querySelector('[data-ad-repli]') || /Nike P-6000/.test(document.body.innerText || '')) && b.length ? { b } : null; }, null, 40000);
        await attendre(800); await photo(pg, `annonces-${nom}`);
        dit(!!an && an.b.includes(B) && !an.b.includes(A), 'Annonces : « Lecture seule » sur le groupe de atelier_b, pas sur boutique_a', JSON.stringify(an));
        // ── Ventes : la liste reste visible pour les deux comptes
        await pg.goto('https://vrm.center/?tab=ventes', { waitUntil: 'domcontentloaded' });
        const ve = await attendreQue(pg, () => (/Nike Dunk Low/.test(document.body.innerText || '') ? (document.body.innerText.match(/Nike Dunk Low/g) || []).length : null), null, 40000);
        await attendre(800); await photo(pg, `ventes-${nom}`);
        dit(ve >= 2, 'Ventes : les ventes des DEUX comptes restent visibles (lecture seule ≠ caché)', ve);
        // ── Paramètres → Connexions : le badge par compte
        await pg.goto('https://vrm.center/?tab=connexions', { waitUntil: 'domcontentloaded' });
        const cx = await attendreQue(pg, () => { const r = document.querySelector('[data-ecran-connexions]'); if (!r || !r.querySelector('[data-cnx-compte]')) return null; return [...r.querySelectorAll('[data-agir-badge]')].map((x) => x.getAttribute('data-agir-compte')); }, null, 40000);
        await attendre(800); await photo(pg, `parametres-connexions-${nom}`);
        dit(Array.isArray(cx) && cx.includes(B) && !cx.includes(A), 'Paramètres → Connexions : « Lecture seule » sur atelier_b seulement', JSON.stringify(cx));
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => null);
        dit(deb != null && deb <= 0, 'aucun débordement horizontal', deb);
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
