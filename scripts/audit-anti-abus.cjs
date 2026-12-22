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
//   F1  (22 déc.) la photo d'une annonce relue pour la page (`mode=photo`) : 120 par minute par vendeur, puis 429 —
//       et le 121e appel ne sort PAS vers le CDN ;   F2 un autre vendeur est servi ;
//   E1  (22 déc.) la route eBay de l'app : 120 actions par minute par vendeur, puis 429 (le quota d'eBay est celui de VRM,
//       partagé par tous) ;   E2 un autre vendeur est servi ;
//   T1  (22 déc.) une écriture du serveur dans `app_data` dont une LIGNE dépasse 20 Mo n'est pas envoyée : 413, code
//       PT413, une phrase en français ; la base n'a rien reçu ;   T2 la même en PATCH ;
//   T3  une écriture ordinaire (1 Mo) passe, et une écriture de plusieurs lignes moyennes dont le TOTAL dépasse 20 Mo
//       passe aussi (seule une ligne est bornée) ;   T4 une autre table n'est pas touchée par ce plafond ;
//   T5  le plafond est celui du brouillon de la base (même chiffre, même code PT413).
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
  'photo sans débit': [['api/compte.js', "{ const d = prendreDebit('photo', vendeur.id); if (!d.ok) return refuserTropVite(res, d); }", '']],
  'photo au débit large (1000/min)': [['api/_lib/debit-vendeur.js', "photo: { parMinute: 120, parHeure: 1500 },", "photo: { parMinute: 1000, parHeure: 15000 },"]],
  'ebay sans débit': [['api/ebay.js', "{ const d = prendreDebit('ebay', owner);", "{ const d = { ok: true };"]],
  'ligne app_data sans plafond': [['api/_lib/fetch-delai.js', "{ const trop = ligneAppDataTropGrosse(url, options); if (trop) return refusLigneTropGrosse(trop); }", '']],
  'plafond jugé sur le corps entier': [['api/_lib/fetch-delai.js', "  for (const l of lignes) {\n    if (!l || typeof l !== 'object') continue;", "  return { id: null, octets: total };\n  for (const l of lignes) {\n    if (!l || typeof l !== 'object') continue;"]],
  'plafond relevé à 200 Mo': [['api/_lib/fetch-delai.js', "export const LIGNE_APP_DATA_OCTETS_MAX = 20 * 1024 * 1024;", "export const LIGNE_APP_DATA_OCTETS_MAX = 200 * 1024 * 1024;"]],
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

    // ── F1-F2 : la photo d'une annonce (route à session, trafic sortant) ────
    vider();
    const branche = preparer(B);
    const photo = (i) => appeler(B, 'compte', { method: 'POST', query: { mode: 'photo' }, headers: { ...session(i), 'content-type': 'application/json' }, body: { url: 'https://images1.vinted.net/t/banc/f800/1.jpeg' } }, 'photo');
    const cf = [];
    for (let i = 0; i < 120; i++) cf.push((await photo(1)).code);
    const sortiesAvant = branche.sorties.length;
    const fr = await photo(1);
    vrai(cf.every((c) => c !== 429 && c !== 401) && propre429(fr) && branche.sorties.length === sortiesAvant, 'F1 un vendeur qui demande des photos en boucle : 120 par minute, puis un 429 propre, et rien ne sort vers le CDN', `${resume(cf)} puis ${fr.code} ; sorties après le refus : ${branche.sorties.length - sortiesAvant}`);
    const f2 = await photo(2);
    vrai(f2.code !== 429 && f2.code !== 401, 'F2 … un autre vendeur est servi', String(f2.code));

    // ── E1-E2 : la route eBay de l'app ─────────────────────────────────────
    vider();
    const ebay = (i) => appeler(B, 'ebay', { method: 'POST', query: {}, headers: { ...session(i), 'content-type': 'application/json' }, body: { action: 'limites' } }, 'ebay');
    const ce = [];
    for (let i = 0; i < 120; i++) ce.push((await ebay(1)).code);
    const er = await ebay(1);
    const c = er.corps || {};
    vrai(ce.every((x) => x !== 429 && x !== 401) && er.code === 429 && c.reason === 'trop-vite' && Number(c.reessayerDans) > 0 && /Réessaie dans/.test(String(c.error || '')), 'E1 un vendeur qui appelle eBay en boucle : 120 par minute, puis un 429 propre (phrase dans error)', `${resume(ce)} puis ${er.code} ${JSON.stringify(c).slice(0, 120)}`);
    const e2 = await ebay(2);
    vrai(e2.code !== 429 && e2.code !== 401, 'E2 … un autre vendeur est servi', String(e2.code));

    // ── T1-T5 : une ligne `app_data` a une taille maximale (le seul `fetch` du serveur) ──
    const FD = await import(path.join(R, 'api', '_lib', 'fetch-delai.js'));
    let recus = 0;
    const r1 = B.repondre;
    B.repondre = async (q) => { if (/\/rest\/v1\//.test(q.url) && q.method !== 'GET') recus++; return r1(q); };
    const MO = 1024 * 1024;
    const grosse = 'x'.repeat(21 * MO);
    const ecrire = (corps, method = 'POST', table = 'app_data') => FD.fetchAvecDelai(`${B.url}/rest/v1/${table}${method === 'POST' ? '?on_conflict=owner,id' : '?owner=eq.' + B.owners[1] + '&id=eq.banc_gros'}`, { method, headers: { apikey: B.cleService, Authorization: 'Bearer ' + B.cleService, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(corps) });
    const lire413 = async (r) => { let j = null; try { j = await r.json(); } catch (_) {} return { code: r.status, j }; };
    recus = 0;
    const t1 = await lire413(await ecrire({ owner: B.owners[1], id: 'banc_gros', data: { texte: grosse } }));
    vrai(t1.code === 413 && t1.j && t1.j.code === 'PT413' && /trop gros/.test(String(t1.j.message)) && recus === 0, 'T1 une ligne de plus de 20 Mo (POST) n\'est pas envoyée : 413, PT413, une phrase, la base n\'a rien reçu', `${t1.code} ${JSON.stringify(t1.j).slice(0, 120)} ; reçus par la base : ${recus}`);
    recus = 0;
    const t2 = await lire413(await ecrire({ data: { texte: grosse } }, 'PATCH'));
    vrai(t2.code === 413 && t2.j && t2.j.code === 'PT413' && recus === 0, 'T2 … la même en PATCH', `${t2.code} ; reçus : ${recus}`);
    recus = 0;
    const moyen = 'y'.repeat(MO);
    const t3a = await ecrire({ owner: B.owners[1], id: 'banc_moyen', data: { texte: moyen } });
    const lot = Array.from({ length: 25 }, (_, k) => ({ owner: B.owners[1], id: 'banc_lot_' + k, data: { texte: moyen } }));
    const t3b = await ecrire(lot);
    vrai(t3a.status !== 413 && t3b.status !== 413 && recus === 2, 'T3 une écriture ordinaire (1 Mo) passe ; 25 lignes de 1 Mo (25 Mo en tout) passent aussi : seule une LIGNE est bornée', `${t3a.status} · ${t3b.status} ; reçus : ${recus}`);
    recus = 0;
    const t4 = await ecrire({ owner: B.owners[1], id: 'banc_autre', data: { texte: grosse } }, 'POST', 'vinted_accounts');
    vrai(t4.status !== 413 && recus === 1, 'T4 une autre table n\'est pas jugée par ce plafond', `${t4.status} ; reçus : ${recus}`);
    B.repondre = r1;
    let brouillon = '';
    try { const fs = require('fs'); const d = path.join(R, 'supabase', 'brouillons'); const f = fs.readdirSync(d).find((x) => /-anti-abus\.sql$/.test(x)); brouillon = f ? fs.readFileSync(path.join(d, f), 'utf8') : ''; } catch (_) {}
    const plafondBase = (/select\s+(\d+)::bigint/.exec(brouillon) || [])[1];
    vrai(Number(plafondBase) === FD.LIGNE_APP_DATA_OCTETS_MAX && /errcode = 'PT413'/.test(brouillon), 'T5 le plafond du serveur est celui du brouillon de la base (même chiffre, même code)', `serveur ${FD.LIGNE_APP_DATA_OCTETS_MAX} · base ${plafondBase}`);

    console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles`);
    process.exit(ko ? 1 : 0);
  })().catch((e) => { console.log('❌ banc planté — ' + (e && e.stack || e)); process.exit(1); });
}
