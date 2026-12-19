// ════════════════════════════════════════════════════════════════════════════
//  ANTI-ABUS : LES RAFALES SUR LES ROUTES QUI N'AVAIENT PAS DE FREIN (18 déc., lot anti-abus)
//
//  Julien : « des points de sécurité, notamment pour éviter le spam de requêtes ».
//  On EXÉCUTE les vraies routes (`api/compte.js`, `api/relais.js`, `api/push.js`,
//  `api/vinted-refresh.js`) contre le faux PostgREST de `scripts/charge/` (aucun appel
//  ne sort) et on les martèle :
//
//   Q1  « Se connecter avec mon téléphone » (route SANS session) : une même adresse IP
//       crée 90 tickets en une minute, le 91e prend un 429 propre (quand, phrase) ;
//   Q2  … une autre adresse IP est servie pendant ce temps ;
//   Q3  … la relecture du ticket (« attendre », toutes les 2 s à l'écran ≈ 30/min) passe
//       pour un vrai téléphone : 60 relectures d'une autre IP en une minute ⇒ aucune refusée ;
//   R1  la recherche des points relais (3 miroirs Overpass par appel) : 10 par minute
//       par vendeur, puis 429 ;   R2 un autre vendeur est servi ;
//   P1  « notification d'essai » : 3 par minute, puis 429 ;   P2 un autre vendeur servi ;
//   V1  renouvellement des jetons Vinted : 6 par minute, puis 429 ;   V2 autre vendeur servi.
//
//  Données inventées. `--prouve` : chaque mutation (le frein retiré) rougit (§6.1).
//  Lancer : node scripts/audit-anti-abus.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');

const MUTATIONS = {
  'qr sans débit': [['api/compte.js', "{ const d = prendreDebitPublic('qr', req, null); if (!d.ok) return refuserTropVite(res, d); }", '']],
  'qr au débit commun (30/min)': [['api/_lib/debit-vendeur.js', "qr: { ip: { parMinute: 90, parHeure: 900 } },", '']],
  'relais sans débit': [['api/relais.js', "{ const d = prendreDebit('relais', vendeur.id); if (!d.ok) return refuserTropVite(res, d); }", '']],
  'essai push sans débit': [['api/push.js', "{ const d = prendreDebit('push-test', contexteVendeur.getStore()?.owner); if (!d.ok) return refuserTropVite(res, d); }", '']],
  'refresh sans débit': [['api/vinted-refresh.js', "{ const d = prendreDebit('vinted-refresh', u.id); if (!d.ok) return refuserTropVite(res, d); }", '']],
  'débit des routes à session retiré': [['api/_lib/debit-vendeur.js', "  relais: { parMinute: 10, parHeure: 60 },", '']],
};

