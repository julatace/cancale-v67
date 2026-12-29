// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT NE DIT « PAS RELIÉ » QUE PROUVÉ, ET IL DIT CE QUE L'EXTENSION ENVOIE À VRM (11 déc., ext. 5.619 `robotrelie`)
//
//  Julien (11 déc., 17:18, Chrome sur Mac, vinted.fr/inbox, une vente « Vendu · Emballe et envoie ») : le robot disait
//  « Pas relié à VRM. » alors que l'extension était reliée. Ici le VRAI vrm-capte.js sur une fausse page Vinted inbox, relié
//  au VRAI fond (background.js en vm, `_pont-panneau.cjs`), base et serveur d'authentification inventés (dépôt public) :
//   K1  relié (jeton valide) : « Allumé sur Vinted · shop_sophie » ;
//   K2  jeton à renouveler, serveur d'authentification qui ne répond pas : JAMAIS « Pas relié » ; son toucher ⇒ « Je vérifie
//       le lien avec VRM… » ;
//   K3  le serveur REFUSE la session : « Pas relié à VRM. » + « Me connecter » ;
//   K4  le fond RANGE le bordereau de la vente (storeLabel, base OK) ⇒ « Bordereau capté · N° 234 · shop_sophie » (une fois : recapté ⇒ rien), puis « C'est dans
//       VRM. » ; une vente NOUVELLE rangée ⇒ « Vente lue · N° 234 » ;
//   K5  la base ne prend pas le bordereau : gardé dans la file ⇒ « Bordereau pas encore envoyé · N° 234 · je réessaie seul » ;
//       refusé (pas gardé) ⇒ « Bordereau pas envoyé · N° 234 · réessaie » ; jamais « C'est dans VRM » ;
//   K6  eBay : l'étiquette rangée ⇒ « Bordereau capté » sur la page eBay ; Vestiaire : bordereau rangé ⇒ dit ;
//       Leboncoin : une vente rangée ⇒ « Vente lue ».
//  Images : --sortie=<dossier> (défaut scripts/bancs/captures/robot-relie), 1512 clair (et 390 pour K4).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'robot-relie');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const TX = '11100001', ITEM = '111234';
const PDF = Buffer.from('%PDF-1.4 banc').toString('base64');

// La fausse page « Messages » de Vinted : une conversation de vente fraîche (tout inventé).
const INBOX = `<div style="display:flex;gap:0;height:760px;border:1px solid #e5e5e5;border-radius:6px;overflow:hidden;font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#171717">
  <aside style="width:320px;border-right:1px solid #e5e5e5"><div style="padding:16px;font-weight:600;font-size:18px">Messages</div>
    <div style="display:flex;gap:12px;padding:12px 16px;background:#f2f8f8"><div style="width:48px;height:48px;border-radius:6px;background:#d9d4cc;position:relative"></div>
      <div><b>acheteuse_banc</b><div style="color:#4d4d4d">Vendu · Emballe et envoie</div></div></div>
    <div style="display:flex;gap:12px;padding:12px 16px"><div style="width:48px;height:48px;border-radius:6px;background:#e8e5df"></div><div><b>autre_membre</b><div style="color:#4d4d4d">Merci !</div></div></div></aside>
  <section style="flex:1;padding:20px"><div style="font-weight:600;font-size:16px">acheteuse_banc</div>
    <div style="margin-top:16px;padding:16px;border:1px solid #e5e5e5;border-radius:6px;max-width:520px"><b>Vendu</b><div>Emballe et envoie la commande.</div>
      <div style="margin-top:8px;color:#4d4d4d">Shop2Shop by Chronopost · bordereau à imprimer</div>
      <button style="margin-top:12px;background:#007782;color:#fff;border:0;border-radius:4px;padding:10px 16px">Imprimer le bordereau</button></div></section></div>`;

const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', coche: !!q('[data-dit] .ok'), humeur: q('[data-coin]').getAttribute('data-humeur') || '',
    actes: Array.from(r.querySelectorAll('[data-acts] button')).filter((b) => !b.closest('[hidden]')).map((b) => b.textContent) };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
// Tout ce que le robot dit pendant `ms` (pour juger « jamais »).
async function ecouter(pg, ms) {
  const vus = new Set(); const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.dit) vus.add(e.dit); await pg.waitForTimeout(80); }
  return [...vus];
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };

