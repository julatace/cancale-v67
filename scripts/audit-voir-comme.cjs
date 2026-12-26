#!/usr/bin/env node
// audit-voir-comme — « Voir comme » (23 déc., Julien : « mettre un mode gratuit, 9,99, 19,99 et 24,99 … on est que sur
// mon compte administrateur »). EXÉCUTE la vraie route (api/compte.js → handler) contre un faux Supabase :
//   A. un compte qui n'est PAS le propriétaire et pose `x-vrm-voir-comme` ⇒ 403 `voir-comme`, sur chaque route essayée ;
//   B. le propriétaire en « extension » (9,99 €) ⇒ `mode=abonnement` répond plan `extension`, `proprietaire: false`,
//      `droits.calculs: false`, `droits.kops: false`, `voirComme: 'extension'` ; en « pro » ⇒ calculs et bots ouverts ;
//      sans en-tête ⇒ le propriétaire redevient propriétaire (plan illimité) ;
//   C. un geste payant bloqué par la vue est bloqué pour de vrai (`mode=permis` sorte kops ⇒ 403), et la vue n'écrit
//      AUCUN compteur ni place (aucun POST/PATCH vers la base) ;
//   D. aucune écriture Stripe (aucun appel api.stripe.com en POST) ;
//   E. l'app : mêmes vues que le serveur ; l'en-tête ne part que vers /api/ de la même origine ; 2 h ; liée à la session.
// Puis des MUTATIONS (guichet retiré, propriétaire non vérifié, vue ignorée par planServeur) ⇒ rouge.
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '..');
const PROPRIO = 'aaaaaaaa-0000-4000-8000-000000000001';
const AUTRE = 'bbbbbbbb-0000-4000-8000-000000000002';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };

function monde({ moi, appels }) {
  return async (url, opts = {}) => {
    const u = new URL(url);
    const meth = String(opts.method || 'GET').toUpperCase();
    appels.push({ hote: u.host, chemin: u.pathname + decodeURIComponent(u.search), meth });
    if (u.pathname === '/auth/v1/user') return Response.json({ id: moi, email: 'session@exemple.test' });
    if (u.pathname === '/rest/v1/rpc/vrm_acces') return Response.json({ acces: true, lecture: true, obligatoire: true, proprietaire: moi === PROPRIO });
    if (u.pathname.startsWith('/rest/v1/')) return Response.json([]);
    return new Response('{}', { status: 404 });
  };
}
async function appeler(handler, { moi, mode, methode = 'GET', vue, corps }) {
  const appels = [];
  const avant = { fetch: globalThis.fetch, env: { ...process.env } };
  globalThis.fetch = monde({ moi, appels });
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: '' });
  delete process.env.STRIPE_SECRET_KEY;
  const headers = { authorization: 'Bearer banc.' + Buffer.from('{}').toString('base64url') + '.banc' };
  if (vue) headers['x-vrm-voir-comme'] = vue;
  const req = { method: methode, query: { mode }, headers, body: corps };
  if (corps) { const { Readable } = require('stream'); const flux = Readable.from([Buffer.from(JSON.stringify(corps))]); Object.assign(flux, req); req.on = flux.on.bind(flux); req[Symbol.asyncIterator] = flux[Symbol.asyncIterator].bind(flux); }
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; }, send(v) { this.body = v; return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body, appels }; }
  finally { globalThis.fetch = avant.fetch; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}

