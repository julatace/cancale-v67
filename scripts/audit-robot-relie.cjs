// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE ROBOT NE DIT « PAS RELIÉ » QUE PROUVÉ, ET IL DIT CE QUE L'EXTENSION A ENVOYÉ À VRM
//         (11 déc., ext. 5.619 `robotrelie`)
//         node scripts/audit-robot-relie.cjs [--prouve] [--src <background.js>]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc., 17:18, vinted.fr/inbox) : le robot affichait « Pas relié à VRM. » alors que la pastille N°234 et le bouton
// VRM étaient sur la page. Cause : `capteIci` rendait `relie: !!(cx && cx.connecte === true)` — « pas su » (jeton à
// renouveler, renouvellement lent, fond réveillé à froid) devenait « non ».
// Cet audit EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), avec un faux serveur d'authentification :
//   L1  jeton valide ⇒ relié (jamais « Pas relié ») ;
//   L2  jeton à renouveler, renouvellement qui ne répond pas ⇒ « pas su » (null), jamais false ;
//   L3  service worker REDÉMARRÉ (nouveau fond, même stockage) ⇒ l'état est relu du stockage : relié ;
//   L4  le serveur REFUSE le renouvellement (400 refresh_token_not_found) ⇒ false, preuve « serveur » ;
//   L5  aucune session dans ce navigateur (stockage lu) ⇒ false ; stockage muet ⇒ null ;
//   L6  la carte du logo (`etatSite`) et le robot disent la même chose (une seule source) ;
//   B1  Vinted : un bordereau RANGÉ (base OK) ⇒ un lot « bordereaux » avec le N° de la pastille ; base KO ⇒ aucun lot, un
//       dit « garde » (gardé dans la file) ou « ko » (pas gardé), avec le N° ;
//   B2  Vestiaire : bordereau rangé ⇒ lot ; pas rangé ⇒ dit ;
//   B3  eBay : étiquette rangée ⇒ dit « ok » ; pas rangée ⇒ « ko » ;
//   B4  Leboncoin / Vinted : une vente rangée ⇒ lot « ventes » (base OK seulement) ; base KO ⇒ aucun lot ;
//   B5  le N° : celui de `numerosPourAffichage` (par identité, compte de la vente) ; un autre compte ⇒ pas de N°.
// `--prouve` : six mutations ⇒ chacune doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const UID = '4242', TX = '9100001', ITEM = '555001', OWNER = 'owner-banc';
const iso = (t) => new Date(t).toISOString();
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : null; };

// Un monde : le vrai fond, une base inventée, un faux serveur d'authentification réglable.
function monde(src, { session, auth = 'ok', store = {}, lignes = {}, ecritureKO = () => false, connecte = UID } = {}) {
  const st = Object.assign({}, store);
  if (session === null) st.__sansSession = true; else if (session) st.vrmSession = session;
  const base = Object.assign({
    main: { vinted_annonce_numeros: { [ITEM]: { numero: '234', accountId: UID } } },
    [`harvest_${UID}_txn_${TX}`]: { type: 'txn', payload: { transaction: { id: Number(TX), item_id: Number(ITEM) } } },   // la VRAIE forme (meta->>item_id = data.payload.transaction.item_id)
    [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', capturedAt: iso(Date.now() - 60000), payload: { my_orders: [{ transaction_id: Number(TX), conversation_id: 8800, title: 'Article banc', price: { amount: '60.0' }, date: iso(Date.now() - 3600000), status: 'Vendu', transaction_user_status: 'needs_action' }] } },
  }, lignes);
  const f = faireFond({ src, connecte, store: st, lignes: base, ecritureKO });
  // Les délais du fond, au dixième du réel (et non tous à 2 ms comme dans _fond-vm) : l'ordre des attentes est celui de la
  // vraie extension (le renouvellement borné à 3 s répond avant l'enveloppe de 3,6 s).
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, Math.max(0, Math.round((ms || 0) / 10)));
  const fetch0 = f.ctx.fetch;
  f.auth = { appels: 0 };
  f.ctx.fetch = (url, opts) => {
    if (/\/auth\/v1\/token/.test(String(url))) {
      f.auth.appels++;
      const mode = typeof auth === 'function' ? auth() : auth;
      const rep = (status, body) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, text: async () => JSON.stringify(body), json: async () => body });
      if (mode === 'pend') return new Promise(() => {});
      if (mode === 'refus') return Promise.resolve(rep(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }));
      return Promise.resolve(rep(200, { access_token: 'jeton.neuf', refresh_token: 'r2', expires_in: 3600, user: { id: OWNER, email: 'banc@vrm.test' } }));
    }
    return fetch0(url, opts);
  };
  // `meta->>item_id` des lignes de transaction (colonne remplie par un déclencheur en base) : servie telle quelle.
  return f;
}
const SESSION_OK = () => ({ access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 3600e3 });
const SESSION_PERIMEE = () => ({ access_token: 'jeton.vieux', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() - 60e3 });