// Le monde : session réglable, faux serveur d'authentification, la vente 11100001 reliée à la fiche N° 234 par identité.
async function monde({ session, auth = 'ok', url = 'https://www.vinted.fr/inbox/5011100001', allume = false, store = {}, ecritureKO } = {}) {
  const T0 = Date.now();
  const st = Object.assign({ vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } }, store);
  if (session) st.vrmSession = session;
  if (allume) st.vrmCapteAllume = { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 };
  const m = await P.monde({ url, store: st, lignes: {
    main: { vinted_annonce_numeros: { [ITEM]: { numero: '234', accountId: P.UID }, 111000: { numero: '120', accountId: P.UID } } },
    [`harvest_${P.UID}_txn_${TX}`]: { type: 'txn', payload: { transaction: { id: Number(TX), item_id: Number(ITEM) } } },
    vc_ventes: { ventes: {} },
    ebay_comptes: { comptes: { u1: { username: 'sophie_ebay' } } },
  } });
  const fe = m.f.ctx.fetch;
  m.f.ctx.fetch = (u, o) => {
    if (/\/auth\/v1\/token/.test(String(u))) {
      const rep = (status, body) => ({ ok: status < 300, status, headers: { get: () => 'application/json' }, text: async () => JSON.stringify(body), json: async () => body });
      if (auth === 'pend') return new Promise(() => {});
      if (auth === 'refus') return Promise.resolve(rep(400, { error_code: 'refresh_token_not_found' }));
      return Promise.resolve(rep(200, { access_token: 'jeton.neuf', refresh_token: 'r2', expires_in: 3600, user: { id: P.OWNER } }));
    }
    if (/stockage\.banc/.test(String(u))) { const b = Buffer.concat([Buffer.from('%PDF-1.4 '), Buffer.alloc(200, 32)]); return Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/pdf' }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }); }
    if (ecritureKO && /\/rest\/v1\/app_data/.test(String(u)) && o && o.method === 'POST' && ecritureKO(String(o.body || ''))) return Promise.resolve(ecritureKO.reponse || { ok: false, status: 503, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) });
    return fe(u, o);
  };
  m.f.ctx.bordereauAttendu = async () => TX;
  return m;
}
const SESSION_OK = () => ({ access_token: 'jeton.banc', refresh_token: 'r', user_id: P.OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 3600e3 });
const SESSION_PERIMEE = () => ({ access_token: 'jeton.vieux', refresh_token: 'r', user_id: P.OWNER, email: 'banc@vrm.test', expires_at: Date.now() - 60e3 });
const CFG = { largeur: 1512, hauteur: 900, robot: true, corps: INBOX };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    // ── K1 relié
    { const m = await monde({ session: SESSION_OK() }); const t = await P.ouvrir(nav, m, Object.assign({ url: 'https://www.vinted.fr/inbox/5011100001' }, CFG));
      try { const e = await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie'); dit(!!e && e.dit === 'Allumé sur Vinted · shop_sophie', 'K1 relié : « Allumé sur Vinted · shop_sophie »', e && e.dit); await photo(t.pg, 'k1-relie');
        dit(t.erreurs.length === 0, 'K1 aucune erreur de page', t.erreurs.join(' | ')); } finally { await t.fermer(); } }
    // ── K2 pas su
    { const m = await monde({ session: SESSION_PERIMEE(), auth: 'pend' }); const t = await P.ouvrir(nav, m, Object.assign({ url: 'https://www.vinted.fr/inbox/5011100001' }, CFG));
      try { const vus = await ecouter(t.pg, 8000);
        dit(!vus.some((x) => /Pas relié/.test(x)), `K2 jeton à renouveler, serveur muet : jamais « Pas relié » (dit : ${JSON.stringify(vus)})`);
        await photo(t.pg, 'k2-pas-su-silence');
        await t.pg.evaluate(() => { const r = document.querySelector('vrm-robot').shadowRoot; r.querySelector('[data-bot]').click(); });
        const e = await attendre(t.pg, (x) => x.dit === 'Je vérifie le lien avec VRM…', 6000);
        dit(!!e && e.dit === 'Je vérifie le lien avec VRM…', 'K2 son toucher : « Je vérifie le lien avec VRM… »', e && e.dit);
        await t.pg.waitForTimeout(250); await photo(t.pg, 'k2-pas-su-toucher'); } finally { await t.fermer(); } }
    // ── K3 refus du serveur
    { const m = await monde({ session: SESSION_PERIMEE(), auth: 'refus' }); const t = await P.ouvrir(nav, m, Object.assign({ url: 'https://www.vinted.fr/inbox/5011100001' }, CFG));
      try { const e = await attendre(t.pg, (x) => x.dit === 'Pas relié à VRM.');
        dit(!!e && e.dit === 'Pas relié à VRM.' && e.actes.some((a) => a === 'Me connecter' || a === 'Se connecter avec VRM'), 'K3 le serveur refuse : « Pas relié à VRM. » + « Me connecter »', e && JSON.stringify(e));
        await t.pg.waitForTimeout(250); await photo(t.pg, 'k3-pas-relie-prouve'); } finally { await t.fermer(); } }
    // ── K4 bordereau envoyé, vente lue (390 et 1512)
    for (const c of [{ largeur: 1512, hauteur: 900 }, { largeur: 390, hauteur: 844, mobile: true }]) {
      const m = await monde({ session: SESSION_OK(), allume: true });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG, c, { url: 'https://www.vinted.fr/inbox/5011100001' }));
      try {
        await t.pg.waitForTimeout(1200);
        const rr = await m.f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF);
        // 21 déc. (robotBordereauCapte) : « Bordereau capté · N° 234 · compte », dit UNE fois.
        const e = await attendre(t.pg, (x) => /^Bordereau capté · N° 234 · .{3,60} · shop_sophie$/.test(x.dit));   // la phrase ENTIÈRE (le robot l'écrit lettre à lettre)
        dit(rr === true && !!e && /^Bordereau capté · N° 234 · .{3,60} · shop_sophie$/.test(e.dit), `K4 ${c.largeur} : bordereau rangé ⇒ « Bordereau capté · N° 234 · <titre de SA vente> · shop_sophie » (${e && e.dit})`, e && e.dit);
        await t.pg.waitForTimeout(200); await photo(t.pg, `k4-${c.largeur}-bordereau-envoye`);
        const e2 = await attendre(t.pg, (x) => /^Bordereau capté/.test(x.dit) && x.coche, 3000);
        dit(!!e2, `K4 ${c.largeur} : la coche sur la même phrase (26 déc. : plus de « C'est dans VRM. » après)`);
        await attendre(t.pg, (x) => !x.parle, 9000);
        // La même étiquette recaptée : jamais redite.
        await m.f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF);
        const re = await ecouter(t.pg, 4000);
        dit(!re.some((x) => /Bordereau capté/.test(x)), `K4 ${c.largeur} : la même étiquette recaptée ⇒ rien de redit (dit : ${JSON.stringify(re)})`);
        // Une vente NOUVELLE rangée : un point de départ, puis la vente née après lui.
        await m.f.ctx.annoncerCapte('vinted', P.UID, 'ventes', [{ id: '1', t: Date.now() - 864e5 }]);
        await m.f.ctx.chrome.storage.local.set({ vrmCapteLots: {} });
        await m.f.ctx.capteVinted(P.UID, 'orders_sold', { my_orders: [{ transaction_id: Number(TX), date: new Date().toISOString() }] });
        // (main, 5.738 robotdiff) le robot peut nommer la vente (« 1 nouvelle vente : titre ») au lieu de « Vente lue · N° ».
        const e3 = await attendre(t.pg, (x) => x.dit === 'Vente lue · N° 234' || /^1 nouvelle vente/.test(x.dit));
        dit(!!e3 && (e3.dit === 'Vente lue · N° 234' || /^1 nouvelle vente/.test(e3.dit)), `K4 ${c.largeur} : une vente nouvelle rangée ⇒ « Vente lue · N° 234 »`, e3 && e3.dit);
        await t.pg.waitForTimeout(200); await photo(t.pg, `k4-${c.largeur}-vente-lue`);
        dit(t.erreurs.length === 0, `K4 ${c.largeur} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
    // ── K5 bordereau PAS envoyé : gardé (503) puis refusé (400)
    for (const [nom, rep, attendu] of [['garde', null, 'Bordereau pas encore envoyé · N° 234 · je réessaie seul'], ['ko', { ok: false, status: 400, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) }, 'Bordereau pas envoyé · N° 234 · réessaie']]) {
      const ko2 = (b) => /_label_/.test(b); if (rep) ko2.reponse = rep;
      const m = await monde({ session: SESSION_OK(), allume: true, ecritureKO: ko2 });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { url: 'https://www.vinted.fr/inbox/5011100001' }));
      try {
        await t.pg.waitForTimeout(1200);
        const rr = await m.f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF);
        const vus = await ecouter(t.pg, 7000);
        if (nom === 'garde') dit(rr === false && !vus.length, 'K5 garde : gardé puis renvoyé seul ⇒ rien à faire, rien de dit (26 déc.)', JSON.stringify(vus));
        else dit(rr === false && vus.includes(attendu), `K5 ${nom} : « ${attendu} »`, JSON.stringify(vus));
        dit(!vus.some((x) => /C’est dans VRM|Bordereau envoyé/.test(x)), `K5 ${nom} : jamais « Bordereau envoyé » ni « C'est dans VRM »`, JSON.stringify(vus));
        dit(nom !== 'garde' || !vus.includes('Gardé ici, renvoyé plus tard.'), `K5 ${nom} : la phrase générale « Gardé ici » ne double pas celle du bordereau`, JSON.stringify(vus));
      } finally { await t.fermer(); }
      if (nom === 'garde') continue;
      // la photo : rejouée, prise pendant la phrase
      const m2 = await monde({ session: SESSION_OK(), allume: true, ecritureKO: ko2 });
      const t2 = await P.ouvrir(nav, m2, Object.assign({}, CFG, { url: 'https://www.vinted.fr/inbox/5011100001' }));
      try { await t2.pg.waitForTimeout(1200); await m2.f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF); const e = await attendre(t2.pg, (x) => x.dit === attendu, 8000); await t2.pg.waitForTimeout(150); if (e) await photo(t2.pg, `k5-bordereau-${nom}`); } finally { await t2.fermer(); }
    }
    // ── K6 eBay, Vestiaire, Leboncoin
    { const m = await monde({ session: SESSION_OK(), url: 'https://www.ebay.fr/sh/ord' }); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { corps: '<h1>Commandes eBay</h1>', url: 'https://www.ebay.fr/sh/ord' }));
      try { const e = await attendre(t.pg, (x) => x.dit === 'Allumé sur eBay · sophie_ebay'); dit(!!e && e.dit === 'Allumé sur eBay · sophie_ebay', 'K6 eBay : « Allumé sur eBay · sophie_ebay » (son seul compte eBay relié dans VRM)', e && e.dit);
        await photo(t.pg, 'k6-ebay-allume'); } finally { await t.fermer(); } }
    { const m = await monde({ session: SESSION_OK(), allume: true, url: 'https://www.ebay.fr/sh/ord' }); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { corps: '<h1>Commandes eBay</h1>', url: 'https://www.ebay.fr/sh/ord' }));
      try { await t.pg.waitForTimeout(1200); await m.f.ctx.robotBordereauCapte('ebay', '', [{ id: '11-22-33' }]);
        const e = await attendre(t.pg, (x) => /^Bordereau capté/.test(x.dit)); dit(!!e && /^Bordereau capté/.test(e.dit), 'K6 eBay : étiquette rangée ⇒ « Bordereau capté »', e && e.dit);
        await t.pg.waitForTimeout(150); await photo(t.pg, 'k6-ebay-bordereau'); } finally { await t.fermer(); } }
    { const m = await monde({ session: SESSION_OK(), allume: true, url: 'https://fr.vestiairecollective.com/account/sales/', store: { vrmVcOnglets: { 7: { compte: 'vc77', at: Date.now() } } } });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { corps: '<h1>Mes ventes</h1>', url: 'https://fr.vestiairecollective.com/account/sales/' }));
      try { await t.pg.waitForTimeout(1200); await m.f.ctx.rangerVcTimeline({ productId: '12345678', bordereau: 'https://stockage.banc/b.pdf', suivi: 'X1', transporteur: 'Banc' }, 'vc77');
        const e = await attendre(t.pg, (x) => /^Bordereau capté/.test(x.dit)); dit(!!e && /^Bordereau capté/.test(e.dit), 'K6 Vestiaire : bordereau rangé ⇒ « Bordereau capté »', e && e.dit);
        await t.pg.waitForTimeout(150); await photo(t.pg, 'k6-vestiaire-bordereau'); } finally { await t.fermer(); } }
    { const m = await monde({ session: SESSION_OK(), allume: true, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', store: { vrmLbcCompte: { v: 2, id: 'lbc-account:77', name: 'banc_lbc' } } });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { corps: '<h1>Mes transactions</h1>', url: 'https://www.leboncoin.fr/compte/part/mes-annonces' }));
      try { await t.pg.waitForTimeout(1200);
        await m.f.ctx.capteLbc('ventes', [{ account: 'lbc-account:77', txId: 'L0', dateVente: new Date(Date.now() - 864e5).toISOString() }], (x) => x.account, (x) => x.txId, (x) => x.dateVente);
        await m.f.ctx.chrome.storage.local.set({ vrmCapteLots: {} });
        await m.f.ctx.capteLbc('ventes', [{ account: 'lbc-account:77', txId: 'L1', dateVente: new Date().toISOString() }], (x) => x.account, (x) => x.txId, (x) => x.dateVente);
        const e = await attendre(t.pg, (x) => x.dit === 'Vente lue'); dit(!!e && e.dit === 'Vente lue', 'K6 Leboncoin : une vente rangée ⇒ « Vente lue »', e && e.dit);
        await t.pg.waitForTimeout(150); await photo(t.pg, 'k6-leboncoin-vente'); } finally { await t.fermer(); } }
    // ── K7 Kops (5.619 `kopsbilan`, Julien : « dire précisément TOUT ce qui a été capté ») : le VRAI fond range une passe
    //  (deux comptes, trois achats) puis le robot de la page dit chaque chose écrite ; écriture refusée ⇒ aucun nombre.
    for (const [largeur, hauteur, mobile] of [[390, 844, true], [1512, 900, false]]) {
      // (la ligne `harvest_{compte VRM}_achats_tiers_t3` exige un identifiant de compte VRM de la forme réelle)
      const m = await monde({ session: Object.assign(SESSION_OK(), { user_id: '00000000-0000-4000-8000-0000000000b7' }), allume: true, url: 'https://kops.gg/purchases' });
      m.f.ctx.tiersBattement = async () => ({ lis: true });
      const t = await P.ouvrir(nav, m, { largeur, hauteur, mobile, robot: true, corps: '<h1>Purchases</h1>', url: 'https://kops.gg/purchases' });
      try {
        await t.pg.waitForTimeout(1500); await attendre(t.pg, (x) => !x.parle, 9000);
        const q = m.f.ctx.tiersPaquet({ achats: [
          { tx: '6100001', items: ['61001'], compte: 'achat_lea', compteId: '7101', prixC: 1500, totalC: 1700 },
          { tx: '6100002', items: ['61002'], compte: 'achat_lea', compteId: '7101', prixC: 900, totalC: 1100 },
          { tx: '6100003', items: ['61003'], compte: 'achat_max', compteId: '7102', prixC: 2000, totalC: 2300 }] });
        const r = await m.f.ctx.tiersRangerAchats('t3', q);
        const b = m.f.ctx.bilanNet(r.bilan);
        const envoyerBilan = (bb) => t.pg.evaluate((x) => { for (const f of window.__ecoutesMsg || []) { try { f({ from: 'vrm-bilan-fond', action: 'bilan', bilan: x }, { id: 'ext-banc' }, () => {}); } catch (_) {} } }, bb);
        await envoyerBilan(b);
        // (29 déc., lot kops-achats) sur la page de l'OUTIL le robot se tait : « +3 achats » est dit par le petit logo (banc kops-logo).
        const dits0 = await ecouter(t.pg, 2500);
        dit(!dits0.length, `K7 Kops ${largeur} : sur la page de l'outil, le robot se tait (le logo dit « +3 achats »)`, dits0);
        const attendus = [];
        for (const [i, a] of attendus.entries()) {
          const e = await attendre(t.pg, (x) => x.dit === a, 8000);
          dit(!!e && e.dit === a, `K7 Kops ${largeur} : « ${a} » (du résultat RÉEL de l'écriture)`, e && e.dit);
          await t.pg.waitForTimeout(120); await photo(t.pg, `k7-${largeur}-kops-${i + 1}`);
        }
        await attendre(t.pg, (x) => !x.parle, 9000);
        // La même passe relue : rien de neuf écrit ⇒ le robot se tait (aucun « 0 achat »).
        const r2 = await m.f.ctx.tiersRangerAchats('t3', q);
        await envoyerBilan(m.f.ctx.bilanNet(r2.bilan));
        const vus = await ecouter(t.pg, 2500);
        dit(!vus.some((x) => /ajouté|nouveaux? comptes?|Nouveau compte/.test(x)), `K7 Kops ${largeur} : rien de neuf ⇒ rien d'annoncé`, vus);
        dit(t.erreurs.length === 0, `K7 Kops ${largeur} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-relie : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
