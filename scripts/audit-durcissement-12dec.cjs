// ═════════════════════════════════════════════════════════════════════════════
//  DURCISSEMENT DU 12 DÉCEMBRE — node scripts/audit-durcissement-12dec.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════
//  On EXÉCUTE le vrai code (§4.10), données inventées :
//   K. Le coffre (api/_lib/coffre.js) : une clé DÉDIÉE (VRM_COFFRE_CLE) pour écrire,
//      aucun repli ; sans elle, rien n'est chiffré (null), jamais sous la clé de
//      service. Un chiffré d'avant (`v1`, dérivé de la clé de service) se LIT encore
//      et se réécrit en `v2` ; un `v2` ne se lit qu'avec la clé dédiée.
//   P. Le détourage sur la clé du serveur : le propriétaire seul, quel que soit
//      `PHOTOROOM_POUR` (§2.9).
//   E. La route des e-mails : la clé partagée se lit dans l'EN-TÊTE seulement ;
//      la boîte collective non configurée ⇒ 503 pour le script collectif.
//   W. Le widget : sans clé, 401 — même avec une seule ligne `main` sans clé.
//  `--prouve` : chaque mutation (l'ancien comportement remis) rougit.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), crypto = require('crypto');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');

const MUTATIONS = {
  'coffre : repli sur la clé de service pour écrire': [['api/_lib/coffre.js', "const cleDediee = () => String(process.env.VRM_COFFRE_CLE || '');", "const cleDediee = () => String(process.env.VRM_COFFRE_CLE || process.env.SUPABASE_SERVICE_KEY || '');"]],
  'coffre : ancien chiffré illisible': [['api/_lib/coffre.js', "for (const b of basesAnciennes()) { const v = ouvrir(deriver(b, usage), owner, p); if (v !== null) return v; }", '']],
  'coffre : écrit sous la clé de service': [['api/_lib/coffre.js', "return b ? deriver(b, usage) : null;", "return b ? deriver(process.env.SUPABASE_SERVICE_KEY || b, usage) : null;"]],
  'détourage ouvert à tous': [['api/_lib/detourage.js', "return !!proprio && String(uid) === proprio;", "return (!!proprio && String(uid) === proprio) || String(process.env.PHOTOROOM_POUR || '') === 'tous';"]],
  'clé des e-mails lue dans l’adresse': [['api/email-inbound.js', "const key = String(req.headers?.['x-vrm-email-key'] || '');", "const key = String(req.headers?.['x-vrm-email-key'] || (req.query && req.query.key) || '');"]],
  'boîte collective non configurée acceptée': [['api/email-inbound.js', "corpsBrut?.source==='gmail-shared' && !boiteCollectiveConfiguree()", "corpsBrut?.source==='gmail-shared' && false"]],
  'boîte collective écrite en dur': [['api/_lib/proprietaire-email.js', "  const ref = lireConfig();\n  if (!ref) return false;", "  const ref = lireConfig() || 'vrm.exemple00@gmail.com';"]],
  'widget servi sans clé': [['api/widget.js', "  if (!given) { res.status(401).json({ error: 'cle invalide' }); return null; }", "  if (!given) return 'A';"],
    ['api/widget.js', "    if (!expected) { res.status(401).json({ error: 'cle invalide' }); return; }", '']],
};
if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS);

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };
const imp = (f) => import('file://' + path.join(R, f));
const reponse = () => { const r = { code: 0, corps: null, entetes: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (j) => { r.corps = j; return r; }; r.setHeader = (k, v) => { r.entetes[k] = v; }; r.end = () => r; return r; };

(async () => {
  // ── K. Le coffre ─────────────────────────────────────────────────────────
  {
    const OWNER = 'aaaaaaaa-0000-4000-8000-0000000000c1', AUTRE = 'aaaaaaaa-0000-4000-8000-0000000000c2';
    process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-du-banc';
    delete process.env.VRM_COFFRE_CLE;
    const K = await imp('api/_lib/coffre.js');
    // Un chiffré « v1 » fabriqué avec l'ANCIENNE règle (HKDF de la clé de service), indépendamment du module.
    const ancien = (() => {
      const k = Buffer.from(crypto.hkdfSync('sha256', Buffer.from('cle-de-service-du-banc', 'utf8'), Buffer.from('vrm-coffre'), Buffer.from('photoroom-v1'), 32));
      const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv); c.setAAD(Buffer.from(OWNER));
      const ct = Buffer.concat([c.update(JSON.stringify({ cle: 'sk_banc_ancienne' }), 'utf8'), c.final()]);
      return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join('.');
    })();
    dit(K.coffrePret() === false, 'K1 sans VRM_COFFRE_CLE, le coffre se dit NON configuré (la clé de service ne compte pas)');
    dit(K.chiffrerCoffre('photoroom-v1', OWNER, { cle: 'x' }) === null, 'K2 sans VRM_COFFRE_CLE, rien n’est chiffré (null : l’appelant ne range rien)');
    const lu = K.dechiffrerCoffre('photoroom-v1', OWNER, ancien);
    dit(lu && lu.cle === 'sk_banc_ancienne', 'K3 un chiffré d’avant (clé de service) se lit encore', JSON.stringify(lu));
    dit(K.dechiffrerCoffre('photoroom-v1', AUTRE, ancien) === null, 'K4 recopié chez un autre vendeur, il ne se lit pas');
    dit(K.rechiffrerCoffre('photoroom-v1', OWNER, ancien) === null, 'K5 sans clé dédiée, on ne le réécrit pas');
    process.env.VRM_COFFRE_CLE = crypto.randomBytes(32).toString('base64');
    const neuf = K.chiffrerCoffre('photoroom-v1', OWNER, { cle: 'sk_banc_neuve' });
    dit(/^v2\./.test(String(neuf)), 'K6 avec la clé dédiée, un chiffré neuf est en v2', String(neuf).slice(0, 3));
    dit((K.dechiffrerCoffre('photoroom-v1', OWNER, neuf) || {}).cle === 'sk_banc_neuve', 'K7 il se relit');
    const re = K.rechiffrerCoffre('photoroom-v1', OWNER, ancien);
    dit(/^v2\./.test(String(re)) && (K.dechiffrerCoffre('photoroom-v1', OWNER, re) || {}).cle === 'sk_banc_ancienne' && K.estChiffreAncien(ancien) && !K.estChiffreAncien(re), 'K8 l’ancien se réécrit en v2, même secret');
    const parService = (() => { try { const p = neuf.split('.'); const k = Buffer.from(crypto.hkdfSync('sha256', Buffer.from('cle-de-service-du-banc'), Buffer.from('vrm-coffre'), Buffer.from('photoroom-v1'), 32)); const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(p[1], 'base64')); d.setAAD(Buffer.from(OWNER)); d.setAuthTag(Buffer.from(p[2], 'base64')); return d.update(Buffer.from(p[3], 'base64')) + d.final(); } catch (_) { return null; } })();
    dit(parService === null, 'K9 un chiffré neuf ne s’ouvre PAS avec la clé de service');
    const cleDuBanc = process.env.VRM_COFFRE_CLE; delete process.env.VRM_COFFRE_CLE;
    dit(K.dechiffrerCoffre('photoroom-v1', OWNER, neuf) === null && K.dechiffrerCoffre('photoroom-v1', OWNER, re) === null, 'K10 sans la clé dédiée, un v2 ne se lit pas (aucun repli)');
    process.env.VRM_COFFRE_CLE = cleDuBanc;
    delete process.env.VRM_COFFRE_CLE;
  }

  // ── P. Le détourage sur la clé du serveur ────────────────────────────────
  {
    process.env.VRM_OWNER_UID = '11111111-1111-4111-8111-111111111111';
    process.env.PHOTOROOM_POUR = 'tous';
    const D = await imp('api/_lib/detourage.js');
    dit(await D.autorise('11111111-1111-4111-8111-111111111111') === true, 'P1 le propriétaire détoure avec la clé du serveur');
    dit(await D.autorise('22222222-2222-4222-8222-222222222222') === false, 'P2 un autre vendeur : non, même avec PHOTOROOM_POUR=tous (§2.9)');
    delete process.env.PHOTOROOM_POUR;
  }

  // ── E. La route des e-mails ──────────────────────────────────────────────
  {
    process.env.EMAIL_INBOUND_SECRET = 'secret-du-banc-12dec';
    process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-du-banc';
    delete process.env.VITE_VRM_BOITE_COLLECTIVE;
    const appels = [];
    global.fetch = async (u) => { appels.push(String(u)); return { ok: false, status: 599, json: async () => null, text: async () => '' }; };
    const E = await imp('api/email-inbound.js');
    const P = await imp('api/_lib/proprietaire-email.js');
    let r = reponse();
    await E.default({ method: 'GET', query: { mode: 'mode-inexistant-du-banc', key: 'secret-du-banc-12dec' }, headers: {} }, r);
    dit(r.code === 401, 'E1 la clé dans l’adresse (?key=) est refusée', `HTTP ${r.code}`);
    r = reponse();
    await E.default({ method: 'GET', query: { mode: 'mode-inexistant-du-banc' }, headers: { 'x-vrm-email-key': 'secret-du-banc-12dec' } }, r);
    dit(r.code !== 401 && !(r.corps && /cle/.test(String(r.corps.error || ''))) && r.code > 0, 'E2 la clé dans l’en-tête est acceptée', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    dit(P.boiteCollectiveConfiguree() === false && P.estAdresseCollectrice('vrm.exemple00@gmail.com') === false, 'E3 boîte collective non configurée : aucune adresse n’est « la boîte collective »');
    r = reponse();
    const corps = { source: 'gmail-shared', messageId: '<banc-12dec@exemple.test>', from: 'no-reply@exemple.test', to: 'vrm.exemple00@gmail.com', subject: 'Banc', text: 'banc', deliveredTo: 'vrm.exemple00@gmail.com' };
    await E.traiterEmail({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'secret-du-banc-12dec' }, body: corps }, r);
    dit(r.code === 503 && r.corps && r.corps.error === 'boite-collective-non-configuree', 'E4 non configurée : le script collectif reçoit 503 (rejoué), rien n’est rangé', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    process.env.VITE_VRM_BOITE_COLLECTIVE = 'vrm.exemple00@gmail.com';
    dit(P.estAdresseCollectrice('V.R.M.Exemple00+x@googlemail.com') === true && P.estAdresseCollectrice('autre@gmail.com') === false, 'E5 configurée : la boîte collective est reconnue (points, étiquette, googlemail)');
    delete process.env.VITE_VRM_BOITE_COLLECTIVE;
  }

  // ── W. Le widget ─────────────────────────────────────────────────────────
  {
    process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-du-banc';
    const lus = [];
    global.fetch = async (u) => {
      const url = String(u); lus.push(url);
      const corps = /select=owner&limit=1$/.test(url) ? [{ owner: 'A' }]
        : /id=eq\.main&select=owner,vrm_widget_token/.test(url) ? [{ owner: 'aaaaaaaa-0000-4000-8000-0000000000a1', vrm_widget_token: null }] : [];
      return { ok: true, status: 200, headers: { get: () => null }, json: async () => corps, text: async () => JSON.stringify(corps) };
    };
    const W = await imp('api/widget.js');
    const r = reponse();
    await W.default({ method: 'GET', query: {}, headers: { 'x-forwarded-for': '203.0.113.9' } }, r);
    dit(r.code === 401, 'W1 sans clé, le widget répond 401 — même avec une seule ligne `main` sans clé', `HTTP ${r.code} ${JSON.stringify(r.corps).slice(0, 80)}`);
  }

  console.log(ko ? `\n❌ ${ko} contrôle(s) en échec` : '\n✅ durcissement du 12 décembre tenu');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ exception — ' + (e && e.stack || e)); process.exit(1); });
