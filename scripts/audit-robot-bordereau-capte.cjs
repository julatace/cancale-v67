// ════════════════════════════════════════════════════════════════════════
// AUDIT : LE ROBOT DIT CHAQUE BORDEREAU CAPTÉ, UNE FOIS (21 déc., <robot-bordereau-capte-regle>)
//         node scripts/audit-robot-bordereau-capte.cjs [--prouve] [--src <background.js>]
// ════════════════════════════════════════════════════════════════════════
// Julien : « il faut qu'il annonce absolument qu'il capte, mais il faut qu'il le fasse bien, pas de répétition ».
// Le VRAI background.js (scripts/_fond-vm.cjs), une base INVENTÉE :
//   C1 Vinted : un bordereau RANGÉ (base OK) ⇒ le robot a UNE entrée « bordereau capté » : N° 234 (par identité), le titre de
//      SA vente, le compte ;
//   C2 la même étiquette recaptée (après que le robot l'a dite, ou pas) ⇒ rien de plus ;
//   C3 service worker REDÉMARRÉ (nouveau fond, même chrome.storage.local) ⇒ la recapture ne le redit pas ;
//   C4 deux bordereaux d'affilée avant que le robot parle ⇒ UNE entrée regroupée (2) ;
//   C5 base KO ⇒ aucune entrée « capté », aucune marque (le succès suivant sera dit) ;
//   C6 Vestiaire, eBay, Leboncoin : rangé ⇒ dit une fois, par identité (produit, commande, transaction) ;
//   C7 la page (vrm-capte.js) : « Bordereau capté » avec N°, titre, compte, ou « N bordereaux captés » + leurs fiches ; le lot
//      ne le redit plus en « Bordereau envoyé à VRM ».
// `--prouve` : chaque règle réaffaiblie ⇒ ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const UID = '4242', TX = '9100001', TX2 = '9100002', ITEM = '555001', OWNER = 'owner-banc';
const iso = (t) => new Date(t).toISOString();
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : null; };
const SESSION_OK = () => ({ access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 3600e3 });
const PDF = Buffer.from('%PDF-1.4 banc').toString('base64');

function monde(src, { store = {}, ecritureKO = () => false } = {}) {
  const st = Object.assign({ vrmSession: SESSION_OK() }, store);
  const base = {
    main: { vinted_annonce_numeros: { [ITEM]: { numero: '234', accountId: UID } } },
    [`harvest_${UID}_txn_${TX}`]: { type: 'txn', payload: { transaction: { id: Number(TX), item_id: Number(ITEM) } } },
    [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', capturedAt: iso(Date.now() - 60000), payload: { my_orders: [
      { transaction_id: Number(TX), conversation_id: 8800, title: 'Air Max 90 banc', price: { amount: '60.0' }, date: iso(Date.now() - 3600000), status: 'Vendu', transaction_user_status: 'needs_action' },
      { transaction_id: Number(TX2), conversation_id: 8801, title: 'Samba banc', price: { amount: '50.0' }, date: iso(Date.now() - 3600000), status: 'Vendu', transaction_user_status: 'needs_action' }] } },
    vc_ventes: { ventes: {} },
  };
  const f = faireFond({ src, connecte: UID, store: st, lignes: base, ecritureKO });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, Math.max(0, Math.round((ms || 0) / 10)));
  return f;
}