async function verifier(racine, { silencieux = false } = {}) {
  const avant = { ok, ko };
  const { default: handler } = await import(path.join(racine, 'api/compte.js') + '?v=' + Math.random());
  const ecritures = (a) => a.filter((x) => x.meth !== 'GET' && !/\/rpc\/vrm_acces$/.test(x.chemin.split('?')[0]) && x.hote !== 'stripe.invalid');
  // A
  for (const mode of ['abonnement', 'proprietaire', 'permis']) {
    const r = await appeler(handler, { moi: AUTRE, mode, methode: mode === 'permis' ? 'POST' : 'GET', vue: 'extension', corps: mode === 'permis' ? { sorte: 'kops', site: 'vinted', verifier: true } : undefined });
    dit(r.status === 403 && r.body && r.body.raison === 'voir-comme', `A un client qui force la vue ⇒ refusé (mode=${mode})`, { status: r.status, body: r.body });
  }
  const inc = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'n-importe' });
  dit(inc.status === 400, 'A une vue inconnue ⇒ refusée', inc.status);
  // B
  const e = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'extension' });
  const b = e.body || {};
  dit(e.status === 200 && b.plan === 'extension' && b.proprietaire === false && b.voirComme === 'extension', 'B propriétaire vu comme 9,99 € : plan extension, pas propriétaire', { status: e.status, plan: b.plan, proprietaire: b.proprietaire, voirComme: b.voirComme });
  dit(b.droits && b.droits.calculs === false && b.droits.kops === false, 'B 9,99 € : sommes et bots fermés', b.droits);
  const g = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'gratuit' });
  dit(g.body && g.body.plan === 'gratuit' && g.body.quotas && Object.values(g.body.quotas).every((q) => q.utilise === 0 && q.simule === true), 'B Gratuit : quotas affichés simulés', g.body && g.body.quotas);
  const p = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'pro' });
  dit(p.body && p.body.plan === 'pro' && p.body.droits && p.body.droits.calculs === true && p.body.droits.kops === true, 'B 19,99 € : sommes et bots ouverts', p.body && p.body.droits);
  const a = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'ancien' });
  dit(a.body && a.body.plan === 'gratuit' && a.body.statut === 'canceled', 'B ancien abonné : Gratuit, abonnement résilié', a.body && { plan: a.body.plan, statut: a.body.statut });
  const s = await appeler(handler, { moi: PROPRIO, mode: 'abonnement' });
  dit(s.body && s.body.proprietaire === true && s.body.plan === 'illimite' && s.body.voirComme === null, 'B sans vue : le propriétaire retrouve tout', s.body && { proprietaire: s.body.proprietaire, plan: s.body.plan });
  const adm = await appeler(handler, { moi: PROPRIO, mode: 'proprietaire', vue: 'pro' });
  dit(adm.body && adm.body.proprietaire === false, 'B pendant la vue, l’Administration se ferme comme pour un client', adm.body);
  // C
  const k = await appeler(handler, { moi: PROPRIO, mode: 'permis', methode: 'POST', vue: 'extension', corps: { sorte: 'kops', site: 'vinted' } });
  dit(k.status === 403 && k.body && k.body.raison === 'kops', 'C 9,99 € : un geste de bot est refusé pour de vrai', { status: k.status, body: k.body });
  const fav = await appeler(handler, { moi: PROPRIO, mode: 'permis', methode: 'POST', vue: 'gratuit', corps: { sorte: 'republier', site: 'vinted', compte: '123' } });
  dit(fav.status === 200 && fav.body && fav.body.simule === true && fav.body.quota && fav.body.quota.utilise === 0, 'C Gratuit : un geste à quota passe, compteur simulé (rien décompté)', { status: fav.status, body: fav.body });
  const kp = await appeler(handler, { moi: PROPRIO, mode: 'permis', methode: 'POST', vue: 'pro', corps: { sorte: 'kops', site: 'vinted', compte: '123' } });
  dit(kp.status === 200 && kp.body && kp.body.ok === true, 'C 19,99 € : le geste de bot passe', { status: kp.status, body: kp.body });
  const cr = await appeler(handler, { moi: PROPRIO, mode: 'abonnement', vue: 'createur' });
  dit(cr.body && cr.body.plan === 'pro' && cr.body.proprietaire === false, 'B créateur partenaire : tout VRM, comme un créateur', cr.body && { plan: cr.body.plan });
  const tout = [...e.appels, ...kp.appels, ...cr.appels, ...g.appels, ...p.appels, ...a.appels, ...k.appels, ...fav.appels];
  dit(ecritures(tout).length === 0, 'C la vue n’écrit rien en base (ni quota, ni place)', ecritures(tout).map((x) => x.meth + ' ' + x.chemin));
  // D
  dit(!tout.some((x) => /stripe\.com$/.test(x.hote) && x.meth !== 'GET'), 'D aucune écriture Stripe');
  return { ok: ok - avant.ok, ko: ko - avant.ko };
}

