// ════════════════════════════════════════════════════════════════════════════
//  BANC — UNE NOUVELLE DONNÉE APPARAÎT TOUJOURS, même depuis que l'app relit moins (27 déc., v18-base)
//      DIST=dist node scripts/bancs/v18-base-direct.cjs      (npm run build d'abord ; SHOTS=dossier)
//      BANC_SERVI=1 BANC_PORT=… : une app déjà servie (`npx vite --port …`), quand la machine n'a pas la mémoire d'un build
//  L'app ENTIÈRE construite, base inventée « quatre sites » (+ une boîte de messages), 390 px et 1512 px. L'écran est ouvert, PUIS :
//   · Ventes : l'extension range une vente et le dit (`maj · ventes`) ⇒ elle est à l'écran, sans toucher ni recharger ;
//   · Messages, Aujourd'hui : écrit depuis un AUTRE navigateur ⇒ la veille le voit (aucun mot de l'extension ici) ⇒ à l'écran ;
//   · la base tombe : ce qui était affiché reste, et « VRM a du mal à répondre » est dit UNE fois.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'); try { require('./_porte-banc.cjs'); } catch (_) {}
const RACINE = path.join(__dirname, '..', '..'); const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const B = require('./_base-quatre-sites-17dec.cjs');
const DIST = path.resolve(process.env.DIST || path.join(RACINE, 'dist')), PORT = Number(process.env.BANC_PORT) || 8871, SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'v18-base-direct');
fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${d ? ' → ' + String(d).slice(0, 300) : ''}`); };
const conv = (id, qui, texte, min) => { const at = new Date(Date.now() - min * 60000).toISOString(); return [{ id, description: texte, updated_at: at, unread: true, opposite_user: { id: id + 1, login: qui } },
  { id: `harvest_111_conv_${id}`, data: { capturedAt: at, payload: { conversation: { id, opposite_user: { id: id + 1, login: qui }, transaction: null, messages: [{ entity_type: 'message', created_at_ts: at, entity: { id: id + 7, user_id: id + 1, body: texte } }] } } } }]; };
(async () => {
  const srv = process.env.BANC_SERVI ? { close() {} } : B.serveur(DIST, PORT), b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const mode of [B.MODES[0], B.MODES[2]]) {
    console.log('── ' + mode.nom);
    for (const ecran of (process.env.ECRANS || 'ventes,messages,journee').split(',')) {
      const rows = B.lignes('complet'), changees = []; const [c1, r1] = conv(7001, 'lea_exemple', 'Bonjour, premier message', 90);
      const boite = { id: 'harvest_111_inbox', data: { capturedAt: B.iso(Date.now() - 6e5), payload: { conversations: [c1] } } }; rows.push(boite, r1);
      const { ctx, pg, errs } = await B.page(b, mode, rows, { main: JSON.parse(JSON.stringify(B.MAIN0)) });
      let panne = false, lectures = 0;
      await pg.route('**/rest/v1/**', (route) => { const m = route.request().method(), u = decodeURIComponent(route.request().url()); if (m === 'GET') lectures++;
        if (panne && m === 'GET') return route.fulfill({ status: 522, headers: { 'access-control-allow-origin': '*' }, body: '' });
        if (m === 'GET' && /updated_at\.gt\.|updated_at=gt\./.test(u) && /mj:meta/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(changees.map((r) => ({ id: r.id, updated_at: r.data.capturedAt, cap: r.data.capturedAt }))) });
        return route.fallback(); });
      if (process.env.BANC_SERVI) await pg.route(/localhost:\d+\/api\/_lib\//, (r) => r.continue());   // servie par vite : ce sont des modules, pas des routes
      await B.demarrer(pg, PORT, ecran); await pg.waitForFunction(() => document.querySelectorAll('#root *').length > 100, null, { timeout: 180000 }).catch(() => {});
      for (let i = 0; i < 60 && lectures < 20; i++) await pg.waitForTimeout(1000);
      await pg.waitForTimeout(12000); dit(lectures >= 20, `${ecran} : l'app est chargée`, lectures + ' lectures');
      const texte = () => pg.evaluate(() => document.body.innerText), avant = await texte(), t = new Date().toISOString();
      const vente = { transaction_id: 81999, id: 81999, item_id: 581999, title: 'Veste toute neuve 81999', price: { amount: '333', currency_code: 'EUR' }, status: 'Commande finalisée', date: t };
      if (ecran === 'messages') { const [c2, r2] = conv(7100, 'nouvelle_personne', 'Coucou, toujours là ?', 0); rows.push(r2); boite.data = { capturedAt: t, payload: { conversations: [c2, c1] } }; changees.push(boite, r2); }
      else { const v = rows.find((r) => r.id === 'harvest_111_orders_sold'); v.data = { capturedAt: t, payload: { my_orders: [vente, ...v.data.payload.my_orders] } };
        const x = { id: 'harvest_111_txn_81999', data: { capturedAt: t, payload: { transaction: { id: 81999, item_id: 581999, user_side: 'seller', status: 450, status_title: 'Commande finalisée', status_updated_at: t } } } }; rows.push(x);
        if (ecran === 'journee') changees.push(v, x); else await pg.evaluate(() => window.postMessage({ __vmr: 'evt', evt: { type: 'maj', quoi: 'ventes', uid: '111' } }, '*')); }
      const cherche = ecran === 'messages' ? /nouvelle_personne/ : null, nToutes = (x) => Number((x.match(/Toutes\s*(?:·\s*(?:au moins\s*)?)?(\d+)/) || [])[1] || 0), montant = (s) => (s.match(/\d[\d\s\u00a0\u202f]*,\d\d\s?€/g) || []).join('|');
      const t0 = Date.now(); let vu = false; while (!vu && Date.now() - t0 < 60000) { const s = await texte(); vu = cherche ? cherche.test(s) : ecran === 'ventes' ? nToutes(s) === nToutes(avant) + 1 : montant(s) !== montant(avant); if (!vu) await pg.waitForTimeout(500); }
      await pg.screenshot({ path: path.join(SHOTS, `${mode.nom.replace(' ', '-')}-${ecran}.png`) });
      dit(vu && !(cherche && cherche.test(avant)), `${ecran} : la nouvelle donnée est à l'écran`, vu ? `${ecran === 'ventes' ? nToutes(avant) + ' → ' + nToutes(await texte()) + ' ventes · ' : ''}${((Date.now() - t0) / 1000).toFixed(1)} s · ${lectures} lectures depuis l'ouverture` : (await texte()).slice(0, 280));
      if (ecran === 'ventes') { panne = true; const n0 = lectures; for (let i = 0; i < 6; i++) { await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:actualiser', { detail: {} }))); await pg.evaluate(() => { for (let k = 0; k < 6; k++) window.postMessage({ __vmr: 'evt', evt: { type: 'maj', quoi: 'ventes', uid: '111' } }, '*'); }); await pg.waitForTimeout(2500); }
        const s = await texte(); await pg.screenshot({ path: path.join(SHOTS, `${mode.nom.replace(' ', '-')}-panne.png`) }); const e = await pg.evaluate(() => window.__vrmBaseDouce && window.__vrmBaseDouce.etat());
        dit(nToutes(s) === nToutes(avant) + 1 && e && e.lente, 'base en panne : les ventes restent à l’écran, les lectures s’espacent', `${lectures - n0} lectures en 15 s, ${nToutes(s)} ventes affichées, pause ${e && e.lente}`); }
      dit(!errs.length, `${ecran} : aucune erreur`, errs.join(' | ')); await ctx.close();
    }
  }
  await b.close(); srv.close(); console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout ce qui arrive se voit'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