async function juger(src, opts = {}) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!opts.muet) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 300) : '')); };
  const sans = async (p) => { try { return await p(); } catch (e) { return { erreur: String(e && e.message) }; } };
  const dits = async (f) => ((await f.ctx.chrome.storage.local.get('vrmRobotDits')).vrmRobotDits) || [];
  const captes = async (f) => (await dits(f)).filter((x) => x && x.quoi === 'bordereau' && x.issue === 'ok');
  const nb = (l) => l.reduce((t, x) => t + (Array.isArray(x.fiches) ? x.fiches.length : 1), 0);
  const ranger = (f, tx) => { f.ctx.bordereauAttendu = async () => tx; return sans(() => f.ctx.storeLabel('www.vinted.fr', 'https://s3.banc/label.pdf', PDF)); };

  const f = monde(src);
  const ok = await ranger(f, TX);
  let c = await captes(f);
  const f0 = c[0] && Array.isArray(c[0].fiches) ? c[0].fiches[0] : null;
  dit(ok === true && c.length === 1 && f0 && f0.id === TX && f0.numero === '234' && f0.titre === 'Air Max 90 banc' && c[0].compte === UID && c[0].p === 'vinted', 'C1 Vinted : bordereau RANGÉ ⇒ UNE entrée « capté » : N° 234, titre de SA vente, compte', c);
  await ranger(f, TX);
  c = await captes(f);
  dit(c.length === 1 && nb(c) === 1, 'C2 la même étiquette recaptée avant que le robot parle ⇒ rien de plus', c);
  await f.ctx.chrome.storage.local.set({ vrmRobotDits: [] });
  await ranger(f, TX);
  dit((await captes(f)).length === 0, 'C2 … recaptée APRÈS qu’il l’a dite ⇒ jamais redite', await captes(f));
  const g = monde(src, { store: JSON.parse(JSON.stringify(f.store)) });
  await g.ctx.chrome.storage.local.set({ vrmRobotDits: [] });
  await ranger(g, TX);
  dit((await captes(g)).length === 0, 'C3 service worker relancé (même stockage) ⇒ la recapture ne le redit pas', await captes(g));
  const h = monde(src);
  await ranger(h, TX); await ranger(h, TX2);
  c = await captes(h);
  dit(c.length === 1 && nb(c) === 2 && Number(c[0].n) === 2, 'C4 deux bordereaux avant que le robot parle ⇒ UNE entrée regroupée (2)', c);
  const k = monde(src, { ecritureKO: (id) => /_label_/.test(id) });
  const okK = await ranger(k, TX);
  const marques = ((await k.ctx.chrome.storage.local.get('vrmRobotBordsAnnonces')).vrmRobotBordsAnnonces) || {};
  dit(okK === false && (await captes(k)).length === 0 && !Object.keys(marques).length, 'C5 base KO ⇒ aucune entrée « capté », aucune marque', { okK, m: marques });
  {
    const v = monde(src);
    const fe = v.ctx.fetch;
    v.ctx.fetch = (url, o) => (/banc-vc\.s3\.eu-west-1\.amazonaws\.com/.test(String(url)) ? Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/pdf' }, arrayBuffer: async () => { const b = Buffer.concat([Buffer.from('%PDF-1.4 '), Buffer.alloc(200, 32)]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } }) : fe(url, o));
    const m = { productId: '12345678', bordereau: 'https://banc-vc.s3.eu-west-1.amazonaws.com/b.pdf'   /* (29 déc.) un seau S3 : seul hôte de bordereau Vestiaire demandé */, suivi: 'X1', transporteur: 'Banc' };
    await sans(() => v.ctx.rangerVcTimeline(m, 'vc77')); await sans(() => v.ctx.rangerVcTimeline(m, 'vc77'));
    const cv = (await captes(v)).filter((x) => x.p === 'vestiaire');
    dit(cv.length === 1 && nb(cv) === 1 && cv[0].fiches[0].id === '12345678', 'C6 Vestiaire : rangé deux fois ⇒ dit une fois (identité du produit)', cv);
    const e = monde(src);
    const r1 = await sans(() => e.ctx.robotBordereauCapte('ebay', '', [{ id: '11-22-33' }]));
    const n1 = (await captes(e)).length;
    await e.ctx.chrome.storage.local.set({ vrmRobotDits: [] });
    await sans(() => e.ctx.robotBordereauCapte('ebay', '', [{ id: '11-22-33' }]));
    dit(r1 === true && n1 === 1 && (await captes(e)).length === 0, 'C6 eBay : dit une fois, la même commande jamais redite', { r1, n1 });
    const s = fs.readFileSync(src, 'utf8'); const i = s.indexOf("id: 'ebay_label_' + orderId"); const bloc = i > 0 ? s.slice(i, i + 900) : '';
    dit(bloc.indexOf('if (!ok) {') > 0 && bloc.indexOf("robotBordereauCapte('ebay'") > bloc.indexOf('if (!ok) {'), 'C6 eBay : dit APRÈS l’écriture acceptée');
    const l = monde(src);
    const ch = () => ({ ventes: [], achats: [], bordereaux: [{ id: '501', titre: 'Sac banc' }] });
    await sans(() => l.ctx.direTxLbc('lbc-account:77', ch())); await sans(() => l.ctx.direTxLbc('lbc-account:77', ch()));
    const cl = (await captes(l)).filter((x) => x.p === 'leboncoin');
    const txl = (await dits(l)).filter((x) => x.quoi === 'txlbc' && x.issue === 'bordereau');
    dit(cl.length === 1 && nb(cl) === 1 && cl[0].fiches[0].titre === 'Sac banc' && !txl.length, 'C6 Leboncoin : la transaction relue deux fois ⇒ dite une fois, avec son titre (une seule phrase)', { cl, txl });
  }
  {
    const p = fs.readFileSync(path.join(path.dirname(src), 'vrm-capte.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    const h1 = /d\.issue === 'ok' && Array\.isArray\(d\.fiches\)/.test(p) && /T\('bord_capte'\)/.test(p) && /T\('bords_captes', \{ n \}\)/.test(p);
    const i = p.indexOf('function phrasesVentesBordereaux'); const fn = i > 0 ? p.slice(i, p.indexOf('\n  }', i)) : '';
    dit(h1 && fn && !/T\('bord_num'|T\('bords'/.test(fn), 'C7 la page dit « Bordereau capté · N° · titre · compte » ou « N bordereaux captés » ; le lot ne le redit plus');
  }
  return ko;
}

(async () => {
  const src = arg('src') ? path.resolve(arg('src')) : path.join(R, 'vinted-sync-extension', 'background.js');
  console.log('Robot : bordereau capté — ' + path.relative(R, src));
  const ko = await juger(src);
  if (process.argv.includes('--prouve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-bord-'));
    const texte = fs.readFileSync(src, 'utf8');
    const capte = fs.readFileSync(path.join(path.dirname(src), 'vrm-capte.js'), 'utf8');
    const ligneV = "  if (tx && range === true) await robotBordereauCapte('vinted', String(uid), [{ id: String(tx), tx: String(tx) }]).catch(() => false);   // 21 déc.\n";
    const avantKo = "  if (range === false) { await noterDiag('label_ecriture_ratee'); logActivity(";
    const muts = [
      ['sans-marque', 'bg', [['const neufs = items.filter((x) => !m[cle(x)]);', 'const neufs = items;']]],
      ['marque-en-memoire', 'bg', [['let m; try { m = (await chrome.storage.local.get(ROBOT_BORDS_ANNONCES))[ROBOT_BORDS_ANNONCES]; } catch (_) { return false; }', 'let m = globalThis.__marques || (globalThis.__marques = {});'], ['try { await chrome.storage.local.set({ [ROBOT_BORDS_ANNONCES]: m }); } catch (_) { return false; }', '']]],
      ['vinted-muet', 'bg', [[ligneV, '']]],
      ['dit-sans-ecriture', 'bg', [[ligneV, ''], [avantKo, "  if (tx) await robotBordereauCapte('vinted', String(uid), [{ id: String(tx), tx: String(tx) }]).catch(() => false);\n" + avantKo]]],
      ['sans-regroupement', 'bg', [["const deja = liste.find((x) => x && x.quoi === 'bordereau' && x.issue === 'ok' && x.p === d.p && x.compte === c && Array.isArray(x.fiches));", 'const deja = null;']]],
      ['lbc-deux-phrases', 'bg', [["    if (s === 'bordereaux') { await robotBordereauCapte('leboncoin', compte, l.map((x) => ({ id: String(x.id), titre: x.titre }))).catch(() => false); continue; }\n", '']]],
      ['lot-redit', 'capte', [["    if (Number(n.bordereaux) > 0) marquerBordsDits();", "    if (Number(n.bordereaux) > 0) { marquerBordsDits(); out.push(T('bords', { n: Number(n.bordereaux) })); }"]]],
    ];
    let rouge = 0;
    for (const [nom, ou, reps] of muts) {
      let mute = ou === 'bg' ? texte : capte;
      for (const [a, b] of reps) { if (!mute.includes(a)) { console.log(`❌ mutation introuvable : ${nom}`); process.exit(1); } mute = mute.replace(a, b); }
      const dir = path.join(tmp, nom); fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, 'background.js'), ou === 'bg' ? mute : texte);
      fs.writeFileSync(path.join(dir, 'vrm-capte.js'), ou === 'capte' ? mute : capte);
      const k = await juger(path.join(dir, 'background.js'), { muet: true });
      console.log(`  ${k ? '🔴' : '⚪'} mutation ${nom} : ${k} rouge(s)`);
      if (k) rouge++;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    if (rouge !== muts.length) { console.log('❌ une mutation passe : le contrôle ne prouve rien'); process.exit(1); }
    console.log(`✅ ${rouge}/${muts.length} mutations rouges`);
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-robot-bordereau-capte : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