function partieE() {
  const src = fs.readFileSync(path.join(R, 'src/abonnement/voirComme.js'), 'utf8');
  const srv = fs.readFileSync(path.join(R, 'api/_lib/voir-comme.js'), 'utf8');
  const vApp = JSON.parse((/VUES_VOIR_COMME = Object\.freeze\((\[[^\]]*\])/.exec(src) || [])[1].replace(/'/g, '"'));
  const vSrv = [...srv.matchAll(/^\s{2}(\w+): \{ plan:/gm)].map((m) => m[1]);
  dit(JSON.stringify(vApp) === JSON.stringify(vSrv), 'E mêmes vues dans l’app et au serveur', { vApp, vSrv });
  dit(/u\.origin === window\.location\.origin && u\.pathname\.startsWith\('\/api\/'\)/.test(src), 'E l’en-tête ne part que vers NOTRE /api/');
  dit(/2 \* 3600 \* 1000/.test(src) && /v\.uid !== uid/.test(src), 'E la vue dure 2 h et suit la session');
  const main = fs.readFileSync(path.join(R, 'src/main.jsx'), 'utf8');
  dit(/<BandeVoirComme \/>/.test(main), 'E la bande est montée avec l’app');
}

(async () => {
  console.log('audit-voir-comme');
  await verifier(R);
  partieE();
  // MUTATIONS : chaque garde réaffaiblie ⇒ au moins un rouge.
  const mutations = [
    ['api/compte.js', /if \(v\.refus\) return repondre\(res, v\.status/, 'if (false) return repondre(res, v.status', 'guichet retiré'],
    ['api/_lib/voir-comme.js', "acc.proprietaire !== true) return { refus: true", "false) return { refus: true", 'propriétaire non vérifié'],
    ['api/_lib/offres-serveur.js', 'if (simule && VUES_VOIR_COMME[simule]) {', 'if (false) {', 'vue ignorée par planServeur'],
    ['api/_lib/offres-serveur.js', '  if (acc.voirComme) return { ok: true, status: 200, plan: p.plan, quota:', '  if (false) return { ok: true, status: 200, plan: p.plan, quota:', 'la vue décompte les quotas'],
  ];
  const os = require('os');
  let rouges = 0;
  for (const [f, de, vers, nom] of mutations) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vc-mut-'));
    try {
      fs.cpSync(path.join(R, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(R, 'package.json')));
      for (const d of ['node_modules', 'src', 'public']) { try { fs.symlinkSync(path.join(R, d), path.join(tmp, d)); } catch (_) {} }
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      const s2 = s.replace(de, vers);
      if (s2 === s) { dit(false, `mutation « ${nom} » : motif introuvable`); continue; }
      fs.writeFileSync(p, s2);
      const sauve = { ok, ko };
      const log = console.log; console.log = () => {};
      let r; try { r = await verifier(tmp); } finally { console.log = log; ok = sauve.ok; ko = sauve.ko; }
      if (r.ko > 0) rouges++;
      dit(r.ko > 0, `mutation « ${nom} » ⇒ rouge (${r.ko})`);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(`${ko ? '❌' : '✅'} audit-voir-comme : ${ok} ✅ · ${ko} ❌ · mutations rouges ${rouges}/${mutations.length}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
