#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FAIRE UNE OFFRE » DANS LES MESSAGES (1er déc., ext. 5.474.0 `offreacheteur`)
//  Julien : « ajoute la possibilité de faire une offre depuis l'extension, d'accepter etc » et « pareil dans vrm ».
//  La vraie app (dist/), le monde inventé de messages-accepter-offre (Nike P-6000 affichée 85 €, prix mini 80 €) :
//    · C1 — l'acheteuse a écrit, AUCUNE offre d'elle n'attend : « Faire une offre » (≥ 44 px, aucun débordement) ;
//      82 € ⇒ « Proposer 82 € » ⇒ la feuille (l'acheteur pourra acheter à ce prix ; VRM tape le prix dans « Faire une offre »
//      de Vinted) — rien ne part avant « Oui » ⇒ UNE commande `contreOffre` + `proactif` (CETTE conversation, SA transaction,
//      l'article, 82 €) ; 75 € (sous le mini) ⇒ SA case, la feuille « sous ton plancher (80 €) », « Oui, proposer 75 € » ⇒ la
//      commande porte SA confirmation du chiffre ; 85 € (le prix affiché) ⇒ refusé, rien ne part ;
//    · C3 — une offre de 70 € EN ATTENTE : Refuser · Accepter · Contre-offre, et PAS « Faire une offre » ;
//    · extension 5.472.0 : « Faire une offre » ÉTEINT (la raison : mettre à jour), rien ne part.
//  À 390 (tactile) et 1512, clair et sombre. BANC_CAPTURE=/dossier pour les captures. BANC_PORT=4874 par défaut. --court : 390 clair.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4874;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-offres-partout-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002';
const C1 = '7300001', C2 = '7300002', C3 = '7300003', CB = '7300101', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
const AV = (n) => `https://images1.vinted.net/t/av-${n}/f800/profil.jpeg?s=banc`;
const NUMEROS = { [String(ITEM1)]: { numero: '124', min: '80', buyPrice: '40' } };
let M;