if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS);
else {
  let ko = 0, ok = 0;
  const vrai = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m + (d ? ' — ' + d : '')); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
  const { creerBase } = require('./charge/_faux-postgrest.cjs');
  const { preparer, appeler } = require('./charge/_routes.cjs');
  const { fabriquer } = require('./bancs/_base-volume.cjs');
  const propre429 = (r) => { const c = r.corps || {}; return r.code === 429 && c.erreur === 'trop-vite' && Number(c.reessayerDans) > 0 && /Réessaie dans/.test(String(c.message || '')); };
  const resume = (codes) => { const m = new Map(); for (const c of codes) m.set(c, (m.get(c) || 0) + 1); return [...m].map(([c, n]) => `${n}×${c}`).join(' '); };

  (async () => {
    const B = creerBase({ vendeurs: 4, gabarit: fabriquer({ comptes: 1 }) });
    preparer(B);
    delete process.env.QR_CONNEXION_SECRET;   // la clé dérivée de la clé de service (cleSignature)
    const D = await import(path.join(R, 'api', '_lib', 'debit-vendeur.js'));
    const vider = () => { if (D._viderDebits) D._viderDebits(); };
    // Une session a la FORME d'un JWT (trois morceaux, sinon refusée sans appel) ; le faux PostgREST la lit comme
    // le jeton de banc du vendeur.
    const r0 = B.repondre.bind(B);
    B.repondre = async (q) => {
      const h = q.headers || {};
      for (const k of ['authorization', 'Authorization']) { const m = /^Bearer banc\.(jeton-[0-9a-f-]{36})\.banc$/.exec(String(h[k] || '')); if (m) h[k] = 'Bearer ' + m[1]; }
      return r0(q);
    };
    const session = (i) => ({ authorization: 'Bearer banc.' + B.jeton(B.owners[i]) + '.banc' });

    // ── Q1-Q3 : la connexion par QR (route publique) ───────────────────────
    vider();
    const qr = (ip, corps) => appeler(B, 'compte', { method: 'POST', query: { mode: 'qr-connexion' }, headers: { 'x-real-ip': ip, 'content-type': 'application/json' }, body: corps }, 'qr');
    const codes = [];
    let ticket = null;
    for (let i = 0; i < 90; i++) { const r = await qr('203.0.113.7', { action: 'creer', appareil: 'Banc' }); codes.push(r.code); if (!ticket && r.corps && r.corps.ticket) ticket = r.corps; }
    const refus = await qr('203.0.113.7', { action: 'creer', appareil: 'Banc' });
    vrai(codes.every((c) => c === 200) && propre429(refus), 'Q1 une IP qui crée des tickets en boucle : 90 servis par minute, puis un 429 propre', `${resume(codes)} puis ${refus.code} ${JSON.stringify(refus.corps).slice(0, 90)}`);
    const autreIp = await qr('198.51.100.9', { action: 'creer', appareil: 'Banc' });
    vrai(autreIp.code === 200, 'Q2 … pendant ce temps, une autre adresse IP est servie', String(autreIp.code));
    const att = [];
    const t = autreIp.corps || {};
    for (let i = 0; i < 60; i++) att.push((await qr('198.51.100.9', { action: 'attendre', ticket: t.ticket, secret: t.secret })).code);
    vrai(att.length === 60 && att.every((c) => c === 200), 'Q3 … un vrai téléphone qui relit son ticket toutes les 2 s (et plus) n\'est jamais refusé', resume(att));

    // ── R1-R2 : la recherche des points relais ─────────────────────────────
    vider();
    const relais = (i) => appeler(B, 'relais', { method: 'GET', query: { city: 'Rennes' }, headers: session(i) }, 'relais');
    const cr = [];
    for (let i = 0; i < 10; i++) cr.push((await relais(1)).code);
    const rr = await relais(1);
    vrai(cr.every((c) => c !== 429 && c !== 401) && propre429(rr), 'R1 un vendeur qui cherche des points relais en boucle : 10 par minute, puis un 429 propre', `${resume(cr)} puis ${rr.code}`);
    const r2 = await relais(2);
    vrai(r2.code !== 429 && r2.code !== 401, 'R2 … un autre vendeur est servi', String(r2.code));

    // ── P1-P2 : la notification d'essai ────────────────────────────────────
    vider();
    const essai = (i) => appeler(B, 'push', { method: 'POST', headers: { ...session(i), 'content-type': 'application/json' }, body: { action: 'test' } }, 'push-test');
    const cp = [];
    for (let i = 0; i < 3; i++) cp.push((await essai(1)).code);
    const pr = await essai(1);
    vrai(cp.every((c) => c === 200) && propre429(pr), 'P1 « notification d\'essai » en boucle : 3 par minute, puis un 429 propre', `${resume(cp)} puis ${pr.code}`);
    const p2 = await essai(2);
    vrai(p2.code === 200, 'P2 … un autre vendeur est servi', String(p2.code));

    // ── V1-V2 : le renouvellement des jetons Vinted ────────────────────────
    vider();
    const refresh = (i) => appeler(B, 'vinted-refresh', { method: 'POST', headers: session(i) }, 'vinted-refresh');
    const cv = [];
    for (let i = 0; i < 6; i++) cv.push((await refresh(1)).code);
    const vr = await refresh(1);
    vrai(cv.every((c) => c !== 429 && c !== 401) && propre429(vr), 'V1 renouvellement des jetons Vinted en boucle : 6 par minute, puis un 429 propre', `${resume(cv)} puis ${vr.code}`);
    const v2 = await refresh(2);
    vrai(v2.code !== 429 && v2.code !== 401, 'V2 … un autre vendeur est servi', String(v2.code));

    console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles`);
    process.exit(ko ? 1 : 0);
  })().catch((e) => { console.log('❌ banc planté — ' + (e && e.stack || e)); process.exit(1); });
}