async function juger(src, opts = {}) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (!opts.muet) console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  const sansErreur = async (p) => { try { return await (typeof p === "function" ? p() : p); } catch (e) { return { erreur: String(e && e.message) }; } };
  const U = 'https://www.vinted.fr/inbox/8800';
  const ici = async (f, url = U) => sansErreur(() => f.ctx.capteIci(url, 7));

  // ── L1–L6 : le lien ────────────────────────────────────────────────────────────────────────────────────────────
  {
    const f = monde(src, { session: SESSION_OK() });
    const r = await ici(f);
    dit(r && r.relie === true, `L1 jeton valide ⇒ relie: true (rendu : ${r && JSON.stringify(r.relie)})`);
  }
  {
    const f = monde(src, { session: SESSION_PERIMEE(), auth: 'pend' });
    const t0 = Date.now();
    const r = await ici(f);
    dit(r && r.relie !== false, `L2 jeton à renouveler, serveur qui ne répond pas ⇒ jamais false (rendu : ${r && JSON.stringify(r.relie)}, ${Date.now() - t0} ms)`);
    dit(r && r.relie === null && r.lien === 'renouvellement', `L2 … c'est « pas su » (null, renouvellement en cours) : le robot se tait ou vérifie (rendu : ${r && r.lien})`);
  }
  {
    // L2b : l'état lui-même ne répond pas (stockage ou fond engorgé) ⇒ « pas su », jamais false.
    const f = monde(src, { session: SESSION_OK() });
    f.ctx.authEtatRapide = () => new Promise(() => {});
    const r = await ici(f);
    dit(r && r.relie === null && r.lien === 'delai', `L2b l'état ne répond pas ⇒ « pas su » (rendu : ${r && JSON.stringify(r.relie)} · ${r && r.lien})`);
  }
  {
    // L3 : le fond est tué puis relancé (nouveau contexte, rien en mémoire de module) — le stockage, lui, reste.
    const f1 = monde(src, { session: SESSION_OK() });
    await ici(f1);
    const f2 = monde(src, { store: JSON.parse(JSON.stringify(f1.store)) });
    const r = await ici(f2);
    dit(r && r.relie === true, `L3 service worker redémarré ⇒ relu du stockage : relié (rendu : ${r && JSON.stringify(r.relie)})`);
    // Le renouvellement a abouti dans le fond d'avant : le fond d'après relit le jeton NEUF.
    const g1 = monde(src, { session: SESSION_PERIMEE(), auth: 'ok' });
    const a = await ici(g1);
    const g2 = monde(src, { store: JSON.parse(JSON.stringify(g1.store)), auth: 'pend' });
    const b = await ici(g2);
    dit(a && a.relie === true && b && b.relie === true, `L3 jeton renouvelé puis fond redémarré ⇒ relié sans réseau (avant ${a && a.relie}, après ${b && b.relie})`);
  }
  {
    const f = monde(src, { session: SESSION_PERIMEE(), auth: 'refus' });
    const r = await ici(f);
    dit(r && r.relie === false && r.lien === 'serveur', `L4 le serveur refuse la session ⇒ relie: false, preuve « serveur » (rendu : ${r && r.relie} · ${r && r.lien})`);
    const r2 = await sansErreur(() => f.ctx.capteLien());
    dit(r2 && r2.relie === false, `L4 la question suivante (son toucher) le redit sans réseau (rendu : ${r2 && r2.relie})`);
  }
  {
    const f = monde(src, { session: null });
    const r = await ici(f);
    dit(r && r.relie === false && r.lien === 'aucune-session', `L5 aucune session dans ce navigateur (stockage LU) ⇒ false, preuve « aucune-session » (rendu : ${r && r.relie} · ${r && r.lien})`);
    const g = monde(src, { session: SESSION_OK() });
    const get0 = g.ctx.chrome.storage.local.get;
    g.ctx.chrome.storage.local.get = (k, cb) => { if (k === 'vrmSession' || (Array.isArray(k) && k.includes('vrmSession'))) { const p = Promise.reject(new Error('stockage muet')); if (typeof cb === 'function') { p.catch(() => cb(undefined)); return; } return p; } return get0(k, cb); };
    const r2 = await sansErreur(() => g.ctx.capteLien());
    dit(r2 && r2.relie !== false, `L5 stockage muet ⇒ jamais false (rendu : ${r2 && JSON.stringify(r2.relie)})`);
  }
  {
    // L6 : la carte du logo et le robot, sur le même état, aux trois états.
    for (const [nom, cfg, attendu] of [['valide', { session: SESSION_OK() }, true], ['pas su', { session: SESSION_PERIMEE(), auth: 'pend' }, null], ['refusée', { session: SESSION_PERIMEE(), auth: 'refus' }, false]]) {
      const f = monde(src, cfg);
      const rob = await ici(f);
      const carte = await sansErreur(() => f.ctx.etatSite(U, 7));
      const c = carte && carte.vrm ? (carte.vrm.connecte === true ? true : carte.vrm.connecte === false ? false : null) : null;
      dit(rob && rob.relie === attendu && c === attendu, `L6 ${nom} : robot ${rob && JSON.stringify(rob.relie)} · carte du logo ${JSON.stringify(c)} ⇒ ${JSON.stringify(attendu)}`);
    }
  }

  // ── B : ce que l'extension ENVOIE à VRM ───────────────────────────────────────────────────────────────────────
  const PDF = Buffer.from('%PDF-1.4 banc').toString('base64');
  const lots = async (f) => ((await f.ctx.chrome.storage.local.get('vrmCapteLots')).vrmCapteLots) || {};
  const dits = async (f) => ((await f.ctx.chrome.storage.local.get('vrmRobotDits')).vrmRobotDits) || [];
  {
    // B1 OK : le bordereau de CETTE vente rangé ⇒ un lot « bordereaux » ; la carte le dit avec le N° 234.
    const f = monde(src, { session: SESSION_OK() });
    f.ctx.bordereauAttendu = async () => TX;
    const ok = await sansErreur(() => f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF));
    const l = (await lots(f))[`vinted:${UID}`];
    const v = await sansErreur(() => f.ctx.capteLotVol(U, 7));
    dit(ok === true && l && l.n && l.n.bordereaux === 1, `B1 Vinted : bordereau RANGÉ ⇒ lot « bordereaux » (rendu : ${ok} · ${JSON.stringify(l && l.n)})`);
    dit(v && v.lot && v.lot.nums && v.lot.nums[TX] === '234', `B1 … le lot porte le N° de la pastille : 234 (rendu : ${JSON.stringify(v && v.lot && v.lot.nums)})`);
    dit(!(await dits(f)).some((x) => x.issue !== 'ok'), 'B1 … aucun « pas envoyé »');
  }
  {
    // B1 KO, gardé : la base répond 503 ⇒ la ligne attend dans la file ⇒ « garde », jamais de lot.
    const f = monde(src, { session: SESSION_OK(), ecritureKO: (id) => /_label_/.test(id) });
    f.ctx.bordereauAttendu = async () => TX;
    const ok = await sansErreur(() => f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF));
    const l = (await lots(f))[`vinted:${UID}`];
    const d = await dits(f);
    dit(ok === false && !(l && l.n && l.n.bordereaux), `B1 Vinted : base KO ⇒ AUCUN lot (jamais « envoyé ») (rendu : ${ok} · ${JSON.stringify(l && l.n)})`);
    dit(d.length === 1 && d[0].issue === 'garde' && d[0].num === '234' && d[0].p === 'vinted' && d[0].compte === UID, `B1 … un dit « garde » (dans la file), N° 234 (rendu : ${JSON.stringify(d)})`);
  }
  {
    // B1 KO, pas gardé : un refus de forme (400) n'entre pas dans la file ⇒ « ko ».
    const f = monde(src, { session: SESSION_OK() });
    const fe = f.ctx.fetch;
    f.ctx.fetch = (url, o) => (/\/rest\/v1\/app_data/.test(String(url)) && o && o.method === 'POST' && /_label_/.test(String(o.body || '')) ? Promise.resolve({ ok: false, status: 400, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) }) : fe(url, o));
    f.ctx.bordereauAttendu = async () => TX;
    const ok = await sansErreur(() => f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF));
    const d = await dits(f);
    dit(ok === false && d.length === 1 && d[0].issue === 'ko' && d[0].num === '234', `B1 Vinted : refus 400 (pas gardé) ⇒ dit « ko » avec le N° (rendu : ${JSON.stringify(d)})`);
  }
  {
    // B2 Vestiaire : bordereau rangé ⇒ lot ; pas rangé ⇒ dit.
    const pid = '12345678';
    for (const [nom, ko2] of [['rangé', false], ['pas rangé', true]]) {
      const f = monde(src, { session: SESSION_OK(), lignes: { vc_ventes: { ventes: {} } }, ecritureKO: (id) => ko2 && /^vc_label_/.test(id) });
      const fe = f.ctx.fetch;
      f.ctx.fetch = (url, o) => (/stockage\.banc/.test(String(url)) ? Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/pdf' }, arrayBuffer: async () => { const b = Buffer.concat([Buffer.from('%PDF-1.4 '), Buffer.alloc(200, 32)]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } }) : fe(url, o));
      await sansErreur(() => f.ctx.rangerVcTimeline({ productId: pid, bordereau: 'https://stockage.banc/b.pdf', suivi: 'X1', transporteur: 'Banc' }, 'vc77'));
      const l = (await lots(f))['vestiaire:vc77'];
      const d = await dits(f);
      if (!ko2) dit(l && l.n && l.n.bordereaux === 1 && !d.some((x) => x.issue !== 'ok'), `B2 Vestiaire : bordereau ${nom} ⇒ lot « bordereaux » (rendu : ${JSON.stringify(l && l.n)} · dits ${d.length})`);
      else dit(!(l && l.n && l.n.bordereaux) && d.length === 1 && d[0].p === 'vestiaire' && ['garde', 'ko'].includes(d[0].issue), `B2 Vestiaire : bordereau ${nom} ⇒ aucun lot, un dit (rendu : ${JSON.stringify(d)})`);
    }
  }
  {
    // B3 eBay : la fonction de l'étiquette ne se joue pas en entier ici (page eBay) ; on juge le point d'écriture : le dit
    // « ok » n'existe qu'APRÈS `ok === true`, « ko » sur l'échec — lu dans le source exécuté (ordre des instructions).
    const s = fs.readFileSync(src, 'utf8');
    const i = s.indexOf("id: 'ebay_label_' + orderId");
    const bloc = i > 0 ? s.slice(i, i + 900) : '';
    const iKo = bloc.indexOf("if (!ok) {"), iDitKo = bloc.indexOf("issue: 'ko'"), iDitOk = Math.max(bloc.indexOf("issue: 'ok'"), bloc.indexOf("robotBordereauCapte('ebay'"));
    dit(iKo > 0 && iDitKo > iKo && iDitOk > iDitKo && bloc.slice(iKo, iDitOk).includes("return; }"), 'B3 eBay : « ok » dit APRÈS l\'écriture acceptée, « ko » dans la branche d\'échec');
    const f = monde(src, { session: SESSION_OK() });
    await sansErreur(() => f.ctx.robotDit({ p: 'ebay', quoi: 'bordereau', issue: 'ok' }));
    const r = await ici(f, 'https://www.ebay.fr/sh/ord');
    dit(r && r.site === 'ebay' && r.relie === true && (await dits(f)).some((x) => x.p === 'ebay' && x.issue === 'ok'), `B3 eBay : le robot y est allumé (site ebay, relié) et lit le dit (rendu : ${r && r.site})`);
  }
  {
    // B6 eBay : « Allumé sur eBay · compte » — le nom vient de SA base VRM, seulement avec UN compte eBay relié ; deux comptes
    //  ⇒ aucun nom (la page ne dit pas lequel est ouvert) ; lien pas prouvé ⇒ aucun nom (rien lu).
    const un = monde(src, { session: SESSION_OK(), lignes: { ebay_comptes: { comptes: { u1: { username: 'julien_ebay' } } } } });
    const r1 = await ici(un, 'https://www.ebay.fr/sh/ord');
    dit(r1 && r1.site === 'ebay' && r1.nom === 'julien_ebay', `B6 eBay, un compte relié ⇒ « Allumé sur eBay · julien_ebay » (nom rendu : ${r1 && JSON.stringify(r1.nom)})`);
    const deux = monde(src, { session: SESSION_OK(), lignes: { ebay_comptes: { comptes: { u1: { username: 'a' }, u2: { username: 'b' } } } } });
    const r2 = await ici(deux, 'https://www.ebay.fr/sh/ord');
    dit(r2 && r2.site === 'ebay' && r2.nom === '', `B6 eBay, deux comptes ⇒ aucun nom deviné (nom rendu : ${r2 && JSON.stringify(r2.nom)})`);
    const pasSu = monde(src, { session: SESSION_PERIMEE(), auth: 'pend', lignes: { ebay_comptes: { comptes: { u1: { username: 'julien_ebay' } } } } });
    const r3 = await ici(pasSu, 'https://www.ebay.fr/sh/ord');
    dit(r3 && r3.relie === null && !r3.nom, `B6 eBay, lien pas su ⇒ ni « Pas relié » ni nom (relie ${r3 && r3.relie})`);
  }
  {
    // B4 : une vente lue — Vinted (lecture rangée) et Leboncoin (session de l'onglet) ; base KO ⇒ rien.
    const f = monde(src, { session: SESSION_OK() });
    // Point de départ posé (comme une première lecture), puis une vente NÉE après lui.
    await sansErreur(() => f.ctx.annoncerCapte('vinted', UID, 'ventes', [{ id: '1', t: Date.now() - 864e5 }]));
    await f.ctx.chrome.storage.local.set({ vrmCapteLots: {} });
    await sansErreur(() => f.ctx.capteVinted(UID, 'orders_sold', { my_orders: [{ transaction_id: Number(TX), date: iso(Date.now()) }] }));
    const v = await sansErreur(() => f.ctx.capteLotVol(U, 7));
    dit(v && v.lot && v.lot.n && v.lot.n.ventes === 1 && v.lot.nums && v.lot.nums[TX] === '234', `B4 Vinted : une vente NOUVELLE rangée ⇒ lot « ventes » avec le N° 234 (rendu : ${JSON.stringify(v && v.lot && { n: v.lot.n, nums: v.lot.nums })})`);
    const g = monde(src, { session: SESSION_OK(), store: { vrmLbcCompte: { v: 2, id: 'lbc-account:77', name: 'banc' } } });
    const r = await sansErreur(() => g.ctx.capteLbc('ventes', [{ account: 'lbc-account:77', txId: 'L1', dateVente: iso(Date.now()) }], (x) => x.account, (x) => x.txId, (x) => x.dateVente));
    dit(r !== undefined, 'B4 Leboncoin : `capteLbc` appelable pour une vente (le lot ne naît qu\'après `_okFlux === true`, voir source)');
    const s = fs.readFileSync(src, 'utf8');
    dit(/if\(_okFlux===true\)await capteLbc\('ventes'/.test(s) && /if \(ok === true\) await capteVc\('ventes'/.test(s), 'B4 Leboncoin / Vestiaire : la vente n\'est annoncée QU\'APRÈS une écriture acceptée');
  }
  {
    // B5 : le N° d'un AUTRE compte n'est jamais dit.
    // La vente TX est celle du compte 4242 (sa ligne `harvest_4242_txn_*`) : un lot d'un AUTRE compte qui porterait la même
    // identité ne reçoit jamais son N° (la pastille ne le montre pas non plus sur un autre compte, `numerosDuCompte`).
    const f = monde(src, { session: SESSION_OK() });
    const n = await sansErreur(() => f.ctx.numsLotRobot({ p: 'vinted', compte: '9999', ids: { ventes: [TX] } }));
    dit(n && !n[TX], `B5 le N° d'une vente d'un AUTRE compte n'est pas dit (rendu : ${JSON.stringify(n)})`);
    const g = monde(src, { session: SESSION_OK() });
    const m = await sansErreur(() => g.ctx.numsLotRobot({ p: 'vinted', compte: UID, ids: { bordereaux: [TX] } }));
    dit(m && m[TX] === '234', `B5 le N° du bon compte, par identité (transaction → annonce → N°) : 234 (rendu : ${JSON.stringify(m)})`);
  }

  // ── Le robot de la page : les mots (vrm-capte.js) ───────────────────────────────────────────────────────────────
  {
    const capte = fs.readFileSync(opts.capte || path.join(path.dirname(src), 'vrm-capte.js'), 'utf8');
    const m = /const MOTS = (\{[\s\S]*?\n {2}\});/.exec(capte);
    let MOTS = null; try { MOTS = m ? Function('return ' + m[1])() : null; } catch (_) { MOTS = null; }
    const cles = ['verif', 'connecter', 'vente_num', 'ventes_lues', 'bord_num', 'bords', 'bord_ko', 'bord_ko_num', 'bord_garde', 'bord_garde_num'];
    const langues = ['fr', 'en', 'es', 'it', 'de'];
    const manque = MOTS ? cles.filter((k) => !MOTS[k] || langues.some((l) => !MOTS[k][l])) : cles;
    dit(!manque.length, `M1 les phrases du robot existent en 5 langues (manque : ${manque.join(', ') || '—'})`);
    const textes = MOTS ? cles.filter((k) => MOTS[k]).flatMap((k) => langues.flatMap((l) => [].concat(MOTS[k][l] || []))) : [];
    dit(textes.length && textes.every((t) => t.length <= 64) && !textes.some((t) => /\bpaires?\b/i.test(t)), 'M1 … courtes (≤ 64 signes), aucune ne dit « paire »');
    dit(!!(MOTS && MOTS.vente_num && MOTS.bord_num && MOTS.bord_ko) && MOTS.vente_num.fr === 'Vente lue · N° {num}' && MOTS.bord_num.fr === 'Bordereau envoyé à VRM · N° {num}' && MOTS.bord_ko.fr === 'Bordereau pas envoyé · réessaie', 'M1 … les mots de Julien : « Vente lue · N° 234 », « Bordereau envoyé à VRM · N° 234 », « Bordereau pas envoyé · réessaie »');
    // La page ne dit « Pas relié » QUE sur false (jamais sur un « pas su »).
    const sansCom = capte.replace(/\/\/[^\n]*/g, '');
    const usages = sansCom.split("T('pas_relie'").length - 1;
    dit(usages === 1 && /r\.relie === false \? \{ texte: T\('pas_relie'\)/.test(sansCom), `M2 la page dit « Pas relié » sur relie === false seulement (${usages} usage)`);
  }
  {
    // ── K (5.619 `kopsbilan`, Julien : « dire précisément TOUT ce qui a été capté » sur Kops) : le VRAI fond range une passe,
    //  le bilan porte les comptes nouveaux et les achats PAR compte ; écriture refusée ⇒ aucun nombre (null) ; la page
    //  (phrasesOutil, extraite de vrm-capte.js) dit chaque chose écrite et rien d'un « pas su ».
    const OWN = '00000000-0000-4000-8000-0000000000b7';
    const sess = () => Object.assign(SESSION_OK(), { user_id: OWN });
    const paquet = (f) => f.ctx.tiersPaquet({ achats: [
      { tx: '6100001', items: ['61001'], compte: 'achat_lea', compteId: '7101', prixC: 1500, totalC: 1700 },
      { tx: '6100002', items: ['61002'], compte: 'achat_lea', compteId: '7101', prixC: 900, totalC: 1100 },
      { tx: '6100003', items: ['61003'], compte: 'achat_max', compteId: '7102', prixC: 2000, totalC: 2300 }] });
    const f = monde(src, { session: sess() });
    if (f.ctx.tiersBattement) f.ctx.tiersBattement = async () => ({ lis: true });
    const r = await sansErreur(() => f.ctx.tiersRangerAchats('t3', paquet(f)));
    const b = r && r.bilan ? await sansErreur(() => f.ctx.bilanNet(r.bilan)) : null;
    const pc = b && Array.isArray(b.parCompte) ? b.parCompte.map((x) => `${x.nom}:${x.nouveaux}/${x.maj}`).join(',') : '';
    dit(b && b.comptesNouveaux === 2 && JSON.stringify(b.nomsNouveaux) === '["achat_lea","achat_max"]', `K1 deux comptes jamais rangés ⇒ comptesNouveaux 2, leurs pseudos (rendu : ${b && b.comptesNouveaux} ${b && JSON.stringify(b.nomsNouveaux)})`);
    dit(pc === 'achat_lea:2/0,achat_max:1/0', `K1 les achats ajoutés PAR compte (rendu : ${pc || '—'})`);
    const r2 = await sansErreur(() => f.ctx.tiersRangerAchats('t3', paquet(f)));
    const b2 = r2 && r2.bilan ? await sansErreur(() => f.ctx.bilanNet(r2.bilan)) : null;
    dit(b2 && b2.comptesNouveaux === 0 && Array.isArray(b2.parCompte) && !b2.parCompte.length, `K2 la même passe relue ⇒ 0 compte nouveau, aucun achat par compte (rendu : ${b2 && b2.comptesNouveaux})`);
    const fk = monde(src, { session: sess(), ecritureKO: (id) => /_achats_tiers_/.test(id) });
    if (fk.ctx.tiersBattement) fk.ctx.tiersBattement = async () => ({ lis: true });
    const rk = await sansErreur(() => fk.ctx.tiersRangerAchats('t3', paquet(fk)));
    const bk = rk && rk.bilan ? await sansErreur(() => fk.ctx.bilanNet(rk.bilan)) : null;
    dit(bk && bk.comptesNouveaux === null && bk.parCompte === null && bk.complements === null && bk.nouveaux.achats === null, `K3 écriture refusée ⇒ aucun nombre (comptes ${bk && bk.comptesNouveaux}, par compte ${bk && JSON.stringify(bk.parCompte)})`);
    if (r && r.bilan) { await sansErreur(() => f.ctx.poserBilanLecture(r.bilan)); await new Promise((ok) => setTimeout(ok, 150)); }   // la ligne de l'app part après
    const ligneBase = Object.entries(f.lignes || {}).find(([k]) => /^bilan_lecture_/.test(k));
    dit(!!ligneBase && !/achat_lea|achat_max/.test(JSON.stringify(ligneBase[1])) && ligneBase[1].comptesNouveaux === 2, 'K4 la ligne de l\'app : des nombres seulement (aucun pseudo)');
    // La page : phrasesOutil, évaluée avec SES mots.
    const capte = fs.readFileSync(opts.capte || path.join(path.dirname(src), 'vrm-capte.js'), 'utf8');
    const mm = /const MOTS = (\{[\s\S]*?\n {2}\});/.exec(capte);
    const fp = /(function phrasesOutil\(b\) \{[\s\S]*?\n {2}\});/.exec(capte);
    let phrases = null;
    try { const MOTS = Function('return ' + mm[1])(); const T = (k, v) => { const m = MOTS[k] || {}; let t = m.fr || k; if (Array.isArray(t)) t = t[Number(v && v.n) > 1 ? 1 : 0]; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; }; phrases = Function('T', 'return (' + fp[1].replace(/;$/, '') + ')')(T); } catch (_) { phrases = null; }
    const dits = (x) => (phrases && x ? phrases(x).map((e) => e.texte) : []);
    const vus = dits(b);
    dit(JSON.stringify(vus) === JSON.stringify(['2 nouveaux comptes : achat_lea, achat_max', 'achat_lea · 2 achats ajoutés', 'achat_max · 1 achat ajouté', 'En tout : 3 achats ajoutés']), `K5 la page dit chaque chose écrite (rendu : ${JSON.stringify(vus)})`);
    dit(phrases && !dits(b2).length, `K5 rien de neuf ⇒ rien (rendu : ${JSON.stringify(dits(b2))})`);
    dit(phrases && !dits({ source: 't3', nouveaux: { achats: null }, maj: null, comptesNouveaux: null, parCompte: null, complements: null, anomalies: [] }).length, 'K5 « pas su » ⇒ aucun nombre dit');
    const MOTS2 = (() => { try { return Function('return ' + mm[1])(); } catch (_) { return null; } })();
    const cles = ['k_comptes', 'k_comptes_n', 'k_ajoutes', 'k_maj', 'k_sans_compte', 'k_autres', 'k_total', 'k_complets', 'k_prix'];
    const manque = MOTS2 ? cles.filter((k) => !MOTS2[k] || ['fr', 'en', 'es', 'it', 'de'].some((l) => !MOTS2[k][l])) : cles;
    dit(!manque.length && !cles.some((k) => MOTS2 && /\bpaires?\b/i.test(JSON.stringify(MOTS2[k]))), `K6 les phrases Kops en 5 langues, sans « paire » (manque : ${manque.join(', ') || '—'})`);
  }
  return ko;
}

(async () => {
  const src = arg('src') ? path.resolve(arg('src')) : cheminSource();
  console.log('Robot relié — ' + path.relative(R, src));
  const ko = await juger(src);
  if (process.argv.includes('--prouve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-relie-'));
    const texte = fs.readFileSync(src, 'utf8');
    const capte = fs.readFileSync(path.join(path.dirname(src), 'vrm-capte.js'), 'utf8');
    const muts = [
      ['pas-su-devient-non', 'bg', "if (e.connecte === null) return { relie: null, preuve: e.renouvellement === 'pause' ? 'pause' : 'renouvellement' };", "if (e.connecte === null) return { relie: false, preuve: 'x' };"],
      ['delai-devient-non', 'bg', "if (!e) return { relie: null, preuve: 'delai' };", "if (!e) return { relie: false, preuve: 'delai' };"],
      ['lot-avant-ecriture', 'bg', "        if (ok === true) await capteVc('bordereaux', compte, [{ id: pid }]).catch(() => null);", "        if (true) await capteVc('bordereaux', compte, [{ id: pid }]).catch(() => null);"],
      ['ko-sans-dit', 'bg', "await robotBordereauPasRange('vinted', uid, tx ? `harvest_${uid}_label_${tx}` : `harvest_${uid}_label_latest`, tx).catch(() => false); return false; }", "return false; }"],
      ['num-autre-compte', 'bg', "if (n && m.cTx && m.cTx[tx] === String(lot.compte)) out[tx] = String(n);", "if (n) out[tx] = String(n);"],
      ['ebay-nom-devine', 'bg', "  if (l.length !== 1) return '';", "  if (!l.length) return '';"],
      ['kops-pas-su-compte', 'bg', "comptesNouveaux: rate ? null : (trace.comptesNouveaux || []).length", "comptesNouveaux: (trace.comptesNouveaux || []).length"],
      ['kops-pseudo-en-base', 'bg', "const { premier: _p, nomsNouveaux: _nn, parCompte: _pc, ...data } = n;", "const { premier: _p, ...data } = n;"],
      ['kops-page-autre-compte', 'capte', "for (const x of pc.slice(0, MAX)) out.push({ texte: (x.nom || T('k_sans_compte'))", "for (const x of pc.slice(0, MAX)) out.push({ texte: (pc[0].nom || T('k_sans_compte'))"],
      ['page-pas-relie-sur-null', 'capte', "r.relie === false ? { texte: T('pas_relie')", "r.relie !== true ? { texte: T('pas_relie')"],
    ];
    let rouge = 0;
    for (const [nom, ou, a, b] of muts) {
      const base = ou === 'bg' ? texte : capte;
      if (!base.includes(a)) { console.log(`❌ mutation introuvable : ${nom}`); process.exit(1); }
      const dir = path.join(tmp, nom); fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, 'background.js'), ou === 'bg' ? texte.replace(a, b) : texte);
      fs.writeFileSync(path.join(dir, 'vrm-capte.js'), ou === 'capte' ? capte.replace(a, b) : capte);
      const k = await juger(path.join(dir, 'background.js'), { muet: true });
      console.log(`  ${k ? '🔴' : '⚪'} mutation ${nom} : ${k} rouge(s)`);
      if (k) rouge++;
    }
    if (rouge !== muts.length) { console.log('❌ une mutation passe : le contrôle ne prouve rien'); process.exit(1); }
    console.log(`✅ ${rouge}/${muts.length} mutations rouges`);
  }
  console.log(ko ? `❌ audit-robot-relie : ${ko} rouge(s)` : '✅ audit-robot-relie : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