function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
  const inbox = (u, convs) => app.push({ id: `harvest_${u}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'inbox', domain: 'www.vinted.fr', nItems: convs.length, capturedAt: iso(t - 60000), payload: { conversations: convs, pagination: {} } } });
  inbox(A, [
    { id: Number(C1), unread: true, updated_at: iso(t - 4 * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, item_photos: [] },
    { id: Number(C2), unread: false, updated_at: iso(t - 50 * 60000), description: 'Merci, bien reçu !', opposite_user: { id: 5002, login: 'marc_92', photo: { url: 'https://static.vinted.com/assets/no-photo/user-clothing/system-photo/default.png', width: 100, height: 100, thumbnails: [] } }, item_photos: [] },
    { id: Number(C3), unread: false, updated_at: iso(t - 300 * 60000), description: 'Vous faites un prix pour deux ?', opposite_user: { id: 5003, login: 'zoe.k' }, item_photos: [] },
  ]);
  inbox(B, [{ id: Number(CB), unread: true, updated_at: iso(t - 20 * 60000), description: 'Toujours dispo ?', opposite_user: { id: 5004, login: 'hugo_sneak', photo: { url: AV('hugo') } }, item_photos: [] }]);
  const fil = (u, conv, opp, messages, tx, item) => app.push({ id: `harvest_${u}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'conv', capturedAt: iso(t - 60000),
    payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: opp, transaction: tx ? { id: Number(tx), item_id: item } : null, messages } } } });
  // C1 : l'acheteuse demande, AUCUNE offre d'elle en attente ⇒ « Faire une offre ».
  fil(A, C1, { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, [
    { entity_type: 'message', created_at_ts: ts(30), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
    { entity_type: 'message', created_at_ts: ts(26), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponible.', user_id: Number(A) } },
    { entity_type: 'message', created_at_ts: ts(4), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
  ], TX1, ITEM1);
  fil(A, C2, { id: 5002, login: 'marc_92' }, [{ entity_type: 'message', created_at_ts: ts(50), entity: { id: 4, body: 'Merci, bien reçu !', user_id: 5002 } }]);
  // C3 : une offre de 70 € EN ATTENTE ⇒ la carte (Refuser · Accepter · Contre-offre), jamais « Faire une offre ».
  fil(A, C3, { id: 5003, login: 'zoe.k' }, [{ entity_type: 'message', created_at_ts: ts(300), entity: { id: 5, body: 'Vous faites un prix pour deux ?', user_id: 5003 } },
    { entity_type: 'offer_request_message', created_at_ts: ts(290), entity: { offer_request_id: 9900003, transaction_id: 8800003, status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5003, status_title: 'En attente' } }], '8800003', ITEM1);
  fil(B, CB, { id: 5004, login: 'hugo_sneak', photo: { url: AV('hugo') } }, [{ entity_type: 'message', created_at_ts: ts(20), entity: { id: 6, body: 'Toujours dispo ?', user_id: 5004 } }]);
  const item = (id, title, prix) => ({ id: Number(id), title, size: '42', price: { amount: String(prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + id + '/f800/photo.jpeg' } });
  for (const u of [A, B]) app.push({ id: `harvest_${u}_listings`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'listings', nItems: 1, capturedAt: iso(t - 2 * 60000), payload: { code: 0, pagination: {}, items: u === A ? [item(ITEM1, 'Nike P-6000 noire', 85)] : [item(91020002, 'Adidas Samba blanche', 60)] } } });
  // Leboncoin : un fil (scalaires `meta->>`), son compte nommé.
  app.push({ id: 'lbc_fil_lbc-conv-1', owner: U.id, updated_at: iso(t), data: { n: 2, dernierAt: iso(t - 90 * 60000), apercu: 'Bonjour, encore disponible ?', dernierDeMoi: false, compte: 'lbc-account:7771', messages: [{ t: 'Bonjour, encore disponible ?', at: iso(t - 90 * 60000), deMoi: false }] } });
  app.push({ id: 'lbc_messages', owner: U.id, updated_at: iso(t), data: { comptes: { 7771: { name: 'Julie (Leboncoin)' } } } });
}
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

// La fausse extension : `ping` ⇒ ready, `etat` ⇒ son état (compte de l'onglet), `exec GET` d'une conversation ⇒ la conversation
// (600 ms : l'aller-retour à vinted.fr), toute écriture refusée (l'app n'en envoie aucune : elle dépose des commandes).
const PONT = ({ version, uid, login, convs }) => {
  window.__pont = { exec: [], etats: 0 };
  if (!version) return;
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') { window.__pont.etats++; post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: uid ? { uid, login } : null, cmds: {} } }); }
    if (d.__vmr === 'exec') {
      window.__pont.exec.push(d.method + ' ' + d.endpoint);
      const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(String(d.endpoint || ''));
      const c = d.method === 'GET' && m ? convs[m[1]] : null;
      setTimeout(() => post(c ? { __vmr: 'result', reqId: d.reqId, ok: true, status: 200, data: { conversation: c } } : { __vmr: 'result', reqId: d.reqId, ok: false, status: 0, data: null }), 600);
    }
  });
  post({ __vmr: 'ready', version });
};
// Les temps, mesurés DANS la page depuis le début de la navigation.
const TEMPS = () => {
  window.__t = {};
  const voir = () => {
    const t = Math.round(performance.now()), T = window.__t;
    if (T.copie == null && document.querySelector('[data-copie-ecran="messages"]')) T.copie = t;
    if (T.liste == null && document.querySelector('[data-fils-tous] button[data-fil]')) T.liste = t;
    if (T.clic != null && T.apercu == null && document.querySelector('.vrm-chat-panel [data-fil-apercu], .vrm-chat-panel .vrm-bulle')) T.apercu = t;
    if (T.clic != null && T.bulle == null && document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle')) T.bulle = t;
  };
  new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true });
};

async function contexte(nav, { mobile, sombre, ext }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  // Les photos de profil : deux images de couleur (la photo de Léa, celle d'Hugo) ; le reste, le gris du monde.
  await ctx.route(/images1\.vinted\.net\/t\/av-/, (r) => { const lea = /av-lea/.test(r.request().url());
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${lea ? '#7FA7C9' : '#9DBF8E'}"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/><rect x="18" y="62" width="60" height="34" rx="17" fill="#fff" opacity=".85"/></svg>` }); });
  const s = M.ouvrir(M.USERS.get(U.email));
  const convs = {};
  for (const r of M.st.tables.app_data) { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(r.id); if (m) convs[m[2]] = r.data.payload.conversation; }
  await ctx.addInitScript(({ s, uid, sombre, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, numeros: NUMEROS });
  await ctx.addInitScript(TEMPS);
  const V = { 'a-jour': { version: '5.474.0', uid: A, login: 'boutique_a' }, ancienne: { version: '5.472.0', uid: A, login: 'boutique_a' }, absente: { version: '' } }[ext];
  await ctx.addInitScript(PONT, { ...V, convs });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };

function lireListe() {
  const rows = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')];
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return {
    rows: rows.filter(vis).map((b) => ({ fil: b.getAttribute('data-fil'), tuile: (b.querySelector('[data-fil-tuile]') || {}).getAttribute ? b.querySelector('[data-fil-tuile]').getAttribute('data-fil-tuile') : null,
      img: !!b.querySelector('.vrm-av img'), ini: ((b.querySelector('.vrm-av-ini') || {}).textContent || '').trim(), bulle: !!b.querySelector('[data-n-glyphe="chat"], .n-tuile-paire') })),
    selects: document.querySelectorAll('select[data-msg-action], select[data-msg-site], [data-fils-tous] select').length,
    puces: [...document.querySelectorAll('[data-fp="messages"] [data-fp-site]')].map((x) => x.getAttribute('data-fp-site')),
    compte: !!document.querySelector('[data-fsc="messages"] [data-fsc-ouvrir="comptes"]'),   // (5 déc.) « Comptes » de la rangée du haut
    statut: (() => { const s = document.querySelector('[data-msg-statut]'); return s ? { etat: s.getAttribute('data-msg-statut'), code: s.getAttribute('data-msg-statut-code'), compte: s.getAttribute('data-msg-statut-compte'), at: s.getAttribute('data-msg-statut-at'), texte: s.innerText } : null; })(),
    onglet: [...document.querySelectorAll('[data-msg-groupe-onglet="1"]')].map((g) => g.getAttribute('data-msg-groupe')),
    pageDeb: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}
async function ouvrirFil(pg, conv) {
  await pg.evaluate((c) => { window.__t.clic = Math.round(performance.now()); window.__t.apercu = null; window.__t.bulle = null; const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}


const BLOC = () => { const b = document.querySelector('[data-faire-offre-fil] [data-contre-ouvrir]'); if (!b) return null; try { b.scrollIntoView({ block: 'center' }); } catch (_) {}
  const q = b.getBoundingClientRect(); return { agir: b.getAttribute('data-agir'), raison: b.getAttribute('data-agir-raison'), txt: b.innerText, h: q.height, w: q.width, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth }; };
const offres = () => commandes().filter((c) => c.geste === 'contreOffre' && c.site === 'vinted' && c.args && c.args.proactif === true);

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  const ouvrirMessages = async (pg) => { await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' }); await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 4 ? true : null); await attendre(1500); };
  const saisir = async (pg, v) => {
    if (!(await pg.$('[data-faire-offre-fil] [data-contre-saisi]'))) { await pg.click('[data-faire-offre-fil] [data-contre-ouvrir]').catch(() => {}); await attendreQue(pg, () => document.querySelector('[data-faire-offre-fil] [data-contre-saisi]') ? true : null, null, 8000); }
    await pg.fill('[data-faire-offre-fil] [data-contre-saisi]', v); await attendre(400);
    return pg.evaluate(() => { const b = document.querySelector('[data-faire-offre-fil] [data-contre-envoyer]'); const r = document.querySelector('[data-faire-offre-fil] [data-agir-contre-code]'); const conseil = document.querySelector('[data-faire-offre-fil] .vrm-mp-contre-regle'); const f = document.querySelector('[data-faire-offre-fil] [data-agir-contre-forcer]');
      return { v: b && b.getAttribute('data-contre-envoyer'), dis: b && b.getAttribute('aria-disabled'), txt: b && b.innerText, code: r && r.getAttribute('data-agir-contre-code'), regle: r && r.innerText, phrase: conseil ? conseil.innerText : '', forcer: !!f }; });
  };
  const feuille = (pg) => attendreQue(pg, () => { const o = document.querySelector('[data-contre-confirmer]'); if (!o) return null; const g = document.querySelector('[data-contre-garde-raison]'); const p = document.querySelector('[data-contre-prix]'); const fp = document.querySelector('[data-contre-fait-par]');
    return { oui: o.innerText, val: o.getAttribute('data-contre-confirmer'), garde: g && g.getAttribute('data-contre-garde-raison'), gardeTxt: g && g.innerText, peut: p && p.innerText, faitPar: fp && fp.innerText }; }, null, 8000);
  try {
    const formes = COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      for (const ext of ['a-jour', 'ancienne']) {
        console.log(`\n── ${nom} · extension ${ext === 'a-jour' ? '5.474.0' : '5.472.0'}`);
        semer();
        const ctx = await contexte(nav, { mobile, sombre, ext }); const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
        await ouvrirMessages(pg);
        const lu = await ouvrirFil(pg, C1);
        await attendreQue(pg, BLOC, null, 20000); await attendre(1000);
        const b = await pg.evaluate(BLOC);
        dit(lu && b && b.h >= 44 && b.deb <= 0, `${nom} ${ext} : « Faire une offre » dans le fil sans offre, au moins 44 px, aucun débordement`, JSON.stringify(b));
        if (ext === 'a-jour') {
          dit(b && b.agir === 'ok' && b.txt.trim() === 'Proposer une offre', `${nom} : extension 5.474.0 ⇒ UN bouton « Proposer une offre », allumé`, JSON.stringify(b));
          // (1er déc., Julien : « non fais pas de suggestion de prix ») : aucun prix proposé, aucun bouton « Proposer N € » ; le champ s'ouvre VIDE.
          const vide = await pg.evaluate(() => { const z = document.querySelector('[data-faire-offre-fil]'); return { boutons: [...z.querySelectorAll('button')].map((x) => x.innerText.trim()), suggere: !!document.querySelector('[data-contre-suggere], [data-agir-contre]'), champ: !!z.querySelector('[data-contre-saisi]') }; });
          await pg.click('[data-faire-offre-fil] [data-contre-ouvrir]').catch(() => {});
          await attendreQue(pg, () => document.querySelector('[data-faire-offre-fil] [data-contre-saisi]') ? true : null, null, 8000);
          const v0 = await pg.evaluate(() => { const i = document.querySelector('[data-faire-offre-fil] [data-contre-saisi]'); const z = document.querySelector('[data-faire-offre-fil]'); return { valeur: i ? i.value : null, ph: i ? i.placeholder : null, euros: (z.innerText.match(/\d+\s?€/g) || []) }; });
          dit(JSON.stringify(vide.boutons) === '["Proposer une offre"]' && !vide.suggere && !vide.champ && v0.valeur === '' && !/\d/.test(v0.ph || '') && v0.euros.length === 0,
            `${nom} : aucune suggestion — un seul bouton, puis un champ VIDE sans aucun montant écrit`, JSON.stringify({ vide, v0 }));
          await photo(pg, `faire-offre-fil-${nom}`);
          // 1) 82 € (au-dessus du mini, sous le prix affiché) ⇒ la feuille, puis UNE commande
          const s1 = await saisir(pg, '82');
          dit(s1 && s1.v === '8200' && s1.dis !== 'true' && /Proposer 82/.test(s1.txt || '') && s1.code === 'ok' && s1.phrase === '', `${nom} : 82 € ⇒ « Proposer 82 € » prêt, et AUCUNE phrase de conseil (« au-dessus de ton plancher » n'est pas dit)`, JSON.stringify(s1));
          await photo(pg, `faire-offre-saisie-${nom}`);
          await pg.click('[data-faire-offre-fil] [data-contre-envoyer]').catch(() => {});
          const f1 = await feuille(pg);
          dit(f1 && f1.val === '8200' && /acheter à ce prix/.test(f1.peut || '') && /Faire une offre/.test(f1.faitPar || '') && /Oui, proposer 82/.test(f1.oui) && !f1.garde,
            `${nom} : la feuille dit que l'acheteur pourra acheter à 82 € et que VRM tape le prix dans « Faire une offre » de Vinted`, JSON.stringify(f1));
          dit(offres().length === 0, `${nom} : rien n'est parti avant « Oui »`, JSON.stringify(commandes()));
          await attendre(800); await photo(pg, `faire-offre-feuille-${nom}`);
          await pg.click('[data-contre-confirmer]').catch(() => {});
          await attendre(3000);
          let cs = offres();
          dit(cs.length === 1 && cs[0].compte === A && String(cs[0].args.conv) === C1 && String(cs[0].args.tx) === TX1 && Number(cs[0].args.prix) === 82 && String(cs[0].args.itemId) === String(ITEM1) && cs[0].args.oid == null && cs[0].args.confirmeC == null,
            `${nom} : « Oui » ⇒ UNE commande — boutique_a, CETTE conversation, SA transaction, l'article, 82 €, aucune offre reçue nommée`, JSON.stringify(cs));
          const suivi = await attendreQue(pg, () => { const p = document.querySelector('[data-faire-offre-fil] [data-agir-suivi], [data-faire-offre-fil] [data-agir-issue]'); return p ? p.innerText : null; }, null, 6000);
          dit(!!suivi, `${nom} : la ligne de suivi s'affiche sous « Faire une offre »`, String(suivi));
          await photo(pg, `faire-offre-envoyee-${nom}`);
          // 2) 75 € (sous le mini 80 €) ⇒ SA case, la feuille « sous ton plancher », SA confirmation du chiffre
          await ouvrirMessages(pg); await ouvrirFil(pg, C1); await attendreQue(pg, BLOC, null, 20000); await attendre(800);
          const s2 = await saisir(pg, '75');
          dit(s2 && s2.dis === 'true' && s2.forcer && s2.code === 'sousPlancher', `${nom} : 75 € sous le mini ⇒ éteint tant que SA case n'est pas cochée`, JSON.stringify(s2));
          await pg.click('[data-faire-offre-fil] [data-agir-contre-forcer]').catch(() => {});
          await pg.click('[data-faire-offre-fil] [data-contre-envoyer]').catch(() => {});
          const f2 = await feuille(pg);
          dit(f2 && /plancher/.test(f2.garde || '') && /80/.test(f2.gardeTxt || '') && /Oui, proposer 75/.test(f2.oui), `${nom} : la feuille dit « sous ton plancher (80 €) », « Oui, proposer 75 € »`, JSON.stringify(f2));
          await attendre(700); await photo(pg, `faire-offre-plancher-${nom}`);
          await pg.click('[data-contre-confirmer]').catch(() => {});
          await attendre(3000);
          cs = offres().filter((c) => Number(c.args.prix) === 75);
          dit(cs.length === 1 && Number(cs[0].args.confirmeC) === 7500, `${nom} : « Oui » ⇒ la commande porte SA confirmation du chiffre exact (75,00 €)`, JSON.stringify(offres()));
          // 3) 85 € = le prix affiché ⇒ ce n'est pas une offre : rien ne part
          await ouvrirMessages(pg); await ouvrirFil(pg, C1); await attendreQue(pg, BLOC, null, 20000); await attendre(800);
          const n0 = offres().length;
          const s3 = await saisir(pg, '85');
          await pg.click('[data-faire-offre-fil] [data-contre-envoyer]').catch(() => {}); await attendre(1000);
          dit(s3 && s3.code === 'pasSousAffiche' && s3.dis === 'true' && /prix affiché/.test(s3.regle || '') && !(await pg.$('[data-contre-confirmer]')) && offres().length === n0,
            `${nom} : 85 € (le prix affiché) ⇒ « ce n'est pas une offre », rien ne s'ouvre, rien ne part`, JSON.stringify(s3));
          await photo(pg, `faire-offre-prix-affiche-${nom}`);
          // 4) une offre EN ATTENTE : la carte (Refuser · Accepter · Contre-offre), jamais « Faire une offre »
          await ouvrirMessages(pg); await ouvrirFil(pg, C3);
          await attendreQue(pg, () => document.querySelector('[data-agir-accepter]') ? true : null, null, 20000); await attendre(1000);
          const c3 = await pg.evaluate(() => ({ suggere: !!document.querySelector('[data-contre-suggere], [data-agir-contre]'), libelles: [...document.querySelectorAll('.vrm-chat-offre-actions button')].map((x) => x.innerText.trim()), acc: document.querySelector('[data-agir-accepter]') && document.querySelector('[data-agir-accepter]').getAttribute('data-agir'), ref: document.querySelector('[data-agir-refuser]') && document.querySelector('[data-agir-refuser]').getAttribute('data-agir'),
            contre: !!document.querySelector('.vrm-chat-offre-actions [data-contre-ouvrir]'), faire: !!document.querySelector('[data-faire-offre-fil]') }));
          dit(c3.acc === 'ok' && c3.ref === 'ok' && c3.contre && !c3.faire && !c3.suggere && !c3.libelles.some((t) => /^Proposer\s+\d/.test(t)), `${nom} : une offre en attente ⇒ Refuser · Accepter · Contre-offre, pas « Proposer une offre », aucun montant suggéré`, JSON.stringify(c3));
          await photo(pg, `offre-recue-carte-${nom}`);
        } else {
          dit(b && b.agir === 'lecture' && /retard/.test(b.raison || ''), `${nom} : extension 5.472.0 ⇒ « Faire une offre » ÉTEINT (mettre à jour)`, JSON.stringify(b));
          await pg.click('[data-faire-offre-fil] [data-contre-ouvrir]').catch(() => {}); await attendre(1000);
          dit(!(await pg.$('[data-faire-offre-fil] [data-contre-saisi]')) && offres().length === 0, `${nom} : toucher éteint ⇒ rien ne s'ouvre, rien ne part`, JSON.stringify(commandes()));
          await photo(pg, `faire-offre-ancienne-${nom}`);
        }
        dit(erreurs.length === 0, `${nom} ${ext} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
